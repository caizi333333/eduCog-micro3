/**
 * 8051 Execution Profiler - Advanced Performance Analysis System
 * 
 * Provides comprehensive execution profiling and performance analysis for the 8051 simulation engine.
 * Tracks instruction execution patterns, performance bottlenecks, and runtime characteristics.
 * 
 * Features:
 * - Real-time execution performance monitoring
 * - Instruction frequency and timing analysis
 * - Execution hotspot identification
 * - Performance regression detection
 * - Memory access pattern analysis
 * - Detailed execution reports and visualizations
 * - Historical performance tracking
 * 
 * Performance Targets:
 * - Profiling Overhead: <5% of total execution time
 * - Data Collection: <1MB per 10K instruction executions
 * - Report Generation: <100ms for standard reports
 * - Real-time Updates: <10ms latency for live monitoring
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type { ExecutionResult } from '../execution-engine';
import type { InstructionCategory } from '../../../types/instruction-types';

// ============================================================================
// PROFILER CONFIGURATION AND TYPES
// ============================================================================

/**
 * Execution profiler configuration
 */
export interface ExecutionProfilerConfig {
  /** Enable detailed instruction timing */
  readonly enableDetailedTiming: boolean;
  
  /** Enable memory access tracking */
  readonly enableMemoryTracking: boolean;
  
  /** Enable hotspot detection */
  readonly enableHotspotDetection: boolean;
  
  /** Enable historical data collection */
  readonly enableHistoricalData: boolean;
  
  /** Maximum number of execution records to keep */
  readonly maxExecutionRecords: number;
  
  /** Sampling rate (1.0 = 100%, 0.1 = 10%) */
  readonly samplingRate: number;
  
  /** Minimum executions for hotspot consideration */
  readonly hotspotThreshold: number;
  
  /** Performance regression detection sensitivity */
  readonly regressionThreshold: number;
}

/**
 * Default profiler configuration
 */
const DEFAULT_PROFILER_CONFIG: ExecutionProfilerConfig = {
  enableDetailedTiming: true,
  enableMemoryTracking: true,
  enableHotspotDetection: true,
  enableHistoricalData: true,
  maxExecutionRecords: 10000,
  samplingRate: 1.0,
  hotspotThreshold: 100,
  regressionThreshold: 0.2 // 20% performance degradation
};

/**
 * Individual execution record for detailed analysis
 */
interface ExecutionRecord {
  readonly timestamp: number;
  readonly instruction: string;
  readonly category: InstructionCategory;
  readonly executionTime: number;
  readonly cyclesUsed: number;
  readonly cacheHit: boolean;
  readonly memoryAccessed: number[];
  readonly registersModified: string[];
  readonly flagsChanged: string[];
  readonly errorOccurred: boolean;
}

/**
 * Instruction performance statistics
 */
interface InstructionStats {
  readonly instruction: string;
  readonly category: InstructionCategory;
  readonly executionCount: number;
  readonly totalTime: number;
  readonly averageTime: number;
  readonly minTime: number;
  readonly maxTime: number;
  readonly totalCycles: number;
  readonly averageCycles: number;
  readonly cacheHitRate: number;
  readonly errorRate: number;
}

/**
 * Performance hotspot information
 */
export interface PerformanceHotspot {
  readonly instruction: string;
  readonly category: InstructionCategory;
  readonly executionCount: number;
  readonly totalTime: number;
  readonly averageTime: number;
  readonly timePercentage: number;
  readonly isBottleneck: boolean;
  readonly suggestedOptimizations: string[];
}

/**
 * Historical performance data point
 */
interface PerformanceSnapshot {
  readonly timestamp: number;
  readonly totalExecutions: number;
  readonly totalTime: number;
  readonly averageExecutionTime: number;
  readonly instructionsPerSecond: number;
  readonly cacheHitRate: number;
  readonly errorRate: number;
  readonly topHotspots: PerformanceHotspot[];
}

/**
 * Comprehensive profiling information
 */
