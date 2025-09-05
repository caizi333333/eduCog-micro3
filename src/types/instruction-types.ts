/**
 * 8051指令系统类型定义
 * 
 * 定义了完整的8051指令集相关的数据结构和接口
 * 包括111条标准指令的详细规范
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import { 
  Register8, 
  Register16, 
  MemoryAddress, 
  BitAddress,
  CycleCount,
  AddressingMode,
  InstructionCategory,
  InstructionLength,
  ProgramStatusWord
} from './cpu-types';

// ============================================================================
// 操作码和助记符定义
// ============================================================================

/** 8051操作码范围 */
export type OpCode = number; // 0x00 - 0xFF

/** 8051标准助记符 */
export type Mnemonic = 
  // 算术运算指令
  | 'ADD' | 'ADDC' | 'SUBB' | 'INC' | 'DEC' | 'MUL' | 'DIV' | 'DA'
  // 逻辑运算指令  
  | 'ANL' | 'ORL' | 'XRL' | 'CLR' | 'CPL' | 'RL' | 'RLC' | 'RR' | 'RRC' | 'SWAP'
  // 数据传输指令
  | 'MOV' | 'MOVC' | 'MOVX' | 'PUSH' | 'POP' | 'XCH' | 'XCHD'
  // 位操作指令
  | 'SETB' | 'CLR' | 'CPL' | 'JB' | 'JNB' | 'JBC'
  // 程序控制指令
  | 'SJMP' | 'LJMP' | 'JMP' | 'JZ' | 'JNZ' | 'JC' | 'JNC' | 'CJNE' | 'DJNZ'
  | 'ACALL' | 'LCALL' | 'RET' | 'RETI'
  // 特殊指令
  | 'NOP' | 'END';

// ============================================================================
// 指令格式和模式定义
// ============================================================================

/** 操作数类型枚举 */
export type OperandType = 
  | 'Register8'       // 8位寄存器: A, B, R0-R7
  | 'Register16'      // 16位寄存器: DPTR
  | 'Immediate8'      // 8位立即数: #data
  | 'Immediate16'     // 16位立即数: #data16
  | 'DirectAddress'   // 直接地址: direct
  | 'IndirectAddress' // 间接地址: @R0, @R1
  | 'BitAddress'      // 位地址: bit
  | 'RelativeAddress' // 相对地址: rel
  | 'Code16'          // 16位代码地址: addr16
  | 'Code11';         // 11位代码地址: addr11

/** 操作数格式 */
export interface OperandFormat {
  readonly name: string;        // 操作数名称，如 "Rn", "#data", "direct"
  readonly type: OperandType;   // 使用新的操作数类型
  readonly size: 1 | 2;        // 字节大小
  readonly range?: {           // 取值范围
    readonly min: number;
    readonly max: number;
  };
  readonly description: string;
}

/** 操作数接口 - 解析后的操作数 */
export interface Operand {
  readonly raw: string;         // 原始文本
  readonly type: OperandType;   // 操作数类型
  readonly value?: number;      // 解析后的数值（如果适用）
  readonly symbol?: string;     // 符号名（如果是标签引用）
}

/** 指令格式定义 */
export interface InstructionFormat {
  readonly opcode: OpCode;
  readonly mnemonic: Mnemonic;
  readonly operands: readonly OperandFormat[];
  readonly length: InstructionLength;
  readonly cycles: CycleCount;
  readonly addressingMode: AddressingMode;
  readonly category: InstructionCategory;
  readonly description: string;
  readonly example: string;     // 使用示例
}

// ============================================================================
// 指令查找表
// ============================================================================

/** 指令长度查找表 (256个元素) */
export const INSTRUCTION_LENGTH_TABLE: readonly InstructionLength[] = [
  // 0x00-0x0F
  1, 2, 3, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x10-0x1F  
  3, 2, 3, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x20-0x2F
  3, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x30-0x3F
  3, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x40-0x4F
  3, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x50-0x5F
  3, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x60-0x6F
  2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0x70-0x7F
  2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0x80-0x8F
  2, 2, 2, 1, 1, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x90-0x9F
  3, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xA0-0xAF
  2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xB0-0xBF
  2, 2, 2, 1, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0xC0-0xCF
  2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xD0-0xDF
  2, 2, 2, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xE0-0xEF
  1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xF0-0xFF
  1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
] as const;

