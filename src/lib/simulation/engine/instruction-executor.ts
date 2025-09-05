/**
 * 指令执行器
 * 
 * 基于策略模式的高性能指令执行引擎
 * 使用 Task 002 开发的解析器和 Task 001 设计的类型系统
 * 
 * @version 2.0
 * @date 2025-09-03
 */

import type { 
  CPUState, 
  ExecutionResult, 
  ExecutionError, 
  ExecutionErrorType,
  StateChange,
  Register8,
  Register16 
} from '@/types/cpu-types';

import type { 
  ParsedInstruction, 
  Mnemonic,
  OperandType 
} from '@/types/instruction-types';

import { CPUStateManager } from './cpu-state-manager';
import { PeripheralController } from './peripheral-controller';
import { INSTRUCTION_SET } from '@/lib/simulation/constants/instruction-set';

// ============================================================================
// 指令执行接口
// ============================================================================

/** 指令执行函数类型 */
export type InstructionHandler = (
  instruction: ParsedInstruction,
  state: CPUState,
  context: ExecutionContext
) => ExecutionResult;

/** 执行上下文 */
export interface ExecutionContext {
  readonly stateManager: CPUStateManager;
  readonly peripheralController: PeripheralController;
  readonly labels: Map<string, number>;
  readonly cycleCounter: number;
}

// ============================================================================
// 执行器配置
// ============================================================================

/** 执行器配置 */
export interface ExecutorConfig {
  /** 启用严格模式（更严格的类型检查和错误处理） */
  readonly strictMode: boolean;
  
  /** 启用指令计时 */
  readonly enableTiming: boolean;
  
  /** 启用操作数验证 */
  readonly validateOperands: boolean;
  
  /** 最大操作数值 */
  readonly maxOperandValue: number;
}

/** 默认执行器配置 */
const DEFAULT_EXECUTOR_CONFIG: ExecutorConfig = {
  strictMode: true,
  enableTiming: true,
  validateOperands: true,
  maxOperandValue: 0xFFFF
};

// ============================================================================
// 指令执行器类
// ============================================================================

export class InstructionExecutor {
  private readonly config: ExecutorConfig;
  private readonly instructionHandlers: Map<Mnemonic, InstructionHandler>;
  private stateManager?: CPUStateManager;
  private peripheralController?: PeripheralController;

  constructor(config: Partial<ExecutorConfig> = {}) {
    this.config = { ...DEFAULT_EXECUTOR_CONFIG, ...config };
    this.instructionHandlers = new Map();
    
    // 初始化指令处理器
    this.initializeHandlers();
  }

  // ============================================================================
  // 公共方法
  // ============================================================================

  /**
   * 设置状态管理器
   * @param stateManager 状态管理器实例
   */
  public setStateManager(stateManager: CPUStateManager): void {
    this.stateManager = stateManager;
  }

  /**
   * 设置外设控制器
   * @param peripheralController 外设控制器实例
   */
  public setPeripheralController(peripheralController: PeripheralController): void {
    this.peripheralController = peripheralController;
  }