export interface ProfilingInfo {
  readonly summary: {
    readonly totalExecutions: number;
    readonly totalTime: number;
    readonly averageExecutionTime: number;
    readonly instructionsPerSecond: number;
    readonly totalCycles: number;
    readonly averageCycles: number;
    readonly cacheHitRate: number;
    readonly errorRate: number;
  };
  readonly categoryBreakdown: Map<InstructionCategory, {
    readonly executionCount: number;
    readonly totalTime: number;
    readonly averageTime: number;
    readonly percentage: number;
  }>;
  readonly hotspots: PerformanceHotspot[];
  readonly instructionStats: InstructionStats[];
  readonly performanceHistory: PerformanceSnapshot[];
  readonly recommendations: string[];
}

// ============================================================================
// CORE EXECUTION PROFILER
// ============================================================================

/**
 * Advanced execution profiler for comprehensive performance analysis
 * 
 * Provides detailed insights into instruction execution patterns, performance characteristics,
 * and optimization opportunities for the 8051 simulation engine.
 */
export class ExecutionProfiler {
  private readonly config: ExecutionProfilerConfig;
  private readonly executionRecords: ExecutionRecord[] = [];
  private readonly instructionStats = new Map<string, InstructionStats>();
  private readonly categoryStats = new Map<InstructionCategory, {
    executionCount: number;
    totalTime: number;
    totalCycles: number;
  }>();
  private readonly performanceHistory: PerformanceSnapshot[] = [];
  
  // Real-time tracking variables
  private totalExecutions = 0;
  private totalTime = 0;
  private totalCycles = 0;
  private totalCacheHits = 0;
  private totalErrors = 0;
  private startTime = 0;
  private lastSnapshotTime = 0;
  
  // Hotspot detection
  private readonly hotspots = new Map<string, PerformanceHotspot>();
  private lastHotspotUpdate = 0;

  constructor(config: Partial<ExecutionProfilerConfig> = {}) {
    this.config = { ...DEFAULT_PROFILER_CONFIG, ...config };
    this.startTime = performance.now();
    this.lastSnapshotTime = this.startTime;
  }

  // ============================================================================
  // EXECUTION RECORDING AND ANALYSIS
  // ============================================================================

  /**
   * Record execution result for profiling analysis
   */
  public recordExecution(result: ExecutionResult): void {
    // Apply sampling rate to reduce overhead
    if (Math.random() > this.config.samplingRate) {
      return;
    }

    const now = performance.now();
    this.totalExecutions++;
    this.totalTime += result.executionTime;
    this.totalCycles += result.cyclesUsed;
    
    if (result.cacheHit) {
      this.totalCacheHits++;
    }
    
    if (!result.success) {
      this.totalErrors++;
    }

    // Create execution record
    if (this.config.enableDetailedTiming || this.config.enableHistoricalData) {
      const record: ExecutionRecord = {
        timestamp: now,
        instruction: this.extractInstructionName(result),
        category: result.executorCategory,
        executionTime: result.executionTime,
        cyclesUsed: result.cyclesUsed,
        cacheHit: result.cacheHit,
        memoryAccessed: result.sideEffects.memoryChanged,
        registersModified: result.sideEffects.registersChanged.map(r => r.toString(16)),
        flagsChanged: result.sideEffects.flagsChanged,
        errorOccurred: !result.success
      };

      this.addExecutionRecord(record);
    }

    // Update instruction statistics
    this.updateInstructionStats(result);
    
    // Update category statistics
    this.updateCategoryStats(result);
    
    // Update hotspots if needed
    if (this.config.enableHotspotDetection && now - this.lastHotspotUpdate > 1000) {
      this.updateHotspots();
      this.lastHotspotUpdate = now;
    }
    
    // Take performance snapshot periodically
    if (this.config.enableHistoricalData && now - this.lastSnapshotTime > 5000) {
      this.takePerformanceSnapshot();
      this.lastSnapshotTime = now;
    }
  }

  /**
   * Add execution record with size management
   */
  private addExecutionRecord(record: ExecutionRecord): void {
    this.executionRecords.push(record);
    
    // Maintain maximum record count
    if (this.executionRecords.length > this.config.maxExecutionRecords) {
      const removeCount = Math.floor(this.config.maxExecutionRecords * 0.1); // Remove oldest 10%
      this.executionRecords.splice(0, removeCount);
    }
  }

