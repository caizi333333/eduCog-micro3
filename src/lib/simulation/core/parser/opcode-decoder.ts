/**
 * 8051 Opcode Decoder - High-Performance Machine Code Decoder
 * 
 * Provides O(1) lookup for converting machine code bytes to instruction definitions.
 * Built on the comprehensive foundation from Task #001 with professional-grade
 * performance and accuracy.
 * 
 * Features:
 * - O(1) opcode lookup using Map-based architecture
 * - Complete support for all 111 8051 instructions
 * - Multi-byte instruction decoding
 * - Variant resolution for complex instructions
 * - Machine code generation capabilities
 * - Comprehensive error handling
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import {
  AddressingMode,
  OperandType,
  type InstructionDefinition,
  type InstructionVariant,
  type InstructionContext,
  type ParsedOperand
} from '../../types/instruction-types';

import { COMPLETE_8051_INSTRUCTION_SET, INSTRUCTION_LOOKUP_TABLE } from '../../constants/instruction-set';
import type { IOpcodeDecoder, ParseDiagnostic } from './parser-types';

// ============================================================================
// OPCODE DECODER CORE CLASS
// ============================================================================

/**
 * High-performance 8051 opcode decoder
 * 
 * Uses the pre-built lookup table from Task #001 for O(1) instruction
 * identification and provides comprehensive decoding capabilities.
 */
export class OpcodeDecoder implements IOpcodeDecoder {
  /** Pre-built instruction lookup table for O(1) performance */
  private readonly instructionLookup = INSTRUCTION_LOOKUP_TABLE;
  
  /** Cache for decoded instructions to improve performance */
  private readonly decodeCache = new Map<string, InstructionContext>();
  
  /** Statistics for performance monitoring */
  private stats = {
    decodeCount: 0,
    cacheHits: 0,
    cacheMisses: 0,
    errors: 0
  };

  // ==========================================================================
  // PUBLIC API
  // ==========================================================================

  /**
   * Decode machine code bytes to instruction context
   * 
   * @param machineCode Array of machine code bytes
   * @returns Instruction context or null if invalid
   */
  public decode(machineCode: number[]): InstructionContext | null {
    if (!machineCode || machineCode.length === 0) {
      return null;
    }

    this.stats.decodeCount++;

    // Create cache key
    const cacheKey = machineCode.join('-');
    const cached = this.decodeCache.get(cacheKey);
    if (cached) {
      this.stats.cacheHits++;
      return cached;
    }

    this.stats.cacheMisses++;

    try {
      const instruction = this.instructionLookup.get(machineCode[0]);
      if (!instruction) {
        this.stats.errors++;
        return null;
      }

      // Find the correct variant for multi-variant instructions
      const variant = this.findMatchingVariant(instruction, machineCode);
      const operands = this.decodeOperands(instruction, variant, machineCode);

      const context: InstructionContext = {
        instruction,
        operands,
        programCounter: 0,
        cycleCount: variant?.cycles || instruction.cycles,
        sourceLine: 0,
        sourceText: this.generateAssemblyText(instruction, variant, operands)
      };

      // Cache the result
      this.decodeCache.set(cacheKey, context);
      
      return context;

    } catch (error) {
      this.stats.errors++;
      console.error('Opcode decode error:', error);
      return null;
    }
  }

  /**
   * Get instruction definition by opcode (O(1) lookup)
   * 
   * @param opcode Primary opcode byte
   * @returns Instruction definition or undefined
   */
  public getInstruction(opcode: number): InstructionDefinition | undefined {
    return this.instructionLookup.get(opcode);
  }

  /**
   * Check if opcode is valid
   * 
   * @param opcode Opcode to check
   * @returns True if valid
   */
  public isValidOpcode(opcode: number): boolean {
    return this.instructionLookup.has(opcode);
  }

  /**
   * Generate machine code for an instruction
   * 
   * @param instruction Instruction definition
   * @param operands Parsed operands
   * @param variant Specific variant (optional)
   * @returns Machine code bytes
   */
  public encode(
    instruction: InstructionDefinition,
    operands: ParsedOperand[],
    variant?: InstructionVariant
  ): number[] {
    const opcode = variant?.opcode || instruction.opcode;
    const machineCode = [opcode];

    // Add operand bytes based on instruction format
    const effectiveLength = variant?.length || instruction.length;
    
    for (let i = 1; i < effectiveLength; i++) {
      const operandValue = this.getOperandByte(operands, i - 1);
      machineCode.push(operandValue);
    }

    return machineCode;
  }

  /**
   * Get decoder statistics
   */
  public getStats() {
    const hitRate = this.stats.decodeCount > 0 
      ? (this.stats.cacheHits / this.stats.decodeCount) * 100 
      : 0;

    return {
      ...this.stats,
      hitRate: Math.round(hitRate * 100) / 100,
      cacheSize: this.decodeCache.size
    };
  }

  /**
   * Clear decoder cache
   */
  public clearCache(): void {
    this.decodeCache.clear();
    this.stats.cacheHits = 0;
    this.stats.cacheMisses = 0;
  }