/** 指令周期数查找表 */
export const INSTRUCTION_CYCLES_TABLE: readonly CycleCount[] = [
  // 0x00-0x0F: NOP, AJMP, LJMP, RR, INC, INC, INC, INC, INC, INC, INC, INC, INC, INC, INC, INC
  1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x10-0x1F: JBC, ACALL, LCALL, RRC, DEC, DEC, DEC, DEC, DEC, DEC, DEC, DEC, DEC, DEC, DEC, DEC  
  2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x20-0x2F: JB, AJMP, RET, RL, ADD, ADD, ADD, ADD, ADD, ADD, ADD, ADD, ADD, ADD, ADD, ADD
  2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x30-0x3F: JNB, ACALL, RETI, RLC, ADDC, ADDC, ADDC, ADDC, ADDC, ADDC, ADDC, ADDC, ADDC, ADDC, ADDC, ADDC
  2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x40-0x4F: JC, AJMP, ORL, ORL, ORL, ORL, ORL, ORL, ORL, ORL, ORL, ORL, ORL, ORL, ORL, ORL
  2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x50-0x5F: JNC, ACALL, ANL, ANL, ANL, ANL, ANL, ANL, ANL, ANL, ANL, ANL, ANL, ANL, ANL, ANL
  2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x60-0x6F: JZ, AJMP, XRL, XRL, XRL, XRL, XRL, XRL, XRL, XRL, XRL, XRL, XRL, XRL, XRL, XRL
  2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x70-0x7F: JNZ, ACALL, ORL, JMP, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV
  2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x80-0x8F: SJMP, AJMP, ANL, MOVC, DIV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV
  2, 2, 2, 2, 4, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x90-0x9F: MOV, ACALL, MOV, MOVC, SUBB, SUBB, SUBB, SUBB, SUBB, SUBB, SUBB, SUBB, SUBB, SUBB, SUBB, SUBB
  2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xA0-0xAF: ORL, AJMP, MOV, INC, MUL, reserved, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV
  2, 2, 2, 1, 4, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xB0-0xBF: ANL, ACALL, CPL, CPL, CJNE, CJNE, CJNE, CJNE, CJNE, CJNE, CJNE, CJNE, CJNE, CJNE, CJNE, CJNE
  2, 2, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0xC0-0xCF: PUSH, AJMP, CLR, CLR, SWAP, XCH, XCH, XCH, XCH, XCH, XCH, XCH, XCH, XCH, XCH, XCH
  2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xD0-0xDF: POP, ACALL, SETB, SETB, DA, DJNZ, XCHD, XCHD, DJNZ, DJNZ, DJNZ, DJNZ, DJNZ, DJNZ, DJNZ, DJNZ
  2, 2, 1, 1, 1, 2, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0xE0-0xEF: MOVX, AJMP, MOVX, MOVX, CLR, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV
  2, 2, 2, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xF0-0xFF: MOVX, ACALL, MOVX, MOVX, CPL, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV, MOV  
  2, 2, 2, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
] as const;

// ============================================================================
// 标志位影响定义
// ============================================================================

/** 指令对标志位的影响类型 */
export enum FlagEffect {
  UNCHANGED = 'unchanged',    // 不影响
  SET = 'set',               // 设置为1
  CLEAR = 'clear',           // 清除为0
  CALCULATED = 'calculated', // 根据运算结果计算
  UNDEFINED = 'undefined'    // 未定义状态
}

/** 指令标志位影响表 */
export interface InstructionFlagEffects {
  readonly CY: FlagEffect;
  readonly AC: FlagEffect;
  readonly F0: FlagEffect;
  readonly RS1: FlagEffect;
  readonly RS0: FlagEffect;
  readonly OV: FlagEffect;
  readonly F1: FlagEffect;
  readonly P: FlagEffect;
}

// ============================================================================
// 完整指令定义表
// ============================================================================

/** 完整的指令定义 */
export interface CompleteInstructionDef extends InstructionFormat {
  readonly flagEffects: InstructionFlagEffects;
  readonly pseudoCode: string;    // 伪代码描述
  readonly notes?: string;        // 特殊说明
  readonly relatedInstructions: readonly OpCode[]; // 相关指令
}

