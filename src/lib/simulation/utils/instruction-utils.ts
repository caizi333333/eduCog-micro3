/**
 * 8051指令执行工具函数
 * 
 * 提供高性能的指令解析、验证和执行工具
 * 与新的指令集定义系统集成
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import { 
  OpCode, 
  Mnemonic, 
  InstructionFormat,
  Operand,
  ParsedInstruction
} from '../../../types/instruction-types';

import { 
  Register8, 
  Register16, 
  MemoryAddress, 
  BitAddress,
  CycleCount,
  InstructionLength,
  AddressingMode,
  InstructionCategory
} from '../../../types/cpu-types';

import { 
  getMnemonic,
  getInstructionLength,
  getCycleCount,
  isValidOpCode,
  isJumpInstruction,
  isArithmeticInstruction,
  isLogicalInstruction,
  isBitInstruction,
  isDataTransferInstruction
} from '../constants/opcodes';

import { 
  getInstructionDef,
  getAllDefinedOpCodes 
} from '../constants/instruction-set';

import {
  getSFRName,
  getSFRAddress,
  isSFRAddress,
  isBitAddressable,
  parseBitAddress,
  bitAddressToByteInfo
} from '../constants/register-map';

// ============================================================================
// 指令解析工具
// ============================================================================

/** 
 * 高性能指令解析器
 * 将原始操作码和操作数解析为结构化指令对象
 */
export class InstructionParser {
  private static instance: InstructionParser;
  private readonly instructionCache = new Map<string, ParsedInstruction>();
  
  private constructor() {}
  
  static getInstance(): InstructionParser {
    if (!InstructionParser.instance) {
      InstructionParser.instance = new InstructionParser();
    }
    return InstructionParser.instance;
  }
  
  /**
   * 解析指令字节流为结构化指令
   * @param bytes 指令字节数组
   * @param pc 当前程序计数器
   * @returns 解析结果或null
   */
  parseInstruction(bytes: Uint8Array, pc: Register16): ParsedInstruction | null {
    if (bytes.length === 0) return null;
    
    const opcode = bytes[0] as OpCode;
    if (!isValidOpCode(opcode)) return null;
    
    // 构建缓存键
    const cacheKey = Array.from(bytes.slice(0, 3)).join(',');
    if (this.instructionCache.has(cacheKey)) {
      return this.instructionCache.get(cacheKey)!;
    }
    
    const mnemonic = getMnemonic(opcode)!;
    const length = getInstructionLength(opcode);
    const cycles = getCycleCount(opcode);
    
    // 确保有足够的字节来解析完整指令
    if (bytes.length < length) return null;
    
    const operands = this.parseOperands(opcode, bytes.slice(1, length));
    const instruction: ParsedInstruction = {
      opcode,
      mnemonic,
      operands,
      length,
      addressingMode: this.getAddressingMode(opcode, operands),
      category: this.getInstructionCategory(opcode),
      cycleCount: cycles,
      affectedFlags: this.getAffectedFlags(opcode),
      description: this.getInstructionDescription(opcode, operands)
    };
    
    // 缓存解析结果
    this.instructionCache.set(cacheKey, instruction);
    return instruction;
  }
  
  /**
   * 解析操作数
   * @param opcode 操作码
   * @param operandBytes 操作数字节
   * @returns 操作数数组
   */
  private parseOperands(opcode: OpCode, operandBytes: Uint8Array): readonly Operand[] {
    const operands: Operand[] = [];
    const instrDef = getInstructionDef(opcode);
    
    if (!instrDef || instrDef.operands.length === 0) {
      return operands;
    }
    
    let byteIndex = 0;
    for (const operandFormat of instrDef.operands) {
      if (byteIndex >= operandBytes.length) break;
      
      const operand: Operand = {
        type: operandFormat.type as 'register' | 'immediate' | 'address' | 'bit',
        value: this.extractOperandValue(operandFormat, operandBytes, byteIndex),
        size: operandFormat.size as 1 | 2
      };
      
      operands.push(operand);
      byteIndex += operandFormat.size;
    }
    
    return operands;
  }
  
