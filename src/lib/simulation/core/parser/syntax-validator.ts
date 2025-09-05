/**
 * 8051 Syntax Validator - Comprehensive Assembly Language Validation
 * 
 * Provides thorough validation of 8051 assembly syntax with detailed error reporting
 * and helpful suggestions. Integrates with the complete Task #001 type system.
 * 
 * Validation Features:
 * - Complete instruction syntax validation
 * - Operand type and range checking
 * - Addressing mode compatibility verification
 * - Program structure validation
 * - Symbol reference validation
 * - Assembly directive validation
 * - Best practices enforcement
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import {
  AddressingMode,
  OperandType,
  type InstructionDefinition,
  type InstructionVariant
} from '../../types/instruction-types';

import type {
  ISyntaxValidator,
  ParsedInstruction,
  AssemblyParseResult,
  ParseDiagnostic,
  SourcePosition
} from './parser-types';

import { COMPLETE_8051_INSTRUCTION_SET } from '../../constants/instruction-set';

// ============================================================================
// VALIDATION RULES & PATTERNS
// ============================================================================

/**
 * 8051 Assembly language syntax rules
 */
const SYNTAX_RULES = {
  // Identifier patterns
  LABEL_PATTERN: /^[A-Z_][A-Z0-9_]*$/i,
  SYMBOL_PATTERN: /^[A-Z_][A-Z0-9_]*$/i,
  
  // Numeric literal patterns
  DECIMAL_PATTERN: /^\d+$/,
  HEXADECIMAL_PATTERN: /^(0x|0X)?[0-9A-F]+H?$/i,
  BINARY_PATTERN: /^[01]+B$/i,
  
  // Instruction format patterns
  INSTRUCTION_LINE: /^\s*(?:([A-Z_]\w*):)?\s*([A-Z_]\w+)(?:\s+(.+))?\s*(?:;.*)?$/i,
  DIRECTIVE_LINE: /^\s*(?:([A-Z_]\w*):)?\s*([A-Z_]\w+)(?:\s+(.+))?\s*(?:;.*)?$/i,
  
  // Operand patterns
  OPERAND_SEPARATOR: /\s*,\s*/,
  
  // Comment patterns
  COMMENT_PATTERN: /^\s*;.*$/,
  LINE_COMMENT: /;.*$/,
  
  // String and character patterns
  STRING_LITERAL: /^"([^"\\]|\\.)*"$/,
  CHAR_LITERAL: /^'([^'\\]|\\.)'$/,
  
  // Maximum lengths
  MAX_LABEL_LENGTH: 31,
  MAX_LINE_LENGTH: 120,
  MAX_OPERAND_COUNT: 3
} as const;

/**
 * Reserved words that cannot be used as labels
 */
const RESERVED_WORDS = new Set([
  // 8051 Instructions
  'NOP', 'AJMP', 'LJMP', 'RR', 'INC', 'JBC', 'ACALL', 'LCALL',
  'RRC', 'DEC', 'JB', 'RET', 'RL', 'ADD', 'JNB', 'RETI',
  'RLC', 'ADDC', 'JC', 'ORL', 'ANL', 'XRL', 'JNC', 'JZ',
  'JNZ', 'SJMP', 'MOV', 'SUBB', 'MUL', 'DIV', 'DA', 'XCHD',
  'XCH', 'POP', 'SETB', 'CLR', 'CPL', 'PUSH', 'SWAP', 'DJNZ',
  'CJNE', 'MOVC', 'MOVX', 'END',
  
  // Registers
  'A', 'B', 'R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7',
  'DPTR', 'PC', 'AB', 'C',
  
  // SFR names
  'P0', 'P1', 'P2', 'P3', 'PSW', 'ACC', 'SP', 'DPL', 'DPH',
  'PCON', 'TCON', 'TMOD', 'TL0', 'TL1', 'TH0', 'TH1',
  'SCON', 'SBUF', 'IE', 'IP', 'T2CON', 'RCAP2L', 'RCAP2H', 'TL2', 'TH2',
  
  // Assembler directives
  'ORG', 'DB', 'DW', 'DS', 'EQU', 'SET', 'INCLUDE', 'IF', 'ENDIF',
  'MACRO', 'ENDM', 'REPT', 'ENDR', 'LOCAL', 'PUBLIC', 'EXTRN'
] as const);

/**
 * Instruction operand compatibility matrix
 */
