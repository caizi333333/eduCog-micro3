/**
 * 项目核心功能分析系统 - 类型定义
 * Core Project Analysis System - Type Definitions
 */

// 分析结果基础接口
export interface AnalysisResult {
  id: string;
  timestamp: Date;
  type: AnalysisType;
  status: AnalysisStatus;
  data: Record<string, any>;
  metadata?: AnalysisMetadata;
}

// 分析类型枚举
export enum AnalysisType {
  TECHNICAL_ARCHITECTURE = 'technical_architecture',
  CORE_FEATURES = 'core_features',
  DATA_ARCHITECTURE = 'data_architecture',
  INNOVATION_FEATURES = 'innovation_features',
  SYSTEM_QUALITY = 'system_quality',
  DEPLOYMENT_OPERATIONS = 'deployment_operations',
  COMPREHENSIVE_REPORT = 'comprehensive_report'
}

// 分析状态枚举
export enum AnalysisStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

// 分析元数据
export interface AnalysisMetadata {
  version: string;
  analyzer: string;
  duration?: number;
  errors?: string[];
  warnings?: string[];
}

// 分析器接口
export interface IAnalyzer {
  readonly type: AnalysisType;
  readonly name: string;
  analyze(context: AnalysisContext): Promise<AnalysisResult>;
  validate(result: AnalysisResult): boolean;
}

// 分析上下文
export interface AnalysisContext {
  projectPath: string;
  config: AnalysisConfig;
  cache?: Map<string, any>;
}

// 分析配置
export interface AnalysisConfig {
  includeTests: boolean;
  includeNodeModules: boolean;
  maxFileSize: number;
  outputFormat: 'json' | 'html' | 'markdown';
  customRules?: Record<string, any>;
}

// 数据收集器接口
export interface IDataCollector {
  readonly name: string;
  collect(context: AnalysisContext): Promise<CollectedData>;
}

// 收集的数据
export interface CollectedData {
  files: FileInfo[];
  dependencies: DependencyInfo[];
  metrics: ProjectMetrics;
  structure: ProjectStructure;
}

// 文件信息
export interface FileInfo {
  path: string;
  type: string;
  size: number;
  lines: number;
  complexity?: number;
  lastModified: Date;
}

// 依赖信息
export interface DependencyInfo {
  name: string;
  version: string;
  type: 'production' | 'development';
  size?: number;
}

// 项目指标
export interface ProjectMetrics {
  totalFiles: number;
  totalLines: number;
  codeLines: number;
  testCoverage?: number;
  complexity: number;
  maintainabilityIndex?: number;
}

// 项目结构
export interface ProjectStructure {
  directories: DirectoryNode[];
  entryPoints: string[];
  configFiles: string[];
}

// 目录节点
export interface DirectoryNode {
  name: string;
  path: string;
  children: (DirectoryNode | FileInfo)[];
  type: 'directory' | 'file';
}

// 分析报告
export interface AnalysisReport {
  id: string;
  title: string;
  summary: string;
  results: AnalysisResult[];
  recommendations: Recommendation[];
  createdAt: Date;
  updatedAt: Date;
}

// 建议
export interface Recommendation {
  id: string;
  type: 'improvement' | 'warning' | 'info';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  category: string;
  actionable: boolean;
}