  /**
   * 执行指令
   * @param instruction 要执行的指令
   * @param state 当前CPU状态
   * @returns 执行结果
   */
  public execute(instruction: ParsedInstruction, state: CPUState, labels?: Map<string, number>): ExecutionResult {
    if (!this.stateManager || !this.peripheralController) {
      throw new Error('State manager and peripheral controller must be set before execution');
    }

    const startTime = this.config.enableTiming ? performance.now() : 0;

    try {
      // 验证指令
      this.validateInstruction(instruction);

      // 创建执行上下文
      const context: ExecutionContext = {
        stateManager: this.stateManager,
        peripheralController: this.peripheralController,
        labels: labels || new Map(),
        cycleCounter: state.cycleCount
      };

      // 获取指令处理器
      const handler = this.instructionHandlers.get(instruction.mnemonic);
      if (!handler) {
        return this.createErrorResult(
          state,
          'INVALID_INSTRUCTION',
          `Unknown instruction: ${instruction.mnemonic}`,
          instruction
        );
      }

      // 执行指令
      const result = handler(instruction, state, context);

      // 记录执行时间
      if (this.config.enableTiming) {
        const executionTime = performance.now() - startTime;
        if (executionTime > 1) { // 只记录超过1ms的执行
          console.debug(`Instruction ${instruction.mnemonic} took ${executionTime.toFixed(2)}ms`);
        }
      }

      return result;

    } catch (error) {
      return this.createErrorResult(
        state,
        'INVALID_INSTRUCTION',
        `Execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        instruction
      );
    }
  }

  /**
   * 注册自定义指令处理器
   * @param mnemonic 指令助记符
   * @param handler 处理器函数
   */
  public registerHandler(mnemonic: Mnemonic, handler: InstructionHandler): void {
    this.instructionHandlers.set(mnemonic, handler);
  }

  /**
   * 获取支持的指令列表
   * @returns 指令助记符数组
   */
  public getSupportedInstructions(): Mnemonic[] {
    return Array.from(this.instructionHandlers.keys());
  }

  // ============================================================================
  // 私有方法 - 指令处理器初始化
  // ============================================================================

  /**
   * 初始化所有指令处理器
   */
  private initializeHandlers(): void {
    // 基础指令
    this.instructionHandlers.set('NOP', this.handleNOP.bind(this));
    this.instructionHandlers.set('END', this.handleEND.bind(this));
    
    // 数据传送指令
    this.instructionHandlers.set('MOV', this.handleMOV.bind(this));

    // 算术运算指令
    this.instructionHandlers.set('ADD', this.handleADD.bind(this));
    
    // 跳转指令
    this.instructionHandlers.set('SJMP', this.handleSJMP.bind(this));
  }

  // ============================================================================
  // 指令处理器实现
  // ============================================================================

  /**
   * 处理MOV指令
   */
  private handleMOV(instruction: ParsedInstruction, state: CPUState, context: ExecutionContext): ExecutionResult {
    if (instruction.operands.length !== 2) {
      return this.createErrorResult(state, 'INVALID_INSTRUCTION', 'MOV requires 2 operands', instruction);
    }

    const [dest, src] = instruction.operands;
    const stateChanges: StateChange[] = [];

    try {
      // 获取源操作数值
      const srcValue = this.getOperandValue(src, state);
      
      // 设置目标操作数值
      const newState = this.setOperandValue(dest, srcValue, state, stateChanges);
      
      // 更新PC
      const updatedState = this.updatePC(newState, instruction.length);

      return {
        success: true,
        newState: updatedState,
        cyclesUsed: instruction.cycles,
        stateChanges,
        warnings: []
      };

    } catch (error) {
      return this.createErrorResult(
        state,
        'INVALID_INSTRUCTION',
        `MOV execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        instruction
      );
    }
  }

  /**
   * 处理ADD指令
   */
  private handleADD(instruction: ParsedInstruction, state: CPUState, context: ExecutionContext): ExecutionResult {
    if (instruction.operands.length !== 2 || instruction.operands[0] !== 'A') {
      return this.createErrorResult(state, 'INVALID_INSTRUCTION', 'ADD requires A as first operand', instruction);
    }

    const [, src] = instruction.operands;
    const stateChanges: StateChange[] = [];

    try {
      const accValue = state.coreRegisters.A;
      const srcValue = this.getOperandValue(src, state);
      const result = accValue + srcValue;

      // 更新累加器
      const newA = result & 0xFF;
      let newState = { ...state };
      newState.coreRegisters = { ...newState.coreRegisters, A: newA };
      
      stateChanges.push({
        type: 'register',
        location: 'A',
        oldValue: accValue,
        newValue: newA,
        timestamp: Date.now()
      });

      // 更新标志位
      const newPSW = { ...newState.psw };
      newPSW.CY = result > 0xFF;
      newPSW.AC = ((accValue & 0x0F) + (srcValue & 0x0F)) > 0x0F;
      newPSW.OV = ((accValue ^ result) & (srcValue ^ result) & 0x80) !== 0;
      
      context.stateManager.updatePSW(newPSW);
      newState.psw = newPSW;

      // 更新PC
      const updatedState = this.updatePC(newState, instruction.length);

      return {
        success: true,
        newState: updatedState,
        cyclesUsed: instruction.cycles,
        stateChanges,
        warnings: []
      };

    } catch (error) {
      return this.createErrorResult(
        state,
        'INVALID_INSTRUCTION',
        `ADD execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        instruction
      );
    }
  }

  /**
   * 处理NOP指令
   */
  private handleNOP(instruction: ParsedInstruction, state: CPUState, context: ExecutionContext): ExecutionResult {
    const newState = this.updatePC(state, instruction.length);

    return {
      success: true,
      newState,
      cyclesUsed: instruction.cycles,
      stateChanges: [],
      warnings: []
    };
  }

  /**
   * 处理END指令
   */
  private handleEND(instruction: ParsedInstruction, state: CPUState, context: ExecutionContext): ExecutionResult {
    const newState = {
      ...state,
      executionState: 'stopped' as const
    };

    return {
      success: true,
      newState,
      cyclesUsed: instruction.cycles,
      stateChanges: [{
        type: 'pc' as const,
        location: 'execution_state',
        oldValue: 0,
        newValue: 1,
        timestamp: Date.now()
      }],
      warnings: ['Program terminated by END instruction']
    };
  }

  /**
   * 处理SJMP指令
   */
  private handleSJMP(instruction: ParsedInstruction, state: CPUState, context: ExecutionContext): ExecutionResult {
    if (instruction.operands.length !== 1) {
      return this.createErrorResult(state, 'INVALID_INSTRUCTION', 'SJMP requires 1 operand', instruction);
    }

    const [target] = instruction.operands;
    const stateChanges: StateChange[] = [];

    try {
      let targetAddress: number;

      // 检查是否是标签
      if (context.labels.has(target)) {
        targetAddress = context.labels.get(target)!;
      } else {
        // 尝试解析为相对地址
        targetAddress = this.parseAddress(target);
      }

      const newState = {
        ...state,
        pc: targetAddress
      };

      stateChanges.push({
        type: 'pc',
        location: 'PC',
        oldValue: state.pc,
        newValue: targetAddress,
        timestamp: Date.now()
      });

      return {
        success: true,
        newState,
        cyclesUsed: instruction.cycles,
        stateChanges,
        warnings: []
      };

    } catch (error) {
      return this.createErrorResult(
        state,
        'INVALID_ADDRESS',
        `SJMP execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        instruction
      );
    }
  }

