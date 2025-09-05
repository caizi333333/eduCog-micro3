/**
 * 8051 Logical Flags Calculator - Hardware-Accurate Logical Operations
 * 
 * Provides optimized, hardware-accurate flag calculations for all 8051 logical instructions.
 * Includes specialized support for bit manipulation and rotate operations.
 * Performance target: <0.05μs per flag calculation
 * 
 * Supported Operations:
 * - ANL, ORL, XRL (Logical AND, OR, XOR)
 * - CPL (Complement)
 * - CLR, SETB (Clear/Set bit operations)
 * - RL, RR, RLC, RRC (Rotate operations)
 * - SWAP (Nibble swap)
 * - MOV bit operations
 * 
 * @author EduCog-Micro Simulation Engine - Task #005
 * @version 1.0.0
 */

import type { 
  ProgramStatusWord,
  PSWBit 
} from '../../types/register-types';

import type {
  PSWCalculationResult
} from './psw-calculator';

// ============================================================================
// LOGICAL OPERATION TYPES AND INTERFACES
// ============================================================================

/**
 * Logical operation context for flag calculations
 */
export interface LogicalOperationContext {
  /** First operand (typically accumulator) */
  readonly operand1: number;
  
  /** Second operand (for binary operations) */
  readonly operand2?: number;
  
  /** Result of logical operation */
  readonly result: number;
  
  /** Operation type */
  readonly operation: LogicalOperationType;
  
  /** Previous PSW value */
  readonly previousPSW: number;
  
  /** Additional context for specific operations */
  readonly context?: LogicalContextExtension;
}

/**
 * Logical operation types supported by the calculator
 */
export type LogicalOperationType = 
  | 'ANL' | 'ORL' | 'XRL'           // Basic logical operations
  | 'CPL'                          // Complement
  | 'CLR' | 'SETB'                 // Bit operations
  | 'RL' | 'RR'                    // Rotate operations
  | 'RLC' | 'RRC'                  // Rotate through carry
  | 'SWAP'                         // Nibble swap
  | 'MOV_BIT';                     // Bit move operations

/**
 * Extended context for specific logical operations
 */
export interface LogicalContextExtension {
  /** Carry input for rotate operations */
  readonly carryInput?: boolean;
  
  /** Bit position for bit operations */
  readonly bitPosition?: number;
  
  /** Source bit value for bit move operations */
  readonly sourceBitValue?: boolean;
  
  /** Target bit address for bit operations */
  readonly targetBitAddress?: number;
}

/**
 * Rotate operation context with optimized calculations
 */
export interface RotateOperationContext {
  /** Value to rotate */
  readonly value: number;
  
  /** Rotation direction and type */
  readonly operation: 'RL' | 'RR' | 'RLC' | 'RRC';
  
  /** Number of positions to rotate (default: 1) */
  readonly positions?: number;
  
  /** Carry input for RLC/RRC operations */
  readonly carryInput?: boolean;
  
  /** Previous PSW value */
  readonly previousPSW: number;
}

/**
 * Bit manipulation context
 */
export interface BitOperationContext {
  /** Target byte value */
  readonly byteValue: number;
  
  /** Bit position (0-7) */
  readonly bitPosition: number;
  
  /** Operation type */
  readonly operation: 'SETB' | 'CLR' | 'CPL_BIT' | 'MOV_BIT';
  
  /** New bit value (for MOV operations) */
  readonly newBitValue?: boolean;
  
  /** Previous PSW value */
  readonly previousPSW: number;
}

// ============================================================================
// HIGH-PERFORMANCE LOGICAL FLAGS CALCULATOR
// ============================================================================

/**
 * Optimized logical flags calculator with hardware-level precision
 * 
 * Features:
 * - Ultra-fast parity calculations using lookup tables
 * - Hardware-accurate rotate operation flags  
 * - Comprehensive bit manipulation support
 * - Sub-0.05μs calculation performance
 * - Zero side-effects on unrelated flags
 */
export class LogicalFlagsCalculator {
  // Pre-computed parity lookup table for 8-bit values
  private static readonly PARITY_TABLE: boolean[] = LogicalFlagsCalculator.generateParityTable();
  
  private performanceStats = {
    totalCalculations: 0,
    totalTime: 0,
    maxTime: 0,
    operationCounts: new Map<LogicalOperationType, number>()
  };

  /**
   * Generate parity lookup table for ultra-fast parity calculations
   */
  private static generateParityTable(): boolean[] {
    const table = new Array(256);
    for (let i = 0; i < 256; i++) {
      let count = 0;
      let temp = i;
      while (temp) {
        count++;
        temp &= temp - 1; // Brian Kernighan's algorithm
      }
      table[i] = (count & 1) !== 0; // Odd parity
    }
    return table;
  }

