/**
 * CPU 状态管理器
 * 
 * 基于不可变状态模式的高性能CPU状态管理系统
 * 支持状态快照、回滚、验证等功能
 * 
 * @version 2.0
 * @date 2025-09-03
 */

import type { 
  CPUState, 
  CPUStateConfig, 
  StateUpdater, 
  StateValidator,
  CoreRegisters,
  WorkingRegisters,
  DataPointer,
  ProgramStatusWord,
  MemoryState,
  InterruptState,
  ExecutionState,
  Register8,
  Register16,
  MemoryAddress
} from '@/types/cpu-types';

import { 
  DEFAULT_CPU_CONFIG, 
  MEMORY_LAYOUT, 
  REGISTER_ADDRESSES,
  RegisterBank
} from '@/types/cpu-types';

// ============================================================================
// 状态管理配置
// ============================================================================

/** 状态管理器配置 */
export interface StateManagerConfig {
  /** 启用状态历史记录 */
  readonly enableHistory: boolean;
  
  /** 历史记录最大长度 */
  readonly maxHistoryLength: number;
  
  /** 启用状态验证 */
  readonly enableValidation: boolean;
  
  /** 启用性能监控 */
  readonly enablePerformanceMonitoring: boolean;
}

/** 默认状态管理器配置 */
const DEFAULT_STATE_CONFIG: StateManagerConfig = {
  enableHistory: true,
  maxHistoryLength: 100,
  enableValidation: true,
  enablePerformanceMonitoring: false
};

// ============================================================================
// 状态变更记录
// ============================================================================

/** 状态快照 */
interface StateSnapshot {
  readonly state: CPUState;
  readonly timestamp: number;
  readonly step: number;
}

// ============================================================================
// CPU 状态管理器类
// ============================================================================

export class CPUStateManager {
  private currentState: CPUState;
  private readonly config: StateManagerConfig;
  private readonly stateHistory: StateSnapshot[] = [];
  private stepCounter = 0;

  constructor(
    initialConfig?: Partial<CPUStateConfig>,
    managerConfig?: Partial<StateManagerConfig>
  ) {
    this.config = { ...DEFAULT_STATE_CONFIG, ...managerConfig };
    this.currentState = this.createInitialState(initialConfig);
    
    // 记录初始状态
    if (this.config.enableHistory) {
      this.pushToHistory(this.currentState);
    }
  }

  // ============================================================================
  // 公共状态访问方法
  // ============================================================================

  /**
   * 获取当前CPU状态的只读副本
   * @returns 当前CPU状态
   */
  public getState(): CPUState {
    return this.deepFreeze({ ...this.currentState });
  }

  /**
   * 获取程序计数器值
   * @returns PC值
   */
  public getProgramCounter(): Register16 {
    return this.currentState.pc;
  }

  /**
   * 设置程序计数器值
   * @param pc 新的PC值
   */
  public setProgramCounter(pc: Register16): void {
    this.updateState(state => ({
      ...state,
      pc: pc & 0xFFFF
    }));
  }

  /**
   * 获取核心寄存器
   * @returns 核心寄存器状态
   */
  public getCoreRegisters(): CoreRegisters {
    return { ...this.currentState.coreRegisters };
  }

  /**
   * 获取工作寄存器组
   * @returns 工作寄存器状态
   */
  public getWorkingRegisters(): WorkingRegisters {
    return { ...this.currentState.workingRegisters };
  }

  /**
   * 获取程序状态字
   * @returns PSW状态
   */
  public getPSW(): ProgramStatusWord {
    return { ...this.currentState.psw };
  }

  /**
   * 获取当前寄存器组
   * @returns 当前寄存器组编号
   */
  public getCurrentRegisterBank(): RegisterBank {
    return this.currentState.workingRegisters.bank;
  }

  // ============================================================================
  // 状态更新方法
  // ============================================================================

