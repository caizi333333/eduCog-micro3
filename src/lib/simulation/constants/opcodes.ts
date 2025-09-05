/**
 * 8051操作码映射系统
 * 
 * 提供完整的操作码到指令信息的高性能映射
 * 实现O(1)查找复杂度
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import { OpCode, Mnemonic, InstructionLength, CycleCount } from '../../../types/instruction-types';

// ============================================================================
// 核心操作码映射表
// ============================================================================

/** 
 * 操作码到助记符的映射表 (256个条目，O(1)查找)
 * 未定义的操作码映射为null
 */
export const OPCODE_TO_MNEMONIC: ReadonlyArray<Mnemonic | null> = [
  // 0x00-0x0F
  'NOP', 'AJMP', 'LJMP', 'RR', 'INC', 'INC', 'INC', 'INC',
  'INC', 'INC', 'INC', 'INC', 'INC', 'INC', 'INC', 'INC',
  
  // 0x10-0x1F  
  'JBC', 'ACALL', 'LCALL', 'RRC', 'DEC', 'DEC', 'DEC', 'DEC',
  'DEC', 'DEC', 'DEC', 'DEC', 'DEC', 'DEC', 'DEC', 'DEC',
  
  // 0x20-0x2F
  'JB', 'AJMP', 'RET', 'RL', 'ADD', 'ADD', 'ADD', 'ADD',
  'ADD', 'ADD', 'ADD', 'ADD', 'ADD', 'ADD', 'ADD', 'ADD',
  
  // 0x30-0x3F
  'JNB', 'ACALL', 'RETI', 'RLC', 'ADDC', 'ADDC', 'ADDC', 'ADDC',
  'ADDC', 'ADDC', 'ADDC', 'ADDC', 'ADDC', 'ADDC', 'ADDC', 'ADDC',
  
  // 0x40-0x4F
  'JC', 'AJMP', 'ORL', 'ORL', 'ORL', 'ORL', 'ORL', 'ORL',
  'ORL', 'ORL', 'ORL', 'ORL', 'ORL', 'ORL', 'ORL', 'ORL',
  
  // 0x50-0x5F
  'JNC', 'ACALL', 'ANL', 'ANL', 'ANL', 'ANL', 'ANL', 'ANL',
  'ANL', 'ANL', 'ANL', 'ANL', 'ANL', 'ANL', 'ANL', 'ANL',
  
  // 0x60-0x6F
  'JZ', 'AJMP', 'XRL', 'XRL', 'XRL', 'XRL', 'XRL', 'XRL',
  'XRL', 'XRL', 'XRL', 'XRL', 'XRL', 'XRL', 'XRL', 'XRL',
  
  // 0x70-0x7F
  'JNZ', 'ACALL', 'ORL', 'JMP', 'MOV', 'MOV', 'MOV', 'MOV',
  'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV',
  
  // 0x80-0x8F
  'SJMP', 'AJMP', 'ANL', 'MOVC', 'DIV', 'MOV', 'MOV', null,
  'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV',
  
  // 0x90-0x9F
  'MOV', 'ACALL', 'MOV', 'MOVC', 'SUBB', 'SUBB', 'SUBB', 'SUBB',
  'SUBB', 'SUBB', 'SUBB', 'SUBB', 'SUBB', 'SUBB', 'SUBB', 'SUBB',
  
  // 0xA0-0xAF
  'ORL', 'AJMP', 'MOV', 'INC', 'MUL', null, 'MOV', 'MOV',
  'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV',
  
  // 0xB0-0xBF
  'ANL', 'ACALL', 'CPL', 'CPL', 'CJNE', 'CJNE', 'CJNE', 'CJNE',
  'CJNE', 'CJNE', 'CJNE', 'CJNE', 'CJNE', 'CJNE', 'CJNE', 'CJNE',
  
  // 0xC0-0xCF
  'PUSH', 'AJMP', 'CLR', 'CLR', 'SWAP', 'XCH', 'XCH', 'XCH',
  'XCH', 'XCH', 'XCH', 'XCH', 'XCH', 'XCH', 'XCH', 'XCH',
  
  // 0xD0-0xDF
  'POP', 'ACALL', 'SETB', 'SETB', 'DA', 'DJNZ', 'XCHD', 'XCHD',
  'DJNZ', 'DJNZ', 'DJNZ', 'DJNZ', 'DJNZ', 'DJNZ', 'DJNZ', 'DJNZ',
  
  // 0xE0-0xEF
  'MOVX', 'AJMP', 'MOVX', 'MOVX', 'CLR', 'MOV', 'MOV', 'MOV',
  'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV',
  
  // 0xF0-0xFF
  'MOVX', 'ACALL', 'MOVX', 'MOVX', 'CPL', 'MOV', 'MOV', 'MOV',
  'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV', 'MOV'
] as const;

