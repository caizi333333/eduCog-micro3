/**
 * 8051 State Debugger - Advanced State Monitoring and Analysis
 * 
 * Provides comprehensive debugging capabilities for CPU state analysis.
 * Includes state tracing, breakpoint management, and advanced diagnostic tools.
 * Performance target: <0.3μs for debug operations
 * 
 * Features:
 * - Real-time state monitoring
 * - Breakpoint and watchpoint management
 * - State change tracking and analysis
 * - Performance profiling integration
 * - Interactive debugging support
 * 
 * @author EduCog-Micro Simulation Engine - Task #005
 * @version 1.0.0
 */

import type { 
  Complete8051RegisterSystem,
  ProgramStatusWord,
  PSWBit
} from '../../types/register-types';

import type { CPUState, StateChangeEvent } from './state-manager';
import type { ValidationResult, StateAnomaly } from './state-validator';

import {
  extractPSWFlags,
  packPSWFlags,
  pswFlagsToString,
  pswToBinaryString,
  describeFlagChanges
} from '../flags/flag-utils';

// ============================================================================
// DEBUGGER TYPES AND INTERFACES
// ============================================================================

/**
 * Debug event types
 */
export enum DebugEventType {
  STATE_CHANGE = 'STATE_CHANGE',
  BREAKPOINT_HIT = 'BREAKPOINT_HIT',
  WATCHPOINT_HIT = 'WATCHPOINT_HIT',
  REGISTER_CHANGE = 'REGISTER_CHANGE',
  FLAG_CHANGE = 'FLAG_CHANGE',
  MEMORY_CHANGE = 'MEMORY_CHANGE',
  EXECUTION_STEP = 'EXECUTION_STEP',
  ANOMALY_DETECTED = 'ANOMALY_DETECTED',
  PERFORMANCE_WARNING = 'PERFORMANCE_WARNING'
}

/**
 * Debug event data
 */
export interface DebugEvent {
  readonly type: DebugEventType;
  readonly timestamp: number;
  readonly stateId?: string;
  readonly description: string;
  readonly details: DebugEventDetails;
  readonly severity: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
}

/**
 * Debug event details union
 */
export type DebugEventDetails = 
  | StateChangeDetails
  | BreakpointDetails
  | WatchpointDetails
  | RegisterChangeDetails
  | FlagChangeDetails
  | MemoryChangeDetails
  | ExecutionStepDetails
  | AnomalyDetails
  | PerformanceDetails;

/**
 * Specific debug event detail types
 */
export interface StateChangeDetails {
  readonly previousStateId: string;
  readonly newStateId: string;
  readonly operation: string;
  readonly changedComponents: string[];
}

export interface BreakpointDetails {
  readonly breakpointId: string;
  readonly address: number;
  readonly condition?: string;
  readonly hitCount: number;
}

export interface WatchpointDetails {
  readonly watchpointId: string;
  readonly address: number;
  readonly oldValue: number;
  readonly newValue: number;
  readonly accessType: 'READ' | 'write';
}

export interface RegisterChangeDetails {
  readonly registerName: string;
  readonly address: number;
  readonly oldValue: number;
  readonly newValue: number;
  readonly bank?: number;
}

export interface FlagChangeDetails {
  readonly flagName: keyof ProgramStatusWord;
  readonly oldValue: boolean;
  readonly newValue: boolean;
  readonly oldPSW: number;
  readonly newPSW: number;
}

export interface MemoryChangeDetails {
  readonly address: number;
  readonly oldValue: number;
  readonly newValue: number;
  readonly size: number;
}

export interface ExecutionStepDetails {
  readonly instruction: string;
  readonly address: number;
  readonly cycles: number;
  readonly flags: string[];
}

export interface AnomalyDetails {
  readonly anomaly: StateAnomaly;
  readonly confidence: number;
  readonly impact: string;
}

export interface PerformanceDetails {
  readonly metric: string;
  readonly value: number;
  readonly threshold: number;
  readonly recommendation: string;
}

/**
 * Breakpoint definition
 */
