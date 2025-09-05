/**
 * 分析引擎核心类
 * Core Analysis Engine
 */

import { 
  IAnalyzer, 
  AnalysisResult, 
  AnalysisContext, 
  AnalysisType, 
  AnalysisStatus,
  AnalysisReport,
  AnalysisConfig
} from '../types';
import { EventEmitter } from 'events';

export class AnalysisEngine extends EventEmitter {
  private analyzers: Map<AnalysisType, IAnalyzer> = new Map();
  private results: Map<string, AnalysisResult> = new Map();
  private isRunning: boolean = false;

  constructor() {
    super();
  }

  /**
   * 注册分析器
   */
  registerAnalyzer(analyzer: IAnalyzer): void {
    this.analyzers.set(analyzer.type, analyzer);
    this.emit('analyzerRegistered', analyzer);
  }

  /**
   * 获取已注册的分析器
   */
  getAnalyzers(): IAnalyzer[] {
    return Array.from(this.analyzers.values());
  }

  /**
   * 运行单个分析器
   */
  async runAnalyzer(
    type: AnalysisType, 
    context: AnalysisContext
  ): Promise<AnalysisResult> {
    const analyzer = this.analyzers.get(type);
    if (!analyzer) {
      throw new Error(`Analyzer for type ${type} not found`);
    }

    this.emit('analysisStarted', { type, analyzer: analyzer.name });

    try {
      const result = await analyzer.analyze(context);
      
      // 验证结果
      if (!analyzer.validate(result)) {
        throw new Error(`Analysis result validation failed for ${type}`);
      }

      this.results.set(result.id, result);
      this.emit('analysisCompleted', result);
      
      return result;
    } catch (error) {
      this.emit('analysisError', { type, error });
      throw error;
    }
  }

  /**
   * 运行所有分析器
   */
  async runAllAnalyzers(context: AnalysisContext): Promise<AnalysisResult[]> {
    if (this.isRunning) {
      throw new Error('Analysis is already running');
    }

    this.isRunning = true;
    const results: AnalysisResult[] = [];

    try {
      this.emit('batchAnalysisStarted', { 
        analyzerCount: this.analyzers.size 
      });

      for (const [type, analyzer] of this.analyzers) {
        try {
          const result = await this.runAnalyzer(type, context);
          results.push(result);
        } catch (error) {
          console.error(`Failed to run analyzer ${analyzer.name}:`, error);
          // 继续运行其他分析器
        }
      }

      this.emit('batchAnalysisCompleted', { 
        results, 
        successCount: results.length,
        totalCount: this.analyzers.size
      });

      return results;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * 获取分析结果
   */
  getResult(id: string): AnalysisResult | undefined {
    return this.results.get(id);
  }

  /**
   * 获取所有结果
   */
  getAllResults(): AnalysisResult[] {
    return Array.from(this.results.values());
  }

  /**
   * 按类型获取结果
   */
  getResultsByType(type: AnalysisType): AnalysisResult[] {
    return Array.from(this.results.values())
      .filter(result => result.type === type);
  }

  /**
   * 清除结果
   */
  clearResults(): void {
    this.results.clear();
    this.emit('resultsCleared');
  }

  /**
   * 生成综合报告
   */
  generateReport(title: string = '项目核心功能分析报告'): AnalysisReport {
    const results = this.getAllResults();
    const now = new Date();

    const report: AnalysisReport = {
      id: `report_${Date.now()}`,
      title,
      summary: this.generateSummary(results),
      results,
      recommendations: this.generateRecommendations(results),
      createdAt: now,
      updatedAt: now
    };

    this.emit('reportGenerated', report);
    return report;
  }

  /**
   * 生成摘要
   */
  private generateSummary(results: AnalysisResult[]): string {
    const completedCount = results.filter(r => r.status === AnalysisStatus.COMPLETED).length;
    const failedCount = results.filter(r => r.status === AnalysisStatus.FAILED).length;

    return `分析完成：${completedCount}/${results.length} 个分析器成功运行，${failedCount} 个失败。`;
  }

  /**
   * 生成建议
   */
  private generateRecommendations(results: AnalysisResult[]): any[] {
    // 基础建议生成逻辑
    const recommendations = [];

    // 检查是否有失败的分析
    const failedResults = results.filter(r => r.status === AnalysisStatus.FAILED);
    if (failedResults.length > 0) {
      recommendations.push({
        id: 'failed_analysis',
        type: 'warning',
        title: '部分分析失败',
        description: `有 ${failedResults.length} 个分析器运行失败，建议检查配置和依赖`,
        priority: 'high',
        category: 'system',
        actionable: true
      });
    }

    return recommendations;
  }

  /**
   * 获取运行状态
   */
  isAnalysisRunning(): boolean {
    return this.isRunning;
  }
}