/** 
 * 操作码到指令长度的映射表 (256个条目，O(1)查找)
 * 基于Intel 8051官方规范
 */
export const OPCODE_TO_LENGTH: ReadonlyArray<InstructionLength> = [
  // 0x00-0x0F
  1, 2, 3, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x10-0x1F  
  3, 2, 3, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x20-0x2F
  3, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x30-0x3F
  3, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x40-0x4F
  2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x50-0x5F
  2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x60-0x6F
  2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x70-0x7F
  2, 2, 2, 1, 2, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x80-0x8F
  2, 2, 2, 1, 1, 3, 2, 1, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0x90-0x9F
  3, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xA0-0xAF
  2, 2, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xB0-0xBF
  2, 2, 1, 1, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0xC0-0xCF
  2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xD0-0xDF
  2, 2, 1, 1, 1, 2, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0xE0-0xEF
  1, 2, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xF0-0xFF
  1, 2, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
] as const;

/** 
 * 操作码到执行周期数的映射表 (256个条目，O(1)查找)
 * 基于Intel 8051标准时序
 */
export const OPCODE_TO_CYCLES: ReadonlyArray<CycleCount> = [
  // 0x00-0x0F: NOP, AJMP, LJMP, RR, INC×12
  1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x10-0x1F: JBC, ACALL, LCALL, RRC, DEC×12  
  2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x20-0x2F: JB, AJMP, RET, RL, ADD×12
  2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x30-0x3F: JNB, ACALL, RETI, RLC, ADDC×12
  2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x40-0x4F: JC, AJMP, ORL×14
  2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x50-0x5F: JNC, ACALL, ANL×14
  2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x60-0x6F: JZ, AJMP, XRL×14
  2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x70-0x7F: JNZ, ACALL, ORL, JMP, MOV×12
  2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x80-0x8F: SJMP, AJMP, ANL, MOVC, DIV, MOV×11
  2, 2, 2, 2, 4, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0x90-0x9F: MOV, ACALL, MOV, MOVC, SUBB×12
  2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xA0-0xAF: ORL, AJMP, MOV, INC, MUL, MOV×10
  2, 2, 2, 1, 4, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xB0-0xBF: ANL, ACALL, CPL×2, CJNE×12
  2, 2, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0xC0-0xCF: PUSH, AJMP, CLR×2, SWAP, XCH×10
  2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xD0-0xDF: POP, ACALL, SETB×2, DA, DJNZ×11
  2, 2, 1, 1, 1, 2, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2,
  // 0xE0-0xEF: MOVX×4, CLR, MOV×11
  2, 2, 2, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  // 0xF0-0xFF: MOVX×4, CPL, MOV×11
  2, 2, 2, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
] as const;

// ============================================================================
// 特殊指令分类映射
// ============================================================================

/** 跳转指令操作码集合 */
export const JUMP_INSTRUCTIONS: ReadonlySet<OpCode> = new Set([
  0x01, 0x02, 0x11, 0x12, 0x20, 0x21, 0x30, 0x31, 0x40, 0x41, 0x50, 0x51,
  0x60, 0x61, 0x70, 0x71, 0x73, 0x80, 0x81, 0x91, 0xA1, 0xB1, 0xC1, 0xD1,
  0xE1, 0xF1, 0x10, 0xB4, 0xB5, 0xB6, 0xB7, 0xB8, 0xB9, 0xBA, 0xBB, 0xBC,
  0xBD, 0xBE, 0xBF, 0xD5, 0xD8, 0xD9, 0xDA, 0xDB, 0xDC, 0xDD, 0xDE, 0xDF
]);

