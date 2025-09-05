/**
 * 8051 Operand Resolver - Comprehensive Operand Parsing & Validation
 * 
 * Handles parsing and validation of all 8051 addressing modes with complete
 * type safety and error reporting. Integrates seamlessly with Task #001 type system.
 * 
 * Supported Addressing Modes:
 * 1. Register Direct (R0-R7, A, B, DPTR)
 * 2. Direct 8-bit (00H-FFH)
 * 3. Indirect (@R0, @R1, @DPTR)
 * 4. Immediate (#data, #data16)
 * 5. Indexed (A+DPTR, A+PC)
 * 6. Bit Address (bit-addressable locations)
 * 7. Relative (signed 8-bit offset)
 * 8. Absolute (11-bit/16-bit addresses)
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import {
  AddressingMode,
  OperandType,
  type InstructionDefinition,
  type ParsedOperand
} from '../../types/instruction-types';

import type {
  IOperandResolver,
  OperandContext,
  OperandParseResult,
  OperandValidationResult,
  ParseDiagnostic,
  SourcePosition
} from './parser-types';

// ============================================================================
// OPERAND PATTERNS & VALIDATION
// ============================================================================

/**
 * Regular expressions for operand pattern matching
 */
const OPERAND_PATTERNS = {
  // Register patterns
  REGISTER_8BIT: /^[ABCR][0-7]?$/i,                    // A, B, R0-R7
  REGISTER_16BIT: /^DPTR$/i,                           // DPTR
  REGISTER_AB: /^AB$/i,                                // AB for MUL/DIV

  // Immediate patterns  
  IMMEDIATE_HEX: /^#(0x)?([0-9A-F]+)H?$/i,            // #12H, #0x34, #56
  IMMEDIATE_DECIMAL: /^#(\d+)$/,                       // #123
  IMMEDIATE_BINARY: /^#([01]+)B$/i,                    // #10101B
  IMMEDIATE_CHAR: /^#'(.)'$/,                          // #'A'

  // Direct address patterns
  DIRECT_HEX: /^(0x)?([0-9A-F]+)H?$/i,                // 12H, 0x34, 56
  DIRECT_DECIMAL: /^(\d+)$/,                           // 123
  DIRECT_SYMBOL: /^[A-Z_]\w*$/i,                       // SYMBOL_NAME

  // Indirect patterns
  INDIRECT_R0: /^@R0$/i,                               // @R0
  INDIRECT_R1: /^@R1$/i,                               // @R1
  INDIRECT_DPTR: /^@(A\+)?DPTR$/i,                     // @DPTR, @A+DPTR
  INDIRECT_PC: /^@A\+PC$/i,                            // @A+PC

  // Bit address patterns
  BIT_NUMERIC: /^([0-9A-F]+)H?\.([0-7])$/i,           // 20H.3, 0x80.7
  BIT_SYMBOLIC: /^([A-Z_]\w*)\.([0-7])$/i,            // PSW.0, ACC.7, P0.1
  BIT_DIRECT: /^([0-9A-F]+)H?$/i,                      // Direct bit address

  // Relative address patterns
  RELATIVE: /^([+\-]?\d+)$/,                           // +10, -5, 127

  // Absolute address patterns  
  ABSOLUTE_11BIT: /^(0x)?([0-9A-F]{1,3})H?$/i,        // Up to 3 hex digits
  ABSOLUTE_16BIT: /^(0x)?([0-9A-F]{1,4})H?$/i,        // Up to 4 hex digits

  // Port pin patterns
  PORT_PIN: /^P([0-3])\.([0-7])$/i                     // P0.0, P1.7, etc.
} as const;

/**
 * 8051 Special Function Register (SFR) addresses
 */
const SFR_ADDRESSES: Record<string, number> = {
  // Port registers
  P0: 0x80, P1: 0x90, P2: 0xA0, P3: 0xB0,
  
  // Accumulator and B register
  ACC: 0xE0, A: 0xE0, B: 0xF0,
  
  // Stack pointer and data pointer
  SP: 0x81, DPL: 0x82, DPH: 0x83, DPTR: 0x82,
  
  // Program status word
  PSW: 0xD0,
  
  // Interrupt control
  IE: 0xA8, IP: 0xB8,
  
  // Timer/Counter control
  TCON: 0x88, TMOD: 0x89,
  TL0: 0x8A, TL1: 0x8B, TH0: 0x8C, TH1: 0x8D,
  
  // Serial control
  SCON: 0x98, SBUF: 0x99,
  
  // Power control
  PCON: 0x87,
  
  // Timer 2 (8052 only)
  T2CON: 0xC8, RCAP2L: 0xCA, RCAP2H: 0xCB, TL2: 0xCC, TH2: 0xCD
} as const;

