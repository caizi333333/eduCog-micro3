/**
 * Comprehensive Test Runner - Flag and State System Validation
 * 
 * Complete test execution and validation script for Task #005 implementation.
 * Runs all test suites with comprehensive reporting and validation.
 * 
 * Test Suite Coverage:
 * - PSW Calculator hardware accuracy tests
 * - Flag Manager integration tests  
 * - State Manager functionality tests
 * - Complete system integration tests
 * - Performance benchmark validation
 * - Error handling and edge case tests
 * 
 * @author EduCog-Micro Simulation Engine - Task #005 Test Runner
 * @version 1.0.0
 */

import { spawn, ChildProcess } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';

// ============================================================================
// TEST CONFIGURATION AND CONSTANTS
// ============================================================================

interface TestSuite {
  name: string;
  description: string;
  filePath: string;
  timeout: number;
  required: boolean;
  category: 'unit' | 'integration' | 'performance' | 'e2e';
}

interface TestResult {
  suite: string;
  passed: boolean;
  duration: number;
  testCount: number;
  passCount: number;
  failCount: number;
  errors: string[];
  warnings: string[];
  coverage?: {
    statements: number;
    branches: number;
    functions: number;
    lines: number;
  };
}

interface ComprehensiveTestReport {
  timestamp: number;
  duration: number;
  totalSuites: number;
  passedSuites: number;
  failedSuites: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  overallCoverage: {
    statements: number;
    branches: number;
    functions: number;
    lines: number;
  };
  results: TestResult[];
  performanceMetrics: {
    averageTestTime: number;
    slowestTest: string;
    fastestTest: string;
    memoryUsage: number;
  };
  recommendations: string[];
  status: 'PASS' | 'FAIL' | 'WARNING';
}

/** Test suite definitions */
const TEST_SUITES: TestSuite[] = [
  {
    name: 'PSW Calculator Tests',
    description: 'Hardware-accurate PSW flag calculation validation',
    filePath: './flags/psw-calculator.test.ts',
    timeout: 30000, // 30 seconds
    required: true,
    category: 'unit'
  },
  {
    name: 'Flag Manager Tests',
    description: 'Unified flag management system integration',
    filePath: './flags/flag-manager.test.ts',
    timeout: 45000, // 45 seconds
    required: true,
    category: 'integration'
  },
  {
    name: 'State Manager Tests',
    description: 'Complete CPU state management with snapshots',
    filePath: './state/state-manager.test.ts',
    timeout: 60000, // 60 seconds
    required: true,
    category: 'integration'
  },
  {
    name: 'System Integration Tests',
    description: 'Complete flag and state system coordination',
    filePath: './flags-state-integration.test.ts',
    timeout: 90000, // 90 seconds
    required: true,
    category: 'e2e'
  },
  {
    name: 'Performance Benchmarks',
    description: 'Performance validation and regression detection',
    filePath: './performance-benchmarks.test.ts',
    timeout: 120000, // 120 seconds
    required: false, // Performance tests are informational
    category: 'performance'
  }
];

/** Performance thresholds for validation */
const PERFORMANCE_THRESHOLDS = {
  MAX_TEST_SUITE_TIME: 120000, // 120 seconds per suite
  MIN_COVERAGE_REQUIRED: 90,   // 90% minimum coverage
  MAX_MEMORY_USAGE: 512 * 1024 * 1024, // 512MB max memory
  MAX_AVERAGE_TEST_TIME: 1000  // 1 second average per test
} as const;

// ============================================================================
// TEST RUNNER IMPLEMENTATION
// ============================================================================

export class ComprehensiveTestRunner {
  private results: TestResult[] = [];
  private startTime: number = 0;
  private totalDuration: number = 0;

  /**
   * Run all test suites with comprehensive validation
   */
  async runAllTests(): Promise<ComprehensiveTestReport> {
    console.log('\n🚀 Starting Comprehensive Test Suite - Task #005 Flag and State System');
    console.log('================================================================================');
    
    this.startTime = Date.now();
    
    try {
      // Validate test environment
      await this.validateTestEnvironment();
      
      // Run each test suite
      for (const suite of TEST_SUITES) {
        console.log(`\n📋 Running ${suite.name}...`);
        console.log(`   Description: ${suite.description}`);
        console.log(`   Category: ${suite.category.toUpperCase()}`);
        console.log(`   Timeout: ${suite.timeout / 1000}s`);
        
        const result = await this.runTestSuite(suite);
        this.results.push(result);
        
        // Display immediate results
        this.displaySuiteResult(result);
        
        // Stop on critical failures if required suite fails
        if (!result.passed && suite.required) {
          console.log(`\n❌ Critical test suite failed: ${suite.name}`);
          console.log('   Stopping execution due to required suite failure.');
          break;
        }
      }
      
      this.totalDuration = Date.now() - this.startTime;
      
      // Generate comprehensive report
      const report = this.generateComprehensiveReport();
      
      // Display final results
      this.displayFinalReport(report);
      
      // Save detailed report
      await this.saveDetailedReport(report);
      
      return report;
      
    } catch (error) {
      console.error('\n💥 Test runner encountered fatal error:', error);
      throw error;
    }
  }

