import { StateCreator } from 'zustand';
import { 
  PerformanceSlice, 
  PerformanceState, 
  WebVital, 
  CustomMetric,
  BundleMetrics,
  APIPerformanceMetric,
  ComponentPerformanceMetric,
  PerformanceThresholds,
  PerformanceRegression 
} from '../types';

const DEFAULT_THRESHOLDS: PerformanceThresholds = {
  lcp: { good: 2500, poor: 4000 },
  fid: { good: 100, poor: 300 },
  cls: { good: 0.1, poor: 0.25 },
  fcp: { good: 1800, poor: 3000 },
  ttfb: { good: 800, poor: 1800 },
  inp: { good: 200, poor: 500 },
  bundleSize: { warning: 1000000, error: 2000000 }, // 1MB warning, 2MB error
  apiResponseTime: { warning: 1000, error: 3000 }, // 1s warning, 3s error
};

const initialPerformanceState: PerformanceState = {
  webVitals: [],
  customMetrics: [],
  bundleMetrics: [],
  apiMetrics: [],
  componentMetrics: [],
  performanceScore: 100,
  thresholds: DEFAULT_THRESHOLDS,
  regressions: [],
  isMonitoringActive: true,
  lastAnalysis: 0,
};

export const createPerformanceSlice: StateCreator<
  PerformanceSlice,
  [],
  [],
  PerformanceSlice