const OPERAND_COMPATIBILITY: Record<string, {
  allowedTypes: OperandType[];
  allowedModes: AddressingMode[];
  description: string;
}> = {
  'MOV': {
    allowedTypes: [
      OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7, OperandType.DIRECT_8BIT,
      OperandType.INDIRECT_R0, OperandType.INDIRECT_R1, OperandType.IMMEDIATE_8BIT,
      OperandType.IMMEDIATE_16BIT, OperandType.DPTR
    ],
    allowedModes: [
      AddressingMode.REGISTER, AddressingMode.DIRECT, AddressingMode.INDIRECT,
      AddressingMode.IMMEDIATE
    ],
    description: 'Data transfer instruction with multiple addressing modes'
  },
  
  'ADD': {
    allowedTypes: [
      OperandType.ACCUMULATOR, OperandType.REGISTER_R0_R7, OperandType.DIRECT_8BIT,
      OperandType.INDIRECT_R0, OperandType.INDIRECT_R1, OperandType.IMMEDIATE_8BIT
    ],
    allowedModes: [
      AddressingMode.REGISTER, AddressingMode.DIRECT, AddressingMode.INDIRECT,
      AddressingMode.IMMEDIATE
    ],
    description: 'Arithmetic addition with accumulator as destination'
  },
  
  'JMP': {
    allowedTypes: [OperandType.ADDRESS_16BIT, OperandType.INDIRECT_DPTR],
    allowedModes: [AddressingMode.ABSOLUTE, AddressingMode.INDEXED],
    description: 'Unconditional jump to 16-bit address or indexed by DPTR'
  },
  
  'SJMP': {
    allowedTypes: [OperandType.RELATIVE_8BIT],
    allowedModes: [AddressingMode.RELATIVE],
    description: 'Short jump with 8-bit relative offset'
  }
  
  // Add more instruction-specific rules as needed
} as const;

// ============================================================================
// SYNTAX VALIDATOR IMPLEMENTATION
// ============================================================================

/**
 * Comprehensive syntax validator for 8051 assembly language
 */
export class SyntaxValidator implements ISyntaxValidator {
  /** Validation statistics */
  private stats = {
    instructionsValidated: 0,
    operandsValidated: 0,
    programsValidated: 0,
    errorsFound: 0,
    warningsGenerated: 0
  };

  /** Cache for validation results */
  private validationCache = new Map<string, ParseDiagnostic[]>();

  // ==========================================================================
  // PUBLIC API
  // ==========================================================================

  /**
   * Validate instruction syntax
   */
  public validateInstruction(instruction: ParsedInstruction): ParseDiagnostic[] {
    this.stats.instructionsValidated++;
    
    const diagnostics: ParseDiagnostic[] = [];
    const cacheKey = this.getInstructionCacheKey(instruction);
    
    // Check cache first
    const cached = this.validationCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    // Validate instruction existence
    this.validateInstructionExists(instruction, diagnostics);
    
    // Validate operand count
    this.validateOperandCount(instruction, diagnostics);
    
    // Validate each operand
    this.validateInstructionOperands(instruction, diagnostics);
    
    // Validate operand compatibility
    this.validateOperandCompatibility(instruction, diagnostics);
    
    // Validate addressing modes
    this.validateAddressingModes(instruction, diagnostics);
    
    // Validate instruction-specific rules
    this.validateInstructionSpecificRules(instruction, diagnostics);
    
    // Check for best practices
    this.checkBestPractices(instruction, diagnostics);

    // Update statistics
    const errorCount = diagnostics.filter(d => d.severity === 'error').length;
    const warningCount = diagnostics.filter(d => d.severity === 'warning').length;
    this.stats.errorsFound += errorCount;
    this.stats.warningsGenerated += warningCount;

    // Cache the result
    this.validationCache.set(cacheKey, diagnostics);
    
    return diagnostics;
  }

  /**
   * Validate operand syntax
   */
  public validateOperand(operand: string, expectedType: OperandType): ParseDiagnostic[] {
    this.stats.operandsValidated++;
    
    const diagnostics: ParseDiagnostic[] = [];
    const trimmed = operand.trim();

    if (!trimmed) {
      diagnostics.push({
        severity: 'error',
        code: 'EMPTY_OPERAND',
        message: 'Operand cannot be empty',
        position: { line: 0, column: 0, offset: 0, length: 0 }
      });
      return diagnostics;
    }

    // Validate operand format based on expected type
    switch (expectedType) {
      case OperandType.IMMEDIATE_8BIT:
      case OperandType.IMMEDIATE_16BIT:
        this.validateImmediateOperand(trimmed, expectedType, diagnostics);
        break;
        
      case OperandType.REGISTER_R0_R7:
      case OperandType.ACCUMULATOR:
      case OperandType.REGISTER_B:
      case OperandType.DPTR:
        this.validateRegisterOperand(trimmed, expectedType, diagnostics);
        break;
        
      case OperandType.DIRECT_8BIT:
        this.validateDirectOperand(trimmed, diagnostics);
        break;
        
      case OperandType.INDIRECT_R0:
      case OperandType.INDIRECT_R1:
      case OperandType.INDIRECT_DPTR:
        this.validateIndirectOperand(trimmed, expectedType, diagnostics);
        break;
        
      case OperandType.BIT_ADDRESS:
        this.validateBitOperand(trimmed, diagnostics);
        break;
        
      case OperandType.RELATIVE_8BIT:
        this.validateRelativeOperand(trimmed, diagnostics);
        break;
        
      case OperandType.ADDRESS_11BIT:
      case OperandType.ADDRESS_16BIT:
        this.validateAbsoluteOperand(trimmed, expectedType, diagnostics);
        break;
    }

    return diagnostics;
  }

