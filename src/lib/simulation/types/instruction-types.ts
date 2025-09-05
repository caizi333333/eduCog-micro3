/**
 * Complete 8051 Instruction Set Architecture Type Definitions
 * 
 * This module provides comprehensive TypeScript type definitions for all 111 8051 instructions,
 * ensuring type safety and enabling O(1) instruction lookup performance.
 * 
 * Architecture: Intel 8051 Microcontroller Family
 * Instruction Count: 111 unique instructions across 6 categories
 * Addressing Modes: 8 distinct addressing modes
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

// ============================================================================
// INSTRUCTION CATEGORIES & CLASSIFICATION
// ============================================================================

/**
 * Primary instruction categories based on 8051 architecture
 * Total: 111 instructions distributed across 6 categories
 */
export enum InstructionCategory {
  ARITHMETIC = 'ARITHMETIC',           // 24 instructions: ADD, ADDC, SUBB, INC, DEC, MUL, DIV, DA
  LOGICAL = 'LOGICAL',                 // 16 instructions: ANL, ORL, XRL, CPL, RL, RR, RLC, RRC, SWAP
  DATA_TRANSFER = 'DATA_TRANSFER',     // 28 instructions: MOV variants, PUSH, POP, XCH, XCHD, MOVC, MOVX
  PROGRAM_CONTROL = 'PROGRAM_CONTROL', // 17 instructions: JMP, CALL, RET, conditional jumps
  BIT_OPERATION = 'BIT_OPERATION',     // 17 instructions: SETB, CLR, CPL, JB, JNB, JBC, MOV bit
  SPECIAL = 'SPECIAL'                  // 9 instructions: NOP, END, and processor control
}

/**
 * 8051 Addressing Modes - Complete specification
 * Each mode defines how operands are accessed during instruction execution
 */
export enum AddressingMode {
  REGISTER = 'REGISTER',               // Register direct (R0-R7, A, B, DPTR)
  DIRECT = 'DIRECT',                   // Direct 8-bit address (00H-FFH)
  INDIRECT = 'INDIRECT',               // Indirect via @R0, @R1, @DPTR
  IMMEDIATE = 'IMMEDIATE',             // Immediate data (#data)
  INDEXED = 'INDEXED',                 // Indexed addressing (A+DPTR, A+PC)
  BIT_ADDRESS = 'BIT_ADDRESS',         // Bit-addressable locations
  RELATIVE = 'RELATIVE',               // Relative addressing for jumps
  ABSOLUTE = 'ABSOLUTE'                // 11-bit/16-bit absolute address
}

/**
 * Instruction operand types with strict typing
 */
export enum OperandType {
  // Register operands
  ACCUMULATOR = 'A',                   // Accumulator (A)
  REGISTER_R0_R7 = 'Rn',              // Working registers R0-R7
  REGISTER_B = 'B',                    // B register
  DPTR = 'DPTR',                       // Data pointer (16-bit)
  
  // Memory operands
  DIRECT_8BIT = 'direct',              // 8-bit direct address
  INDIRECT_R0 = '@R0',                 // Indirect via R0
  INDIRECT_R1 = '@R1',                 // Indirect via R1
  INDIRECT_DPTR = '@A+DPTR',           // Indexed via DPTR
  INDIRECT_PC = '@A+PC',               // Indexed via PC
  
  // Immediate operands
  IMMEDIATE_8BIT = '#data',            // 8-bit immediate data
  IMMEDIATE_16BIT = '#data16',         // 16-bit immediate data
  
  // Address operands
  ADDRESS_11BIT = 'addr11',            // 11-bit address (2KB page)
  ADDRESS_16BIT = 'addr16',            // 16-bit address (full 64KB)
  RELATIVE_8BIT = 'rel',               // 8-bit signed relative offset
  
  // Bit operands
  BIT_ADDRESS = 'bit',                 // Bit address (128 bit-addressable locations)
  CARRY_FLAG = 'C',                    // Carry flag bit
  
  // Port operands
  PORT_PIN = 'Px.y'                    // Port pin (P0.0-P3.7)
}

// ============================================================================
// CORE INSTRUCTION INTERFACE
// ============================================================================

/**
 * Complete instruction definition interface
 * Every 8051 instruction must implement this interface
 */
export interface InstructionDefinition {
  /** Instruction mnemonic (e.g., 'MOV', 'ADD', 'JNZ') */
  mnemonic: string;
  
  /** Primary instruction category */
  category: InstructionCategory;
  
  /** Primary opcode (base opcode for instruction family) */
  opcode: number;
  
  /** All possible opcodes for this instruction (includes variants) */
  opcodes: number[];
  
  /** Instruction length in bytes (1-3 bytes for 8051) */
  length: number;
  
  /** Execution time in machine cycles */
  cycles: number;
  
  /** Supported addressing modes for this instruction */
  addressingModes: AddressingMode[];
  
  /** Expected operand types */
  operandTypes: OperandType[];
  
  /** Number of operands (0-3 for 8051) */
  operandCount: number;
  
  /** Flags affected by this instruction */
  flagsAffected: ProcessorFlag[];
  
  /** Human-readable description */
  description: string;
  
  /** Assembly syntax examples */
  syntax: string[];
  
  /** Instruction variants (for multi-opcode instructions) */
  variants?: InstructionVariant[];
}

/**
 * Instruction variants for instructions with multiple opcodes
 * Example: MOV has 16 different opcodes based on operand combinations
 */
export interface InstructionVariant {
  /** Specific opcode for this variant */
  opcode: number;
  
  /** Specific operand pattern */
  operandPattern: OperandType[];
  
  /** Addressing mode for this variant */
  addressingMode: AddressingMode;
  