  // ==========================================================================
  // PRIVATE IMPLEMENTATION
  // ==========================================================================

  /**
   * Find the correct variant for multi-variant instructions
   */
  private findMatchingVariant(
    instruction: InstructionDefinition,
    machineCode: number[]
  ): InstructionVariant | undefined {
    if (!instruction.variants || instruction.variants.length === 0) {
      return undefined;
    }

    // Find variant with matching opcode
    return instruction.variants.find(variant => variant.opcode === machineCode[0]);
  }

  /**
   * Decode operands from machine code
   */
  private decodeOperands(
    instruction: InstructionDefinition,
    variant: InstructionVariant | undefined,
    machineCode: number[]
  ): ParsedOperand[] {
    const operands: ParsedOperand[] = [];
    const operandPattern = variant?.operandPattern || instruction.operandTypes;

    // For instructions with no operands
    if (instruction.operandCount === 0 || operandPattern.length === 0) {
      return operands;
    }

    // Decode each operand based on its type and position
    for (let i = 0; i < operandPattern.length && i < instruction.operandCount; i++) {
      const operandType = operandPattern[i];
      const operand = this.decodeOperand(
        operandType,
        machineCode,
        i + 1, // Operand data starts after opcode
        variant?.addressingMode || instruction.addressingModes[0]
      );
      
      if (operand) {
        operands.push(operand);
      }
    }

    return operands;
  }

  /**
   * Decode a single operand
   */
  private decodeOperand(
    operandType: OperandType,
    machineCode: number[],
    byteIndex: number,
    addressingMode: AddressingMode
  ): ParsedOperand | null {
    // For register operands encoded in opcode
    if (addressingMode === AddressingMode.REGISTER) {
      return this.decodeRegisterOperand(operandType, machineCode[0]);
    }

    // For operands requiring additional bytes
    if (byteIndex >= machineCode.length) {
      return null;
    }

    const byteValue = machineCode[byteIndex];

    switch (operandType) {
      case OperandType.IMMEDIATE_8BIT:
        return {
          raw: `#${byteValue.toString(16).toUpperCase()}H`,
          type: operandType,
          addressingMode: AddressingMode.IMMEDIATE,
          value: byteValue
        };

      case OperandType.IMMEDIATE_16BIT:
        if (byteIndex + 1 >= machineCode.length) return null;
        const word = (machineCode[byteIndex + 1] << 8) | byteValue;
        return {
          raw: `#${word.toString(16).toUpperCase()}H`,
          type: operandType,
          addressingMode: AddressingMode.IMMEDIATE,
          value: word
        };

      case OperandType.DIRECT_8BIT:
        return {
          raw: `${byteValue.toString(16).toUpperCase()}H`,
          type: operandType,
          addressingMode: AddressingMode.DIRECT,
          address: byteValue
        };

      case OperandType.RELATIVE_8BIT:
        // Convert to signed relative offset
        const signedOffset = byteValue > 127 ? byteValue - 256 : byteValue;
        return {
          raw: signedOffset.toString(),
          type: operandType,
          addressingMode: AddressingMode.RELATIVE,
          value: signedOffset
        };

      case OperandType.ADDRESS_11BIT:
        // 11-bit address embedded in opcode and next byte
        const addr11 = ((machineCode[0] & 0xE0) << 3) | byteValue;
        return {
          raw: `${addr11.toString(16).toUpperCase()}H`,
          type: operandType,
          addressingMode: AddressingMode.ABSOLUTE,
          address: addr11
        };

      case OperandType.ADDRESS_16BIT:
        if (byteIndex + 1 >= machineCode.length) return null;
        const addr16 = (machineCode[byteIndex + 1] << 8) | byteValue;
        return {
          raw: `${addr16.toString(16).toUpperCase()}H`,
          type: operandType,
          addressingMode: AddressingMode.ABSOLUTE,
          address: addr16
        };

      case OperandType.BIT_ADDRESS:
        return {
          raw: this.formatBitAddress(byteValue),
          type: operandType,
          addressingMode: AddressingMode.BIT_ADDRESS,
          address: byteValue,
          bitPosition: byteValue & 0x07
        };

      default:
        return null;
    }
  }

  /**
   * Decode register operands encoded in the opcode itself
   */
  private decodeRegisterOperand(operandType: OperandType, opcode: number): ParsedOperand | null {
    switch (operandType) {
      case OperandType.ACCUMULATOR:
        return {
          raw: 'A',
          type: operandType,
          addressingMode: AddressingMode.REGISTER,
          register: 'A'
        };

      case OperandType.REGISTER_R0_R7:
        const regNum = opcode & 0x07;
        return {
          raw: `R${regNum}`,
          type: operandType,
          addressingMode: AddressingMode.REGISTER,
          register: `R${regNum}`
        };

      case OperandType.REGISTER_B:
        return {
          raw: 'B',
          type: operandType,
          addressingMode: AddressingMode.REGISTER,
          register: 'B'
        };

      case OperandType.DPTR:
        return {
          raw: 'DPTR',
          type: operandType,
          addressingMode: AddressingMode.REGISTER,
          register: 'DPTR'
        };

      case OperandType.INDIRECT_R0:
        return {
          raw: '@R0',
          type: operandType,
          addressingMode: AddressingMode.INDIRECT,
          register: 'R0'
        };

      case OperandType.INDIRECT_R1:
        return {
          raw: '@R1',
          type: operandType,
          addressingMode: AddressingMode.INDIRECT,
          register: 'R1'
        };

      default:
        return null;
    }
  }