/**
 * Bit-addressable SFR bit names
 */
const SFR_BIT_NAMES: Record<string, number> = {
  // PSW bits
  'PSW.0': 0xD0, 'PSW.1': 0xD1, 'PSW.2': 0xD2, 'PSW.3': 0xD3,
  'PSW.4': 0xD4, 'PSW.5': 0xD5, 'PSW.6': 0xD6, 'PSW.7': 0xD7,
  'P': 0xD0, 'F1': 0xD1, 'OV': 0xD2, 'RS0': 0xD3,
  'RS1': 0xD4, 'F0': 0xD5, 'AC': 0xD6, 'CY': 0xD7,
  
  // Accumulator bits
  'ACC.0': 0xE0, 'ACC.1': 0xE1, 'ACC.2': 0xE2, 'ACC.3': 0xE3,
  'ACC.4': 0xE4, 'ACC.5': 0xE5, 'ACC.6': 0xE6, 'ACC.7': 0xE7,
  
  // B register bits
  'B.0': 0xF0, 'B.1': 0xF1, 'B.2': 0xF2, 'B.3': 0xF3,
  'B.4': 0xF4, 'B.5': 0xF5, 'B.6': 0xF6, 'B.7': 0xF7,
  
  // Port bits
  'P0.0': 0x80, 'P0.1': 0x81, 'P0.2': 0x82, 'P0.3': 0x83,
  'P0.4': 0x84, 'P0.5': 0x85, 'P0.6': 0x86, 'P0.7': 0x87,
  'P1.0': 0x90, 'P1.1': 0x91, 'P1.2': 0x92, 'P1.3': 0x93,
  'P1.4': 0x94, 'P1.5': 0x95, 'P1.6': 0x96, 'P1.7': 0x97,
  'P2.0': 0xA0, 'P2.1': 0xA1, 'P2.2': 0xA2, 'P2.3': 0xA3,
  'P2.4': 0xA4, 'P2.5': 0xA5, 'P2.6': 0xA6, 'P2.7': 0xA7,
  'P3.0': 0xB0, 'P3.1': 0xB1, 'P3.2': 0xB2, 'P3.3': 0xB3,
  'P3.4': 0xB4, 'P3.5': 0xB5, 'P3.6': 0xB6, 'P3.7': 0xB7
} as const;

// ============================================================================
// OPERAND RESOLVER IMPLEMENTATION
// ============================================================================

/**
 * High-performance operand resolver with comprehensive validation
 */
export class OperandResolver implements IOperandResolver {
  /** Cache for resolved operands */
  private readonly resolveCache = new Map<string, ParsedOperand>();
  
  /** Statistics for performance monitoring */
  private stats = {
    resolveCount: 0,
    cacheHits: 0,
    cacheMisses: 0,
    errors: 0,
    validationCount: 0
  };

  // ==========================================================================
  // PUBLIC API
  // ==========================================================================

  /**
   * Resolve operand string to structured operand
   */
  public async resolve(context: OperandContext): Promise<OperandParseResult> {
    this.stats.resolveCount++;

    // Create cache key
    const cacheKey = `${context.text}:${context.instruction.mnemonic}:${context.position}`;
    const cached = this.resolveCache.get(cacheKey);
    
    if (cached) {
      this.stats.cacheHits++;
      return {
        operand: cached,
        warnings: []
      };
    }

    this.stats.cacheMisses++;

    try {
      const operand = await this.resolveOperandInternal(context);
      
      // Cache successful resolution
      this.resolveCache.set(cacheKey, operand);
      
      return {
        operand,
        warnings: []
      };

    } catch (error) {
      this.stats.errors++;
      
      // Create error operand
      const errorOperand: ParsedOperand = {
        raw: context.text,
        type: OperandType.IMMEDIATE_8BIT, // Default fallback
        addressingMode: AddressingMode.IMMEDIATE
      };

      return {
        operand: errorOperand,
        warnings: [{
          severity: 'error',
          code: 'OPERAND_RESOLVE_ERROR',
          message: error instanceof Error ? error.message : String(error),
          position: { line: 0, column: 0, offset: 0, length: context.text.length }
        }]
      };
    }
  }

