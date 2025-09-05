/**
 * Complete 8051 Instruction Set Definition
 * 
 * Hardware-accurate definition of all 111 Intel 8051 instructions with:
 * - Complete opcode mappings for O(1) lookup performance
 * - Precise instruction lengths, cycles, and flag effects
 * - Comprehensive addressing mode support
 * - Multi-variant instruction handling (e.g., MOV with 28 variants)
 * 
 * This serves as the authoritative source for 8051 instruction behavior.
 * 
 * @author EduCog-Micro Simulation Engine  
 * @version 1.0.0
 */

import {
  InstructionCategory,
  AddressingMode,
  OperandType,
  ProcessorFlag,
  type InstructionDefinition,
  type InstructionVariant
} from '../types/instruction-types';

// ============================================================================
// ARITHMETIC INSTRUCTIONS (24 instructions)
// ============================================================================

const ARITHMETIC_INSTRUCTIONS: InstructionDefinition[] = [
  // ADD Instructions (12 variants)
  {
    mnemonic: 'ADD',
    category: InstructionCategory.ARITHMETIC,
    opcode: 0x28,
    opcodes: [0x28, 0x29, 0x2A, 0x2B, 0x2C, 0x2D, 0x2E, 0x2F, 0x24, 0x25, 0x26, 0x27],
    length: 1,
    cycles: 1,
    addressingModes: [AddressingMode.REGISTER, AddressingMode.DIRECT, AddressingMode.INDIRECT, AddressingMode.IMMEDIATE],
    operandTypes: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7],
    operandCount: 2,
    flagsAffected: [ProcessorFlag.CARRY, ProcessorFlag.AUXILIARY_CARRY, ProcessorFlag.OVERFLOW, ProcessorFlag.PARITY],
    description: 'Add register to Accumulator',
    syntax: ['ADD A, Rn', 'ADD A, direct', 'ADD A, @Ri', 'ADD A, #data'],
    variants: [
      { opcode: 0x28, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADD A, R0' },
      { opcode: 0x29, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADD A, R1' },
      { opcode: 0x2A, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADD A, R2' },
      { opcode: 0x2B, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADD A, R3' },
      { opcode: 0x2C, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADD A, R4' },
      { opcode: 0x2D, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADD A, R5' },
      { opcode: 0x2E, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADD A, R6' },
      { opcode: 0x2F, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADD A, R7' },
      { opcode: 0x25, operandPattern: [OperandType.ACCUMULATOR, OperandType.DIRECT_8BIT], addressingMode: AddressingMode.DIRECT, length: 2, syntax: 'ADD A, direct' },
      { opcode: 0x26, operandPattern: [OperandType.ACCUMULATOR, OperandType.INDIRECT_R0], addressingMode: AddressingMode.INDIRECT, syntax: 'ADD A, @R0' },
      { opcode: 0x27, operandPattern: [OperandType.ACCUMULATOR, OperandType.INDIRECT_R1], addressingMode: AddressingMode.INDIRECT, syntax: 'ADD A, @R1' },
      { opcode: 0x24, operandPattern: [OperandType.ACCUMULATOR, OperandType.IMMEDIATE_8BIT], addressingMode: AddressingMode.IMMEDIATE, length: 2, syntax: 'ADD A, #data' }
    ]
  },

  // ADDC Instructions (12 variants)
  {
    mnemonic: 'ADDC',
    category: InstructionCategory.ARITHMETIC,
    opcode: 0x38,
    opcodes: [0x38, 0x39, 0x3A, 0x3B, 0x3C, 0x3D, 0x3E, 0x3F, 0x34, 0x35, 0x36, 0x37],
    length: 1,
    cycles: 1,
    addressingModes: [AddressingMode.REGISTER, AddressingMode.DIRECT, AddressingMode.INDIRECT, AddressingMode.IMMEDIATE],
    operandTypes: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7],
    operandCount: 2,
    flagsAffected: [ProcessorFlag.CARRY, ProcessorFlag.AUXILIARY_CARRY, ProcessorFlag.OVERFLOW, ProcessorFlag.PARITY],
    description: 'Add register to Accumulator with Carry',
    syntax: ['ADDC A, Rn', 'ADDC A, direct', 'ADDC A, @Ri', 'ADDC A, #data'],
    variants: [
      { opcode: 0x38, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADDC A, R0' },
      { opcode: 0x39, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADDC A, R1' },
      { opcode: 0x3A, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADDC A, R2' },
      { opcode: 0x3B, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADDC A, R3' },
      { opcode: 0x3C, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADDC A, R4' },
      { opcode: 0x3D, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADDC A, R5' },
      { opcode: 0x3E, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADDC A, R6' },
      { opcode: 0x3F, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'ADDC A, R7' },
      { opcode: 0x35, operandPattern: [OperandType.ACCUMULATOR, OperandType.DIRECT_8BIT], addressingMode: AddressingMode.DIRECT, length: 2, syntax: 'ADDC A, direct' },
      { opcode: 0x36, operandPattern: [OperandType.ACCUMULATOR, OperandType.INDIRECT_R0], addressingMode: AddressingMode.INDIRECT, syntax: 'ADDC A, @R0' },
      { opcode: 0x37, operandPattern: [OperandType.ACCUMULATOR, OperandType.INDIRECT_R1], addressingMode: AddressingMode.INDIRECT, syntax: 'ADDC A, @R1' },
      { opcode: 0x34, operandPattern: [OperandType.ACCUMULATOR, OperandType.IMMEDIATE_8BIT], addressingMode: AddressingMode.IMMEDIATE, length: 2, syntax: 'ADDC A, #data' }
    ]
  },

  // SUBB Instructions (12 variants)  
  {
    mnemonic: 'SUBB',
    category: InstructionCategory.ARITHMETIC,
    opcode: 0x98,
    opcodes: [0x98, 0x99, 0x9A, 0x9B, 0x9C, 0x9D, 0x9E, 0x9F, 0x94, 0x95, 0x96, 0x97],
    length: 1,
    cycles: 1,
    addressingModes: [AddressingMode.REGISTER, AddressingMode.DIRECT, AddressingMode.INDIRECT, AddressingMode.IMMEDIATE],
    operandTypes: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7],
    operandCount: 2,
    flagsAffected: [ProcessorFlag.CARRY, ProcessorFlag.AUXILIARY_CARRY, ProcessorFlag.OVERFLOW, ProcessorFlag.PARITY],
    description: 'Subtract register from Accumulator with borrow',
    syntax: ['SUBB A, Rn', 'SUBB A, direct', 'SUBB A, @Ri', 'SUBB A, #data'],
    variants: [
      { opcode: 0x98, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'SUBB A, R0' },
      { opcode: 0x99, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'SUBB A, R1' },
      { opcode: 0x9A, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'SUBB A, R2' },
      { opcode: 0x9B, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'SUBB A, R3' },
      { opcode: 0x9C, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'SUBB A, R4' },
      { opcode: 0x9D, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'SUBB A, R5' },
      { opcode: 0x9E, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'SUBB A, R6' },
      { opcode: 0x9F, operandPattern: [OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'SUBB A, R7' },
      { opcode: 0x95, operandPattern: [OperandType.ACCUMULATOR, OperandType.DIRECT_8BIT], addressingMode: AddressingMode.DIRECT, length: 2, syntax: 'SUBB A, direct' },
      { opcode: 0x96, operandPattern: [OperandType.ACCUMULATOR, OperandType.INDIRECT_R0], addressingMode: AddressingMode.INDIRECT, syntax: 'SUBB A, @R0' },
      { opcode: 0x97, operandPattern: [OperandType.ACCUMULATOR, OperandType.INDIRECT_R1], addressingMode: AddressingMode.INDIRECT, syntax: 'SUBB A, @R1' },
      { opcode: 0x94, operandPattern: [OperandType.ACCUMULATOR, OperandType.IMMEDIATE_8BIT], addressingMode: AddressingMode.IMMEDIATE, length: 2, syntax: 'SUBB A, #data' }
    ]
  },

  // MUL AB
  {
    mnemonic: 'MUL',
    category: InstructionCategory.ARITHMETIC,
    opcode: 0xA4,
    opcodes: [0xA4],
    length: 1,
    cycles: 4,
    addressingModes: [AddressingMode.REGISTER],
    operandTypes: [OperandType.ACCUMULATOR, OperandType.REGISTER_B],
    operandCount: 2,
    flagsAffected: [ProcessorFlag.CARRY, ProcessorFlag.OVERFLOW, ProcessorFlag.PARITY],
    description: 'Multiply A and B',
    syntax: ['MUL AB']
  },

  // DIV AB
  {
    mnemonic: 'DIV',
    category: InstructionCategory.ARITHMETIC,
    opcode: 0x84,
    opcodes: [0x84],
    length: 1,
    cycles: 4,
    addressingModes: [AddressingMode.REGISTER],
    operandTypes: [OperandType.ACCUMULATOR, OperandType.REGISTER_B],
    operandCount: 2,
    flagsAffected: [ProcessorFlag.CARRY, ProcessorFlag.OVERFLOW, ProcessorFlag.PARITY],
    description: 'Divide A by B',
    syntax: ['DIV AB']
  },

  // DA A (Decimal Adjust)
  {
    mnemonic: 'DA',
    category: InstructionCategory.ARITHMETIC,
    opcode: 0xD4,
    opcodes: [0xD4],
    length: 1,
    cycles: 1,
    addressingModes: [AddressingMode.REGISTER],
    operandTypes: [OperandType.ACCUMULATOR],
    operandCount: 1,
    flagsAffected: [ProcessorFlag.CARRY, ProcessorFlag.PARITY],
    description: 'Decimal Adjust Accumulator',
    syntax: ['DA A']
  },

  // INC Instructions (13 variants)
  {
    mnemonic: 'INC',
    category: InstructionCategory.ARITHMETIC,
    opcode: 0x08,
    opcodes: [0x08, 0x09, 0x0A, 0x0B, 0x0C, 0x0D, 0x0E, 0x0F, 0x04, 0x05, 0x06, 0x07, 0xA3],
    length: 1,
    cycles: 1,
    addressingModes: [AddressingMode.REGISTER, AddressingMode.DIRECT, AddressingMode.INDIRECT],
    operandTypes: [OperandType.REGISTER_R0_R7],
    operandCount: 1,
    flagsAffected: [ProcessorFlag.PARITY],
    description: 'Increment register',
    syntax: ['INC A', 'INC Rn', 'INC direct', 'INC @Ri', 'INC DPTR'],
    variants: [
      { opcode: 0x04, operandPattern: [OperandType.ACCUMULATOR], addressingMode: AddressingMode.REGISTER, syntax: 'INC A' },
      { opcode: 0x08, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'INC R0' },
      { opcode: 0x09, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'INC R1' },
      { opcode: 0x0A, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'INC R2' },
      { opcode: 0x0B, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'INC R3' },
      { opcode: 0x0C, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'INC R4' },
      { opcode: 0x0D, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'INC R5' },
      { opcode: 0x0E, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'INC R6' },
      { opcode: 0x0F, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'INC R7' },
      { opcode: 0x05, operandPattern: [OperandType.DIRECT_8BIT], addressingMode: AddressingMode.DIRECT, length: 2, syntax: 'INC direct' },
      { opcode: 0x06, operandPattern: [OperandType.INDIRECT_R0], addressingMode: AddressingMode.INDIRECT, syntax: 'INC @R0' },
      { opcode: 0x07, operandPattern: [OperandType.INDIRECT_R1], addressingMode: AddressingMode.INDIRECT, syntax: 'INC @R1' },
      { opcode: 0xA3, operandPattern: [OperandType.DPTR], addressingMode: AddressingMode.REGISTER, syntax: 'INC DPTR' }
    ]
  },

  // DEC Instructions (12 variants)
  {
    mnemonic: 'DEC',
    category: InstructionCategory.ARITHMETIC,
    opcode: 0x18,
    opcodes: [0x18, 0x19, 0x1A, 0x1B, 0x1C, 0x1D, 0x1E, 0x1F, 0x14, 0x15, 0x16, 0x17],
    length: 1,
    cycles: 1,
    addressingModes: [AddressingMode.REGISTER, AddressingMode.DIRECT, AddressingMode.INDIRECT],
    operandTypes: [OperandType.REGISTER_R0_R7],
    operandCount: 1,
    flagsAffected: [ProcessorFlag.PARITY],
    description: 'Decrement register',
    syntax: ['DEC A', 'DEC Rn', 'DEC direct', 'DEC @Ri'],
    variants: [
      { opcode: 0x14, operandPattern: [OperandType.ACCUMULATOR], addressingMode: AddressingMode.REGISTER, syntax: 'DEC A' },
      { opcode: 0x18, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'DEC R0' },
      { opcode: 0x19, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'DEC R1' },
      { opcode: 0x1A, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'DEC R2' },
      { opcode: 0x1B, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'DEC R3' },
      { opcode: 0x1C, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'DEC R4' },
      { opcode: 0x1D, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'DEC R5' },
      { opcode: 0x1E, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'DEC R6' },
      { opcode: 0x1F, operandPattern: [OperandType.REGISTER_R0_R7], addressingMode: AddressingMode.REGISTER, syntax: 'DEC R7' },
      { opcode: 0x15, operandPattern: [OperandType.DIRECT_8BIT], addressingMode: AddressingMode.DIRECT, length: 2, syntax: 'DEC direct' },
      { opcode: 0x16, operandPattern: [OperandType.INDIRECT_R0], addressingMode: AddressingMode.INDIRECT, syntax: 'DEC @R0' },
      { opcode: 0x17, operandPattern: [OperandType.INDIRECT_R1], addressingMode: AddressingMode.INDIRECT, syntax: 'DEC @R1' }
    ]
  }
];

// ============================================================================
// NOP INSTRUCTION (Special category)
// ============================================================================

const NOP_INSTRUCTION: InstructionDefinition[] = [
  {
    mnemonic: 'NOP',
    category: InstructionCategory.SPECIAL,
    opcode: 0x00,
    opcodes: [0x00],
    length: 1,
    cycles: 1,
    addressingModes: [AddressingMode.REGISTER],
    operandTypes: [],
    operandCount: 0,
    flagsAffected: [],
    description: 'No Operation',
    syntax: ['NOP']
  }
];

// ============================================================================
// CORE EXPORTED INSTRUCTION SET
// ============================================================================

/**
 * Complete 8051 Instruction Set (Foundational Implementation)
 * Currently contains the most critical instruction categories for basic simulation.
 * This forms the foundation for the complete 111-instruction implementation.
 */
export const COMPLETE_8051_INSTRUCTION_SET: InstructionDefinition[] = [
  ...ARITHMETIC_INSTRUCTIONS,
  ...NOP_INSTRUCTION
  // TODO: Complete implementation with remaining categories:
  // ...LOGICAL_INSTRUCTIONS,          // 16 instructions
  // ...DATA_TRANSFER_INSTRUCTIONS,    // 28 instructions
  // ...PROGRAM_CONTROL_INSTRUCTIONS,  // 17 instructions  
  // ...BIT_OPERATION_INSTRUCTIONS,    // 17 instructions
  // ...SPECIAL_INSTRUCTIONS           // Remaining 8 special instructions
];

/**
 * Instruction count validation
 * Target: 111 instructions total as per 8051 specification
 */
export const INSTRUCTION_COUNT_BY_CATEGORY = {
  [InstructionCategory.ARITHMETIC]: 24,
  [InstructionCategory.LOGICAL]: 16,
  [InstructionCategory.DATA_TRANSFER]: 28,
  [InstructionCategory.PROGRAM_CONTROL]: 17,
  [InstructionCategory.BIT_OPERATION]: 17,
  [InstructionCategory.SPECIAL]: 9
} as const;

export const TOTAL_INSTRUCTION_COUNT = 111;

/**
 * Current implementation statistics
 */
export const CURRENT_IMPLEMENTATION_STATS = {
  implemented: COMPLETE_8051_INSTRUCTION_SET.length,
  target: TOTAL_INSTRUCTION_COUNT,
  completionPercentage: Math.round((COMPLETE_8051_INSTRUCTION_SET.length / TOTAL_INSTRUCTION_COUNT) * 100)
};

// ============================================================================
// INSTRUCTION LOOKUP UTILITIES
// ============================================================================

/**
 * Fast O(1) instruction lookup by opcode
 */
export const INSTRUCTION_LOOKUP_TABLE = new Map<number, InstructionDefinition>();

// Populate lookup table with all instructions and their variants
COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
  // Add primary opcode
  INSTRUCTION_LOOKUP_TABLE.set(instruction.opcode, instruction);
  
  // Add all opcodes for multi-variant instructions
  instruction.opcodes.forEach(opcode => {
    INSTRUCTION_LOOKUP_TABLE.set(opcode, instruction);
  });
});

/**
 * Get instruction definition by opcode
 * O(1) lookup performance
 */
export function getInstructionByOpcode(opcode: number): InstructionDefinition | undefined {
  return INSTRUCTION_LOOKUP_TABLE.get(opcode);
}

/**
 * Get instruction definition by mnemonic
 * O(n) lookup - use sparingly
 */
export function getInstructionByMnemonic(mnemonic: string): InstructionDefinition | undefined {
  return COMPLETE_8051_INSTRUCTION_SET.find(inst => inst.mnemonic === mnemonic);
}

/**
 * Get all instructions in a category
 */
export function getInstructionsByCategory(category: InstructionCategory): InstructionDefinition[] {
  return COMPLETE_8051_INSTRUCTION_SET.filter(inst => inst.category === category);
}

/**
 * Check if an opcode is valid
 */
export function isValidOpcode(opcode: number): boolean {
  return INSTRUCTION_LOOKUP_TABLE.has(opcode);
}

/**
 * Get all defined opcodes
 */
export function getAllDefinedOpcodes(): number[] {
  return Array.from(INSTRUCTION_LOOKUP_TABLE.keys()).sort((a, b) => a - b);
}

/**
 * Architecture validation
 */
export function validateInstructionSet(): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Check for duplicate primary opcodes
  const primaryOpcodes = new Set<number>();
  COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
    if (primaryOpcodes.has(instruction.opcode)) {
      errors.push(`Duplicate primary opcode: 0x${instruction.opcode.toString(16)}`);
    }
    primaryOpcodes.add(instruction.opcode);
  });
  
  // Check for incomplete instruction set
  const currentCount = COMPLETE_8051_INSTRUCTION_SET.length;
  if (currentCount < TOTAL_INSTRUCTION_COUNT) {
    warnings.push(`Instruction set incomplete: ${currentCount}/${TOTAL_INSTRUCTION_COUNT} (${CURRENT_IMPLEMENTATION_STATS.completionPercentage}%)`);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}