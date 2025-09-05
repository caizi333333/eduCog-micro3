/**
 * 8051 Instruction Parser Type Definitions
 * 
 * Complete type system for parsing 8051 assembly code into structured instructions.
 * Built on the foundation from Task #001 instruction types with enhanced parsing capabilities.
 * 
 * Features:
 * - Complete integration with Task #001 type system
 * - High-performance parsing interfaces
 * - Comprehensive error reporting
 * - Advanced tokenization support
 * - Memory-efficient caching
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import type {
  InstructionDefinition,
  InstructionVariant,
  InstructionContext,
  ParsedOperand,
  AddressingMode,
  OperandType,
  ProcessorFlag
} from '../../types/instruction-types';

// ============================================================================
// TOKENIZATION & LEXICAL ANALYSIS
// ============================================================================

/**
 * Token types for assembly language lexical analysis
 */
export enum TokenType {
  // Identifiers and literals
  IDENTIFIER = 'IDENTIFIER',           // Labels, symbols, mnemonics
  IMMEDIATE_VALUE = 'IMMEDIATE_VALUE', // #data, #data16
  NUMERIC_LITERAL = 'NUMERIC_LITERAL', // 123, 0xAB, 100H, 1010B
  STRING_LITERAL = 'STRING_LITERAL',   // "Hello", 'A'
  
  // Registers and special symbols
  REGISTER = 'REGISTER',               // A, R0-R7, B, DPTR
  SPECIAL_REGISTER = 'SPECIAL_REGISTER', // PSW, IE, IP, etc.
  
  // Addressing modes
  INDIRECT = 'INDIRECT',               // @R0, @R1, @DPTR
  BIT_ADDRESS = 'BIT_ADDRESS',         // P0.1, ACC.7, 20H.3
  
  // Operators and delimiters
  COMMA = 'COMMA',                     // ,
  COLON = 'COLON',                     // :
  PLUS = 'PLUS',                       // +
  DOT = 'DOT',                         // .
  HASH = 'HASH',                       // #
  AT = 'AT',                           // @
  
  // Line structure
  NEWLINE = 'NEWLINE',                 // \n
  WHITESPACE = 'WHITESPACE',           // spaces, tabs
  COMMENT = 'COMMENT',                 // ; comment text
  
  // Special
  EOF = 'EOF',                         // End of file
  INVALID = 'INVALID'                  // Invalid token
}

/**
 * Lexical token with position information
 */
export interface Token {
  /** Token type */
  type: TokenType;
  
  /** Raw token text */
  value: string;
  
  /** Line number (0-based) */
  line: number;
  
  /** Column position (0-based) */
  column: number;
  
  /** Byte offset in source */
  offset: number;
  
  /** Token length */
  length: number;
}

/**
 * Tokenization result
 */
export interface TokenizeResult {
  /** All tokens found */
  tokens: Token[];
  
  /** Tokenization errors */
  errors: ParseError[];
  
  /** Statistics */
  stats: {
    totalTokens: number;
    lineCount: number;
    commentCount: number;
    identifierCount: number;
  };
}

// ============================================================================
// PARSING RESULTS & DIAGNOSTICS
// ============================================================================

/**
 * Complete parsed instruction with full context
 */
export interface ParsedInstruction {
  /** Source instruction definition from Task #001 */
  definition: InstructionDefinition;
  
  /** Specific variant used (if multi-variant instruction) */
  variant?: InstructionVariant;
  
  /** Parsed operands with addressing information */
  operands: ParsedOperand[];
  
  /** Memory address where instruction will be placed */
  address: number;
  
  /** Machine code bytes */
  machineCode: number[];
  
  /** Source line information */
  sourceLine: number;
  
  /** Column position of instruction */
  sourceColumn: number;
  
  /** Original source text */
  sourceText: string;
  
  /** Label on this line (if any) */
  label?: string;
}

/**
 * Assembly program parsing result
 */
export interface AssemblyParseResult {
  /** Successfully parsed instructions */
  instructions: ParsedInstruction[];
  
  /** Symbol table (labels -> addresses) */
  symbols: Map<string, number>;
  
  /** Parse errors and warnings */
  diagnostics: ParseDiagnostic[];
  
  /** Total program size in bytes */
  programSize: number;
  
  /** Source line to address mapping */
  lineMap: Map<number, number>;
  
  /** Address to source line mapping */
  addressMap: Map<number, number>;
  
  /** Parse statistics */
  stats: ParseStats;
}

/**
 * Diagnostic message for parsing issues
 */
export interface ParseDiagnostic {
  /** Severity level */
  severity: 'error' | 'warning' | 'info';
  
  /** Error/warning code */
  code: string;
  
  /** Human-readable message */
  message: string;
  
  /** Source position */
  position: SourcePosition;
  