  /**
   * Validate operand for instruction
   */
  public validate(operand: ParsedOperand, instruction: InstructionDefinition): OperandValidationResult {
    this.stats.validationCount++;

    const errors: ParseDiagnostic[] = [];
    const suggestions: string[] = [];

    // Check if operand type is supported by instruction
    if (!instruction.operandTypes.includes(operand.type)) {
      errors.push({
        severity: 'error',
        code: 'UNSUPPORTED_OPERAND_TYPE',
        message: `Operand type ${operand.type} not supported by instruction ${instruction.mnemonic}`,
        position: { line: 0, column: 0, offset: 0, length: operand.raw.length },
        suggestion: `Expected one of: ${instruction.operandTypes.join(', ')}`
      });
    }

    // Check if addressing mode is supported
    if (!instruction.addressingModes.includes(operand.addressingMode)) {
      errors.push({
        severity: 'error',
        code: 'UNSUPPORTED_ADDRESSING_MODE',
        message: `Addressing mode ${operand.addressingMode} not supported by instruction ${instruction.mnemonic}`,
        position: { line: 0, column: 0, offset: 0, length: operand.raw.length },
        suggestion: `Expected one of: ${instruction.addressingModes.join(', ')}`
      });
    }

    // Validate operand value ranges
    this.validateOperandRanges(operand, errors, suggestions);

    return {
      isValid: errors.length === 0,
      errors,
      suggestions
    };
  }

  /**
   * Get supported addressing modes
   */
  public getSupportedModes(): AddressingMode[] {
    return Object.values(AddressingMode);
  }

  /**
   * Get resolver statistics
   */
  public getStats() {
    const hitRate = this.stats.resolveCount > 0 
      ? (this.stats.cacheHits / this.stats.resolveCount) * 100 
      : 0;

    return {
      ...this.stats,
      hitRate: Math.round(hitRate * 100) / 100,
      cacheSize: this.resolveCache.size
    };
  }

  /**
   * Clear resolver cache
   */
  public clearCache(): void {
    this.resolveCache.clear();
    this.stats.cacheHits = 0;
    this.stats.cacheMisses = 0;
  }

  // ==========================================================================
  // PRIVATE IMPLEMENTATION
  // ==========================================================================

  /**
   * Internal operand resolution logic
   */
  private async resolveOperandInternal(context: OperandContext): Promise<ParsedOperand> {
    const text = context.text.trim();

    // Try each addressing mode in order of specificity
    return (
      this.tryResolveImmediate(text) ||
      this.tryResolveRegister(text) ||
      this.tryResolveIndirect(text) ||
      this.tryResolveBitAddress(text) ||
      this.tryResolveRelative(text, context) ||
      this.tryResolveDirect(text, context) ||
      this.tryResolveAbsolute(text, context) ||
      this.createUnknownOperand(text)
    );
  }

  /**
   * Try to resolve as immediate operand
   */
  private tryResolveImmediate(text: string): ParsedOperand | null {
    if (!text.startsWith('#')) {
      return null;
    }

    const value = text.substring(1);

    // Hexadecimal immediate
    let match = value.match(OPERAND_PATTERNS.IMMEDIATE_HEX);
    if (match) {
      const hexValue = parseInt(match[2], 16);
      return {
        raw: text,
        type: hexValue > 255 ? OperandType.IMMEDIATE_16BIT : OperandType.IMMEDIATE_8BIT,
        addressingMode: AddressingMode.IMMEDIATE,
        value: hexValue
      };
    }

    // Decimal immediate
    match = value.match(OPERAND_PATTERNS.IMMEDIATE_DECIMAL);
    if (match) {
      const decValue = parseInt(match[1], 10);
      return {
        raw: text,
        type: decValue > 255 ? OperandType.IMMEDIATE_16BIT : OperandType.IMMEDIATE_8BIT,
        addressingMode: AddressingMode.IMMEDIATE,
        value: decValue
      };
    }

    // Binary immediate
    match = value.match(OPERAND_PATTERNS.IMMEDIATE_BINARY);
    if (match) {
      const binValue = parseInt(match[1], 2);
      return {
        raw: text,
        type: binValue > 255 ? OperandType.IMMEDIATE_16BIT : OperandType.IMMEDIATE_8BIT,
        addressingMode: AddressingMode.IMMEDIATE,
        value: binValue
      };
    }

    // Character immediate
    match = value.match(OPERAND_PATTERNS.IMMEDIATE_CHAR);
    if (match) {
      const charValue = match[1].charCodeAt(0);
      return {
        raw: text,
        type: OperandType.IMMEDIATE_8BIT,
        addressingMode: AddressingMode.IMMEDIATE,
        value: charValue
      };
    }

    return null;
  }