/** 关键指令定义示例 */
export const KEY_INSTRUCTIONS: Record<string, CompleteInstructionDef> = {
  // ADD A, Rn - 累加器与寄存器相加
  ADD_A_RN: {
    opcode: 0x28, // 示例：ADD A, R0
    mnemonic: 'ADD',
    operands: [
      { name: 'A', type: 'register', size: 1, description: '累加器' },
      { name: 'Rn', type: 'register', size: 1, range: { min: 0, max: 7 }, description: '工作寄存器R0-R7' }
    ],
    length: InstructionLength.ONE_BYTE,
    cycles: 1,
    addressingMode: AddressingMode.REGISTER,
    category: InstructionCategory.ARITHMETIC,
    description: '累加器A与指定工作寄存器Rn相加，结果存入A',
    example: 'ADD A, R0  ; A = A + R0',
    flagEffects: {
      CY: FlagEffect.CALCULATED,   // 计算进位
      AC: FlagEffect.CALCULATED,   // 计算辅助进位
      F0: FlagEffect.UNCHANGED,    // 不影响
      RS1: FlagEffect.UNCHANGED,   // 不影响
      RS0: FlagEffect.UNCHANGED,   // 不影响
      OV: FlagEffect.CALCULATED,   // 计算溢出
      F1: FlagEffect.UNCHANGED,    // 不影响
      P: FlagEffect.CALCULATED     // 计算奇偶性
    },
    pseudoCode: `
      temp = A + Rn;
      CY = (temp > 0xFF) ? 1 : 0;
      AC = ((A & 0x0F) + (Rn & 0x0F) > 0x0F) ? 1 : 0;
      OV = overflow_check(A, Rn, temp);
      A = temp & 0xFF;
      P = parity(A);
    `,
    relatedInstructions: [0x24, 0x25, 0x26, 0x27] // ADD A, #data; ADD A, direct; ADD A, @R0; ADD A, @R1
  },

  // MOV A, #data - 立即数传送到累加器
  MOV_A_IMMEDIATE: {
    opcode: 0x74,
    mnemonic: 'MOV',
    operands: [
      { name: 'A', type: 'register', size: 1, description: '累加器' },
      { name: '#data', type: 'immediate', size: 1, range: { min: 0, max: 255 }, description: '8位立即数' }
    ],
    length: InstructionLength.TWO_BYTE,
    cycles: 1,
    addressingMode: AddressingMode.IMMEDIATE,
    category: InstructionCategory.DATA_TRANSFER,
    description: '将8位立即数传送到累加器A',
    example: 'MOV A, #55H  ; A = 0x55',
    flagEffects: {
      CY: FlagEffect.UNCHANGED,
      AC: FlagEffect.UNCHANGED,
      F0: FlagEffect.UNCHANGED,
      RS1: FlagEffect.UNCHANGED,
      RS0: FlagEffect.UNCHANGED,
      OV: FlagEffect.UNCHANGED,
      F1: FlagEffect.UNCHANGED,
      P: FlagEffect.CALCULATED     // 更新奇偶标志
    },
    pseudoCode: `
      A = immediate_data;
      P = parity(A);
    `,
    relatedInstructions: [0xE8, 0xF8, 0x75] // MOV R0,#data; MOV R7,#data; MOV direct,#data
  },

  // SJMP rel - 短跳转
  SJMP: {
    opcode: 0x80,
    mnemonic: 'SJMP',
    operands: [
      { name: 'rel', type: 'relative', size: 1, range: { min: -128, max: 127 }, description: '相对偏移量' }
    ],
    length: InstructionLength.TWO_BYTE,
    cycles: 2,
    addressingMode: AddressingMode.RELATIVE,
    category: InstructionCategory.PROGRAM_CONTROL,
    description: '相对跳转，跳转范围-128到+127字节',
    example: 'SJMP $+10  ; 向前跳转10字节',
    flagEffects: {
      CY: FlagEffect.UNCHANGED,
      AC: FlagEffect.UNCHANGED,
      F0: FlagEffect.UNCHANGED,
      RS1: FlagEffect.UNCHANGED,
      RS0: FlagEffect.UNCHANGED,
      OV: FlagEffect.UNCHANGED,
      F1: FlagEffect.UNCHANGED,
      P: FlagEffect.UNCHANGED
    },
    pseudoCode: `
      PC = PC + 2 + sign_extend(rel);
    `,
    relatedInstructions: [0x02, 0x12] // LJMP addr16, LCALL addr16
  },

  // MUL AB - 乘法指令
  MUL_AB: {
    opcode: 0xA4,
    mnemonic: 'MUL',
    operands: [
      { name: 'AB', type: 'register', size: 2, description: 'A和B寄存器' }
    ],
    length: InstructionLength.ONE_BYTE,
    cycles: 4,
    addressingMode: AddressingMode.REGISTER,
    category: InstructionCategory.ARITHMETIC,
    description: '无符号8位乘法，A×B → BA (B为高8位，A为低8位)',
    example: 'MUL AB  ; A=0x12, B=0x34 → BA=0x03A8',
    flagEffects: {
      CY: FlagEffect.CLEAR,        // 乘法清除进位
      AC: FlagEffect.UNCHANGED,    // 不影响
      F0: FlagEffect.UNCHANGED,    // 不影响
      RS1: FlagEffect.UNCHANGED,   // 不影响
      RS0: FlagEffect.UNCHANGED,   // 不影响
      OV: FlagEffect.CALCULATED,   // 结果>255时设置
      F1: FlagEffect.UNCHANGED,    // 不影响
      P: FlagEffect.CALCULATED     // 根据A计算
    },
    pseudoCode: `
      temp = A × B;
      B = (temp >> 8) & 0xFF;  // 高8位
      A = temp & 0xFF;         // 低8位
      CY = 0;
      OV = (temp > 0xFF) ? 1 : 0;
      P = parity(A);
    `,
    notes: '执行时间为4个机器周期，是最慢的指令之一',
    relatedInstructions: [0x84] // DIV AB
  }
} as const;

