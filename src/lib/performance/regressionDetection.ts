import { 
  WebVital, 
  CustomMetric, 
  APIPerformanceMetric, 
  BundleMetrics,
  PerformanceRegression,
  PerformanceThresholds
} from '@/stores/types';

/**
 * Configuration for regression detection
 */
export interface RegressionConfig {
  // Statistical thresholds
  webVitalsRegressionThreshold: number; // Percentage increase to trigger regression
  apiRegressionThreshold: number;       // Percentage increase for API response times
  bundleSizeRegressionThreshold: number; // Percentage increase for bundle size
  
  // Sample sizes for comparison
  webVitalsSampleSize: number;          // Number of recent samples to compare
  apiSampleSize: number;                // Number of recent API calls to compare
  
  // Time windows
  comparisonWindowHours: number;        // Hours to look back for comparison baseline
  regressionCooldownHours: number;      // Hours before same regression can be reported again
  
  // Statistical confidence
  confidenceLevel: number;              // Statistical confidence required (0.0-1.0)
  minimumSampleSize: number;            // Minimum samples required for valid comparison
}

const DEFAULT_REGRESSION_CONFIG: RegressionConfig = {
  webVitalsRegressionThreshold: 0.15,   // 15% increase
  apiRegressionThreshold: 0.25,         // 25% increase  
  bundleSizeRegressionThreshold: 0.10,  // 10% increase
  webVitalsSampleSize: 20,
  apiSampleSize: 50,
  comparisonWindowHours: 24,
  regressionCooldownHours: 2,
  confidenceLevel: 0.8,
  minimumSampleSize: 5,
};

/**
 * Statistical utility functions
 */
class StatisticalAnalysis {
  /**
   * Calculate mean of an array of numbers
   */
  static mean(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  /**
   * Calculate standard deviation
   */
  static standardDeviation(values: number[]): number {
    if (values.length < 2) return 0;
    
    const mean = this.mean(values);
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    const variance = this.mean(squaredDiffs);
    
    return Math.sqrt(variance);
  }

  /**
   * Calculate median
   */
  static median(values: number[]): number {
    if (values.length === 0) return 0;
    
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  }

  /**
   * Calculate percentile
   */
  static percentile(values: number[], p: number): number {
    if (values.length === 0) return 0;
    
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil(sorted.length * (p / 100)) - 1;
    
    return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
  }

  /**
   * Perform two-sample t-test to compare means
   */
  static tTest(sample1: number[], sample2: number[]): {
    statistic: number;
    pValue: number;
    significant: boolean;
  } {
    if (sample1.length < 2 || sample2.length < 2) {
      return { statistic: 0, pValue: 1, significant: false };
    }

    const mean1 = this.mean(sample1);
    const mean2 = this.mean(sample2);
    const std1 = this.standardDeviation(sample1);
    const std2 = this.standardDeviation(sample2);
    
    const n1 = sample1.length;
    const n2 = sample2.length;
    
    // Welch's t-test (unequal variances)
    const denominator = Math.sqrt((std1 * std1) / n1 + (std2 * std2) / n2);
    
    if (denominator === 0) {
      return { statistic: 0, pValue: 1, significant: false };
    }
    
    const tStatistic = (mean1 - mean2) / denominator;
    
    // Simplified p-value calculation (normally would use t-distribution)
    const pValue = 2 * (1 - this.normalCDF(Math.abs(tStatistic)));
    
    return {
      statistic: tStatistic,
      pValue,
      significant: pValue < 0.05, // 95% confidence
    };
  }

  /**
   * Normal cumulative distribution function approximation
   */
  static normalCDF(x: number): number {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp(-x * x / 2);
    const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    
    return x > 0 ? 1 - prob : prob;
  }
}

/**
 * Main regression detection engine
 */
export class RegressionDetector {
  private config: RegressionConfig;
  private recentRegressions: Map<string, number> = new Map(); // Track recent regressions for cooldown

  constructor(config: Partial<RegressionConfig> = {}) {
    this.config = { ...DEFAULT_REGRESSION_CONFIG, ...config };
  }

