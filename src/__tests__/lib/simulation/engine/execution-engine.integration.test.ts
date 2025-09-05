/**
 * 执行引擎集成测试
 * 
 * 测试新一代模块化执行引擎的完整功能
 * 包括指令解析、状态管理、外设仿真等
 * 
 * @version 2.0
 * @date 2025-09-03
 */

import { 
  ExecutionEngine, 
  createExecutionEngine, 
  createFullExecutionEngine,
  createLightweightExecutionEngine,
  createEducationalExecutionEngine,
  LegacySimulatorAdapter,
  EngineState 
} from '@/lib/simulation/engine';

describe('ExecutionEngine Integration Tests', () => {
  let engine: ExecutionEngine;

  beforeEach(() => {
    engine = createExecutionEngine();
  });

  afterEach(() => {
    engine.reset();
  });

  describe('基础功能测试', () => {
    test('应该能解析并执行简单的NOP指令', async () => {
      const code = 'NOP';
      
      // 先解析代码
      await engine.execute(code);
      
      // 检查最终状态，由于只有一条NOP指令，执行完程序会停止
      const finalState = engine.getState();
      expect(finalState.pc).toBe(1); // PC应该从0变为1
    });

    test('应该能解析并执行MOV指令', async () => {
      const code = `
        MOV A, #55H
        END
      `;
      
      const finalState = await engine.execute(code);
      
      expect(finalState.coreRegisters.A).toBe(0x55);
      expect(finalState.executionState).toBe('stopped');
    });

    test('应该能处理标签和跳转', async () => {
      const code = `
        MAIN:
          MOV A, #10H
          SJMP MAIN
      `;
      
      // 应该检测到循环并停止
      const finalState = await engine.execute(code);
      expect(finalState.coreRegisters.A).toBe(0x10);
    });

    test('应该能执行算术运算', async () => {
      const code = `
        MOV A, #10H
        ADD A, #05H
        END
      `;
      
      const finalState = await engine.execute(code);
      
      expect(finalState.coreRegisters.A).toBe(0x15);
      expect(finalState.psw.CY).toBe(false);
      expect(finalState.psw.AC).toBe(false);
    });
  });

  describe('状态管理测试', () => {
    test('应该正确管理CPU状态', async () => {
      const code = `
        MOV A, #FFH
        MOV B, #01H
        ADD A, B
        END
      `;
      
      const finalState = await engine.execute(code);
      
      expect(finalState.coreRegisters.A).toBe(0x00); // 溢出
      expect(finalState.coreRegisters.B).toBe(0x01);
      expect(finalState.psw.CY).toBe(true); // 进位标志应该设置
    });

    test('应该支持工作寄存器操作', async () => {
      const code = `
        MOV R0, #20H
        MOV R1, #30H
        MOV A, R0
        ADD A, R1
        END
      `;
      
      const finalState = await engine.execute(code);
      
      expect(finalState.workingRegisters.R0).toBe(0x20);
      expect(finalState.workingRegisters.R1).toBe(0x30);
      expect(finalState.coreRegisters.A).toBe(0x50);
    });
  });

  describe('错误处理测试', () => {
    test('应该处理未知指令错误', async () => {
      const code = 'INVALID_INSTRUCTION';
      
      await expect(engine.execute(code))
        .rejects
        .toThrow(/Parse errors/);
    });

    test('应该处理操作数错误', async () => {
      const code = 'MOV'; // 缺少操作数
      
      await expect(engine.execute(code))
        .rejects
        .toThrow();
    });
  });

  describe('性能测试', () => {
    test('应该能高效执行大量指令', async () => {
      // 生成包含1000条MOV指令的程序
      const instructions = [];
      for (let i = 0; i < 1000; i++) {
        instructions.push(`MOV A, #${(i % 256).toString(16).padStart(2, '0')}H`);
      }
      instructions.push('END');
      
      const code = instructions.join('\n');
      
      const startTime = performance.now();
      const finalState = await engine.execute(code);
      const endTime = performance.now();
      
      expect(finalState.executionState).toBe('stopped');
      expect(endTime - startTime).toBeLessThan(1000); // 应该在1秒内完成
      
      const stats = engine.getStats();
      expect(stats?.totalSteps).toBe(1001); // 1000条MOV + 1条END
    });

    test('应该正确统计执行信息', async () => {
      const code = `
        MOV A, #10H
        ADD A, #05H
        MOV B, A
        END
      `;
      
      await engine.execute(code);
      const stats = engine.getStats();
      
      expect(stats).toBeDefined();
      expect(stats!.totalSteps).toBe(4);
      expect(stats!.instructionCount).toBe(4);
    });
  });

  describe('调试功能测试', () => {
    test('应该支持断点功能', async () => {
      const code = `
        MOV A, #10H
        ADD A, #05H
        MOV B, A
        END
      `;
      
      // 设置断点
      engine.setBreakpoint(1); // 假设第二条指令的地址是1
      
      // 单步执行到断点
      await engine.execute(code);
      const state = engine.getState();
      
      // 验证在断点处停止
      expect(state.coreRegisters.A).toBe(0x10);
    });

    test('应该记录执行历史', async () => {
      const code = `
        MOV A, #10H
        MOV B, #20H
        END
      `;
      
      await engine.execute(code);
      // 注意：调试控制器的历史记录功能需要在执行过程中激活
      // 这里主要验证引擎能正常完成执行
      expect(engine.getState().executionState).toBe('stopped');
    });
  });
});