// ============================================================================
// 位操作相关定义
// ============================================================================

/** 位地址映射 */
export interface BitAddressMapping {
  readonly bitAddress: BitAddress;
  readonly byteAddress: MemoryAddress;
  readonly bitPosition: number; // 0-7
  readonly isSpecialFunction: boolean;
  readonly description: string;
}

/** 位寻址SFR寄存器 */
export const BIT_ADDRESSABLE_SFR: Record<number, string> = {
  0x80: 'P0',   // 端口0
  0x88: 'TCON', // 定时器控制寄存器
  0x90: 'P1',   // 端口1
  0x98: 'SCON', // 串口控制寄存器
  0xA0: 'P2',   // 端口2
  0xA8: 'IE',   // 中断允许寄存器
  0xB0: 'P3',   // 端口3
  0xB8: 'IP',   // 中断优先级寄存器
  0xD0: 'PSW',  // 程序状态字
  0xE0: 'ACC',  // 累加器
  0xF0: 'B'     // B寄存器
} as const;

// ============================================================================
// 指令分析工具
// ============================================================================

/** 指令分析器接口 */
export interface InstructionAnalyzer {
  /** 根据操作码获取指令长度 */
  getInstructionLength(opcode: OpCode): InstructionLength;
  
  /** 根据操作码获取执行周期 */
  getInstructionCycles(opcode: OpCode): CycleCount;
  
  /** 根据操作码获取寻址模式 */
  getAddressingMode(opcode: OpCode): AddressingMode;
  
  /** 根据操作码获取指令分类 */
  getInstructionCategory(opcode: OpCode): InstructionCategory;
  
  /** 根据操作码获取助记符 */
  getMnemonic(opcode: OpCode): Mnemonic;
  
  /** 获取指令的标志位影响 */
  getFlagEffects(opcode: OpCode): InstructionFlagEffects;
  
  /** 验证操作数有效性 */
  validateOperands(opcode: OpCode, operands: readonly number[]): readonly string[];
  
  /** 获取指令描述 */
  getInstructionDescription(opcode: OpCode): string;
  
  /** 检查是否为有效指令 */
  isValidInstruction(opcode: OpCode): boolean;
}

// ============================================================================
// 指令执行上下文
// ============================================================================

/** 指令执行上下文 */
export interface InstructionExecutionContext {
  readonly instruction: CompleteInstructionDef;
  readonly operandValues: readonly number[];    // 解析后的操作数值
  readonly currentPC: Register16;              // 当前PC值
  readonly nextPC: Register16;                 // 下一条指令PC值
  readonly executionStartTime: number;         // 开始执行时间
  readonly debugInfo?: {                       // 调试信息
    readonly sourceLine?: number;
    readonly sourceText?: string;
    readonly symbols?: Map<string, number>;
  };
}

