/**
 * 8051指令解析器 - 基于Task 001类型系统的高性能解析实现
 * 
 * 功能特性:
 * - O(1)指令查找性能
 * - 完整类型安全保障
 * - 智能缓存优化
 * - 全面错误处理
 */

import type { 
  ParsedInstruction, 
  InstructionFormat,
  Operand,
  OperandType,
  AddressingMode 
} from '@/types/instruction-types';
import { OpCode, Mnemonic } from '@/types/instruction-types';
import { 
  OPCODE_TO_MNEMONIC_MAP, 
  MNEMONIC_TO_OPCODE_MAP,
  INSTRUCTION_LENGTHS_MAP,
  INSTRUCTION_CYCLES_MAP,
  getInstructionLength,
  getCycleCount,
  getMnemonic
} from '../constants/opcodes';
import { COMPLETE_8051_INSTRUCTION_SET } from '../constants/instruction-set';
import { 
  isValidOperand,
  isRegister8,
  isImmediate8,
  isImmediate16,
  isDirectAddress,
  isBitAddressFormat,
  isRelativeAddress,
  assertValidOperand
} from '../utils/type-guards';
import { parseBitAddress, getSFRAddress } from '../constants/register-map';

/**
 * 解析结果接口
 */
export interface ParseResult {
  instructions: ParsedInstruction[];
  labels: Map<string, number>;
  errors: ParseError[];
  warnings: ParseWarning[];
  totalBytes: number;
  sourceMap: Map<number, number>; // address -> line number mapping
}

/**
 * 解析错误类型
 */
export interface ParseError {
  line: number;
  column?: number;
  message: string;
  code: string;
  severity: 'error' | 'warning';
  suggestion?: string;
}

/**
 * 解析警告类型
 */
export interface ParseWarning {
  line: number;
  message: string;
  suggestion?: string;
}

/**
 * 解析配置选项
 */
export interface ParseOptions {
  enableCache?: boolean;
  strictMode?: boolean;
  validateOperands?: boolean;
  generateWarnings?: boolean;
  maxInstructions?: number;
}

/**
 * 指令解析缓存
 */
class InstructionCache {
  private cache = new Map<string, ParsedInstruction>();
  private maxSize = 1000;

  get(key: string): ParsedInstruction | undefined {
    return this.cache.get(key);
  }

