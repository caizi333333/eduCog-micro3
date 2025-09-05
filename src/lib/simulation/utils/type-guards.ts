/**
 * 8051仿真引擎类型守卫
 * 
 * 提供类型安全的验证和类型收窄功能
 * 确保运行时类型安全和TypeScript类型推断正确性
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
  ProgramStatusWord,
  ExecutionState,
  MemoryRegion,
  MemoryAccess,
  InstructionLength,
  AddressingMode,
  InstructionCategory,
  ExecutionErrorType
} from '../../../types/cpu-types';

import {
  OpCode,
  Mnemonic,
  FlagEffect,
  OperandType,
  ParsedInstruction,
  Operand,
  InstructionFormat
} from '../../../types/instruction-types';

// ============================================================================
// 基础数据类型守卫
// ============================================================================

/** 检查是否为有效的8位寄存器值 */
export function isRegister8(value: unknown): value is Register8 {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 && value <= 0xFF;
  }
  
  if (typeof value === 'string') {
    const upperValue = value.toUpperCase().trim();
    // 检查标准8位寄存器名称
    return ['A', 'B', 'R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'].includes(upperValue);
  }
  
  return false;
}

/** 检查是否为有效的16位寄存器值 */
export function isRegister16(value: unknown): value is Register16 {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 && value <= 0xFFFF;
  }
  
  if (typeof value === 'string') {
    const upperValue = value.toUpperCase().trim();
    // 检查标准16位寄存器名称
    return ['DPTR'].includes(upperValue);
  }
  
  return false;
}

/** 检查是否为有效的内存地址 */
export function isMemoryAddress(value: unknown): value is MemoryAddress {
  return typeof value === 'number' && 
         Number.isInteger(value) && 
         value >= 0 && 
         value <= 0xFFFF;
}

/** 检查是否为有效的位地址 */
export function isBitAddress(value: unknown): value is BitAddress {
  return typeof value === 'number' && 
         Number.isInteger(value) && 
         value >= 0 && 
         value <= 0xFF;
}

/** 检查是否为有效的机器周期数 */
export function isCycleCount(value: unknown): value is CycleCount {
  return typeof value === 'number' && 
         Number.isInteger(value) && 
         value >= 1 && 
         value <= 100; // 合理的周期数上限
}

/** 检查是否为有效的操作码 */
export function isOpCode(value: unknown): value is OpCode {
  return typeof value === 'number' && 
         Number.isInteger(value) && 
         value >= 0 && 
         value <= 0xFF;
}

// ============================================================================
// 枚举类型守卫
// ============================================================================

/** 检查是否为有效的执行状态 */
export function isExecutionState(value: unknown): value is ExecutionState {
  return typeof value === 'string' && 
         ['idle', 'running', 'paused', 'stopped', 'error', 'breakpoint'].includes(value);
}

/** 检查是否为有效的内存区域 */
export function isMemoryRegion(value: unknown): value is MemoryRegion {
  return typeof value === 'string' && 
         ['internal_ram', 'sfr', 'external_ram', 'program_memory', 'bit_addressable'].includes(value);
}

/** 检查是否为有效的内存访问权限 */
export function isMemoryAccess(value: unknown): value is MemoryAccess {
  return typeof value === 'string' && 
         ['read_only', 'write_only', 'read_write', 'no_access'].includes(value);
}

/** 检查是否为有效的指令长度 */
export function isInstructionLength(value: unknown): value is InstructionLength {
  return typeof value === 'number' && [1, 2, 3].includes(value);
}

/** 检查是否为有效的寻址模式 */
export function isAddressingMode(value: unknown): value is AddressingMode {
  return typeof value === 'string' && 
         ['register', 'direct', 'indirect', 'immediate', 'indexed', 'relative', 'absolute', 'bit'].includes(value);
}