  /**
   * Detect Web Vitals regressions
   */
  detectWebVitalsRegressions(
    webVitals: WebVital[], 
    thresholds: PerformanceThresholds
  ): PerformanceRegression[] {
    const regressions: PerformanceRegression[] = [];
    const now = Date.now();
    const windowStart = now - (this.config.comparisonWindowHours * 60 * 60 * 1000);

    // Group vitals by name
    const vitalsByName = webVitals.reduce((acc, vital) => {
      if (!acc[vital.name]) acc[vital.name] = [];
      acc[vital.name].push(vital);
      return acc;
    }, {} as Record<string, WebVital[]>);

    Object.entries(vitalsByName).forEach(([vitalName, vitals]) => {
      const recentVitals = vitals
        .filter(v => v.timestamp > windowStart)
        .sort((a, b) => a.timestamp - b.timestamp);

      if (recentVitals.length < this.config.minimumSampleSize * 2) {
        return; // Not enough data
      }

      // Split into baseline (first half) and recent (second half)
      const midpoint = Math.floor(recentVitals.length / 2);
      const baseline = recentVitals.slice(0, midpoint).map(v => v.value);
      const recent = recentVitals.slice(midpoint).map(v => v.value);

      // Statistical analysis
      const baselineMean = StatisticalAnalysis.mean(baseline);
      const recentMean = StatisticalAnalysis.mean(recent);
      
      if (baselineMean === 0) return;
      
      const regressionPercentage = (recentMean - baselineMean) / baselineMean;
      
      // Check if regression exceeds threshold
      if (regressionPercentage > this.config.webVitalsRegressionThreshold) {
        // Check statistical significance
        const tTest = StatisticalAnalysis.tTest(baseline, recent);
        
        if (tTest.significant) {
          // Check cooldown period
          const lastReported = this.recentRegressions.get(`web-vital-${vitalName}`);
          const cooldownExpired = !lastReported || 
            (now - lastReported) > (this.config.regressionCooldownHours * 60 * 60 * 1000);

          if (cooldownExpired) {
            const severity = this.calculateSeverity(regressionPercentage, 
              this.config.webVitalsRegressionThreshold);

            regressions.push({
              metric: `Web Vital: ${vitalName}`,
              previousValue: baselineMean,
              currentValue: recentMean,
              regression: regressionPercentage * 100,
              severity,
              timestamp: now,
              resolved: false,
            });

            this.recentRegressions.set(`web-vital-${vitalName}`, now);
          }
        }
      }
    });

    return regressions;
  }

