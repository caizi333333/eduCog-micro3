/**
 * 8051指令执行工具测试
 * 
 * 验证指令解析、验证、格式化和分析工具的正确性
 * 测试高性能解析和缓存机制
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import {
  InstructionParser,
  OperandValidator,
  InstructionFormatter,
  InstructionAnalyzer,
  getInstructionParser,
  validateInstructionOperands,
  formatInstruction,
  analyzeInstructionPerformance,
  analyzeInstructionDataFlow
} from '../../../lib/simulation/utils/instruction-utils';

import {
  ParsedInstruction,
  Operand,
  InstructionCategory,
  AddressingMode,
  InstructionLength
} from '../../../types/instruction-types';

import { Register16 } from '../../../types/cpu-types';

describe('指令解析器测试', () => {
  let parser: InstructionParser;

  beforeEach(() => {
    parser = getInstructionParser();
    parser.clearCache(); // 清空缓存以确保测试独立性
  });

  describe('基本指令解析', () => {
    it('应该正确解析NOP指令', () => {
      const bytes = new Uint8Array([0x00]); // NOP
      const instruction = parser.parseInstruction(bytes, 0x0000);

      expect(instruction).toBeDefined();
      expect(instruction?.opcode).toBe(0x00);
      expect(instruction?.mnemonic).toBe('NOP');
      expect(instruction?.operands).toHaveLength(0);
      expect(instruction?.length).toBe(InstructionLength.ONE_BYTE);
      expect(instruction?.cycleCount).toBe(1);
      expect(instruction?.category).toBe(InstructionCategory.SPECIAL);
    });

    it('应该正确解析MOV A, #data指令', () => {
      const bytes = new Uint8Array([0x74, 0x55]); // MOV A, #55H
      const instruction = parser.parseInstruction(bytes, 0x0000);

      expect(instruction).toBeDefined();
      expect(instruction?.opcode).toBe(0x74);
      expect(instruction?.mnemonic).toBe('MOV');
      expect(instruction?.operands).toHaveLength(2);
      expect(instruction?.length).toBe(InstructionLength.TWO_BYTE);
      expect(instruction?.category).toBe(InstructionCategory.DATA_TRANSFER);
      
      // 检查操作数
      const operands = instruction?.operands;
      expect(operands?.[0]?.type).toBe('register'); // A
      expect(operands?.[1]?.type).toBe('immediate'); // #data
      expect(operands?.[1]?.value).toBe(0x55);
    });

    it('应该正确解析LJMP addr16指令', () => {
      const bytes = new Uint8Array([0x02, 0x12, 0x34]); // LJMP 1234H
      const instruction = parser.parseInstruction(bytes, 0x0000);

      expect(instruction).toBeDefined();
      expect(instruction?.opcode).toBe(0x02);
      expect(instruction?.mnemonic).toBe('LJMP');
      expect(instruction?.length).toBe(InstructionLength.THREE_BYTE);
      expect(instruction?.category).toBe(InstructionCategory.PROGRAM_CONTROL);

      // 检查16位地址操作数
      const operands = instruction?.operands;
      expect(operands?.[0]?.value).toBe(0x1234);
      expect(operands?.[0]?.size).toBe(2);
    });

    it('应该正确处理无效操作码', () => {
      const bytes = new Uint8Array([0xA5]); // 通常未定义的操作码
      const instruction = parser.parseInstruction(bytes, 0x0000);

      expect(instruction).toBeNull();
    });

    it('应该正确处理字节数不足的情况', () => {
      const bytes = new Uint8Array([0x74]); // MOV A, #data 但缺少立即数
      const instruction = parser.parseInstruction(bytes, 0x0000);

      expect(instruction).toBeNull();
    });

    it('应该正确处理空字节数组', () => {
      const bytes = new Uint8Array([]);
      const instruction = parser.parseInstruction(bytes, 0x0000);

      expect(instruction).toBeNull();
    });
  });

  describe('指令缓存测试', () => {
    it('应该缓存解析结果', () => {
      const bytes = new Uint8Array([0x74, 0x55]); // MOV A, #55H
      
      // 第一次解析
      const instruction1 = parser.parseInstruction(bytes, 0x0000);
      expect(instruction1).toBeDefined();
      
      // 第二次解析同样的指令应该返回相同结果
      const instruction2 = parser.parseInstruction(bytes, 0x0000);
      expect(instruction2).toBeDefined();
      expect(instruction1).toEqual(instruction2);
    });

    it('缓存统计应该正确更新', () => {
      const initialStats = parser.getCacheStats();
      expect(initialStats.size).toBe(0);
      
      const bytes = new Uint8Array([0x00]); // NOP
      parser.parseInstruction(bytes, 0x0000);
      
      const updatedStats = parser.getCacheStats();
      expect(updatedStats.size).toBe(1);
    });

    it('clearCache应该清空缓存', () => {
      const bytes = new Uint8Array([0x00]); // NOP
      parser.parseInstruction(bytes, 0x0000);
      
      expect(parser.getCacheStats().size).toBe(1);
      
      parser.clearCache();
      expect(parser.getCacheStats().size).toBe(0);
    });
  });

  describe('操作数解析测试', () => {
    it('应该正确解析8位立即数', () => {
      const bytes = new Uint8Array([0x74, 0xAB]); // MOV A, #0xAB
      const instruction = parser.parseInstruction(bytes, 0x0000);

      const operand = instruction?.operands.find(op => op.type === 'immediate');
      expect(operand?.value).toBe(0xAB);
      expect(operand?.size).toBe(1);
    });

    it('应该正确解析16位立即数', () => {
      const bytes = new Uint8Array([0x90, 0x12, 0x34]); // MOV DPTR, #1234H
      const instruction = parser.parseInstruction(bytes, 0x0000);

      const operand = instruction?.operands.find(op => op.size === 2);
      expect(operand?.value).toBe(0x1234);
    });

    it('应该正确解析不同类型的操作数', () => {
      const bytes = new Uint8Array([0xB4, 0x55, 0x10]); // CJNE A, #55H, rel
      const instruction = parser.parseInstruction(bytes, 0x0000);

      expect(instruction?.operands).toHaveLength(3);
      
      const operands = instruction?.operands;
      expect(operands?.[0]?.type).toBe('register'); // A
      expect(operands?.[1]?.type).toBe('immediate'); // #55H
      expect(operands?.[1]?.value).toBe(0x55);
      expect(operands?.[2]?.type).toBe('relative'); // rel
      expect(operands?.[2]?.value).toBe(0x10);
    });
  });

  describe('单例模式测试', () => {
    it('getInstructionParser应该返回同一个实例', () => {
      const parser1 = getInstructionParser();
      const parser2 = getInstructionParser();
      
      expect(parser1).toBe(parser2);
    });
  });
});

describe('操作数验证器测试', () => {
  describe('立即数验证', () => {
    it('应该正确验证8位立即数', () => {
      expect(OperandValidator.validateImmediate(0, 1)).toEqual({ valid: true });
      expect(OperandValidator.validateImmediate(255, 1)).toEqual({ valid: true });
      expect(OperandValidator.validateImmediate(256, 1)).toEqual({ valid: false, error: expect.stringContaining('8位立即数超出范围') });
      expect(OperandValidator.validateImmediate(-1, 1)).toEqual({ valid: false, error: expect.stringContaining('8位立即数超出范围') });
    });

    it('应该正确验证16位立即数', () => {
      expect(OperandValidator.validateImmediate(0, 2)).toEqual({ valid: true });
      expect(OperandValidator.validateImmediate(65535, 2)).toEqual({ valid: true });
      expect(OperandValidator.validateImmediate(65536, 2)).toEqual({ valid: false, error: expect.stringContaining('16位立即数超出范围') });
      expect(OperandValidator.validateImmediate(-1, 2)).toEqual({ valid: false, error: expect.stringContaining('16位立即数超出范围') });
    });
  });

  describe('地址验证', () => {
    it('应该正确验证直接地址', () => {
      expect(OperandValidator.validateDirectAddress(0)).toEqual({ valid: true });
      expect(OperandValidator.validateDirectAddress(255)).toEqual({ valid: true });
      expect(OperandValidator.validateDirectAddress(256)).toEqual({ valid: false, error: expect.stringContaining('直接地址超出范围') });
      expect(OperandValidator.validateDirectAddress(-1)).toEqual({ valid: false, error: expect.stringContaining('直接地址超出范围') });
    });

    it('应该正确验证位地址', () => {
      expect(OperandValidator.validateBitAddress(0x00)).toEqual({ valid: true }); // RAM位寻址
      expect(OperandValidator.validateBitAddress(0x80)).toEqual({ valid: true }); // SFR位寻址
      expect(OperandValidator.validateBitAddress(256)).toEqual({ valid: false, error: expect.stringContaining('位地址超出范围') });
    });

    it('应该正确验证相对地址', () => {
      expect(OperandValidator.validateRelativeAddress(0)).toEqual({ valid: true });
      expect(OperandValidator.validateRelativeAddress(127)).toEqual({ valid: true });
      expect(OperandValidator.validateRelativeAddress(-128)).toEqual({ valid: true });
      expect(OperandValidator.validateRelativeAddress(128)).toEqual({ valid: false, error: expect.stringContaining('相对地址偏移超出范围') });
      expect(OperandValidator.validateRelativeAddress(-129)).toEqual({ valid: false, error: expect.stringContaining('相对地址偏移超出范围') });
    });
  });

  describe('寄存器验证', () => {
    it('应该正确验证工作寄存器编号', () => {
      expect(OperandValidator.validateRegister(0)).toEqual({ valid: true });
      expect(OperandValidator.validateRegister(7)).toEqual({ valid: true });
      expect(OperandValidator.validateRegister(8)).toEqual({ valid: false, error: expect.stringContaining('寄存器编号超出范围') });
      expect(OperandValidator.validateRegister(-1)).toEqual({ valid: false, error: expect.stringContaining('寄存器编号超出范围') });
    });
  });
});

describe('指令格式化器测试', () => {
  let sampleInstruction: ParsedInstruction;

  beforeEach(() => {
    sampleInstruction = {
      opcode: 0x74,
      mnemonic: 'MOV',
      operands: [
        { type: 'register', value: 0xE0, size: 1 }, // A
        { type: 'immediate', value: 0x55, size: 1 } // #55H
      ],
      length: InstructionLength.TWO_BYTE,
      addressingMode: AddressingMode.IMMEDIATE,
      category: InstructionCategory.DATA_TRANSFER,
      cycleCount: 1,
      affectedFlags: [],
      description: 'Move immediate data to accumulator'
    };
  });

  describe('基本格式化', () => {
    it('应该正确格式化简单指令', () => {
      const result = InstructionFormatter.format(sampleInstruction);
      expect(result).toContain('MOV');
      expect(result).toContain('55H');
    });

    it('应该支持大小写控制', () => {
      const upperResult = InstructionFormatter.format(sampleInstruction, undefined, { uppercase: true });
      expect(upperResult).toContain('MOV');
      
      const lowerResult = InstructionFormatter.format(sampleInstruction, undefined, { uppercase: false });
      expect(lowerResult).toContain('mov');
    });

    it('应该支持显示地址', () => {
      const result = InstructionFormatter.format(sampleInstruction, 0x1234, { 
        showAddress: true,
        addressWidth: 4
      });
      expect(result).toContain('1234:');
    });

    it('应该支持显示操作码', () => {
      const result = InstructionFormatter.format(sampleInstruction, undefined, { 
        showOpcode: true 
      });
      expect(result).toContain('74');
    });

    it('应该支持显示周期数', () => {
      const result = InstructionFormatter.format(sampleInstruction, undefined, { 
        showCycles: true 
      });
      expect(result).toContain('1 cycles');
    });

    it('应该支持显示描述', () => {
      const result = InstructionFormatter.format(sampleInstruction, undefined, { 
        showDescription: true 
      });
      expect(result).toContain('Move immediate data to accumulator');
    });
  });

  describe('操作数格式化', () => {
    it('应该正确格式化立即数操作数', () => {
      const instruction: ParsedInstruction = {
        ...sampleInstruction,
        operands: [{ type: 'immediate', value: 0xAB, size: 1 }]
      };
      
      const result = InstructionFormatter.format(instruction);
      expect(result).toContain('#ABH');
    });

    it('应该正确格式化地址操作数', () => {
      const instruction: ParsedInstruction = {
        ...sampleInstruction,
        operands: [{ type: 'address', value: 0x1234, size: 2 }]
      };
      
      const result = InstructionFormatter.format(instruction);
      expect(result).toContain('1234H');
    });

    it('应该正确格式化寄存器操作数', () => {
      const instruction: ParsedInstruction = {
        ...sampleInstruction,
        operands: [{ type: 'register', value: 3, size: 1 }]
      };
      
      const result = InstructionFormatter.format(instruction);
      expect(result).toContain('R3');
    });

    it('应该正确格式化位操作数', () => {
      const instruction: ParsedInstruction = {
        ...sampleInstruction,
        operands: [{ type: 'bit', value: 0x87, size: 1 }] // PSW.7 (CY)
      };
      
      const result = InstructionFormatter.format(instruction);
      expect(result).toMatch(/PSW\.7|D0H\.7/);
    });
  });

  describe('汇编格式化', () => {
    it('应该正确格式化为汇编源码', () => {
      const result = InstructionFormatter.formatAsAssembly(sampleInstruction);
      expect(result).toContain('    MOV');
      expect(result).not.toContain('label:');
    });

    it('应该支持带标签的汇编格式化', () => {
      const result = InstructionFormatter.formatAsAssembly(sampleInstruction, 'MAIN');
      expect(result).toContain('MAIN:');
      expect(result).toContain('    MOV');
    });
  });
});

describe('指令分析器测试', () => {
  let sampleInstruction: ParsedInstruction;

  beforeEach(() => {
    sampleInstruction = {
      opcode: 0x24, // ADD A, #data
      mnemonic: 'ADD',
      operands: [
        { type: 'register', value: 0xE0, size: 1 }, // A
        { type: 'immediate', value: 0x10, size: 1 } // #10H
      ],
      length: InstructionLength.TWO_BYTE,
      addressingMode: AddressingMode.IMMEDIATE,
      category: InstructionCategory.ARITHMETIC,
      cycleCount: 1,
      affectedFlags: ['CY', 'AC', 'OV', 'P'],
      description: 'Add immediate data to accumulator'
    };
  });

  describe('性能分析', () => {
    it('应该正确分析指令性能特征', () => {
      const analysis = InstructionAnalyzer.analyzePerformance(sampleInstruction);
      
      expect(analysis.opcode).toBe(0x24);
      expect(analysis.mnemonic).toBe('ADD');
      expect(analysis.cycles).toBe(1);
      expect(analysis.length).toBe(2);
      expect(analysis.cyclesPerByte).toBe(0.5);
      expect(analysis.category).toBe(InstructionCategory.ARITHMETIC);
      expect(analysis.addressingMode).toBe(AddressingMode.IMMEDIATE);
      expect(analysis.affectsFlags).toBe(true);
    });

    it('应该正确识别跳转指令', () => {
      const jumpInstruction: ParsedInstruction = {
        ...sampleInstruction,
        opcode: 0x80, // SJMP
        mnemonic: 'SJMP',
        category: InstructionCategory.PROGRAM_CONTROL
      };
      
      const analysis = InstructionAnalyzer.analyzePerformance(jumpInstruction);
      expect(analysis.isJump).toBe(true);
    });

    it('应该正确识别条件指令', () => {
      const conditionalInstruction: ParsedInstruction = {
        ...sampleInstruction,
        opcode: 0x60, // JZ
        mnemonic: 'JZ',
        category: InstructionCategory.PROGRAM_CONTROL
      };
      
      const analysis = InstructionAnalyzer.analyzePerformance(conditionalInstruction);
      expect(analysis.isConditional).toBe(true);
    });
  });

  describe('数据流分析', () => {
    it('应该正确分析数据传输指令的数据流', () => {
      const movInstruction: ParsedInstruction = {
        ...sampleInstruction,
        opcode: 0x74,
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        operands: [
          { type: 'register', value: 0xE0, size: 1 }, // A (目标)
          { type: 'immediate', value: 0x55, size: 1 } // #55H (源)
        ]
      };
      
      const analysis = InstructionAnalyzer.analyzeDataFlow(movInstruction);
      expect(analysis.reads).toContain('#55');
      expect(analysis.writes).toContain('ACC');
    });

    it('应该正确分析算术指令的数据流', () => {
      const analysis = InstructionAnalyzer.analyzeDataFlow(sampleInstruction);
      expect(analysis.reads).toContain('#10');
      expect(analysis.writes).toContain('ACC');
    });

    it('应该处理无操作数的指令', () => {
      const nopInstruction: ParsedInstruction = {
        ...sampleInstruction,
        opcode: 0x00,
        mnemonic: 'NOP',
        operands: [],
        category: InstructionCategory.SPECIAL
      };
      
      const analysis = InstructionAnalyzer.analyzeDataFlow(nopInstruction);
      expect(analysis.reads).toHaveLength(0);
      expect(analysis.writes).toHaveLength(0);
    });
  });
});

describe('统一接口测试', () => {
  it('getInstructionParser应该返回解析器实例', () => {
    const parser = getInstructionParser();
    expect(parser).toBeInstanceOf(InstructionParser);
  });

  it('validateInstructionOperands应该导出操作数验证器', () => {
    expect(validateInstructionOperands.validateImmediate).toBeDefined();
    expect(validateInstructionOperands.validateDirectAddress).toBeDefined();
    expect(validateInstructionOperands.validateBitAddress).toBeDefined();
    expect(validateInstructionOperands.validateRelativeAddress).toBeDefined();
    expect(validateInstructionOperands.validateRegister).toBeDefined();
  });

  it('formatInstruction应该导出格式化函数', () => {
    const instruction: ParsedInstruction = {
      opcode: 0x00,
      mnemonic: 'NOP',
      operands: [],
      length: InstructionLength.ONE_BYTE,
      addressingMode: AddressingMode.REGISTER,
      category: InstructionCategory.SPECIAL,
      cycleCount: 1,
      affectedFlags: [],
      description: 'No operation'
    };
    
    const result = formatInstruction(instruction);
    expect(result).toContain('NOP');
  });

  it('analyzeInstructionPerformance应该导出性能分析函数', () => {
    const instruction: ParsedInstruction = {
      opcode: 0x00,
      mnemonic: 'NOP',
      operands: [],
      length: InstructionLength.ONE_BYTE,
      addressingMode: AddressingMode.REGISTER,
      category: InstructionCategory.SPECIAL,
      cycleCount: 1,
      affectedFlags: [],
      description: 'No operation'
    };
    
    const analysis = analyzeInstructionPerformance(instruction);
    expect(analysis.mnemonic).toBe('NOP');
  });

  it('analyzeInstructionDataFlow应该导出数据流分析函数', () => {
    const instruction: ParsedInstruction = {
      opcode: 0x00,
      mnemonic: 'NOP',
      operands: [],
      length: InstructionLength.ONE_BYTE,
      addressingMode: AddressingMode.REGISTER,
      category: InstructionCategory.SPECIAL,
      cycleCount: 1,
      affectedFlags: [],
      description: 'No operation'
    };
    
    const analysis = analyzeInstructionDataFlow(instruction);
    expect(analysis.reads).toBeDefined();
    expect(analysis.writes).toBeDefined();
  });
});

describe('性能测试', () => {
  it('指令解析应该快速执行', () => {
    const parser = getInstructionParser();
    const bytes = new Uint8Array([0x74, 0x55]); // MOV A, #55H
    
    const startTime = performance.now();
    const iterations = 1000;
    
    for (let i = 0; i < iterations; i++) {
      parser.parseInstruction(bytes, 0x0000);
    }
    
    const endTime = performance.now();
    const totalTime = endTime - startTime;
    const avgTime = totalTime / iterations;
    
    expect(avgTime).toBeLessThan(0.1); // 平均每次解析少于0.1ms
  });

  it('指令格式化应该快速执行', () => {
    const instruction: ParsedInstruction = {
      opcode: 0x74,
      mnemonic: 'MOV',
      operands: [
        { type: 'register', value: 0xE0, size: 1 },
        { type: 'immediate', value: 0x55, size: 1 }
      ],
      length: InstructionLength.TWO_BYTE,
      addressingMode: AddressingMode.IMMEDIATE,
      category: InstructionCategory.DATA_TRANSFER,
      cycleCount: 1,
      affectedFlags: [],
      description: 'Move immediate data to accumulator'
    };
    
    const startTime = performance.now();
    const iterations = 1000;
    
    for (let i = 0; i < iterations; i++) {
      InstructionFormatter.format(instruction);
    }
    
    const endTime = performance.now();
    const totalTime = endTime - startTime;
    const avgTime = totalTime / iterations;
    
    expect(avgTime).toBeLessThan(0.05); // 平均每次格式化少于0.05ms
  });
});