/** 检查是否为有效的指令分类 */
export function isInstructionCategory(value: unknown): value is InstructionCategory {
  return typeof value === 'string' && 
         ['arithmetic', 'logical', 'data_transfer', 'bit_operations', 'program_control', 'special'].includes(value);
}

/** 检查是否为有效的执行错误类型 */
export function isExecutionErrorType(value: unknown): value is ExecutionErrorType {
  return typeof value === 'string' && 
         ['invalid_instruction', 'invalid_address', 'stack_overflow', 'stack_underflow', 
          'division_by_zero', 'invalid_bit_address', 'memory_access_violation'].includes(value);
}

/** 检查是否为有效的助记符 */
export function isMnemonic(value: unknown): value is Mnemonic {
  const validMnemonics: readonly string[] = [
    'ADD', 'ADDC', 'SUBB', 'INC', 'DEC', 'MUL', 'DIV', 'DA',
    'ANL', 'ORL', 'XRL', 'CLR', 'CPL', 'RL', 'RLC', 'RR', 'RRC', 'SWAP',
    'MOV', 'MOVC', 'MOVX', 'PUSH', 'POP', 'XCH', 'XCHD',
    'SETB', 'CLR', 'CPL', 'JB', 'JNB', 'JBC',
    'SJMP', 'LJMP', 'JMP', 'JZ', 'JNZ', 'JC', 'JNC', 'CJNE', 'DJNZ',
    'ACALL', 'LCALL', 'RET', 'RETI',
    'NOP'
  ];
  return typeof value === 'string' && validMnemonics.includes(value);
}

/** 检查是否为有效的标志位影响类型 */
export function isFlagEffect(value: unknown): value is FlagEffect {
  return typeof value === 'string' && 
         ['unchanged', 'set', 'clear', 'calculated', 'undefined'].includes(value);
}

// ============================================================================
// 复杂对象类型守卫
// ============================================================================

/** 检查是否为有效的程序状态字 */
export function isProgramStatusWord(value: unknown): value is ProgramStatusWord {
  if (typeof value !== 'object' || value === null) return false;
  
  const psw = value as Record<string, unknown>;
  return typeof psw.CY === 'boolean' &&
         typeof psw.AC === 'boolean' &&
         typeof psw.F0 === 'boolean' &&
         typeof psw.RS1 === 'boolean' &&
         typeof psw.RS0 === 'boolean' &&
         typeof psw.OV === 'boolean' &&
         typeof psw.F1 === 'boolean' &&
         typeof psw.P === 'boolean';
}

/** 检查是否为有效的操作数 */
export function isOperand(value: unknown): value is Operand {
  if (typeof value !== 'object' || value === null) return false;
  
  const operand = value as Record<string, unknown>;
  return ['register', 'immediate', 'address', 'bit'].includes(operand.type as string) &&
         typeof operand.value === 'number' &&
         [1, 2].includes(operand.size as number);
}

/** 检查是否为有效的解析指令 */
export function isParsedInstruction(value: unknown): value is ParsedInstruction {
  if (typeof value !== 'object' || value === null) return false;
  
  const instr = value as Record<string, unknown>;
  return isOpCode(instr.opcode) &&
         isMnemonic(instr.mnemonic) &&
         Array.isArray(instr.operands) &&
         instr.operands.every(isOperand) &&
         isInstructionLength(instr.length) &&
         isAddressingMode(instr.addressingMode) &&
         isInstructionCategory(instr.category) &&
         isCycleCount(instr.cycleCount) &&
         Array.isArray(instr.affectedFlags) &&
         typeof instr.description === 'string';
}

// ============================================================================
// 地址范围验证守卫
// ============================================================================

/** 检查地址是否在内部RAM范围内 */
export function isInternalRAMAddress(address: MemoryAddress): boolean {
  return address >= 0x00 && address <= 0x7F;
}

/** 检查地址是否在SFR范围内 */
export function isSFRAddress(address: MemoryAddress): boolean {
  return address >= 0x80 && address <= 0xFF;
}

