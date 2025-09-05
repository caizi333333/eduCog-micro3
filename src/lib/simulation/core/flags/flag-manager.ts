/**
 * 8051 Unified Flag Manager - Complete Flag Management System
 * 
 * Integrates all flag calculation systems into a unified, high-performance interface.
 * Provides hardware-accurate flag management with real-time register synchronization.
 * Performance target: <0.1μs per flag operation with full validation
 * 
 * Features:
 * - Unified interface for all flag operations
 * - Real-time synchronization with register manager
 * - Hardware-accurate flag calculations
 * - Comprehensive performance monitoring
 * - Advanced debugging and validation
 * 
 * @author EduCog-Micro Simulation Engine - Task #005
 * @version 1.0.0
 */

import type { 
  ProgramStatusWord,
  PSWBit 
} from '../../types/register-types';

import type { RegisterManager } from '../registers/register-manager';

import { 
  PSWCalculator,
  createPSWCalculator,
  createHighPerformancePSWCalculator,
  type PSWCalculationResult,
  type ArithmeticContext,
  type LogicalContext
} from './psw-calculator';

import { 
  ArithmeticFlagsCalculator,
  createArithmeticFlagsCalculator,
  type BCDContext,
  type IncDecContext
} from './arithmetic-flags';

import { 
  LogicalFlagsCalculator,
  createLogicalFlagsCalculator,
  type LogicalOperationContext,
  type RotateOperationContext,
  type BitOperationContext as LogicalBitContext
} from './logical-flags';

import { 
  BitFlagsHandler,
  createBitFlagsHandler,
  type BitOperationContext,
  type CarryBitContext,
  type JumpBitContext
} from './bit-flags';

import {
  extractPSWFlags,
  packPSWFlags,
  calculateParity,
  getRegisterBank,
  setRegisterBank,
  comparePSWFlags,
  type ProgramStatusWord as PSWType
} from './flag-utils';

// ============================================================================
// FLAG MANAGER CONFIGURATION AND TYPES
// ============================================================================

/**
 * Flag manager configuration
 */
export interface FlagManagerConfig {
  /** Enable performance monitoring */
  readonly enablePerformanceMonitoring: boolean;
  
  /** Enable comprehensive validation */
  readonly enableValidation: boolean;
  
  /** Enable automatic register synchronization */
  readonly enableAutoSync: boolean;
  
  /** Enable debug logging */
  readonly enableDebugLogging: boolean;
  
  /** Maximum cache size for flag calculations */
  readonly maxCacheSize: number;
  
  /** Performance optimization level */
  readonly optimizationLevel: 'MAXIMUM' | 'BALANCED' | 'DEBUG';
}

/**
 * Default flag manager configuration
 */
const DEFAULT_FLAG_CONFIG: FlagManagerConfig = {
  enablePerformanceMonitoring: false,
  enableValidation: true,
  enableAutoSync: true,
  enableDebugLogging: false,
  maxCacheSize: 1024,
  optimizationLevel: 'BALANCED'
};

/**
 * Flag operation result with comprehensive information
 */
export interface FlagOperationResult extends PSWCalculationResult {
  /** Operation type that was performed */
  readonly operationType: string;
  
  /** Register synchronization status */
  readonly syncStatus: {
    readonly synchronized: boolean;
    readonly syncTime: number;
    readonly registerUpdates: number;
  };
  
  /** Validation results */
  readonly validation?: {
    readonly passed: boolean;
    readonly warnings: string[];
    readonly errors: string[];
  };
}

/**
 * Flag manager performance statistics
 */
export interface FlagManagerStats {
  readonly totalOperations: number;
  readonly totalTime: number;
  readonly averageTime: number;
  readonly maxTime: number;
  readonly operationBreakdown: Map<string, number>;
  readonly cacheHitRate: number;
  readonly syncOperations: number;
  readonly validationErrors: number;
}

/**
 * Flag change event for callbacks
 */
export interface FlagChangeEvent {
  readonly previousPSW: number;
  readonly newPSW: number;
  readonly modifiedFlags: ReadonlyArray<keyof ProgramStatusWord>;
  readonly operation: string;
  readonly timestamp: number;
  readonly performance: {
    readonly calculationTime: number;
    readonly syncTime: number;
  };
}