  // ============================================================================
  // 辅助方法
  // ============================================================================

  /**
   * 获取操作数值
   * @param operand 操作数字符串
   * @param state 当前CPU状态
   * @returns 操作数值
   */
  private getOperandValue(operand: string, state: CPUState): number {
    const trimmed = operand.trim();

    // 立即数
    if (trimmed.startsWith('#')) {
      const value = trimmed.substring(1);
      return this.parseImmediate(value);
    }

    // 寄存器
    if (trimmed.toUpperCase() === 'A') {
      return state.coreRegisters.A;
    }

    if (trimmed.toUpperCase() === 'B') {
      return state.coreRegisters.B;
    }

    if (trimmed.match(/^R[0-7]$/i)) {
      const regNum = parseInt(trimmed[1], 10) as 0|1|2|3|4|5|6|7;
      return state.workingRegisters[`R${regNum}`];
    }

    // 间接寻址
    if (trimmed.match(/^@R[01]$/i)) {
      const regNum = parseInt(trimmed[2], 10) as 0|1;
      const address = state.workingRegisters[`R${regNum}`];
      return state.memory.internalRAM[address] || 0;
    }

    // 直接地址
    const address = this.parseAddress(trimmed);
    if (address < 128) {
      return state.memory.internalRAM[address] || 0;
    } else {
      return state.memory.specialFunctionRegisters.get(address) || 0;
    }
  }

  /**
   * 设置操作数值
   * @param operand 操作数字符串
   * @param value 要设置的值
   * @param state 当前CPU状态
   * @param stateChanges 状态变更记录
   * @returns 新的CPU状态
   */
  private setOperandValue(
    operand: string, 
    value: number, 
    state: CPUState, 
    stateChanges: StateChange[]
  ): CPUState {
    const trimmed = operand.trim();
    const newValue = value & 0xFF;
    let newState = { ...state };

    // 寄存器
    if (trimmed.toUpperCase() === 'A') {
      newState.coreRegisters = { ...newState.coreRegisters, A: newValue };
      stateChanges.push({
        type: 'register',
        location: 'A',
        oldValue: state.coreRegisters.A,
        newValue,
        timestamp: Date.now()
      });
      return newState;
    }

    if (trimmed.toUpperCase() === 'B') {
      newState.coreRegisters = { ...newState.coreRegisters, B: newValue };
      stateChanges.push({
        type: 'register',
        location: 'B',
        oldValue: state.coreRegisters.B,
        newValue,
        timestamp: Date.now()
      });
      return newState;
    }

    if (trimmed.match(/^R[0-7]$/i)) {
      const regNum = parseInt(trimmed[1], 10) as 0|1|2|3|4|5|6|7;
      const regName = `R${regNum}` as const;
      newState.workingRegisters = { ...newState.workingRegisters, [regName]: newValue };
      stateChanges.push({
        type: 'register',
        location: regName,
        oldValue: state.workingRegisters[regName],
        newValue,
        timestamp: Date.now()
      });
      return newState;
    }

    // 间接寻址
    if (trimmed.match(/^@R[01]$/i)) {
      const regNum = parseInt(trimmed[2], 10) as 0|1;
      const address = state.workingRegisters[`R${regNum}`];
      const newRAM = new Uint8Array(newState.memory.internalRAM);
      newRAM[address] = newValue;
      
      newState.memory = {
        ...newState.memory,
        internalRAM: newRAM,
        timestamp: Date.now()
      };
      
      stateChanges.push({
        type: 'memory',
        location: `@R${regNum}[${address}]`,
        oldValue: state.memory.internalRAM[address] || 0,
        newValue,
        timestamp: Date.now()
      });
      return newState;
    }

    // 直接地址
    const address = this.parseAddress(trimmed);
    if (address < 128) {
      const newRAM = new Uint8Array(newState.memory.internalRAM);
      newRAM[address] = newValue;
      newState.memory = {
        ...newState.memory,
        internalRAM: newRAM,
        timestamp: Date.now()
      };
    } else {
      const newSFRs = new Map(newState.memory.specialFunctionRegisters);
      newSFRs.set(address, newValue);
      newState.memory = {
        ...newState.memory,
        specialFunctionRegisters: newSFRs,
        timestamp: Date.now()
      };
    }

    stateChanges.push({
      type: 'memory',
      location: `0x${address.toString(16).toUpperCase()}`,
      oldValue: (address < 128) 
        ? (state.memory.internalRAM[address] || 0)
        : (state.memory.specialFunctionRegisters.get(address) || 0),
      newValue,
      timestamp: Date.now()
    });

    return newState;
  }