/** 检查地址是否在位寻址RAM范围内 */
export function isBitAddressableRAMAddress(address: MemoryAddress): boolean {
  return address >= 0x20 && address <= 0x2F;
}

/** 检查位地址是否在RAM位寻址范围内 */
export function isRAMBitAddress(bitAddr: BitAddress): boolean {
  return bitAddr >= 0x00 && bitAddr <= 0x7F;
}

/** 检查位地址是否在SFR位寻址范围内 */
export function isSFRBitAddress(bitAddr: BitAddress): boolean {
  return bitAddr >= 0x80 && bitAddr <= 0xFF;
}

/** 检查是否为有效的工作寄存器编号 */
export function isWorkingRegisterNumber(reg: number): reg is 0|1|2|3|4|5|6|7 {
  return Number.isInteger(reg) && reg >= 0 && reg <= 7;
}

/** 检查是否为有效的寄存器组编号 */
export function isRegisterBankNumber(bank: number): bank is 0|1|2|3 {
  return Number.isInteger(bank) && bank >= 0 && bank <= 3;
}

// ============================================================================
// 数值范围验证守卫
// ============================================================================

/** 检查是否为有效的相对偏移量 */
export function isValidRelativeOffset(offset: number): boolean {
  return Number.isInteger(offset) && offset >= -128 && offset <= 127;
}

/** 检查是否为有效的11位地址 */
export function isValid11BitAddress(address: number): boolean {
  return Number.isInteger(address) && address >= 0 && address <= 0x7FF;
}

/** 检查是否为有效的堆栈指针值 */
export function isValidStackPointer(sp: number): boolean {
  return isRegister8(sp) && sp >= 0x07 && sp <= 0x7F;
}

/** 检查PC值是否有效 */
export function isValidProgramCounter(pc: number): boolean {
  return isRegister16(pc);
}

// ============================================================================
// 组合验证守卫
// ============================================================================

/** 验证寄存器值是否在指定范围内 */
export function isRegisterInRange(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && 
         Number.isInteger(value) && 
         value >= min && 
         value <= max;
}

/** 验证内存访问是否合法 */
export function isValidMemoryAccess(address: MemoryAddress, access: MemoryAccess): boolean {
  // 检查地址范围
  if (!isMemoryAddress(address)) return false;
  
  // 检查访问权限
  if (address >= 0x00 && address <= 0x7F) {
    // 内部RAM - 可读写
    return access === 'read_write';
  } else if (address >= 0x80 && address <= 0xFF) {
    // SFR - 大部分可读写，某些只读
    return access === 'read_write' || access === 'read_only';
  }
  
  return false;
}

/** 验证位操作是否合法 */
export function isValidBitOperation(bitAddr: BitAddress, operation: 'read' | 'write'): boolean {
  if (!isBitAddress(bitAddr)) return false;
  
  if (isRAMBitAddress(bitAddr)) {
    // RAM位寻址区域支持读写
    return true;
  } else if (isSFRBitAddress(bitAddr)) {
    // SFR位寻址需要检查具体寄存器
    const byteAddr = Math.floor((bitAddr - 0x80) / 8) * 8 + 0x80;
    const bitPosition = (bitAddr - 0x80) % 8;
    
    // 位寻址SFR寄存器地址
    const bitAddressableSFRs = [0x80, 0x88, 0x90, 0x98, 0xA0, 0xA8, 0xB0, 0xB8, 0xD0, 0xE0, 0xF0];
    return bitAddressableSFRs.includes(byteAddr);
  }
  
  return false;
}

// ============================================================================
// 指令验证守卫
// ============================================================================

/** 验证指令操作数数量是否匹配 */
export function hasValidOperandCount(
  instruction: Partial<InstructionFormat>, 
  actualOperands: readonly Operand[]
): boolean {
  if (!instruction.operands) return actualOperands.length === 0;
  return instruction.operands.length === actualOperands.length;
}

