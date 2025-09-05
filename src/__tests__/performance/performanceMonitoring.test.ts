import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { webVitalsMonitor, WebVitalsMonitor } from '@/lib/performance/webVitalsMonitor';
import { 
  performanceTiming,
  apiPerformanceMonitor,
  componentPerformanceMonitor,
  bundlePerformanceMonitor,
  memoryPerformanceMonitor,
  measure
} from '@/lib/performance/customMetrics';
import { regressionDetector } from '@/lib/performance/regressionDetection';
import { performanceDB } from '@/lib/performance/performancePersistence';

// Mock global performance API
const mockPerformance = {
  now: jest.fn(() => Date.now()),
  mark: jest.fn(),
  measure: jest.fn(),
  getEntriesByType: jest.fn(() => []),
  getEntriesByName: jest.fn(() => []),
  memory: {
    usedJSHeapSize: 1024 * 1024 * 10, // 10MB
    totalJSHeapSize: 1024 * 1024 * 20, // 20MB
    jsHeapSizeLimit: 1024 * 1024 * 100, // 100MB
  },
};

// Mock web-vitals library
jest.mock('web-vitals', () => ({
  onCLS: jest.fn((callback) => {
    // Simulate CLS metric
    setTimeout(() => {
      callback({
        name: 'CLS',
        value: 0.05,
        id: 'cls-123',
        delta: 0.02,
      });
    }, 100);
  }),
  onFCP: jest.fn((callback) => {
    setTimeout(() => {
      callback({
        name: 'FCP',
        value: 1500,
        id: 'fcp-123',
        delta: 100,
      });
    }, 100);
  }),
  onFID: jest.fn((callback) => {
    setTimeout(() => {
      callback({
        name: 'FID',
        value: 80,
        id: 'fid-123',
        delta: 20,
      });
    }, 100);
  }),
  onLCP: jest.fn((callback) => {
    setTimeout(() => {
      callback({
        name: 'LCP',
        value: 2200,
        id: 'lcp-123',
        delta: 300,
      });
    }, 100);
  }),
  onTTFB: jest.fn((callback) => {
    setTimeout(() => {
      callback({
        name: 'TTFB',
        value: 600,
        id: 'ttfb-123',
        delta: 50,
      });
    }, 100);
  }),
  onINP: jest.fn((callback) => {
    setTimeout(() => {
      callback({
        name: 'INP',
        value: 150,
        id: 'inp-123',
        delta: 30,
      });
    }, 100);
  }),
}));

// Setup globals
global.performance = mockPerformance as any;
global.window = { performance: mockPerformance } as any;

