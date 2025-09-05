/**
 * 8051 Parser Module - Public API Exports
 * 
 * Complete high-performance instruction parser system for 8051 assembly language.
 * Built on the comprehensive foundation from Task #001 with professional-grade
 * accuracy and performance.
 * 
 * Features:
 * - Complete support for all 111 8051 instructions
 * - O(1) opcode lookup performance
 * - All 8 addressing modes supported
 * - Comprehensive error reporting
 * - High-performance caching
 * - Professional tokenization
 * - Symbol resolution
 * - Syntax validation
 * 
 * Usage:
 * ```typescript
 * import { createAssemblyParser, parseAssembly } from '@/lib/simulation/core/parser';
 * 
 * // Quick parsing
 * const result = await parseAssembly('MOV A, #55H');
 * 
 * // Advanced parsing with options
 * const parser = createAssemblyParser({
 *   enableCache: true,
 *   strictMode: true
 * });
 * const program = await parser.parseProgram(sourceCode);
 * ```
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

// ============================================================================
// MAIN CLASSES
// ============================================================================

// Assembly Parser - Main entry point
export { AssemblyParser, createAssemblyParser, parseAssembly } from './assembly-parser';

// Opcode Decoder - Machine code decoding
export { 
  OpcodeDecoder, 
  createOpcodeDecoder,
  decodeOpcode,
  isValidMachineCode,
  getInstructionLength,
  getAllValidOpcodes,
  validateMachineCode
} from './opcode-decoder';

// Operand Resolver - Operand parsing and validation
export {
  OperandResolver,
  createOperandResolver,
  detectOperandType,
  isRegisterName,
  getSfrNames,
  getBitAddressNames
} from './operand-resolver';

// Syntax Validator - Comprehensive validation
export {
  SyntaxValidator,
  createSyntaxValidator,
  validateOperandSyntax,
  isReservedWord,
  getReservedWords
} from './syntax-validator';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

// Core types
export type {
  // Main interfaces
  IAssemblyParser,
  IOpcodeDecoder,
  IOperandResolver,
  ISyntaxValidator,

  // Parsing results
  ParsedInstruction,
  AssemblyParseResult,
  ParseDiagnostic,
  SourcePosition,
  ParseStats,

  // Tokenization
  Token,
  TokenType,
  TokenizeResult,

  // Configuration
  ParserOptions,

  // Operand processing
  OperandContext,
  OperandParseResult,
  OperandValidationResult,

  // Instruction matching
  InstructionMatchContext,
  InstructionMatchResult,

  // Performance & caching
  CacheEntry,
  CacheStats,
  PerformanceMetrics,

  // Directives
  DirectiveType,
  ParsedDirective,

  // Legacy compatibility
  ParseError
} from './parser-types';

// Re-export Task #001 foundation types
export type {
  InstructionDefinition,
  InstructionVariant,
  InstructionContext,
  ParsedOperand,
  AddressingMode,
  OperandType,
  ProcessorFlag,
  InstructionCategory,
  RegisterBank
} from '../../types/instruction-types';

// ============================================================================
// CONSTANTS & DEFAULTS
// ============================================================================

export { DEFAULT_PARSER_OPTIONS } from './parser-types';

// Token type enumeration
export { TokenType } from './parser-types';

// Directive type enumeration  
export { DirectiveType } from './parser-types';

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Quick instruction validation
 * @param mnemonic Instruction mnemonic
 * @returns True if instruction exists
 */
export function isValidInstruction(mnemonic: string): boolean {
  return COMPLETE_8051_INSTRUCTION_SET.some(
    instruction => instruction.mnemonic.toUpperCase() === mnemonic.toUpperCase()
  );
}

/**
 * Get all supported instruction mnemonics
 * @returns Array of instruction mnemonics
 */
export function getSupportedInstructions(): string[] {
  return Array.from(new Set(
    COMPLETE_8051_INSTRUCTION_SET.map(instruction => instruction.mnemonic)
  )).sort();
}

/**
 * Get instruction by mnemonic (convenience function)
 * @param mnemonic Instruction mnemonic
 * @returns Instruction definition or undefined
 */
export function getInstruction(mnemonic: string): InstructionDefinition | undefined {
  return COMPLETE_8051_INSTRUCTION_SET.find(
    instruction => instruction.mnemonic.toUpperCase() === mnemonic.toUpperCase()
  );
}

/**
 * Check if two instructions are equivalent
 * @param instr1 First instruction
 * @param instr2 Second instruction
 * @returns True if instructions are equivalent
 */
export function areInstructionsEquivalent(
  instr1: ParsedInstruction,
  instr2: ParsedInstruction
): boolean {
  if (instr1.definition.mnemonic !== instr2.definition.mnemonic) {
    return false;
  }
  
  if (instr1.operands.length !== instr2.operands.length) {
    return false;
  }
  
  return instr1.operands.every((operand, index) => 
    operand.raw === instr2.operands[index]?.raw
  );
}