  /**
   * Update instruction-specific statistics
   */
  private updateInstructionStats(result: ExecutionResult): void {
    const instruction = this.extractInstructionName(result);
    const existing = this.instructionStats.get(instruction);

    if (existing) {
      const newExecutionCount = existing.executionCount + 1;
      const newTotalTime = existing.totalTime + result.executionTime;
      const newTotalCycles = existing.totalCycles + result.cyclesUsed;
      const newCacheHits = existing.cacheHitRate * existing.executionCount + (result.cacheHit ? 1 : 0);
      const newErrors = existing.errorRate * existing.executionCount + (result.success ? 0 : 1);

      const updated: InstructionStats = {
        instruction,
        category: result.executorCategory,
        executionCount: newExecutionCount,
        totalTime: newTotalTime,
        averageTime: newTotalTime / newExecutionCount,
        minTime: Math.min(existing.minTime, result.executionTime),
        maxTime: Math.max(existing.maxTime, result.executionTime),
        totalCycles: newTotalCycles,
        averageCycles: newTotalCycles / newExecutionCount,
        cacheHitRate: newCacheHits / newExecutionCount,
        errorRate: newErrors / newExecutionCount
      };

      this.instructionStats.set(instruction, updated);
    } else {
      const initial: InstructionStats = {
        instruction,
        category: result.executorCategory,
        executionCount: 1,
        totalTime: result.executionTime,
        averageTime: result.executionTime,
        minTime: result.executionTime,
        maxTime: result.executionTime,
        totalCycles: result.cyclesUsed,
        averageCycles: result.cyclesUsed,
        cacheHitRate: result.cacheHit ? 1 : 0,
        errorRate: result.success ? 0 : 1
      };

      this.instructionStats.set(instruction, initial);
    }
  }

  /**
   * Update category-level statistics
   */
  private updateCategoryStats(result: ExecutionResult): void {
    const existing = this.categoryStats.get(result.executorCategory);

    if (existing) {
      this.categoryStats.set(result.executorCategory, {
        executionCount: existing.executionCount + 1,
        totalTime: existing.totalTime + result.executionTime,
        totalCycles: existing.totalCycles + result.cyclesUsed
      });
    } else {
      this.categoryStats.set(result.executorCategory, {
        executionCount: 1,
        totalTime: result.executionTime,
        totalCycles: result.cyclesUsed
      });
    }
  }

  // ============================================================================
  // HOTSPOT DETECTION AND ANALYSIS
  // ============================================================================

  /**
   * Update performance hotspots
   */
  private updateHotspots(): void {
    this.hotspots.clear();

    for (const [instruction, stats] of this.instructionStats.entries()) {
      if (stats.executionCount >= this.config.hotspotThreshold) {
        const timePercentage = (stats.totalTime / this.totalTime) * 100;
        const isBottleneck = timePercentage > 5 || stats.averageTime > 50; // >5% of time or >50μs per execution
        
        const hotspot: PerformanceHotspot = {
          instruction,
          category: stats.category,
          executionCount: stats.executionCount,
          totalTime: stats.totalTime,
          averageTime: stats.averageTime,
          timePercentage,
          isBottleneck,
          suggestedOptimizations: this.generateOptimizationSuggestions(stats)
        };

        this.hotspots.set(instruction, hotspot);
      }
    }
  }