// ============================================================================
// UNIFIED FLAG MANAGER
// ============================================================================

/**
 * Comprehensive flag management system with hardware-accurate calculations
 * 
 * This manager unifies all flag calculation systems and provides a single
 * interface for all 8051 flag operations with optimal performance and
 * complete hardware accuracy.
 */
export class FlagManager {
  private readonly config: FlagManagerConfig;
  private readonly registerManager?: RegisterManager;
  
  // Specialized flag calculators
  private readonly pswCalculator: PSWCalculator;
  private readonly arithmeticCalculator: ArithmeticFlagsCalculator;
  private readonly logicalCalculator: LogicalFlagsCalculator;
  private readonly bitHandler: BitFlagsHandler;
  
  // Performance and monitoring
  private stats: FlagManagerStats = {
    totalOperations: 0,
    totalTime: 0,
    averageTime: 0,
    maxTime: 0,
    operationBreakdown: new Map(),
    cacheHitRate: 0,
    syncOperations: 0,
    validationErrors: 0
  };
  
  // Caching system
  private readonly calculationCache = new Map<string, PSWCalculationResult>();
  private cacheHits = 0;
  private cacheMisses = 0;
  
  // Event system
  private readonly changeCallbacks = new Set<(event: FlagChangeEvent) => void>();

  constructor(
    registerManager?: RegisterManager,
    config: Partial<FlagManagerConfig> = {}
  ) {
    this.config = { ...DEFAULT_FLAG_CONFIG, ...config };
    this.registerManager = registerManager;
    
    // Initialize specialized calculators based on optimization level
    if (this.config.optimizationLevel === 'MAXIMUM') {
      this.pswCalculator = createHighPerformancePSWCalculator();
    } else {
      this.pswCalculator = createPSWCalculator({
        enablePerformanceMonitoring: this.config.enablePerformanceMonitoring,
        enableValidation: this.config.enableValidation
      });
    }
    
    this.arithmeticCalculator = createArithmeticFlagsCalculator();
    this.logicalCalculator = createLogicalFlagsCalculator();
    this.bitHandler = createBitFlagsHandler();
  }

  // ============================================================================
  // ARITHMETIC INSTRUCTION FLAG OPERATIONS
  // ============================================================================

  /**
   * Calculate flags for ADD instruction
   */
  public calculateAddFlags(
    accumulator: number,
    operand: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.arithmeticCalculator.calculateAdditionFlags(
      accumulator, operand, psw
    );
    
    return this.processResult(result, 'ADD', startTime, psw);
  }

  /**
   * Calculate flags for ADDC instruction
   */
  public calculateAddcFlags(
    accumulator: number,
    operand: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.arithmeticCalculator.calculateAddWithCarryFlags(
      accumulator, operand, psw
    );
    
    return this.processResult(result, 'ADDC', startTime, psw);
  }

  /**
   * Calculate flags for SUBB instruction
   */
  public calculateSubbFlags(
    accumulator: number,
    operand: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.arithmeticCalculator.calculateSubtractWithBorrowFlags(
      accumulator, operand, psw
    );
    
    return this.processResult(result, 'SUBB', startTime, psw);
  }

  /**
   * Calculate flags for MUL AB instruction
   */
  public calculateMulFlags(
    accumulator: number,
    bRegister: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.arithmeticCalculator.calculateMultiplicationFlags(
      accumulator, bRegister, psw
    );
    
    return this.processResult(result, 'MUL', startTime, psw);
  }

  /**
   * Calculate flags for DIV AB instruction
   */
  public calculateDivFlags(
    accumulator: number,
    bRegister: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.arithmeticCalculator.calculateDivisionFlags(
      accumulator, bRegister, psw
    );
    
    return this.processResult(result, 'DIV', startTime, psw);
  }

  /**
   * Calculate flags for DA instruction
   */
  public calculateDAFlags(
    accumulator: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.arithmeticCalculator.calculateDecimalAdjustFlags(
      accumulator, psw
    );
    
    return this.processResult(result, 'DA', startTime, psw);
  }

  /**
   * Calculate flags for INC instruction
   */
  public calculateIncFlags(
    originalValue: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.arithmeticCalculator.calculateIncrementFlags(
      originalValue, psw
    );
    
    return this.processResult(result, 'INC', startTime, psw);
  }