  /**
   * Validate program structure
   */
  public validateProgram(program: AssemblyParseResult): ParseDiagnostic[] {
    this.stats.programsValidated++;
    
    const diagnostics: ParseDiagnostic[] = [];

    // Validate program size
    this.validateProgramSize(program, diagnostics);
    
    // Validate symbols and references
    this.validateSymbolReferences(program, diagnostics);
    
    // Validate instruction sequence
    this.validateInstructionSequence(program, diagnostics);
    
    // Check for unreachable code
    this.checkUnreachableCode(program, diagnostics);
    
    // Validate memory usage
    this.validateMemoryUsage(program, diagnostics);
    
    // Check for missing END directive
    this.checkEndDirective(program, diagnostics);

    return diagnostics;
  }

  /**
   * Get validation statistics
   */
  public getStats() {
    return { ...this.stats };
  }

  /**
   * Clear validation cache
   */
  public clearCache(): void {
    this.validationCache.clear();
  }

  // ==========================================================================
  // PRIVATE VALIDATION METHODS
  // ==========================================================================

  /**
   * Validate that instruction exists in the instruction set
   */
  private validateInstructionExists(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    const definition = instruction.definition;
    
    if (!definition) {
      diagnostics.push({
        severity: 'error',
        code: 'UNKNOWN_INSTRUCTION',
        message: `Unknown instruction: ${instruction.sourceText}`,
        position: this.getSourcePosition(instruction)
      });
    }
  }

  /**
   * Validate operand count
   */
  private validateOperandCount(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    const expected = instruction.definition.operandCount;
    const actual = instruction.operands.length;

    if (actual !== expected) {
      diagnostics.push({
        severity: 'error',
        code: 'WRONG_OPERAND_COUNT',
        message: `Instruction ${instruction.definition.mnemonic} expects ${expected} operand(s), got ${actual}`,
        position: this.getSourcePosition(instruction),
        suggestion: expected === 0 ? 'Remove all operands' : `Provide exactly ${expected} operand(s)`
      });
    }
  }

  /**
   * Validate instruction operands
   */
  private validateInstructionOperands(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    instruction.operands.forEach((operand, index) => {
      const expectedType = instruction.definition.operandTypes[index];
      if (expectedType) {
        const operandDiagnostics = this.validateOperand(operand.raw, expectedType);
        diagnostics.push(...operandDiagnostics);
      }
    });
  }

  /**
   * Validate operand compatibility with instruction
   */
  private validateOperandCompatibility(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    const mnemonic = instruction.definition.mnemonic;
    const compatibility = OPERAND_COMPATIBILITY[mnemonic];
    
    if (!compatibility) {
      return; // No specific rules for this instruction
    }

    instruction.operands.forEach((operand, index) => {
      if (!compatibility.allowedTypes.includes(operand.type)) {
        diagnostics.push({
          severity: 'error',
          code: 'INCOMPATIBLE_OPERAND_TYPE',
          message: `Operand type ${operand.type} not allowed for instruction ${mnemonic}`,
          position: this.getSourcePosition(instruction),
          suggestion: `Use one of: ${compatibility.allowedTypes.join(', ')}`
        });
      }

      if (!compatibility.allowedModes.includes(operand.addressingMode)) {
        diagnostics.push({
          severity: 'error',
          code: 'INCOMPATIBLE_ADDRESSING_MODE',
          message: `Addressing mode ${operand.addressingMode} not allowed for instruction ${mnemonic}`,
          position: this.getSourcePosition(instruction),
          suggestion: `Use one of: ${compatibility.allowedModes.join(', ')}`
        });
      }
    });
  }

  /**
   * Validate addressing modes
   */
  private validateAddressingModes(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    const supportedModes = instruction.definition.addressingModes;
    
    instruction.operands.forEach((operand, index) => {
      if (!supportedModes.includes(operand.addressingMode)) {
        diagnostics.push({
          severity: 'error',
          code: 'UNSUPPORTED_ADDRESSING_MODE',
          message: `Addressing mode ${operand.addressingMode} not supported by ${instruction.definition.mnemonic}`,
          position: this.getSourcePosition(instruction),
          suggestion: `Use one of: ${supportedModes.join(', ')}`
        });
      }
    });
  }