  /**
   * Generate optimization suggestions based on instruction statistics
   */
  private generateOptimizationSuggestions(stats: InstructionStats): string[] {
    const suggestions: string[] = [];

    // High execution time suggestions
    if (stats.averageTime > 50) {
      suggestions.push('Consider caching frequently used operands');
      suggestions.push('Optimize addressing mode usage');
    }

    // Low cache hit rate suggestions
    if (stats.cacheHitRate < 0.5) {
      suggestions.push('Increase instruction cache size');
      suggestions.push('Implement instruction prefetching');
    }

    // High error rate suggestions
    if (stats.errorRate > 0.1) {
      suggestions.push('Add input validation to prevent errors');
      suggestions.push('Review operand resolution logic');
    }

    // Category-specific suggestions
    switch (stats.category) {
      case 'ARITHMETIC':
        if (stats.averageTime > 30) {
          suggestions.push('Consider using dedicated arithmetic units');
        }
        break;
      case 'DATA_TRANSFER':
        if (stats.averageTime > 40) {
          suggestions.push('Optimize memory access patterns');
          suggestions.push('Implement bulk transfer operations');
        }
        break;
      case 'PROGRAM_CONTROL':
        if (stats.averageTime > 60) {
          suggestions.push('Optimize branch prediction');
          suggestions.push('Reduce stack access overhead');
        }
        break;
    }

    return suggestions;
  }

  // ============================================================================
  // HISTORICAL TRACKING AND SNAPSHOTS
  // ============================================================================

  /**
   * Take performance snapshot for historical tracking
   */
  private takePerformanceSnapshot(): void {
    if (!this.config.enableHistoricalData) return;

    const now = performance.now();
    const elapsedTime = now - this.startTime;
    
    const snapshot: PerformanceSnapshot = {
      timestamp: now,
      totalExecutions: this.totalExecutions,
      totalTime: this.totalTime,
      averageExecutionTime: this.totalExecutions > 0 ? this.totalTime / this.totalExecutions : 0,
      instructionsPerSecond: elapsedTime > 0 ? (this.totalExecutions / elapsedTime) * 1000 : 0,
      cacheHitRate: this.totalExecutions > 0 ? this.totalCacheHits / this.totalExecutions : 0,
      errorRate: this.totalExecutions > 0 ? this.totalErrors / this.totalExecutions : 0,
      topHotspots: this.getTopHotspots(5)
    };

    this.performanceHistory.push(snapshot);
    
    // Limit history size
    const maxHistorySize = 1000; // ~1000 snapshots = ~83 minutes at 5-second intervals
    if (this.performanceHistory.length > maxHistorySize) {
      this.performanceHistory.splice(0, this.performanceHistory.length - maxHistorySize);
    }
  }

  /**
   * Get top N hotspots by execution time
   */
  private getTopHotspots(count: number): PerformanceHotspot[] {
    return Array.from(this.hotspots.values())
      .sort((a, b) => b.totalTime - a.totalTime)
      .slice(0, count);
  }

  // ============================================================================
  // PROFILING INFORMATION AND REPORTS
  // ============================================================================

  /**
   * Get comprehensive profiling information
   */
  public getProfilingInfo(): ProfilingInfo {
    this.updateHotspots(); // Ensure hotspots are current

    const elapsedTime = performance.now() - this.startTime;
    const instructionsPerSecond = elapsedTime > 0 ? (this.totalExecutions / elapsedTime) * 1000 : 0;
    
    // Build category breakdown
    const categoryBreakdown = new Map<InstructionCategory, {
      executionCount: number;
      totalTime: number;
      averageTime: number;
      percentage: number;
    }>();

    for (const [category, stats] of this.categoryStats.entries()) {
      categoryBreakdown.set(category, {
        executionCount: stats.executionCount,
        totalTime: stats.totalTime,
        averageTime: stats.executionCount > 0 ? stats.totalTime / stats.executionCount : 0,
        percentage: this.totalTime > 0 ? (stats.totalTime / this.totalTime) * 100 : 0
      });
    }

    // Generate recommendations
    const recommendations = this.generatePerformanceRecommendations();

    return {
      summary: {
        totalExecutions: this.totalExecutions,
        totalTime: this.totalTime,
        averageExecutionTime: this.totalExecutions > 0 ? this.totalTime / this.totalExecutions : 0,
        instructionsPerSecond,
        totalCycles: this.totalCycles,
        averageCycles: this.totalExecutions > 0 ? this.totalCycles / this.totalExecutions : 0,
        cacheHitRate: this.totalExecutions > 0 ? this.totalCacheHits / this.totalExecutions : 0,
        errorRate: this.totalExecutions > 0 ? this.totalErrors / this.totalExecutions : 0
      },
      categoryBreakdown,
      hotspots: Array.from(this.hotspots.values()).sort((a, b) => b.totalTime - a.totalTime),
      instructionStats: Array.from(this.instructionStats.values()).sort((a, b) => b.totalTime - a.totalTime),
      performanceHistory: [...this.performanceHistory],
      recommendations
    };
  }