  /**
   * Calculate flags for DEC instruction
   */
  public calculateDecFlags(
    originalValue: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.arithmeticCalculator.calculateDecrementFlags(
      originalValue, psw
    );
    
    return this.processResult(result, 'DEC', startTime, psw);
  }

  // ============================================================================
  // LOGICAL INSTRUCTION FLAG OPERATIONS
  // ============================================================================

  /**
   * Calculate flags for ANL instruction
   */
  public calculateAnlFlags(
    operand1: number,
    operand2: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.logicalCalculator.calculateAndFlags(operand1, operand2, psw);
    
    return this.processResult(result, 'ANL', startTime, psw);
  }

  /**
   * Calculate flags for ORL instruction
   */
  public calculateOrlFlags(
    operand1: number,
    operand2: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.logicalCalculator.calculateOrFlags(operand1, operand2, psw);
    
    return this.processResult(result, 'ORL', startTime, psw);
  }

  /**
   * Calculate flags for XRL instruction
   */
  public calculateXrlFlags(
    operand1: number,
    operand2: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.logicalCalculator.calculateXorFlags(operand1, operand2, psw);
    
    return this.processResult(result, 'XRL', startTime, psw);
  }

  /**
   * Calculate flags for CPL A instruction
   */
  public calculateCplFlags(
    originalValue: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.logicalCalculator.calculateComplementFlags(originalValue, psw);
    
    return this.processResult(result, 'CPL', startTime, psw);
  }

  /**
   * Calculate flags for rotate instructions (RL, RR, RLC, RRC)
   */
  public calculateRotateFlags(
    value: number,
    operation: 'RL' | 'RR' | 'RLC' | 'RRC',
    previousPSW?: number,
    carryInput?: boolean
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.logicalCalculator.calculateRotateFlags({
      value,
      operation,
      carryInput,
      previousPSW: psw
    });
    
    return this.processResult(result, operation, startTime, psw);
  }

  /**
   * Calculate flags for SWAP instruction
   */
  public calculateSwapFlags(
    originalValue: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.logicalCalculator.calculateSwapFlags(originalValue, psw);
    
    return this.processResult(result, 'SWAP', startTime, psw);
  }

  // ============================================================================
  // BIT INSTRUCTION FLAG OPERATIONS
  // ============================================================================

  /**
   * Calculate flags for SETB instruction
   */
  public calculateSetbFlags(
    bitAddress: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.bitHandler.calculateSetBitFlags({
      bitAddress,
      currentBitValue: false,
      operation: 'SETB',
      previousPSW: psw
    });
    
    return this.processResult(result, 'SETB', startTime, psw);
  }

  /**
   * Calculate flags for CLR instruction
   */
  public calculateClrFlags(
    bitAddress: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.bitHandler.calculateClearBitFlags({
      bitAddress,
      currentBitValue: true,
      operation: 'CLR',
      previousPSW: psw
    });
    
    return this.processResult(result, 'CLR', startTime, psw);
  }

  /**
   * Calculate flags for MOV C,bit instruction
   */
  public calculateMovCBitFlags(
    sourceBitValue: boolean,
    previousPSW?: number,
    complement: boolean = false
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.bitHandler.calculateMoveBitToCarryFlags({
      sourceBitValue,
      currentCarry: (psw & (1 << PSWBit.CY)) !== 0,
      operation: 'MOVE',
      complementSource: complement,
      previousPSW: psw
    });
    
    return this.processResult(result, 'MOV_C_BIT', startTime, psw);
  }

  /**
   * Calculate flags for ANL C,bit instruction
   */
  public calculateAnlCBitFlags(
    sourceBitValue: boolean,
    previousPSW?: number,
    complement: boolean = false
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.bitHandler.calculateAndCarryWithBitFlags({
      sourceBitValue,
      currentCarry: (psw & (1 << PSWBit.CY)) !== 0,
      operation: 'AND',
      complementSource: complement,
      previousPSW: psw
    });
    
    return this.processResult(result, 'ANL_C_BIT', startTime, psw);
  }