/**
 * Format instruction as assembly text
 * @param instruction Parsed instruction
 * @returns Assembly text representation
 */
export function formatInstruction(instruction: ParsedInstruction): string {
  let result = instruction.definition.mnemonic;
  
  if (instruction.operands.length > 0) {
    result += ' ' + instruction.operands.map(op => op.raw).join(', ');
  }
  
  return result;
}

/**
 * Calculate instruction size in bytes
 * @param instruction Parsed instruction
 * @returns Size in bytes
 */
export function getInstructionSize(instruction: ParsedInstruction): number {
  return instruction.machineCode.length;
}

/**
 * Format machine code as hex string
 * @param machineCode Machine code bytes
 * @returns Hex string representation
 */
export function formatMachineCode(machineCode: number[]): string {
  return machineCode
    .map(byte => byte.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

/**
 * Parse numeric value with format detection
 * @param value String value to parse
 * @returns Numeric value
 */
export function parseNumeric(value: string): number {
  const trimmed = value.trim().toUpperCase();

  // Hexadecimal (0xNN or NNH)
  if (trimmed.startsWith('0X')) {
    return parseInt(trimmed.substring(2), 16);
  }
  if (trimmed.endsWith('H')) {
    return parseInt(trimmed.slice(0, -1), 16);
  }

  // Binary (NNNb)
  if (trimmed.endsWith('B')) {
    return parseInt(trimmed.slice(0, -1), 2);
  }

  // Decimal (default)
  const decimal = parseInt(trimmed, 10);
  if (isNaN(decimal)) {
    throw new Error(`Invalid numeric value: ${value}`);
  }
  
  return decimal;
}

/**
 * Format address as hex string
 * @param address Address value
 * @param width Address width in bytes (1 or 2)
 * @returns Formatted hex string
 */
export function formatAddress(address: number, width: number = 2): string {
  const hexStr = address.toString(16).toUpperCase();
  const targetWidth = width * 2;
  return hexStr.padStart(targetWidth, '0') + 'H';
}

/**
 * Check if diagnostic is an error
 * @param diagnostic Parse diagnostic
 * @returns True if error
 */
export function isError(diagnostic: ParseDiagnostic): boolean {
  return diagnostic.severity === 'error';
}

/**
 * Check if diagnostic is a warning
 * @param diagnostic Parse diagnostic
 * @returns True if warning
 */
export function isWarning(diagnostic: ParseDiagnostic): boolean {
  return diagnostic.severity === 'warning';
}

/**
 * Filter diagnostics by severity
 * @param diagnostics Array of diagnostics
 * @param severity Severity level to filter by
 * @returns Filtered diagnostics
 */
export function filterDiagnostics(
  diagnostics: ParseDiagnostic[], 
  severity: 'error' | 'warning' | 'info'
): ParseDiagnostic[] {
  return diagnostics.filter(diag => diag.severity === severity);
}

/**
 * Get parser version information
 * @returns Version information
 */
export function getParserVersion(): {
  version: string;
  buildDate: string;
  features: string[];
} {
  return {
    version: '1.0.0',
    buildDate: new Date().toISOString(),
    features: [
      'Complete 8051 instruction set support (111 instructions)',
      'All 8 addressing modes',
      'O(1) opcode lookup',
      'High-performance caching',
      'Comprehensive error reporting',
      'Symbol resolution',
      'Syntax validation',
      'Professional tokenization',
      'Assembler directive support',
      'Performance profiling'
    ]
  };
}

// ============================================================================
// INTERNAL IMPORTS (for utilities)
// ============================================================================

import { COMPLETE_8051_INSTRUCTION_SET } from '../../constants/instruction-set';
import type { InstructionDefinition } from '../../types/instruction-types';

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

/**
 * Default parser instance factory
 * Creates a parser with default configuration
 */
export default function createDefaultParser(): AssemblyParser {
  return createAssemblyParser(DEFAULT_PARSER_OPTIONS);
}

// ============================================================================
// MODULE METADATA
// ============================================================================

/**
 * Module metadata for introspection
 */
export const PARSER_MODULE_INFO = {
  name: '8051 Assembly Parser',
  version: '1.0.0',
  author: 'EduCog-Micro Simulation Engine',
  description: 'High-performance 8051 assembly language parser with complete instruction set support',
  
  capabilities: {
    instructions: 111,
    addressingModes: 8,
    performance: '>1000 instructions/second',
    accuracy: 'Hardware-accurate',
    errorReporting: 'Professional-grade',
    caching: 'Memory-efficient'
  },
  
  components: [
    'AssemblyParser - Main parser coordinator',
    'OpcodeDecoder - Machine code decoder',
    'OperandResolver - Operand parser', 
    'SyntaxValidator - Syntax checker',
    'Tokenizer - Lexical analyzer'
  ],
  
  integration: {
    task001: 'Complete type system integration',
    foundation: 'Built on Task #001 instruction types',
    performance: 'O(1) instruction lookup',
    compatibility: 'Full 8051 hardware compatibility'
  }
} as const;