export interface Breakpoint {
  readonly id: string;
  readonly address: number;
  readonly enabled: boolean;
  readonly condition?: string;
  readonly hitCount: number;
  readonly maxHits?: number;
  readonly temporary: boolean;
  readonly description?: string;
}

/**
 * Watchpoint definition
 */
export interface Watchpoint {
  readonly id: string;
  readonly address: number;
  readonly enabled: boolean;
  readonly accessType: 'read' | 'write' | 'both';
  readonly condition?: string;
  readonly hitCount: number;
  readonly description?: string;
}

/**
 * State trace entry
 */
export interface StateTraceEntry {
  readonly timestamp: number;
  readonly stateId: string;
  readonly operation: string;
  readonly changes: StateChangeSummary;
  readonly performance: {
    readonly operationTime: number;
    readonly memoryUsage: number;
  };
}

/**
 * State change summary for tracing
 */
export interface StateChangeSummary {
  readonly registersChanged: string[];
  readonly flagsChanged: string[];
  readonly memoryChanged: Array<{ address: number; size: number }>;
  readonly executionChanged: string[];
}

/**
 * Debug session configuration
 */
export interface DebuggerConfig {
  /** Enable state tracing */
  readonly enableTracing: boolean;
  
  /** Maximum trace entries to keep */
  readonly maxTraceEntries: number;
  
  /** Enable automatic breakpoints */
  readonly enableAutoBreakpoints: boolean;
  
  /** Enable performance monitoring */
  readonly enablePerformanceMonitoring: boolean;
  
  /** Enable anomaly detection */
  readonly enableAnomalyDetection: boolean;
  
  /** Debug event buffer size */
  readonly eventBufferSize: number;
  
  /** Enable verbose logging */
  readonly verboseLogging: boolean;
}

/**
 * Default debugger configuration
 */
const DEFAULT_DEBUGGER_CONFIG: DebuggerConfig = {
  enableTracing: true,
  maxTraceEntries: 1000,
  enableAutoBreakpoints: false,
  enablePerformanceMonitoring: true,
  enableAnomalyDetection: true,
  eventBufferSize: 500,
  verboseLogging: false
};

// ============================================================================
// ADVANCED STATE DEBUGGER
// ============================================================================

/**
 * Comprehensive state debugging system with advanced monitoring capabilities
 * 
 * This debugger provides complete debugging support including breakpoints,
 * watchpoints, state tracing, and performance analysis with minimal overhead.
 */
export class StateDebugger {
  private readonly config: DebuggerConfig;
  
  // Debug session state
  private readonly breakpoints = new Map<string, Breakpoint>();
  private readonly watchpoints = new Map<string, Watchpoint>();
  private readonly debugEvents: DebugEvent[] = [];
  private readonly stateTrace: StateTraceEntry[] = [];
  
  // Event callbacks
  private readonly eventCallbacks = new Set<(event: DebugEvent) => void>();
  
  // Performance tracking
  private performanceMetrics = {
    totalEvents: 0,
    totalTraceEntries: 0,
    breakpointHits: 0,
    watchpointHits: 0,
    averageEventTime: 0,
    maxEventTime: 0,
    debugOverhead: 0
  };
  
  // Current debugging state
  private isDebugging = false;
  private currentStateId: string | null = null;
  private stepMode = false;
  private lastExecutionAddress = 0;

  constructor(config: Partial<DebuggerConfig> = {}) {
    this.config = { ...DEFAULT_DEBUGGER_CONFIG, ...config };
  }

  // ============================================================================
  // DEBUG SESSION CONTROL
  // ============================================================================

  /**
   * Start debugging session
   */
  public startDebugging(): void {
    this.isDebugging = true;
    this.recordEvent({
      type: DebugEventType.EXECUTION_STEP,
      timestamp: performance.now(),
      description: 'Debugging session started',
      details: {
        instruction: 'DEBUG_START',
        address: 0,
        cycles: 0,
        flags: []
      } as ExecutionStepDetails,
      severity: 'INFO'
    });
  }