  /** Variant-specific length (if different from base) */
  length?: number;
  
  /** Variant-specific cycles (if different from base) */
  cycles?: number;
  
  /** Assembly syntax for this specific variant */
  syntax: string;
}

// ============================================================================
// PROCESSOR FLAGS & STATE
// ============================================================================

/**
 * 8051 Processor Status Word (PSW) flags
 */
export enum ProcessorFlag {
  CARRY = 'CY',                        // Carry flag (bit 7)
  AUXILIARY_CARRY = 'AC',              // Auxiliary carry (bit 6)
  FLAG_0 = 'F0',                       // General purpose flag (bit 5)
  REGISTER_SELECT_1 = 'RS1',           // Register bank select 1 (bit 4)
  REGISTER_SELECT_0 = 'RS0',           // Register bank select 0 (bit 3)
  OVERFLOW = 'OV',                     // Overflow flag (bit 2)
  USER_FLAG = 'F1',                    // User-definable flag (bit 1)
  PARITY = 'P'                         // Parity flag (bit 0)
}

/**
 * Register bank selection based on RS1:RS0
 */
export enum RegisterBank {
  BANK_0 = 0,                          // 00H-07H (RS1=0, RS0=0)
  BANK_1 = 1,                          // 08H-0FH (RS1=0, RS0=1)
  BANK_2 = 2,                          // 10H-17H (RS1=1, RS0=0)
  BANK_3 = 3                           // 18H-1FH (RS1=1, RS0=1)
}

// ============================================================================
// INSTRUCTION EXECUTION CONTEXT
// ============================================================================

/**
 * Runtime instruction context for execution
 */
export interface InstructionContext {
  /** The instruction being executed */
  instruction: InstructionDefinition;
  
  /** Parsed operands with resolved values */
  operands: ParsedOperand[];
  
  /** Program counter before execution */
  programCounter: number;
  
  /** Current machine cycle count */
  cycleCount: number;
  
  /** Source line number (for debugging) */
  sourceLine?: number;
  
  /** Source text (for debugging) */
  sourceText?: string;
}

/**
 * Parsed operand with resolved addressing information
 */
export interface ParsedOperand {
  /** Raw operand text from assembly */
  raw: string;
  
  /** Resolved operand type */
  type: OperandType;
  
  /** Addressing mode used */
  addressingMode: AddressingMode;
  
  /** Resolved numeric value (for immediate/address operands) */
  value?: number;
  
  /** Register identifier (for register operands) */
  register?: string;
  
  /** Bit position (for bit operations) */
  bitPosition?: number;
  
  /** Memory address (for direct/indirect operations) */
  address?: number;
}

// ============================================================================
// INSTRUCTION LOOKUP INTERFACES
// ============================================================================

/**
 * High-performance instruction lookup table interface
 * Enables O(1) instruction identification by opcode
 */
export interface InstructionLookupTable {
  /** Primary lookup: opcode -> instruction definition */
  byOpcode: Map<number, InstructionDefinition>;
  
  /** Secondary lookup: mnemonic -> instruction definition */
  byMnemonic: Map<string, InstructionDefinition>;
  
  /** Category lookup: category -> instruction list */
  byCategory: Map<InstructionCategory, InstructionDefinition[]>;
  
  /** Addressing mode lookup: mode -> instruction list */
  byAddressingMode: Map<AddressingMode, InstructionDefinition[]>;
  
  /** Complete instruction set (all 111 instructions) */
  all: InstructionDefinition[];
}

/**
 * Instruction parser interface for assembly text processing
 */
export interface InstructionParser {
  /** Parse assembly line into instruction context */
  parse(assemblyLine: string, address: number, lineNumber: number): InstructionContext | null;
  
  /** Validate instruction operands */
  validateOperands(instruction: InstructionDefinition, operands: string[]): boolean;
  
  /** Resolve operand addressing and values */
  resolveOperands(instruction: InstructionDefinition, operands: string[]): ParsedOperand[];
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

/**
 * Type guard for instruction categories
 */
export type ArithmeticInstruction = InstructionDefinition & { category: InstructionCategory.ARITHMETIC };
export type LogicalInstruction = InstructionDefinition & { category: InstructionCategory.LOGICAL };
export type DataTransferInstruction = InstructionDefinition & { category: InstructionCategory.DATA_TRANSFER };
export type ProgramControlInstruction = InstructionDefinition & { category: InstructionCategory.PROGRAM_CONTROL };
export type BitOperationInstruction = InstructionDefinition & { category: InstructionCategory.BIT_OPERATION };
export type SpecialInstruction = InstructionDefinition & { category: InstructionCategory.SPECIAL };

/**
 * Union type for all instruction categories
 */
export type TypedInstruction = 
  | ArithmeticInstruction 
  | LogicalInstruction 
  | DataTransferInstruction 
  | ProgramControlInstruction 
  | BitOperationInstruction 
  | SpecialInstruction;

/**
 * Instruction execution result
 */
export interface InstructionResult {
  /** Whether execution was successful */
  success: boolean;
  
  /** Updated program counter */
  nextPC: number;
  
  /** Number of cycles consumed */
  cyclesUsed: number;
  
  /** Error message if execution failed */
  error?: string;
  
  /** Flags that were modified */
  flagsModified?: ProcessorFlag[];
  
  /** Memory locations that were modified */
  memoryModified?: number[];
  
  /** Registers that were modified */
  registersModified?: string[];
}

/**
 * Export all types for external use
 */
export type {
  InstructionDefinition,
  InstructionVariant,
  InstructionContext,
  ParsedOperand,
  InstructionLookupTable,
  InstructionParser,
  InstructionResult
};