#!/usr/bin/env node

/**
 * Performance Monitoring System Test Script
 * Runs comprehensive tests for performance monitoring infrastructure
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  testPattern: 'src/__tests__/performance/**/*.test.ts',
  outputDir: 'performance-reports',
  thresholds: {
    testExecution: 30000,    // 30 seconds max for all performance tests
    memoryUsage: 200 * 1024 * 1024, // 200MB max memory usage
  },
};

class PerformanceMonitoringTestRunner {
  constructor() {
    this.outputDir = path.join(process.cwd(), CONFIG.outputDir);
    this.ensureOutputDirectory();
  }

  ensureOutputDirectory() {
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  /**
   * Run all performance monitoring tests
   */
  async runTests() {
    console.log('🚀 Starting Performance Monitoring Tests...\n');

    const startTime = Date.now();
    const initialMemory = process.memoryUsage();

    try {
      // Run Jest with performance test pattern
      console.log('📋 Running Jest performance tests...');
      
      const jestCommand = `npx jest ${CONFIG.testPattern} --verbose --detectOpenHandles --forceExit --maxWorkers=1`;
      
      console.log(`Command: ${jestCommand}\n`);

      const testOutput = execSync(jestCommand, {
        encoding: 'utf8',
        stdio: 'pipe',
        timeout: CONFIG.thresholds.testExecution,
      });

      const endTime = Date.now();
      const finalMemory = process.memoryUsage();
      const executionTime = endTime - startTime;

      console.log('✅ Performance monitoring tests completed successfully\n');

      // Generate performance report
      const report = this.generateReport(
        testOutput,
        executionTime,
        initialMemory,
        finalMemory
      );

      this.saveReport(report);
      this.displaySummary(report);

      return report;
    } catch (error) {
      console.error('❌ Performance monitoring tests failed:', error.message);

      const endTime = Date.now();
      const executionTime = endTime - startTime;

      const failureReport = {
        success: false,
        executionTime,
        error: error.message,
        timestamp: new Date().toISOString(),
      };

      this.saveReport(failureReport, 'failure-report.json');
      
      throw error;
    }
  }

  /**
   * Generate comprehensive performance report
   */
  generateReport(testOutput, executionTime, initialMemory, finalMemory) {
    const report = {
      success: true,
      timestamp: new Date().toISOString(),
      executionTime,
      memoryUsage: {
        initial: initialMemory,
        final: finalMemory,
        delta: {
          rss: finalMemory.rss - initialMemory.rss,
          heapTotal: finalMemory.heapTotal - initialMemory.heapTotal,
          heapUsed: finalMemory.heapUsed - initialMemory.heapUsed,
          external: finalMemory.external - initialMemory.external,
        },
      },
      performance: {
        executionTimeThreshold: CONFIG.thresholds.testExecution,
        memoryThreshold: CONFIG.thresholds.memoryUsage,
        executionTimePass: executionTime < CONFIG.thresholds.testExecution,
        memoryPass: finalMemory.heapUsed < CONFIG.thresholds.memoryUsage,
      },
      testResults: this.parseTestOutput(testOutput),
      recommendations: [],
    };

    // Add performance recommendations
    if (!report.performance.executionTimePass) {
      report.recommendations.push(
        `Test execution time (${executionTime}ms) exceeded threshold (${CONFIG.thresholds.testExecution}ms). Consider optimizing test performance.`
      );
    }

    if (!report.performance.memoryPass) {
      report.recommendations.push(
        `Memory usage (${this.formatBytes(finalMemory.heapUsed)}) exceeded threshold (${this.formatBytes(CONFIG.thresholds.memoryUsage)}). Check for memory leaks.`
      );
    }

    if (report.memoryUsage.delta.heapUsed > 50 * 1024 * 1024) { // 50MB increase
      report.recommendations.push(
        'Significant memory increase detected during tests. Investigate potential memory leaks.'
      );
    }

    return report;
  }

  /**
   * Parse Jest test output to extract metrics
   */
  parseTestOutput(output) {
    const results = {
      testsRun: 0,
      testsPassed: 0,
      testsFailed: 0,
      totalTests: 0,
      suites: 0,
      duration: 0,
    };

    try {
      // Parse Jest output for test results
      const lines = output.split('\n');
      
      for (const line of lines) {
        if (line.includes('Test Suites:')) {
          const match = line.match(/(\d+) passed.*?(\d+) total/);
          if (match) {
            results.suites = parseInt(match[2]);
          }
        } else if (line.includes('Tests:')) {
          const passedMatch = line.match(/(\d+) passed/);
          const failedMatch = line.match(/(\d+) failed/);
          const totalMatch = line.match(/(\d+) total/);
          
          if (passedMatch) results.testsPassed = parseInt(passedMatch[1]);
          if (failedMatch) results.testsFailed = parseInt(failedMatch[1]);
          if (totalMatch) results.totalTests = parseInt(totalMatch[1]);
        } else if (line.includes('Time:')) {
          const timeMatch = line.match(/Time:\s*([\d.]+)s/);
          if (timeMatch) {
            results.duration = parseFloat(timeMatch[1]) * 1000; // Convert to ms
          }
        }
      }

      results.testsRun = results.testsPassed + results.testsFailed;
    } catch (error) {
      console.warn('Warning: Could not parse test output completely');
    }

    return results;
  }

  /**
   * Save report to file
   */
  saveReport(report, filename = 'performance-monitoring-test-report.json') {
    const reportPath = path.join(this.outputDir, filename);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`📄 Report saved to: ${reportPath}`);
  }

