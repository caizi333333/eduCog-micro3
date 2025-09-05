/**
 * 8051 Execution Engine - Unified Export Module
 * 
 * Provides centralized access to all execution engine components with optimized imports.
 * Supports both individual component imports and complete execution system creation.
 * 
 * Usage Examples:
 * ```typescript
 * // Import complete execution system
 * import { createCompleteExecutionSystem } from './execution';
 * 
 * // Import individual components
 * import { 
 *   ExecutionEngine, 
 *   ArithmeticExecutor, 
 *   InstructionCache 
 * } from './execution';
 * 
 * // Import factory functions
 * import { 
 *   createExecutionEngine,
 *   createHighPerformanceExecutionEngine 
 * } from './execution';
 * ```
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

// ============================================================================
// CORE EXECUTION ENGINE EXPORTS
// ============================================================================

export {
  ExecutionEngine,
  createExecutionEngine,
  createHighPerformanceExecutionEngine,
  createDebuggingExecutionEngine
} from './execution-engine';

export type {
  ExecutionEngineConfig,
  ExecutionStatistics,
  ExecutionRuntimeContext,
  ExecutionResult
} from './execution-engine';

// ============================================================================
// SPECIALIZED EXECUTOR EXPORTS
// ============================================================================

// Arithmetic Executor
export {
  ArithmeticExecutor,
  createArithmeticExecutor
} from './executors/arithmetic-executor';

// Logical Executor
export {
  LogicalExecutor,
  createLogicalExecutor
} from './executors/logical-executor';

// Data Transfer Executor
export {
  DataTransferExecutor,
  createDataTransferExecutor
} from './executors/data-transfer-executor';

// Program Control Executor
export {
  ProgramControlExecutor,
  createProgramControlExecutor
} from './executors/program-control-executor';

// Bit Operation Executor
export {
  BitOperationExecutor,
  createBitOperationExecutor
} from './executors/bit-operation-executor';

// Special Executor
export {
  SpecialExecutor,
  createSpecialExecutor
} from './executors/special-executor';

// ============================================================================
// PERFORMANCE SYSTEM EXPORTS
// ============================================================================

// Instruction Cache
export {
  InstructionCache,
  createInstructionCache,
  createHighPerformanceInstructionCache,
  createDebugInstructionCache
} from './performance/instruction-cache';

export type {
  InstructionCacheConfig,
  CacheStatistics
} from './performance/instruction-cache';

// Execution Profiler
export {
  ExecutionProfiler,
  createExecutionProfiler,
  createHighPerformanceProfiler,
  createDebugProfiler
} from './performance/execution-profiler';

export type {
  ExecutionProfilerConfig,
  PerformanceHotspot,
  ProfilingInfo
} from './performance/execution-profiler';

// Cycle Calculator
export {
  CycleCalculator,
  createCycleCalculator,
  createHighPerformanceCycleCalculator,
  createDebugCycleCalculator
} from './performance/cycle-calculator';

export type {
  CycleCalculatorConfig,
  CycleBreakdown
} from './performance/cycle-calculator';

// ============================================================================
// UTILITY AND HELPER EXPORTS
// ============================================================================

export {
  createExecutionHelpers,
  createErrorHandlers
} from './utils/execution-helpers';

// ============================================================================
// COMPLETE SYSTEM FACTORY FUNCTIONS
// ============================================================================

import type { RegisterManager } from '../registers/register-manager';
import type { MemoryManager } from '../memory/memory-manager';
import type { FlagManager } from '../flags/flag-manager';

import {
  ExecutionEngine,
  createExecutionEngine,
  createHighPerformanceExecutionEngine,
  createDebuggingExecutionEngine
} from './execution-engine';

import type { ExecutionEngineConfig } from './execution-engine';

/**
 * Complete execution system configuration
 */
export interface CompleteExecutionSystemConfig extends ExecutionEngineConfig {
  /** Enable all performance monitoring */
  readonly enableFullMonitoring: boolean;
  
  /** Enable comprehensive profiling */
  readonly enableComprehensiveProfiling: boolean;
  
  /** Cache size optimization level */
  readonly cacheOptimizationLevel: 'MAXIMUM' | 'BALANCED' | 'MINIMAL';
}

/**
 * Complete execution system with all components
 */
export interface CompleteExecutionSystem {
  readonly executionEngine: ExecutionEngine;
  readonly config: CompleteExecutionSystemConfig;
  
