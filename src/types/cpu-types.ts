/**
 * 8051 CPU核心类型定义
 * 
 * 定义了新仿真引擎的核心数据结构和接口
 * 支持完整的8051微控制器仿真
 * 
 * @version 1.0
 * @date 2025-09-03
 */

// ============================================================================
// 基础数据类型
// ============================================================================

/** 8位寄存器值 */
export type Register8 = number; // 0-255

/** 16位寄存器值 */
export type Register16 = number; // 0-65535

/** 内存地址 */
export type MemoryAddress = number; // 0-65535

/** 位地址 */
export type BitAddress = number; // 0-255

/** 机器周期数 */
export type CycleCount = number;

// ============================================================================
// 程序状态字 (PSW) - 0xD0
// ============================================================================

/** 程序状态字标志位 */
export interface ProgramStatusWord {
  /** Bit 7 - 进位标志 */
  readonly CY: boolean;
  
  /** Bit 6 - 辅助进位标志 */
  readonly AC: boolean;
  
  /** Bit 5 - 用户标志0 */
  readonly F0: boolean;
  
  /** Bit 4 - 寄存器选择位1 */
  readonly RS1: boolean;
  
  /** Bit 3 - 寄存器选择位0 */
  readonly RS0: boolean;
  
  /** Bit 2 - 溢出标志 */
  readonly OV: boolean;
  
  /** Bit 1 - 用户标志1 (保留) */
  readonly F1: boolean;
  
  /** Bit 0 - 奇偶标志 (只读，自动计算) */
  readonly P: boolean;
}

/** 寄存器组选择 (基于RS1, RS0) */
export enum RegisterBank {
  BANK_0 = 0, // RS1=0, RS0=0, 地址 0x00-0x07
  BANK_1 = 1, // RS1=0, RS0=1, 地址 0x08-0x0F  
  BANK_2 = 2, // RS1=1, RS0=0, 地址 0x10-0x17
  BANK_3 = 3  // RS1=1, RS0=1, 地址 0x18-0x1F
}

// ============================================================================
// 寄存器系统
// ============================================================================

/** 8051核心寄存器 */
export interface CoreRegisters {
  /** 累加器 - 0xE0 */
  readonly A: Register8;
  
  /** B寄存器 - 0xF0 */
  readonly B: Register8;
  
  /** 堆栈指针 - 0x81 */
  readonly SP: Register8;
  
  /** 数据指针低8位 - 0x82 */
  readonly DPL: Register8;
  
  /** 数据指针高8位 - 0x83 */
  readonly DPH: Register8;
}

/** 数据指针 (DPTR = DPH:DPL) */
export interface DataPointer {
  readonly value: Register16;
  readonly high: Register8; // DPH
  readonly low: Register8;  // DPL
}

/** 工作寄存器组 (R0-R7) */
export interface WorkingRegisters {
  readonly R0: Register8;
  readonly R1: Register8;
  readonly R2: Register8;
  readonly R3: Register8;
  readonly R4: Register8;
  readonly R5: Register8;
  readonly R6: Register8;
  readonly R7: Register8;
  readonly bank: RegisterBank;
}

// ============================================================================
// 内存系统
// ============================================================================

/** 内存区域类型 */
export enum MemoryRegion {
  INTERNAL_RAM = 'internal_ram',     // 0x00-0x7F
  SFR = 'sfr',                       // 0x80-0xFF  
  EXTERNAL_RAM = 'external_ram',     // 0x0000-0xFFFF
  PROGRAM_MEMORY = 'program_memory', // 0x0000-0xFFFF
  BIT_ADDRESSABLE = 'bit_addressable' // 位寻址区域
}

/** 内存访问权限 */
export enum MemoryAccess {
  READ_ONLY = 'read_only',
  WRITE_ONLY = 'write_only', 
  READ_WRITE = 'read_write',
  NO_ACCESS = 'no_access'
}

/** 内存区域定义 */
export interface MemoryRegionInfo {
  readonly start: MemoryAddress;
  readonly end: MemoryAddress;
  readonly size: number;
  readonly access: MemoryAccess;
  readonly description: string;
}

/** 内存状态快照 */
export interface MemoryState {
  readonly internalRAM: Uint8Array;    // 128字节内部RAM
  readonly specialFunctionRegisters: Map<MemoryAddress, Register8>; // SFR寄存器
  readonly externalRAM: Uint8Array;    // 64KB外部RAM
  readonly programMemory: Uint8Array;  // 64KB程序存储器
  readonly timestamp: number;          // 状态时间戳
}

