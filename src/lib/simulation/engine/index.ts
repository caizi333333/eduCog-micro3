/**
 * 8051 仿真引擎统一导出接口
 * 
 * 提供新一代模块化仿真引擎的统一访问接口
 * 基于 Task 001 的类型系统和 Task 002 的解析器
 * 
 * @version 2.0
 * @date 2025-09-03
 */

// Import for local factory functions
import { createExecutionEngine as _createExecutionEngine } from './execution-engine';

// ============================================================================
// 核心引擎导出
// ============================================================================

export { 
  ExecutionEngine, 
  createExecutionEngine, 
  getDefaultConfig,
  type ExecutionEngineConfig,
  type ExecutionStats,
  EngineState
} from './execution-engine';

export {
  CPUStateManager,
  type StateManagerConfig
} from './cpu-state-manager';

export {
  InstructionExecutor,
  type InstructionHandler,
  type ExecutionContext,
  type ExecutorConfig
} from './instruction-executor';

export {
  PeripheralController,
  type PeripheralConfig,
  type TimerState,
  type UARTState,
  type ADCState,
  type PWMState,
  type BuzzerState,
  type KeypadState,
  type LCDState,
  type StepperMotorState,
  type PeripheralStates
} from './peripheral-controller';

export {
  DebugController,
  type Breakpoint,
  type Watchpoint,
  type BreakpointCondition,
  type ExecutionHistoryEntry,
  type DebugStats,
  type DebugControllerConfig,
  BreakpointType
} from './debug-controller';

// ============================================================================
// 便捷工厂函数
// ============================================================================

/**
 * 创建完整配置的执行引擎
 * @param config 引擎配置
 * @returns 配置好的执行引擎实例
 */
export function createFullExecutionEngine(config?: {
  maxSteps?: number;
  enableDebug?: boolean;
  enablePerformanceStats?: boolean;
  peripherals?: Partial<PeripheralConfig>;
}): ExecutionEngine {
  const engineConfig = {
    maxExecutionSteps: config?.maxSteps || 100000,
    enableDebug: config?.enableDebug ?? true,
    loopDetectionWindow: 100,
    enablePerformanceStats: config?.enablePerformanceStats ?? true,
    peripherals: {
      enableTimers: true,
      enableUART: true,
      enableADC: true,
      enablePWM: true,
      ...config?.peripherals
    }
  };

  return _createExecutionEngine(engineConfig);
}

/**
 * 创建轻量级执行引擎（仅核心功能）
 * @returns 轻量级执行引擎实例
 */
export function createLightweightExecutionEngine(): ExecutionEngine {
  const config = {
    maxExecutionSteps: 50000,
    enableDebug: false,
    loopDetectionWindow: 50,
    enablePerformanceStats: false,
    peripherals: {
      enableTimers: false,
      enableUART: false,
      enableADC: false,
      enablePWM: false
    }
  };

  return createExecutionEngine(config);
}

/**
 * 创建教学用执行引擎（启用所有调试功能）
 * @returns 教学用执行引擎实例
 */
export function createEducationalExecutionEngine(): ExecutionEngine {
  const config = {
    maxExecutionSteps: 200000,
    enableDebug: true,
    loopDetectionWindow: 200,
    enablePerformanceStats: true,
    peripherals: {
      enableTimers: true,
      enableUART: true,
      enableADC: true,
      enablePWM: true
    }
  };

  return createExecutionEngine(config);
}

// ============================================================================
// 类型重新导出
// ============================================================================

// 从 cpu-types 重新导出常用类型
export type {
  CPUState,
  ExecutionResult,
  ExecutionError,
  ExecutionErrorType,
  StateChange,
  CoreRegisters,
  WorkingRegisters,
  DataPointer,
  ProgramStatusWord,
  MemoryState,
  InterruptState,
  ExecutionState,
  RegisterBank,
  Register8,
  Register16,
  MemoryAddress,
  CycleCount,
  CPUStateConfig
} from '@/types/cpu-types';

// 从 instruction-types 重新导出常用类型
export type {
  ParsedInstruction,
  Mnemonic,
  OpCode,
  OperandType,
  InstructionLength,
  AddressingMode,
  InstructionCategory,
  InstructionFlag,
  InstructionFormat
} from '@/types/instruction-types';

// ============================================================================
// 常量导出
// ============================================================================

/** 引擎版本信息 */
export const ENGINE_VERSION = {
  major: 2,
  minor: 0,
  patch: 0,
  build: '2025-09-03',
  codename: 'Refactored Engine'
} as const;

/** 支持的指令集版本 */
export const SUPPORTED_INSTRUCTION_SET_VERSION = '1.0' as const;

/** 默认配置预设 */
export const ENGINE_PRESETS = {
  FULL: 'full',
  LIGHTWEIGHT: 'lightweight',
  EDUCATIONAL: 'educational'
} as const;

// ============================================================================
// 兼容性适配器（用于渐进式迁移）
// ============================================================================