  // Performance monitoring methods
  getComprehensiveStats(): {
    execution: any;
    cache: any;
    profiling: any;
    cycles: any;
  };
  
  // System management
  reset(): void;
  optimize(): void;
  
  // Health monitoring
  validatePerformance(): {
    passed: boolean;
    warnings: string[];
    errors: string[];
  };
}

/**
 * Create complete execution system with all components integrated
 */
export function createCompleteExecutionSystem(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager,
  config?: Partial<CompleteExecutionSystemConfig>
): CompleteExecutionSystem {
  const systemConfig: CompleteExecutionSystemConfig = {
    enableValidation: true,
    enableLogging: false,
    enablePerformanceMonitoring: true,
    enableInstructionCache: true,
    enableProfiling: true,
    maxCacheSize: 2048,
    optimizationLevel: 'BALANCED',
    enableAccurateTiming: true,
    maxExecutionDepth: 10000,
    enableFullMonitoring: false,
    enableComprehensiveProfiling: false,
    cacheOptimizationLevel: 'BALANCED',
    ...config
  };

  // Create execution engine with appropriate configuration
  const executionEngine = createExecutionEngine(
    registerManager,
    memoryManager,
    flagManager,
    systemConfig
  );

  const system: CompleteExecutionSystem = {
    executionEngine,
    config: systemConfig,

    getComprehensiveStats() {
      const executionStats = executionEngine.getExecutionStatistics();
      const profilingInfo = executionEngine.getProfilingInfo();

      return {
        execution: executionStats,
        cache: null, // Would access cache stats from engine
        profiling: profilingInfo,
        cycles: null // Would access cycle calculator stats
      };
    },

    reset() {
      executionEngine.resetStatistics();
    },

    optimize() {
      // Implement system-wide optimization
      // This could include cache optimization, profiler tuning, etc.
    },

    validatePerformance() {
      const stats = executionEngine.getExecutionStatistics();
      const warnings: string[] = [];
      const errors: string[] = [];

      // Performance validation rules
      if (stats.averageExecutionTime > 100) {
        warnings.push('Average execution time exceeds 100μs');
      }

      if (stats.cacheHitRate < 0.8) {
        warnings.push('Cache hit rate below 80%');
      }

      if (stats.errorsCount > stats.totalInstructions * 0.05) {
        errors.push('Error rate exceeds 5%');
      }

      return {
        passed: errors.length === 0,
        warnings,
        errors
      };
    }
  };

  return system;
}

/**
 * Create high-performance execution system optimized for speed
 */
export function createHighPerformanceExecutionSystem(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): CompleteExecutionSystem {
  return createCompleteExecutionSystem(
    registerManager,
    memoryManager,
    flagManager,
    {
      enableValidation: false,
      enableLogging: false,
      enablePerformanceMonitoring: false,
      enableInstructionCache: true,
      enableProfiling: false,
      optimizationLevel: 'MAXIMUM',
      maxCacheSize: 4096,
      enableFullMonitoring: false,
      enableComprehensiveProfiling: false,
      cacheOptimizationLevel: 'MAXIMUM'
    }
  );
}

/**
 * Create debugging execution system with full monitoring
 */
export function createDebuggingExecutionSystem(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): CompleteExecutionSystem {
  return createCompleteExecutionSystem(
    registerManager,
    memoryManager,
    flagManager,
    {
      enableValidation: true,
      enableLogging: true,
      enablePerformanceMonitoring: true,
      enableInstructionCache: true,
      enableProfiling: true,
      optimizationLevel: 'DEBUG',
      maxCacheSize: 1024,
      maxExecutionDepth: 1000,
      enableFullMonitoring: true,
      enableComprehensiveProfiling: true,
      cacheOptimizationLevel: 'BALANCED'
    }
  );
}

/**
 * Create production execution system with optimized defaults
 */
export function createProductionExecutionSystem(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): CompleteExecutionSystem {
  return createCompleteExecutionSystem(
    registerManager,
    memoryManager,
    flagManager,
    {
      enableValidation: true,
      enableLogging: false,
      enablePerformanceMonitoring: true,
      enableInstructionCache: true,
      enableProfiling: true,
      optimizationLevel: 'BALANCED',
      maxCacheSize: 2048,
      enableFullMonitoring: false,
      enableComprehensiveProfiling: false,
      cacheOptimizationLevel: 'BALANCED'
    }
  );
}