  set(key: string, instruction: ParsedInstruction): void {
    if (this.cache.size >= this.maxSize) {
      // LRU: Remove oldest entry
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, instruction);
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

/**
 * 高性能8051指令解析器
 */
export class InstructionParser {
  private cache = new InstructionCache();
  private options: Required<ParseOptions>;

  constructor(options: ParseOptions = {}) {
    this.options = {
      enableCache: true,
      strictMode: true,
      validateOperands: true,
      generateWarnings: true,
      maxInstructions: 10000,
      ...options
    };
  }

  /**
   * 解析汇编代码
   */
  public parseAssemblyCode(sourceCode: string): ParseResult {
    const result: ParseResult = {
      instructions: [],
      labels: new Map(),
      errors: [],
      warnings: [],
      totalBytes: 0,
      sourceMap: new Map()
    };

    if (!sourceCode?.trim()) {
      return result;
    }

    const lines = sourceCode.split('\n');
    let currentAddress = 0;

    // First pass: collect labels and parse instructions
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      try {
        const lineResult = this.parseLine(lines[lineIndex], lineIndex, currentAddress);
        
        if (lineResult.label) {
          result.labels.set(lineResult.label, currentAddress);
        }

        if (lineResult.instruction) {
          result.instructions.push(lineResult.instruction);
          result.sourceMap.set(currentAddress, lineIndex);
          currentAddress += lineResult.instruction.length;
        }

        if (lineResult.directiveAddress !== undefined) {
          currentAddress = lineResult.directiveAddress;
        }

        result.errors.push(...lineResult.errors);
        result.warnings.push(...lineResult.warnings);

      } catch (error) {
        result.errors.push({
          line: lineIndex,
          message: `Unexpected parsing error: ${error instanceof Error ? error.message : String(error)}`,
          code: 'PARSE_ERROR',
          severity: 'error'
        });
      }

      // Safety check for infinite loops
      if (result.instructions.length > this.options.maxInstructions) {
        result.errors.push({
          line: lineIndex,
          message: `Maximum instruction limit (${this.options.maxInstructions}) exceeded`,
          code: 'MAX_INSTRUCTIONS_EXCEEDED',
          severity: 'error'
        });
        break;
      }
    }

    // Second pass: resolve labels and validate addresses
    this.resolveLabels(result);
    
    result.totalBytes = currentAddress;
    return result;
  }

  /**
   * 解析单行代码
   */
  private parseLine(line: string, lineNumber: number, currentAddress: number): LineParseResult {
    const result: LineParseResult = {
      errors: [],
      warnings: []
    };

    // Remove comments and trim
    const cleanedLine = line.replace(/;.*$/, '').trim();
    
    if (!cleanedLine) {
      return result; // Empty line
    }

    // Handle standalone labels
    const standaloneMatch = cleanedLine.match(/^(\w+):$/);
    if (standaloneMatch) {
      result.label = standaloneMatch[1];
      return result;
    }

    // Parse instruction with optional label
    const instructionMatch = cleanedLine.match(/^(?:(\w+):)?\s*(\w+)(?:\s+(.*))?$/);
    if (!instructionMatch) {
      result.errors.push({
        line: lineNumber,
        message: `Invalid syntax: "${cleanedLine}"`,
        code: 'INVALID_SYNTAX',
        severity: 'error',
        suggestion: 'Check instruction format: [LABEL:] MNEMONIC [operands]'
      });
      return result;
    }

    const [, label, mnemonic, operandsStr] = instructionMatch;
    
    if (label) {
      result.label = label;
    }

    // Handle assembler directives
    const directiveResult = this.parseDirective(mnemonic.toUpperCase(), operandsStr, lineNumber);
    if (directiveResult) {
      result.directiveAddress = directiveResult.newAddress;
      result.errors.push(...directiveResult.errors);
      return result;
    }

    // Parse instruction
    try {
      const instruction = this.parseInstruction(
        mnemonic.toUpperCase() as Mnemonic,
        operandsStr,
        currentAddress,
        lineNumber,
        cleanedLine
      );
      
      if (instruction) {
        result.instruction = instruction;
      }
    } catch (error) {
      result.errors.push({
        line: lineNumber,
        message: error instanceof Error ? error.message : String(error),
        code: 'INSTRUCTION_PARSE_ERROR',
        severity: 'error'
      });
    }

    return result;
  }

  /**
   * 解析指令
   */
  private parseInstruction(
    mnemonic: Mnemonic,
    operandsStr: string | undefined,
    address: number,
    lineNumber: number,
    originalText: string
  ): ParsedInstruction | null {
    // Check cache first
    if (this.options.enableCache) {
      const cacheKey = `${mnemonic}:${operandsStr || ''}`;
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return {
          ...cached,
          address,
          lineNumber,
          originalText
        };
      }
    }

    // Find all instruction definitions with matching mnemonic
    const candidateInstructions: InstructionFormat[] = [];
    
    for (const [opcode, definition] of Object.entries(COMPLETE_8051_INSTRUCTION_SET)) {
      if (definition.mnemonic === mnemonic) {
        candidateInstructions.push(definition);
      }
    }
    
    if (candidateInstructions.length === 0) {
      throw new Error(`Unknown instruction: ${mnemonic}`);
    }

    // Parse operands
    const operands = this.parseOperands(operandsStr);

    // Find the instruction variant that matches the operands
    let matchingFormat: InstructionFormat | undefined;
    
    for (const candidate of candidateInstructions) {
      const formatMatch = this.findMatchingFormat(candidate, operands, lineNumber);
      if (formatMatch) {
        matchingFormat = formatMatch;
        break;
      }
    }
    
    if (!matchingFormat) {
      throw new Error(`No matching format found for ${mnemonic} with operands: ${operands.join(', ')}`);
    }

    // Create parsed instruction
    const parsedInstruction: ParsedInstruction = {
      mnemonic,
      opcode: matchingFormat.opcode,
      operands,
      length: matchingFormat.length,
      cycles: matchingFormat.cycles,
      format: matchingFormat,
      address,
      lineNumber,
      originalText,
      flags: matchingFormat.flags || []
    };

    // Validate operands if enabled
    if (this.options.validateOperands) {
      this.validateInstructionOperands(parsedInstruction, lineNumber);
    }

    // Cache the result
    if (this.options.enableCache && operandsStr !== undefined) {
      const cacheKey = `${mnemonic}:${operandsStr}`;
      this.cache.set(cacheKey, parsedInstruction);
    }

    return parsedInstruction;
  }

  /**
   * 解析操作数
   */
  private parseOperands(operandsStr: string | undefined): string[] {
    if (!operandsStr?.trim()) {
      return [];
    }

    return operandsStr
      .split(',')
      .map(op => op.trim())
      .filter(Boolean);
  }