  /**
   * Validate test environment before running tests
   */
  private async validateTestEnvironment(): Promise<void> {
    console.log('\n🔍 Validating test environment...');
    
    // Check Node.js version
    const nodeVersion = process.version;
    console.log(`   Node.js version: ${nodeVersion}`);
    
    // Check available memory
    const memoryUsage = process.memoryUsage();
    console.log(`   Available memory: ${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`);
    
    // Check if Jest is available
    try {
      await fs.access(path.join(process.cwd(), 'node_modules', '.bin', 'jest'));
      console.log('   Jest: Available ✓');
    } catch (error) {
      throw new Error('Jest is not available. Please run npm install.');
    }
    
    // Check test files exist
    for (const suite of TEST_SUITES) {
      try {
        await fs.access(path.join(__dirname, suite.filePath));
        console.log(`   ${suite.name}: Found ✓`);
      } catch (error) {
        throw new Error(`Test file not found: ${suite.filePath}`);
      }
    }
    
    console.log('   Environment validation: PASSED ✓');
  }

  /**
   * Run a single test suite
   */
  private async runTestSuite(suite: TestSuite): Promise<TestResult> {
    const suiteStartTime = Date.now();
    
    return new Promise((resolve) => {
      const jestArgs = [
        '--testPathPattern=' + suite.filePath,
        '--verbose',
        '--coverage',
        '--coverageReporters=json-summary',
        '--detectOpenHandles',
        '--forceExit',
        '--maxWorkers=1' // Ensure consistent performance measurements
      ];

      const jestProcess: ChildProcess = spawn('npx', ['jest', ...jestArgs], {
        cwd: process.cwd(),
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: suite.timeout
      });

      let stdout = '';
      let stderr = '';
      const errors: string[] = [];
      const warnings: string[] = [];

      jestProcess.stdout?.on('data', (data: Buffer) => {
        stdout += data.toString();
      });

      jestProcess.stderr?.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      jestProcess.on('close', (code: number | null) => {
        const duration = Date.now() - suiteStartTime;
        
        // Parse Jest output
        const testResults = this.parseJestOutput(stdout, stderr);
        
        // Extract errors and warnings
        if (stderr) {
          const stderrLines = stderr.split('\n');
          stderrLines.forEach(line => {
            if (line.includes('Error:') || line.includes('Failed:')) {
              errors.push(line.trim());
            } else if (line.includes('Warning:') || line.includes('Warn:')) {
              warnings.push(line.trim());
            }
          });
        }

        const result: TestResult = {
          suite: suite.name,
          passed: code === 0,
          duration,
          testCount: testResults.total,
          passCount: testResults.passed,
          failCount: testResults.failed,
          errors,
          warnings,
          coverage: this.extractCoverageData()
        };

        resolve(result);
      });

      jestProcess.on('error', (error: Error) => {
        const result: TestResult = {
          suite: suite.name,
          passed: false,
          duration: Date.now() - suiteStartTime,
          testCount: 0,
          passCount: 0,
          failCount: 1,
          errors: [error.message],
          warnings: []
        };
        
        resolve(result);
      });

      // Handle timeout
      setTimeout(() => {
        jestProcess.kill('SIGKILL');
        const result: TestResult = {
          suite: suite.name,
          passed: false,
          duration: suite.timeout,
          testCount: 0,
          passCount: 0,
          failCount: 1,
          errors: [`Test suite timed out after ${suite.timeout / 1000}s`],
          warnings: []
        };
        
        resolve(result);
      }, suite.timeout);
    });
  }

  /**
   * Parse Jest output to extract test results
   */
  private parseJestOutput(stdout: string, stderr: string): { total: number; passed: number; failed: number } {
    let total = 0;
    let passed = 0;
    let failed = 0;

    // Look for Jest summary patterns
    const summaryMatch = stdout.match(/Tests:\s+(\d+)\s+failed,\s+(\d+)\s+passed,\s+(\d+)\s+total/);
    if (summaryMatch) {
      failed = parseInt(summaryMatch[1]);
      passed = parseInt(summaryMatch[2]);
      total = parseInt(summaryMatch[3]);
    } else {
      // Alternative pattern
      const passMatch = stdout.match(/(\d+)\s+passing/);
      const failMatch = stdout.match(/(\d+)\s+failing/);
      
      if (passMatch) passed = parseInt(passMatch[1]);
      if (failMatch) failed = parseInt(failMatch[1]);
      total = passed + failed;
    }

    return { total, passed, failed };
  }

