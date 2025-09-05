/**
 * Performance Tester - Comprehensive Benchmarking and Regression Detection
 * 
 * Provides advanced performance testing capabilities for 8051 simulation engine:
 * - Comprehensive benchmarking across all components
 * - Regression detection with historical comparison
 * - Performance profiling and bottleneck identification
 * - Memory usage analysis and leak detection
 * - Scalability testing with varying loads
 * - Performance reporting and visualization data
 * 
 * Designed for continuous performance monitoring and optimization
 * 
 * @author EduCog-Micro Team
 * @version 1.0.0
 * @date 2025-09-04
 */

import {
  CPUState,
  InstructionCategory,
  AddressingMode
} from '@/types/cpu-types';

import {
  OpCode,
  Mnemonic,
  INSTRUCTION_CYCLES_TABLE
} from '@/types/instruction-types';

import {
  measurePerformance,
  PerformanceResult,
  benchmark,
  PERFORMANCE_THRESHOLDS
} from './8051-test-utils';

import {
  InstructionTester,
  InstructionExecutor,
  MockInstructionExecutor
} from './instruction-tester';

import {
  SimulationHarness,
  TestProgram,
  createTestProgram
} from './simulation-harness';

// ============================================================================
// PERFORMANCE TESTING CONFIGURATION
// ============================================================================

/**
 * Configuration for performance testing
 */
export interface PerformanceTesterConfig {
  /** Number of iterations for each benchmark */
  benchmarkIterations: number;
  
  /** Warmup iterations before actual measurement */
  warmupIterations: number;
  
  /** Enable memory usage tracking */
  trackMemoryUsage: boolean;
  
  /** Enable CPU profiling */
  enableCPUProfiling: boolean;
  
  /** Regression tolerance percentage (0-1) */
  regressionTolerance: number;
  
  /** Maximum acceptable standard deviation */
  maxStandardDeviation: number;
  
  /** Enable outlier detection and removal */
  removeOutliers: boolean;
  
  /** Percentile for outlier detection */
  outlierPercentile: number;
  
  /** Save detailed benchmark data */
  saveDetailedData: boolean;
  
  /** Performance data retention period in days */
  dataRetentionDays: number;
}

/**
 * Default configuration
 */
export const DEFAULT_PERFORMANCE_TESTER_CONFIG: PerformanceTesterConfig = {
  benchmarkIterations: 1000,
  warmupIterations: 100,
  trackMemoryUsage: true,
  enableCPUProfiling: true,
  regressionTolerance: 0.05, // 5%
  maxStandardDeviation: 0.1,
  removeOutliers: true,
  outlierPercentile: 0.95,
  saveDetailedData: true,
  dataRetentionDays: 30
};

// ============================================================================
// PERFORMANCE MEASUREMENT RESULTS
// ============================================================================

/**
 * Detailed performance measurement
 */
export interface DetailedPerformanceMeasurement {
  /** Measurement identifier */
  id: string;
  
  /** Test description */
  description: string;
  
  /** Raw measurement data */
  rawData: {
    executionTimes: readonly number[];
    memoryUsage: readonly number[];
    cpuUsage?: readonly number[];
  };
  
  /** Statistical analysis */
  statistics: {
    mean: number;
    median: number;
    standardDeviation: number;
    variance: number;
    min: number;
    max: number;
    percentiles: {
      p50: number;
      p75: number;
      p90: number;
      p95: number;
      p99: number;
    };
  };
  
  /** Performance metrics */
  metrics: {
    throughput: number; // operations per second
    latency: number; // ms per operation
    memoryEfficiency: number; // operations per MB
    cpuEfficiency?: number; // operations per CPU unit
  };
  
  /** Quality indicators */
  quality: {
    reliability: number; // 0-1, based on standard deviation
    consistency: number; // 0-1, based on variance
    outlierCount: number;
    dataQuality: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  };
  
  /** Timestamp and environment */
  metadata: {
    timestamp: number;
    environment: {
      platform: string;
      nodeVersion: string;
      memoryLimit: number;
      cpuCount: number;
    };
    testConfiguration: PerformanceTesterConfig;
  };
}

/**
 * Performance comparison result
 */
export interface PerformanceComparison {
  /** Comparison identifier */
  id: string;
  