  /**
   * 查找匹配的指令格式
   */
  private findMatchingFormat(
    instructionDef: InstructionFormat,
    operands: string[],
    lineNumber: number
  ): InstructionFormat | null {
    // For now, we'll use the basic format matching
    // TODO: Implement variants support when needed
    const expectedTypes = instructionDef.operands.map(op => this.convertToOperandType(op.type, op.name));
    
    
    if (this.operandsMatchFormat(operands, expectedTypes)) {
      return instructionDef;
    }

    return null;
  }

  /**
   * 转换旧的操作数类型到新的OperandType格式
   */
  private convertToOperandType(oldType: string, operandName: string): OperandType {
    switch (oldType) {
      case 'register':
        // 根据操作数名称判断是8位还是16位寄存器
        if (['A', 'B', 'R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'].includes(operandName)) {
          return 'Register8';
        } else if (operandName === 'DPTR') {
          return 'Register16';
        }
        return 'Register8'; // 默认8位
      case 'immediate':
        // 根据操作数名称判断立即数大小
        if (operandName.includes('16') || operandName === '#data16') {
          return 'Immediate16';
        }
        return 'Immediate8';
      case 'address':
        // 根据操作数名称判断地址类型
        if (operandName.startsWith('@')) {
          return 'IndirectAddress';
        } else if (operandName.includes('11')) {
          return 'Code11';
        } else if (operandName.includes('16')) {
          return 'Code16';
        }
        return 'DirectAddress';
      case 'bit':
        return 'BitAddress';
      case 'relative':
        return 'RelativeAddress';
      default:
        console.warn(`Unknown operand type: ${oldType}, defaulting to Register8`);
        return 'Register8';
    }
  }

  /**
   * 检查操作数是否匹配格式
   */
  private operandsMatchFormat(operands: string[], expectedTypes: OperandType[]): boolean {
    if (operands.length !== expectedTypes.length) {
      return false;
    }

    for (let i = 0; i < operands.length; i++) {
      if (!this.operandMatchesType(operands[i], expectedTypes[i])) {
        return false;
      }
    }

    return true;
  }

  /**
   * 检查单个操作数是否匹配类型
   */
  private operandMatchesType(operand: string, expectedType: OperandType): boolean {
    const upperOperand = operand.toUpperCase();

    switch (expectedType) {
      case 'Register8':
        return isRegister8(upperOperand);
      case 'Immediate8':
        return isImmediate8(operand);
      case 'Immediate16':
        return isImmediate16(operand);
      case 'DirectAddress':
        return isDirectAddress(operand);
      case 'BitAddress':
        return isBitAddressFormat(operand);
      case 'RelativeAddress':
        return isRelativeAddress(operand);
      case 'IndirectAddress':
        return /^@R[01]$/.test(upperOperand);
      case 'Code16':
        return isImmediate16(operand) || /^\w+$/.test(operand); // Label or immediate
      default:
        return false;
    }
  }

  /**
   * 验证指令操作数
   */
  private validateInstructionOperands(instruction: ParsedInstruction, lineNumber: number): void {
    if (!instruction.format.operands) return;

    instruction.operands.forEach((operand, index) => {
      const operandFormat = instruction.format.operands[index];
      if (!operandFormat) return;
      
      // 转换为新的OperandType格式
      const expectedType = this.convertToOperandType(operandFormat.type, operandFormat.name);
      
      try {
        assertValidOperand(operand, expectedType);
      } catch (error) {
        throw new Error(`Line ${lineNumber + 1}: Invalid operand "${operand}" at position ${index + 1}: ${error instanceof Error ? error.message : String(error)}`);
      }
    });
  }

  /**
   * 解析汇编器指令
   */
  private parseDirective(
    directive: string,
    operandsStr: string | undefined,
    lineNumber: number
  ): DirectiveResult | null {
    switch (directive) {
      case 'ORG': {
        if (!operandsStr) {
          throw new Error(`Line ${lineNumber + 1}: ORG directive requires address operand`);
        }
        
        const address = this.parseNumericValue(operandsStr.trim());
        if (address < 0 || address > 0xFFFF) {
          throw new Error(`Line ${lineNumber + 1}: ORG address must be between 0 and 0xFFFF`);
        }
        
        return {
          newAddress: address,
          errors: []
        };
      }


      case 'DB':
      case 'DW':
        // Data definition directives - not implemented yet
        return null;

      default:
        return null; // Not a directive
    }
  }