  /**
   * Detect API performance regressions
   */
  detectAPIRegressions(apiMetrics: APIPerformanceMetric[]): PerformanceRegression[] {
    const regressions: PerformanceRegression[] = [];
    const now = Date.now();
    const windowStart = now - (this.config.comparisonWindowHours * 60 * 60 * 1000);

    // Group by endpoint
    const metricsByEndpoint = apiMetrics.reduce((acc, metric) => {
      const key = `${metric.method}:${metric.endpoint}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(metric);
      return acc;
    }, {} as Record<string, APIPerformanceMetric[]>);

    Object.entries(metricsByEndpoint).forEach(([endpoint, metrics]) => {
      const recentMetrics = metrics
        .filter(m => m.timestamp > windowStart && m.success) // Only successful requests
        .sort((a, b) => a.timestamp - b.timestamp)
        .slice(-this.config.apiSampleSize);

      if (recentMetrics.length < this.config.minimumSampleSize * 2) {
        return;
      }

      // Split into baseline and recent
      const midpoint = Math.floor(recentMetrics.length / 2);
      const baseline = recentMetrics.slice(0, midpoint).map(m => m.responseTime);
      const recent = recentMetrics.slice(midpoint).map(m => m.responseTime);

      const baselineMean = StatisticalAnalysis.mean(baseline);
      const recentMean = StatisticalAnalysis.mean(recent);
      
      if (baselineMean === 0) return;
      
      const regressionPercentage = (recentMean - baselineMean) / baselineMean;
      
      if (regressionPercentage > this.config.apiRegressionThreshold) {
        const tTest = StatisticalAnalysis.tTest(baseline, recent);
        
        if (tTest.significant) {
          const lastReported = this.recentRegressions.get(`api-${endpoint}`);
          const cooldownExpired = !lastReported || 
            (now - lastReported) > (this.config.regressionCooldownHours * 60 * 60 * 1000);

          if (cooldownExpired) {
            const severity = this.calculateSeverity(regressionPercentage, 
              this.config.apiRegressionThreshold);

            regressions.push({
              metric: `API: ${endpoint}`,
              previousValue: baselineMean,
              currentValue: recentMean,
              regression: regressionPercentage * 100,
              severity,
              timestamp: now,
              resolved: false,
            });

            this.recentRegressions.set(`api-${endpoint}`, now);
          }
        }
      }
    });

    return regressions;
  }

  /**
   * Detect bundle size regressions
   */
  detectBundleRegressions(bundleMetrics: BundleMetrics[]): PerformanceRegression[] {
    const regressions: PerformanceRegression[] = [];

    if (bundleMetrics.length < 2) {
      return regressions;
    }

    // Compare last two builds
    const recent = bundleMetrics[bundleMetrics.length - 1];
    const previous = bundleMetrics[bundleMetrics.length - 2];

    const totalRegression = (recent.totalSize - previous.totalSize) / previous.totalSize;
    const jsRegression = (recent.jsSize - previous.jsSize) / previous.jsSize;
    const cssRegression = (recent.cssSize - previous.cssSize) / previous.cssSize;

    const now = Date.now();

    // Check total bundle size regression
    if (totalRegression > this.config.bundleSizeRegressionThreshold) {
      const lastReported = this.recentRegressions.get('bundle-total');
      const cooldownExpired = !lastReported || 
        (now - lastReported) > (this.config.regressionCooldownHours * 60 * 60 * 1000);

      if (cooldownExpired) {
        const severity = this.calculateSeverity(totalRegression, 
          this.config.bundleSizeRegressionThreshold);

        regressions.push({
          metric: 'Bundle Size: Total',
          previousValue: previous.totalSize,
          currentValue: recent.totalSize,
          regression: totalRegression * 100,
          severity,
          timestamp: now,
          resolved: false,
        });

        this.recentRegressions.set('bundle-total', now);
      }
    }

    // Check JavaScript bundle regression
    if (jsRegression > this.config.bundleSizeRegressionThreshold) {
      const lastReported = this.recentRegressions.get('bundle-js');
      const cooldownExpired = !lastReported || 
        (now - lastReported) > (this.config.regressionCooldownHours * 60 * 60 * 1000);

      if (cooldownExpired) {
        const severity = this.calculateSeverity(jsRegression, 
          this.config.bundleSizeRegressionThreshold);

        regressions.push({
          metric: 'Bundle Size: JavaScript',
          previousValue: previous.jsSize,
          currentValue: recent.jsSize,
          regression: jsRegression * 100,
          severity,
          timestamp: now,
          resolved: false,
        });

        this.recentRegressions.set('bundle-js', now);
      }
    }

    return regressions;
  }

  /**
   * Calculate regression severity based on magnitude
   */
  private calculateSeverity(
    regressionPercentage: number, 
    threshold: number
  ): PerformanceRegression['severity'] {
    const ratio = regressionPercentage / threshold;
    
    if (ratio >= 3) return 'high';        // 3x threshold or more
    if (ratio >= 1.5) return 'medium';    // 1.5x threshold
    return 'low';                         // Just above threshold
  }

  /**
   * Generate regression analysis report
   */
  generateRegressionReport(
    webVitals: WebVital[],
    apiMetrics: APIPerformanceMetric[],
    bundleMetrics: BundleMetrics[],
    thresholds: PerformanceThresholds
  ): {
    regressions: PerformanceRegression[];
    summary: {
      totalRegressions: number;
      highSeverity: number;
      mediumSeverity: number;
      lowSeverity: number;
      categories: Record<string, number>;
    };
    recommendations: string[];
  } {
    const webVitalRegressions = this.detectWebVitalsRegressions(webVitals, thresholds);
    const apiRegressions = this.detectAPIRegressions(apiMetrics);
    const bundleRegressions = this.detectBundleRegressions(bundleMetrics);

    const allRegressions = [
      ...webVitalRegressions,
      ...apiRegressions,
      ...bundleRegressions
    ];

    // Generate summary
    const summary = {
      totalRegressions: allRegressions.length,
      highSeverity: allRegressions.filter(r => r.severity === 'high').length,
      mediumSeverity: allRegressions.filter(r => r.severity === 'medium').length,
      lowSeverity: allRegressions.filter(r => r.severity === 'low').length,
      categories: {
        'Web Vitals': webVitalRegressions.length,
        'API Performance': apiRegressions.length,
        'Bundle Size': bundleRegressions.length,
      },
    };

    // Generate recommendations
    const recommendations: string[] = [];

    if (webVitalRegressions.length > 0) {
      recommendations.push('Review recent changes affecting Core Web Vitals');
      recommendations.push('Consider optimizing critical rendering path');
    }

    if (apiRegressions.length > 0) {
      recommendations.push('Investigate API performance bottlenecks');
      recommendations.push('Consider implementing response caching');
    }

    if (bundleRegressions.length > 0) {
      recommendations.push('Analyze bundle composition for unnecessary dependencies');
      recommendations.push('Implement code splitting for large modules');
    }

    return {
      regressions: allRegressions,
      summary,
      recommendations,
    };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<RegressionConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Clear regression cooldowns (useful for testing)
   */
  clearCooldowns(): void {
    this.recentRegressions.clear();
  }
}

// Export singleton instance
export const regressionDetector = new RegressionDetector();