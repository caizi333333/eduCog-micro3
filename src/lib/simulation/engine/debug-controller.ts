/**
 * 调试控制器
 * 
 * 提供断点管理、单步执行、执行历史等调试功能
 * 支持条件断点、内存观察点、执行统计等高级调试特性
 * 
 * @version 2.0
 * @date 2025-09-03
 */

import type { 
  CPUState, 
  Register16, 
  MemoryAddress 
} from '@/types/cpu-types';

import type { ParsedInstruction } from '@/types/instruction-types';

// ============================================================================
// 调试类型定义
// ============================================================================

/** 断点类型 */
export enum BreakpointType {
  ADDRESS = 'address',           // 地址断点
  CONDITION = 'condition',       // 条件断点
  DATA = 'data',                // 数据断点（内存变化）
  INSTRUCTION = 'instruction'    // 指令断点
}

/** 断点条件 */
export interface BreakpointCondition {
  readonly type: 'register' | 'memory' | 'flag' | 'custom';
  readonly target: string;  // 寄存器名、内存地址等
  readonly operator: '==' | '!=' | '>' | '<' | '>=' | '<=';
  readonly value: number;
  readonly customExpression?: string; // 自定义条件表达式
}

/** 断点定义 */
export interface Breakpoint {
  readonly id: string;
  readonly type: BreakpointType;
  readonly address: Register16;
  readonly enabled: boolean;
  readonly condition?: BreakpointCondition;
  readonly hitCount: number;
  readonly hitLimit?: number; // 命中次数限制
  readonly description?: string;
  readonly createdAt: number;
  readonly lastHit?: number;
}

/** 观察点定义 */
export interface Watchpoint {
  readonly id: string;
  readonly target: string;  // 要观察的目标（寄存器名或内存地址）
  readonly oldValue: number;
  readonly newValue: number;
  readonly timestamp: number;
  readonly enabled: boolean;
  readonly condition?: BreakpointCondition;
}

/** 执行历史记录 */
export interface ExecutionHistoryEntry {
  readonly step: number;
  readonly instruction: ParsedInstruction;
  readonly stateBefore: CPUState;
  readonly stateAfter: CPUState;
  readonly timestamp: number;
  readonly cyclesUsed: number;
}

/** 调试统计信息 */
export interface DebugStats {
  readonly totalSteps: number;
  readonly totalCycles: number;
  readonly breakpointHits: number;
  readonly watchpointHits: number;
  readonly executionTime: number;
  readonly instructionFrequency: Map<string, number>;
  readonly hotSpots: readonly {
    readonly address: Register16;
    readonly count: number;
    readonly percentage: number;
  }[];
}

// ============================================================================
// 调试控制器配置
// ============================================================================

/** 调试控制器配置 */
export interface DebugControllerConfig {
  /** 启用执行历史记录 */
  readonly enableExecutionHistory: boolean;
  
  /** 最大历史记录长度 */
  readonly maxHistoryLength: number;
  
  /** 启用性能分析 */
  readonly enableProfiling: boolean;
  
  /** 启用指令频率统计 */
  readonly enableInstructionStats: boolean;
  
  /** 断点缓存大小 */
  readonly breakpointCacheSize: number;
}

/** 默认调试配置 */
const DEFAULT_DEBUG_CONFIG: DebugControllerConfig = {
  enableExecutionHistory: true,
  maxHistoryLength: 1000,
  enableProfiling: true,
  enableInstructionStats: true,
  breakpointCacheSize: 100
};

// ============================================================================
// 调试控制器类
// ============================================================================

export class DebugController {
  private readonly config: DebugControllerConfig;
  private readonly breakpoints: Map<string, Breakpoint> = new Map();
  private readonly watchpoints: Map<string, Watchpoint> = new Map();
  private readonly executionHistory: ExecutionHistoryEntry[] = [];
  private readonly instructionStats: Map<string, number> = new Map();
  private readonly addressHitCounts: Map<Register16, number> = new Map();
  
  private stepCounter = 0;
  private cycleCounter = 0;
  private breakpointHitCounter = 0;
  private watchpointHitCounter = 0;
  private debugStartTime = 0;
  
  // 缓存相关
  private breakpointCache: Set<Register16> = new Set();
  private lastStateSnapshot?: CPUState;