  /**
   * 更新CPU状态
   * @param updater 状态更新函数
   */
  public updateState(updater: StateUpdater<CPUState>): void {
    const newState = updater(this.currentState);
    
    // 验证新状态
    if (this.config.enableValidation) {
      this.validateState(newState);
    }
    
    // 更新时间戳
    const updatedState = {
      ...newState,
      timestamp: Date.now()
    };
    
    // 保存到历史记录
    if (this.config.enableHistory) {
      this.pushToHistory(this.currentState);
    }
    
    this.currentState = updatedState;
    this.stepCounter++;
  }

  /**
   * 更新累加器
   * @param value 新值
   */
  public updateAccumulator(value: Register8): void {
    this.updateState(state => ({
      ...state,
      coreRegisters: {
        ...state.coreRegisters,
        A: value & 0xFF
      }
    }));
  }

  /**
   * 更新B寄存器
   * @param value 新值
   */
  public updateBRegister(value: Register8): void {
    this.updateState(state => ({
      ...state,
      coreRegisters: {
        ...state.coreRegisters,
        B: value & 0xFF
      }
    }));
  }

  /**
   * 更新堆栈指针
   * @param value 新值
   */
  public updateStackPointer(value: Register8): void {
    this.updateState(state => ({
      ...state,
      coreRegisters: {
        ...state.coreRegisters,
        SP: value & 0xFF
      }
    }));
  }

  /**
   * 更新数据指针
   * @param high 高8位
   * @param low 低8位
   */
  public updateDataPointer(high: Register8, low: Register8): void {
    this.updateState(state => ({
      ...state,
      coreRegisters: {
        ...state.coreRegisters,
        DPH: high & 0xFF,
        DPL: low & 0xFF
      },
      dataPointer: {
        value: ((high & 0xFF) << 8) | (low & 0xFF),
        high: high & 0xFF,
        low: low & 0xFF
      }
    }));
  }

  /**
   * 更新程序状态字
   * @param psw 新的PSW状态
   */
  public updatePSW(psw: Partial<ProgramStatusWord>): void {
    this.updateState(state => {
      const newPSW = { ...state.psw, ...psw };
      
      // 自动计算奇偶标志位
      const accumulator = state.coreRegisters.A;
      const parity = this.calculateParity(accumulator);
      
      // 更新寄存器组
      const bank = this.calculateRegisterBank(newPSW.RS1, newPSW.RS0);
      
      return {
        ...state,
        psw: { ...newPSW, P: parity },
        workingRegisters: {
          ...state.workingRegisters,
          bank
        }
      };
    });
  }

  /**
   * 更新工作寄存器
   * @param register 寄存器名称 (R0-R7)
   * @param value 新值
   */
  public updateWorkingRegister(register: `R${0|1|2|3|4|5|6|7}`, value: Register8): void {
    this.updateState(state => ({
      ...state,
      workingRegisters: {
        ...state.workingRegisters,
        [register]: value & 0xFF
      }
    }));
  }

  /**
   * 批量更新工作寄存器
   * @param registers 寄存器值对象
   */
  public updateWorkingRegisters(registers: Partial<Omit<WorkingRegisters, 'bank'>>): void {
    this.updateState(state => ({
      ...state,
      workingRegisters: {
        ...state.workingRegisters,
        ...registers
      }
    }));
  }

  /**
   * 更新内存
   * @param address 内存地址
   * @param value 新值
   */
  public updateMemory(address: MemoryAddress, value: Register8): void {
    if (address < 0 || address >= MEMORY_LAYOUT.INTERNAL_RAM_SIZE) {
      throw new Error(`Invalid internal RAM address: 0x${address.toString(16)}`);
    }

    this.updateState(state => {
      const newRAM = new Uint8Array(state.memory.internalRAM);
      newRAM[address] = value & 0xFF;
      
      return {
        ...state,
        memory: {
          ...state.memory,
          internalRAM: newRAM,
          timestamp: Date.now()
        }
      };
    });
  }