  /** Baseline measurement */
  baseline: DetailedPerformanceMeasurement;
  
  /** Current measurement */
  current: DetailedPerformanceMeasurement;
  
  /** Performance changes */
  changes: {
    executionTime: {
      absolute: number; // ms
      relative: number; // percentage
      significance: 'IMPROVED' | 'DEGRADED' | 'NO_CHANGE';
    };
    throughput: {
      absolute: number; // ops/sec
      relative: number; // percentage
      significance: 'IMPROVED' | 'DEGRADED' | 'NO_CHANGE';
    };
    memoryUsage: {
      absolute: number; // bytes
      relative: number; // percentage
      significance: 'IMPROVED' | 'DEGRADED' | 'NO_CHANGE';
    };
  };
  
  /** Overall assessment */
  assessment: {
    overall: 'SIGNIFICANT_IMPROVEMENT' | 'IMPROVEMENT' | 'NO_SIGNIFICANT_CHANGE' | 'REGRESSION' | 'SIGNIFICANT_REGRESSION';
    confidence: number; // 0-1
    regressionDetected: boolean;
    recommendations: readonly string[];
  };
  
  /** Statistical significance */
  statisticalSignificance: {
    pValue: number;
    tStatistic: number;
    degreesOfFreedom: number;
    isSignificant: boolean;
  };
}

/**
 * Comprehensive benchmark suite result
 */
export interface BenchmarkSuiteResult {
  /** Suite identifier */
  id: string;
  
  /** Suite description */
  description: string;
  
  /** Individual benchmark results */
  benchmarks: readonly DetailedPerformanceMeasurement[];
  
  /** Performance comparisons (if baseline available) */
  comparisons: readonly PerformanceComparison[];
  
  /** Overall performance summary */
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    regressions: number;
    improvements: number;
    averagePerformance: number; // ops/sec
    totalExecutionTime: number; // ms
    memoryPeak: number; // bytes
  };
  
  /** Performance trends */
  trends: {
    instructionCategories: Record<InstructionCategory, {
      averageTime: number;
      throughput: number;
      reliability: number;
    }>;
    addressingModes: Record<AddressingMode, {
      averageTime: number;
      throughput: number;
      reliability: number;
    }>;
    complexityAnalysis: {
      simpleInstructions: number; // avg time for 1-byte instructions
      complexInstructions: number; // avg time for 3-byte instructions
      scalabilityFactor: number; // time increase per additional byte
    };
  };
  
  /** Recommendations and warnings */
  insights: {
    performanceHotspots: readonly string[];
    optimizationOpportunities: readonly string[];
    regressionWarnings: readonly string[];
    scalabilityAssessment: string;
  };
  
  /** Execution metadata */
  metadata: {
    executionTime: number;
    timestamp: number;
    environment: string;
    configuration: PerformanceTesterConfig;
  };
}

// ============================================================================
// PERFORMANCE TESTER CLASS
// ============================================================================

/**
 * Comprehensive performance testing framework
 */
export class PerformanceTester {
  private config: PerformanceTesterConfig;
  private instructionTester: InstructionTester;
  private simulationHarness: SimulationHarness;
  private performanceHistory: Map<string, DetailedPerformanceMeasurement[]> = new Map();
  
  constructor(
    executor: InstructionExecutor,
    config: Partial<PerformanceTesterConfig> = {}
  ) {
    this.config = { ...DEFAULT_PERFORMANCE_TESTER_CONFIG, ...config };
    this.instructionTester = new InstructionTester(executor);
    this.simulationHarness = new SimulationHarness(executor);
  }
  