  constructor(config: Partial<DebugControllerConfig> = {}) {
    this.config = { ...DEFAULT_DEBUG_CONFIG, ...config };
    this.debugStartTime = Date.now();
  }

  // ============================================================================
  // 断点管理
  // ============================================================================

  /**
   * 设置地址断点
   * @param address 断点地址
   * @param condition 可选的断点条件
   * @param description 断点描述
   * @returns 断点ID
   */
  public setBreakpoint(
    address: Register16, 
    condition?: BreakpointCondition,
    description?: string
  ): string {
    const id = this.generateBreakpointId();
    
    const breakpoint: Breakpoint = {
      id,
      type: BreakpointType.ADDRESS,
      address,
      enabled: true,
      condition,
      hitCount: 0,
      description,
      createdAt: Date.now()
    };

    this.breakpoints.set(id, breakpoint);
    this.breakpointCache.add(address);
    
    return id;
  }

  /**
   * 设置条件断点
   * @param address 断点地址
   * @param condition 断点条件
   * @param description 断点描述
   * @returns 断点ID
   */
  public setConditionalBreakpoint(
    address: Register16,
    condition: BreakpointCondition,
    description?: string
  ): string {
    const id = this.generateBreakpointId();
    
    const breakpoint: Breakpoint = {
      id,
      type: BreakpointType.CONDITION,
      address,
      enabled: true,
      condition,
      hitCount: 0,
      description,
      createdAt: Date.now()
    };

    this.breakpoints.set(id, breakpoint);
    this.breakpointCache.add(address);
    
    return id;
  }

  /**
   * 清除断点
   * @param address 断点地址或断点ID
   * @returns 是否成功清除
   */
  public clearBreakpoint(address: Register16 | string): boolean {
    if (typeof address === 'string') {
      // 按ID清除
      const breakpoint = this.breakpoints.get(address);
      if (breakpoint) {
        this.breakpoints.delete(address);
        this.updateBreakpointCache();
        return true;
      }
    } else {
      // 按地址清除
      let cleared = false;
      for (const [id, breakpoint] of this.breakpoints) {
        if (breakpoint.address === address) {
          this.breakpoints.delete(id);
          cleared = true;
        }
      }
      if (cleared) {
        this.updateBreakpointCache();
      }
      return cleared;
    }
    
    return false;
  }

  /**
   * 启用/禁用断点
   * @param id 断点ID
   * @param enabled 是否启用
   * @returns 是否成功
   */
  public setBreakpointEnabled(id: string, enabled: boolean): boolean {
    const breakpoint = this.breakpoints.get(id);
    if (breakpoint) {
      this.breakpoints.set(id, { ...breakpoint, enabled });
      this.updateBreakpointCache();
      return true;
    }
    return false;
  }

  /**
   * 检查是否在断点处
   * @param address 当前地址
   * @param state 当前CPU状态
   * @returns 命中的断点信息
   */
  public checkBreakpoint(address: Register16, state: CPUState): Breakpoint | null {
    // 快速缓存检查
    if (!this.breakpointCache.has(address)) {
      return null;
    }

    for (const breakpoint of this.breakpoints.values()) {
      if (!breakpoint.enabled || breakpoint.address !== address) {
        continue;
      }

      // 检查命中次数限制
      if (breakpoint.hitLimit && breakpoint.hitCount >= breakpoint.hitLimit) {
        continue;
      }

      // 检查条件断点
      if (breakpoint.condition && !this.evaluateCondition(breakpoint.condition, state)) {
        continue;
      }

      // 断点命中
      const updatedBreakpoint: Breakpoint = {
        ...breakpoint,
        hitCount: breakpoint.hitCount + 1,
        lastHit: Date.now()
      };
      
      this.breakpoints.set(breakpoint.id, updatedBreakpoint);
      this.breakpointHitCounter++;
      
      return updatedBreakpoint;
    }

    return null;
  }

  /**
   * 获取所有断点
   * @returns 断点列表
   */
  public getBreakpoints(): readonly Breakpoint[] {
    return Array.from(this.breakpoints.values());
  }

  /**
   * 检查地址是否有断点
   * @param address 地址
   * @returns 是否有断点
   */
  public hasBreakpoint(address: Register16): boolean {
    return this.breakpointCache.has(address);
  }

