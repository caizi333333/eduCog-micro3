/**
 * 8051 Flag Management System - Main Export Index
 * 
 * Complete flag management system for Intel 8051 microcontroller simulation.
 * Provides hardware-accurate flag calculations with optimal performance.
 * 
 * @author EduCog-Micro Simulation Engine - Task #005
 * @version 1.0.0
 */

// ============================================================================
// CORE FLAG CALCULATION EXPORTS
// ============================================================================

// PSW Calculator - Core flag calculation engine
export {
  PSWCalculator,
  createPSWCalculator,
  createHighPerformancePSWCalculator,
  createDebugPSWCalculator,
  type PSWCalculationResult,
  type ArithmeticContext,
  type LogicalContext,
  type PSWCalculatorConfig
} from './psw-calculator';

// Arithmetic Flags Calculator - Specialized arithmetic operations
export {
  ArithmeticFlagsCalculator,
  createArithmeticFlagsCalculator,
  calculateAddFlags,
  calculateSubbFlags,
  calculateMulFlags,
  calculateDivFlags,
  type BCDContext,
  type IncDecContext,
  type ExtendedArithmeticContext
} from './arithmetic-flags';

// Logical Flags Calculator - Specialized logical operations
export {
  LogicalFlagsCalculator,
  createLogicalFlagsCalculator,
  calculateAnlFlags,
  calculateOrlFlags,
  calculateXrlFlags,
  calculateRotateFlags,
  calculateSwapFlags,
  type LogicalOperationContext,
  type RotateOperationContext,
  type BitOperationContext as LogicalBitOperationContext,
  type LogicalOperationType
} from './logical-flags';

// Bit Flags Handler - Specialized bit manipulation operations
export {
  BitFlagsHandler,
  createBitFlagsHandler,
  calculateSetBitFlags,
  calculateClearBitFlags,
  calculateMoveBitToCarryFlags,
  calculateAndCarryWithBitFlags,
  calculateOrCarryWithBitFlags,
  type BitOperationContext,
  type CarryBitContext,
  type JumpBitContext,
  type BitOperationType
} from './bit-flags';

// ============================================================================
// UNIFIED FLAG MANAGEMENT EXPORTS
// ============================================================================

// Flag Manager - Unified interface for all flag operations
export {
  FlagManager,
  createFlagManager,
  createHighPerformanceFlagManager,
  createDebugFlagManager,
  type FlagManagerConfig,
  type FlagOperationResult,
  type FlagManagerStats,
  type FlagChangeEvent
} from './flag-manager';

// ============================================================================
// FLAG UTILITIES AND HELPERS
// ============================================================================

// Flag Utilities - Common flag operations and calculations
export {
  extractPSWFlags,
  packPSWFlags,
  getFlagValue,
  setFlagValue,
  getFlagBitPosition,
  calculateParity,
  calculateParityBitwise,
  hasAdditionCarry,
  hasAuxiliaryCarry,
  hasSubtractionBorrow,
  hasAuxiliaryBorrow,
  hasSignedOverflowAdd,
  hasSignedOverflowSub,
  getRegisterBank,
  setRegisterBank,
  isBitAddressableRAM,
  isBitAddressableSFR,
  bitAddressToByteAndBit,
  byteAndBitToBitAddress,
  comparePSWFlags,
  validatePSWFlags,
  createDefaultPSWFlags,
  clonePSWFlags,
  pswFlagsToString,
  pswToBinaryString,
  describeFlagChanges,
  batchFlagOperations,
  getMultipleFlagValues
} from './flag-utils';

// ============================================================================
// TYPE RE-EXPORTS
// ============================================================================

// Re-export important types from register-types for convenience
export type {
  ProgramStatusWord,
  PSWBit,
  SFRAddress,
  CommonBitAddresses
} from '../../types/register-types';

// ============================================================================
// PERFORMANCE AND DEBUG EXPORTS
// ============================================================================

// Performance monitoring types
export interface FlagSystemPerformanceStats {
  readonly pswCalculator: ReturnType<PSWCalculator['getPerformanceStats']>;
  readonly arithmeticCalculator: ReturnType<ArithmeticFlagsCalculator['getPerformanceStats']>;
  readonly logicalCalculator: ReturnType<LogicalFlagsCalculator['getPerformanceStats']>;
  readonly bitHandler: ReturnType<BitFlagsHandler['getPerformanceStats']>;
  readonly flagManager?: FlagManagerStats;
}