  /**
   * 提取操作数值
   * @param format 操作数格式
   * @param bytes 字节数据
   * @param index 起始索引
   * @returns 操作数值
   */
  private extractOperandValue(
    format: { type: string; size: number },
    bytes: Uint8Array, 
    index: number
  ): number {
    if (format.size === 1) {
      return bytes[index] || 0;
    } else if (format.size === 2) {
      // 8051使用大端序存储16位数据
      const high = bytes[index] || 0;
      const low = bytes[index + 1] || 0;
      return (high << 8) | low;
    }
    return 0;
  }
  
  /**
   * 获取寻址模式
   * @param opcode 操作码
   * @param operands 操作数
   * @returns 寻址模式
   */
  private getAddressingMode(opcode: OpCode, operands: readonly Operand[]): AddressingMode {
    // 基于操作码和操作数特征推断寻址模式
    const instrDef = getInstructionDef(opcode);
    return instrDef?.addressingMode || AddressingMode.REGISTER;
  }
  
  /**
   * 获取指令分类
   * @param opcode 操作码
   * @returns 指令分类
   */
  private getInstructionCategory(opcode: OpCode): InstructionCategory {
    if (isJumpInstruction(opcode)) return InstructionCategory.PROGRAM_CONTROL;
    if (isArithmeticInstruction(opcode)) return InstructionCategory.ARITHMETIC;
    if (isLogicalInstruction(opcode)) return InstructionCategory.LOGICAL;
    if (isBitInstruction(opcode)) return InstructionCategory.BIT_OPERATIONS;
    if (isDataTransferInstruction(opcode)) return InstructionCategory.DATA_TRANSFER;
    return InstructionCategory.SPECIAL;
  }
  
  /**
   * 获取受影响的标志位
   * @param opcode 操作码
   * @returns 标志位列表
   */
  private getAffectedFlags(opcode: OpCode): readonly string[] {
    // 根据指令类型返回可能受影响的标志位
    if (isArithmeticInstruction(opcode)) {
      return ['CY', 'AC', 'OV', 'P'];
    }
    if (isLogicalInstruction(opcode)) {
      return ['P'];
    }
    return [];
  }
  
  /**
   * 获取指令描述
   * @param opcode 操作码
   * @param operands 操作数
   * @returns 描述文本
   */
  private getInstructionDescription(opcode: OpCode, operands: readonly Operand[]): string {
    const instrDef = getInstructionDef(opcode);
    return instrDef?.description || `未知指令 0x${opcode.toString(16).toUpperCase()}`;
  }
  
  /**
   * 清空解析缓存
   */
  clearCache(): void {
    this.instructionCache.clear();
  }
  
  /**
   * 获取缓存统计信息
   */
  getCacheStats() {
    return {
      size: this.instructionCache.size,
      maxSize: 1000 // 缓存大小限制
    };
  }
}

// ============================================================================
// 操作数验证工具
// ============================================================================

/** 操作数验证器 */
export class OperandValidator {
  /**
   * 验证立即数操作数
   * @param value 立即数值
   * @param size 大小(字节)
   * @returns 验证结果
   */
  static validateImmediate(value: number, size: 1 | 2): { valid: boolean; error?: string } {
    if (size === 1) {
      if (value < 0 || value > 0xFF) {
        return { valid: false, error: `8位立即数超出范围: ${value}` };
      }
    } else if (size === 2) {
      if (value < 0 || value > 0xFFFF) {
        return { valid: false, error: `16位立即数超出范围: ${value}` };
      }
    }
    return { valid: true };
  }
  
  /**
   * 验证直接地址操作数
   * @param address 地址值
   * @returns 验证结果
   */
  static validateDirectAddress(address: number): { valid: boolean; error?: string } {
    if (address < 0 || address > 0xFF) {
      return { valid: false, error: `直接地址超出范围: 0x${address.toString(16)}` };
    }
    return { valid: true };
  }
  
  /**
   * 验证位地址操作数
   * @param bitAddress 位地址
   * @returns 验证结果
   */
  static validateBitAddress(bitAddress: number): { valid: boolean; error?: string } {
    if (bitAddress < 0 || bitAddress > 0xFF) {
      return { valid: false, error: `位地址超出范围: 0x${bitAddress.toString(16)}` };
    }
    
    try {
      bitAddressToByteInfo(bitAddress as BitAddress);
      return { valid: true };
    } catch (error) {
      return { valid: false, error: `无效位地址: 0x${bitAddress.toString(16)}` };
    }
  }
  