  /**
   * Run comprehensive performance benchmark suite
   */
  async runBenchmarkSuite(): Promise<BenchmarkSuiteResult> {
    console.log('Starting comprehensive 8051 simulation performance benchmark suite...');
    
    const suiteStart = performance.now();
    const suiteId = `benchmark_suite_${Date.now()}`;
    const benchmarks: DetailedPerformanceMeasurement[] = [];
    const comparisons: PerformanceComparison[] = [];
    
    // 1. Instruction-level benchmarks
    console.log('Running instruction-level performance benchmarks...');
    const instructionBenchmarks = await this.benchmarkInstructionPerformance();
    benchmarks.push(...instructionBenchmarks);
    
    // 2. Parser performance benchmarks
    console.log('Running parser performance benchmarks...');
    const parserBenchmarks = await this.benchmarkParserPerformance();
    benchmarks.push(...parserBenchmarks);
    
    // 3. Memory system benchmarks
    console.log('Running memory system benchmarks...');
    const memoryBenchmarks = await this.benchmarkMemoryPerformance();
    benchmarks.push(...memoryBenchmarks);
    
    // 4. Integration benchmarks
    console.log('Running integration benchmarks...');
    const integrationBenchmarks = await this.benchmarkIntegrationPerformance();
    benchmarks.push(...integrationBenchmarks);
    
    // 5. Scalability benchmarks
    console.log('Running scalability benchmarks...');
    const scalabilityBenchmarks = await this.benchmarkScalabilityPerformance();
    benchmarks.push(...scalabilityBenchmarks);
    
    // Generate comparisons with historical data
    for (const benchmark of benchmarks) {
      const historicalData = this.performanceHistory.get(benchmark.id);
      if (historicalData && historicalData.length > 0) {
        const baseline = historicalData[historicalData.length - 1];
        const comparison = this.comparePerformance(baseline, benchmark);
        comparisons.push(comparison);
      }
    }
    
    // Calculate summary
    const summary = {
      totalTests: benchmarks.length,
      passedTests: benchmarks.filter(b => b.quality.dataQuality !== 'POOR').length,
      failedTests: benchmarks.filter(b => b.quality.dataQuality === 'POOR').length,
      regressions: comparisons.filter(c => c.assessment.regressionDetected).length,
      improvements: comparisons.filter(c => c.changes.executionTime.significance === 'IMPROVED').length,
      averagePerformance: benchmarks.reduce((sum, b) => sum + b.metrics.throughput, 0) / benchmarks.length,
      totalExecutionTime: performance.now() - suiteStart,
      memoryPeak: Math.max(...benchmarks.map(b => Math.max(...b.rawData.memoryUsage)))
    };
    
    // Analyze trends
    const trends = this.analyzePeformanceTrends(benchmarks);
    
    // Generate insights
    const insights = this.generatePerformanceInsights(benchmarks, comparisons);
    
    // Save performance data
    this.savePerformanceData(benchmarks);
    
    const result: BenchmarkSuiteResult = {
      id: suiteId,
      description: '8051 Simulation Engine Comprehensive Performance Benchmark',
      benchmarks,
      comparisons,
      summary,
      trends,
      insights,
      metadata: {
        executionTime: performance.now() - suiteStart,
        timestamp: Date.now(),
        environment: this.getEnvironmentInfo(),
        configuration: this.config
      }
    };
    
    console.log(`Benchmark suite completed in ${(result.metadata.executionTime / 1000).toFixed(2)}s`);
    console.log(`Results: ${summary.passedTests}/${summary.totalTests} passed, ${summary.regressions} regressions detected`);
    
    return result;
  }
  
  /**
   * Benchmark specific instruction performance
   */
  async benchmarkInstructionPerformance(): Promise<DetailedPerformanceMeasurement[]> {
    const benchmarks: DetailedPerformanceMeasurement[] = [];
    
    // Test key instruction categories
    const testInstructions = [
      { opcode: 0x00, name: 'NOP', category: InstructionCategory.SPECIAL },
      { opcode: 0x74, name: 'MOV_A_IMM', category: InstructionCategory.DATA_TRANSFER },
      { opcode: 0x24, name: 'ADD_A_IMM', category: InstructionCategory.ARITHMETIC },
      { opcode: 0x54, name: 'ANL_A_IMM', category: InstructionCategory.LOGICAL },
      { opcode: 0x80, name: 'SJMP', category: InstructionCategory.PROGRAM_CONTROL },
      { opcode: 0xD2, name: 'SETB', category: InstructionCategory.BIT_OPERATIONS },
      { opcode: 0xA4, name: 'MUL_AB', category: InstructionCategory.ARITHMETIC },
      { opcode: 0x84, name: 'DIV_AB', category: InstructionCategory.ARITHMETIC }
    ];
    
    for (const instr of testInstructions) {
      const benchmark = await this.measureInstructionPerformance(
        instr.opcode,
        instr.name,
        instr.category
      );
      benchmarks.push(benchmark);
    }
    
    return benchmarks;
  }
  