describe('工厂函数测试', () => {
  test('createFullExecutionEngine应该创建完整功能的引擎', () => {
    const engine = createFullExecutionEngine();
    expect(engine).toBeInstanceOf(ExecutionEngine);
    expect(engine.getEngineState()).toBe(EngineState.IDLE);
  });

  test('createLightweightExecutionEngine应该创建轻量级引擎', () => {
    const engine = createLightweightExecutionEngine();
    expect(engine).toBeInstanceOf(ExecutionEngine);
    expect(engine.getEngineState()).toBe(EngineState.IDLE);
  });

  test('createEducationalExecutionEngine应该创建教学用引擎', () => {
    const engine = createEducationalExecutionEngine();
    expect(engine).toBeInstanceOf(ExecutionEngine);
    expect(engine.getEngineState()).toBe(EngineState.IDLE);
  });
});

describe('兼容性适配器测试', () => {
  let adapter: LegacySimulatorAdapter;

  beforeEach(() => {
    adapter = new LegacySimulatorAdapter();
  });

  test('应该提供兼容的run接口', async () => {
    const code = `
      MOV A, #55H
      END
    `;
    
    const result = await adapter.run(code);
    
    expect(result).toHaveProperty('registers');
    expect(result).toHaveProperty('psw');
    expect(result).toHaveProperty('portValues');
    expect(result).toHaveProperty('leds');
    expect(result).toHaveProperty('terminated');
    
    expect(result.registers.A).toBe(0x55);
    expect(result.terminated).toBe(true);
  });

  test('应该提供兼容的step接口', () => {
    // 注意：step需要先加载代码，这里主要验证接口存在
    expect(typeof adapter.step).toBe('function');
  });

  test('应该提供兼容的reset接口', () => {
    adapter.reset();
    const state = adapter.getState();
    
    expect(state.registers.A).toBe(0);
    expect(state.registers.B).toBe(0);
    expect(state.pc).toBe(0);
  });

  test('应该正确转换LED模式', async () => {
    // 这个测试需要设置P1端口值
    const code = `
      MOV P1, #FEH  ; P1.0 = 0 (LED亮), 其他为1
      END
    `;
    
    const result = await adapter.run(code);
    
    expect(result.leds).toBeInstanceOf(Array);
    expect(result.leds).toHaveLength(8);
    expect(result.leds[0]).toBe(true);  // P1.0 = 0 → LED亮
    expect(result.leds[1]).toBe(false); // P1.1 = 1 → LED灭
  });
});

describe('复杂程序测试', () => {
  test('应该能执行子程序调用', async () => {
    const engine = createFullExecutionEngine();
    
    const code = `
      MAIN:
        MOV A, #10H
        ACALL SUBROUTINE
        END
        
      SUBROUTINE:
        ADD A, #05H
        RET
    `;
    
    const finalState = await engine.execute(code);
    
    expect(finalState.coreRegisters.A).toBe(0x15);
    expect(finalState.executionState).toBe('stopped');
  });

  test('应该能执行循环程序', async () => {
    const engine = createFullExecutionEngine({
      maxSteps: 1000 // 限制步数以防无限循环
    });
    
    const code = `
      MOV R0, #05H
      MOV A, #00H
      
      LOOP:
        ADD A, #01H
        DJNZ R0, LOOP
        
      END
    `;
    
    const finalState = await engine.execute(code);
    
    expect(finalState.coreRegisters.A).toBe(5);
    expect(finalState.workingRegisters.R0).toBe(0);
  });

  test('应该能处理条件跳转', async () => {
    const engine = createFullExecutionEngine();
    
    const code = `
      MOV A, #00H
      JZ ZERO_BRANCH
      MOV B, #01H
      SJMP END_PROG
      
      ZERO_BRANCH:
        MOV B, #FFH
        
      END_PROG:
        END
    `;
    
    const finalState = await engine.execute(code);
    
    expect(finalState.coreRegisters.A).toBe(0);
    expect(finalState.coreRegisters.B).toBe(0xFF); // 应该执行ZERO_BRANCH
  });
});

describe('边界情况测试', () => {
  test('应该处理空程序', async () => {
    const engine = createExecutionEngine();
    const finalState = await engine.execute('');
    
    expect(finalState.executionState).toBe('idle');
  });

  test('应该处理只有注释的程序', async () => {
    const engine = createExecutionEngine();
    const code = `
      ; 这是一个注释
      ; 另一个注释
    `;
    
    const finalState = await engine.execute(code);
    expect(finalState.executionState).toBe('idle');
  });

  test('应该处理最大执行步数限制', async () => {
    const engine = createExecutionEngine({
      maxExecutionSteps: 10
    });
    
    const code = `
      MAIN:
        NOP
        SJMP MAIN
    `;
    
    await expect(engine.execute(code))
      .rejects
      .toThrow(/Maximum execution steps/);
  });
});

describe('引擎状态管理测试', () => {
  test('应该正确跟踪引擎状态', async () => {
    const engine = createExecutionEngine();
    
    expect(engine.getEngineState()).toBe(EngineState.IDLE);
    
    const promise = engine.execute('MOV A, #10H\nEND');
    // 执行过程中状态可能会变化，但最终应该回到IDLE或STOPPED
    
    await promise;
    const finalState = engine.getEngineState();
    expect([EngineState.IDLE, EngineState.STOPPED]).toContain(finalState);
  });

  test('应该支持引擎重置', async () => {
    const engine = createExecutionEngine();
    
    await engine.execute('MOV A, #55H\nEND');
    expect(engine.getState().coreRegisters.A).toBe(0x55);
    
    engine.reset();
    expect(engine.getState().coreRegisters.A).toBe(0);
    expect(engine.getEngineState()).toBe(EngineState.IDLE);
  });
});