// ============================================================================  
// 指令系统
// ============================================================================

/** 指令长度 */
export enum InstructionLength {
  ONE_BYTE = 1,
  TWO_BYTE = 2,
  THREE_BYTE = 3
}

/** 寻址模式 */
export enum AddressingMode {
  REGISTER = 'register',        // MOV A, R0
  DIRECT = 'direct',           // MOV A, 30H  
  INDIRECT = 'indirect',       // MOV A, @R0
  IMMEDIATE = 'immediate',     // MOV A, #55H
  INDEXED = 'indexed',         // MOVC A, @A+DPTR
  RELATIVE = 'relative',       // SJMP $+5
  ABSOLUTE = 'absolute',       // LJMP 1000H
  BIT = 'bit'                  // SETB 20H.0
}

/** 指令分类 */
export enum InstructionCategory {
  ARITHMETIC = 'arithmetic',      // ADD, SUB, MUL, DIV等
  LOGICAL = 'logical',           // ANL, ORL, XRL等
  DATA_TRANSFER = 'data_transfer', // MOV系列
  BIT_OPERATIONS = 'bit_operations', // SETB, CLR, CPL等
  PROGRAM_CONTROL = 'program_control', // JMP, CALL, RET等
  SPECIAL = 'special'            // NOP, SWAP等
}

/** 操作数类型 */
export interface Operand {
  readonly type: 'register' | 'immediate' | 'address' | 'bit';
  readonly value: number;
  readonly size: 1 | 2; // 字节数
}

/** 解析后的指令 */
export interface ParsedInstruction {
  readonly opcode: number;
  readonly mnemonic: string;
  readonly operands: readonly Operand[];
  readonly length: InstructionLength;
  readonly addressingMode: AddressingMode;
  readonly category: InstructionCategory;
  readonly cycleCount: CycleCount;
  readonly affectedFlags: readonly (keyof ProgramStatusWord)[];
  readonly description: string;
}

// ============================================================================
// CPU状态
// ============================================================================

/** 执行状态 */
export enum ExecutionState {
  IDLE = 'idle',           // 空闲状态
  RUNNING = 'running',     // 正在执行
  PAUSED = 'paused',       // 暂停状态
  STOPPED = 'stopped',     // 停止状态
  ERROR = 'error',         // 错误状态
  BREAKPOINT = 'breakpoint' // 断点状态
}

/** 中断状态 */
export interface InterruptState {
  readonly IE: Register8;   // 中断允许寄存器
  readonly IP: Register8;   // 中断优先级寄存器
  readonly pending: readonly string[]; // 待处理中断队列
  readonly serving: string | null;     // 当前处理的中断
}

/** 完整的CPU状态 */
export interface CPUState {
  // 核心状态
  readonly pc: Register16;              // 程序计数器
  readonly psw: ProgramStatusWord;      // 程序状态字
  readonly coreRegisters: CoreRegisters; // 核心寄存器
  readonly workingRegisters: WorkingRegisters; // 工作寄存器
  readonly dataPointer: DataPointer;    // 数据指针
  
  // 内存状态
  readonly memory: MemoryState;         // 内存状态
  
  // 执行状态
  readonly executionState: ExecutionState; // 执行状态
  readonly cycleCount: number;          // 总执行周期数
  readonly instructionCount: number;    // 总执行指令数
  readonly lastInstruction: ParsedInstruction | null; // 最后执行的指令
  
  // 中断状态
  readonly interrupts: InterruptState;  // 中断系统状态
  
  // 调试信息
  readonly currentLine: number;         // 当前源码行号
  readonly executionHistory: readonly ParsedInstruction[]; // 执行历史
  readonly breakpoints: readonly Register16[]; // 断点列表
  
  // 时间戳
  readonly timestamp: number;           // 状态创建时间
}

// ============================================================================
// 执行结果
// ============================================================================

/** 状态变更记录 */
export interface StateChange {
  readonly type: 'register' | 'memory' | 'flag' | 'pc';
  readonly location: string;            // 变更位置描述
  readonly oldValue: number | boolean;  // 原值
  readonly newValue: number | boolean;  // 新值
  readonly timestamp: number;           // 变更时间
}