  // ============================================================================
  // 观察点管理
  // ============================================================================

  /**
   * 设置观察点
   * @param target 观察目标
   * @param condition 可选的观察条件
   * @returns 观察点ID
   */
  public setWatchpoint(target: string, condition?: BreakpointCondition): string {
    const id = this.generateWatchpointId();
    
    const watchpoint: Watchpoint = {
      id,
      target,
      oldValue: 0,
      newValue: 0,
      timestamp: Date.now(),
      enabled: true,
      condition
    };

    this.watchpoints.set(id, watchpoint);
    return id;
  }

  /**
   * 清除观察点
   * @param id 观察点ID
   * @returns 是否成功
   */
  public clearWatchpoint(id: string): boolean {
    return this.watchpoints.delete(id);
  }

  /**
   * 检查观察点
   * @param stateBefore 执行前状态
   * @param stateAfter 执行后状态
   * @returns 触发的观察点列表
   */
  public checkWatchpoints(stateBefore: CPUState, stateAfter: CPUState): Watchpoint[] {
    const triggeredWatchpoints: Watchpoint[] = [];

    for (const watchpoint of this.watchpoints.values()) {
      if (!watchpoint.enabled) continue;

      const oldValue = this.getValueByTarget(watchpoint.target, stateBefore);
      const newValue = this.getValueByTarget(watchpoint.target, stateAfter);

      if (oldValue !== newValue) {
        // 检查条件
        if (watchpoint.condition && !this.evaluateCondition(watchpoint.condition, stateAfter)) {
          continue;
        }

        const updatedWatchpoint: Watchpoint = {
          ...watchpoint,
          oldValue,
          newValue,
          timestamp: Date.now()
        };

        this.watchpoints.set(watchpoint.id, updatedWatchpoint);
        triggeredWatchpoints.push(updatedWatchpoint);
        this.watchpointHitCounter++;
      }
    }

    return triggeredWatchpoints;
  }

  // ============================================================================
  // 执行历史
  // ============================================================================

  /**
   * 记录执行历史
   * @param instruction 执行的指令
   * @param stateBefore 执行前状态
   * @param stateAfter 执行后状态
   * @param cyclesUsed 使用的周期数
   */
  public recordExecution(
    instruction: ParsedInstruction,
    stateBefore: CPUState,
    stateAfter: CPUState,
    cyclesUsed: number
  ): void {
    if (!this.config.enableExecutionHistory) return;

    const entry: ExecutionHistoryEntry = {
      step: this.stepCounter++,
      instruction,
      stateBefore,
      stateAfter,
      timestamp: Date.now(),
      cyclesUsed
    };

    this.executionHistory.push(entry);

    // 限制历史长度
    if (this.executionHistory.length > this.config.maxHistoryLength) {
      this.executionHistory.shift();
    }

    this.cycleCounter += cyclesUsed;

    // 更新统计信息
    if (this.config.enableInstructionStats) {
      this.updateInstructionStats(instruction);
    }

    if (this.config.enableProfiling) {
      this.updateProfilingStats(instruction);
    }

    this.lastStateSnapshot = stateAfter;
  }

  /**
   * 获取执行历史
   * @param count 获取的记录数量
   * @returns 执行历史记录
   */
  public getExecutionHistory(count?: number): readonly ExecutionHistoryEntry[] {
    if (count) {
      return this.executionHistory.slice(-count);
    }
    return [...this.executionHistory];
  }

  /**
   * 清除执行历史
   */
  public clearExecutionHistory(): void {
    this.executionHistory.length = 0;
    this.stepCounter = 0;
    this.cycleCounter = 0;
  }

  // ============================================================================
  // 统计和分析
  // ============================================================================

  /**
   * 获取调试统计信息
   * @returns 统计信息
   */
  public getStats(): DebugStats {
    const hotSpots = this.calculateHotSpots();
    const executionTime = Date.now() - this.debugStartTime;

    return {
      totalSteps: this.stepCounter,
      totalCycles: this.cycleCounter,
      breakpointHits: this.breakpointHitCounter,
      watchpointHits: this.watchpointHitCounter,
      executionTime,
      instructionFrequency: new Map(this.instructionStats),
      hotSpots
    };
  }

