/**
 * 8051 State Management System - Main Export Index
 * 
 * Complete state management system for Intel 8051 microcontroller simulation.
 * Provides comprehensive state management with snapshot, validation, and debugging capabilities.
 * 
 * @author EduCog-Micro Simulation Engine - Task #005
 * @version 1.0.0
 */

// ============================================================================
// CORE STATE MANAGEMENT EXPORTS
// ============================================================================

// State Manager - Complete CPU state management with snapshots
export {
  StateManager,
  createStateManager,
  createHighPerformanceStateManager,
  createDebugStateManager,
  type CPUState,
  type StateChangeEvent,
  type StateOperation,
  type StateComparison,
  type StateManagerConfig
} from './state-manager';

// State Validator - Comprehensive state validation and analysis
export {
  StateValidator,
  createStateValidator,
  createMinimalStateValidator,
  ValidationSeverity,
  ValidationCategory,
  AnomalyType,
  type ValidationResult,
  type ValidationIssue,
  type ValidationSummary,
  type ValidationRule,
  type AnomalyDetectionResult,
  type StateAnomaly,
  type AnomalyImpact,
  type AnomalyPattern
} from './state-validator';

// State Debugger - Advanced state monitoring and debugging
export {
  StateDebugger,
  createStateDebugger,
  createMinimalStateDebugger,
  DebugEventType,
  type DebugEvent,
  type DebugEventDetails,
  type StateChangeDetails,
  type BreakpointDetails,
  type WatchpointDetails,
  type RegisterChangeDetails,
  type FlagChangeDetails,
  type MemoryChangeDetails,
  type ExecutionStepDetails,
  type AnomalyDetails,
  type PerformanceDetails,
  type Breakpoint,
  type Watchpoint,
  type StateTraceEntry,
  type StateChangeSummary,
  type DebuggerConfig
} from './state-debugger';

// ============================================================================
// INTEGRATION EXPORTS
// ============================================================================

// Register-Flag Synchronization
export {
  RegisterFlagSynchronizer,
  createRegisterFlagSynchronizer,
  createMinimalSynchronizer,
  SyncEventType,
  type SyncConfiguration,
  type SyncEvent,
  type SyncEventDetails,
  type SyncPerformanceMetrics
} from '../integration/register-flag-sync';

// ============================================================================
// UTILITY TYPES AND INTERFACES
// ============================================================================

/**
 * Complete state system configuration
 */
export interface StateSystemConfig {
  /** State manager configuration */
  readonly stateManager?: Partial<import('./state-manager').StateManagerConfig>;
  
  /** State validator configuration */
  readonly validator?: {
    readonly enableValidation: boolean;
    readonly validationLevel: 'MINIMAL' | 'STANDARD' | 'COMPREHENSIVE';
  };
  
  /** State debugger configuration */
  readonly debugger?: Partial<import('./state-debugger').DebuggerConfig>;
  
  /** Synchronization configuration */
  readonly synchronizer?: Partial<import('../integration/register-flag-sync').SyncConfiguration>;
  
  /** Performance optimization level */
  readonly performance?: 'MAXIMUM' | 'BALANCED' | 'DEBUG';
  
  /** Enable comprehensive monitoring */
  readonly enableMonitoring?: boolean;
}

/**
 * Complete state system performance metrics
 */
export interface StateSystemPerformanceMetrics {
  readonly stateManager: {
    readonly totalSnapshots: number;
    readonly totalRestores: number;
    readonly averageSnapshotTime: number;
    readonly averageRestoreTime: number;
    readonly totalMemoryUsage: number;
  };
  readonly validator: {
    readonly totalValidations: number;
    readonly averageTime: number;
    readonly issuesFound: number;
  };
  readonly debugger: {
    readonly totalEvents: number;
    readonly breakpointHits: number;
    readonly watchpointHits: number;
    readonly debugOverhead: number;
  };
  readonly synchronizer?: import('../integration/register-flag-sync').SyncPerformanceMetrics;
}

/**
 * State system status information
 */
