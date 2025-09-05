/**
 * 项目核心功能分析系统 - 主入口
 * Core Project Analysis System - Main Entry Point
 */

// 核心类型导出
export * from './types';

// 核心引擎
export { AnalysisEngine } from './core/AnalysisEngine';

// 数据收集器
export { FileSystemCollector } from './collectors/FileSystemCollector';
export { DependencyCollector } from './collectors/DependencyCollector';

// 存储管理
export { 
  FileSystemAnalysisStorage, 
  MemoryAnalysisStorage,
  type IAnalysisStorage 
} from './storage/AnalysisStorage';

// 报告生成
export { 
  ReportGenerator,
  type IReportGenerator 
} from './display/ReportGenerator';

// 便捷工厂函数
import { AnalysisEngine } from './core/AnalysisEngine';
import { FileSystemCollector } from './collectors/FileSystemCollector';
import { DependencyCollector } from './collectors/DependencyCollector';
import { FileSystemAnalysisStorage } from './storage/AnalysisStorage';
import { ReportGenerator } from './display/ReportGenerator';
import { AnalysisConfig, AnalysisContext } from './types';

/**
 * 创建默认的分析引擎实例
 */
export function createAnalysisEngine(): AnalysisEngine {
  return new AnalysisEngine();
}

/**
 * 创建默认的分析上下文
 */
export function createAnalysisContext(
  projectPath: string = process.cwd(),
  config: Partial<AnalysisConfig> = {}
): AnalysisContext {
  const defaultConfig: AnalysisConfig = {
    includeTests: true,
    includeNodeModules: false,
    maxFileSize: 1024 * 1024, // 1MB
    outputFormat: 'json',
    ...config
  };

  return {
    projectPath,
    config: defaultConfig,
    cache: new Map()
  };
}

/**
 * 创建完整的分析系统
 */
export function createAnalysisSystem(storageDir?: string) {
  const engine = createAnalysisEngine();
  const storage = new FileSystemAnalysisStorage(storageDir);
  const reportGenerator = new ReportGenerator();
  
  // 注册数据收集器（这里可以扩展为分析器）
  const fileSystemCollector = new FileSystemCollector();
  const dependencyCollector = new DependencyCollector();

  return {
    engine,
    storage,
    reportGenerator,
    collectors: {
      fileSystem: fileSystemCollector,
      dependency: dependencyCollector
    }
  };
}

/**
 * 快速分析项目的便捷函数
 */
export async function quickAnalyze(
  projectPath: string = process.cwd(),
  config: Partial<AnalysisConfig> = {}
) {
  const system = createAnalysisSystem();
  const context = createAnalysisContext(projectPath, config);

  try {
    // 收集基础数据
    const fileSystemData = await system.collectors.fileSystem.collect(context);
    const dependencyData = await system.collectors.dependency.collect(context);

    // 合并数据
    const combinedData = {
      files: fileSystemData.files,
      dependencies: dependencyData.dependencies,
      metrics: fileSystemData.metrics,
      structure: fileSystemData.structure
    };

    return {
      success: true,
      data: combinedData,
      system
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      system
    };
  }
}