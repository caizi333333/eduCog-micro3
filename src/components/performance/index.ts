// Performance Monitoring Components and Utilities
export { default as PerformanceDashboard } from './PerformanceDashboard';
export { default as PerformanceDebugger } from './PerformanceDebugger';
export { default as PerformanceProvider } from './PerformanceProvider';
export { default as PerformanceIntegration } from './PerformanceIntegration';

// Hooks and utilities
export {
  usePerformanceContext,
  withPerformanceMonitoring,
  useComponentPerformanceTracking,
} from './PerformanceProvider';

export {
  usePerformanceIntegration,
  usePerformanceUtilities,
  PerformanceProvider as PerformanceContextProvider,
} from './PerformanceIntegration';

// Performance monitoring libraries
export { webVitalsMonitor } from '@/lib/performance/webVitalsMonitor';
export { 
  performanceTiming,
  apiPerformanceMonitor,
  componentPerformanceMonitor,
  bundlePerformanceMonitor,
  memoryPerformanceMonitor,
  measure
} from '@/lib/performance/customMetrics';
export { regressionDetector } from '@/lib/performance/regressionDetection';
export { performanceDB } from '@/lib/performance/performancePersistence';

// Performance hooks
export {
  usePerformanceMonitoring,
  useComponentPerformance,
  useAPIPerformanceMonitoring,
  useLazyLoadPerformance,
  useQueryPerformanceMonitoring,
} from '@/lib/performance/usePerformanceMonitoring';

// Store hooks
export {
  usePerformanceState,
  usePerformanceActions,
  usePerformanceScore,
  useRegressions,
  useLatestWebVitals,
  subscribeToPerformanceScore,
  subscribeToRegressions,
} from '@/stores';