  /**
   * 验证相对地址操作数
   * @param offset 相对偏移
   * @returns 验证结果
   */
  static validateRelativeAddress(offset: number): { valid: boolean; error?: string } {
    if (offset < -128 || offset > 127) {
      return { valid: false, error: `相对地址偏移超出范围: ${offset}` };
    }
    return { valid: true };
  }
  
  /**
   * 验证寄存器操作数
   * @param register 寄存器编号
   * @returns 验证结果
   */
  static validateRegister(register: number): { valid: boolean; error?: string } {
    if (register < 0 || register > 7) {
      return { valid: false, error: `寄存器编号超出范围: R${register}` };
    }
    return { valid: true };
  }
}

// ============================================================================
// 指令格式化工具
// ============================================================================

/** 指令格式化选项 */
export interface InstructionFormatOptions {
  showAddress?: boolean;
  showOpcode?: boolean;
  showCycles?: boolean;
  showDescription?: boolean;
  uppercase?: boolean;
  addressWidth?: number;
}

/** 指令格式化器 */
export class InstructionFormatter {
  /**
   * 格式化指令为可读字符串
   * @param instruction 解析后的指令
   * @param address 指令地址
   * @param options 格式化选项
   * @returns 格式化后的字符串
   */
  static format(
    instruction: ParsedInstruction, 
    address?: Register16,
    options: InstructionFormatOptions = {}
  ): string {
    const {
      showAddress = false,
      showOpcode = false,
      showCycles = false,
      showDescription = false,
      uppercase = true,
      addressWidth = 4
    } = options;
    
    let result = '';
    
    // 地址部分
    if (showAddress && address !== undefined) {
      const addrStr = address.toString(16).toUpperCase().padStart(addressWidth, '0');
      result += `${addrStr}: `;
    }
    
    // 操作码部分
    if (showOpcode) {
      const opcodeStr = instruction.opcode.toString(16).toUpperCase().padStart(2, '0');
      result += `${opcodeStr} `;
    }
    
    // 助记符和操作数
    const mnemonic = uppercase ? instruction.mnemonic : instruction.mnemonic.toLowerCase();
    result += mnemonic;
    
    if (instruction.operands.length > 0) {
      const operandStrs = instruction.operands.map(op => this.formatOperand(op, uppercase));
      result += ` ${operandStrs.join(', ')}`;
    }
    
    // 执行周期信息
    if (showCycles) {
      result += ` ; ${instruction.cycleCount} cycles`;
    }
    
    // 描述信息
    if (showDescription) {
      result += ` ; ${instruction.description}`;
    }
    
    return result;
  }
  
  /**
   * 格式化操作数
   * @param operand 操作数
   * @param uppercase 是否大写
   * @returns 格式化后的操作数字符串
   */
  private static formatOperand(operand: Operand, uppercase: boolean): string {
    switch (operand.type) {
      case 'immediate':
        const hexStr = operand.value.toString(16);
        const formatted = uppercase ? hexStr.toUpperCase() : hexStr;
        return `#${formatted}H`;
        
      case 'address':
        const addrStr = operand.value.toString(16);
        const formattedAddr = uppercase ? addrStr.toUpperCase() : addrStr;
        return `${formattedAddr}H`;
        
      case 'register':
        if (operand.value <= 7) {
          return `R${operand.value}`;
        } else {
          // 特殊寄存器
          const sfrName = getSFRName(operand.value);
          if (sfrName) {
            return uppercase ? sfrName : sfrName.toLowerCase();
          }
          return `${operand.value.toString(16).toUpperCase()}H`;
        }
        
      case 'bit':
        // 尝试解析为位名称
        const bitInfo = bitAddressToByteInfo(operand.value as BitAddress);
        const sfrName = getSFRName(bitInfo.byteAddress);
        if (sfrName) {
          return `${sfrName}.${bitInfo.bitPosition}`;
        }
        return `${bitInfo.byteAddress.toString(16).toUpperCase()}H.${bitInfo.bitPosition}`;
        
      default:
        return operand.value.toString();
    }
  }
  
  /**
   * 格式化指令为汇编源码风格
   * @param instruction 指令
   * @param label 标签(可选)
   * @returns 汇编源码字符串
   */
  static formatAsAssembly(instruction: ParsedInstruction, label?: string): string {
    let line = '';
    
    // 标签部分
    if (label) {
      line += `${label}:\n`;
    }
    
    // 指令部分(缩进)
    line += '    ' + this.format(instruction, undefined, { uppercase: true });
    
    return line;
  }
}

