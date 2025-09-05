import { 
  CustomMetric, 
  APIPerformanceMetric, 
  ComponentPerformanceMetric,
  BundleMetrics 
} from '@/stores/types';

/**
 * Performance timing utility for measuring custom metrics
 */
export class PerformanceTiming {
  private startTimes: Map<string, number> = new Map();

  /**
   * Start timing a custom metric
   */
  start(label: string): void {
    this.startTimes.set(label, performance.now());
  }

  /**
   * End timing and return the duration
   */
  end(label: string): number {
    const startTime = this.startTimes.get(label);
    if (!startTime) {
      console.warn(`[PerformanceTiming] No start time found for "${label}"`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.startTimes.delete(label);
    return duration;
  }

  /**
   * Get a custom metric object
   */
  getMetric(label: string, metadata?: Record<string, any>): CustomMetric {
    const duration = this.end(label);
    return {
      name: label,
      value: duration,
      timestamp: Date.now(),
      metadata,
    };
  }
}

/**
 * API Performance Monitor
 */
export class APIPerformanceMonitor {
  private callbacks: Set<(metric: APIPerformanceMetric) => void> = new Set();

  /**
   * Add a callback to be notified of API performance metrics
   */
  onMetric(callback: (metric: APIPerformanceMetric) => void): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  /**
   * Record an API call performance
   */
  recordAPICall(
    endpoint: string,
    method: string,
    startTime: number,
    status: number,
    success: boolean = true
  ): void {
    const responseTime = performance.now() - startTime;
    
    const metric: APIPerformanceMetric = {
      endpoint,
      method,
      responseTime,
      status,
      timestamp: Date.now(),
      success,
    };

    this.callbacks.forEach(callback => {
      try {
        callback(metric);
      } catch (error) {
        console.error('[APIPerformanceMonitor] Error in callback:', error);
      }
    });
  }

  /**
   * Wrap fetch to automatically monitor API calls
   */
  wrapFetch(): void {
    if (typeof window === 'undefined' || window.fetch.__wrapped) {
      return;
    }

    const originalFetch = window.fetch;
    const self = this;

    window.fetch = async function(input: RequestInfo | URL, init?: RequestInit) {
      const startTime = performance.now();
      const url = typeof input === 'string' ? input : 
                  input instanceof URL ? input.toString() : 
                  input.url;
      const method = init?.method || 'GET';

      try {
        const response = await originalFetch(input, init);
        
        self.recordAPICall(
          url,
          method,
          startTime,
          response.status,
          response.ok
        );

        return response;
      } catch (error) {
        self.recordAPICall(url, method, startTime, 0, false);
        throw error;
      }
    };

    (window.fetch as any).__wrapped = true;
  }
}

/**
 * Component Performance Monitor using React DevTools profiler
 */
export class ComponentPerformanceMonitor {
  private callbacks: Set<(metric: ComponentPerformanceMetric) => void> = new Set();
  private componentStartTimes: Map<string, number> = new Map();

  /**
   * Add a callback to be notified of component performance metrics
   */
  onMetric(callback: (metric: ComponentPerformanceMetric) => void): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  /**
   * Record component mount time
   */
  recordComponentMount(componentName: string, mountTime: number): void {
    const metric: ComponentPerformanceMetric = {
      componentName,
      mountTime,
      renderTime: 0, // Will be updated on render
      timestamp: Date.now(),
    };

    this.callbacks.forEach(callback => {
      try {
        callback(metric);
      } catch (error) {
        console.error('[ComponentPerformanceMonitor] Error in callback:', error);
      }
    });
  }

  /**
   * Record component render time
   */
  recordComponentRender(
    componentName: string, 
    renderTime: number, 
    updateTime?: number
  ): void {
    const metric: ComponentPerformanceMetric = {
      componentName,
      mountTime: 0, // Previous mount time
      renderTime,
      updateTime,
      timestamp: Date.now(),
    };

    this.callbacks.forEach(callback => {
      try {
        callback(metric);
      } catch (error) {
        console.error('[ComponentPerformanceMonitor] Error in callback:', error);
      }
    });
  }

  /**
   * Start timing a component operation
   */
  startComponentTiming(componentName: string, operation: string = 'render'): void {
    const key = `${componentName}:${operation}`;
    this.componentStartTimes.set(key, performance.now());
  }

  /**
   * End timing a component operation
   */
  endComponentTiming(
    componentName: string, 
    operation: string = 'render',
    metadata?: Record<string, any>
  ): number {
    const key = `${componentName}:${operation}`;
    const startTime = this.componentStartTimes.get(key);
    
    if (!startTime) {
      console.warn(`[ComponentPerformanceMonitor] No start time found for "${key}"`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.componentStartTimes.delete(key);

    // Record the metric
    if (operation === 'mount') {
      this.recordComponentMount(componentName, duration);
    } else if (operation === 'render') {
      this.recordComponentRender(componentName, duration);
    } else if (operation === 'update') {
      this.recordComponentRender(componentName, 0, duration);
    }

    return duration;
  }
}

/**
 * Bundle Performance Monitor
 */
export class BundlePerformanceMonitor {
  private callbacks: Set<(metrics: BundleMetrics) => void> = new Set();

  /**
   * Add a callback to be notified of bundle metrics
   */
  onMetrics(callback: (metrics: BundleMetrics) => void): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  /**
   * Collect bundle metrics using Navigation Timing API
   */
  collectBundleMetrics(): BundleMetrics | null {
    if (typeof window === 'undefined' || !window.performance) {
      return null;
    }

    const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const resources = window.performance.getEntriesByType('resource') as PerformanceResourceTiming[];

    // Calculate sizes and load times
    let jsSize = 0;
    let cssSize = 0;
    let imageSize = 0;
    const chunkSizes: Record<string, number> = {};
    const loadTimes: Record<string, number> = {};

    resources.forEach((resource) => {
      const url = new URL(resource.name);
      const loadTime = resource.responseEnd - resource.startTime;
      const size = resource.transferSize || resource.encodedBodySize || 0;

      loadTimes[url.pathname] = loadTime;

      if (url.pathname.endsWith('.js')) {
        jsSize += size;
        chunkSizes[url.pathname] = size;
      } else if (url.pathname.endsWith('.css')) {
        cssSize += size;
        chunkSizes[url.pathname] = size;
      } else if (/\.(png|jpg|jpeg|gif|svg|webp)$/i.test(url.pathname)) {
        imageSize += size;
      }
    });

    const metrics: BundleMetrics = {
      totalSize: jsSize + cssSize + imageSize,
      jsSize,
      cssSize,
      imageSize,
      chunkSizes,
      loadTimes,
      timestamp: Date.now(),
    };

    this.callbacks.forEach(callback => {
      try {
        callback(metrics);
      } catch (error) {
        console.error('[BundlePerformanceMonitor] Error in callback:', error);
      }
    });

    return metrics;
  }

  /**
   * Start periodic bundle monitoring
   */
  startPeriodicMonitoring(intervalMs: number = 60000): () => void {
    const interval = setInterval(() => {
      this.collectBundleMetrics();
    }, intervalMs);

    // Collect initial metrics
    setTimeout(() => this.collectBundleMetrics(), 2000);

    return () => clearInterval(interval);
  }
}

/**
 * Memory Performance Monitor
 */
export class MemoryPerformanceMonitor {
  private callbacks: Set<(metric: CustomMetric) => void> = new Set();

  /**
   * Add a callback to be notified of memory metrics
   */
  onMetric(callback: (metric: CustomMetric) => void): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  /**
   * Collect memory usage metrics
   */
  collectMemoryMetrics(): CustomMetric[] {
    const metrics: CustomMetric[] = [];

    if (typeof window !== 'undefined' && 'memory' in window.performance) {
      const memory = (window.performance as any).memory;
      
      metrics.push({
        name: 'memory.used',
        value: memory.usedJSHeapSize,
        timestamp: Date.now(),
        metadata: { unit: 'bytes' },
      });

      metrics.push({
        name: 'memory.total',
        value: memory.totalJSHeapSize,
        timestamp: Date.now(),
        metadata: { unit: 'bytes' },
      });

      metrics.push({
        name: 'memory.limit',
        value: memory.jsHeapSizeLimit,
        timestamp: Date.now(),
        metadata: { unit: 'bytes' },
      });

      metrics.push({
        name: 'memory.usage_ratio',
        value: memory.usedJSHeapSize / memory.jsHeapSizeLimit,
        timestamp: Date.now(),
        metadata: { unit: 'ratio' },
      });
    }

    metrics.forEach(metric => {
      this.callbacks.forEach(callback => {
        try {
          callback(metric);
        } catch (error) {
          console.error('[MemoryPerformanceMonitor] Error in callback:', error);
        }
      });
    });

    return metrics;
  }

  /**
   * Start periodic memory monitoring
   */
  startPeriodicMonitoring(intervalMs: number = 30000): () => void {
    const interval = setInterval(() => {
      this.collectMemoryMetrics();
    }, intervalMs);

    return () => clearInterval(interval);
  }
}

// Singleton instances
export const performanceTiming = new PerformanceTiming();
export const apiPerformanceMonitor = new APIPerformanceMonitor();
export const componentPerformanceMonitor = new ComponentPerformanceMonitor();
export const bundlePerformanceMonitor = new BundlePerformanceMonitor();
export const memoryPerformanceMonitor = new MemoryPerformanceMonitor();

// Auto-initialize in browser environment
if (typeof window !== 'undefined') {
  // Wrap fetch for automatic API monitoring
  apiPerformanceMonitor.wrapFetch();
  
  // Start bundle monitoring
  setTimeout(() => {
    bundlePerformanceMonitor.collectBundleMetrics();
  }, 3000); // Wait for initial page load
}

/**
 * Utility functions for common performance measurements
 */
export const measure = {
  /**
   * Measure async function execution time
   */
  async asyncFunction<T>(
    label: string,
    fn: () => Promise<T>,
    metadata?: Record<string, any>
  ): Promise<{ result: T; metric: CustomMetric }> {
    performanceTiming.start(label);
    const result = await fn();
    const metric = performanceTiming.getMetric(label, metadata);
    return { result, metric };
  },

  /**
   * Measure sync function execution time
   */
  syncFunction<T>(
    label: string,
    fn: () => T,
    metadata?: Record<string, any>
  ): { result: T; metric: CustomMetric } {
    performanceTiming.start(label);
    const result = fn();
    const metric = performanceTiming.getMetric(label, metadata);
    return { result, metric };
  },

  /**
   * Measure code block execution time
   */
  time: (label: string) => {
    performanceTiming.start(label);
    return {
      end: (metadata?: Record<string, any>) => performanceTiming.getMetric(label, metadata)
    };
  },
};