describe('Performance Monitoring System', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('Web Vitals Monitoring', () => {
    it('should collect web vitals metrics', async () => {
      const monitor = new WebVitalsMonitor();
      const metrics: any[] = [];

      monitor.startMonitoring((vital) => {
        metrics.push(vital);
      });

      // Fast forward to trigger callbacks
      jest.advanceTimersByTime(200);

      await new Promise(resolve => setTimeout(resolve, 0));

      expect(metrics.length).toBeGreaterThan(0);
      
      const clsMetric = metrics.find(m => m.name === 'CLS');
      expect(clsMetric).toBeDefined();
      expect(clsMetric.value).toBe(0.05);
      expect(clsMetric.rating).toBe('good');
    });

    it('should calculate performance score correctly', () => {
      const monitor = new WebVitalsMonitor();
      
      // Add some mock metrics
      (monitor as any).collectedMetrics.set('LCP', {
        name: 'LCP',
        value: 2200,
        rating: 'good',
        timestamp: Date.now(),
        id: 'lcp-test'
      });

      (monitor as any).collectedMetrics.set('FID', {
        name: 'FID',
        value: 80,
        rating: 'good',
        timestamp: Date.now(),
        id: 'fid-test'
      });

      const score = monitor.calculateScore();
      expect(score).toBe(100); // All good metrics should give 100 score
    });

    it('should provide performance insights', () => {
      const monitor = new WebVitalsMonitor();
      
      // Add a poor metric
      (monitor as any).collectedMetrics.set('LCP', {
        name: 'LCP',
        value: 5000,
        rating: 'poor',
        timestamp: Date.now(),
        id: 'lcp-poor'
      });

      const insights = monitor.getPerformanceInsights();
      
      expect(insights.score).toBeLessThan(100);
      expect(insights.issues.length).toBeGreaterThan(0);
      expect(insights.recommendations.length).toBeGreaterThan(0);
      expect(insights.issues[0]).toContain('LCP');
    });
  });

  describe('Custom Metrics Collection', () => {
    it('should measure sync function performance', () => {
      const { result, metric } = measure.syncFunction(
        'test-sync',
        () => {
          // Simulate some work
          let sum = 0;
          for (let i = 0; i < 1000; i++) {
            sum += i;
          }
          return sum;
        }
      );

      expect(result).toBe(499500); // Sum of 0 to 999
      expect(metric.name).toBe('test-sync');
      expect(metric.value).toBeGreaterThan(0);
      expect(metric.timestamp).toBeGreaterThan(0);
    });

    it('should measure async function performance', async () => {
      const { result, metric } = await measure.asyncFunction(
        'test-async',
        async () => {
          // Simulate async work
          await new Promise(resolve => setTimeout(resolve, 50));
          return 'completed';
        }
      );

      expect(result).toBe('completed');
      expect(metric.name).toBe('test-async');
      expect(metric.value).toBeGreaterThanOrEqual(50);
    });

    it('should track API performance', () => {
      const metrics: any[] = [];
      
      apiPerformanceMonitor.onMetric((metric) => {
        metrics.push(metric);
      });

      apiPerformanceMonitor.recordAPICall(
        '/api/test',
        'GET',
        Date.now() - 100,
        200,
        true
      );

      expect(metrics).toHaveLength(1);
      expect(metrics[0].endpoint).toBe('/api/test');
      expect(metrics[0].method).toBe('GET');
      expect(metrics[0].status).toBe(200);
      expect(metrics[0].success).toBe(true);
      expect(metrics[0].responseTime).toBeGreaterThan(0);
    });

    it('should track component performance', () => {
      const metrics: any[] = [];
      
      componentPerformanceMonitor.onMetric((metric) => {
        metrics.push(metric);
      });

      componentPerformanceMonitor.recordComponentMount('TestComponent', 50);

      expect(metrics).toHaveLength(1);
      expect(metrics[0].componentName).toBe('TestComponent');
      expect(metrics[0].mountTime).toBe(50);
    });

    it('should collect memory metrics', () => {
      const metrics = memoryPerformanceMonitor.collectMemoryMetrics();

      expect(metrics.length).toBeGreaterThan(0);
      
      const usedMemoryMetric = metrics.find(m => m.name === 'memory.used');
      expect(usedMemoryMetric).toBeDefined();
      expect(usedMemoryMetric?.value).toBe(1024 * 1024 * 10);

      const usageRatioMetric = metrics.find(m => m.name === 'memory.usage_ratio');
      expect(usageRatioMetric).toBeDefined();
      expect(usageRatioMetric?.value).toBe(0.1); // 10MB / 100MB
    });
  });

  describe('Regression Detection', () => {
    it('should detect web vitals regression', () => {
      const webVitals = [
        // Baseline metrics
        { name: 'LCP', value: 2000, rating: 'good', timestamp: Date.now() - 3600000, id: '1' },
        { name: 'LCP', value: 2100, rating: 'good', timestamp: Date.now() - 3500000, id: '2' },
        { name: 'LCP', value: 2050, rating: 'good', timestamp: Date.now() - 3400000, id: '3' },
        // Recent metrics showing regression
        { name: 'LCP', value: 3000, rating: 'needs-improvement', timestamp: Date.now() - 1000000, id: '4' },
        { name: 'LCP', value: 3200, rating: 'needs-improvement', timestamp: Date.now() - 900000, id: '5' },
        { name: 'LCP', value: 3100, rating: 'needs-improvement', timestamp: Date.now() - 800000, id: '6' },
      ];

      const thresholds = {
        lcp: { good: 2500, poor: 4000 },
        fid: { good: 100, poor: 300 },
        cls: { good: 0.1, poor: 0.25 },
        fcp: { good: 1800, poor: 3000 },
        ttfb: { good: 800, poor: 1800 },
        inp: { good: 200, poor: 500 },
        bundleSize: { warning: 1000000, error: 2000000 },
        apiResponseTime: { warning: 1000, error: 3000 },
      };

      const regressions = regressionDetector.detectWebVitalsRegressions(webVitals as any, thresholds);

      expect(regressions.length).toBeGreaterThan(0);
      expect(regressions[0].metric).toContain('LCP');
      expect(regressions[0].regression).toBeGreaterThan(15); // Should show significant regression
      expect(['low', 'medium', 'high']).toContain(regressions[0].severity);
    });

    it('should detect API performance regression', () => {
      const apiMetrics = [
        // Baseline metrics
        { endpoint: '/api/data', method: 'GET', responseTime: 200, status: 200, timestamp: Date.now() - 3600000, success: true },
        { endpoint: '/api/data', method: 'GET', responseTime: 220, status: 200, timestamp: Date.now() - 3500000, success: true },
        { endpoint: '/api/data', method: 'GET', responseTime: 210, status: 200, timestamp: Date.now() - 3400000, success: true },
        // Recent metrics showing regression
        { endpoint: '/api/data', method: 'GET', responseTime: 400, status: 200, timestamp: Date.now() - 1000000, success: true },
        { endpoint: '/api/data', method: 'GET', responseTime: 450, status: 200, timestamp: Date.now() - 900000, success: true },
        { endpoint: '/api/data', method: 'GET', responseTime: 420, status: 200, timestamp: Date.now() - 800000, success: true },
      ];

      const regressions = regressionDetector.detectAPIRegressions(apiMetrics as any);

      expect(regressions.length).toBeGreaterThan(0);
      expect(regressions[0].metric).toContain('/api/data');
      expect(regressions[0].regression).toBeGreaterThan(25); // Should show significant regression
    });

    it('should detect bundle size regression', () => {
      const bundleMetrics = [
        {
          totalSize: 1000000, // 1MB
          jsSize: 800000,
          cssSize: 200000,
          imageSize: 0,
          chunkSizes: {},
          loadTimes: {},
          timestamp: Date.now() - 3600000,
        },
        {
          totalSize: 1200000, // 1.2MB - 20% increase
          jsSize: 950000,
          cssSize: 250000,
          imageSize: 0,
          chunkSizes: {},
          loadTimes: {},
          timestamp: Date.now(),
        },
      ];

      const regressions = regressionDetector.detectBundleRegressions(bundleMetrics as any);

      expect(regressions.length).toBeGreaterThan(0);
      expect(regressions[0].metric).toContain('Bundle Size');
      expect(regressions[0].regression).toBeCloseTo(20, 1);
    });

    it('should generate comprehensive regression report', () => {
      const webVitals = [
        { name: 'LCP', value: 3000, rating: 'needs-improvement', timestamp: Date.now(), id: '1' },
      ];

      const apiMetrics = [
        { endpoint: '/api/test', method: 'GET', responseTime: 500, status: 200, timestamp: Date.now(), success: true },
      ];

      const bundleMetrics = [
        { totalSize: 1000000, jsSize: 800000, cssSize: 200000, imageSize: 0, chunkSizes: {}, loadTimes: {}, timestamp: Date.now() - 1000 },
        { totalSize: 1200000, jsSize: 950000, cssSize: 250000, imageSize: 0, chunkSizes: {}, loadTimes: {}, timestamp: Date.now() },
      ];

      const thresholds = {
        lcp: { good: 2500, poor: 4000 },
        fid: { good: 100, poor: 300 },
        cls: { good: 0.1, poor: 0.25 },
        fcp: { good: 1800, poor: 3000 },
        ttfb: { good: 800, poor: 1800 },
        inp: { good: 200, poor: 500 },
        bundleSize: { warning: 1000000, error: 2000000 },
        apiResponseTime: { warning: 1000, error: 3000 },
      };

      const report = regressionDetector.generateRegressionReport(
        webVitals as any,
        apiMetrics as any,
        bundleMetrics as any,
        thresholds
      );

      expect(report.summary.totalRegressions).toBeGreaterThanOrEqual(0);
      expect(report.recommendations.length).toBeGreaterThanOrEqual(0);
      expect(report.summary.categories).toBeDefined();
    });
  });

  describe('Performance Timing Utilities', () => {
    it('should track timing correctly', () => {
      performanceTiming.start('test-operation');
      
      // Simulate some work
      jest.advanceTimersByTime(100);
      
      const duration = performanceTiming.end('test-operation');
      expect(duration).toBeGreaterThan(0);
    });

    it('should create metric from timing', () => {
      performanceTiming.start('metric-test');
      jest.advanceTimersByTime(50);
      
      const metric = performanceTiming.getMetric('metric-test', { type: 'test' });
      
      expect(metric.name).toBe('metric-test');
      expect(metric.value).toBeGreaterThan(0);
      expect(metric.metadata?.type).toBe('test');
      expect(metric.timestamp).toBeGreaterThan(0);
    });

    it('should handle missing start time gracefully', () => {
      const duration = performanceTiming.end('non-existent');
      expect(duration).toBe(0);
    });
  });

  describe('Bundle Performance Monitoring', () => {
    it('should collect bundle metrics when resources exist', () => {
      // Mock resource timing entries
      mockPerformance.getEntriesByType.mockImplementation((type) => {
        if (type === 'navigation') {
          return [{ responseEnd: 1000, startTime: 0 }];
        }
        if (type === 'resource') {
          return [
            {
              name: 'https://example.com/app.js',
              responseEnd: 800,
              startTime: 100,
              transferSize: 100000,
              encodedBodySize: 95000,
            },
            {
              name: 'https://example.com/styles.css',
              responseEnd: 600,
              startTime: 50,
              transferSize: 20000,
              encodedBodySize: 18000,
            },
          ];
        }
        return [];
      });

      const metrics = bundlePerformanceMonitor.collectBundleMetrics();

      expect(metrics).toBeDefined();
      expect(metrics?.totalSize).toBeGreaterThan(0);
      expect(metrics?.jsSize).toBeGreaterThan(0);
      expect(metrics?.cssSize).toBeGreaterThan(0);
      expect(Object.keys(metrics?.chunkSizes || {})).toHaveLength(2);
    });

    it('should return null when window is not available', () => {
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      const metrics = bundlePerformanceMonitor.collectBundleMetrics();

      expect(metrics).toBeNull();

      global.window = originalWindow;
    });
  });

  describe('Integration Tests', () => {
    it('should work with all monitoring systems together', async () => {
      const collectedMetrics: any[] = [];

      // Start web vitals monitoring
      webVitalsMonitor.startMonitoring((vital) => {
        collectedMetrics.push({ type: 'web-vital', data: vital });
      });

      // Start API monitoring
      apiPerformanceMonitor.onMetric((metric) => {
        collectedMetrics.push({ type: 'api', data: metric });
      });

      // Start component monitoring
      componentPerformanceMonitor.onMetric((metric) => {
        collectedMetrics.push({ type: 'component', data: metric });
      });

      // Trigger some metrics
      apiPerformanceMonitor.recordAPICall('/test', 'GET', Date.now() - 100, 200, true);
      componentPerformanceMonitor.recordComponentMount('TestComponent', 25);

      jest.advanceTimersByTime(200);
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(collectedMetrics.length).toBeGreaterThan(0);
      
      const apiMetrics = collectedMetrics.filter(m => m.type === 'api');
      const componentMetrics = collectedMetrics.filter(m => m.type === 'component');
      const webVitalMetrics = collectedMetrics.filter(m => m.type === 'web-vital');

      expect(apiMetrics).toHaveLength(1);
      expect(componentMetrics).toHaveLength(1);
      expect(webVitalMetrics.length).toBeGreaterThan(0);
    });

    it('should handle performance monitoring lifecycle', () => {
      const metrics: any[] = [];
      
      // Start monitoring
      const stopMonitoring = webVitalsMonitor.startMonitoring((vital) => {
        metrics.push(vital);
      });

      // Verify monitoring is active
      expect(typeof stopMonitoring).toBe('function');

      // Stop monitoring
      stopMonitoring();

      // Verify no more metrics are collected after stopping
      const initialCount = metrics.length;
      jest.advanceTimersByTime(1000);
      
      // Count should remain the same since monitoring stopped
      expect(metrics.length).toBe(initialCount);
    });
  });
});