// ============================================================================
// 指令执行分析工具
// ============================================================================

/** 指令执行分析器 */
export class InstructionAnalyzer {
  /**
   * 分析指令的性能特征
   * @param instruction 指令
   * @returns 性能分析结果
   */
  static analyzePerformance(instruction: ParsedInstruction) {
    return {
      opcode: instruction.opcode,
      mnemonic: instruction.mnemonic,
      cycles: instruction.cycleCount,
      length: instruction.length,
      cyclesPerByte: instruction.cycleCount / instruction.length,
      category: instruction.category,
      addressingMode: instruction.addressingMode,
      isJump: isJumpInstruction(instruction.opcode),
      isConditional: this.isConditionalInstruction(instruction.opcode),
      affectsFlags: instruction.affectedFlags.length > 0
    };
  }
  
  /**
   * 检查是否为条件指令
   * @param opcode 操作码
   * @returns 是否为条件指令
   */
  private static isConditionalInstruction(opcode: OpCode): boolean {
    // 条件跳转指令的操作码范围
    const conditionalOpcodes = [
      0x10, // JBC
      0x20, // JB
      0x30, // JNB  
      0x40, // JC
      0x50, // JNC
      0x60, // JZ
      0x70, // JNZ
      0xB4, 0xB5, 0xB6, 0xB7, 0xB8, 0xB9, 0xBA, 0xBB, 0xBC, 0xBD, 0xBE, 0xBF, // CJNE
      0xD5, 0xD8, 0xD9, 0xDA, 0xDB, 0xDC, 0xDD, 0xDE, 0xDF // DJNZ
    ];
    return conditionalOpcodes.includes(opcode);
  }
  
  /**
   * 分析指令的数据流
   * @param instruction 指令
   * @returns 数据流分析结果
   */
  static analyzeDataFlow(instruction: ParsedInstruction) {
    const reads: string[] = [];
    const writes: string[] = [];
    
    // 基于指令类型分析数据流
    switch (instruction.category) {
      case InstructionCategory.DATA_TRANSFER:
        if (instruction.operands.length === 2) {
          reads.push(this.getOperandLocation(instruction.operands[1]));
          writes.push(this.getOperandLocation(instruction.operands[0]));
        }
        break;
        
      case InstructionCategory.ARITHMETIC:
      case InstructionCategory.LOGICAL:
        // 大部分运算指令读取源操作数，写入目标操作数
        for (let i = 1; i < instruction.operands.length; i++) {
          reads.push(this.getOperandLocation(instruction.operands[i]));
        }
        if (instruction.operands.length > 0) {
          writes.push(this.getOperandLocation(instruction.operands[0]));
        }
        break;
    }
    
    return { reads, writes };
  }
  
  /**
   * 获取操作数的存储位置描述
   * @param operand 操作数
   * @returns 位置描述
   */
  private static getOperandLocation(operand: Operand): string {
    switch (operand.type) {
      case 'register':
        if (operand.value <= 7) {
          return `R${operand.value}`;
        } else {
          return getSFRName(operand.value) || `SFR_${operand.value.toString(16).toUpperCase()}`;
        }
      case 'address':
        return `MEM_${operand.value.toString(16).toUpperCase()}`;
      case 'bit':
        const bitInfo = bitAddressToByteInfo(operand.value as BitAddress);
        const sfrName = getSFRName(bitInfo.byteAddress);
        return sfrName ? `${sfrName}.${bitInfo.bitPosition}` : `BIT_${operand.value.toString(16).toUpperCase()}`;
      case 'immediate':
        return `#${operand.value.toString(16).toUpperCase()}`;
      default:
        return 'UNKNOWN';
    }
  }
}

// ============================================================================
// 导出统一接口
// ============================================================================

/** 获取指令解析器单例 */
export const getInstructionParser = () => InstructionParser.getInstance();

/** 验证指令操作数 */
export const validateInstructionOperands = OperandValidator;

/** 格式化指令 */
export const formatInstruction = InstructionFormatter.format;

/** 分析指令性能 */
export const analyzeInstructionPerformance = InstructionAnalyzer.analyzePerformance;

/** 分析指令数据流 */
export const analyzeInstructionDataFlow = InstructionAnalyzer.analyzeDataFlow;