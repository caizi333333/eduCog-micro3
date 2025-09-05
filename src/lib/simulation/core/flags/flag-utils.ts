/**
 * 8051 Flag Utilities - Common Flag Operation Helpers
 * 
 * Provides utility functions for common flag operations and calculations.
 * Optimized for maximum performance and hardware accuracy.
 * 
 * @author EduCog-Micro Simulation Engine - Task #005
 * @version 1.0.0
 */

import type { 
  ProgramStatusWord
} from '../../types/register-types';

import { PSWBit } from '../../types/register-types';

// ============================================================================
// COMMON FLAG OPERATIONS
// ============================================================================

/**
 * Extract individual PSW flags from register value
 */
export function extractPSWFlags(pswValue: number): ProgramStatusWord {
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
 * Pack PSW flags into register value
 */
export function packPSWFlags(flags: ProgramStatusWord): number {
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
 * Get individual flag value from PSW register
 */
export function getFlagValue(pswValue: number, flag: keyof ProgramStatusWord): boolean {
  switch (flag) {
    case 'CY': return (pswValue & (1 << PSWBit.CY)) !== 0;
    case 'AC': return (pswValue & (1 << PSWBit.AC)) !== 0;
    case 'F0': return (pswValue & (1 << PSWBit.F0)) !== 0;
    case 'RS1': return (pswValue & (1 << PSWBit.RS1)) !== 0;
    case 'RS0': return (pswValue & (1 << PSWBit.RS0)) !== 0;
    case 'OV': return (pswValue & (1 << PSWBit.OV)) !== 0;
    case 'F1': return (pswValue & (1 << PSWBit.F1)) !== 0;
    case 'P': return (pswValue & (1 << PSWBit.P)) !== 0;
    default: return false;
  }
}

/**
 * Set individual flag in PSW register
 */
export function setFlagValue(pswValue: number, flag: keyof ProgramStatusWord, value: boolean): number {
  const bitPosition = getFlagBitPosition(flag);
  
  if (value) {
    return pswValue | (1 << bitPosition);
  } else {
    return pswValue & ~(1 << bitPosition);
  }
}

/**
 * Get bit position for flag
 */
export function getFlagBitPosition(flag: keyof ProgramStatusWord): number {
  switch (flag) {
    case 'CY': return PSWBit.CY;
    case 'AC': return PSWBit.AC;
    case 'F0': return PSWBit.F0;
    case 'RS1': return PSWBit.RS1;
    case 'RS0': return PSWBit.RS0;
    case 'OV': return PSWBit.OV;
    case 'F1': return PSWBit.F1;
    case 'P': return PSWBit.P;
    default: throw new Error(`Unknown flag: ${flag}`);
  }
}

// ============================================================================
// PARITY CALCULATIONS
// ============================================================================

// Pre-computed parity lookup table for ultra-fast calculations
const PARITY_TABLE = new Array(256);
for (let i = 0; i < 256; i++) {
  let count = 0;
  let temp = i;
  while (temp) {
    count++;
    temp &= temp - 1; // Brian Kernighan's algorithm
  }
  PARITY_TABLE[i] = (count & 1) !== 0; // Odd parity
}

/**
 * Ultra-fast parity calculation using lookup table
 */
export function calculateParity(value: number): boolean {
  return PARITY_TABLE[value & 0xFF];
}

/**
 * Calculate parity using bit manipulation (for educational purposes)
 */
export function calculateParityBitwise(value: number): boolean {
  let count = 0;
  let temp = value & 0xFF;
  
  while (temp) {
    count++;
    temp &= temp - 1; // Clear lowest set bit
  }
  
  return (count & 1) !== 0; // Odd parity
}

// ============================================================================
// CARRY AND OVERFLOW CALCULATIONS
// ============================================================================

/**
 * Check if addition produces carry from bit 7
 */
export function hasAdditionCarry(operand1: number, operand2: number, carryIn: number = 0): boolean {
  return (operand1 + operand2 + carryIn) > 0xFF;
}

/**
 * Check if addition produces auxiliary carry from bit 3
 */
export function hasAuxiliaryCarry(operand1: number, operand2: number, carryIn: number = 0): boolean {
  return ((operand1 & 0x0F) + (operand2 & 0x0F) + carryIn) > 0x0F;
}

/**
 * Check if subtraction produces borrow
 */
export function hasSubtractionBorrow(minuend: number, subtrahend: number, borrowIn: number = 0): boolean {
  return (minuend - subtrahend - borrowIn) < 0;
}

/**
 * Check if subtraction produces auxiliary borrow from bit 4
 */
export function hasAuxiliaryBorrow(minuend: number, subtrahend: number, borrowIn: number = 0): boolean {
  return ((minuend & 0x0F) - (subtrahend & 0x0F) - borrowIn) < 0;
}

/**
 * Check for signed overflow in addition
 */
export function hasSignedOverflowAdd(operand1: number, operand2: number, result: number): boolean {
  const sign1 = operand1 & 0x80;
  const sign2 = operand2 & 0x80;
  const signResult = result & 0x80;
  
  // Overflow when both operands have same sign but result has different sign
  return (sign1 === sign2) && (sign1 !== signResult);
}

/**
 * Check for signed overflow in subtraction
 */
export function hasSignedOverflowSub(minuend: number, subtrahend: number, result: number): boolean {
  const signMinuend = minuend & 0x80;
  const signSubtrahend = subtrahend & 0x80;
  const signResult = result & 0x80;
  
  // Overflow when operands have different signs and result sign differs from minuend
  return (signMinuend !== signSubtrahend) && (signMinuend !== signResult);
}

// ============================================================================
// REGISTER BANK CALCULATIONS
// ============================================================================

/**
 * Get register bank number from PSW flags
 */
export function getRegisterBank(pswValue: number): number {
  const rs1 = (pswValue & (1 << PSWBit.RS1)) !== 0;
  const rs0 = (pswValue & (1 << PSWBit.RS0)) !== 0;
  
  if (rs1 && rs0) return 3;
  if (rs1) return 2;
  if (rs0) return 1;
  return 0;
}

/**
 * Set register bank in PSW flags
 */
export function setRegisterBank(pswValue: number, bank: number): number {
  // Clear RS1 and RS0 bits
  let newPSW = pswValue & ~((1 << PSWBit.RS1) | (1 << PSWBit.RS0));
  
  // Set appropriate bits based on bank
  switch (bank & 0x03) {
    case 1:
      newPSW |= (1 << PSWBit.RS0);
      break;
    case 2:
      newPSW |= (1 << PSWBit.RS1);
      break;
    case 3:
      newPSW |= (1 << PSWBit.RS1) | (1 << PSWBit.RS0);
      break;
    // case 0: no bits set (default)
  }
  
  return newPSW;
}

// ============================================================================
// BIT ADDRESS CALCULATIONS
// ============================================================================

/**
 * Check if bit address is in bit-addressable RAM area
 */
export function isBitAddressableRAM(bitAddress: number): boolean {
  return bitAddress >= 0x00 && bitAddress <= 0x7F;
}

/**
 * Check if bit address is in bit-addressable SFR area
 */
export function isBitAddressableSFR(bitAddress: number): boolean {
  return bitAddress >= 0x80 && bitAddress <= 0xFF;
}

/**
 * Convert bit address to byte address and bit position
 */
export function bitAddressToByteAndBit(bitAddress: number): { byteAddress: number; bitPosition: number } {
  if (isBitAddressableRAM(bitAddress)) {
    // RAM area: 0x20-0x2F
    const byteOffset = Math.floor(bitAddress / 8);
    return {
      byteAddress: 0x20 + byteOffset,
      bitPosition: bitAddress % 8
    };
  } else if (isBitAddressableSFR(bitAddress)) {
    // SFR area: direct mapping
    return {
      byteAddress: bitAddress & 0xF8, // Clear lower 3 bits
      bitPosition: bitAddress & 0x07  // Lower 3 bits
    };
  } else {
    throw new Error(`Invalid bit address: 0x${bitAddress.toString(16)}`);
  }
}

/**
 * Convert byte address and bit position to bit address
 */
export function byteAndBitToBitAddress(byteAddress: number, bitPosition: number): number {
  if (bitPosition < 0 || bitPosition > 7) {
    throw new Error(`Invalid bit position: ${bitPosition}`);
  }
  
  if (byteAddress >= 0x20 && byteAddress <= 0x2F) {
    // RAM area
    return (byteAddress - 0x20) * 8 + bitPosition;
  } else if (byteAddress >= 0x80 && byteAddress <= 0xFF && (byteAddress & 0x07) === 0) {
    // SFR area (byte address must be multiple of 8)
    return byteAddress + bitPosition;
  } else {
    throw new Error(`Address 0x${byteAddress.toString(16)} is not bit-addressable`);
  }
}

// ============================================================================
// FLAG COMPARISON AND VALIDATION
// ============================================================================

/**
 * Compare two PSW flag structures
 */
export function comparePSWFlags(flags1: ProgramStatusWord, flags2: ProgramStatusWord): Array<keyof ProgramStatusWord> {
  const differences: Array<keyof ProgramStatusWord> = [];
  
  (Object.keys(flags1) as Array<keyof ProgramStatusWord>).forEach(key => {
    if (flags1[key] !== flags2[key]) {
      differences.push(key);
    }
  });
  
  return differences;
}

/**
 * Validate PSW flag structure
 */
export function validatePSWFlags(flags: ProgramStatusWord): boolean {
  const requiredKeys: Array<keyof ProgramStatusWord> = ['CY', 'AC', 'F0', 'RS1', 'RS0', 'OV', 'F1', 'P'];
  
  return requiredKeys.every(key => 
    key in flags && typeof flags[key] === 'boolean'
  );
}

/**
 * Create default PSW flags (all false)
 */
export function createDefaultPSWFlags(): ProgramStatusWord {
  return {
    CY: false,
    AC: false,
    F0: false,
    RS1: false,
    RS0: false,
    OV: false,
    F1: false,
    P: false
  };
}

/**
 * Clone PSW flags structure
 */
export function clonePSWFlags(flags: ProgramStatusWord): ProgramStatusWord {
  return {
    CY: flags.CY,
    AC: flags.AC,
    F0: flags.F0,
    RS1: flags.RS1,
    RS0: flags.RS0,
    OV: flags.OV,
    F1: flags.F1,
    P: flags.P
  };
}

// ============================================================================
// FLAG DEBUGGING AND DISPLAY
// ============================================================================

/**
 * Convert PSW flags to human-readable string
 */
export function pswFlagsToString(flags: ProgramStatusWord): string {
  const flagChars = [
    flags.CY ? 'C' : 'c',
    flags.AC ? 'A' : 'a',
    flags.F0 ? '0' : '-',
    flags.RS1 ? '1' : '-',
    flags.RS0 ? '1' : '-',
    flags.OV ? 'V' : 'v',
    flags.F1 ? '1' : '-',
    flags.P ? 'P' : 'p'
  ];
  
  return flagChars.join('');
}

/**
 * Convert PSW register value to binary string with flag labels
 */
export function pswToBinaryString(pswValue: number): string {
  const binary = (pswValue & 0xFF).toString(2).padStart(8, '0');
  const labels = ['CY', 'AC', 'F0', 'RS1', 'RS0', 'OV', 'F1', 'P'];
  
  return binary.split('').map((bit, index) => 
    `${labels[7 - index]}:${bit}`
  ).join(' ');
}

/**
 * Get flag change description for debugging
 */
export function describeFlagChanges(
  oldFlags: ProgramStatusWord, 
  newFlags: ProgramStatusWord
): string {
  const changes = comparePSWFlags(oldFlags, newFlags);
  
  if (changes.length === 0) {
    return 'No flag changes';
  }
  
  return changes.map(flag => 
    `${flag}: ${oldFlags[flag] ? '1' : '0'} → ${newFlags[flag] ? '1' : '0'}`
  ).join(', ');
}

// ============================================================================
// PERFORMANCE OPTIMIZATION HELPERS
// ============================================================================

/**
 * Batch flag operations for better performance
 */
export function batchFlagOperations(
  pswValue: number,
  operations: Array<{ flag: keyof ProgramStatusWord; value: boolean }>
): number {
  let result = pswValue;
  
  for (const op of operations) {
    result = setFlagValue(result, op.flag, op.value);
  }
  
  return result;
}

/**
 * Get multiple flag values efficiently
 */
export function getMultipleFlagValues(
  pswValue: number,
  flags: Array<keyof ProgramStatusWord>
): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  
  for (const flag of flags) {
    result[flag] = getFlagValue(pswValue, flag);
  }
  
  return result;
}