  /**
   * Stop debugging session
   */
  public stopDebugging(): void {
    this.isDebugging = false;
    this.stepMode = false;
    this.recordEvent({
      type: DebugEventType.EXECUTION_STEP,
      timestamp: performance.now(),
      description: 'Debugging session stopped',
      details: {
        instruction: 'DEBUG_STOP',
        address: 0,
        cycles: 0,
        flags: []
      } as ExecutionStepDetails,
      severity: 'INFO'
    });
  }

  /**
   * Enable step-by-step execution mode
   */
  public enableStepMode(): void {
    this.stepMode = true;
    this.recordEvent({
      type: DebugEventType.EXECUTION_STEP,
      timestamp: performance.now(),
      description: 'Step mode enabled',
      details: {
        instruction: 'STEP_MODE',
        address: this.lastExecutionAddress,
        cycles: 0,
        flags: ['STEP']
      } as ExecutionStepDetails,
      severity: 'INFO'
    });
  }

  /**
   * Disable step-by-step execution mode
   */
  public disableStepMode(): void {
    this.stepMode = false;
    this.recordEvent({
      type: DebugEventType.EXECUTION_STEP,
      timestamp: performance.now(),
      description: 'Step mode disabled',
      details: {
        instruction: 'CONTINUE',
        address: this.lastExecutionAddress,
        cycles: 0,
        flags: ['CONTINUE']
      } as ExecutionStepDetails,
      severity: 'INFO'
    });
  }

  // ============================================================================
  // BREAKPOINT MANAGEMENT
  // ============================================================================

  /**
   * Set breakpoint at address
   */
  public setBreakpoint(
    address: number,
    condition?: string,
    description?: string,
    temporary: boolean = false
  ): string {
    const id = this.generateBreakpointId();
    const breakpoint: Breakpoint = {
      id,
      address,
      enabled: true,
      condition,
      hitCount: 0,
      temporary,
      description
    };
    
    this.breakpoints.set(id, breakpoint);
    
    this.recordEvent({
      type: DebugEventType.BREAKPOINT_HIT,
      timestamp: performance.now(),
      description: `Breakpoint set at 0x${address.toString(16)}`,
      details: {
        breakpointId: id,
        address,
        condition,
        hitCount: 0
      } as BreakpointDetails,
      severity: 'INFO'
    });
    
    return id;
  }

  /**
   * Remove breakpoint
   */
  public removeBreakpoint(id: string): boolean {
    const breakpoint = this.breakpoints.get(id);
    if (breakpoint) {
      this.breakpoints.delete(id);
      
      this.recordEvent({
        type: DebugEventType.BREAKPOINT_HIT,
        timestamp: performance.now(),
        description: `Breakpoint removed from 0x${breakpoint.address.toString(16)}`,
        details: {
          breakpointId: id,
          address: breakpoint.address,
          hitCount: breakpoint.hitCount
        } as BreakpointDetails,
        severity: 'INFO'
      });
      
      return true;
    }
    return false;
  }

  /**
   * Enable/disable breakpoint
   */
  public setBreakpointEnabled(id: string, enabled: boolean): boolean {
    const breakpoint = this.breakpoints.get(id);
    if (breakpoint) {
      this.breakpoints.set(id, { ...breakpoint, enabled });
      return true;
    }
    return false;
  }

  /**
   * Check if execution should break at address
   */
  public shouldBreakAt(address: number, state?: CPUState): Breakpoint | null {
    for (const breakpoint of this.breakpoints.values()) {
      if (breakpoint.enabled && breakpoint.address === address) {
        // Check condition if specified
        if (breakpoint.condition && state) {
          if (!this.evaluateCondition(breakpoint.condition, state)) {
            continue;
          }
        }
        
        // Update hit count
        const updatedBreakpoint = { ...breakpoint, hitCount: breakpoint.hitCount + 1 };
        this.breakpoints.set(breakpoint.id, updatedBreakpoint);
        
        // Record breakpoint hit
        this.recordEvent({
          type: DebugEventType.BREAKPOINT_HIT,
          timestamp: performance.now(),
          stateId: state?.id,
          description: `Breakpoint hit at 0x${address.toString(16)}`,
          details: {
            breakpointId: breakpoint.id,
            address,
            condition: breakpoint.condition,
            hitCount: updatedBreakpoint.hitCount
          } as BreakpointDetails,
          severity: 'WARNING'
        });
        
        this.performanceMetrics.breakpointHits++;
        
        // Remove temporary breakpoint
        if (breakpoint.temporary) {
          this.removeBreakpoint(breakpoint.id);
        }
        
        return updatedBreakpoint;
      }
    }
    
    return null;
  }