  /**
   * Extract coverage data from Jest coverage report
   */
  private extractCoverageData(): TestResult['coverage'] {
    try {
      const coveragePath = path.join(process.cwd(), 'coverage', 'coverage-summary.json');
      const coverageData = require(coveragePath);
      
      return {
        statements: coverageData.total.statements.pct,
        branches: coverageData.total.branches.pct,
        functions: coverageData.total.functions.pct,
        lines: coverageData.total.lines.pct
      };
    } catch (error) {
      return undefined;
    }
  }

  /**
   * Display results for a single test suite
   */
  private displaySuiteResult(result: TestResult): void {
    const status = result.passed ? '✅ PASSED' : '❌ FAILED';
    const duration = (result.duration / 1000).toFixed(2);
    
    console.log(`\n   Result: ${status}`);
    console.log(`   Duration: ${duration}s`);
    console.log(`   Tests: ${result.passCount}/${result.testCount} passed`);
    
    if (result.coverage) {
      console.log(`   Coverage: ${result.coverage.statements}% statements`);
    }
    
    if (result.errors.length > 0) {
      console.log(`   Errors: ${result.errors.length}`);
      result.errors.slice(0, 3).forEach(error => {
        console.log(`     - ${error.substring(0, 100)}...`);
      });
    }
    
    if (result.warnings.length > 0) {
      console.log(`   Warnings: ${result.warnings.length}`);
    }
  }

  /**
   * Generate comprehensive test report
   */
  private generateComprehensiveReport(): ComprehensiveTestReport {
    const passedSuites = this.results.filter(r => r.passed).length;
    const failedSuites = this.results.length - passedSuites;
    
    const totalTests = this.results.reduce((sum, r) => sum + r.testCount, 0);
    const passedTests = this.results.reduce((sum, r) => sum + r.passCount, 0);
    const failedTests = totalTests - passedTests;
    
    // Calculate overall coverage
    const coverageResults = this.results.filter(r => r.coverage);
    const overallCoverage = {
      statements: coverageResults.length > 0 ? 
        coverageResults.reduce((sum, r) => sum + r.coverage!.statements, 0) / coverageResults.length : 0,
      branches: coverageResults.length > 0 ? 
        coverageResults.reduce((sum, r) => sum + r.coverage!.branches, 0) / coverageResults.length : 0,
      functions: coverageResults.length > 0 ? 
        coverageResults.reduce((sum, r) => sum + r.coverage!.functions, 0) / coverageResults.length : 0,
      lines: coverageResults.length > 0 ? 
        coverageResults.reduce((sum, r) => sum + r.coverage!.lines, 0) / coverageResults.length : 0
    };
    
    // Calculate performance metrics
    const averageTestTime = this.results.reduce((sum, r) => sum + r.duration, 0) / this.results.length;
    const slowestTest = this.results.reduce((slowest, r) => r.duration > slowest.duration ? r : slowest);
    const fastestTest = this.results.reduce((fastest, r) => r.duration < fastest.duration ? r : fastest);
    
    // Generate recommendations
    const recommendations = this.generateRecommendations();
    
    // Determine overall status
    let status: 'PASS' | 'FAIL' | 'WARNING' = 'PASS';
    if (failedSuites > 0) {
      status = 'FAIL';
    } else if (overallCoverage.statements < PERFORMANCE_THRESHOLDS.MIN_COVERAGE_REQUIRED || 
               averageTestTime > PERFORMANCE_THRESHOLDS.MAX_AVERAGE_TEST_TIME) {
      status = 'WARNING';
    }
    
    return {
      timestamp: this.startTime,
      duration: this.totalDuration,
      totalSuites: this.results.length,
      passedSuites,
      failedSuites,
      totalTests,
      passedTests,
      failedTests,
      overallCoverage,
      results: this.results,
      performanceMetrics: {
        averageTestTime,
        slowestTest: slowestTest.suite,
        fastestTest: fastestTest.suite,
        memoryUsage: process.memoryUsage().heapUsed
      },
      recommendations,
      status
    };
  }

  /**
   * Generate recommendations based on test results
   */
  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    
    // Coverage recommendations
    const lowCoverageResults = this.results.filter(r => r.coverage && r.coverage.statements < 90);
    if (lowCoverageResults.length > 0) {
      recommendations.push(`Improve test coverage in: ${lowCoverageResults.map(r => r.suite).join(', ')}`);
    }
    