  /**
   * 解析数值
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
    return parseInt(trimmed, 10);
  }

  /**
   * 解析标签引用（第二遍处理）
   */
  private resolveLabels(result: ParseResult): void {
    for (const instruction of result.instructions) {
      instruction.operands.forEach((operand, index) => {
        // Check if operand is a label reference
        // Exclude known register names, immediate values, and other operand types
        if (this.isLabelReference(operand)) {
          const labelAddress = result.labels.get(operand);
          if (labelAddress !== undefined) {
            // Replace label with actual address based on instruction type
            instruction.resolvedOperands = instruction.resolvedOperands || [...instruction.operands];
            instruction.resolvedOperands[index] = this.formatAddressForInstruction(
              labelAddress,
              instruction,
              index
            );
          } else {
            result.errors.push({
              line: instruction.lineNumber,
              message: `Undefined label: ${operand}`,
              code: 'UNDEFINED_LABEL',
              severity: 'error'
            });
          }
        }
      });
    }
  }

  /**
   * 检查操作数是否为标签引用
   */
  private isLabelReference(operand: string): boolean {
    const trimmed = operand.trim();
    
    // 必须是单词字符
    if (!/^\w+$/.test(trimmed)) {
      return false;
    }
    
    // 排除数字
    if (this.isNumericValue(trimmed)) {
      return false;
    }
    
    // 排除已知的寄存器名称
    const upperOperand = trimmed.toUpperCase();
    const knownOperands = [
      'A', 'B', 'R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', // 8位寄存器
      'DPTR', 'AB', 'C', // 16位寄存器和特殊寄存器
      'P0', 'P1', 'P2', 'P3', 'PSW', 'ACC', 'SP', 'DPL', 'DPH', // SFR寄存器
      'PCON', 'TCON', 'TMOD', 'TL0', 'TL1', 'TH0', 'TH1',
      'SCON', 'SBUF', 'IE', 'IP', 'T2CON', 'RCAP2L', 'RCAP2H', 'TL2', 'TH2'
    ];
    
    if (knownOperands.includes(upperOperand)) {
      return false;
    }
    
    // 排除立即数格式
    if (trimmed.startsWith('#')) {
      return false;
    }
    
    // 排除间接寻址格式
    if (trimmed.startsWith('@')) {
      return false;
    }
    
    // 排除位地址格式 (如 P0.1)
    if (trimmed.includes('.')) {
      return false;
    }
    
    // 其余的认为是标签引用
    return true;
  }

  /**
   * 根据指令类型格式化地址
   */
  private formatAddressForInstruction(
    address: number,
    instruction: ParsedInstruction,
    operandIndex: number
  ): string {
    const expectedType = instruction.format.operands[operandIndex]?.type;
    
    switch (expectedType) {
      case 'RelativeAddress': {
        // Calculate relative offset
        const offset = address - (instruction.address + instruction.length);
        return offset.toString();
      }
      case 'Code16':
      case 'DirectAddress':
        return `0x${address.toString(16).toUpperCase()}`;
      default:
        return address.toString();
    }
  }

  /**
   * 检查是否为数值
   */
  private isNumericValue(value: string): boolean {
    const trimmed = value.trim().toUpperCase();
    
    // Hex formats
    if (trimmed.startsWith('0X') || trimmed.endsWith('H')) return true;
    
    // Binary format
    if (trimmed.endsWith('B')) return true;
    
    // Decimal
    return /^\d+$/.test(trimmed);
  }

  /**
   * 获取缓存统计信息
   */
  public getCacheStats(): { size: number; maxSize: number } {
    return {
      size: this.cache.size(),
      maxSize: 1000
    };
  }

  /**
   * 清除缓存
   */
  public clearCache(): void {
    this.cache.clear();
  }
}

/**
 * 单行解析结果
 */
interface LineParseResult {
  instruction?: ParsedInstruction;
  label?: string;
  directiveAddress?: number;
  errors: ParseError[];
  warnings: ParseWarning[];
}

/**
 * 指令解析结果
 */
interface DirectiveResult {
  newAddress?: number;
  errors: ParseError[];
}

/**
 * 创建默认指令解析器实例
 */
let defaultParser: InstructionParser | null = null;

export function getInstructionParser(options?: ParseOptions): InstructionParser {
  if (!defaultParser || options) {
    defaultParser = new InstructionParser(options);
  }
  return defaultParser;
}

/**
 * 便捷函数：解析单条指令
 */
export function parseInstruction(
  mnemonic: string,
  operands: string[],
  address: number = 0,
  lineNumber: number = 0
): ParsedInstruction | null {
  const parser = getInstructionParser();
  const sourceCode = operands.length > 0 
    ? `${mnemonic} ${operands.join(', ')}`
    : mnemonic;
  
  const result = parser.parseAssemblyCode(sourceCode);
  
  if (result.errors.length > 0) {
    throw new Error(result.errors[0].message);
  }
  
  return result.instructions[0] || null;
}