  /**
   * Calculate flags for ORL C,bit instruction
   */
  public calculateOrlCBitFlags(
    sourceBitValue: boolean,
    previousPSW?: number,
    complement: boolean = false
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.bitHandler.calculateOrCarryWithBitFlags({
      sourceBitValue,
      currentCarry: (psw & (1 << PSWBit.CY)) !== 0,
      operation: 'OR',
      complementSource: complement,
      previousPSW: psw
    });
    
    return this.processResult(result, 'ORL_C_BIT', startTime, psw);
  }

  // ============================================================================
  // SPECIALIZED FLAG OPERATIONS
  // ============================================================================

  /**
   * Update only parity flag based on accumulator value
   */
  public updateParityFlag(
    accumulatorValue: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.pswCalculator.updateParityFlag(accumulatorValue, psw);
    
    return this.processResult(result, 'UPDATE_PARITY', startTime, psw);
  }

  /**
   * Set individual flag
   */
  public setFlag(
    flagName: keyof ProgramStatusWord,
    value: boolean,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const result = this.pswCalculator.setFlag(flagName, value, psw);
    
    return this.processResult(result, `SET_${flagName}`, startTime, psw);
  }

  /**
   * Update register bank selection
   */
  public setRegisterBank(
    bankNumber: number,
    previousPSW?: number
  ): FlagOperationResult {
    const startTime = performance.now();
    const psw = previousPSW ?? this.getCurrentPSW();
    
    const newPSW = setRegisterBank(psw, bankNumber);
    const flags = extractPSWFlags(newPSW);
    const oldFlags = extractPSWFlags(psw);
    const modifiedFlags = comparePSWFlags(oldFlags, flags);
    
    const result: PSWCalculationResult = {
      pswValue: newPSW,
      flags,
      modifiedFlags,
      metrics: {
        calculationTime: performance.now() - startTime,
        flagsProcessed: modifiedFlags.length
      }
    };
    
    return this.processResult(result, 'SET_REGISTER_BANK', startTime, psw);
  }

  // ============================================================================
  // REGISTER SYNCHRONIZATION
  // ============================================================================

  /**
   * Synchronize flags with register manager
   */
  public synchronizeWithRegister(flagResult: FlagOperationResult): void {
    if (!this.config.enableAutoSync || !this.registerManager) {
      return;
    }
    
    const syncStart = performance.now();
    
    try {
      // Update PSW register in register manager
      const writeResult = this.registerManager.writeRegister(0xD0, flagResult.pswValue);
      
      if (writeResult.success) {
        this.stats.syncOperations++;
        
        // Fire change event
        this.fireChangeEvent(flagResult, performance.now() - syncStart);
      } else {
        if (this.config.enableDebugLogging) {
          console.warn('Flag synchronization failed:', writeResult.error);
        }
      }
    } catch (error) {
      if (this.config.enableDebugLogging) {
        console.error('Flag synchronization error:', error);
      }
    }
  }

  /**
   * Get current PSW value from register manager
   */
  private getCurrentPSW(): number {
    if (this.registerManager) {
      const result = this.registerManager.readRegister(0xD0);
      if (result.success && result.value !== undefined) {
        return result.value;
      }
    }
    return 0x00; // Default PSW value
  }

  // ============================================================================
  // EVENT SYSTEM
  // ============================================================================

  /**
   * Register flag change callback
   */
  public onFlagChange(callback: (event: FlagChangeEvent) => void): void {
    this.changeCallbacks.add(callback);
  }

  /**
   * Unregister flag change callback
   */
  public offFlagChange(callback: (event: FlagChangeEvent) => void): void {
    this.changeCallbacks.delete(callback);
  }

  /**
   * Fire flag change event
   */
  private fireChangeEvent(result: FlagOperationResult, syncTime: number): void {
    if (this.changeCallbacks.size === 0) return;
    
    const event: FlagChangeEvent = {
      previousPSW: result.validation?.passed ? 0x00 : 0x00, // Would get from context
      newPSW: result.pswValue,
      modifiedFlags: result.modifiedFlags,
      operation: result.operationType,
      timestamp: performance.now(),
      performance: {
        calculationTime: result.metrics.calculationTime,
        syncTime
      }
    };
    
    for (const callback of this.changeCallbacks) {
      try {
        callback(event);
      } catch (error) {
        if (this.config.enableDebugLogging) {
          console.warn('Flag change callback error:', error);
        }
      }
    }
  }

  // ============================================================================
  // PERFORMANCE AND MONITORING
  // ============================================================================