    // Performance recommendations
    const slowTests = this.results.filter(r => r.duration > PERFORMANCE_THRESHOLDS.MAX_AVERAGE_TEST_TIME);
    if (slowTests.length > 0) {
      recommendations.push(`Optimize slow test suites: ${slowTests.map(r => r.suite).join(', ')}`);
    }
    
    // Error analysis recommendations
    const errorSuites = this.results.filter(r => r.errors.length > 0);
    if (errorSuites.length > 0) {
      recommendations.push(`Address errors in: ${errorSuites.map(r => r.suite).join(', ')}`);
    }
    
    // Memory usage recommendations
    const memoryUsage = process.memoryUsage().heapUsed;
    if (memoryUsage > PERFORMANCE_THRESHOLDS.MAX_MEMORY_USAGE) {
      recommendations.push('Investigate high memory usage during testing');
    }
    
    return recommendations;
  }

  /**
   * Display final comprehensive report
   */
  private displayFinalReport(report: ComprehensiveTestReport): void {
    console.log('\n\n📊 COMPREHENSIVE TEST REPORT - Task #005 Flag and State System');
    console.log('================================================================================');
    
    const statusIcon = report.status === 'PASS' ? '✅' : report.status === 'FAIL' ? '❌' : '⚠️';
    console.log(`Overall Status: ${statusIcon} ${report.status}`);
    console.log(`Total Duration: ${(report.duration / 1000).toFixed(2)}s`);
    console.log('');
    
    // Test Summary
    console.log('📋 Test Summary:');
    console.log(`   Suites: ${report.passedSuites}/${report.totalSuites} passed`);
    console.log(`   Tests:  ${report.passedTests}/${report.totalTests} passed`);
    console.log('');
    
    // Coverage Summary
    console.log('📈 Coverage Summary:');
    console.log(`   Statements: ${report.overallCoverage.statements.toFixed(1)}%`);
    console.log(`   Branches:   ${report.overallCoverage.branches.toFixed(1)}%`);
    console.log(`   Functions:  ${report.overallCoverage.functions.toFixed(1)}%`);
    console.log(`   Lines:      ${report.overallCoverage.lines.toFixed(1)}%`);
    console.log('');
    
    // Performance Summary
    console.log('⚡ Performance Summary:');
    console.log(`   Average Test Time: ${(report.performanceMetrics.averageTestTime / 1000).toFixed(2)}s`);
    console.log(`   Slowest Suite: ${report.performanceMetrics.slowestTest}`);
    console.log(`   Fastest Suite: ${report.performanceMetrics.fastestTest}`);
    console.log(`   Memory Usage: ${Math.round(report.performanceMetrics.memoryUsage / 1024 / 1024)}MB`);
    console.log('');
    
    // Recommendations
    if (report.recommendations.length > 0) {
      console.log('💡 Recommendations:');
      report.recommendations.forEach(rec => console.log(`   - ${rec}`));
      console.log('');
    }
    
    // Detailed Results
    console.log('📝 Detailed Results:');
    report.results.forEach(result => {
      const status = result.passed ? '✅' : '❌';
      const duration = (result.duration / 1000).toFixed(2);
      const coverage = result.coverage ? ` (${result.coverage.statements}% coverage)` : '';
      console.log(`   ${status} ${result.suite}: ${result.passCount}/${result.testCount} tests in ${duration}s${coverage}`);
    });
    
    console.log('\n================================================================================');
    
    if (report.status === 'PASS') {
      console.log('🎉 All tests passed! Task #005 implementation is ready for integration.');
    } else if (report.status === 'WARNING') {
      console.log('⚠️ Tests passed with warnings. Review recommendations above.');
    } else {
      console.log('❌ Some tests failed. Please address the issues before proceeding.');
    }
  }

  /**
   * Save detailed report to file
   */
  private async saveDetailedReport(report: ComprehensiveTestReport): Promise<void> {
    try {
      const reportPath = path.join(process.cwd(), 'test-reports', 'task-005-comprehensive-report.json');
      
      // Ensure directory exists
      await fs.mkdir(path.dirname(reportPath), { recursive: true });
      
      // Save detailed JSON report
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
      
      console.log(`\n📄 Detailed report saved to: ${reportPath}`);
    } catch (error) {
      console.warn('\n⚠️ Failed to save detailed report:', error);
    }
  }
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

/**
 * Main entry point for comprehensive test execution
 */
export async function runComprehensiveTests(): Promise<ComprehensiveTestReport> {
  const runner = new ComprehensiveTestRunner();
  return await runner.runAllTests();
}

// Execute if run directly
if (require.main === module) {
  runComprehensiveTests()
    .then((report) => {
      process.exit(report.status === 'PASS' ? 0 : 1);
    })
    .catch((error) => {
      console.error('Fatal error during test execution:', error);
      process.exit(1);
    });
}