  /**
   * 更新特殊功能寄存器
   * @param address SFR地址
   * @param value 新值
   */
  public updateSFR(address: MemoryAddress, value: Register8): void {
    if (address < MEMORY_LAYOUT.SFR_START || address > MEMORY_LAYOUT.SFR_END) {
      throw new Error(`Invalid SFR address: 0x${address.toString(16)}`);
    }

    this.updateState(state => {
      const newSFRs = new Map(state.memory.specialFunctionRegisters);
      newSFRs.set(address, value & 0xFF);
      
      return {
        ...state,
        memory: {
          ...state.memory,
          specialFunctionRegisters: newSFRs,
          timestamp: Date.now()
        }
      };
    });
  }

  /**
   * 更新执行状态
   * @param executionState 新的执行状态
   */
  public updateExecutionState(executionState: ExecutionState): void {
    this.updateState(state => ({
      ...state,
      executionState
    }));
  }

  // ============================================================================
  // 历史记录和回滚
  // ============================================================================

  /**
   * 回滚到上一个状态
   * @returns 是否成功回滚
   */
  public rollback(): boolean {
    if (!this.config.enableHistory || this.stateHistory.length < 2) {
      return false;
    }

    // 移除当前状态，回滚到前一个状态
    this.stateHistory.pop();
    const previousSnapshot = this.stateHistory[this.stateHistory.length - 1];
    
    if (previousSnapshot) {
      this.currentState = previousSnapshot.state;
      this.stepCounter = previousSnapshot.step;
      return true;
    }

    return false;
  }

  /**
   * 回滚到指定步数
   * @param targetStep 目标步数
   * @returns 是否成功回滚
   */
  public rollbackToStep(targetStep: number): boolean {
    if (!this.config.enableHistory) {
      return false;
    }

    const targetSnapshot = this.stateHistory.find(s => s.step === targetStep);
    if (!targetSnapshot) {
      return false;
    }

    // 移除目标步数之后的所有历史记录
    const targetIndex = this.stateHistory.indexOf(targetSnapshot);
    this.stateHistory.splice(targetIndex + 1);

    this.currentState = targetSnapshot.state;
    this.stepCounter = targetSnapshot.step;
    
    return true;
  }

  /**
   * 获取状态历史记录
   * @returns 历史记录快照列表
   */
  public getHistory(): readonly StateSnapshot[] {
    return [...this.stateHistory];
  }

  /**
   * 清除历史记录
   */
  public clearHistory(): void {
    this.stateHistory.length = 0;
    // 重新添加当前状态
    this.pushToHistory(this.currentState);
  }

  // ============================================================================
  // 重置和初始化
  // ============================================================================

  /**
   * 重置到初始状态
   * @param config 可选的新配置
   */
  public reset(config?: Partial<CPUStateConfig>): void {
    this.currentState = this.createInitialState(config);
    this.stepCounter = 0;
    this.stateHistory.length = 0;
    
    if (this.config.enableHistory) {
      this.pushToHistory(this.currentState);
    }
  }

  // ============================================================================
  // 私有辅助方法
  // ============================================================================

  /**
   * 创建初始CPU状态
   * @param config 配置选项
   * @returns 初始CPU状态
   */
  private createInitialState(config?: Partial<CPUStateConfig>): CPUState {
    const cfg = { ...DEFAULT_CPU_CONFIG, ...config };

    const coreRegisters: CoreRegisters = {
      A: 0,
      B: 0,
      SP: cfg.initialSP || 0x07,
      DPL: 0,
      DPH: 0
    };

    const psw: ProgramStatusWord = {
      CY: false,
      AC: false,
      F0: false,
      RS1: false,
      RS0: false,
      OV: false,
      F1: false,
      P: false
    };

    const workingRegisters: WorkingRegisters = {
      R0: 0, R1: 0, R2: 0, R3: 0,
      R4: 0, R5: 0, R6: 0, R7: 0,
      bank: RegisterBank.BANK_0
    };

    const dataPointer: DataPointer = {
      value: 0,
      high: 0,
      low: 0
    };

    const memoryState: MemoryState = {
      internalRAM: new Uint8Array(MEMORY_LAYOUT.INTERNAL_RAM_SIZE),
      specialFunctionRegisters: new Map(),
      externalRAM: new Uint8Array(MEMORY_LAYOUT.EXTERNAL_MEMORY_SIZE),
      programMemory: new Uint8Array(MEMORY_LAYOUT.EXTERNAL_MEMORY_SIZE),
      timestamp: Date.now()
    };

    const interruptState: InterruptState = {
      IE: 0,
      IP: 0,
      pending: [],
      serving: null
    };

    return {
      pc: cfg.initialPC || 0x0000,
      psw,
      coreRegisters,
      workingRegisters,
      dataPointer,
      memory: memoryState,
      executionState: 'idle',
      cycleCount: 0,
      instructionCount: 0,
      lastInstruction: null,
      interrupts: interruptState,
      currentLine: 0,
      executionHistory: [],
      breakpoints: [],
      timestamp: Date.now()
    };
  }