  /**
   * Display test summary
   */
  displaySummary(report) {
    console.log('\n📊 Performance Monitoring Test Summary');
    console.log('=' .repeat(60));
    console.log(`Execution Time: ${report.executionTime}ms`);
    console.log(`Memory Usage: ${this.formatBytes(report.memoryUsage.final.heapUsed)}`);
    console.log(`Memory Delta: ${this.formatBytes(report.memoryUsage.delta.heapUsed)}`);
    console.log('');
    console.log(`Test Suites: ${report.testResults.suites}`);
    console.log(`Tests Run: ${report.testResults.testsRun}`);
    console.log(`Tests Passed: ${report.testResults.testsPassed}`);
    console.log(`Tests Failed: ${report.testResults.testsFailed}`);
    console.log(`Test Duration: ${report.testResults.duration}ms`);

    console.log('\n🎯 Performance Thresholds');
    console.log(`Execution Time: ${report.performance.executionTimePass ? '✅' : '❌'} ${report.executionTime}ms / ${CONFIG.thresholds.testExecution}ms`);
    console.log(`Memory Usage: ${report.performance.memoryPass ? '✅' : '❌'} ${this.formatBytes(report.memoryUsage.final.heapUsed)} / ${this.formatBytes(CONFIG.thresholds.memoryUsage)}`);

    if (report.recommendations.length > 0) {
      console.log('\n💡 Recommendations');
      report.recommendations.forEach((rec, index) => {
        console.log(`${index + 1}. ${rec}`);
      });
    }

    console.log('=' .repeat(60));
  }

  /**
   * Format bytes for display
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Run performance monitoring system validation
   */
  async runSystemValidation() {
    console.log('🔍 Running Performance Monitoring System Validation...\n');

    const validations = [
      this.validateWebVitalsIntegration,
      this.validateCustomMetricsCollection,
      this.validateRegressionDetection,
      this.validateBundleMonitoring,
      this.validateDataPersistence,
    ];

    const results = [];

    for (const validation of validations) {
      try {
        const result = await validation.call(this);
        results.push(result);
        console.log(`${result.passed ? '✅' : '❌'} ${result.name}: ${result.message}`);
      } catch (error) {
        console.error(`❌ Validation failed: ${error.message}`);
        results.push({
          name: validation.name || 'Unknown Validation',
          passed: false,
          error: error.message,
        });
      }
    }

    const passedValidations = results.filter(r => r.passed).length;
    console.log(`\n📋 Validation Summary: ${passedValidations}/${results.length} passed`);

    return results;
  }

  /**
   * Validate Web Vitals integration
   */
  async validateWebVitalsIntegration() {
    // Check if web-vitals is properly installed and configured
    try {
      const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      const hasWebVitals = packageJson.dependencies && packageJson.dependencies['web-vitals'];
      
      if (!hasWebVitals) {
        return {
          name: 'Web Vitals Integration',
          passed: false,
          message: 'web-vitals dependency not found in package.json',
        };
      }

      // Check if monitoring files exist
      const monitoringFiles = [
        'src/lib/performance/webVitalsMonitor.ts',
        'src/stores/slices/performanceSlice.ts',
      ];

      for (const file of monitoringFiles) {
        if (!fs.existsSync(file)) {
          return {
            name: 'Web Vitals Integration',
            passed: false,
            message: `Required file not found: ${file}`,
          };
        }
      }

      return {
        name: 'Web Vitals Integration',
        passed: true,
        message: 'Web Vitals monitoring properly integrated',
      };
    } catch (error) {
      return {
        name: 'Web Vitals Integration',
        passed: false,
        message: `Validation error: ${error.message}`,
      };
    }
  }

  /**
   * Validate custom metrics collection
   */
  async validateCustomMetricsCollection() {
    try {
      const customMetricsFile = 'src/lib/performance/customMetrics.ts';
      
      if (!fs.existsSync(customMetricsFile)) {
        return {
          name: 'Custom Metrics Collection',
          passed: false,
          message: 'Custom metrics file not found',
        };
      }

      const content = fs.readFileSync(customMetricsFile, 'utf8');
      
      // Check for essential classes
      const requiredClasses = [
        'PerformanceTiming',
        'APIPerformanceMonitor',
        'ComponentPerformanceMonitor',
        'BundlePerformanceMonitor',
        'MemoryPerformanceMonitor',
      ];

      for (const className of requiredClasses) {
        if (!content.includes(`class ${className}`)) {
          return {
            name: 'Custom Metrics Collection',
            passed: false,
            message: `Required class not found: ${className}`,
          };
        }
      }

      return {
        name: 'Custom Metrics Collection',
        passed: true,
        message: 'Custom metrics collection properly implemented',
      };
    } catch (error) {
      return {
        name: 'Custom Metrics Collection',
        passed: false,
        message: `Validation error: ${error.message}`,
      };
    }
  }