  /** Suggested fix (if available) */
  suggestion?: string;
  
  /** Additional context */
  context?: string[];
}

/**
 * Source position information
 */
export interface SourcePosition {
  /** Line number (1-based for user display) */
  line: number;
  
  /** Column number (1-based for user display) */
  column: number;
  
  /** Character offset in source */
  offset: number;
  
  /** Length of problematic text */
  length: number;
}

/**
 * Legacy parse error interface (for compatibility)
 */
export interface ParseError extends ParseDiagnostic {
  severity: 'error';
}

/**
 * Parsing statistics
 */
export interface ParseStats {
  /** Total lines processed */
  linesProcessed: number;
  
  /** Instructions parsed */
  instructionCount: number;
  
  /** Labels defined */
  labelCount: number;
  
  /** Directives processed */
  directiveCount: number;
  
  /** Comments found */
  commentCount: number;
  
  /** Parse time in milliseconds */
  parseTimeMs: number;
  
  /** Instructions per second */
  instructionsPerSecond: number;
}

// ============================================================================
// PARSER CONFIGURATION & OPTIONS
// ============================================================================

/**
 * Parser configuration options
 */
export interface ParserOptions {
  /** Enable instruction caching for performance */
  enableCache?: boolean;
  
  /** Strict parsing mode (more validation) */
  strictMode?: boolean;
  
  /** Case sensitivity for mnemonics and registers */
  caseSensitive?: boolean;
  
  /** Maximum program size in bytes */
  maxProgramSize?: number;
  
  /** Maximum instruction count */
  maxInstructions?: number;
  
  /** Enable performance profiling */
  enableProfiling?: boolean;
  
  /** Custom addressing mode support */
  customAddressingModes?: boolean;
  
  /** Assembler dialect (future extension) */
  dialect?: 'intel' | 'keil' | 'sdcc';
}

/**
 * Default parser configuration
 */
export const DEFAULT_PARSER_OPTIONS: Required<ParserOptions> = {
  enableCache: true,
  strictMode: true,
  caseSensitive: false,
  maxProgramSize: 65536,        // 64KB
  maxInstructions: 10000,       // Reasonable limit
  enableProfiling: false,
  customAddressingModes: false,
  dialect: 'intel'
} as const;

// ============================================================================
// OPERAND PARSING & RESOLUTION
// ============================================================================

/**
 * Operand parsing context
 */
export interface OperandContext {
  /** Raw operand text */
  text: string;
  
  /** Instruction this operand belongs to */
  instruction: InstructionDefinition;
  
  /** Operand position (0-based) */
  position: number;
  
  /** Current address (for relative calculations) */
  currentAddress: number;
  
  /** Symbol table for label resolution */
  symbols: Map<string, number>;
}

/**
 * Operand parsing result
 */
export interface OperandParseResult {
  /** Successfully parsed operand */
  operand: ParsedOperand;
  
  /** Any warnings generated */
  warnings: ParseDiagnostic[];
}

/**
 * Operand validation result
 */
export interface OperandValidationResult {
  /** Whether operand is valid */
  isValid: boolean;
  
  /** Validation errors */
  errors: ParseDiagnostic[];
  
  /** Suggested corrections */
  suggestions: string[];
}

// ============================================================================
// INSTRUCTION MATCHING & RESOLUTION
// ============================================================================

/**
 * Instruction matching context
 */
export interface InstructionMatchContext {
  /** Instruction mnemonic */
  mnemonic: string;
  
  /** Raw operand strings */
  operands: string[];
  
  /** Current parsing address */
  address: number;
  
  /** Symbol table */
  symbols: Map<string, number>;
  
  /** Parser options */
  options: ParserOptions;
}

/**
 * Instruction matching result
 */
export interface InstructionMatchResult {
  /** Matched instruction definition */
  instruction: InstructionDefinition;
  
  /** Specific variant (if applicable) */
  variant?: InstructionVariant;
  
  /** Match confidence score (0-1) */
  confidence: number;
  
  /** Reasons for match/mismatch */
  reasons: string[];
}

// ============================================================================
// CACHING & PERFORMANCE
// ============================================================================

/**
 * Parser cache entry
 */
export interface CacheEntry<T> {
  /** Cached value */
  value: T;
  
  /** Creation timestamp */
  timestamp: number;
  
  /** Access count */
  accessCount: number;
  
  /** Cache key hash */
  keyHash: string;
}

/**
 * Parser cache statistics
 */
export interface CacheStats {
  /** Total cache size */
  totalSize: number;
  
  /** Maximum cache size */
  maxSize: number;
  
  /** Cache hit count */
  hitCount: number;
  
  /** Cache miss count */
  missCount: number;
  
  /** Hit rate percentage */
  hitRate: number;
  