/** 算术运算指令操作码集合 */
export const ARITHMETIC_INSTRUCTIONS: ReadonlySet<OpCode> = new Set([
  // INC指令 (0x04-0x0F)
  0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0A, 0x0B, 0x0C, 0x0D, 0x0E, 0x0F, 0xA3,
  // DEC指令 (0x14-0x1F)
  0x14, 0x15, 0x16, 0x17, 0x18, 0x19, 0x1A, 0x1B, 0x1C, 0x1D, 0x1E, 0x1F,
  // ADD指令 (0x24-0x2F)
  0x24, 0x25, 0x26, 0x27, 0x28, 0x29, 0x2A, 0x2B, 0x2C, 0x2D, 0x2E, 0x2F,
  // ADDC指令 (0x34-0x3F)
  0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3A, 0x3B, 0x3C, 0x3D, 0x3E, 0x3F,
  // SUBB指令 (0x94-0x9F)
  0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9A, 0x9B, 0x9C, 0x9D, 0x9E, 0x9F,
  // MUL, DIV, DA
  0xA4, 0x84, 0xD4
]);

/** 逻辑运算指令操作码集合 */
export const LOGICAL_INSTRUCTIONS: ReadonlySet<OpCode> = new Set([
  // 移位指令
  0x03, 0x13, 0x23, 0x33,
  // ANL指令
  0x52, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5A, 0x5B, 0x5C, 0x5D, 0x5E, 0x5F, 0x82,
  // ORL指令  
  0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4A, 0x4B, 0x4C, 0x4D, 0x4E, 0x4F, 0x72,
  // XRL指令
  0x62, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6A, 0x6B, 0x6C, 0x6D, 0x6E, 0x6F,
  // 其他逻辑指令
  0xC4, 0xC5, 0xC6, 0xC7, 0xC8, 0xC9, 0xCA, 0xCB, 0xCC, 0xCD, 0xCE, 0xCF, // XCH
  0xD6, 0xD7, // XCHD
  0xB2, 0xB3, // CPL
  0xF4 // CPL A
]);

/** 位操作指令操作码集合 */
export const BIT_INSTRUCTIONS: ReadonlySet<OpCode> = new Set([
  0x10, // JBC
  0x20, // JB  
  0x30, // JNB
  0xB2, 0xB3, // CPL bit
  0xC2, 0xC3, // CLR bit/C
  0xD2, 0xD3, // SETB bit
  0x82, 0x72, // ANL/ORL C,bit
  0xA0 // ORL C,/bit
]);

/** 数据传输指令操作码集合 */
export const DATA_TRANSFER_INSTRUCTIONS: ReadonlySet<OpCode> = new Set([
  // MOV指令族 (众多变体)
  0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7A, 0x7B, 0x7C, 0x7D, 0x7E, 0x7F, // MOV A/Rn,#data
  0x85, 0x86, 0x87, 0x88, 0x89, 0x8A, 0x8B, 0x8C, 0x8D, 0x8E, 0x8F, // MOV direct variations
  0x90, 0x92, 0x93, // MOV DPTR/bit variations  
  0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xAB, 0xAC, 0xAD, 0xAE, 0xAF, // MOV @Ri/Rn variations
  0xE5, 0xE6, 0xE7, 0xE8, 0xE9, 0xEA, 0xEB, 0xEC, 0xED, 0xEE, 0xEF, // MOV A variations
  0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0xFB, 0xFC, 0xFD, 0xFE, 0xFF, // MOV direct,A variations
  // 外部数据传输
  0xE0, 0xE2, 0xE3, 0xF0, 0xF2, 0xF3, // MOVX variations
  // 代码存储器读取
  0x83, 0x93, // MOVC variations
  // 栈操作
  0xC0, 0xD0, // PUSH/POP
  // 交换指令
  0xC4, // SWAP
  0xC5, 0xC6, 0xC7, 0xC8, 0xC9, 0xCA, 0xCB, 0xCC, 0xCD, 0xCE, 0xCF, // XCH variations
  0xD6, 0xD7 // XCHD variations
]);

// ============================================================================
// 高性能查找函数
// ============================================================================

/** O(1)获取操作码对应的助记符 */
export function getMnemonic(opcode: OpCode): Mnemonic | null {
  return OPCODE_TO_MNEMONIC[opcode] ?? null;
}

/** O(1)获取操作码对应的指令长度 */
export function getInstructionLength(opcode: OpCode): InstructionLength {
  return OPCODE_TO_LENGTH[opcode] ?? 1;
}

/** O(1)获取操作码对应的执行周期数 */
export function getCycleCount(opcode: OpCode): CycleCount {
  return OPCODE_TO_CYCLES[opcode] ?? 1;
}

/** 检查是否为有效的8051操作码 */
export function isValidOpCode(opcode: number): opcode is OpCode {
  return opcode >= 0 && opcode <= 0xFF && OPCODE_TO_MNEMONIC[opcode] !== null;
}