/** 指令执行结果 */
export interface ExecutionResult {
  readonly success: boolean;            // 执行是否成功
  readonly newState: CPUState;         // 新的CPU状态
  readonly cyclesUsed: CycleCount;     // 消耗的机器周期
  readonly stateChanges: readonly StateChange[]; // 状态变更列表
  readonly error?: ExecutionError;      // 错误信息(如有)
  readonly warnings: readonly string[]; // 警告信息
}

/** 执行错误类型 */
export enum ExecutionErrorType {
  INVALID_INSTRUCTION = 'invalid_instruction',
  INVALID_ADDRESS = 'invalid_address',
  STACK_OVERFLOW = 'stack_overflow',
  STACK_UNDERFLOW = 'stack_underflow',
  DIVISION_BY_ZERO = 'division_by_zero',
  INVALID_BIT_ADDRESS = 'invalid_bit_address',
  MEMORY_ACCESS_VIOLATION = 'memory_access_violation'
}

/** 执行错误信息 */
export interface ExecutionError {
  readonly type: ExecutionErrorType;
  readonly message: string;
  readonly pc: Register16;              // 出错时的PC值
  readonly instruction: ParsedInstruction | null; // 出错的指令
  readonly context: Record<string, unknown>; // 错误上下文
}

// ============================================================================
// 性能统计
// ============================================================================

/** 执行统计信息 */
export interface ExecutionStats {
  readonly totalInstructions: number;   // 总执行指令数
  readonly totalCycles: number;         // 总机器周期数
  readonly executionTime: number;       // 总执行时间(毫秒)
  readonly instructionsPerSecond: number; // 指令/秒
  readonly cyclesPerSecond: number;     // 周期/秒
  readonly averageCyclesPerInstruction: number; // 平均每指令周期数
  
  // 指令分类统计
  readonly instructionCategoryStats: Map<InstructionCategory, number>;
  readonly addressingModeStats: Map<AddressingMode, number>;
  
  // 性能热点
  readonly hotSpots: readonly {
    readonly pc: Register16;
    readonly count: number;
    readonly totalCycles: number;
  }[];
}

// ============================================================================
// 工厂函数和工具类型
// ============================================================================

/** CPU状态创建配置 */
export interface CPUStateConfig {
  readonly initialPC?: Register16;
  readonly initialSP?: Register8;
  readonly initialRegisters?: Partial<CoreRegisters>;
  readonly memorySize?: number;
  readonly enableInterrupts?: boolean;
}

/** 状态更新函数类型 */
export type StateUpdater<T> = (current: T) => T;

/** 状态验证函数类型 */
export type StateValidator = (state: CPUState) => readonly string[];

/** 指令执行器函数类型 */
export type InstructionExecutor = (
  instruction: ParsedInstruction,
  state: CPUState
) => ExecutionResult;

// ============================================================================
// 常量定义
// ============================================================================

/** 8051内存布局常量 */
export const MEMORY_LAYOUT = {
  // 内部RAM
  INTERNAL_RAM_START: 0x00,
  INTERNAL_RAM_END: 0x7F,
  INTERNAL_RAM_SIZE: 128,
  
  // 特殊功能寄存器
  SFR_START: 0x80,
  SFR_END: 0xFF,
  SFR_SIZE: 128,
  
  // 位寻址区域
  BIT_ADDRESSABLE_START: 0x20,
  BIT_ADDRESSABLE_END: 0x2F,
  BIT_ADDRESSABLE_SIZE: 16,
  
  // 外部存储器
  EXTERNAL_MEMORY_SIZE: 0x10000, // 64KB
  
  // 堆栈
  STACK_START: 0x08,    // 默认堆栈起始位置
  STACK_MAX: 0x7F       // 堆栈最大位置
} as const;

/** 重要寄存器地址 */
export const REGISTER_ADDRESSES = {
  SP: 0x81,    // 堆栈指针
  DPL: 0x82,   // 数据指针低位
  DPH: 0x83,   // 数据指针高位  
  PSW: 0xD0,   // 程序状态字
  ACC: 0xE0,   // 累加器
  B: 0xF0      // B寄存器
} as const;

/** 默认CPU状态配置 */
export const DEFAULT_CPU_CONFIG: CPUStateConfig = {
  initialPC: 0x0000,
  initialSP: 0x07,
  memorySize: 0x10000,
  enableInterrupts: true
} as const;