// Debug information types
export interface FlagSystemDebugInfo {
  readonly version: string;
  readonly buildDate: string;
  readonly features: {
    readonly hardwareAccuracy: boolean;
    readonly performanceOptimized: boolean;
    readonly realTimeSync: boolean;
    readonly comprehensiveValidation: boolean;
  };
  readonly supportedOperations: {
    readonly arithmetic: string[];
    readonly logical: string[];
    readonly bitOperations: string[];
  };
}

// ============================================================================
// SYSTEM INFORMATION
// ============================================================================

/**
 * Flag system version and build information
 */
export const FLAG_SYSTEM_INFO: FlagSystemDebugInfo = {
  version: '1.0.0',
  buildDate: '2025-09-04',
  features: {
    hardwareAccuracy: true,
    performanceOptimized: true,
    realTimeSync: true,
    comprehensiveValidation: true
  },
  supportedOperations: {
    arithmetic: ['ADD', 'ADDC', 'SUBB', 'MUL', 'DIV', 'DA', 'INC', 'DEC'],
    logical: ['ANL', 'ORL', 'XRL', 'CPL', 'RL', 'RR', 'RLC', 'RRC', 'SWAP'],
    bitOperations: ['SETB', 'CLR', 'CPL', 'MOV_C_BIT', 'MOV_BIT_C', 'ANL_C_BIT', 'ORL_C_BIT', 'JB', 'JNB', 'JBC']
  }
};

// ============================================================================
// CONVENIENCE FACTORY FUNCTIONS
// ============================================================================

/**
 * Create complete flag management system with all components
 */
export function createCompleteFlagSystem(config?: {
  performance?: 'MAXIMUM' | 'BALANCED' | 'DEBUG';
  enableValidation?: boolean;
  enableMonitoring?: boolean;
}): {
  pswCalculator: PSWCalculator;
  arithmeticCalculator: ArithmeticFlagsCalculator;
  logicalCalculator: LogicalFlagsCalculator;
  bitHandler: BitFlagsHandler;
  flagManager: FlagManager;
} {
  const performanceLevel = config?.performance || 'BALANCED';
  
  // Create specialized calculators
  const pswCalculator = performanceLevel === 'MAXIMUM' 
    ? createHighPerformancePSWCalculator()
    : performanceLevel === 'DEBUG'
    ? createDebugPSWCalculator()
    : createPSWCalculator();
    
  const arithmeticCalculator = createArithmeticFlagsCalculator();
  const logicalCalculator = createLogicalFlagsCalculator();
  const bitHandler = createBitFlagsHandler();
  
  // Create unified flag manager
  const flagManager = performanceLevel === 'MAXIMUM'
    ? createHighPerformanceFlagManager()
    : performanceLevel === 'DEBUG'
    ? createDebugFlagManager()
    : createFlagManager();
    
  return {
    pswCalculator,
    arithmeticCalculator,
    logicalCalculator,
    bitHandler,
    flagManager
  };
}

/**
 * Create minimal flag system for high-performance scenarios
 */
export function createMinimalFlagSystem(): {
  pswCalculator: PSWCalculator;
  arithmeticCalculator: ArithmeticFlagsCalculator;
  flagManager: FlagManager;
} {
  return {
    pswCalculator: createHighPerformancePSWCalculator(),
    arithmeticCalculator: createArithmeticFlagsCalculator(),
    flagManager: createHighPerformanceFlagManager()
  };
}

/**
 * Get comprehensive performance statistics from all flag components
 */
export function getFlagSystemPerformanceStats(system: {
  pswCalculator: PSWCalculator;
  arithmeticCalculator: ArithmeticFlagsCalculator;
  logicalCalculator: LogicalFlagsCalculator;
  bitHandler: BitFlagsHandler;
  flagManager?: FlagManager;
}): FlagSystemPerformanceStats {
  return {
    pswCalculator: system.pswCalculator.getPerformanceStats(),
    arithmeticCalculator: system.arithmeticCalculator.getPerformanceStats(),
    logicalCalculator: system.logicalCalculator.getPerformanceStats(),
    bitHandler: system.bitHandler.getPerformanceStats(),
    flagManager: system.flagManager?.getPerformanceStats()
  };
}

/**
 * Reset performance statistics for all flag components
 */
export function resetFlagSystemPerformanceStats(system: {
  pswCalculator: PSWCalculator;
  arithmeticCalculator: ArithmeticFlagsCalculator;
  logicalCalculator: LogicalFlagsCalculator;
  bitHandler: BitFlagsHandler;
  flagManager?: FlagManager;
}): void {
  system.pswCalculator.resetPerformanceStats();
  system.arithmeticCalculator.resetPerformanceStats();
  system.logicalCalculator.resetPerformanceStats();
  system.bitHandler.resetPerformanceStats();
  system.flagManager?.resetPerformanceStats();
}