> = (set, get) => ({
  performance: initialPerformanceState,

  recordWebVital: (vital: WebVital) => {
    set((state) => {
      const newVitals = [...state.performance.webVitals, vital];
      // Keep only last 100 vitals per metric type
      const filteredVitals = newVitals
        .filter(v => v.name === vital.name)
        .slice(-100)
        .concat(newVitals.filter(v => v.name !== vital.name));

      return {
        performance: {
          ...state.performance,
          webVitals: filteredVitals,
        },
      };
    });
    
    // Trigger performance score update
    get().updatePerformanceScore();
    get().detectRegressions();
  },

  recordCustomMetric: (metric: CustomMetric) => {
    set((state) => {
      const newMetrics = [...state.performance.customMetrics, metric];
      // Keep only last 200 custom metrics
      const filteredMetrics = newMetrics.slice(-200);

      return {
        performance: {
          ...state.performance,
          customMetrics: filteredMetrics,
        },
      };
    });
  },

  recordBundleMetrics: (metrics: BundleMetrics) => {
    set((state) => {
      const newBundleMetrics = [...state.performance.bundleMetrics, metrics];
      // Keep only last 50 bundle analyses
      const filteredBundleMetrics = newBundleMetrics.slice(-50);

      return {
        performance: {
          ...state.performance,
          bundleMetrics: filteredBundleMetrics,
        },
      };
    });
    
    get().detectRegressions();
  },

  recordAPIMetric: (metric: APIPerformanceMetric) => {
    set((state) => {
      const newAPIMetrics = [...state.performance.apiMetrics, metric];
      // Keep only last 500 API metrics
      const filteredAPIMetrics = newAPIMetrics.slice(-500);

      return {
        performance: {
          ...state.performance,
          apiMetrics: filteredAPIMetrics,
        },
      };
    });
    
    get().detectRegressions();
  },

  recordComponentMetric: (metric: ComponentPerformanceMetric) => {
    set((state) => {
      const newComponentMetrics = [...state.performance.componentMetrics, metric];
      // Keep only last 300 component metrics
      const filteredComponentMetrics = newComponentMetrics.slice(-300);

      return {
        performance: {
          ...state.performance,
          componentMetrics: filteredComponentMetrics,
        },
      };
    });
  },

  updatePerformanceScore: () => {
    const { performance } = get();
    
    if (!performance.webVitals.length) {
      return;
    }

    const latestVitals = performance.webVitals.reduce((acc, vital) => {
      if (!acc[vital.name] || vital.timestamp > acc[vital.name].timestamp) {
        acc[vital.name] = vital;
      }
      return acc;
    }, {} as Record<string, WebVital>);

    let totalScore = 0;
    let vitalCount = 0;

    // Calculate score based on Web Vitals ratings
    Object.values(latestVitals).forEach((vital) => {
      vitalCount++;
      switch (vital.rating) {
        case 'good':
          totalScore += 100;
          break;
        case 'needs-improvement':
          totalScore += 70;
          break;
        case 'poor':
          totalScore += 30;
          break;
      }
    });

    // Factor in API performance
    const recentAPIMetrics = performance.apiMetrics
      .filter(metric => Date.now() - metric.timestamp < 3600000) // Last hour
      .slice(-20); // Last 20 calls

    if (recentAPIMetrics.length > 0) {
      const avgAPITime = recentAPIMetrics.reduce((sum, m) => sum + m.responseTime, 0) / recentAPIMetrics.length;
      const apiScore = avgAPITime < performance.thresholds.apiResponseTime.warning ? 100 :
                       avgAPITime < performance.thresholds.apiResponseTime.error ? 70 : 30;
      totalScore += apiScore;
      vitalCount++;
    }

    // Factor in bundle size
    const latestBundle = performance.bundleMetrics[performance.bundleMetrics.length - 1];
    if (latestBundle) {
      const bundleScore = latestBundle.totalSize < performance.thresholds.bundleSize.warning ? 100 :
                         latestBundle.totalSize < performance.thresholds.bundleSize.error ? 70 : 30;
      totalScore += bundleScore;
      vitalCount++;
    }

    const finalScore = vitalCount > 0 ? Math.round(totalScore / vitalCount) : 100;

    set((state) => ({
      performance: {
        ...state.performance,
        performanceScore: finalScore,
        lastAnalysis: Date.now(),
      },
    }));
  },

  detectRegressions: () => {
    const { performance } = get();
    const regressions: PerformanceRegression[] = [];

    // Check Web Vitals regressions
    const vitalsByType = performance.webVitals.reduce((acc, vital) => {
      if (!acc[vital.name]) acc[vital.name] = [];
      acc[vital.name].push(vital);
      return acc;
    }, {} as Record<string, WebVital[]>);

    Object.entries(vitalsByType).forEach(([vitalName, vitals]) => {
      if (vitals.length < 2) return;
      
      const sorted = vitals.sort((a, b) => b.timestamp - a.timestamp);
      const latest = sorted[0];
      const previous = sorted[1];
      
      const regression = ((latest.value - previous.value) / previous.value) * 100;
      
      if (regression > 10) { // 10% regression threshold
        const severity = regression > 50 ? 'high' : regression > 25 ? 'medium' : 'low';
        regressions.push({
          metric: `Web Vital: ${vitalName}`,
          previousValue: previous.value,
          currentValue: latest.value,
          regression,
          severity,
          timestamp: Date.now(),
          resolved: false,
        });
      }
    });

    // Check API performance regressions
    const recentAPIMetrics = performance.apiMetrics
      .filter(metric => Date.now() - metric.timestamp < 1800000) // Last 30 minutes
      .slice(-40); // Last 40 calls

    if (recentAPIMetrics.length >= 10) {
      const midPoint = Math.floor(recentAPIMetrics.length / 2);
      const firstHalf = recentAPIMetrics.slice(0, midPoint);
      const secondHalf = recentAPIMetrics.slice(midPoint);
      
      const firstHalfAvg = firstHalf.reduce((sum, m) => sum + m.responseTime, 0) / firstHalf.length;
      const secondHalfAvg = secondHalf.reduce((sum, m) => sum + m.responseTime, 0) / secondHalf.length;
      
      const apiRegression = ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100;
      
      if (apiRegression > 15) { // 15% API regression threshold
        const severity = apiRegression > 50 ? 'high' : apiRegression > 30 ? 'medium' : 'low';
        regressions.push({
          metric: 'API Response Time',
          previousValue: firstHalfAvg,
          currentValue: secondHalfAvg,
          regression: apiRegression,
          severity,
          timestamp: Date.now(),
          resolved: false,
        });
      }
    }

    // Check bundle size regressions
    if (performance.bundleMetrics.length >= 2) {
      const latest = performance.bundleMetrics[performance.bundleMetrics.length - 1];
      const previous = performance.bundleMetrics[performance.bundleMetrics.length - 2];
      
      const bundleRegression = ((latest.totalSize - previous.totalSize) / previous.totalSize) * 100;
      
      if (bundleRegression > 5) { // 5% bundle size regression threshold
        const severity = bundleRegression > 20 ? 'high' : bundleRegression > 10 ? 'medium' : 'low';
        regressions.push({
          metric: 'Bundle Size',
          previousValue: previous.totalSize,
          currentValue: latest.totalSize,
          regression: bundleRegression,
          severity,
          timestamp: Date.now(),
          resolved: false,
        });
      }
    }

    set((state) => ({
      performance: {
        ...state.performance,
        regressions: [...state.performance.regressions, ...regressions],
      },
    }));
  },

  markRegressionResolved: (regressionIndex: number) => {
    set((state) => {
      const newRegressions = [...state.performance.regressions];
      if (newRegressions[regressionIndex]) {
        newRegressions[regressionIndex].resolved = true;
      }
      return {
        performance: {
          ...state.performance,
          regressions: newRegressions,
        },
      };
    });
  },

  setMonitoringActive: (active: boolean) => {
    set((state) => ({
      performance: {
        ...state.performance,
        isMonitoringActive: active,
      },
    }));
  },

  clearOldMetrics: (olderThanHours: number) => {
    const cutoffTime = Date.now() - (olderThanHours * 60 * 60 * 1000);
    
    set((state) => ({
      performance: {
        ...state.performance,
        webVitals: state.performance.webVitals.filter(v => v.timestamp > cutoffTime),
        customMetrics: state.performance.customMetrics.filter(m => m.timestamp > cutoffTime),
        bundleMetrics: state.performance.bundleMetrics.filter(b => b.timestamp > cutoffTime),
        apiMetrics: state.performance.apiMetrics.filter(a => a.timestamp > cutoffTime),
        componentMetrics: state.performance.componentMetrics.filter(c => c.timestamp > cutoffTime),
        regressions: state.performance.regressions.filter(r => r.timestamp > cutoffTime),
      },
    }));
  },

  exportPerformanceData: () => {
    const { performance } = get();
    return JSON.stringify({
      ...performance,
      exportedAt: Date.now(),
    }, null, 2);
  },

  resetPerformanceData: () => {
    set((state) => ({
      performance: {
        ...initialPerformanceState,
        thresholds: state.performance.thresholds, // Keep custom thresholds
        isMonitoringActive: state.performance.isMonitoringActive, // Keep monitoring state
      },
    }));
  },
});