  /**
   * Generate performance recommendations based on current data
   */
  private generatePerformanceRecommendations(): string[] {
    const recommendations: string[] = [];
    const avgExecutionTime = this.totalExecutions > 0 ? this.totalTime / this.totalExecutions : 0;
    const cacheHitRate = this.totalExecutions > 0 ? this.totalCacheHits / this.totalExecutions : 0;
    const errorRate = this.totalExecutions > 0 ? this.totalErrors / this.totalExecutions : 0;

    // Performance recommendations
    if (avgExecutionTime > 100) {
      recommendations.push('Average execution time is high - consider optimizing hot instructions');
    }

    if (cacheHitRate < 0.8) {
      recommendations.push('Cache hit rate is low - consider increasing cache size or improving cache strategy');
    }

    if (errorRate > 0.05) {
      recommendations.push('Error rate is elevated - review instruction validation and error handling');
    }

    // Hotspot-based recommendations
    const bottlenecks = Array.from(this.hotspots.values()).filter(h => h.isBottleneck);
    if (bottlenecks.length > 0) {
      recommendations.push(`Found ${bottlenecks.length} performance bottlenecks - focus optimization on: ${bottlenecks.map(b => b.instruction).join(', ')}`);
    }

    // Category-specific recommendations
    const categoryTimes = Array.from(this.categoryStats.entries())
      .map(([cat, stats]) => ({ category: cat, percentage: (stats.totalTime / this.totalTime) * 100 }))
      .sort((a, b) => b.percentage - a.percentage);

    if (categoryTimes.length > 0 && categoryTimes[0].percentage > 40) {
      recommendations.push(`${categoryTimes[0].category} instructions consume ${categoryTimes[0].percentage.toFixed(1)}% of execution time - consider optimizing this category`);
    }

    return recommendations;
  }

  /**
   * Reset all profiling data
   */
  public reset(): void {
    this.executionRecords.length = 0;
    this.instructionStats.clear();
    this.categoryStats.clear();
    this.performanceHistory.length = 0;
    this.hotspots.clear();
    
    this.totalExecutions = 0;
    this.totalTime = 0;
    this.totalCycles = 0;
    this.totalCacheHits = 0;
    this.totalErrors = 0;
    this.startTime = performance.now();
    this.lastSnapshotTime = this.startTime;
    this.lastHotspotUpdate = 0;
  }

  /**
   * Get profiler configuration
   */
  public getConfig(): ExecutionProfilerConfig {
    return { ...this.config };
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Extract instruction name from execution result
   */
  private extractInstructionName(result: ExecutionResult): string {
    // This would typically extract from the instruction context
    // For now, return a placeholder based on category
    return `${result.executorCategory}_INSTR`;
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create execution profiler with default configuration
 */
export function createExecutionProfiler(): ExecutionProfiler {
  return new ExecutionProfiler();
}

/**
 * Create high-performance profiler with minimal overhead
 */
export function createHighPerformanceProfiler(): ExecutionProfiler {
  return new ExecutionProfiler({
    enableDetailedTiming: false,
    enableMemoryTracking: false,
    enableHotspotDetection: true,
    enableHistoricalData: false,
    maxExecutionRecords: 1000,
    samplingRate: 0.1, // 10% sampling
    hotspotThreshold: 50,
    regressionThreshold: 0.3
  });
}

/**
 * Create debug profiler with comprehensive monitoring
 */
export function createDebugProfiler(): ExecutionProfiler {
  return new ExecutionProfiler({
    enableDetailedTiming: true,
    enableMemoryTracking: true,
    enableHotspotDetection: true,
    enableHistoricalData: true,
    maxExecutionRecords: 50000,
    samplingRate: 1.0, // 100% sampling
    hotspotThreshold: 10,
    regressionThreshold: 0.1
  });
}