  /**
   * 解析立即数
   * @param value 立即数字符串
   * @returns 数值
   */
  private parseImmediate(value: string): number {
    if (value.endsWith('H') || value.endsWith('h')) {
      return parseInt(value.slice(0, -1), 16);
    }
    
    if (value.startsWith('0x') || value.startsWith('0X')) {
      return parseInt(value.slice(2), 16);
    }

    return parseInt(value, 10);
  }

  /**
   * 解析地址
   * @param address 地址字符串
   * @returns 地址值
   */
  private parseAddress(address: string): number {
    const trimmed = address.trim().toUpperCase();
    
    // 8051 符号地址映射表
    const symbolTable: Record<string, number> = {
      'P0': 0x80,    // Port 0
      'P1': 0x90,    // Port 1  
      'P2': 0xA0,    // Port 2
      'P3': 0xB0,    // Port 3
      'PSW': 0xD0,   // Program Status Word
      'ACC': 0xE0,   // Accumulator
      'B': 0xF0,     // B Register
      'SP': 0x81,    // Stack Pointer
      'DPL': 0x82,   // Data Pointer Low
      'DPH': 0x83,   // Data Pointer High
      'TCON': 0x88,  // Timer Control
      'TMOD': 0x89,  // Timer Mode
      'TL0': 0x8A,   // Timer 0 Low
      'TL1': 0x8B,   // Timer 1 Low  
      'TH0': 0x8C,   // Timer 0 High
      'TH1': 0x8D,   // Timer 1 High
      'SCON': 0x98,  // Serial Control
      'SBUF': 0x99,  // Serial Buffer
      'IE': 0xA8,    // Interrupt Enable
      'IP': 0xB8     // Interrupt Priority
    };
    
    // 检查是否是符号地址
    if (symbolTable[trimmed] !== undefined) {
      return symbolTable[trimmed];
    }
    
    // 十六进制格式 (XXH 或 0xXX)
    if (address.endsWith('H') || address.endsWith('h')) {
      return parseInt(address.slice(0, -1), 16);
    }
    
    if (address.startsWith('0x') || address.startsWith('0X')) {
      return parseInt(address.slice(2), 16);
    }

    // 十进制格式
    const decimalValue = parseInt(address, 10);
    if (!isNaN(decimalValue)) {
      return decimalValue;
    }
    
    throw new Error(`Invalid address format: ${address}`);
  }

  /**
   * 更新程序计数器
   * @param state 当前状态
   * @param increment 增量
   * @returns 新状态
   */
  private updatePC(state: CPUState, increment: number): CPUState {
    return {
      ...state,
      pc: (state.pc + increment) & 0xFFFF
    };
  }

  /**
   * 验证指令有效性
   * @param instruction 要验证的指令
   */
  private validateInstruction(instruction: ParsedInstruction): void {
    if (!instruction.mnemonic) {
      throw new Error('Invalid instruction: missing mnemonic');
    }

    if (this.config.validateOperands) {
      for (const operand of instruction.operands) {
        if (typeof operand !== 'string') {
          throw new Error(`Invalid operand type: ${typeof operand}`);
        }
      }
    }
  }

  /**
   * 创建错误结果
   * @param state 当前状态
   * @param errorType 错误类型
   * @param message 错误消息
   * @param instruction 出错的指令
   * @returns 错误结果
   */
  private createErrorResult(
    state: CPUState,
    errorType: ExecutionErrorType,
    message: string,
    instruction?: ParsedInstruction
  ): ExecutionResult {
    const error: ExecutionError = {
      type: errorType,
      message,
      pc: state.pc,
      instruction: instruction || null,
      context: {
        mnemonic: instruction?.mnemonic || 'unknown',
        operands: instruction?.operands || [],
        address: instruction?.address || state.pc
      }
    };

    return {
      success: false,
      newState: state,
      cyclesUsed: 0,
      stateChanges: [],
      error,
      warnings: []
    };
  }
}