  /**
   * Validate regression detection system
   */
  async validateRegressionDetection() {
    try {
      const regressionFile = 'src/lib/performance/regressionDetection.ts';
      
      if (!fs.existsSync(regressionFile)) {
        return {
          name: 'Regression Detection',
          passed: false,
          message: 'Regression detection file not found',
        };
      }

      const content = fs.readFileSync(regressionFile, 'utf8');
      
      // Check for essential functions
      const requiredMethods = [
        'detectWebVitalsRegressions',
        'detectAPIRegressions',
        'detectBundleRegressions',
        'generateRegressionReport',
      ];

      for (const method of requiredMethods) {
        if (!content.includes(method)) {
          return {
            name: 'Regression Detection',
            passed: false,
            message: `Required method not found: ${method}`,
          };
        }
      }

      return {
        name: 'Regression Detection',
        passed: true,
        message: 'Regression detection system properly implemented',
      };
    } catch (error) {
      return {
        name: 'Regression Detection',
        passed: false,
        message: `Validation error: ${error.message}`,
      };
    }
  }

  /**
   * Validate bundle monitoring
   */
  async validateBundleMonitoring() {
    try {
      const bundleScript = 'scripts/bundle-monitor.js';
      
      if (!fs.existsSync(bundleScript)) {
        return {
          name: 'Bundle Monitoring',
          passed: false,
          message: 'Bundle monitoring script not found',
        };
      }

      // Check if script is executable
      const stats = fs.statSync(bundleScript);
      const isExecutable = !!(stats.mode & parseInt('111', 8));

      if (!isExecutable) {
        return {
          name: 'Bundle Monitoring',
          passed: false,
          message: 'Bundle monitoring script is not executable',
        };
      }

      // Check package.json scripts
      const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      const hasBundleMonitorScript = packageJson.scripts && packageJson.scripts['bundle-monitor'];

      if (!hasBundleMonitorScript) {
        return {
          name: 'Bundle Monitoring',
          passed: false,
          message: 'bundle-monitor script not found in package.json',
        };
      }

      return {
        name: 'Bundle Monitoring',
        passed: true,
        message: 'Bundle monitoring properly configured',
      };
    } catch (error) {
      return {
        name: 'Bundle Monitoring',
        passed: false,
        message: `Validation error: ${error.message}`,
      };
    }
  }

  /**
   * Validate data persistence
   */
  async validateDataPersistence() {
    try {
      const persistenceFile = 'src/lib/performance/performancePersistence.ts';
      
      if (!fs.existsSync(persistenceFile)) {
        return {
          name: 'Data Persistence',
          passed: false,
          message: 'Performance persistence file not found',
        };
      }

      const content = fs.readFileSync(persistenceFile, 'utf8');
      
      // Check for essential functionality
      const requiredFeatures = [
        'class PerformanceDB',
        'storeWebVital',
        'storeCustomMetric',
        'storeAPIMetric',
        'storeBundleMetrics',
        'exportData',
      ];

      for (const feature of requiredFeatures) {
        if (!content.includes(feature)) {
          return {
            name: 'Data Persistence',
            passed: false,
            message: `Required feature not found: ${feature}`,
          };
        }
      }

      return {
        name: 'Data Persistence',
        passed: true,
        message: 'Data persistence properly implemented',
      };
    } catch (error) {
      return {
        name: 'Data Persistence',
        passed: false,
        message: `Validation error: ${error.message}`,
      };
    }
  }
}

// CLI execution
if (require.main === module) {
  const runner = new PerformanceMonitoringTestRunner();
  
  const args = process.argv.slice(2);
  const shouldRunValidation = args.includes('--validate');
  const shouldRunTests = !args.includes('--validate-only');

  async function runAll() {
    let allPassed = true;

    try {
      if (shouldRunTests) {
        const testReport = await runner.runTests();
        if (!testReport.performance.executionTimePass || !testReport.performance.memoryPass) {
          allPassed = false;
        }
      }

      if (shouldRunValidation) {
        const validationResults = await runner.runSystemValidation();
        const failedValidations = validationResults.filter(r => !r.passed);
        if (failedValidations.length > 0) {
          allPassed = false;
        }
      }

      if (allPassed) {
        console.log('\n✅ All performance monitoring tests and validations passed');
        process.exit(0);
      } else {
        console.log('\n❌ Some performance monitoring tests or validations failed');
        process.exit(1);
      }
    } catch (error) {
      console.error('\n❌ Performance monitoring tests failed:', error.message);
      process.exit(1);
    }
  }

  runAll();
}

module.exports = PerformanceMonitoringTestRunner;