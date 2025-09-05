/**
 * 8051 模拟器执行引擎
 * 
 * 基于模块化架构的高性能执行引擎，集成了：
 * - Task 002 完成的高性能指令解析器
 * - Task 001 设计的强类型系统
 * - 优化的状态管理和指令执行
 * 
 * @version 2.0
 * @date 2025-09-03
 */

import { InstructionParser, getInstructionParser } from '@/lib/simulation/parsers/instruction-parser';
import type { ParseResult } from '@/lib/simulation/parsers/instruction-parser';
import type { CPUState, ExecutionResult, ExecutionError, ExecutionErrorType } from '@/types/cpu-types';
import type { ParsedInstruction } from '@/types/instruction-types';
import { CPUStateManager } from './cpu-state-manager';
import { InstructionExecutor } from './instruction-executor';
import { PeripheralController } from './peripheral-controller';
import { DebugController } from './debug-controller';

// ============================================================================
// 执行引擎配置
// ============================================================================

/** 执行引擎配置 */
export interface ExecutionEngineConfig {
  /** 最大执行步数限制（防止死循环） */
  readonly maxExecutionSteps: number;
  
  /** 启用调试模式 */
  readonly enableDebug: boolean;
  
  /** 循环检测窗口大小 */
  readonly loopDetectionWindow: number;
  
  /** 启用性能统计 */
  readonly enablePerformanceStats: boolean;
  
  /** 外设仿真配置 */
  readonly peripherals: {
    readonly enableTimers: boolean;
    readonly enableUART: boolean;
    readonly enableADC: boolean;
    readonly enablePWM: boolean;
  };
}

/** 默认执行引擎配置 */
const DEFAULT_CONFIG: ExecutionEngineConfig = {
  maxExecutionSteps: 100000,
  enableDebug: true,
  loopDetectionWindow: 100,
  enablePerformanceStats: true,
  peripherals: {
    enableTimers: true,
    enableUART: true,
    enableADC: true,
    enablePWM: true,
  }
};

// ============================================================================
// 执行状态枚举
// ============================================================================

/** 执行引擎状态 */
export enum EngineState {
  IDLE = 'idle',
  PARSING = 'parsing',
  RUNNING = 'running',
  PAUSED = 'paused',
  STOPPED = 'stopped',
  ERROR = 'error'
}

/** 执行统计信息 */
export interface ExecutionStats {
  readonly totalSteps: number;
  readonly totalCycles: number;
  readonly executionTimeMs: number;
  readonly averageStepsPerSecond: number;
  readonly parseTimeMs: number;
  readonly instructionCount: number;
}

// ============================================================================
// 主执行引擎类
// ============================================================================

export class ExecutionEngine {
  private readonly config: ExecutionEngineConfig;
  private readonly parser: InstructionParser;
  private readonly stateManager: CPUStateManager;
  private readonly executor: InstructionExecutor;
  private readonly peripheralController: PeripheralController;
  private readonly debugController: DebugController;
  
  private engineState: EngineState = EngineState.IDLE;
  private parseResult: ParseResult | null = null;
  private executionStats: ExecutionStats | null = null;
  
  // 性能监控
  private stepCount = 0;
  private cycleCount = 0;
  private startTime = 0;
  
  // 循环检测
  private pcHistory: number[] = [];

  constructor(config: Partial<ExecutionEngineConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    
    // 初始化各个模块
    this.parser = getInstructionParser();
    this.stateManager = new CPUStateManager();
    this.executor = new InstructionExecutor();
    this.peripheralController = new PeripheralController(this.config.peripherals);
    this.debugController = new DebugController();
    
    // 设置模块间的依赖关系
    this.executor.setStateManager(this.stateManager);
    this.executor.setPeripheralController(this.peripheralController);
  }

  // ============================================================================
  // 公共 API 方法
  // ============================================================================