  // ============================================================================
  // WATCHPOINT MANAGEMENT
  // ============================================================================

  /**
   * Set watchpoint on memory/register address
   */
  public setWatchpoint(
    address: number,
    accessType: 'read' | 'write' | 'both' = 'both',
    condition?: string,
    description?: string
  ): string {
    const id = this.generateWatchpointId();
    const watchpoint: Watchpoint = {
      id,
      address,
      enabled: true,
      accessType,
      condition,
      hitCount: 0,
      description
    };
    
    this.watchpoints.set(id, watchpoint);
    
    this.recordEvent({
      type: DebugEventType.WATCHPOINT_HIT,
      timestamp: performance.now(),
      description: `Watchpoint set at 0x${address.toString(16)} (${accessType})`,
      details: {
        watchpointId: id,
        address,
        oldValue: 0,
        newValue: 0,
        accessType
      } as WatchpointDetails,
      severity: 'INFO'
    });
    
    return id;
  }

  /**
   * Remove watchpoint
   */
  public removeWatchpoint(id: string): boolean {
    const watchpoint = this.watchpoints.get(id);
    if (watchpoint) {
      this.watchpoints.delete(id);
      return true;
    }
    return false;
  }

  /**
   * Check for watchpoint hits
   */
  public checkWatchpoints(
    address: number,
    accessType: 'read' | 'write',
    oldValue: number,
    newValue: number,
    state?: CPUState
  ): Watchpoint | null {
    for (const watchpoint of this.watchpoints.values()) {
      if (watchpoint.enabled && watchpoint.address === address) {
        if (watchpoint.accessType !== 'both' && watchpoint.accessType !== accessType) {
          continue;
        }
        
        // Check condition if specified
        if (watchpoint.condition && state) {
          if (!this.evaluateCondition(watchpoint.condition, state)) {
            continue;
          }
        }
        
        // Update hit count
        const updatedWatchpoint = { ...watchpoint, hitCount: watchpoint.hitCount + 1 };
        this.watchpoints.set(watchpoint.id, updatedWatchpoint);
        
        // Record watchpoint hit
        this.recordEvent({
          type: DebugEventType.WATCHPOINT_HIT,
          timestamp: performance.now(),
          stateId: state?.id,
          description: `Watchpoint hit at 0x${address.toString(16)} (${accessType})`,
          details: {
            watchpointId: watchpoint.id,
            address,
            oldValue,
            newValue,
            accessType
          } as WatchpointDetails,
          severity: 'WARNING'
        });
        
        this.performanceMetrics.watchpointHits++;
        
        return updatedWatchpoint;
      }
    }
    
    return null;
  }

  // ============================================================================
  // STATE MONITORING AND TRACING
  // ============================================================================

  /**
   * Monitor state change
   */
  public onStateChange(event: StateChangeEvent): void {
    if (!this.isDebugging) return;
    
    const startTime = performance.now();
    
    try {
      // Update current state
      this.currentStateId = event.newState.id;
      
      // Record state change
      this.recordStateChange(event);
      
      // Add to trace if enabled
      if (this.config.enableTracing) {
        this.addToTrace(event);
      }
      
      // Check for anomalies if enabled
      if (this.config.enableAnomalyDetection) {
        this.checkForAnomalies(event.newState);
      }
      
      // Monitor performance if enabled
      if (this.config.enablePerformanceMonitoring) {
        this.monitorPerformance(event);
      }
      
    } finally {
      // Update debug overhead
      const debugTime = performance.now() - startTime;
      this.performanceMetrics.debugOverhead += debugTime;
      this.performanceMetrics.averageEventTime = 
        (this.performanceMetrics.averageEventTime * this.performanceMetrics.totalEvents + debugTime) /
        (this.performanceMetrics.totalEvents + 1);
      this.performanceMetrics.maxEventTime = Math.max(this.performanceMetrics.maxEventTime, debugTime);
      this.performanceMetrics.totalEvents++;
    }
  }