  /**
   * 添加状态到历史记录
   * @param state 要添加的状态
   */
  private pushToHistory(state: CPUState): void {
    const snapshot: StateSnapshot = {
      state: this.deepClone(state),
      timestamp: Date.now(),
      step: this.stepCounter
    };

    this.stateHistory.push(snapshot);

    // 限制历史记录长度
    if (this.stateHistory.length > this.config.maxHistoryLength) {
      this.stateHistory.shift();
    }
  }

  /**
   * 验证状态有效性
   * @param state 要验证的状态
   */
  private validateState(state: CPUState): void {
    // PC范围检查
    if (state.pc < 0 || state.pc > 0xFFFF) {
      throw new Error(`Invalid PC value: ${state.pc}`);
    }

    // 寄存器值范围检查
    const registers = [
      state.coreRegisters.A, state.coreRegisters.B, state.coreRegisters.SP,
      state.coreRegisters.DPL, state.coreRegisters.DPH
    ];
    
    for (const value of registers) {
      if (value < 0 || value > 0xFF) {
        throw new Error(`Invalid register value: ${value}`);
      }
    }

    // 工作寄存器范围检查
    const workingRegValues = [
      state.workingRegisters.R0, state.workingRegisters.R1,
      state.workingRegisters.R2, state.workingRegisters.R3,
      state.workingRegisters.R4, state.workingRegisters.R5,
      state.workingRegisters.R6, state.workingRegisters.R7
    ];
    
    for (const value of workingRegValues) {
      if (value < 0 || value > 0xFF) {
        throw new Error(`Invalid working register value: ${value}`);
      }
    }
  }

  /**
   * 计算奇偶标志位
   * @param value 要计算的值
   * @returns 奇偶标志位
   */
  private calculateParity(value: number): boolean {
    let count = 0;
    let temp = value & 0xFF;
    
    while (temp) {
      count += temp & 1;
      temp >>= 1;
    }
    
    return (count & 1) === 1; // 奇数个1返回true
  }

  /**
   * 计算当前寄存器组
   * @param rs1 RS1标志位
   * @param rs0 RS0标志位
   * @returns 寄存器组编号
   */
  private calculateRegisterBank(rs1: boolean, rs0: boolean): RegisterBank {
    if (rs1 && rs0) return RegisterBank.BANK_3;
    if (rs1 && !rs0) return RegisterBank.BANK_2;
    if (!rs1 && rs0) return RegisterBank.BANK_1;
    return RegisterBank.BANK_0;
  }

  /**
   * 深拷贝对象
   * @param obj 要拷贝的对象
   * @returns 拷贝后的对象
   */
  private deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * 深度冻结对象
   * @param obj 要冻结的对象
   * @returns 冻结后的对象
   */
  private deepFreeze<T>(obj: T): T {
    // 不能冻结ArrayBuffer视图（如Uint8Array）
    if (obj instanceof Uint8Array || obj instanceof ArrayBuffer) {
      return obj;
    }
    
    Object.freeze(obj);
    
    Object.values(obj as any).forEach(value => {
      if (typeof value === 'object' && value !== null && 
          !(value instanceof Uint8Array) && !(value instanceof ArrayBuffer)) {
        this.deepFreeze(value);
      }
    });
    
    return obj;
  }
}