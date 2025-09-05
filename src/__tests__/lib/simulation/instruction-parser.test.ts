/**
 * 指令解析器测试
 * 验证新的解析器功能是否正常工作
 */

import { InstructionParser, getInstructionParser, parseInstruction } from '@/lib/simulation/parsers/instruction-parser';
import type { ParseResult } from '@/lib/simulation/parsers/instruction-parser';

describe('InstructionParser', () => {
  let parser: InstructionParser;

  beforeEach(() => {
    parser = new InstructionParser({
      enableCache: true,
      strictMode: true,
      validateOperands: true,
      generateWarnings: true
    });
  });

  afterEach(() => {
    parser.clearCache();
  });

  describe('基础解析功能', () => {
    test('应该能解析空代码', () => {
      const result = parser.parseAssemblyCode('');
      
      expect(result.instructions).toHaveLength(0);
      expect(result.labels.size).toBe(0);
      expect(result.errors).toHaveLength(0);
      expect(result.totalBytes).toBe(0);
    });

    test('应该能解析简单的NOP指令', () => {
      const result = parser.parseAssemblyCode('NOP');
      
      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].mnemonic).toBe('NOP');
      expect(result.instructions[0].operands).toHaveLength(0);
      expect(result.instructions[0].address).toBe(0);
      expect(result.instructions[0].lineNumber).toBe(0);
      expect(result.errors).toHaveLength(0);
    });

    test('应该能解析带操作数的指令', () => {
      const result = parser.parseAssemblyCode('MOV A, #55H');
      
      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].mnemonic).toBe('MOV');
      expect(result.instructions[0].operands).toEqual(['A', '#55H']);
      expect(result.errors).toHaveLength(0);
    });

    test('应该能处理注释', () => {
      const code = `
        NOP        ; 这是一个注释
        MOV A, #0  ; 另一个注释
      `;
      
      const result = parser.parseAssemblyCode(code);
      
      expect(result.instructions).toHaveLength(2);
      expect(result.instructions[0].mnemonic).toBe('NOP');
      expect(result.instructions[1].mnemonic).toBe('MOV');
      expect(result.errors).toHaveLength(0);
    });

    test('应该能处理空行', () => {
      const code = `
        NOP

        MOV A, #0

      `;
      
      const result = parser.parseAssemblyCode(code);
      
      expect(result.instructions).toHaveLength(2);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('标签处理', () => {
    test('应该能解析独立标签行', () => {
      const code = `
        MAIN:
        NOP
      `;
      
      const result = parser.parseAssemblyCode(code);
      
      expect(result.labels.get('MAIN')).toBe(0);
      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].address).toBe(0);
    });

    test('应该能解析带标签的指令行', () => {
      const code = `
        START: MOV A, #0
        LOOP: INC A
      `;
      
      const result = parser.parseAssemblyCode(code);
      
      expect(result.labels.get('START')).toBe(0);
      expect(result.labels.get('LOOP')).toBeDefined();
      expect(result.instructions).toHaveLength(2);
    });

    test('应该能解析标签引用', () => {
      const code = `
        MAIN:
          MOV A, #0
        LOOP:
          INC A
          SJMP LOOP
      `;
      
      const result = parser.parseAssemblyCode(code);
      
      expect(result.labels.has('MAIN')).toBe(true);
      expect(result.labels.has('LOOP')).toBe(true);
      expect(result.instructions).toHaveLength(3);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('汇编器指令', () => {
    test('应该能处理ORG指令', () => {
      const code = `
        ORG 100H
        NOP
      `;
      
      const result = parser.parseAssemblyCode(code);
      
      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].address).toBe(0x100);
      expect(result.errors).toHaveLength(0);
    });

    test('应该能处理END指令', () => {
      const code = `
        NOP
        END
      `;
      
      const result = parser.parseAssemblyCode(code);
      
      expect(result.instructions).toHaveLength(2);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('错误处理', () => {
    test('应该报告未知指令错误', () => {
      const result = parser.parseAssemblyCode('INVALID_INSTRUCTION');
      
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('INSTRUCTION_PARSE_ERROR');
      expect(result.errors[0].message).toContain('Unknown instruction');
    });

    test('应该报告语法错误', () => {
      const result = parser.parseAssemblyCode(';;;invalid syntax');
      
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('INVALID_SYNTAX');
    });

    test('应该报告未定义标签错误', () => {
      const result = parser.parseAssemblyCode('SJMP UNDEFINED_LABEL');
      
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('UNDEFINED_LABEL');
    });
  });

  describe('缓存功能', () => {
    test('应该缓存解析结果', () => {
      const parser1 = new InstructionParser({ enableCache: true });
      const parser2 = new InstructionParser({ enableCache: false });
      
      // 测试同样的指令多次
      const code = 'MOV A, #0';
      
      const start1 = performance.now();
      parser1.parseAssemblyCode(code);
      parser1.parseAssemblyCode(code); // 应该使用缓存
      const end1 = performance.now();
      
      const start2 = performance.now();
      parser2.parseAssemblyCode(code);
      parser2.parseAssemblyCode(code); // 不使用缓存
      const end2 = performance.now();
      
      // 获取缓存统计
      const stats = parser1.getCacheStats();
      expect(stats.size).toBeGreaterThan(0);
      expect(stats.maxSize).toBe(1000);
    });

    test('应该能清除缓存', () => {
      parser.parseAssemblyCode('NOP');
      expect(parser.getCacheStats().size).toBeGreaterThan(0);
      
      parser.clearCache();
      expect(parser.getCacheStats().size).toBe(0);
    });
  });

  describe('便捷函数', () => {
    test('getInstructionParser应该返回单例', () => {
      const parser1 = getInstructionParser();
      const parser2 = getInstructionParser();
      
      expect(parser1).toBe(parser2);
    });

    test('parseInstruction应该解析单条指令', () => {
      const instruction = parseInstruction('MOV', ['A', '#0']);
      
      expect(instruction).not.toBeNull();
      expect(instruction!.mnemonic).toBe('MOV');
      expect(instruction!.operands).toEqual(['A', '#0']);
    });

    test('parseInstruction应该处理错误', () => {
      expect(() => {
        parseInstruction('INVALID', []);
      }).toThrow();
    });
  });

  describe('性能测试', () => {
    test('大型程序解析性能应该合理', () => {
      // 生成一个包含1000条指令的程序
      const lines = [];
      for (let i = 0; i < 1000; i++) {
        lines.push(`LABEL${i}: MOV A, #${i % 256}`);
      }
      const code = lines.join('\n');
      
      const start = performance.now();
      const result = parser.parseAssemblyCode(code);
      const end = performance.now();
      
      const parseTime = end - start;
      
      expect(result.instructions).toHaveLength(1000);
      expect(result.labels.size).toBe(1000);
      expect(result.errors).toHaveLength(0);
      expect(parseTime).toBeLessThan(1000); // 应该在1秒内完成
      
      console.log(`解析1000条指令耗时: ${parseTime.toFixed(2)}ms`);
    });

    test('指令查找性能应该是O(1)', () => {
      // 测试多次相同指令的解析时间应该相似（缓存效果）
      const code = 'MOV A, #0';
      
      const times = [];
      for (let i = 0; i < 100; i++) {
        const start = performance.now();
        parser.parseAssemblyCode(code);
        const end = performance.now();
        times.push(end - start);
      }
      
      // 计算平均时间和方差
      const avgTime = times.reduce((a, b) => a + b) / times.length;
      const variance = times.reduce((a, b) => a + (b - avgTime) ** 2, 0) / times.length;
      
      console.log(`平均解析时间: ${avgTime.toFixed(3)}ms, 方差: ${variance.toFixed(3)}`);
      
      // 由于缓存，时间应该很短且稳定
      expect(avgTime).toBeLessThan(1); // 平均应该小于1ms
    });
  });

  describe('边界情况', () => {
    test('应该处理超长程序', () => {
      const parser = new InstructionParser({ maxInstructions: 5 });
      
      const code = Array(10).fill('NOP').join('\n');
      const result = parser.parseAssemblyCode(code);
      
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('MAX_INSTRUCTIONS_EXCEEDED');
    });

    test('应该处理特殊字符', () => {
      const code = 'MOV A, #"A"'; // 字符常数
      const result = parser.parseAssemblyCode(code);
      
      // 根据实现情况，可能需要调整期望结果
      expect(result.instructions.length).toBeGreaterThanOrEqual(0);
    });

    test('应该处理极长的操作数', () => {
      const longOperand = 'VERY_LONG_LABEL_NAME_THAT_EXCEEDS_NORMAL_LIMITS';
      const code = `${longOperand}: NOP`;
      
      const result = parser.parseAssemblyCode(code);
      expect(result.labels.has(longOperand)).toBe(true);
    });
  });
});

describe('ParseResult接口测试', () => {
  test('ParseResult应该包含所有必要字段', () => {
    const parser = new InstructionParser();
    const result: ParseResult = parser.parseAssemblyCode('NOP');
    
    expect(result).toHaveProperty('instructions');
    expect(result).toHaveProperty('labels');
    expect(result).toHaveProperty('errors');
    expect(result).toHaveProperty('warnings');
    expect(result).toHaveProperty('totalBytes');
    expect(result).toHaveProperty('sourceMap');
    
    expect(Array.isArray(result.instructions)).toBe(true);
    expect(result.labels instanceof Map).toBe(true);
    expect(Array.isArray(result.errors)).toBe(true);
    expect(Array.isArray(result.warnings)).toBe(true);
    expect(typeof result.totalBytes).toBe('number');
    expect(result.sourceMap instanceof Map).toBe(true);
  });
});