  /**
   * Format bit address for display
   */
  private formatBitAddress(bitAddr: number): string {
    // Bit addresses 00H-7FH: bit-addressable RAM
    if (bitAddr < 0x80) {
      const byteAddr = (bitAddr >> 3) + 0x20;
      const bitPos = bitAddr & 0x07;
      return `${byteAddr.toString(16).toUpperCase()}H.${bitPos}`;
    }

    // Bit addresses 80H-FFH: SFR bit addresses
    const sfrAddr = bitAddr & 0xF8;
    const bitPos = bitAddr & 0x07;
    
    // Map common SFR addresses to names
    const sfrNames: Record<number, string> = {
      0x80: 'P0', 0x88: 'TCON', 0x90: 'P1', 0x98: 'SCON',
      0xA0: 'P2', 0xA8: 'IE', 0xB0: 'P3', 0xB8: 'IP',
      0xC0: 'PSW', 0xC8: 'T2CON', 0xD0: 'PCON', 0xE0: 'ACC',
      0xF0: 'B'
    };

    const sfrName = sfrNames[sfrAddr];
    return sfrName ? `${sfrName}.${bitPos}` : `${sfrAddr.toString(16).toUpperCase()}H.${bitPos}`;
  }

  /**
   * Generate assembly text from decoded instruction
   */
  private generateAssemblyText(
    instruction: InstructionDefinition,
    variant: InstructionVariant | undefined,
    operands: ParsedOperand[]
  ): string {
    let text = instruction.mnemonic;
    
    if (operands.length > 0) {
      text += ' ' + operands.map(op => op.raw).join(', ');
    }
    
    return text;
  }

  /**
   * Get operand byte value for encoding
   */
  private getOperandByte(operands: ParsedOperand[], index: number): number {
    if (index >= operands.length) {
      return 0;
    }

    const operand = operands[index];
    return operand.value || operand.address || 0;
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Create a new opcode decoder instance
 */
export function createOpcodeDecoder(): OpcodeDecoder {
  return new OpcodeDecoder();
}

/**
 * Decode a single opcode to instruction definition (convenience function)
 */
export function decodeOpcode(opcode: number): InstructionDefinition | null {
  const decoder = createOpcodeDecoder();
  return decoder.getInstruction(opcode) || null;
}

/**
 * Check if machine code represents a valid instruction sequence
 */
export function isValidMachineCode(machineCode: number[]): boolean {
  if (!machineCode || machineCode.length === 0) {
    return false;
  }

  const decoder = createOpcodeDecoder();
  return decoder.isValidOpcode(machineCode[0]);
}

/**
 * Get the length of instruction from its opcode
 */
export function getInstructionLength(opcode: number): number {
  const decoder = createOpcodeDecoder();
  const instruction = decoder.getInstruction(opcode);
  return instruction?.length || 1;
}

/**
 * Get all valid opcodes
 */
export function getAllValidOpcodes(): number[] {
  return Array.from(INSTRUCTION_LOOKUP_TABLE.keys()).sort((a, b) => a - b);
}

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validate machine code sequence
 */
export function validateMachineCode(machineCode: number[]): ParseDiagnostic[] {
  const diagnostics: ParseDiagnostic[] = [];

  if (!machineCode || machineCode.length === 0) {
    diagnostics.push({
      severity: 'error',
      code: 'EMPTY_MACHINE_CODE',
      message: 'Machine code sequence is empty',
      position: { line: 0, column: 0, offset: 0, length: 0 }
    });
    return diagnostics;
  }

  // Validate first byte (opcode)
  const decoder = createOpcodeDecoder();
  if (!decoder.isValidOpcode(machineCode[0])) {
    diagnostics.push({
      severity: 'error',
      code: 'INVALID_OPCODE',
      message: `Invalid opcode: 0x${machineCode[0].toString(16).toUpperCase()}`,
      position: { line: 0, column: 0, offset: 0, length: 1 }
    });
    return diagnostics;
  }

  // Validate instruction length
  const instruction = decoder.getInstruction(machineCode[0]);
  if (instruction && machineCode.length < instruction.length) {
    diagnostics.push({
      severity: 'error',
      code: 'INCOMPLETE_INSTRUCTION',
      message: `Instruction ${instruction.mnemonic} requires ${instruction.length} bytes, got ${machineCode.length}`,
      position: { line: 0, column: 0, offset: 0, length: machineCode.length }
    });
  }

  return diagnostics;
}

// Export the main decoder class and utilities
export default OpcodeDecoder;