export interface StateSystemStatus {
  readonly initialized: boolean;
  readonly debugging: boolean;
  readonly validating: boolean;
  readonly synchronizing: boolean;
  readonly currentStateId?: string;
  readonly snapshotCount: number;
  readonly errorCount: number;
  readonly warnings: string[];
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create complete state management system
 */
export function createCompleteStateSystem(
  registerManager?: import('../registers/register-manager').RegisterManager,
  memoryManager?: import('../memory/memory-manager').MemoryManager,
  flagManager?: import('../flags/flag-manager').FlagManager,
  config?: StateSystemConfig
): {
  stateManager: StateManager;
  validator: StateValidator;
  debugger: StateDebugger;
  synchronizer?: RegisterFlagSynchronizer;
} {
  const performanceLevel = config?.performance || 'BALANCED';
  
  // Create state manager
  const stateManager = performanceLevel === 'MAXIMUM'
    ? createHighPerformanceStateManager(registerManager, memoryManager, flagManager)
    : performanceLevel === 'DEBUG'
    ? createDebugStateManager(registerManager, memoryManager, flagManager)
    : createStateManager(registerManager, memoryManager, flagManager, config?.stateManager);
  
  // Create validator
  const validationLevel = config?.validator?.validationLevel || 'STANDARD';
  const validator = validationLevel === 'MINIMAL'
    ? createMinimalStateValidator()
    : createStateValidator();
  
  // Create debugger
  const stateDebugger = config?.performance === 'MAXIMUM'
    ? createMinimalStateDebugger()
    : createStateDebugger(config?.debugger);
  
  // Create synchronizer if register and flag managers are available
  const synchronizer = registerManager && flagManager
    ? performanceLevel === 'MAXIMUM'
      ? createMinimalSynchronizer(registerManager, flagManager)
      : createRegisterFlagSynchronizer(registerManager, flagManager, stateManager, stateDebugger, config?.synchronizer)
    : undefined;
  
  return {
    stateManager,
    validator,
    debugger: stateDebugger,
    synchronizer
  };
}

/**
 * Create minimal state system for high-performance scenarios
 */
export function createMinimalStateSystem(
  registerManager?: import('../registers/register-manager').RegisterManager,
  flagManager?: import('../flags/flag-manager').FlagManager
): {
  stateManager: StateManager;
  validator: StateValidator;
  synchronizer?: RegisterFlagSynchronizer;
} {
  return {
    stateManager: createHighPerformanceStateManager(registerManager),
    validator: createMinimalStateValidator(),
    synchronizer: registerManager && flagManager 
      ? createMinimalSynchronizer(registerManager, flagManager)
      : undefined
  };
}

/**
 * Create debug state system with full monitoring
 */
export function createDebugStateSystem(
  registerManager?: import('../registers/register-manager').RegisterManager,
  memoryManager?: import('../memory/memory-manager').MemoryManager,
  flagManager?: import('../flags/flag-manager').FlagManager
): {
  stateManager: StateManager;
  validator: StateValidator;
  debugger: StateDebugger;
  synchronizer?: RegisterFlagSynchronizer;
} {
  const stateManager = createDebugStateManager(registerManager, memoryManager, flagManager);
  const validator = createStateValidator();
  const stateDebugger = createStateDebugger({
    enableTracing: true,
    enablePerformanceMonitoring: true,
    enableAnomalyDetection: true,
    verboseLogging: true
  });
  
  const synchronizer = registerManager && flagManager
    ? createRegisterFlagSynchronizer(registerManager, flagManager, stateManager, stateDebugger, {
        enablePerformanceMonitoring: true,
        enableDebugTracking: true,
        enableSyncValidation: true
      })
    : undefined;
  
  return {
    stateManager,
    validator,
    debugger: stateDebugger,
    synchronizer
  };
}

// ============================================================================
// SYSTEM MONITORING AND UTILITIES
// ============================================================================

/**
 * Get comprehensive performance statistics from all state components
 */
export function getStateSystemPerformanceStats(system: {
  stateManager: StateManager;
  validator: StateValidator;
  debugger: StateDebugger;
  synchronizer?: RegisterFlagSynchronizer;
}): StateSystemPerformanceMetrics {
  const stateManagerStats = system.stateManager.getPerformanceStats();
  const validatorStats = system.validator.getPerformanceStats();
  const debuggerStats = system.debugger.getPerformanceStats();
  const synchronizerStats = system.synchronizer?.getPerformanceMetrics();
  
  return {
    stateManager: {
      totalSnapshots: stateManagerStats.totalSnapshots,
      totalRestores: stateManagerStats.totalRestores,
      averageSnapshotTime: stateManagerStats.averageSnapshotTime,
      averageRestoreTime: stateManagerStats.averageRestoreTime,
      totalMemoryUsage: stateManagerStats.totalMemoryUsage
    },
    validator: {
      totalValidations: validatorStats.totalValidations,
      averageTime: validatorStats.averageTime,
      issuesFound: validatorStats.issuesFound
    },
    debugger: {
      totalEvents: debuggerStats.totalEvents,
      breakpointHits: debuggerStats.breakpointHits,
      watchpointHits: debuggerStats.watchpointHits,
      debugOverhead: debuggerStats.debugOverhead
    },
    synchronizer: synchronizerStats
  };
}

/**
 * Reset performance statistics for all state components
 */
export function resetStateSystemPerformanceStats(system: {
  stateManager: StateManager;
  validator: StateValidator;
  debugger: StateDebugger;
  synchronizer?: RegisterFlagSynchronizer;
}): void {
  system.stateManager.resetPerformanceStats();
  system.validator.resetPerformanceStats();
  system.debugger.resetPerformanceStats();
  system.synchronizer?.resetPerformanceMetrics();
}

/**
 * Get comprehensive state system status
 */
export function getStateSystemStatus(system: {
  stateManager: StateManager;
  validator: StateValidator;
  debugger: StateDebugger;
  synchronizer?: RegisterFlagSynchronizer;
}): StateSystemStatus {
  const debugState = system.debugger.getDebugState();
  const syncStatus = system.synchronizer?.getSyncStatus();
  const currentState = system.stateManager.getCurrentState();
  
  return {
    initialized: true,
    debugging: debugState.isDebugging,
    validating: true,
    synchronizing: syncStatus?.syncing || false,
    currentStateId: currentState?.id,
    snapshotCount: debugState.traceEntries,
    errorCount: syncStatus?.errors || 0,
    warnings: []
  };
}

/**
 * Validate entire state system integrity
 */
export function validateStateSystemIntegrity(system: {
  stateManager: StateManager;
  validator: StateValidator;
  debugger: StateDebugger;
  synchronizer?: RegisterFlagSynchronizer;
}): {
  valid: boolean;
  issues: string[];
  recommendations: string[];
} {
  const issues: string[] = [];
  const recommendations: string[] = [];
  
  // Validate current state if available
  const currentState = system.stateManager.getCurrentState();
  if (currentState) {
    const validationResult = system.validator.validateState(currentState);
    
    if (!validationResult.valid) {
      issues.push(...validationResult.issues.map(issue => issue.message));
      recommendations.push(...validationResult.summary.recommendations);
    }
  }
  
  // Check synchronizer integrity if available
  if (system.synchronizer) {
    const syncValidation = system.synchronizer.validateSyncState();
    if (!syncValidation.valid) {
      issues.push(...syncValidation.issues);
      recommendations.push('Review register-flag synchronization');
    }
  }
  
  // Check for performance issues
  const stats = getStateSystemPerformanceStats(system);
  if (stats.stateManager.averageSnapshotTime > 1.0) {
    issues.push('State snapshots are slow');
    recommendations.push('Consider optimizing state snapshot operations');
  }
  
  if (stats.debugger.debugOverhead > 10.0) {
    issues.push('Debug overhead is high');
    recommendations.push('Consider reducing debug monitoring scope');
  }
  
  return {
    valid: issues.length === 0,
    issues,
    recommendations
  };
}

// ============================================================================
// SYSTEM INFORMATION
// ============================================================================

/**
 * State system version and build information
 */
export const STATE_SYSTEM_INFO = {
  version: '1.0.0',
  buildDate: '2025-09-04',
  features: {
    stateSnapshots: true,
    stateRestore: true,
    comprehensiveValidation: true,
    realTimeDebugging: true,
    performanceMonitoring: true,
    anomalyDetection: true,
    hardwareAccuracy: true
  },
  components: {
    stateManager: 'Complete CPU state management with snapshots',
    validator: 'Comprehensive state validation and analysis',
    debugger: 'Advanced state monitoring and debugging',
    synchronizer: 'Real-time register-flag synchronization'
  }
} as const;