  /**
   * Validate instruction-specific rules
   */
  private validateInstructionSpecificRules(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    const mnemonic = instruction.definition.mnemonic;

    switch (mnemonic) {
      case 'MOV':
        this.validateMovInstruction(instruction, diagnostics);
        break;
        
      case 'DJNZ':
        this.validateDjnzInstruction(instruction, diagnostics);
        break;
        
      case 'CJNE':
        this.validateCjneInstruction(instruction, diagnostics);
        break;
        
      case 'MUL':
      case 'DIV':
        this.validateMulDivInstruction(instruction, diagnostics);
        break;
        
      default:
        // No specific rules for this instruction
        break;
    }
  }

  /**
   * Validate MOV instruction specific rules
   */
  private validateMovInstruction(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    if (instruction.operands.length !== 2) return;

    const [dest, src] = instruction.operands;

    // Cannot move direct to direct (except through A)
    if (dest.addressingMode === AddressingMode.DIRECT && 
        src.addressingMode === AddressingMode.DIRECT) {
      diagnostics.push({
        severity: 'warning',
        code: 'INEFFICIENT_MOV',
        message: 'Direct to direct move requires intermediate register',
        position: this.getSourcePosition(instruction),
        suggestion: 'Use accumulator as intermediate: MOV A, source; MOV dest, A'
      });
    }

    // Cannot move immediate to immediate
    if (dest.addressingMode === AddressingMode.IMMEDIATE) {
      diagnostics.push({
        severity: 'error',
        code: 'INVALID_DESTINATION',
        message: 'Cannot use immediate value as destination',
        position: this.getSourcePosition(instruction)
      });
    }
  }

  /**
   * Validate DJNZ instruction
   */
  private validateDjnzInstruction(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    if (instruction.operands.length !== 2) return;

    const [reg, target] = instruction.operands;

    // First operand must be a register
    if (reg.addressingMode !== AddressingMode.REGISTER) {
      diagnostics.push({
        severity: 'error',
        code: 'INVALID_DJNZ_REGISTER',
        message: 'DJNZ first operand must be a register',
        position: this.getSourcePosition(instruction)
      });
    }

    // Second operand must be relative address
    if (target.addressingMode !== AddressingMode.RELATIVE) {
      diagnostics.push({
        severity: 'error',
        code: 'INVALID_DJNZ_TARGET',
        message: 'DJNZ second operand must be a relative address',
        position: this.getSourcePosition(instruction)
      });
    }
  }

  /**
   * Validate CJNE instruction
   */
  private validateCjneInstruction(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    if (instruction.operands.length !== 3) return;

    const [op1, op2, target] = instruction.operands;

    // Third operand must be relative address
    if (target.addressingMode !== AddressingMode.RELATIVE) {
      diagnostics.push({
        severity: 'error',
        code: 'INVALID_CJNE_TARGET',
        message: 'CJNE third operand must be a relative address',
        position: this.getSourcePosition(instruction)
      });
    }
  }