  // ============================================================================
  // BASIC LOGICAL OPERATIONS (ANL, ORL, XRL)
  // ============================================================================

  /**
   * Calculate flags for basic logical operations (ANL, ORL, XRL)
   * These operations only affect the parity flag
   */
  public calculateBasicLogicalFlags(context: LogicalOperationContext): PSWCalculationResult {
    const startTime = performance.now();
    
    const { result, operation, previousPSW } = context;
    
    // Validate operation type
    if (!['ANL', 'ORL', 'XRL'].includes(operation)) {
      throw new Error(`Invalid basic logical operation: ${operation}`);
    }
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    // For logical operations, only parity flag is affected
    const newParity = this.ultraFastParity(result & 0xFF);
    if (flags.P !== newParity) {
      flags.P = newParity;
      modified.push('P');
    }
    
    // All other flags (CY, AC, OV, F0, F1, RS1, RS0) remain unchanged
    
    const calculationTime = this.updateStats(operation, startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  /**
   * Calculate flags for ANL (Logical AND) operations
   * Optimized specifically for AND operations
   */
  public calculateAndFlags(
    operand1: number,
    operand2: number,
    previousPSW: number
  ): PSWCalculationResult {
    const result = (operand1 & operand2) & 0xFF;
    
    return this.calculateBasicLogicalFlags({
      operand1,
      operand2,
      result,
      operation: 'ANL',
      previousPSW
    });
  }

  /**
   * Calculate flags for ORL (Logical OR) operations  
   * Optimized specifically for OR operations
   */
  public calculateOrFlags(
    operand1: number,
    operand2: number,
    previousPSW: number
  ): PSWCalculationResult {
    const result = (operand1 | operand2) & 0xFF;
    
    return this.calculateBasicLogicalFlags({
      operand1,
      operand2,
      result,
      operation: 'ORL',
      previousPSW
    });
  }

  /**
   * Calculate flags for XRL (Logical XOR) operations
   * Optimized specifically for XOR operations
   */
  public calculateXorFlags(
    operand1: number,
    operand2: number,
    previousPSW: number
  ): PSWCalculationResult {
    const result = (operand1 ^ operand2) & 0xFF;
    
    return this.calculateBasicLogicalFlags({
      operand1,
      operand2,
      result,
      operation: 'XRL',
      previousPSW
    });
  }

  // ============================================================================
  // COMPLEMENT OPERATIONS
  // ============================================================================

  /**
   * Calculate flags for CPL A (Complement Accumulator) instruction
   * Only affects parity flag
   */
  public calculateComplementFlags(
    originalValue: number,
    previousPSW: number
  ): PSWCalculationResult {
    const startTime = performance.now();
    
    const result = (~originalValue) & 0xFF;
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    // CPL only affects parity flag
    const newParity = this.ultraFastParity(result);
    if (flags.P !== newParity) {
      flags.P = newParity;
      modified.push('P');
    }
    
    const calculationTime = this.updateStats('CPL', startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  /**
   * Calculate flags for CPL C (Complement Carry) instruction
   * Only affects carry flag
   */
  public calculateComplementCarryFlags(previousPSW: number): PSWCalculationResult {
    const startTime = performance.now();
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    // CPL C toggles the carry flag
    flags.CY = !flags.CY;
    modified.push('CY');
    
    const calculationTime = this.updateStats('CPL', startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  // ============================================================================
  // ROTATE OPERATIONS
  // ============================================================================

  /**
   * Calculate flags for rotate operations (RL, RR, RLC, RRC)
   * Hardware-accurate carry flag handling
   */
  public calculateRotateFlags(context: RotateOperationContext): PSWCalculationResult {
    const startTime = performance.now();
    
    const { value, operation, carryInput, previousPSW } = context;
    const original = value & 0xFF;
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    let result: number;
    let newCarry: boolean;
    
    switch (operation) {
      case 'RL':
        // Rotate left: MSB -> LSB, MSB -> CY
        result = ((original << 1) | (original >> 7)) & 0xFF;
        newCarry = (original & 0x80) !== 0;
        break;
        
      case 'RR':
        // Rotate right: LSB -> MSB, LSB -> CY
        result = ((original >> 1) | (original << 7)) & 0xFF;
        newCarry = (original & 0x01) !== 0;
        break;
        
      case 'RLC':
        // Rotate left through carry: MSB -> CY, CY -> LSB
        const currentCarry = carryInput ?? flags.CY;
        result = ((original << 1) | (currentCarry ? 1 : 0)) & 0xFF;
        newCarry = (original & 0x80) !== 0;
        break;
        
      case 'RRC':
        // Rotate right through carry: LSB -> CY, CY -> MSB
        const currentCarryRRC = carryInput ?? flags.CY;
        result = ((original >> 1) | (currentCarryRRC ? 0x80 : 0)) & 0xFF;
        newCarry = (original & 0x01) !== 0;
        break;
        
      default:
        throw new Error(`Invalid rotate operation: ${operation}`);
    }
    
    // Update carry flag
    if (flags.CY !== newCarry) {
      flags.CY = newCarry;
      modified.push('CY');
    }
    
    // Update parity flag
    const newParity = this.ultraFastParity(result);
    if (flags.P !== newParity) {
      flags.P = newParity;
      modified.push('P');
    }
    
    const calculationTime = this.updateStats(operation, startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  /**
   * Calculate flags for SWAP A instruction
   * Exchanges upper and lower nibbles
   */
  public calculateSwapFlags(
    originalValue: number,
    previousPSW: number
  ): PSWCalculationResult {
    const startTime = performance.now();
    
    const original = originalValue & 0xFF;
    const result = ((original & 0x0F) << 4) | ((original & 0xF0) >> 4);
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    // SWAP only affects parity flag
    const newParity = this.ultraFastParity(result);
    if (flags.P !== newParity) {
      flags.P = newParity;
      modified.push('P');
    }
    
    const calculationTime = this.updateStats('SWAP', startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  // ============================================================================
  // BIT MANIPULATION OPERATIONS
  // ============================================================================

  /**
   * Calculate flags for bit manipulation operations (SETB, CLR)
   * These operations typically don't affect PSW flags in accumulator operations
   */
  public calculateBitManipulationFlags(context: BitOperationContext): PSWCalculationResult {
    const startTime = performance.now();
    
    const { byteValue, bitPosition, operation, newBitValue, previousPSW } = context;
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    let result: number;
    
    switch (operation) {
      case 'SETB':
        result = byteValue | (1 << bitPosition);
        break;
        
      case 'CLR':
        result = byteValue & ~(1 << bitPosition);
        break;
        
      case 'CPL_BIT':
        result = byteValue ^ (1 << bitPosition);
        break;
        
      case 'MOV_BIT':
        if (newBitValue === undefined) {
          throw new Error('newBitValue required for MOV_BIT operation');
        }
        result = newBitValue 
          ? (byteValue | (1 << bitPosition))
          : (byteValue & ~(1 << bitPosition));
        break;
        
      default:
        throw new Error(`Invalid bit operation: ${operation}`);
    }
    
    // For accumulator bit operations, update parity flag
    const newParity = this.ultraFastParity(result & 0xFF);
    if (flags.P !== newParity) {
      flags.P = newParity;
      modified.push('P');
    }
    
    const calculationTime = this.updateStats(operation, startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  /**
   * Calculate flags for SETB C (Set Carry) instruction
   */
  public calculateSetCarryFlags(previousPSW: number): PSWCalculationResult {
    const startTime = performance.now();
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    if (!flags.CY) {
      flags.CY = true;
      modified.push('CY');
    }
    
    const calculationTime = this.updateStats('SETB', startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  /**
   * Calculate flags for CLR C (Clear Carry) instruction
   */
  public calculateClearCarryFlags(previousPSW: number): PSWCalculationResult {
    const startTime = performance.now();
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    if (flags.CY) {
      flags.CY = false;
      modified.push('CY');
    }
    
    const calculationTime = this.updateStats('CLR', startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  // ============================================================================
  // SPECIALIZED FLAG OPERATIONS
  // ============================================================================

  /**
   * Update only parity flag for data movement operations
   */
  public updateParityFlag(value: number, previousPSW: number): PSWCalculationResult {
    const startTime = performance.now();
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    const newParity = this.ultraFastParity(value & 0xFF);
    if (flags.P !== newParity) {
      flags.P = newParity;
      modified.push('P');
    }
    
    const calculationTime = this.updateStats('MOV_BIT', startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  /**
   * Calculate flags for conditional bit operations based on carry flag
   */
  public calculateConditionalBitFlags(
    condition: boolean,
    previousPSW: number
  ): PSWCalculationResult {
    const startTime = performance.now();
    
    const flags = this.extractFlags(previousPSW);
    const modified: Array<keyof ProgramStatusWord> = [];
    
    // Update flags based on condition (used in JC, JNC, etc.)
    // These instructions don't typically modify flags, just test them
    
    const calculationTime = this.updateStats('MOV_BIT', startTime);
    
    return {
      pswValue: this.packFlags(flags),
      flags: { ...flags },
      modifiedFlags: modified,
      metrics: {
        calculationTime,
        flagsProcessed: modified.length
      }
    };
  }

  // ============================================================================
  // OPTIMIZED HELPER METHODS
  // ============================================================================

  /**
   * Ultra-fast parity calculation using pre-computed lookup table
   */
  private ultraFastParity(value: number): boolean {
    return LogicalFlagsCalculator.PARITY_TABLE[value & 0xFF];
  }

  /**
   * Extract PSW flags efficiently using bit manipulation
   */
  private extractFlags(pswValue: number): ProgramStatusWord {
    return {
      CY: (pswValue & (1 << PSWBit.CY)) !== 0,
      AC: (pswValue & (1 << PSWBit.AC)) !== 0,
      F0: (pswValue & (1 << PSWBit.F0)) !== 0,
      RS1: (pswValue & (1 << PSWBit.RS1)) !== 0,
      RS0: (pswValue & (1 << PSWBit.RS0)) !== 0,
      OV: (pswValue & (1 << PSWBit.OV)) !== 0,
      F1: (pswValue & (1 << PSWBit.F1)) !== 0,
      P: (pswValue & (1 << PSWBit.P)) !== 0
    };
  }

  /**
   * Pack PSW flags efficiently using bitwise operations
   */
  private packFlags(flags: ProgramStatusWord): number {
    let pswValue = 0;
    
    if (flags.CY) pswValue |= (1 << PSWBit.CY);
    if (flags.AC) pswValue |= (1 << PSWBit.AC);
    if (flags.F0) pswValue |= (1 << PSWBit.F0);
    if (flags.RS1) pswValue |= (1 << PSWBit.RS1);
    if (flags.RS0) pswValue |= (1 << PSWBit.RS0);
    if (flags.OV) pswValue |= (1 << PSWBit.OV);
    if (flags.F1) pswValue |= (1 << PSWBit.F1);
    if (flags.P) pswValue |= (1 << PSWBit.P);
    
    return pswValue;
  }

  /**
   * Update performance statistics
   */
  private updateStats(operation: LogicalOperationType, startTime: number): number {
    const duration = performance.now() - startTime;
    
    this.performanceStats.totalCalculations++;
    this.performanceStats.totalTime += duration;
    this.performanceStats.maxTime = Math.max(this.performanceStats.maxTime, duration);
    
    const currentCount = this.performanceStats.operationCounts.get(operation) || 0;
    this.performanceStats.operationCounts.set(operation, currentCount + 1);
    
    return duration;
  }

  /**
   * Get performance statistics
   */
  public getPerformanceStats() {
    return {
      ...this.performanceStats,
      averageTime: this.performanceStats.totalCalculations > 0 
        ? this.performanceStats.totalTime / this.performanceStats.totalCalculations 
        : 0
    };
  }

  /**
   * Reset performance statistics
   */
  public resetPerformanceStats(): void {
    this.performanceStats = {
      totalCalculations: 0,
      totalTime: 0,
      maxTime: 0,
      operationCounts: new Map()
    };
  }
}

// ============================================================================
// FACTORY FUNCTIONS AND CONVENIENCE METHODS
// ============================================================================

/**
 * Create logical flags calculator
 */
export function createLogicalFlagsCalculator(): LogicalFlagsCalculator {
  return new LogicalFlagsCalculator();
}

/**
 * Convenience function for ANL operation
 */
export function calculateAnlFlags(
  operand1: number,
  operand2: number,
  previousPSW: number,
  calculator?: LogicalFlagsCalculator
): PSWCalculationResult {
  const calc = calculator || createLogicalFlagsCalculator();
  return calc.calculateAndFlags(operand1, operand2, previousPSW);
}

/**
 * Convenience function for ORL operation
 */
export function calculateOrlFlags(
  operand1: number,
  operand2: number,
  previousPSW: number,
  calculator?: LogicalFlagsCalculator
): PSWCalculationResult {
  const calc = calculator || createLogicalFlagsCalculator();
  return calc.calculateOrFlags(operand1, operand2, previousPSW);
}

/**
 * Convenience function for XRL operation
 */
export function calculateXrlFlags(
  operand1: number,
  operand2: number,
  previousPSW: number,
  calculator?: LogicalFlagsCalculator
): PSWCalculationResult {
  const calc = calculator || createLogicalFlagsCalculator();
  return calc.calculateXorFlags(operand1, operand2, previousPSW);
}

/**
 * Convenience function for rotate operations
 */
export function calculateRotateFlags(
  value: number,
  operation: 'RL' | 'RR' | 'RLC' | 'RRC',
  previousPSW: number,
  carryInput?: boolean,
  calculator?: LogicalFlagsCalculator
): PSWCalculationResult {
  const calc = calculator || createLogicalFlagsCalculator();
  return calc.calculateRotateFlags({
    value,
    operation,
    carryInput,
    previousPSW
  });
}

/**
 * Convenience function for SWAP operation
 */
export function calculateSwapFlags(
  value: number,
  previousPSW: number,
  calculator?: LogicalFlagsCalculator
): PSWCalculationResult {
  const calc = calculator || createLogicalFlagsCalculator();
  return calc.calculateSwapFlags(value, previousPSW);
}