import { onCLS, onFCP, onFID, onLCP, onTTFB, onINP, type Metric } from 'web-vitals';
import { WebVital, PerformanceThresholds } from '@/stores/types';

// Web Vitals thresholds based on Core Web Vitals program
const WEB_VITALS_THRESHOLDS: Record<string, { good: number; poor: number }> = {
  CLS: { good: 0.1, poor: 0.25 },
  FCP: { good: 1800, poor: 3000 },
  FID: { good: 100, poor: 300 },
  LCP: { good: 2500, poor: 4000 },
  TTFB: { good: 800, poor: 1800 },
  INP: { good: 200, poor: 500 },
};

export type WebVitalName = 'CLS' | 'FCP' | 'FID' | 'LCP' | 'TTFB' | 'INP';

/**
 * Convert web-vitals metric to our WebVital type with rating
 */
function convertMetricToWebVital(metric: Metric): WebVital {
  const thresholds = WEB_VITALS_THRESHOLDS[metric.name];
  
  let rating: WebVital['rating'] = 'good';
  if (thresholds) {
    if (metric.value > thresholds.poor) {
      rating = 'poor';
    } else if (metric.value > thresholds.good) {
      rating = 'needs-improvement';
    }
  }

  return {
    name: metric.name,
    value: metric.value,
    rating,
    timestamp: Date.now(),
    id: metric.id,
    delta: metric.delta,
  };
}

/**
 * Web Vitals Monitor class for comprehensive performance tracking
 */
export class WebVitalsMonitor {
  private callbacks: Set<(vital: WebVital) => void> = new Set();
  private isActive: boolean = false;
  private collectedMetrics: Map<string, WebVital> = new Map();

  constructor() {
    this.setupMetricCollectors();
  }

  /**
   * Start monitoring Web Vitals
   */
  startMonitoring(callback: (vital: WebVital) => void): void {
    this.callbacks.add(callback);
    
    if (!this.isActive) {
      this.isActive = true;
      console.log('[WebVitals] Monitoring started');
    }
  }

  /**
   * Stop monitoring Web Vitals
   */
  stopMonitoring(callback?: (vital: WebVital) => void): void {
    if (callback) {
      this.callbacks.delete(callback);
    } else {
      this.callbacks.clear();
    }

    if (this.callbacks.size === 0) {
      this.isActive = false;
      console.log('[WebVitals] Monitoring stopped');
    }
  }

  /**
   * Get the latest collected metrics
   */
  getLatestMetrics(): Record<string, WebVital> {
    return Object.fromEntries(this.collectedMetrics);
  }

  /**
   * Calculate overall performance score based on Web Vitals
   */
  calculateScore(): number {
    const metrics = Array.from(this.collectedMetrics.values());
    
    if (metrics.length === 0) return 100;

    const scores = metrics.map(metric => {
      switch (metric.rating) {
        case 'good': return 100;
        case 'needs-improvement': return 70;
        case 'poor': return 30;
        default: return 100;
      }
    });

    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  /**
   * Get performance insights and recommendations
   */
  getPerformanceInsights(): {
    score: number;
    issues: string[];
    recommendations: string[];
  } {
    const score = this.calculateScore();
    const issues: string[] = [];
    const recommendations: string[] = [];

    this.collectedMetrics.forEach((metric) => {
      if (metric.rating === 'poor') {
        issues.push(`${metric.name}: ${metric.value}ms (Poor)`);
        
        switch (metric.name) {
          case 'LCP':
            recommendations.push('Optimize images and reduce server response times to improve LCP');
            break;
          case 'FID':
            recommendations.push('Minimize JavaScript execution time to improve FID');
            break;
          case 'CLS':
            recommendations.push('Ensure images and ads have dimensions to prevent layout shifts');
            break;
          case 'FCP':
            recommendations.push('Optimize critical rendering path to improve FCP');
            break;
          case 'TTFB':
            recommendations.push('Optimize server response time and consider CDN usage');
            break;
          case 'INP':
            recommendations.push('Optimize event handlers and reduce main thread blocking');
            break;
        }
      }
    });

    return { score, issues, recommendations };
  }

  private setupMetricCollectors(): void {
    const metricHandler = (metric: Metric) => {
      const webVital = convertMetricToWebVital(metric);
      this.collectedMetrics.set(metric.name, webVital);
      
      // Notify all registered callbacks
      this.callbacks.forEach(callback => {
        try {
          callback(webVital);
        } catch (error) {
          console.error('[WebVitals] Error in callback:', error);
        }
      });
    };

    // Set up metric collectors
    try {
      onCLS(metricHandler);
      onFCP(metricHandler);
      onFID(metricHandler);
      onLCP(metricHandler);
      onTTFB(metricHandler);
      onINP(metricHandler);
    } catch (error) {
      console.error('[WebVitals] Error setting up metric collectors:', error);
    }
  }
}

// Singleton instance
export const webVitalsMonitor = new WebVitalsMonitor();

/**
 * Hook for easy integration with React components
 */
export function useWebVitalsMonitoring(callback: (vital: WebVital) => void) {
  if (typeof window !== 'undefined') {
    webVitalsMonitor.startMonitoring(callback);

    return () => {
      webVitalsMonitor.stopMonitoring(callback);
    };
  }

  return () => {};
}

/**
 * Utility to send Web Vitals to analytics
 */
export function sendToAnalytics(vital: WebVital) {
  // In a real application, you would send this to your analytics service
  console.log('[WebVitals] Analytics:', {
    metric: vital.name,
    value: vital.value,
    rating: vital.rating,
    id: vital.id,
  });

  // Example integration with Google Analytics 4
  if (typeof gtag !== 'undefined') {
    gtag('event', vital.name, {
      event_category: 'Web Vitals',
      value: Math.round(vital.name === 'CLS' ? vital.value * 1000 : vital.value),
      event_label: vital.rating,
      non_interaction: true,
    });
  }
}

/**
 * Debug utility to log all Web Vitals
 */
export function enableWebVitalsDebug() {
  webVitalsMonitor.startMonitoring((vital) => {
    console.group(`[WebVitals] ${vital.name}`);
    console.log(`Value: ${vital.value}`);
    console.log(`Rating: ${vital.rating}`);
    console.log(`ID: ${vital.id}`);
    console.log(`Delta: ${vital.delta}`);
    console.groupEnd();
  });
}

// Auto-start monitoring in development
if (process.env.NODE_ENV === 'development') {
  enableWebVitalsDebug();
}