  /**
   * Try to resolve as register operand
   */
  private tryResolveRegister(text: string): ParsedOperand | null {
    const upperText = text.toUpperCase();

    // 8-bit registers
    if (OPERAND_PATTERNS.REGISTER_8BIT.test(upperText)) {
      let operandType: OperandType;
      
      if (upperText === 'A') {
        operandType = OperandType.ACCUMULATOR;
      } else if (upperText === 'B') {
        operandType = OperandType.REGISTER_B;
      } else if (upperText.match(/^R[0-7]$/)) {
        operandType = OperandType.REGISTER_R0_R7;
      } else {
        return null;
      }

      return {
        raw: text,
        type: operandType,
        addressingMode: AddressingMode.REGISTER,
        register: upperText
      };
    }

    // 16-bit registers
    if (OPERAND_PATTERNS.REGISTER_16BIT.test(upperText)) {
      return {
        raw: text,
        type: OperandType.DPTR,
        addressingMode: AddressingMode.REGISTER,
        register: 'DPTR'
      };
    }

    // Special register combinations
    if (OPERAND_PATTERNS.REGISTER_AB.test(upperText)) {
      return {
        raw: text,
        type: OperandType.REGISTER_R0_R7, // Placeholder type
        addressingMode: AddressingMode.REGISTER,
        register: 'AB'
      };
    }

    return null;
  }

  /**
   * Try to resolve as indirect operand
   */
  private tryResolveIndirect(text: string): ParsedOperand | null {
    const upperText = text.toUpperCase();

    if (OPERAND_PATTERNS.INDIRECT_R0.test(upperText)) {
      return {
        raw: text,
        type: OperandType.INDIRECT_R0,
        addressingMode: AddressingMode.INDIRECT,
        register: 'R0'
      };
    }

    if (OPERAND_PATTERNS.INDIRECT_R1.test(upperText)) {
      return {
        raw: text,
        type: OperandType.INDIRECT_R1,
        addressingMode: AddressingMode.INDIRECT,
        register: 'R1'
      };
    }

    if (OPERAND_PATTERNS.INDIRECT_DPTR.test(upperText)) {
      return {
        raw: text,
        type: OperandType.INDIRECT_DPTR,
        addressingMode: AddressingMode.INDEXED,
        register: 'DPTR'
      };
    }

    if (OPERAND_PATTERNS.INDIRECT_PC.test(upperText)) {
      return {
        raw: text,
        type: OperandType.INDIRECT_PC,
        addressingMode: AddressingMode.INDEXED,
        register: 'PC'
      };
    }

    return null;
  }

