import { useEffect, useCallback } from 'react';
import { usePerformanceActions } from '@/stores';
import { webVitalsMonitor } from './webVitalsMonitor';
import { 
  apiPerformanceMonitor,
  componentPerformanceMonitor,
  bundlePerformanceMonitor,
  memoryPerformanceMonitor,
  measure 
} from './customMetrics';

/**
 * Main hook for performance monitoring integration
 * Connects all performance monitors to the Zustand store
 */
export function usePerformanceMonitoring() {
  const {
    recordWebVital,
    recordCustomMetric,
    recordAPIMetric,
    recordComponentMetric,
    recordBundleMetrics,
  } = usePerformanceActions();

  useEffect(() => {
    // Set up Web Vitals monitoring
    const stopWebVitals = webVitalsMonitor.startMonitoring(recordWebVital);

    // Set up API performance monitoring
    const stopAPIMonitoring = apiPerformanceMonitor.onMetric(recordAPIMetric);

    // Set up component performance monitoring
    const stopComponentMonitoring = componentPerformanceMonitor.onMetric(recordComponentMetric);

    // Set up bundle performance monitoring
    const stopBundleMonitoring = bundlePerformanceMonitor.onMetrics(recordBundleMetrics);

    // Set up memory monitoring
    const stopMemoryMonitoring = memoryPerformanceMonitor.onMetric(recordCustomMetric);

    // Start periodic monitoring
    const stopPeriodicBundle = bundlePerformanceMonitor.startPeriodicMonitoring(300000); // Every 5 minutes
    const stopPeriodicMemory = memoryPerformanceMonitor.startPeriodicMonitoring(60000); // Every minute

    return () => {
      stopWebVitals();
      stopAPIMonitoring();
      stopComponentMonitoring();
      stopBundleMonitoring();
      stopMemoryMonitoring();
      stopPeriodicBundle();
      stopPeriodicMemory();
    };
  }, [recordWebVital, recordCustomMetric, recordAPIMetric, recordComponentMetric, recordBundleMetrics]);

  // Return utilities for manual performance tracking
  return {
    measureAsync: useCallback(async <T>(
      label: string, 
      fn: () => Promise<T>, 
      metadata?: Record<string, any>
    ) => {
      const { result, metric } = await measure.asyncFunction(label, fn, metadata);
      recordCustomMetric(metric);
      return result;
    }, [recordCustomMetric]),

    measureSync: useCallback(<T>(
      label: string, 
      fn: () => T, 
      metadata?: Record<string, any>
    ) => {
      const { result, metric } = measure.syncFunction(label, fn, metadata);
      recordCustomMetric(metric);
      return result;
    }, [recordCustomMetric]),

    startTiming: useCallback((label: string) => {
      const timer = measure.time(label);
      return {
        end: (metadata?: Record<string, any>) => {
          const metric = timer.end(metadata);
          recordCustomMetric(metric);
          return metric;
        }
      };
    }, [recordCustomMetric]),

    recordMetric: recordCustomMetric,
  };
}

/**
 * Hook for component-level performance monitoring
 */
export function useComponentPerformance(componentName: string) {
  const { recordComponentMetric } = usePerformanceActions();

  // Track component mount time
  useEffect(() => {
    const startTime = performance.now();
    
    return () => {
      const mountTime = performance.now() - startTime;
      recordComponentMetric({
        componentName,
        mountTime,
        renderTime: 0,
        timestamp: Date.now(),
      });
    };
  }, [componentName, recordComponentMetric]);

  return {
    // Utility to measure render operations
    measureRender: useCallback(<T>(operation: () => T) => {
      const startTime = performance.now();
      const result = operation();
      const renderTime = performance.now() - startTime;
      
      recordComponentMetric({
        componentName,
        mountTime: 0,
        renderTime,
        timestamp: Date.now(),
      });
      
      return result;
    }, [componentName, recordComponentMetric]),

    // Utility to measure async operations
    measureAsync: useCallback(async <T>(operation: () => Promise<T>, label: string = 'async') => {
      const startTime = performance.now();
      const result = await operation();
      const duration = performance.now() - startTime;
      
      recordComponentMetric({
        componentName: `${componentName}:${label}`,
        mountTime: 0,
        renderTime: duration,
        timestamp: Date.now(),
      });
      
      return result;
    }, [componentName, recordComponentMetric]),
  };
}

/**
 * Hook for API call performance monitoring
 */
export function useAPIPerformanceMonitoring() {
  const { recordAPIMetric } = usePerformanceActions();

  return {
    // Enhanced fetch with automatic performance tracking
    fetchWithMetrics: useCallback(async (
      input: RequestInfo | URL, 
      init?: RequestInit
    ) => {
      const startTime = performance.now();
      const url = typeof input === 'string' ? input : 
                  input instanceof URL ? input.toString() : 
                  input.url;
      const method = init?.method || 'GET';

      try {
        const response = await fetch(input, init);
        
        recordAPIMetric({
          endpoint: url,
          method,
          responseTime: performance.now() - startTime,
          status: response.status,
          timestamp: Date.now(),
          success: response.ok,
        });

        return response;
      } catch (error) {
        recordAPIMetric({
          endpoint: url,
          method,
          responseTime: performance.now() - startTime,
          status: 0,
          timestamp: Date.now(),
          success: false,
        });
        throw error;
      }
    }, [recordAPIMetric]),

    // Manual API metric recording
    recordAPICall: recordAPIMetric,
  };
}

/**
 * Hook for lazy-loaded component performance tracking
 */
export function useLazyLoadPerformance() {
  const { recordCustomMetric } = usePerformanceActions();

  return {
    // Track lazy component loading time
    trackLazyLoad: useCallback((componentName: string, loadPromise: Promise<any>) => {
      const startTime = performance.now();
      
      return loadPromise.then((result) => {
        const loadTime = performance.now() - startTime;
        
        recordCustomMetric({
          name: `lazy_load.${componentName}`,
          value: loadTime,
          timestamp: Date.now(),
          metadata: {
            type: 'lazy_component_load',
            component: componentName,
          },
        });
        
        return result;
      }).catch((error) => {
        const loadTime = performance.now() - startTime;
        
        recordCustomMetric({
          name: `lazy_load_error.${componentName}`,
          value: loadTime,
          timestamp: Date.now(),
          metadata: {
            type: 'lazy_component_load_error',
            component: componentName,
            error: error.message,
          },
        });
        
        throw error;
      });
    }, [recordCustomMetric]),
  };
}

/**
 * Hook for database/query performance monitoring
 */
export function useQueryPerformanceMonitoring() {
  const { recordCustomMetric } = usePerformanceActions();

  return {
    // Track query execution time
    trackQuery: useCallback(async <T>(
      queryName: string,
      queryFn: () => Promise<T>,
      metadata?: Record<string, any>
    ) => {
      const startTime = performance.now();
      
      try {
        const result = await queryFn();
        const queryTime = performance.now() - startTime;
        
        recordCustomMetric({
          name: `query.${queryName}`,
          value: queryTime,
          timestamp: Date.now(),
          metadata: {
            type: 'database_query',
            query: queryName,
            success: true,
            ...metadata,
          },
        });
        
        return result;
      } catch (error) {
        const queryTime = performance.now() - startTime;
        
        recordCustomMetric({
          name: `query_error.${queryName}`,
          value: queryTime,
          timestamp: Date.now(),
          metadata: {
            type: 'database_query_error',
            query: queryName,
            success: false,
            error: (error as Error).message,
            ...metadata,
          },
        });
        
        throw error;
      }
    }, [recordCustomMetric]),
  };
}