  /**
   * 重置调试器
   */
  public reset(): void {
    this.breakpoints.clear();
    this.watchpoints.clear();
    this.executionHistory.length = 0;
    this.instructionStats.clear();
    this.addressHitCounts.clear();
    this.breakpointCache.clear();
    
    this.stepCounter = 0;
    this.cycleCounter = 0;
    this.breakpointHitCounter = 0;
    this.watchpointHitCounter = 0;
    this.debugStartTime = Date.now();
    this.lastStateSnapshot = undefined;
  }

  // ============================================================================
  // 私有辅助方法
  // ============================================================================

  /**
   * 生成断点ID
   * @returns 断点ID
   */
  private generateBreakpointId(): string {
    return `bp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 生成观察点ID
   * @returns 观察点ID
   */
  private generateWatchpointId(): string {
    return `wp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 更新断点缓存
   */
  private updateBreakpointCache(): void {
    this.breakpointCache.clear();
    for (const breakpoint of this.breakpoints.values()) {
      if (breakpoint.enabled) {
        this.breakpointCache.add(breakpoint.address);
      }
    }
  }

  /**
   * 评估条件表达式
   * @param condition 条件
   * @param state CPU状态
   * @returns 条件是否满足
   */
  private evaluateCondition(condition: BreakpointCondition, state: CPUState): boolean {
    try {
      const value = this.getValueByTarget(condition.target, state);
      
      switch (condition.operator) {
        case '==': return value === condition.value;
        case '!=': return value !== condition.value;
        case '>': return value > condition.value;
        case '<': return value < condition.value;
        case '>=': return value >= condition.value;
        case '<=': return value <= condition.value;
        default: return false;
      }
    } catch {
      return false;
    }
  }

  /**
   * 根据目标名称获取值
   * @param target 目标名称
   * @param state CPU状态
   * @returns 目标值
   */
  private getValueByTarget(target: string, state: CPUState): number {
    const targetUpper = target.toUpperCase();

    // 核心寄存器
    if (targetUpper === 'A') return state.coreRegisters.A;
    if (targetUpper === 'B') return state.coreRegisters.B;
    if (targetUpper === 'SP') return state.coreRegisters.SP;
    if (targetUpper === 'DPL') return state.coreRegisters.DPL;
    if (targetUpper === 'DPH') return state.coreRegisters.DPH;

    // 工作寄存器
    if (targetUpper.match(/^R[0-7]$/)) {
      const regName = targetUpper as keyof typeof state.workingRegisters;
      return state.workingRegisters[regName];
    }

    // 标志位
    if (targetUpper === 'CY') return state.psw.CY ? 1 : 0;
    if (targetUpper === 'AC') return state.psw.AC ? 1 : 0;
    if (targetUpper === 'OV') return state.psw.OV ? 1 : 0;

    // PC
    if (targetUpper === 'PC') return state.pc;

    // 尝试解析为地址
    try {
      const address = parseInt(target.replace(/H/i, ''), 16);
      if (address < 128) {
        return state.memory.internalRAM[address] || 0;
      } else {
        return state.memory.specialFunctionRegisters.get(address) || 0;
      }
    } catch {
      return 0;
    }
  }

  /**
   * 更新指令统计
   * @param instruction 指令
   */
  private updateInstructionStats(instruction: ParsedInstruction): void {
    const mnemonic = instruction.mnemonic;
    const count = this.instructionStats.get(mnemonic) || 0;
    this.instructionStats.set(mnemonic, count + 1);
  }

  /**
   * 更新性能分析统计
   * @param instruction 指令
   */
  private updateProfilingStats(instruction: ParsedInstruction): void {
    const address = instruction.address;
    const count = this.addressHitCounts.get(address) || 0;
    this.addressHitCounts.set(address, count + 1);
  }

  /**
   * 计算热点地址
   * @returns 热点地址列表
   */
  private calculateHotSpots(): readonly { readonly address: Register16; readonly count: number; readonly percentage: number }[] {
    const totalHits = Array.from(this.addressHitCounts.values()).reduce((sum, count) => sum + count, 0);
    
    if (totalHits === 0) return [];

    return Array.from(this.addressHitCounts.entries())
      .map(([address, count]) => ({
        address,
        count,
        percentage: (count / totalHits) * 100
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // 返回前10个热点
  }
}