  /**
   * Try to resolve as bit address operand
   */
  private tryResolveBitAddress(text: string): ParsedOperand | null {
    const upperText = text.toUpperCase();

    // Symbolic bit address (PSW.0, P0.1, etc.)
    if (SFR_BIT_NAMES[upperText] !== undefined) {
      return {
        raw: text,
        type: OperandType.BIT_ADDRESS,
        addressingMode: AddressingMode.BIT_ADDRESS,
        address: SFR_BIT_NAMES[upperText],
        bitPosition: SFR_BIT_NAMES[upperText] & 0x07
      };
    }

    // Numeric bit address (20H.3, 0x80.7)
    let match = text.match(OPERAND_PATTERNS.BIT_NUMERIC);
    if (match) {
      const byteAddr = parseInt(match[1], 16);
      const bitPos = parseInt(match[2], 10);
      const bitAddr = (byteAddr << 3) | bitPos;
      
      return {
        raw: text,
        type: OperandType.BIT_ADDRESS,
        addressingMode: AddressingMode.BIT_ADDRESS,
        address: bitAddr,
        bitPosition: bitPos
      };
    }

    // Port pin address (P0.1, P1.7)
    match = text.match(OPERAND_PATTERNS.PORT_PIN);
    if (match) {
      const port = parseInt(match[1], 10);
      const pin = parseInt(match[2], 10);
      const bitAddr = 0x80 + (port << 4) + pin; // Simplified calculation
      
      return {
        raw: text,
        type: OperandType.PORT_PIN,
        addressingMode: AddressingMode.BIT_ADDRESS,
        address: bitAddr,
        bitPosition: pin
      };
    }

    // Direct bit address (single number)
    match = text.match(OPERAND_PATTERNS.BIT_DIRECT);
    if (match) {
      const bitAddr = parseInt(match[1], 16);
      if (bitAddr >= 0x00 && bitAddr <= 0xFF) {
        return {
          raw: text,
          type: OperandType.BIT_ADDRESS,
          addressingMode: AddressingMode.BIT_ADDRESS,
          address: bitAddr,
          bitPosition: bitAddr & 0x07
        };
      }
    }

    return null;
  }

  /**
   * Try to resolve as relative address operand
   */
  private tryResolveRelative(text: string, context: OperandContext): ParsedOperand | null {
    const match = text.match(OPERAND_PATTERNS.RELATIVE);
    if (match) {
      const offset = parseInt(match[1], 10);
      
      // Validate range for 8-bit signed relative addressing
      if (offset >= -128 && offset <= 127) {
        return {
          raw: text,
          type: OperandType.RELATIVE_8BIT,
          addressingMode: AddressingMode.RELATIVE,
          value: offset
        };
      }
    }

    return null;
  }

  /**
   * Try to resolve as direct address operand
   */
  private tryResolveDirect(text: string, context: OperandContext): ParsedOperand | null {
    // Check SFR names first
    const upperText = text.toUpperCase();
    if (SFR_ADDRESSES[upperText] !== undefined) {
      return {
        raw: text,
        type: OperandType.DIRECT_8BIT,
        addressingMode: AddressingMode.DIRECT,
        address: SFR_ADDRESSES[upperText]
      };
    }

    // Try numeric formats
    let match = text.match(OPERAND_PATTERNS.DIRECT_HEX);
    if (match) {
      const address = parseInt(match[2], 16);
      if (address >= 0 && address <= 255) {
        return {
          raw: text,
          type: OperandType.DIRECT_8BIT,
          addressingMode: AddressingMode.DIRECT,
          address
        };
      }
    }

    match = text.match(OPERAND_PATTERNS.DIRECT_DECIMAL);
    if (match) {
      const address = parseInt(match[1], 10);
      if (address >= 0 && address <= 255) {
        return {
          raw: text,
          type: OperandType.DIRECT_8BIT,
          addressingMode: AddressingMode.DIRECT,
          address
        };
      }
    }

    // Try symbol resolution
    if (OPERAND_PATTERNS.DIRECT_SYMBOL.test(text) && context.symbols.has(text)) {
      const address = context.symbols.get(text)!;
      return {
        raw: text,
        type: OperandType.DIRECT_8BIT,
        addressingMode: AddressingMode.DIRECT,
        address
      };
    }

    return null;
  }

  /**
   * Try to resolve as absolute address operand
   */
  private tryResolveAbsolute(text: string, context: OperandContext): ParsedOperand | null {
    // 11-bit address
    let match = text.match(OPERAND_PATTERNS.ABSOLUTE_11BIT);
    if (match) {
      const address = parseInt(match[2], 16);
      if (address >= 0 && address <= 0x7FF) {
        return {
          raw: text,
          type: OperandType.ADDRESS_11BIT,
          addressingMode: AddressingMode.ABSOLUTE,
          address
        };
      }
    }

    // 16-bit address
    match = text.match(OPERAND_PATTERNS.ABSOLUTE_16BIT);
    if (match) {
      const address = parseInt(match[2], 16);
      if (address >= 0 && address <= 0xFFFF) {
        return {
          raw: text,
          type: OperandType.ADDRESS_16BIT,
          addressingMode: AddressingMode.ABSOLUTE,
          address
        };
      }
    }

    // Symbol resolution for addresses
    if (OPERAND_PATTERNS.DIRECT_SYMBOL.test(text) && context.symbols.has(text)) {
      const address = context.symbols.get(text)!;
      const type = address <= 0x7FF ? OperandType.ADDRESS_11BIT : OperandType.ADDRESS_16BIT;
      return {
        raw: text,
        type,
        addressingMode: AddressingMode.ABSOLUTE,
        address
      };
    }

    return null;
  }