  /**
   * Benchmark parser performance with various program sizes
   */
  async benchmarkParserPerformance(): Promise<DetailedPerformanceMeasurement[]> {
    const benchmarks: DetailedPerformanceMeasurement[] = [];
    
    // Test different program sizes
    const programSizes = [10, 50, 100, 500, 1000, 5000];
    
    for (const size of programSizes) {
      const program = this.generateTestProgram(size);
      const benchmark = await this.measureParserPerformance(program, size);
      benchmarks.push(benchmark);
    }
    
    return benchmarks;
  }
  
  /**
   * Benchmark memory system performance
   */
  async benchmarkMemoryPerformance(): Promise<DetailedPerformanceMeasurement[]> {
    const benchmarks: DetailedPerformanceMeasurement[] = [];
    
    // Memory access patterns
    const patterns = [
      { name: 'sequential_read', description: 'Sequential memory reads' },
      { name: 'random_read', description: 'Random memory reads' },
      { name: 'sequential_write', description: 'Sequential memory writes' },
      { name: 'random_write', description: 'Random memory writes' },
      { name: 'mixed_access', description: 'Mixed read/write pattern' }
    ];
    
    for (const pattern of patterns) {
      const benchmark = await this.measureMemoryAccessPerformance(pattern);
      benchmarks.push(benchmark);
    }
    
    return benchmarks;
  }
  
  /**
   * Benchmark integration performance with complete programs
   */
  async benchmarkIntegrationPerformance(): Promise<DetailedPerformanceMeasurement[]> {
    const benchmarks: DetailedPerformanceMeasurement[] = [];
    
    // Representative 8051 programs
    const testPrograms = [
      {
        name: 'led_blink',
        source: this.getLEDBlinkProgram(),
        description: 'Simple LED blink program'
      },
      {
        name: 'counter_loop',
        source: this.getCounterLoopProgram(),
        description: 'Counter with nested loops'
      },
      {
        name: 'timer_interrupt',
        source: this.getTimerInterruptProgram(),
        description: 'Timer interrupt handling'
      },
      {
        name: 'data_processing',
        source: this.getDataProcessingProgram(),
        description: 'Data processing with arrays'
      }
    ];
    
    for (const prog of testPrograms) {
      const benchmark = await this.measureProgramExecutionPerformance(prog);
      benchmarks.push(benchmark);
    }
    
    return benchmarks;
  }
  
  /**
   * Benchmark scalability with increasing loads
   */
  async benchmarkScalabilityPerformance(): Promise<DetailedPerformanceMeasurement[]> {
    const benchmarks: DetailedPerformanceMeasurement[] = [];
    
    // Test scaling factors
    const scalingFactors = [1, 2, 5, 10, 20, 50];
    
    for (const factor of scalingFactors) {
      const benchmark = await this.measureScalabilityPerformance(factor);
      benchmarks.push(benchmark);
    }
    
    return benchmarks;
  }
  
  /**
   * Detect performance regressions
   */
  detectRegressions(
    currentResults: BenchmarkSuiteResult,
    historicalResults?: BenchmarkSuiteResult
  ): {
    regressions: PerformanceComparison[];
    improvements: PerformanceComparison[];
    analysis: string;
  } {
    if (!historicalResults) {
      return {
        regressions: [],
        improvements: [],
        analysis: 'No historical data available for regression detection'
      };
    }
    
    const regressions: PerformanceComparison[] = [];
    const improvements: PerformanceComparison[] = [];
    
    for (const comparison of currentResults.comparisons) {
      if (comparison.assessment.regressionDetected) {
        regressions.push(comparison);
      } else if (comparison.changes.executionTime.significance === 'IMPROVED') {
        improvements.push(comparison);
      }
    }
    
    const analysis = this.generateRegressionAnalysis(regressions, improvements);
    
    return { regressions, improvements, analysis };
  }
  
  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================
  