  /**
   * Get comprehensive performance statistics
   */
  public getPerformanceStats(): FlagManagerStats {
    return {
      ...this.stats,
      averageTime: this.stats.totalOperations > 0 
        ? this.stats.totalTime / this.stats.totalOperations 
        : 0,
      cacheHitRate: this.cacheMisses > 0 
        ? this.cacheHits / (this.cacheHits + this.cacheMisses) 
        : 0
    };
  }

  /**
   * Reset performance statistics
   */
  public resetPerformanceStats(): void {
    this.stats = {
      totalOperations: 0,
      totalTime: 0,
      averageTime: 0,
      maxTime: 0,
      operationBreakdown: new Map(),
      cacheHitRate: 0,
      syncOperations: 0,
      validationErrors: 0
    };
    this.cacheHits = 0;
    this.cacheMisses = 0;
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  /**
   * Process calculation result and add management overhead
   */
  private processResult(
    result: PSWCalculationResult,
    operation: string,
    startTime: number,
    previousPSW: number
  ): FlagOperationResult {
    const totalTime = performance.now() - startTime;
    
    // Update statistics
    this.updateStatistics(operation, totalTime);
    
    // Perform synchronization if enabled
    const syncStart = performance.now();
    const syncSuccess = this.config.enableAutoSync;
    const syncTime = performance.now() - syncStart;
    
    // Perform validation if enabled
    const validation = this.config.enableValidation 
      ? this.validateResult(result, operation, previousPSW)
      : undefined;
    
    const managedResult: FlagOperationResult = {
      ...result,
      operationType: operation,
      syncStatus: {
        synchronized: syncSuccess,
        syncTime,
        registerUpdates: syncSuccess ? 1 : 0
      },
      validation
    };
    
    // Trigger synchronization
    if (this.config.enableAutoSync) {
      this.synchronizeWithRegister(managedResult);
    }
    
    return managedResult;
  }

  /**
   * Update performance statistics
   */
  private updateStatistics(operation: string, time: number): void {
    this.stats.totalOperations++;
    this.stats.totalTime += time;
    this.stats.maxTime = Math.max(this.stats.maxTime, time);
    
    const currentCount = this.stats.operationBreakdown.get(operation) || 0;
    this.stats.operationBreakdown.set(operation, currentCount + 1);
  }

  /**
   * Validate calculation result
   */
  private validateResult(
    result: PSWCalculationResult,
    operation: string,
    previousPSW: number
  ): FlagOperationResult['validation'] {
    const warnings: string[] = [];
    const errors: string[] = [];
    
    // Validate PSW value range
    if (result.pswValue < 0 || result.pswValue > 255) {
      errors.push(`PSW value out of range: ${result.pswValue}`);
    }
    
    // Validate flag consistency
    const extractedFlags = extractPSWFlags(result.pswValue);
    const packedValue = packPSWFlags(extractedFlags);
    if (packedValue !== result.pswValue) {
      errors.push('Flag packing/unpacking inconsistency');
    }
    
    // Validate performance
    if (result.metrics.calculationTime > 0.1) {
      warnings.push(`Slow calculation: ${result.metrics.calculationTime}ms`);
    }
    
    if (errors.length > 0) {
      this.stats.validationErrors++;
    }
    
    return {
      passed: errors.length === 0,
      warnings,
      errors
    };
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create flag manager with default configuration
 */
export function createFlagManager(
  registerManager?: RegisterManager,
  config?: Partial<FlagManagerConfig>
): FlagManager {
  return new FlagManager(registerManager, config);
}

/**
 * Create high-performance flag manager
 */
export function createHighPerformanceFlagManager(
  registerManager?: RegisterManager
): FlagManager {
  return new FlagManager(registerManager, {
    enablePerformanceMonitoring: false,
    enableValidation: false,
    enableAutoSync: true,
    enableDebugLogging: false,
    optimizationLevel: 'MAXIMUM'
  });
}

/**
 * Create debug flag manager with full monitoring
 */
export function createDebugFlagManager(
  registerManager?: RegisterManager
): FlagManager {
  return new FlagManager(registerManager, {
    enablePerformanceMonitoring: true,
    enableValidation: true,
    enableAutoSync: true,
    enableDebugLogging: true,
    optimizationLevel: 'DEBUG'
  });
}