  /**
   * Create unknown operand (fallback)
   */
  private createUnknownOperand(text: string): ParsedOperand {
    return {
      raw: text,
      type: OperandType.IMMEDIATE_8BIT, // Safe fallback
      addressingMode: AddressingMode.IMMEDIATE,
      value: 0
    };
  }

  /**
   * Validate operand value ranges
   */
  private validateOperandRanges(
    operand: ParsedOperand,
    errors: ParseDiagnostic[],
    suggestions: string[]
  ): void {
    switch (operand.type) {
      case OperandType.IMMEDIATE_8BIT:
        if (operand.value !== undefined && (operand.value < 0 || operand.value > 255)) {
          errors.push({
            severity: 'error',
            code: 'VALUE_OUT_OF_RANGE',
            message: `8-bit immediate value ${operand.value} out of range (0-255)`,
            position: { line: 0, column: 0, offset: 0, length: operand.raw.length }
          });
          suggestions.push(`Use value between 0 and 255`);
        }
        break;

      case OperandType.IMMEDIATE_16BIT:
        if (operand.value !== undefined && (operand.value < 0 || operand.value > 65535)) {
          errors.push({
            severity: 'error',
            code: 'VALUE_OUT_OF_RANGE',
            message: `16-bit immediate value ${operand.value} out of range (0-65535)`,
            position: { line: 0, column: 0, offset: 0, length: operand.raw.length }
          });
          suggestions.push(`Use value between 0 and 65535`);
        }
        break;

      case OperandType.DIRECT_8BIT:
        if (operand.address !== undefined && (operand.address < 0 || operand.address > 255)) {
          errors.push({
            severity: 'error',
            code: 'ADDRESS_OUT_OF_RANGE',
            message: `Direct address ${operand.address} out of range (0-255)`,
            position: { line: 0, column: 0, offset: 0, length: operand.raw.length }
          });
          suggestions.push(`Use address between 0 and 255`);
        }
        break;

      case OperandType.RELATIVE_8BIT:
        if (operand.value !== undefined && (operand.value < -128 || operand.value > 127)) {
          errors.push({
            severity: 'error',
            code: 'OFFSET_OUT_OF_RANGE',
            message: `Relative offset ${operand.value} out of range (-128 to +127)`,
            position: { line: 0, column: 0, offset: 0, length: operand.raw.length }
          });
          suggestions.push(`Use offset between -128 and +127`);
        }
        break;
    }
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Create a new operand resolver instance
 */
export function createOperandResolver(): OperandResolver {
  return new OperandResolver();
}

/**
 * Quick operand type detection (for performance-critical paths)
 */
export function detectOperandType(text: string): OperandType {
  const trimmed = text.trim();

  if (trimmed.startsWith('#')) return OperandType.IMMEDIATE_8BIT;
  if (trimmed.startsWith('@')) return OperandType.INDIRECT_R0;
  if (/^[ABCR][0-7]?$/i.test(trimmed)) return OperandType.REGISTER_R0_R7;
  if (/^DPTR$/i.test(trimmed)) return OperandType.DPTR;
  if (/\./.test(trimmed)) return OperandType.BIT_ADDRESS;
  if (/^[+\-]?\d+$/.test(trimmed)) return OperandType.RELATIVE_8BIT;
  
  return OperandType.DIRECT_8BIT; // Default fallback
}

/**
 * Check if operand is a valid register name
 */
export function isRegisterName(text: string): boolean {
  const upperText = text.toUpperCase();
  return (
    /^[AR][0-7]?$/.test(upperText) ||
    upperText === 'B' ||
    upperText === 'DPTR'
  );
}

/**
 * Get all known SFR names
 */
export function getSfrNames(): string[] {
  return Object.keys(SFR_ADDRESSES);
}

/**
 * Get all known bit address names
 */
export function getBitAddressNames(): string[] {
  return Object.keys(SFR_BIT_NAMES);
}

// Export the main resolver class and utilities
export default OperandResolver;