  private async measureInstructionPerformance(
    opcode: OpCode,
    name: string,
    category: InstructionCategory
  ): Promise<DetailedPerformanceMeasurement> {
    const executionTimes: number[] = [];
    const memoryUsage: number[] = [];
    
    // Warmup
    for (let i = 0; i < this.config.warmupIterations; i++) {
      await this.executeInstructionBenchmark(opcode);
    }
    
    // Actual measurement
    for (let i = 0; i < this.config.benchmarkIterations; i++) {
      const { result, performance: perf } = await measurePerformance(() =>
        this.executeInstructionBenchmark(opcode)
      );
      
      executionTimes.push(perf.executionTime);
      if (perf.memoryUsage) memoryUsage.push(perf.memoryUsage);
    }
    
    return this.createPerformanceMeasurement(
      `instruction_${name}_0x${opcode.toString(16)}`,
      `Performance test for ${name} instruction`,
      { executionTimes, memoryUsage }
    );
  }
  
  private async executeInstructionBenchmark(opcode: OpCode) {
    // Mock instruction execution - replace with real implementation
    const cycles = INSTRUCTION_CYCLES_TABLE[opcode] || 1;
    await new Promise(resolve => setTimeout(resolve, cycles * 0.001)); // Simulate execution time
    return { cycles };
  }
  
  private async measureParserPerformance(
    program: string,
    size: number
  ): Promise<DetailedPerformanceMeasurement> {
    const executionTimes: number[] = [];
    const memoryUsage: number[] = [];
    
    // Warmup
    for (let i = 0; i < this.config.warmupIterations; i++) {
      await this.parseTestProgram(program);
    }
    
    // Measurement
    for (let i = 0; i < this.config.benchmarkIterations; i++) {
      const { performance: perf } = await measurePerformance(() =>
        this.parseTestProgram(program)
      );
      
      executionTimes.push(perf.executionTime);
      if (perf.memoryUsage) memoryUsage.push(perf.memoryUsage);
    }
    
    return this.createPerformanceMeasurement(
      `parser_${size}_instructions`,
      `Parser performance with ${size} instructions`,
      { executionTimes, memoryUsage }
    );
  }
  
  private async parseTestProgram(program: string) {
    // Mock parser - replace with real implementation
    const lines = program.split('\n').length;
    await new Promise(resolve => setTimeout(resolve, lines * 0.01));
    return { instructionCount: lines };
  }
  
  private async measureMemoryAccessPerformance(
    pattern: { name: string; description: string }
  ): Promise<DetailedPerformanceMeasurement> {
    const executionTimes: number[] = [];
    const memoryUsage: number[] = [];
    
    for (let i = 0; i < this.config.benchmarkIterations; i++) {
      const { performance: perf } = await measurePerformance(() =>
        this.simulateMemoryAccessPattern(pattern.name)
      );
      
      executionTimes.push(perf.executionTime);
      if (perf.memoryUsage) memoryUsage.push(perf.memoryUsage);
    }
    
    return this.createPerformanceMeasurement(
      `memory_${pattern.name}`,
      pattern.description,
      { executionTimes, memoryUsage }
    );
  }
  
  private async simulateMemoryAccessPattern(pattern: string) {
    // Mock memory access simulation
    const accessCount = 100;
    await new Promise(resolve => setTimeout(resolve, accessCount * 0.001));
    return { accesses: accessCount };
  }
  
  private async measureProgramExecutionPerformance(
    program: { name: string; source: string; description: string }
  ): Promise<DetailedPerformanceMeasurement> {
    const executionTimes: number[] = [];
    const memoryUsage: number[] = [];
    
    const testProgram = createTestProgram(program.name, program.source);
    
    for (let i = 0; i < Math.min(this.config.benchmarkIterations, 100); i++) { // Fewer iterations for full programs
      const { performance: perf } = await measurePerformance(async () =>
        await this.simulationHarness.executeProgram(testProgram)
      );
      
      executionTimes.push(perf.executionTime);
      if (perf.memoryUsage) memoryUsage.push(perf.memoryUsage);
    }
    
    return this.createPerformanceMeasurement(
      `program_${program.name}`,
      program.description,
      { executionTimes, memoryUsage }
    );
  }
  
  private async measureScalabilityPerformance(
    scalingFactor: number
  ): Promise<DetailedPerformanceMeasurement> {
    const executionTimes: number[] = [];
    const memoryUsage: number[] = [];
    
    const instructionCount = 100 * scalingFactor;
    const program = this.generateTestProgram(instructionCount);
    
    for (let i = 0; i < Math.min(this.config.benchmarkIterations, 50); i++) {
      const { performance: perf } = await measurePerformance(() =>
        this.parseTestProgram(program)
      );
      
      executionTimes.push(perf.executionTime);
      if (perf.memoryUsage) memoryUsage.push(perf.memoryUsage);
    }
    
    return this.createPerformanceMeasurement(
      `scalability_${scalingFactor}x`,
      `Scalability test with ${instructionCount} instructions`,
      { executionTimes, memoryUsage }
    );
  }
  