/** 验证指令操作数类型是否匹配 */
export function hasValidOperandTypes(
  instruction: Partial<InstructionFormat>,
  actualOperands: readonly Operand[]
): boolean {
  if (!instruction.operands) return actualOperands.length === 0;
  if (instruction.operands.length !== actualOperands.length) return false;
  
  return instruction.operands.every((expected, index) => {
    const actual = actualOperands[index];
    return actual.type === expected.type;
  });
}

/** 验证跳转目标地址是否有效 */
export function isValidJumpTarget(pc: Register16, targetAddr: Register16, instrLength: InstructionLength): boolean {
  // 检查目标地址是否为有效的程序地址
  if (!isValidProgramCounter(targetAddr)) return false;
  
  // 检查是否会造成无限循环到当前指令
  if (targetAddr === pc) return false;
  
  return true;
}

// ============================================================================
// 错误检查守卫
// ============================================================================

/** 检查是否会发生栈溢出 */
export function wouldCauseStackOverflow(currentSP: Register8, operation: 'push' | 'pop'): boolean {
  if (operation === 'push') {
    return currentSP >= 0x7F; // 栈顶限制
  } else {
    return currentSP <= 0x07; // 栈底限制
  }
}

/** 检查是否会发生除零错误 */
export function wouldCauseDivisionByZero(divisor: Register8): boolean {
  return divisor === 0;
}

/** 检查是否为无效指令 */
export function isInvalidInstruction(opcode: OpCode): boolean {
  // 8051中某些操作码是未定义的
  const undefinedOpcodes = [0xA5]; // 0xA5是保留的未定义指令
  return undefinedOpcodes.includes(opcode);
}

// ============================================================================
// 导出类型断言助手
// ============================================================================

/** 断言类型守卫 - 在类型守卫失败时抛出错误 */
export function assertRegister8(value: unknown): asserts value is Register8 {
  if (!isRegister8(value)) {
    throw new TypeError(`Expected Register8, got ${typeof value}: ${value}`);
  }
}

export function assertRegister16(value: unknown): asserts value is Register16 {
  if (!isRegister16(value)) {
    throw new TypeError(`Expected Register16, got ${typeof value}: ${value}`);
  }
}

export function assertMemoryAddress(value: unknown): asserts value is MemoryAddress {
  if (!isMemoryAddress(value)) {
    throw new TypeError(`Expected MemoryAddress, got ${typeof value}: ${value}`);
  }
}

export function assertBitAddress(value: unknown): asserts value is BitAddress {
  if (!isBitAddress(value)) {
    throw new TypeError(`Expected BitAddress, got ${typeof value}: ${value}`);
  }
}

export function assertOpCode(value: unknown): asserts value is OpCode {
  if (!isOpCode(value)) {
    throw new TypeError(`Expected OpCode, got ${typeof value}: ${value}`);
  }
}

export function assertParsedInstruction(value: unknown): asserts value is ParsedInstruction {
  if (!isParsedInstruction(value)) {
    throw new TypeError(`Expected ParsedInstruction, got invalid object`);
  }
}

// ============================================================================
// 综合验证函数
// ============================================================================

/** 
 * 综合验证CPU状态的一致性和有效性
 * @param state 部分CPU状态对象
 * @returns 验证结果
 */