  /**
   * 解析并执行汇编代码
   * @param code 汇编源代码
   * @returns 执行结果
   */
  public async execute(code: string): Promise<CPUState> {
    try {
      // 1. 解析代码
      await this.parseCode(code);
      
      // 2. 重置状态
      this.reset();
      
      // 3. 执行程序
      return await this.run();
      
    } catch (error) {
      this.engineState = EngineState.ERROR;
      throw this.createExecutionError('INVALID_INSTRUCTION', 
        `Execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * 单步执行
   * @returns 执行结果
   */
  public step(): ExecutionResult {
    if (this.engineState === EngineState.ERROR) {
      throw new Error('Cannot step: Engine is in error state');
    }

    if (!this.parseResult || this.parseResult.instructions.length === 0) {
      throw new Error('Cannot step: No instructions parsed');
    }

    try {
      this.engineState = EngineState.RUNNING;
      
      const currentState = this.stateManager.getState();
      const result = this.executeNextInstruction(currentState);
      
      // 应用新状态到状态管理器
      if (result.success) {
        this.stateManager.updateState(() => result.newState);
      }
      
      this.engineState = result.success ? EngineState.PAUSED : EngineState.ERROR;
      return result;
      
    } catch (error) {
      this.engineState = EngineState.ERROR;
      throw error;
    }
  }

  /**
   * 获取当前 CPU 状态
   * @returns CPU状态快照
   */
  public getState(): CPUState {
    return this.stateManager.getState();
  }

  /**
   * 获取执行统计信息
   * @returns 统计信息
   */
  public getStats(): ExecutionStats | null {
    return this.executionStats;
  }

  /**
   * 获取引擎状态
   * @returns 引擎状态
   */
  public getEngineState(): EngineState {
    return this.engineState;
  }

  /**
   * 重置执行引擎
   */
  public reset(): void {
    this.stateManager.reset();
    this.peripheralController.reset();
    this.debugController.reset();
    
    this.stepCount = 0;
    this.cycleCount = 0;
    this.pcHistory = [];
    this.executionStats = null;
    
    this.engineState = EngineState.IDLE;
  }

  /**
   * 设置断点
   * @param address 断点地址
   */
  public setBreakpoint(address: number): void {
    this.debugController.setBreakpoint(address);
  }

  /**
   * 清除断点
   * @param address 断点地址
   */
  public clearBreakpoint(address: number): void {
    this.debugController.clearBreakpoint(address);
  }

  /**
   * 获取解析结果
   * @returns 解析结果
   */
  public getParseResult(): ParseResult | null {
    return this.parseResult;
  }

  // ============================================================================
  // 私有实现方法
  // ============================================================================

  /**
   * 解析汇编代码
   * @param code 汇编源代码
   */
  private async parseCode(code: string): Promise<void> {
    this.engineState = EngineState.PARSING;
    
    const parseStart = performance.now();
    
    try {
      this.parseResult = this.parser.parseAssemblyCode(code);
      
      if (this.parseResult.errors.length > 0) {
        const errorMessages = this.parseResult.errors.map(e => e.message).join('; ');
        throw new Error(`Parse errors: ${errorMessages}`);
      }
      
      // 设置程序计数器到第一条指令
      if (this.parseResult.instructions.length > 0) {
        this.stateManager.setProgramCounter(this.parseResult.instructions[0].address);
      }
      
    } finally {
      const parseTime = performance.now() - parseStart;
      
      if (this.config.enablePerformanceStats) {
        console.log(`Code parsing completed in ${parseTime.toFixed(2)}ms`);
        console.log(`Parsed ${this.parseResult?.instructions.length || 0} instructions`);
        console.log(`Found ${this.parseResult?.labels.size || 0} labels`);
      }
    }
  }

  /**
   * 运行程序直到完成或出错
   * @returns CPU最终状态
   */
  private async run(): Promise<CPUState> {
    if (!this.parseResult) {
      throw new Error('Cannot run: No code parsed');
    }

    this.engineState = EngineState.RUNNING;
    this.startTime = performance.now();

    try {
      while (this.engineState === EngineState.RUNNING) {
        // 检查是否达到最大执行步数
        if (this.stepCount >= this.config.maxExecutionSteps) {
          throw this.createExecutionError('INVALID_INSTRUCTION', 
            `Maximum execution steps (${this.config.maxExecutionSteps}) exceeded`);
        }

        // 检查是否检测到循环
        if (this.detectInfiniteLoop()) {
          console.warn(`Infinite loop detected at PC: 0x${this.stateManager.getState().pc.toString(16).toUpperCase()}`);
          break;
        }

        // 执行下一条指令
        const result = this.executeNextInstruction(this.stateManager.getState());
        
        if (!result.success) {
          this.engineState = EngineState.ERROR;
          throw new Error(`Execution error: ${result.error?.message || 'Unknown error'}`);
        }

        // 应用新状态到状态管理器
        this.stateManager.updateState(() => result.newState);

        // 更新统计信息
        this.stepCount++;
        this.cycleCount += result.cyclesUsed;

        // 检查程序是否结束
        const currentState = result.newState;
        if (currentState.executionState === 'stopped' || 
            this.isExecutionComplete(currentState)) {
          this.engineState = EngineState.STOPPED;
          break;
        }

        // 检查断点
        if (this.debugController.hasBreakpoint(currentState.pc)) {
          this.engineState = EngineState.PAUSED;
          break;
        }

        // 周期性检查（避免完全阻塞UI）
        if (this.stepCount % 1000 === 0) {
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }

      // 生成执行统计
      this.generateExecutionStats();

      return this.stateManager.getState();

    } catch (error) {
      this.engineState = EngineState.ERROR;
      throw error;
    }
  }

  /**
   * 执行下一条指令
   * @param currentState 当前CPU状态
   * @returns 执行结果
   */
  private executeNextInstruction(currentState: CPUState): ExecutionResult {
    if (!this.parseResult) {
      throw new Error('Cannot execute: No instructions available');
    }

    // 记录PC历史用于循环检测
    this.pcHistory.push(currentState.pc);
    if (this.pcHistory.length > this.config.loopDetectionWindow) {
      this.pcHistory.shift();
    }

    // 查找当前PC对应的指令
    const instruction = this.parseResult.instructions.find(
      instr => instr.address === currentState.pc
    );

    if (!instruction) {
      // 检查是否程序执行完成
      if (this.isExecutionComplete(currentState)) {
        return {
          success: true,
          newState: {
            ...currentState,
            executionState: 'stopped'
          },
          cyclesUsed: 0,
          stateChanges: [],
          warnings: ['Program execution completed']
        };
      }

      // PC指向了无效地址
      return {
        success: false,
        newState: currentState,
        cyclesUsed: 0,
        stateChanges: [],
        error: this.createExecutionError('INVALID_ADDRESS', 
          `No instruction at PC: 0x${currentState.pc.toString(16).toUpperCase()}`),
        warnings: []
      };
    }

    // 执行指令
    return this.executor.execute(instruction, currentState, this.parseResult?.labels);
  }

  /**
   * 检测无限循环
   * @returns 是否检测到循环
   */
  private detectInfiniteLoop(): boolean {
    if (this.pcHistory.length < 10) {
      return false;
    }

    const currentPC = this.stateManager.getState().pc;
    const recentOccurrences = this.pcHistory.filter(pc => pc === currentPC).length;
    
    return recentOccurrences > 5;
  }

  /**
   * 检查程序执行是否完成
   * @param state CPU状态
   * @returns 是否完成
   */
  private isExecutionComplete(state: CPUState): boolean {
    if (!this.parseResult) {
      return true;
    }

    // 检查是否执行了END指令
    if (state.executionState === 'stopped') {
      return true;
    }

    // 检查PC是否超出了最大指令地址
    const maxAddress = Math.max(...this.parseResult.instructions.map(i => i.address));
    return state.pc > maxAddress;
  }

  /**
   * 生成执行统计信息
   */
  private generateExecutionStats(): void {
    const executionTime = performance.now() - this.startTime;
    
    this.executionStats = {
      totalSteps: this.stepCount,
      totalCycles: this.cycleCount,
      executionTimeMs: executionTime,
      averageStepsPerSecond: this.stepCount / (executionTime / 1000),
      parseTimeMs: 0, // 这里可以从解析阶段获取
      instructionCount: this.parseResult?.instructions.length || 0
    };

    if (this.config.enablePerformanceStats) {
      console.log(`Execution completed: ${this.stepCount} steps in ${executionTime.toFixed(2)}ms`);
      console.log(`Performance: ${this.executionStats.averageStepsPerSecond.toFixed(0)} steps/second`);
    }
  }

  /**
   * 创建执行错误
   * @param type 错误类型
   * @param message 错误消息
   * @returns 执行错误对象
   */
  private createExecutionError(type: ExecutionErrorType, message: string): ExecutionError {
    return {
      type,
      message,
      pc: this.stateManager.getState().pc,
      instruction: null,
      context: {
        stepCount: this.stepCount,
        cycleCount: this.cycleCount,
        engineState: this.engineState
      }
    };
  }
}

// ============================================================================
// 工厂函数
// ============================================================================

/**
 * 创建执行引擎实例
 * @param config 配置选项
 * @returns 执行引擎实例
 */
export function createExecutionEngine(config?: Partial<ExecutionEngineConfig>): ExecutionEngine {
  return new ExecutionEngine(config);
}

/**
 * 获取默认执行引擎配置
 * @returns 默认配置
 */
export function getDefaultConfig(): ExecutionEngineConfig {
  return { ...DEFAULT_CONFIG };
}