  /**
   * Monitor register change
   */
  public onRegisterChange(address: number, oldValue: number, newValue: number, registerName?: string): void {
    if (!this.isDebugging) return;
    
    // Check watchpoints
    this.checkWatchpoints(address, 'write', oldValue, newValue);
    
    // Record register change event
    this.recordEvent({
      type: DebugEventType.REGISTER_CHANGE,
      timestamp: performance.now(),
      stateId: this.currentStateId || undefined,
      description: `Register ${registerName || `0x${address.toString(16)}`} changed: 0x${oldValue.toString(16)} → 0x${newValue.toString(16)}`,
      details: {
        registerName: registerName || `0x${address.toString(16)}`,
        address,
        oldValue,
        newValue
      } as RegisterChangeDetails,
      severity: 'INFO'
    });
  }

  /**
   * Monitor flag change
   */
  public onFlagChange(flagName: keyof ProgramStatusWord, oldValue: boolean, newValue: boolean, oldPSW: number, newPSW: number): void {
    if (!this.isDebugging) return;
    
    // Record flag change event
    this.recordEvent({
      type: DebugEventType.FLAG_CHANGE,
      timestamp: performance.now(),
      stateId: this.currentStateId || undefined,
      description: `Flag ${flagName} changed: ${oldValue ? '1' : '0'} → ${newValue ? '1' : '0'}`,
      details: {
        flagName,
        oldValue,
        newValue,
        oldPSW,
        newPSW
      } as FlagChangeDetails,
      severity: 'INFO'
    });
  }

  /**
   * Monitor instruction execution
   */
  public onInstructionExecuted(instruction: string, address: number, cycles: number, flags: string[]): void {
    if (!this.isDebugging) return;
    
    this.lastExecutionAddress = address;
    
    // Check for breakpoint
    const breakpoint = this.shouldBreakAt(address);
    
    // Record execution step
    this.recordEvent({
      type: DebugEventType.EXECUTION_STEP,
      timestamp: performance.now(),
      stateId: this.currentStateId || undefined,
      description: `Executed: ${instruction} at 0x${address.toString(16)}`,
      details: {
        instruction,
        address,
        cycles,
        flags
      } as ExecutionStepDetails,
      severity: breakpoint ? 'WARNING' : 'INFO'
    });
    
    // Handle step mode
    if (this.stepMode && !breakpoint) {
      // In real implementation, this would pause execution
      if (this.config.verboseLogging) {
        console.log(`Step: ${instruction} at 0x${address.toString(16)}`);
      }
    }
  }

  // ============================================================================
  // DEBUG INFORMATION AND REPORTING
  // ============================================================================

  /**
   * Get current debug state
   */
  public getDebugState(): {
    isDebugging: boolean;
    stepMode: boolean;
    breakpoints: ReadonlyArray<Breakpoint>;
    watchpoints: ReadonlyArray<Watchpoint>;
    eventCount: number;
    traceEntries: number;
  } {
    return {
      isDebugging: this.isDebugging,
      stepMode: this.stepMode,
      breakpoints: Array.from(this.breakpoints.values()),
      watchpoints: Array.from(this.watchpoints.values()),
      eventCount: this.debugEvents.length,
      traceEntries: this.stateTrace.length
    };
  }

  /**
   * Get recent debug events
   */
  public getRecentEvents(count: number = 50): ReadonlyArray<DebugEvent> {
    return this.debugEvents.slice(-count);
  }

  /**
   * Get state trace
   */
  public getStateTrace(count?: number): ReadonlyArray<StateTraceEntry> {
    return count ? this.stateTrace.slice(-count) : this.stateTrace;
  }