  /**
   * Validate MUL/DIV instructions
   */
  private validateMulDivInstruction(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    // MUL and DIV only work with A and B registers
    if (instruction.operands.length === 1) {
      const operand = instruction.operands[0];
      if (operand.register !== 'AB') {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_MUL_DIV_OPERAND',
          message: `${instruction.definition.mnemonic} only works with AB register pair`,
          position: this.getSourcePosition(instruction),
          suggestion: `Use: ${instruction.definition.mnemonic} AB`
        });
      }
    }
  }

  /**
   * Check best practices
   */
  private checkBestPractices(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    // Check for inefficient instruction sequences
    this.checkInefficiency(instruction, diagnostics);
    
    // Check for potential issues
    this.checkPotentialIssues(instruction, diagnostics);
    
    // Check coding style
    this.checkCodingStyle(instruction, diagnostics);
  }

  /**
   * Check for inefficient code patterns
   */
  private checkInefficiency(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    const mnemonic = instruction.definition.mnemonic;

    // NOP warnings
    if (mnemonic === 'NOP') {
      diagnostics.push({
        severity: 'info',
        code: 'NOP_USAGE',
        message: 'Consider if NOP instruction is necessary',
        position: this.getSourcePosition(instruction),
        suggestion: 'NOPs are mainly needed for timing or placeholder purposes'
      });
    }

    // Redundant moves
    if (mnemonic === 'MOV' && instruction.operands.length === 2) {
      const [dest, src] = instruction.operands;
      if (dest.raw === src.raw) {
        diagnostics.push({
          severity: 'warning',
          code: 'REDUNDANT_MOVE',
          message: 'Moving register to itself has no effect',
          position: this.getSourcePosition(instruction),
          suggestion: 'Remove this instruction or check for typo'
        });
      }
    }
  }

  /**
   * Check for potential issues
   */
  private checkPotentialIssues(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    // Check for stack operations without balance
    if (['PUSH', 'POP'].includes(instruction.definition.mnemonic)) {
      diagnostics.push({
        severity: 'info',
        code: 'STACK_OPERATION',
        message: 'Ensure stack operations are balanced',
        position: this.getSourcePosition(instruction),
        suggestion: 'Every PUSH should have a corresponding POP'
      });
    }

    // Check for interrupt-related instructions
    if (['RETI', 'SETB', 'CLR'].includes(instruction.definition.mnemonic)) {
      diagnostics.push({
        severity: 'info',
        code: 'INTERRUPT_OPERATION',
        message: 'Interrupt-related instruction detected',
        position: this.getSourcePosition(instruction),
        suggestion: 'Ensure proper interrupt handling context'
      });
    }
  }

  /**
   * Check coding style
   */
  private checkCodingStyle(instruction: ParsedInstruction, diagnostics: ParseDiagnostic[]): void {
    const sourceText = instruction.sourceText;

    // Check line length
    if (sourceText.length > SYNTAX_RULES.MAX_LINE_LENGTH) {
      diagnostics.push({
        severity: 'warning',
        code: 'LINE_TOO_LONG',
        message: `Line exceeds ${SYNTAX_RULES.MAX_LINE_LENGTH} characters`,
        position: this.getSourcePosition(instruction),
        suggestion: 'Break long lines for better readability'
      });
    }

    // Check for mixed case in instructions
    const mnemonic = instruction.definition.mnemonic;
    if (sourceText.includes(mnemonic.toLowerCase()) && sourceText.includes(mnemonic.toUpperCase())) {
      diagnostics.push({
        severity: 'info',
        code: 'MIXED_CASE',
        message: 'Consider consistent case usage',
        position: this.getSourcePosition(instruction),
        suggestion: 'Use either all uppercase or all lowercase consistently'
      });
    }
  }

  // ==========================================================================
  // OPERAND VALIDATION METHODS
  // ==========================================================================

  /**
   * Validate immediate operand
   */
  private validateImmediateOperand(operand: string, expectedType: OperandType, diagnostics: ParseDiagnostic[]): void {
    if (!operand.startsWith('#')) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_IMMEDIATE_PREFIX',
        message: 'Immediate operand must start with #',
        position: { line: 0, column: 0, offset: 0, length: operand.length },
        suggestion: `Use: #${operand}`
      });
      return;
    }

    const value = operand.substring(1);
    const maxValue = expectedType === OperandType.IMMEDIATE_16BIT ? 65535 : 255;

    // Try to parse the value
    try {
      const numValue = this.parseNumericValue(value);
      if (numValue < 0 || numValue > maxValue) {
        diagnostics.push({
          severity: 'error',
          code: 'VALUE_OUT_OF_RANGE',
          message: `Value ${numValue} out of range for ${expectedType} (0-${maxValue})`,
          position: { line: 0, column: 0, offset: 0, length: operand.length }
        });
      }
    } catch (error) {
      diagnostics.push({
        severity: 'error',
        code: 'INVALID_IMMEDIATE_VALUE',
        message: `Invalid immediate value: ${value}`,
        position: { line: 0, column: 0, offset: 0, length: operand.length }
      });
    }
  }

  /**
   * Validate register operand
   */
  private validateRegisterOperand(operand: string, expectedType: OperandType, diagnostics: ParseDiagnostic[]): void {
    const upperOperand = operand.toUpperCase();

    switch (expectedType) {
      case OperandType.ACCUMULATOR:
        if (upperOperand !== 'A') {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_REGISTER',
            message: `Expected accumulator (A), got: ${operand}`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
        break;

      case OperandType.REGISTER_R0_R7:
        if (!upperOperand.match(/^R[0-7]$/)) {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_REGISTER',
            message: `Expected R0-R7 register, got: ${operand}`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
        break;

      case OperandType.REGISTER_B:
        if (upperOperand !== 'B') {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_REGISTER',
            message: `Expected B register, got: ${operand}`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
        break;

      case OperandType.DPTR:
        if (upperOperand !== 'DPTR') {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_REGISTER',
            message: `Expected DPTR register, got: ${operand}`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
        break;
    }
  }

  /**
   * Validate direct operand
   */
  private validateDirectOperand(operand: string, diagnostics: ParseDiagnostic[]): void {
    try {
      const address = this.parseNumericValue(operand);
      if (address < 0 || address > 255) {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_DIRECT_ADDRESS',
          message: `Direct address ${address} out of range (0-255)`,
          position: { line: 0, column: 0, offset: 0, length: operand.length }
        });
      }
    } catch (error) {
      // Could be a symbol - this is valid
      if (!SYNTAX_RULES.SYMBOL_PATTERN.test(operand)) {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_DIRECT_OPERAND',
          message: `Invalid direct operand: ${operand}`,
          position: { line: 0, column: 0, offset: 0, length: operand.length }
        });
      }
    }
  }

  /**
   * Validate indirect operand
   */
  private validateIndirectOperand(operand: string, expectedType: OperandType, diagnostics: ParseDiagnostic[]): void {
    if (!operand.startsWith('@')) {
      diagnostics.push({
        severity: 'error',
        code: 'MISSING_INDIRECT_PREFIX',
        message: 'Indirect operand must start with @',
        position: { line: 0, column: 0, offset: 0, length: operand.length }
      });
      return;
    }

    const register = operand.substring(1).toUpperCase();

    switch (expectedType) {
      case OperandType.INDIRECT_R0:
        if (register !== 'R0') {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_INDIRECT_REGISTER',
            message: `Expected @R0, got: ${operand}`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
        break;

      case OperandType.INDIRECT_R1:
        if (register !== 'R1') {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_INDIRECT_REGISTER',
            message: `Expected @R1, got: ${operand}`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
        break;

      case OperandType.INDIRECT_DPTR:
        if (register !== 'DPTR' && register !== 'A+DPTR') {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_INDIRECT_REGISTER',
            message: `Expected @DPTR or @A+DPTR, got: ${operand}`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
        break;
    }
  }

  /**
   * Validate bit operand
   */
  private validateBitOperand(operand: string, diagnostics: ParseDiagnostic[]): void {
    // Bit operands can be in several formats:
    // - Numeric: 20H, 0x80
    // - Symbolic: PSW.0, P0.1
    // - Direct bit address with position: 20H.3

    if (operand.includes('.')) {
      // Format: register.bit or address.bit
      const parts = operand.split('.');
      if (parts.length !== 2) {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_BIT_FORMAT',
          message: `Invalid bit address format: ${operand}`,
          position: { line: 0, column: 0, offset: 0, length: operand.length },
          suggestion: 'Use format: register.bit or address.bit'
        });
        return;
      }

      const bitPos = parseInt(parts[1], 10);
      if (isNaN(bitPos) || bitPos < 0 || bitPos > 7) {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_BIT_POSITION',
          message: `Bit position must be 0-7, got: ${parts[1]}`,
          position: { line: 0, column: 0, offset: 0, length: operand.length }
        });
      }
    } else {
      // Direct bit address
      try {
        const bitAddr = this.parseNumericValue(operand);
        if (bitAddr < 0 || bitAddr > 255) {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_BIT_ADDRESS',
            message: `Bit address ${bitAddr} out of range (0-255)`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
      } catch (error) {
        // Could be a symbol - check if it's valid
        if (!SYNTAX_RULES.SYMBOL_PATTERN.test(operand)) {
          diagnostics.push({
            severity: 'error',
            code: 'INVALID_BIT_OPERAND',
            message: `Invalid bit operand: ${operand}`,
            position: { line: 0, column: 0, offset: 0, length: operand.length }
          });
        }
      }
    }
  }

  /**
   * Validate relative operand
   */
  private validateRelativeOperand(operand: string, diagnostics: ParseDiagnostic[]): void {
    try {
      const offset = parseInt(operand, 10);
      if (offset < -128 || offset > 127) {
        diagnostics.push({
          severity: 'error',
          code: 'RELATIVE_OUT_OF_RANGE',
          message: `Relative offset ${offset} out of range (-128 to +127)`,
          position: { line: 0, column: 0, offset: 0, length: operand.length }
        });
      }
    } catch (error) {
      // Could be a symbol - this is valid for labels
      if (!SYNTAX_RULES.SYMBOL_PATTERN.test(operand)) {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_RELATIVE_OPERAND',
          message: `Invalid relative operand: ${operand}`,
          position: { line: 0, column: 0, offset: 0, length: operand.length }
        });
      }
    }
  }

  /**
   * Validate absolute operand
   */
  private validateAbsoluteOperand(operand: string, expectedType: OperandType, diagnostics: ParseDiagnostic[]): void {
    try {
      const address = this.parseNumericValue(operand);
      const maxAddr = expectedType === OperandType.ADDRESS_16BIT ? 65535 : 2047;
      
      if (address < 0 || address > maxAddr) {
        diagnostics.push({
          severity: 'error',
          code: 'ADDRESS_OUT_OF_RANGE',
          message: `Address ${address} out of range for ${expectedType} (0-${maxAddr})`,
          position: { line: 0, column: 0, offset: 0, length: operand.length }
        });
      }
    } catch (error) {
      // Could be a symbol - this is valid
      if (!SYNTAX_RULES.SYMBOL_PATTERN.test(operand)) {
        diagnostics.push({
          severity: 'error',
          code: 'INVALID_ADDRESS_OPERAND',
          message: `Invalid address operand: ${operand}`,
          position: { line: 0, column: 0, offset: 0, length: operand.length }
        });
      }
    }
  }

  // ==========================================================================
  // PROGRAM VALIDATION METHODS
  // ==========================================================================

  /**
   * Validate program size
   */
  private validateProgramSize(program: AssemblyParseResult, diagnostics: ParseDiagnostic[]): void {
    if (program.programSize > 65536) {
      diagnostics.push({
        severity: 'error',
        code: 'PROGRAM_TOO_LARGE',
        message: `Program size ${program.programSize} bytes exceeds 64KB limit`,
        position: { line: 0, column: 0, offset: 0, length: 0 },
        suggestion: 'Reduce program size or use external memory'
      });
    }

    if (program.instructions.length === 0) {
      diagnostics.push({
        severity: 'warning',
        code: 'EMPTY_PROGRAM',
        message: 'Program contains no instructions',
        position: { line: 0, column: 0, offset: 0, length: 0 }
      });
    }
  }

  /**
   * Validate symbol references
   */
  private validateSymbolReferences(program: AssemblyParseResult, diagnostics: ParseDiagnostic[]): void {
    // Check for undefined symbols
    program.instructions.forEach(instruction => {
      instruction.operands.forEach(operand => {
        if (SYNTAX_RULES.SYMBOL_PATTERN.test(operand.raw) && 
            !program.symbols.has(operand.raw) &&
            !RESERVED_WORDS.has(operand.raw.toUpperCase())) {
          diagnostics.push({
            severity: 'error',
            code: 'UNDEFINED_SYMBOL',
            message: `Undefined symbol: ${operand.raw}`,
            position: this.getSourcePosition(instruction)
          });
        }
      });
    });

    // Check for unused symbols
    program.symbols.forEach((address, symbol) => {
      const isUsed = program.instructions.some(instruction =>
        instruction.operands.some(operand => operand.raw === symbol)
      );

      if (!isUsed) {
        diagnostics.push({
          severity: 'warning',
          code: 'UNUSED_SYMBOL',
          message: `Unused symbol: ${symbol}`,
          position: { line: 0, column: 0, offset: 0, length: symbol.length },
          suggestion: 'Remove unused symbols or check for typos'
        });
      }
    });
  }

  /**
   * Validate instruction sequence
   */
  private validateInstructionSequence(program: AssemblyParseResult, diagnostics: ParseDiagnostic[]): void {
    // Check for instructions after unconditional jumps/returns
    for (let i = 0; i < program.instructions.length - 1; i++) {
      const current = program.instructions[i];
      const next = program.instructions[i + 1];

      if (this.isUnconditionalJump(current.definition.mnemonic) || 
          current.definition.mnemonic === 'RET' ||
          current.definition.mnemonic === 'RETI') {
        
        // Check if next instruction is reachable via label
        const nextAddress = next.address;
        const hasLabel = Array.from(program.symbols.values()).includes(nextAddress);
        
        if (!hasLabel) {
          diagnostics.push({
            severity: 'warning',
            code: 'UNREACHABLE_CODE',
            message: 'Code after unconditional jump/return may be unreachable',
            position: this.getSourcePosition(next),
            suggestion: 'Add a label or remove unreachable code'
          });
        }
      }
    }
  }

  /**
   * Check for unreachable code
   */
  private checkUnreachableCode(program: AssemblyParseResult, diagnostics: ParseDiagnostic[]): void {
    // Build control flow graph and identify unreachable blocks
    const reachableAddresses = new Set<number>();
    const entryPoints = [0]; // Start at address 0
    
    // Add all label addresses as potential entry points
    program.symbols.forEach(address => {
      entryPoints.push(address);
    });

    // Mark reachable instructions
    entryPoints.forEach(address => {
      this.markReachableFrom(address, program, reachableAddresses);
    });

    // Report unreachable instructions
    program.instructions.forEach(instruction => {
      if (!reachableAddresses.has(instruction.address)) {
        diagnostics.push({
          severity: 'warning',
          code: 'UNREACHABLE_INSTRUCTION',
          message: 'This instruction may never be executed',
          position: this.getSourcePosition(instruction),
          suggestion: 'Check if this code should be reachable'
        });
      }
    });
  }

  /**
   * Validate memory usage
   */
  private validateMemoryUsage(program: AssemblyParseResult, diagnostics: ParseDiagnostic[]): void {
    // Check for memory overlaps
    const memoryMap = new Map<number, ParsedInstruction>();

    program.instructions.forEach(instruction => {
      for (let i = 0; i < instruction.machineCode.length; i++) {
        const addr = instruction.address + i;
        const existing = memoryMap.get(addr);
        
        if (existing) {
          diagnostics.push({
            severity: 'error',
            code: 'MEMORY_OVERLAP',
            message: `Memory overlap at address 0x${addr.toString(16).toUpperCase()}`,
            position: this.getSourcePosition(instruction),
            context: [`Conflicts with instruction at line ${existing.sourceLine + 1}`]
          });
        } else {
          memoryMap.set(addr, instruction);
        }
      }
    });
  }

  /**
   * Check for missing END directive
   */
  private checkEndDirective(program: AssemblyParseResult, diagnostics: ParseDiagnostic[]): void {
    const hasEndDirective = program.instructions.some(instruction =>
      instruction.sourceText.toUpperCase().includes('END')
    );

    if (!hasEndDirective) {
      diagnostics.push({
        severity: 'info',
        code: 'MISSING_END_DIRECTIVE',
        message: 'Consider adding END directive at the end of program',
        position: { line: 0, column: 0, offset: 0, length: 0 },
        suggestion: 'Add "END" at the end of your assembly program'
      });
    }
  }

  // ==========================================================================
  // UTILITY METHODS
  // ==========================================================================

  /**
   * Parse numeric value in various formats
   */
  private parseNumericValue(value: string): number {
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
   * Get source position for instruction
   */
  private getSourcePosition(instruction: ParsedInstruction): SourcePosition {
    return {
      line: instruction.sourceLine + 1, // Convert to 1-based
      column: instruction.sourceColumn + 1, // Convert to 1-based  
      offset: 0,
      length: instruction.sourceText.length
    };
  }

  /**
   * Generate cache key for instruction
   */
  private getInstructionCacheKey(instruction: ParsedInstruction): string {
    const operandString = instruction.operands.map(op => op.raw).join(',');
    return `${instruction.definition.mnemonic}:${operandString}`;
  }

  /**
   * Check if instruction is an unconditional jump
   */
  private isUnconditionalJump(mnemonic: string): boolean {
    return ['LJMP', 'AJMP', 'SJMP', 'JMP'].includes(mnemonic);
  }

  /**
   * Mark instructions reachable from given address
   */
  private markReachableFrom(
    startAddress: number,
    program: AssemblyParseResult,
    reachableAddresses: Set<number>
  ): void {
    if (reachableAddresses.has(startAddress)) {
      return; // Already processed
    }

    const instruction = program.instructions.find(inst => inst.address === startAddress);
    if (!instruction) {
      return; // No instruction at this address
    }

    reachableAddresses.add(startAddress);

    // Continue to next instruction unless it's an unconditional jump/return
    if (!this.isUnconditionalJump(instruction.definition.mnemonic) &&
        instruction.definition.mnemonic !== 'RET' &&
        instruction.definition.mnemonic !== 'RETI') {
      
      const nextAddress = startAddress + instruction.machineCode.length;
      this.markReachableFrom(nextAddress, program, reachableAddresses);
    }

    // Follow jump/call targets
    if (instruction.definition.mnemonic.includes('JMP') ||
        instruction.definition.mnemonic.includes('CALL') ||
        instruction.definition.mnemonic.includes('CJNE') ||
        instruction.definition.mnemonic.includes('DJNZ')) {
      
      // Find target address from operands
      const targetOperand = instruction.operands.find(op => 
        op.addressingMode === AddressingMode.ABSOLUTE ||
        op.addressingMode === AddressingMode.RELATIVE
      );

      if (targetOperand && targetOperand.address !== undefined) {
        let targetAddress = targetOperand.address;
        
        // For relative addressing, calculate absolute address
        if (targetOperand.addressingMode === AddressingMode.RELATIVE) {
          targetAddress = startAddress + instruction.machineCode.length + targetOperand.value!;
        }
        
        this.markReachableFrom(targetAddress, program, reachableAddresses);
      }
    }
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Create a new syntax validator instance
 */
export function createSyntaxValidator(): SyntaxValidator {
  return new SyntaxValidator();
}

/**
 * Quick validation of operand syntax (convenience function)
 */
export function validateOperandSyntax(operand: string, expectedType: OperandType): boolean {
  const validator = createSyntaxValidator();
  const diagnostics = validator.validateOperand(operand, expectedType);
  return diagnostics.filter(d => d.severity === 'error').length === 0;
}

/**
 * Check if identifier is a reserved word
 */
export function isReservedWord(identifier: string): boolean {
  return RESERVED_WORDS.has(identifier.toUpperCase());
}

/**
 * Get all reserved words
 */
export function getReservedWords(): string[] {
  return Array.from(RESERVED_WORDS);
}

// Export the main validator class and utilities
export default SyntaxValidator;