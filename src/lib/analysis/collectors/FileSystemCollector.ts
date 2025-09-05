/**
 * 文件系统数据收集器
 * File System Data Collector
 */

import { IDataCollector, CollectedData, AnalysisContext, FileInfo, ProjectStructure, DirectoryNode } from '../types';
import * as fs from 'fs/promises';
import * as path from 'path';

export class FileSystemCollector implements IDataCollector {
  readonly name = 'FileSystemCollector';

  async collect(context: AnalysisContext): Promise<CollectedData> {
    const { projectPath, config } = context;

    try {
      const files = await this.collectFiles(projectPath, config);
      const structure = await this.buildProjectStructure(projectPath, config);
      
      const metrics = {
        totalFiles: files.length,
        totalLines: files.reduce((sum, file) => sum + file.lines, 0),
        codeLines: files
          .filter(file => this.isCodeFile(file.path))
          .reduce((sum, file) => sum + file.lines, 0),
        complexity: this.calculateAverageComplexity(files)
      };

      return {
        files,
        dependencies: [], // 将由 DependencyCollector 处理
        metrics,
        structure
      };
    } catch (error) {
      console.error('FileSystemCollector error:', error);
      throw error;
    }
  }

  /**
   * 收集文件信息
   */
  private async collectFiles(
    rootPath: string, 
    config: any,
    currentPath: string = rootPath,
    files: FileInfo[] = []
  ): Promise<FileInfo[]> {
    try {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        const relativePath = path.relative(rootPath, fullPath);

        // 跳过不需要的目录
        if (entry.isDirectory()) {
          if (this.shouldSkipDirectory(entry.name, config)) {
            continue;
          }
          await this.collectFiles(rootPath, config, fullPath, files);
        } else if (entry.isFile()) {
          if (this.shouldIncludeFile(relativePath, config)) {
            const fileInfo = await this.getFileInfo(fullPath, relativePath);
            if (fileInfo) {
              files.push(fileInfo);
            }
          }
        }
      }

      return files;
    } catch (error) {
      console.error(`Error collecting files from ${currentPath}:`, error);
      return files;
    }
  }

  /**
   * 获取文件信息
   */
  private async getFileInfo(fullPath: string, relativePath: string): Promise<FileInfo | null> {
    try {
      const stats = await fs.stat(fullPath);
      const content = await fs.readFile(fullPath, 'utf-8');
      
      return {
        path: relativePath,
        type: this.getFileType(relativePath),
        size: stats.size,
        lines: content.split('\n').length,
        complexity: this.calculateFileComplexity(content, relativePath),
        lastModified: stats.mtime
      };
    } catch (error) {
      console.error(`Error reading file ${fullPath}:`, error);
      return null;
    }
  }

  /**
   * 构建项目结构
   */
  private async buildProjectStructure(rootPath: string, config: any): Promise<ProjectStructure> {
    const directories = await this.buildDirectoryTree(rootPath, config);
    const entryPoints = this.findEntryPoints(directories);
    const configFiles = this.findConfigFiles(directories);

    return {
      directories,
      entryPoints,
      configFiles
    };
  }

  /**
   * 构建目录树
   */
  private async buildDirectoryTree(
    currentPath: string, 
    config: any,
    rootPath: string = currentPath
  ): Promise<DirectoryNode[]> {
    try {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });
      const nodes: DirectoryNode[] = [];

      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        const relativePath = path.relative(rootPath, fullPath);

        if (entry.isDirectory()) {
          if (this.shouldSkipDirectory(entry.name, config)) {
            continue;
          }

          const children = await this.buildDirectoryTree(fullPath, config, rootPath);
          nodes.push({
            name: entry.name,
            path: relativePath,
            children,
            type: 'directory'
          });
        } else if (entry.isFile() && this.shouldIncludeFile(relativePath, config)) {
          const fileInfo = await this.getFileInfo(fullPath, relativePath);
          if (fileInfo) {
            nodes.push({
              name: entry.name,
              path: relativePath,
              children: [],
              type: 'file'
            } as DirectoryNode);
          }
        }
      }

      return nodes;
    } catch (error) {
      console.error(`Error building directory tree for ${currentPath}:`, error);
      return [];
    }
  }

  /**
   * 判断是否跳过目录
   */
  private shouldSkipDirectory(dirName: string, config: any): boolean {
    const skipDirs = [
      'node_modules',
      '.git',
      '.next',
      'dist',
      'build',
      'coverage',
      '.vercel',
      '.firebase'
    ];

    if (!config.includeNodeModules && dirName === 'node_modules') {
      return true;
    }

    return skipDirs.includes(dirName);
  }

  /**
   * 判断是否包含文件
   */
  private shouldIncludeFile(filePath: string, config: any): boolean {
    const ext = path.extname(filePath).toLowerCase();
    const includeExts = [
      '.ts', '.tsx', '.js', '.jsx', '.json', '.md', '.yml', '.yaml',
      '.css', '.scss', '.html', '.prisma', '.sql'
    ];

    if (!config.includeTests && filePath.includes('test')) {
      return false;
    }

    return includeExts.includes(ext);
  }

  /**
   * 获取文件类型
   */
  private getFileType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const typeMap: Record<string, string> = {
      '.ts': 'typescript',
      '.tsx': 'typescript-react',
      '.js': 'javascript',
      '.jsx': 'javascript-react',
      '.json': 'json',
      '.md': 'markdown',
      '.css': 'stylesheet',
      '.scss': 'stylesheet',
      '.html': 'html',
      '.prisma': 'database-schema',
      '.sql': 'sql'
    };

    return typeMap[ext] || 'unknown';
  }

  /**
   * 判断是否为代码文件
   */
  private isCodeFile(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase();
    return ['.ts', '.tsx', '.js', '.jsx'].includes(ext);
  }

  /**
   * 计算文件复杂度
   */
  private calculateFileComplexity(content: string, filePath: string): number {
    if (!this.isCodeFile(filePath)) {
      return 0;
    }

    // 简单的复杂度计算：基于控制流语句数量
    const complexityPatterns = [
      /\bif\b/g,
      /\belse\b/g,
      /\bfor\b/g,
      /\bwhile\b/g,
      /\bswitch\b/g,
      /\bcatch\b/g,
      /\btry\b/g,
      /\?\s*:/g, // 三元操作符
      /&&|\|\|/g // 逻辑操作符
    ];

    let complexity = 1; // 基础复杂度
    for (const pattern of complexityPatterns) {
      const matches = content.match(pattern);
      if (matches) {
        complexity += matches.length;
      }
    }

    return complexity;
  }

  /**
   * 计算平均复杂度
   */
  private calculateAverageComplexity(files: FileInfo[]): number {
    const codeFiles = files.filter(file => this.isCodeFile(file.path));
    if (codeFiles.length === 0) return 0;

    const totalComplexity = codeFiles.reduce((sum, file) => sum + (file.complexity || 0), 0);
    return Math.round(totalComplexity / codeFiles.length * 100) / 100;
  }

  /**
   * 查找入口点
   */
  private findEntryPoints(directories: DirectoryNode[]): string[] {
    const entryPoints: string[] = [];
    const entryFiles = ['index.ts', 'index.js', 'main.ts', 'main.js', 'app.ts', 'app.js'];

    const findInNodes = (nodes: DirectoryNode[]) => {
      for (const node of nodes) {
        if (node.type === 'file' && entryFiles.includes(node.name)) {
          entryPoints.push(node.path);
        } else if (node.type === 'directory') {
          findInNodes(node.children as DirectoryNode[]);
        }
      }
    };

    findInNodes(directories);
    return entryPoints;
  }

  /**
   * 查找配置文件
   */
  private findConfigFiles(directories: DirectoryNode[]): string[] {
    const configFiles: string[] = [];
    const configPatterns = [
      'package.json', 'tsconfig.json', 'next.config.ts', 'tailwind.config.ts',
      'jest.config.js', 'eslint.config.js', 'prisma/schema.prisma'
    ];

    const findInNodes = (nodes: DirectoryNode[]) => {
      for (const node of nodes) {
        if (node.type === 'file' && configPatterns.some(pattern => node.path.includes(pattern))) {
          configFiles.push(node.path);
        } else if (node.type === 'directory') {
          findInNodes(node.children as DirectoryNode[]);
        }
      }
    };

    findInNodes(directories);
    return configFiles;
  }
}