export function validateCPUStateConsistency(state: {
  pc?: unknown;
  sp?: unknown;
  psw?: unknown;
  registers?: Record<string, unknown>;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // 验证PC
  if (state.pc !== undefined && !isValidProgramCounter(state.pc as number)) {
    errors.push(`Invalid program counter: ${state.pc}`);
  }
  
  // 验证SP
  if (state.sp !== undefined && !isValidStackPointer(state.sp as number)) {
    errors.push(`Invalid stack pointer: ${state.sp}`);
  }
  
  // 验证PSW
  if (state.psw !== undefined && !isProgramStatusWord(state.psw)) {
    errors.push('Invalid program status word structure');
  }
  
  // 验证寄存器值
  if (state.registers) {
    for (const [name, value] of Object.entries(state.registers)) {
      if (!isRegister8(value) && name !== 'DPTR') { // DPTR是16位
        errors.push(`Invalid register ${name}: ${value}`);
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/** 
 * 运行时类型安全包装器
 * @param guard 类型守卫函数
 * @param value 待验证的值
 * @param errorMessage 错误信息
 * @returns 验证通过的值
 */
export function safeTypeCheck<T>(
  guard: (value: unknown) => value is T,
  value: unknown,
  errorMessage?: string
): T {
  if (guard(value)) {
    return value;
  }
  throw new TypeError(errorMessage || `Type check failed for value: ${value}`);
}

// ============================================================================
// 解析器专用类型守卫函数
// ============================================================================

/**
 * 检查是否为8位立即数格式
 */
export function isImmediate8(operand: string): boolean {
  const trimmed = operand.trim();
  
  // #data格式检查
  if (!trimmed.startsWith('#')) {
    return false;
  }
  
  const valueStr = trimmed.substring(1);
  
  // 十六进制格式 (#FFH 或 #0xFF)
  if (valueStr.toUpperCase().endsWith('H')) {
    const hexValue = parseInt(valueStr.slice(0, -1), 16);
    return !isNaN(hexValue) && hexValue >= 0 && hexValue <= 0xFF;
  }
  
  if (valueStr.toLowerCase().startsWith('0x')) {
    const hexValue = parseInt(valueStr, 16);
    return !isNaN(hexValue) && hexValue >= 0 && hexValue <= 0xFF;
  }
  
  // 二进制格式 (#11110000B)
  if (valueStr.toUpperCase().endsWith('B')) {
    const binValue = parseInt(valueStr.slice(0, -1), 2);
    return !isNaN(binValue) && binValue >= 0 && binValue <= 0xFF;
  }
  
  // 十进制格式 (#255)
  const decValue = parseInt(valueStr, 10);
  return !isNaN(decValue) && decValue >= 0 && decValue <= 255;
}

/**
 * 检查是否为16位立即数格式
 */
export function isImmediate16(operand: string): boolean {
  const trimmed = operand.trim();
  
  if (!trimmed.startsWith('#')) {
    return false;
  }
  
  const valueStr = trimmed.substring(1);
  
  // 十六进制格式
  if (valueStr.toUpperCase().endsWith('H')) {
    const hexValue = parseInt(valueStr.slice(0, -1), 16);
    return !isNaN(hexValue) && hexValue >= 0 && hexValue <= 0xFFFF;
  }
  
  if (valueStr.toLowerCase().startsWith('0x')) {
    const hexValue = parseInt(valueStr, 16);
    return !isNaN(hexValue) && hexValue >= 0 && hexValue <= 0xFFFF;
  }
  
  // 十进制格式
  const decValue = parseInt(valueStr, 10);
  return !isNaN(decValue) && decValue >= 0 && decValue <= 65535;
}

/**
 * 检查是否为直接地址格式
 */
export function isDirectAddress(operand: string): boolean {
  const trimmed = operand.trim().toUpperCase();
  
  // SFR名称检查 (P0, P1, P2, P3, A, B, etc.)
  const sfrNames = [
    'P0', 'P1', 'P2', 'P3', 'PSW', 'ACC', 'B', 'SP', 'DPL', 'DPH',
    'PCON', 'TCON', 'TMOD', 'TL0', 'TL1', 'TH0', 'TH1',
    'SCON', 'SBUF', 'IE', 'IP', 'T2CON', 'RCAP2L', 'RCAP2H', 'TL2', 'TH2'
  ];
  
  if (sfrNames.includes(trimmed)) {
    return true;
  }
  
  // 直接地址数值 (00H - FFH)
  if (trimmed.endsWith('H')) {
    const value = parseInt(trimmed.slice(0, -1), 16);
    return !isNaN(value) && value >= 0 && value <= 0xFF;
  }
  
  if (trimmed.startsWith('0X')) {
    const value = parseInt(trimmed, 16);
    return !isNaN(value) && value >= 0 && value <= 0xFF;
  }
  
  // 十进制地址
  const decValue = parseInt(trimmed, 10);
  return !isNaN(decValue) && decValue >= 0 && decValue <= 255;
}

/**
 * 检查是否为位地址格式
 */
export function isBitAddressFormat(operand: string): boolean {
  const trimmed = operand.trim().toUpperCase();
  
  // 点表示法检查 (P0.0, ACC.7, etc.)
  if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    if (parts.length === 2) {
      const [port, bit] = parts;
      const bitNum = parseInt(bit, 10);
      
      // 检查端口名和位号
      const validPorts = ['P0', 'P1', 'P2', 'P3', 'PSW', 'ACC', 'B', 'TCON', 'SCON', 'IE', 'IP'];
      return validPorts.includes(port) && !isNaN(bitNum) && bitNum >= 0 && bitNum <= 7;
    }
  }
  
  // 位地址直接数值 (00H - 7FH for bit-addressable RAM, 80H - FFH for SFR bits)
  if (trimmed.endsWith('H')) {
    const value = parseInt(trimmed.slice(0, -1), 16);
    return !isNaN(value) && value >= 0 && value <= 0xFF;
  }
  
  const decValue = parseInt(trimmed, 10);
  return !isNaN(decValue) && decValue >= 0 && decValue <= 255;
}

/**
 * 检查是否为相对地址格式
 */
export function isRelativeAddress(operand: string): boolean {
  const trimmed = operand.trim();
  
  // 标签引用
  if (/^[A-Z_][A-Z0-9_]*$/i.test(trimmed)) {
    return true;
  }
  
  // 数值偏移 (-128 to +127)
  const value = parseInt(trimmed, 10);
  if (!isNaN(value)) {
    return value >= -128 && value <= 127;
  }
  
  // 十六进制偏移
  if (trimmed.toUpperCase().endsWith('H')) {
    const hexValue = parseInt(trimmed.slice(0, -1), 16);
    if (!isNaN(hexValue)) {
      // 转换为有符号字节
      const signedValue = hexValue > 127 ? hexValue - 256 : hexValue;
      return signedValue >= -128 && signedValue <= 127;
    }
  }
  
  return false;
}

/**
 * 检查操作数是否有效
 */
export function isValidOperand(operand: string, expectedType: OperandType): boolean {
  switch (expectedType) {
    case 'Register8':
      return isRegister8(operand.toUpperCase());
    case 'Register16':
      return isRegister16(operand.toUpperCase());
    case 'Immediate8':
      return isImmediate8(operand);
    case 'Immediate16':
      return isImmediate16(operand);
    case 'DirectAddress':
      return isDirectAddress(operand);
    case 'IndirectAddress':
      return /^@R[01]$/i.test(operand.trim());
    case 'BitAddress':
      return isBitAddressFormat(operand);
    case 'RelativeAddress':
      return isRelativeAddress(operand);
    case 'Code16':
      return isImmediate16(operand) || isRelativeAddress(operand);
    case 'Code11':
      // 11位代码地址检查
      const trimmed = operand.trim();
      if (trimmed.toUpperCase().endsWith('H')) {
        const value = parseInt(trimmed.slice(0, -1), 16);
        return !isNaN(value) && value >= 0 && value <= 0x7FF;
      }
      const decValue = parseInt(trimmed, 10);
      return !isNaN(decValue) && decValue >= 0 && decValue <= 2047;
    default:
      return false;
  }
}

/**
 * 断言操作数有效性
 */
export function assertValidOperand(operand: string, expectedType: OperandType): asserts operand is string {
  if (!isValidOperand(operand, expectedType)) {
    throw new TypeError(`Invalid operand "${operand}" for type ${expectedType}`);
  }
}