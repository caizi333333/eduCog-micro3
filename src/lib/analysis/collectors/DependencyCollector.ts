/**
 * 依赖分析收集器
 * Dependency Analysis Collector
 */

import { IDataCollector, CollectedData, AnalysisContext, DependencyInfo } from '../types';
import * as fs from 'fs/promises';
import * as path from 'path';

export class DependencyCollector implements IDataCollector {
  readonly name = 'DependencyCollector';

  async collect(context: AnalysisContext): Promise<CollectedData> {
    const { projectPath } = context;

    try {
      const dependencies = await this.collectDependencies(projectPath);
      
      return {
        files: [], // 由其他收集器处理
        dependencies,
        metrics: {
          totalFiles: 0,
          totalLines: 0,
          codeLines: 0,
          complexity: 0
        },
        structure: {
          directories: [],
          entryPoints: [],
          configFiles: []
        }
      };
    } catch (error) {
      console.error('DependencyCollector error:', error);
      throw error;
    }
  }

  /**
   * 收集依赖信息
   */
  private async collectDependencies(projectPath: string): Promise<DependencyInfo[]> {
    const dependencies: DependencyInfo[] = [];

    try {
      // 读取 package.json
      const packageJsonPath = path.join(projectPath, 'package.json');
      const packageJson = await this.readPackageJson(packageJsonPath);

      if (packageJson) {
        // 生产依赖
        if (packageJson.dependencies) {
          for (const [name, version] of Object.entries(packageJson.dependencies)) {
            dependencies.push({
              name,
              version: version as string,
              type: 'production',
              size: await this.getDependencySize(projectPath, name)
            });
          }
        }

        // 开发依赖
        if (packageJson.devDependencies) {
          for (const [name, version] of Object.entries(packageJson.devDependencies)) {
            dependencies.push({
              name,
              version: version as string,
              type: 'development',
              size: await this.getDependencySize(projectPath, name)
            });
          }
        }
      }

      return dependencies;
    } catch (error) {
      console.error('Error collecting dependencies:', error);
      return dependencies;
    }
  }

  /**
   * 读取 package.json
   */
  private async readPackageJson(packageJsonPath: string): Promise<any | null> {
    try {
      const content = await fs.readFile(packageJsonPath, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      console.error('Error reading package.json:', error);
      return null;
    }
  }

  /**
   * 获取依赖大小（估算）
   */
  private async getDependencySize(projectPath: string, dependencyName: string): Promise<number | undefined> {
    try {
      const dependencyPath = path.join(projectPath, 'node_modules', dependencyName);
      const stats = await fs.stat(dependencyPath);
      
      if (stats.isDirectory()) {
        return await this.calculateDirectorySize(dependencyPath);
      }
      
      return stats.size;
    } catch (error) {
      // 依赖可能不存在或无法访问
      return undefined;
    }
  }

  /**
   * 计算目录大小
   */
  private async calculateDirectorySize(dirPath: string): Promise<number> {
    let totalSize = 0;

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory()) {
          totalSize += await this.calculateDirectorySize(fullPath);
        } else if (entry.isFile()) {
          const stats = await fs.stat(fullPath);
          totalSize += stats.size;
        }
      }
    } catch (error) {
      // 忽略无法访问的文件/目录
    }

    return totalSize;
  }
}