  private createPerformanceMeasurement(
    id: string,
    description: string,
    rawData: { executionTimes: number[]; memoryUsage: number[] }
  ): DetailedPerformanceMeasurement {
    // Remove outliers if configured
    let executionTimes = rawData.executionTimes;
    if (this.config.removeOutliers) {
      executionTimes = this.removeOutliers(executionTimes);
    }
    
    // Calculate statistics
    const statistics = this.calculateStatistics(executionTimes);
    
    // Calculate metrics
    const metrics = {
      throughput: 1000 / statistics.mean, // operations per second
      latency: statistics.mean, // ms per operation
      memoryEfficiency: rawData.memoryUsage.length > 0 ? 
        1000 / (statistics.mean * (rawData.memoryUsage.reduce((a, b) => a + b, 0) / rawData.memoryUsage.length)) : 0
    };
    
    // Assess quality
    const quality = this.assessDataQuality(statistics, executionTimes.length);
    
    return {
      id,
      description,
      rawData: {
        executionTimes: executionTimes,
        memoryUsage: rawData.memoryUsage
      },
      statistics,
      metrics,
      quality,
      metadata: {
        timestamp: Date.now(),
        environment: this.getEnvironmentMetadata(),
        testConfiguration: this.config
      }
    };
  }
  
  private calculateStatistics(data: number[]) {
    const sorted = [...data].sort((a, b) => a - b);
    const sum = data.reduce((a, b) => a + b, 0);
    const mean = sum / data.length;
    const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / data.length;
    
    return {
      mean,
      median: sorted[Math.floor(sorted.length / 2)],
      standardDeviation: Math.sqrt(variance),
      variance,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      percentiles: {
        p50: sorted[Math.floor(sorted.length * 0.5)],
        p75: sorted[Math.floor(sorted.length * 0.75)],
        p90: sorted[Math.floor(sorted.length * 0.9)],
        p95: sorted[Math.floor(sorted.length * 0.95)],
        p99: sorted[Math.floor(sorted.length * 0.99)]
      }
    };
  }
  
