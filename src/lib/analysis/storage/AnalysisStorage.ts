/**
 * 分析结果存储管理器
 * Analysis Results Storage Manager
 */

import { AnalysisResult, AnalysisReport } from '../types';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface IAnalysisStorage {
  saveResult(result: AnalysisResult): Promise<void>;
  loadResult(id: string): Promise<AnalysisResult | null>;
  saveReport(report: AnalysisReport): Promise<void>;
  loadReport(id: string): Promise<AnalysisReport | null>;
  listResults(): Promise<string[]>;
  listReports(): Promise<string[]>;
  deleteResult(id: string): Promise<void>;
  deleteReport(id: string): Promise<void>;
  cleanup(olderThanDays: number): Promise<void>;
}

export class FileSystemAnalysisStorage implements IAnalysisStorage {
  private readonly storageDir: string;
  private readonly resultsDir: string;
  private readonly reportsDir: string;

  constructor(storageDir: string = './.analysis-storage') {
    this.storageDir = storageDir;
    this.resultsDir = path.join(storageDir, 'results');
    this.reportsDir = path.join(storageDir, 'reports');
  }

  /**
   * 初始化存储目录
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.storageDir, { recursive: true });
      await fs.mkdir(this.resultsDir, { recursive: true });
      await fs.mkdir(this.reportsDir, { recursive: true });
    } catch (error) {
      console.error('Failed to initialize storage directories:', error);
      throw error;
    }
  }

  /**
   * 保存分析结果
   */
  async saveResult(result: AnalysisResult): Promise<void> {
    try {
      await this.initialize();
      const filePath = path.join(this.resultsDir, `${result.id}.json`);
      const data = JSON.stringify(result, null, 2);
      await fs.writeFile(filePath, data, 'utf-8');
    } catch (error) {
      console.error(`Failed to save result ${result.id}:`, error);
      throw error;
    }
  }

  /**
   * 加载分析结果
   */
  async loadResult(id: string): Promise<AnalysisResult | null> {
    try {
      const filePath = path.join(this.resultsDir, `${id}.json`);
      const data = await fs.readFile(filePath, 'utf-8');
      const result = JSON.parse(data);
      
      // 转换日期字符串为 Date 对象
      result.timestamp = new Date(result.timestamp);
      
      return result;
    } catch (error) {
      if ((error as any).code === 'ENOENT') {
        return null;
      }
      console.error(`Failed to load result ${id}:`, error);
      throw error;
    }
  }

  /**
   * 保存分析报告
   */
  async saveReport(report: AnalysisReport): Promise<void> {
    try {
      await this.initialize();
      const filePath = path.join(this.reportsDir, `${report.id}.json`);
      const data = JSON.stringify(report, null, 2);
      await fs.writeFile(filePath, data, 'utf-8');
    } catch (error) {
      console.error(`Failed to save report ${report.id}:`, error);
      throw error;
    }
  }

  /**
   * 加载分析报告
   */
  async loadReport(id: string): Promise<AnalysisReport | null> {
    try {
      const filePath = path.join(this.reportsDir, `${id}.json`);
      const data = await fs.readFile(filePath, 'utf-8');
      const report = JSON.parse(data);
      
      // 转换日期字符串为 Date 对象
      report.createdAt = new Date(report.createdAt);
      report.updatedAt = new Date(report.updatedAt);
      report.results.forEach((result: any) => {
        result.timestamp = new Date(result.timestamp);
      });
      
      return report;
    } catch (error) {
      if ((error as any).code === 'ENOENT') {
        return null;
      }
      console.error(`Failed to load report ${id}:`, error);
      throw error;
    }
  }

  /**
   * 列出所有结果ID
   */
  async listResults(): Promise<string[]> {
    try {
      await this.initialize();
      const files = await fs.readdir(this.resultsDir);
      return files
        .filter(file => file.endsWith('.json'))
        .map(file => path.basename(file, '.json'));
    } catch (error) {
      console.error('Failed to list results:', error);
      return [];
    }
  }

  /**
   * 列出所有报告ID
   */
  async listReports(): Promise<string[]> {
    try {
      await this.initialize();
      const files = await fs.readdir(this.reportsDir);
      return files
        .filter(file => file.endsWith('.json'))
        .map(file => path.basename(file, '.json'));
    } catch (error) {
      console.error('Failed to list reports:', error);
      return [];
    }
  }

  /**
   * 删除分析结果
   */
  async deleteResult(id: string): Promise<void> {
    try {
      const filePath = path.join(this.resultsDir, `${id}.json`);
      await fs.unlink(filePath);
    } catch (error) {
      if ((error as any).code !== 'ENOENT') {
        console.error(`Failed to delete result ${id}:`, error);
        throw error;
      }
    }
  }

  /**
   * 删除分析报告
   */
  async deleteReport(id: string): Promise<void> {
    try {
      const filePath = path.join(this.reportsDir, `${id}.json`);
      await fs.unlink(filePath);
    } catch (error) {
      if ((error as any).code !== 'ENOENT') {
        console.error(`Failed to delete report ${id}:`, error);
        throw error;
      }
    }
  }

  /**
   * 清理旧数据
   */
  async cleanup(olderThanDays: number): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    try {
      // 清理结果
      const resultIds = await this.listResults();
      for (const id of resultIds) {
        const result = await this.loadResult(id);
        if (result && result.timestamp < cutoffDate) {
          await this.deleteResult(id);
        }
      }

      // 清理报告
      const reportIds = await this.listReports();
      for (const id of reportIds) {
        const report = await this.loadReport(id);
        if (report && report.createdAt < cutoffDate) {
          await this.deleteReport(id);
        }
      }
    } catch (error) {
      console.error('Failed to cleanup old data:', error);
      throw error;
    }
  }
}

/**
 * 内存存储实现（用于测试和临时使用）
 */
export class MemoryAnalysisStorage implements IAnalysisStorage {
  private results: Map<string, AnalysisResult> = new Map();
  private reports: Map<string, AnalysisReport> = new Map();

  async saveResult(result: AnalysisResult): Promise<void> {
    this.results.set(result.id, { ...result });
  }

  async loadResult(id: string): Promise<AnalysisResult | null> {
    const result = this.results.get(id);
    return result ? { ...result } : null;
  }

  async saveReport(report: AnalysisReport): Promise<void> {
    this.reports.set(report.id, { ...report });
  }

  async loadReport(id: string): Promise<AnalysisReport | null> {
    const report = this.reports.get(id);
    return report ? { ...report } : null;
  }

  async listResults(): Promise<string[]> {
    return Array.from(this.results.keys());
  }

  async listReports(): Promise<string[]> {
    return Array.from(this.reports.keys());
  }

  async deleteResult(id: string): Promise<void> {
    this.results.delete(id);
  }

  async deleteReport(id: string): Promise<void> {
    this.reports.delete(id);
  }

  async cleanup(olderThanDays: number): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    // 清理结果
    for (const [id, result] of this.results) {
      if (result.timestamp < cutoffDate) {
        this.results.delete(id);
      }
    }

    // 清理报告
    for (const [id, report] of this.reports) {
      if (report.createdAt < cutoffDate) {
        this.reports.delete(id);
      }
    }
  }
}