/** 检查是否为跳转指令 */
export function isJumpInstruction(opcode: OpCode): boolean {
  return JUMP_INSTRUCTIONS.has(opcode);
}

/** 检查是否为算术运算指令 */
export function isArithmeticInstruction(opcode: OpCode): boolean {
  return ARITHMETIC_INSTRUCTIONS.has(opcode);
}

/** 检查是否为逻辑运算指令 */
export function isLogicalInstruction(opcode: OpCode): boolean {
  return LOGICAL_INSTRUCTIONS.has(opcode);
}

/** 检查是否为位操作指令 */
export function isBitInstruction(opcode: OpCode): boolean {
  return BIT_INSTRUCTIONS.has(opcode);
}

/** 检查是否为数据传输指令 */
export function isDataTransferInstruction(opcode: OpCode): boolean {
  return DATA_TRANSFER_INSTRUCTIONS.has(opcode);
}

// ============================================================================
// 助记符反向查找
// ============================================================================

/** 助记符到操作码的映射缓存 */
const mnemonicToOpcodesCache = new Map<Mnemonic, OpCode[]>();

/** 根据助记符获取所有可能的操作码 */
export function getOpcodesByMnemonic(mnemonic: Mnemonic): OpCode[] {
  if (mnemonicToOpcodesCache.has(mnemonic)) {
    return mnemonicToOpcodesCache.get(mnemonic)!;
  }
  
  const opcodes: OpCode[] = [];
  for (let i = 0; i < 256; i++) {
    if (OPCODE_TO_MNEMONIC[i] === mnemonic) {
      opcodes.push(i as OpCode);
    }
  }
  
  mnemonicToOpcodesCache.set(mnemonic, opcodes);
  return opcodes;
}

// ============================================================================
// 指令集完整性验证
// ============================================================================

/** 验证指令集映射表的一致性 */
export function validateInstructionTables(): { 
  isValid: boolean; 
  errors: string[] 
} {
  const errors: string[] = [];
  
  // 检查三个表的长度一致性
  if (OPCODE_TO_MNEMONIC.length !== 256) {
    errors.push(`助记符表长度不正确: ${OPCODE_TO_MNEMONIC.length}, 期望: 256`);
  }
  
  if (OPCODE_TO_LENGTH.length !== 256) {
    errors.push(`指令长度表长度不正确: ${OPCODE_TO_LENGTH.length}, 期望: 256`);
  }
  
  if (OPCODE_TO_CYCLES.length !== 256) {
    errors.push(`周期数表长度不正确: ${OPCODE_TO_CYCLES.length}, 期望: 256`);
  }
  
  // 检查数据一致性
  for (let opcode = 0; opcode < 256; opcode++) {
    const mnemonic = OPCODE_TO_MNEMONIC[opcode];
    const length = OPCODE_TO_LENGTH[opcode];
    const cycles = OPCODE_TO_CYCLES[opcode];
    
    // 检查无效指令的一致性
    if (mnemonic === null) {
      if (length !== 1 || cycles !== 1) {
        errors.push(`无效指令0x${opcode.toString(16).toUpperCase().padStart(2, '0')}的长度或周期设置不一致`);
      }
    } else {
      // 检查有效指令的合理性
      if (length < 1 || length > 3) {
        errors.push(`指令0x${opcode.toString(16).toUpperCase().padStart(2, '0')}的长度无效: ${length}`);
      }
      
      if (cycles < 1 || cycles > 8) {
        errors.push(`指令0x${opcode.toString(16).toUpperCase().padStart(2, '0')}的周期数不合理: ${cycles}`);
      }
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/** 获取指令集统计信息 */
export function getOpcodeStats() {
  const stats = {
    totalDefined: 0,
    byLength: { 1: 0, 2: 0, 3: 0 },
    byCycles: {} as Record<number, number>,
    byMnemonic: {} as Record<string, number>
  };
  
  for (let i = 0; i < 256; i++) {
    const mnemonic = OPCODE_TO_MNEMONIC[i];
    if (mnemonic) {
      stats.totalDefined++;
      
      const length = OPCODE_TO_LENGTH[i];
      stats.byLength[length as keyof typeof stats.byLength]++;
      
      const cycles = OPCODE_TO_CYCLES[i];
      stats.byCycles[cycles] = (stats.byCycles[cycles] || 0) + 1;
      
      stats.byMnemonic[mnemonic] = (stats.byMnemonic[mnemonic] || 0) + 1;
    }
  }
  
  return stats;
}