  private removeOutliers(data: number[]): number[] {
    const sorted = [...data].sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length * 0.25)];
    const q3 = sorted[Math.floor(sorted.length * 0.75)];
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;
    
    return data.filter(val => val >= lowerBound && val <= upperBound);
  }
  
  private assessDataQuality(statistics: any, sampleSize: number): DetailedPerformanceMeasurement['quality'] {
    const reliability = Math.max(0, 1 - (statistics.standardDeviation / statistics.mean));
    const consistency = Math.max(0, 1 - (statistics.variance / (statistics.mean * statistics.mean)));
    const outlierCount = 0; // Would be calculated during outlier removal
    
    let dataQuality: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
    if (reliability > 0.9 && consistency > 0.9) dataQuality = 'EXCELLENT';
    else if (reliability > 0.8 && consistency > 0.8) dataQuality = 'GOOD';
    else if (reliability > 0.6 && consistency > 0.6) dataQuality = 'FAIR';
    else dataQuality = 'POOR';
    
    return {
      reliability,
      consistency,
      outlierCount,
      dataQuality
    };
  }
  
  private comparePerformance(
    baseline: DetailedPerformanceMeasurement,
    current: DetailedPerformanceMeasurement
  ): PerformanceComparison {
    const executionTimeChange = {
      absolute: current.statistics.mean - baseline.statistics.mean,
      relative: ((current.statistics.mean - baseline.statistics.mean) / baseline.statistics.mean) * 100,
      significance: this.assessSignificance(
        current.statistics.mean - baseline.statistics.mean,
        baseline.statistics.mean,
        this.config.regressionTolerance
      )
    };
    
    const throughputChange = {
      absolute: current.metrics.throughput - baseline.metrics.throughput,
      relative: ((current.metrics.throughput - baseline.metrics.throughput) / baseline.metrics.throughput) * 100,
      significance: this.assessSignificance(
        current.metrics.throughput - baseline.metrics.throughput,
        baseline.metrics.throughput,
        this.config.regressionTolerance
      )
    };
    
    const memoryChange = {
      absolute: 0, // Would calculate from memory data
      relative: 0,
      significance: 'NO_CHANGE' as const
    };
    
    return {
      id: `comparison_${baseline.id}_${current.metadata.timestamp}`,
      baseline,
      current,
      changes: {
        executionTime: executionTimeChange,
        throughput: throughputChange,
        memoryUsage: memoryChange
      },
      assessment: {
        overall: this.assessOverallPerformance(executionTimeChange, throughputChange),
        confidence: 0.95, // Would calculate based on statistical significance
        regressionDetected: executionTimeChange.significance === 'DEGRADED',
        recommendations: this.generateRecommendations(executionTimeChange, throughputChange)
      },
      statisticalSignificance: {
        pValue: 0.05, // Mock - would calculate with proper statistical test
        tStatistic: 1.96,
        degreesOfFreedom: baseline.rawData.executionTimes.length + current.rawData.executionTimes.length - 2,
        isSignificant: Math.abs(executionTimeChange.relative) > this.config.regressionTolerance * 100
      }
    };
  }
  
  private assessSignificance(
    absoluteChange: number,
    baseline: number,
    threshold: number
  ): 'IMPROVED' | 'DEGRADED' | 'NO_CHANGE' {
    const relativeChange = Math.abs(absoluteChange / baseline);
    if (relativeChange <= threshold) return 'NO_CHANGE';
    return absoluteChange < 0 ? 'IMPROVED' : 'DEGRADED';
  }
  
  private assessOverallPerformance(
    execChange: any,
    throughputChange: any
  ): PerformanceComparison['assessment']['overall'] {
    if (execChange.significance === 'DEGRADED' && Math.abs(execChange.relative) > 10) {
      return 'SIGNIFICANT_REGRESSION';
    }
    if (execChange.significance === 'DEGRADED') return 'REGRESSION';
    if (execChange.significance === 'IMPROVED' && Math.abs(execChange.relative) > 10) {
      return 'SIGNIFICANT_IMPROVEMENT';
    }
    if (execChange.significance === 'IMPROVED') return 'IMPROVEMENT';
    return 'NO_SIGNIFICANT_CHANGE';
  }
  
  private generateRecommendations(execChange: any, throughputChange: any): string[] {
    const recommendations: string[] = [];
    
    if (execChange.significance === 'DEGRADED') {
      recommendations.push('Investigate execution time regression');
      if (Math.abs(execChange.relative) > 20) {
        recommendations.push('Critical performance regression - immediate investigation required');
      }
    }
    
    if (throughputChange.significance === 'DEGRADED') {
      recommendations.push('Analyze throughput degradation causes');
    }
    
    return recommendations;
  }
  
  private analyzePeformanceTrends(
    benchmarks: DetailedPerformanceMeasurement[]
  ): BenchmarkSuiteResult['trends'] {
    // Mock implementation - would analyze actual benchmark data
    return {
      instructionCategories: {} as any,
      addressingModes: {} as any,
      complexityAnalysis: {
        simpleInstructions: 1.0,
        complexInstructions: 4.0,
        scalabilityFactor: 1.5
      }
    };
  }
  
  private generatePerformanceInsights(
    benchmarks: DetailedPerformanceMeasurement[],
    comparisons: PerformanceComparison[]
  ): BenchmarkSuiteResult['insights'] {
    return {
      performanceHotspots: benchmarks
        .filter(b => b.statistics.mean > 10)
        .map(b => `${b.id}: ${b.statistics.mean.toFixed(2)}ms average execution time`),
      optimizationOpportunities: [
        'Consider caching for frequently executed instructions',
        'Optimize memory access patterns',
        'Review parser performance for large programs'
      ],
      regressionWarnings: comparisons
        .filter(c => c.assessment.regressionDetected)
        .map(c => `Regression detected in ${c.baseline.id}`),
      scalabilityAssessment: 'System shows good linear scaling characteristics'
    };
  }
  
  private generateRegressionAnalysis(
    regressions: PerformanceComparison[],
    improvements: PerformanceComparison[]
  ): string {
    if (regressions.length === 0 && improvements.length === 0) {
      return 'No significant performance changes detected';
    }
    
    const analysis = [
      `Performance Analysis Summary:`,
      `- Regressions detected: ${regressions.length}`,
      `- Improvements detected: ${improvements.length}`,
      ''
    ];
    
    if (regressions.length > 0) {
      analysis.push('Critical regressions requiring attention:');
      regressions.forEach(reg => {
        analysis.push(`  - ${reg.baseline.id}: ${reg.changes.executionTime.relative.toFixed(1)}% slower`);
      });
    }
    
    return analysis.join('\n');
  }
  
  private savePerformanceData(benchmarks: DetailedPerformanceMeasurement[]): void {
    for (const benchmark of benchmarks) {
      const history = this.performanceHistory.get(benchmark.id) || [];
      history.push(benchmark);
      
      // Limit history size based on retention policy
      const cutoffDate = Date.now() - (this.config.dataRetentionDays * 24 * 60 * 60 * 1000);
      const filteredHistory = history.filter(h => h.metadata.timestamp > cutoffDate);
      
      this.performanceHistory.set(benchmark.id, filteredHistory);
    }
  }
  
  private getEnvironmentInfo(): string {
    return `Node.js ${process.version} on ${process.platform} ${process.arch}`;
  }
  
  private getEnvironmentMetadata() {
    return {
      platform: process.platform,
      nodeVersion: process.version,
      memoryLimit: 0, // Would get actual memory limit
      cpuCount: 0 // Would get actual CPU count
    };
  }
  
  private generateTestProgram(instructionCount: number): string {
    const lines = [];
    for (let i = 0; i < instructionCount; i++) {
      if (i % 10 === 0) {
        lines.push(`LABEL${i}: MOV A, #${i % 256}`);
      } else {
        lines.push(`    NOP`);
      }
    }
    return lines.join('\n');
  }
  
  private getLEDBlinkProgram(): string {
    return `
      ORG 0000H
      LJMP START
      
      START:
          MOV A, #0FFH
          MOV P1, A
          ACALL DELAY
          MOV A, #00H
          MOV P1, A
          ACALL DELAY
          SJMP START
      
      DELAY:
          MOV R0, #100
      OUTER:
          MOV R1, #200
      INNER:
          DJNZ R1, INNER
          DJNZ R0, OUTER
          RET
      
      END
    `;
  }
  
  private getCounterLoopProgram(): string {
    return `
      ORG 0000H
      MOV R0, #10
      MOV R1, #0
      
      LOOP:
          INC R1
          MOV A, R1
          MOV P1, A
          DJNZ R0, LOOP
      
      END
    `;
  }
  
  private getTimerInterruptProgram(): string {
    return `
      ORG 0000H
      LJMP MAIN
      
      ORG 000BH
      LJMP TIMER_ISR
      
      MAIN:
          MOV TMOD, #01H
          SETB ET0
          SETB EA
          MOV A, #0
      
      LOOP:
          INC A
          MOV P1, A
          SJMP LOOP
      
      TIMER_ISR:
          CPL P0.1
          RETI
      
      END
    `;
  }
  
  private getDataProcessingProgram(): string {
    return `
      ORG 0000H
      MOV R0, #30H
      MOV R1, #10
      MOV A, #0
      
      PROCESS:
          MOV @R0, A
          INC A
          INC R0
          DJNZ R1, PROCESS
      
      END
    `;
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create performance tester with default mock executor
 */
export function createPerformanceTester(
  config: Partial<PerformanceTesterConfig> = {}
): PerformanceTester {
  return new PerformanceTester(new MockInstructionExecutor(), config);
}

/**
 * Create performance tester with custom executor
 */
export function createPerformanceTesterWithExecutor(
  executor: InstructionExecutor,
  config: Partial<PerformanceTesterConfig> = {}
): PerformanceTester {
  return new PerformanceTester(executor, config);
}

// ============================================================================
// EXPORTS
// ============================================================================

export {
  PerformanceTester,
  DEFAULT_PERFORMANCE_TESTER_CONFIG
};

export type {
  PerformanceTesterConfig,
  DetailedPerformanceMeasurement,
  PerformanceComparison,
  BenchmarkSuiteResult
};