// ============================================================================
// 验证和测试支持
// ============================================================================

/** 指令测试用例 */
export interface InstructionTestCase {
  readonly name: string;
  readonly description: string;
  readonly initialState: Partial<{
    A: Register8;
    B: Register8;
    R0: Register8;
    R1: Register8;
    R2: Register8;
    R3: Register8;
    R4: Register8;
    R5: Register8;
    R6: Register8;
    R7: Register8;
    SP: Register8;
    DPL: Register8;
    DPH: Register8;
    PSW: Register8;
    memory: Record<MemoryAddress, Register8>;
  }>;
  readonly instruction: {
    readonly opcode: OpCode;
    readonly operands: readonly number[];
  };
  readonly expectedState: Partial<{
    A: Register8;
    B: Register8;
    R0: Register8;
    R1: Register8;
    R2: Register8;
    R3: Register8;
    R4: Register8;
    R5: Register8;
    R6: Register8;
    R7: Register8;
    SP: Register8;
    DPL: Register8;
    DPH: Register8;
    PSW: Register8;
    memory: Record<MemoryAddress, Register8>;
    PC: Register16;
    cycles: CycleCount;
  }>;
  readonly expectedFlags: Partial<ProgramStatusWord>;
}

/** 指令集验证器 */
export interface InstructionSetValidator {
  /** 验证指令集完整性 */
  validateCompleteness(): readonly string[];
  
  /** 验证指令定义一致性 */
  validateConsistency(): readonly string[];
  
  /** 运行标准测试用例 */
  runStandardTests(): Promise<{
    passed: number;
    failed: number;
    errors: readonly string[];
  }>;
  
  /** 生成指令覆盖率报告 */
  generateCoverageReport(): {
    totalInstructions: number;
    coveredInstructions: number;
    coveragePercentage: number;
    uncoveredOpcodes: readonly OpCode[];
  };
}

// ============================================================================
// 导出工具函数类型
// ============================================================================

/** 操作码到助记符的映射函数 */
export type OpcodeToMnemonic = (opcode: OpCode) => Mnemonic | null;

/** 助记符到操作码的映射函数 */
export type MnemonicToOpcode = (mnemonic: Mnemonic) => readonly OpCode[];

/** 指令格式化函数 */
export type InstructionFormatter = (
  opcode: OpCode, 
  operands: readonly number[],
  options?: {
    showHex?: boolean;
    showCycles?: boolean;
    showDescription?: boolean;
  }
) => string;

// ============================================================================
// 解析器相关类型定义
// ============================================================================

/**
 * 解析后的指令 - 解析器输出的核心数据结构
 */
export interface ParsedInstruction {
  /** 指令助记符 */
  readonly mnemonic: Mnemonic;
  
  /** 操作码 */
  readonly opcode: OpCode;
  
  /** 原始操作数数组 */
  readonly operands: readonly string[];
  
  /** 解析后的操作数值（标签解析完成后） */
  readonly resolvedOperands?: readonly string[];
  
  /** 指令长度（字节数） */
  readonly length: InstructionLength;
  
  /** 执行周期数 */
  readonly cycles: CycleCount;
  
  /** 指令格式定义 */
  readonly format: InstructionFormat;
  
  /** 内存地址 */
  readonly address: MemoryAddress;
  
  /** 源代码行号 */
  readonly lineNumber: number;
  
  /** 原始源代码文本 */
  readonly originalText: string;
  
  /** 指令标志位影响 */
  readonly flags?: readonly InstructionFlag[];
}

/**
 * 指令标志位枚举
 */
export type InstructionFlag = 
  | 'AFFECTS_CY'    // 影响进位标志
  | 'AFFECTS_AC'    // 影响辅助进位标志  
  | 'AFFECTS_OV'    // 影响溢出标志
  | 'AFFECTS_P'     // 影响奇偶标志
  | 'USES_DPTR'     // 使用数据指针
  | 'MODIFIES_SP'   // 修改堆栈指针
  | 'BRANCH_INST'   // 分支指令
  | 'CALL_INST'     // 调用指令
  | 'RET_INST';     // 返回指令