  /** Memory usage estimate */
  memoryUsageBytes: number;
}

/**
 * Performance metrics
 */
export interface PerformanceMetrics {
  /** Total parse time */
  totalTimeMs: number;
  
  /** Time spent tokenizing */
  tokenizeTimeMs: number;
  
  /** Time spent parsing */
  parseTimeMs: number;
  
  /** Time spent validating */
  validateTimeMs: number;
  
  /** Instructions per second */
  instructionsPerSecond: number;
  
  /** Memory peak usage */
  peakMemoryMB: number;
}

// ============================================================================
// ASSEMBLER DIRECTIVES
// ============================================================================

/**
 * Assembler directive types
 */
export enum DirectiveType {
  ORG = 'ORG',           // Set origin address
  DB = 'DB',             // Define byte
  DW = 'DW',             // Define word
  DS = 'DS',             // Define space
  EQU = 'EQU',           // Define constant
  SET = 'SET',           // Set variable
  END = 'END',           // End of program
  INCLUDE = 'INCLUDE',   // Include file
  IF = 'IF',             // Conditional assembly
  ENDIF = 'ENDIF',       // End conditional
  MACRO = 'MACRO',       // Macro definition
  ENDM = 'ENDM'          // End macro
}

/**
 * Parsed assembler directive
 */
export interface ParsedDirective {
  /** Directive type */
  type: DirectiveType;
  
  /** Directive arguments */
  arguments: string[];
  
  /** Source position */
  position: SourcePosition;
  
  /** Processing result */
  result?: DirectiveResult;
}

/**
 * Directive processing result
 */
export interface DirectiveResult {
  /** New address after directive */
  newAddress?: number;
  
  /** Generated data bytes */
  data?: number[];
  
  /** Symbol definitions */
  symbols?: Map<string, number>;
  
  /** Errors during processing */
  errors?: ParseDiagnostic[];
}

// ============================================================================
// MAIN PARSER INTERFACES
// ============================================================================

/**
 * Assembly parser interface - main entry point
 */
export interface IAssemblyParser {
  /** Parse complete assembly program */
  parseProgram(source: string, options?: ParserOptions): Promise<AssemblyParseResult>;
  
  /** Parse single instruction */
  parseInstruction(line: string, address: number, symbols?: Map<string, number>): Promise<ParsedInstruction | null>;
  
  /** Tokenize source code */
  tokenize(source: string): TokenizeResult;
  
  /** Get parser statistics */
  getStats(): ParseStats;
  
  /** Clear internal caches */
  clearCache(): void;
}

/**
 * Opcode decoder interface
 */
export interface IOpcodeDecoder {
  /** Decode machine code to instruction */
  decode(machineCode: number[]): InstructionContext | null;
  
  /** Get instruction definition by opcode */
  getInstruction(opcode: number): InstructionDefinition | undefined;
  
  /** Check if opcode is valid */
  isValidOpcode(opcode: number): boolean;
}

/**
 * Operand resolver interface
 */
export interface IOperandResolver {
  /** Resolve operand string to structured operand */
  resolve(context: OperandContext): Promise<OperandParseResult>;
  
  /** Validate operand for instruction */
  validate(operand: ParsedOperand, instruction: InstructionDefinition): OperandValidationResult;
  
  /** Get supported addressing modes */
  getSupportedModes(): AddressingMode[];
}

/**
 * Syntax validator interface
 */
export interface ISyntaxValidator {
  /** Validate instruction syntax */
  validateInstruction(instruction: ParsedInstruction): ParseDiagnostic[];
  
  /** Validate operand syntax */
  validateOperand(operand: string, expectedType: OperandType): ParseDiagnostic[];
  
  /** Validate program structure */
  validateProgram(program: AssemblyParseResult): ParseDiagnostic[];
}

// ============================================================================
// TYPE UTILITIES
// ============================================================================

/**
 * Type guard for parsed instructions
 */
export function isParsedInstruction(obj: unknown): obj is ParsedInstruction {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'definition' in obj &&
    'operands' in obj &&
    'address' in obj &&
    'machineCode' in obj
  );
}

/**
 * Type guard for parse diagnostics
 */
export function isParseDiagnostic(obj: unknown): obj is ParseDiagnostic {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'severity' in obj &&
    'code' in obj &&
    'message' in obj &&
    'position' in obj
  );
}

/**
 * Type guard for tokens
 */
export function isToken(obj: unknown): obj is Token {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    'type' in obj &&
    'value' in obj &&
    'line' in obj &&
    'column' in obj
  );
}

// Export all types for external use
export type {
  InstructionDefinition,
  InstructionVariant,
  InstructionContext,
  ParsedOperand,
  AddressingMode,
  OperandType,
  ProcessorFlag
};