  /**
   * Generate debug report
   */
  public generateDebugReport(): string {
    const stats = this.getPerformanceStats();
    const state = this.getDebugState();
    
    return `
8051 Simulation Debug Report
============================

Session Status:
- Debugging Active: ${state.isDebugging}
- Step Mode: ${state.stepMode}
- Current State: ${this.currentStateId || 'None'}

Breakpoints (${state.breakpoints.length}):
${state.breakpoints.map(bp => 
  `  ${bp.id}: 0x${bp.address.toString(16)} (${bp.enabled ? 'enabled' : 'disabled'}) - hits: ${bp.hitCount}`
).join('\n')}

Watchpoints (${state.watchpoints.length}):
${state.watchpoints.map(wp => 
  `  ${wp.id}: 0x${wp.address.toString(16)} (${wp.accessType}) - hits: ${wp.hitCount}`
).join('\n')}

Event Statistics:
- Total Events: ${stats.totalEvents}
- Breakpoint Hits: ${stats.breakpointHits}
- Watchpoint Hits: ${stats.watchpointHits}
- Trace Entries: ${stats.totalTraceEntries}

Performance:
- Average Event Time: ${stats.averageEventTime.toFixed(3)}ms
- Max Event Time: ${stats.maxEventTime.toFixed(3)}ms
- Debug Overhead: ${stats.debugOverhead.toFixed(3)}ms

Recent Events:
${this.getRecentEvents(10).map(event => 
  `  ${new Date(event.timestamp).toISOString()}: ${event.type} - ${event.description}`
).join('\n')}
`;
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  /**
   * Record debug event
   */
  private recordEvent(event: DebugEvent): void {
    this.debugEvents.push(event);
    
    // Trim event buffer if needed
    if (this.debugEvents.length > this.config.eventBufferSize) {
      this.debugEvents.shift();
    }
    
    // Notify callbacks
    for (const callback of this.eventCallbacks) {
      try {
        callback(event);
      } catch (error) {
        console.warn('Debug event callback error:', error);
      }
    }
  }

  /**
   * Record state change in debug log
   */
  private recordStateChange(event: StateChangeEvent): void {
    const changes = this.analyzeStateChanges(event.previousState, event.newState);
    
    this.recordEvent({
      type: DebugEventType.STATE_CHANGE,
      timestamp: performance.now(),
      stateId: event.newState.id,
      description: `State changed: ${event.operation}`,
      details: {
        previousStateId: event.previousState.id,
        newStateId: event.newState.id,
        operation: event.operation,
        changedComponents: changes.registersChanged.concat(changes.flagsChanged, changes.executionChanged)
      } as StateChangeDetails,
      severity: 'INFO'
    });
  }

  /**
   * Add state change to trace
   */
  private addToTrace(event: StateChangeEvent): void {
    const changes = this.analyzeStateChanges(event.previousState, event.newState);
    
    const traceEntry: StateTraceEntry = {
      timestamp: event.timestamp,
      stateId: event.newState.id,
      operation: event.operation,
      changes,
      performance: {
        operationTime: event.performance.operationTime,
        memoryUsage: event.newState.performance.memoryUsage
      }
    };
    
    this.stateTrace.push(traceEntry);
    this.performanceMetrics.totalTraceEntries++;
    
    // Trim trace if needed
    if (this.stateTrace.length > this.config.maxTraceEntries) {
      this.stateTrace.shift();
    }
  }

  /**
   * Analyze changes between two states
   */
  private analyzeStateChanges(previousState: CPUState, newState: CPUState): StateChangeSummary {
    const changes: StateChangeSummary = {
      registersChanged: [],
      flagsChanged: [],
      memoryChanged: [],
      executionChanged: []
    };
    
    // Compare registers (simplified)
    if (JSON.stringify(previousState.registers) !== JSON.stringify(newState.registers)) {
      changes.registersChanged.push('SFR');
    }
    
    // Compare flags
    const oldFlags = extractPSWFlags(packPSWFlags(previousState.registers.psw));
    const newFlags = extractPSWFlags(packPSWFlags(newState.registers.psw));
    const flagDiffs = comparePSWFlags(oldFlags, newFlags);
    changes.flagsChanged.push(...flagDiffs);
    
    // Compare memory (simplified)
    if (previousState.modifiedMemory.size !== newState.modifiedMemory.size) {
      changes.memoryChanged.push({ address: 0, size: newState.modifiedMemory.size });
    }
    
    // Compare execution state
    if (previousState.execution.instructionCycles !== newState.execution.instructionCycles) {
      changes.executionChanged.push('instructionCycles');
    }
    
    return changes;
  }

  /**
   * Check for state anomalies
   */
  private checkForAnomalies(state: CPUState): void {
    // Simple anomaly checks (would be more sophisticated in practice)
    
    // Check for stack overflow
    if (state.stack.pointer > 0x80) {
      this.recordEvent({
        type: DebugEventType.ANOMALY_DETECTED,
        timestamp: performance.now(),
        stateId: state.id,
        description: 'Potential stack overflow detected',
        details: {
          anomaly: {
            type: 'STACK_OVERFLOW' as any,
            severity: 'WARNING' as any,
            description: 'Stack pointer unusually high',
            affectedComponents: ['stack'],
            likelihood: 0.8,
            impact: {
              performance: 'LOW',
              functionality: 'HIGH',
              stability: 'HIGH'
            }
          },
          confidence: 0.8,
          impact: 'Stack may corrupt other memory regions'
        } as AnomalyDetails,
        severity: 'WARNING'
      });
    }
  }

  /**
   * Monitor performance metrics
   */
  private monitorPerformance(event: StateChangeEvent): void {
    // Check for performance warnings
    if (event.performance.operationTime > 1.0) {
      this.recordEvent({
        type: DebugEventType.PERFORMANCE_WARNING,
        timestamp: performance.now(),
        stateId: event.newState.id,
        description: 'Slow state operation detected',
        details: {
          metric: 'operationTime',
          value: event.performance.operationTime,
          threshold: 1.0,
          recommendation: 'Consider performance optimization'
        } as PerformanceDetails,
        severity: 'WARNING'
      });
    }
  }

  /**
   * Evaluate breakpoint/watchpoint condition
   */
  private evaluateCondition(condition: string, state: CPUState): boolean {
    // Simplified condition evaluation
    // In practice, this would parse and evaluate expressions like "ACC == 0x55"
    return true;
  }

  /**
   * Generate unique breakpoint ID
   */
  private generateBreakpointId(): string {
    return `bp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate unique watchpoint ID
   */
  private generateWatchpointId(): string {
    return `wp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // ============================================================================
  // EVENT SYSTEM
  // ============================================================================

  /**
   * Register debug event callback
   */
  public onDebugEvent(callback: (event: DebugEvent) => void): void {
    this.eventCallbacks.add(callback);
  }

  /**
   * Unregister debug event callback
   */
  public offDebugEvent(callback: (event: DebugEvent) => void): void {
    this.eventCallbacks.delete(callback);
  }

  // ============================================================================
  // PERFORMANCE MONITORING
  // ============================================================================

  /**
   * Get performance statistics
   */
  public getPerformanceStats() {
    return { ...this.performanceMetrics };
  }

  /**
   * Reset performance statistics
   */
  public resetPerformanceStats(): void {
    this.performanceMetrics = {
      totalEvents: 0,
      totalTraceEntries: 0,
      breakpointHits: 0,
      watchpointHits: 0,
      averageEventTime: 0,
      maxEventTime: 0,
      debugOverhead: 0
    };
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Clear all debug data
   */
  public clearDebugData(): void {
    this.debugEvents.length = 0;
    this.stateTrace.length = 0;
    this.resetPerformanceStats();
  }

  /**
   * Clear all breakpoints
   */
  public clearBreakpoints(): void {
    this.breakpoints.clear();
  }

  /**
   * Clear all watchpoints
   */
  public clearWatchpoints(): void {
    this.watchpoints.clear();
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create state debugger with default configuration
 */
export function createStateDebugger(config?: Partial<DebuggerConfig>): StateDebugger {
  return new StateDebugger(config);
}

/**
 * Create minimal state debugger for production
 */
export function createMinimalStateDebugger(): StateDebugger {
  return new StateDebugger({
    enableTracing: false,
    enableAutoBreakpoints: false,
    enablePerformanceMonitoring: false,
    enableAnomalyDetection: false,
    eventBufferSize: 50,
    verboseLogging: false
  });
}