/**
 * 旧版模拟器兼容性适配器
 * 用于保持向后兼容性，允许渐进式迁移到新引擎
 */
export class LegacySimulatorAdapter {
  private engine: ExecutionEngine;

  constructor() {
    this.engine = createFullExecutionEngine();
  }

  /**
   * 运行代码（兼容旧版接口）
   * @param code 汇编代码
   * @returns 执行结果
   */
  public async run(code: string): Promise<any> {
    try {
      const finalState = await this.engine.execute(code);
      
      // 转换为旧版格式
      return {
        registers: {
          A: finalState.coreRegisters.A,
          B: finalState.coreRegisters.B,
          SP: finalState.coreRegisters.SP,
          DPL: finalState.coreRegisters.DPL,
          DPH: finalState.coreRegisters.DPH,
          ...finalState.workingRegisters
        },
        psw: finalState.psw,
        portValues: this.extractPortValues(finalState),
        leds: this.generateLEDPattern(finalState),
        terminated: finalState.executionState === 'stopped'
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * 单步执行（兼容旧版接口）
   * @returns 执行结果
   */
  public step(): any {
    const result = this.engine.step();
    const state = result.newState;
    
    return {
      registers: {
        A: state.coreRegisters.A,
        B: state.coreRegisters.B,
        SP: state.coreRegisters.SP,
        DPL: state.coreRegisters.DPL,
        DPH: state.coreRegisters.DPH,
        ...state.workingRegisters
      },
      psw: state.psw,
      portValues: this.extractPortValues(state),
      pc: state.pc,
      terminated: state.executionState === 'stopped'
    };
  }

  /**
   * 更新代码（兼容旧版接口）
   * @param code 汇编代码
   */
  public updateCode(code: string): void {
    // 新引擎不需要预先设置代码，但为了兼容性，我们可以验证代码格式
    if (!code || typeof code !== 'string') {
      throw new Error('Invalid code provided to updateCode');
    }
    // 这里可以进行代码预处理或验证，但新引擎在execute时处理代码
  }

  /**
   * 重置（兼容旧版接口）
   */
  public reset(): void {
    this.engine.reset();
  }

  /**
   * 获取状态（兼容旧版接口）
   * @returns 状态对象
   */
  public getState(): any {
    const state = this.engine.getState();
    
    return {
      registers: {
        A: state.coreRegisters.A,
        B: state.coreRegisters.B,
        SP: state.coreRegisters.SP,
        DPL: state.coreRegisters.DPL,
        DPH: state.coreRegisters.DPH,
        ...state.workingRegisters
      },
      psw: state.psw,
      portValues: this.extractPortValues(state),
      pc: state.pc,
      terminated: state.executionState === 'stopped',
      cycleCount: state.cycleCount,
      instructionCount: state.instructionCount
    };
  }

  // 私有辅助方法
  private extractPortValues(state: CPUState): Record<string, string> {
    // 从SFR中提取端口值
    const portValues: Record<string, string> = {};
    
    // P0 (0x80), P1 (0x90), P2 (0xA0), P3 (0xB0)
    const ports = [
      { name: 'P0', address: 0x80 },
      { name: 'P1', address: 0x90 },
      { name: 'P2', address: 0xA0 },
      { name: 'P3', address: 0xB0 }
    ];

    for (const port of ports) {
      const value = state.memory.specialFunctionRegisters.get(port.address) || 0xFF;
      portValues[port.name] = '0x' + value.toString(16).toUpperCase().padStart(2, '0');
    }

    return portValues;
  }

  private generateLEDPattern(state: CPUState): boolean[] {
    // 从P1端口生成LED模式（低电平点亮）
    const p1Value = state.memory.specialFunctionRegisters.get(0x90) || 0xFF;
    const pattern: boolean[] = [];
    
    for (let i = 0; i < 8; i++) {
      pattern.push(((p1Value >> i) & 1) === 0);
    }
    
    return pattern;
  }
}

// ============================================================================
// 工具函数
// ============================================================================

/**
 * 检查引擎兼容性
 * @param requiredVersion 所需的最低版本
 * @returns 是否兼容
 */
export function checkEngineCompatibility(requiredVersion: string): boolean {
  const [reqMajor, reqMinor] = requiredVersion.split('.').map(Number);
  const { major, minor } = ENGINE_VERSION;
  
  if (major > reqMajor) return true;
  if (major === reqMajor && minor >= reqMinor) return true;
  
  return false;
}

/**
 * 获取引擎信息
 * @returns 引擎信息对象
 */
export function getEngineInfo() {
  return {
    version: ENGINE_VERSION,
    supportedInstructionSet: SUPPORTED_INSTRUCTION_SET_VERSION,
    features: [
      'Modular Architecture',
      'High Performance Parsing',
      'Type-Safe Execution',
      'Advanced Debugging',
      'Peripheral Simulation',
      'Performance Profiling'
    ],
    compatibleWith: ['Legacy Simulator', 'Educational Tools', 'Production Systems']
  };
}