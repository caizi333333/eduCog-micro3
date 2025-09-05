/**
 * 分析引擎测试
 * Analysis Engine Tests
 */

import { AnalysisEngine } from '../../../lib/analysis/core/AnalysisEngine';
import { 
  IAnalyzer, 
  AnalysisResult, 
  AnalysisContext, 
  AnalysisType, 
  AnalysisStatus 
} from '../../../lib/analysis/types';

// 模拟分析器
class MockAnalyzer implements IAnalyzer {
  readonly type = AnalysisType.TECHNICAL_ARCHITECTURE;
  readonly name = 'MockAnalyzer';

  async analyze(context: AnalysisContext): Promise<AnalysisResult> {
    return {
      id: `mock_${Date.now()}`,
      timestamp: new Date(),
      type: this.type,
      status: AnalysisStatus.COMPLETED,
      data: {
        mockData: 'test data',
        projectPath: context.projectPath
      },
      metadata: {
        version: '1.0.0',
        analyzer: this.name,
        duration: 100
      }
    };
  }

  validate(result: AnalysisResult): boolean {
    return result.type === this.type && result.status === AnalysisStatus.COMPLETED;
  }
}

describe('AnalysisEngine', () => {
  let engine: AnalysisEngine;
  let mockAnalyzer: MockAnalyzer;
  let context: AnalysisContext;

  beforeEach(() => {
    engine = new AnalysisEngine();
    mockAnalyzer = new MockAnalyzer();
    context = {
      projectPath: '/test/project',
      config: {
        includeTests: true,
        includeNodeModules: false,
        maxFileSize: 1024 * 1024,
        outputFormat: 'json'
      }
    };
  });

  describe('registerAnalyzer', () => {
    it('should register an analyzer successfully', () => {
      engine.registerAnalyzer(mockAnalyzer);
      const analyzers = engine.getAnalyzers();
      
      expect(analyzers).toHaveLength(1);
      expect(analyzers[0]).toBe(mockAnalyzer);
    });

    it('should emit analyzerRegistered event', (done) => {
      engine.on('analyzerRegistered', (analyzer) => {
        expect(analyzer).toBe(mockAnalyzer);
        done();
      });

      engine.registerAnalyzer(mockAnalyzer);
    });
  });

  describe('runAnalyzer', () => {
    beforeEach(() => {
      engine.registerAnalyzer(mockAnalyzer);
    });

    it('should run analyzer successfully', async () => {
      const result = await engine.runAnalyzer(AnalysisType.TECHNICAL_ARCHITECTURE, context);
      
      expect(result.type).toBe(AnalysisType.TECHNICAL_ARCHITECTURE);
      expect(result.status).toBe(AnalysisStatus.COMPLETED);
      expect(result.data.mockData).toBe('test data');
    });

    it('should emit analysis events', (done) => {
      let startedEmitted = false;
      
      engine.on('analysisStarted', (data) => {
        expect(data.type).toBe(AnalysisType.TECHNICAL_ARCHITECTURE);
        startedEmitted = true;
      });

      engine.on('analysisCompleted', (result) => {
        expect(startedEmitted).toBe(true);
        expect(result.type).toBe(AnalysisType.TECHNICAL_ARCHITECTURE);
        done();
      });

      engine.runAnalyzer(AnalysisType.TECHNICAL_ARCHITECTURE, context);
    });

    it('should throw error for unregistered analyzer', async () => {
      await expect(
        engine.runAnalyzer(AnalysisType.CORE_FEATURES, context)
      ).rejects.toThrow('Analyzer for type core_features not found');
    });
  });

  describe('generateReport', () => {
    beforeEach(async () => {
      engine.registerAnalyzer(mockAnalyzer);
      await engine.runAnalyzer(AnalysisType.TECHNICAL_ARCHITECTURE, context);
    });

    it('should generate report with results', () => {
      const report = engine.generateReport('Test Report');
      
      expect(report.title).toBe('Test Report');
      expect(report.results).toHaveLength(1);
      expect(report.results[0].type).toBe(AnalysisType.TECHNICAL_ARCHITECTURE);
      expect(report.summary).toContain('1/1');
    });

    it('should emit reportGenerated event', (done) => {
      engine.on('reportGenerated', (report) => {
        expect(report.title).toBe('Test Report');
        done();
      });

      engine.generateReport('Test Report');
    });
  });

  describe('result management', () => {
    beforeEach(async () => {
      engine.registerAnalyzer(mockAnalyzer);
    });

    it('should store and retrieve results', async () => {
      const result = await engine.runAnalyzer(AnalysisType.TECHNICAL_ARCHITECTURE, context);
      const retrieved = engine.getResult(result.id);
      
      expect(retrieved).toBe(result);
    });

    it('should get results by type', async () => {
      await engine.runAnalyzer(AnalysisType.TECHNICAL_ARCHITECTURE, context);
      const results = engine.getResultsByType(AnalysisType.TECHNICAL_ARCHITECTURE);
      
      expect(results).toHaveLength(1);
      expect(results[0].type).toBe(AnalysisType.TECHNICAL_ARCHITECTURE);
    });

    it('should clear results', async () => {
      await engine.runAnalyzer(AnalysisType.TECHNICAL_ARCHITECTURE, context);
      expect(engine.getAllResults()).toHaveLength(1);
      
      engine.clearResults();
      expect(engine.getAllResults()).toHaveLength(0);
    });
  });
});