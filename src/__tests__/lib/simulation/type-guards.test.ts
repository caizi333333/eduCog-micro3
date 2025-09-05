/**
 * 8051仿真引擎类型守卫测试
 * 
 * 验证类型守卫函数的正确性和可靠性
 * 确保运行时类型安全
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import { describe, it, expect } from '@jest/globals';
import {
  isRegister8,
  isRegister16,
  isMemoryAddress,
  isBitAddress,
  isCycleCount,
  isOpCode,
  isExecutionState,
  isMemoryRegion,
  isMemoryAccess,
  isInstructionLength,
  isAddressingMode,
  isInstructionCategory,
  isExecutionErrorType,
  isMnemonic,
  isFlagEffect,
  isProgramStatusWord,
  isOperand,
  isParsedInstruction,
  isInternalRAMAddress,
  isSFRAddress,
  isBitAddressableRAMAddress,
  isRAMBitAddress,
  isSFRBitAddress,
  isWorkingRegisterNumber,
  isRegisterBankNumber,
  isValidRelativeOffset,
  isValid11BitAddress,
  isValidStackPointer,
  isValidProgramCounter,
  isRegisterInRange,
  isValidMemoryAccess,
  isValidBitOperation,
  hasValidOperandCount,
  hasValidOperandTypes,
  isValidJumpTarget,
  wouldCauseStackOverflow,
  wouldCauseDivisionByZero,
  isInvalidInstruction,
  assertRegister8,
  assertRegister16,
  assertMemoryAddress,
  assertBitAddress,
  assertOpCode,
  assertParsedInstruction,
  validateCPUStateConsistency,
  safeTypeCheck
} from '../../../lib/simulation/utils/type-guards';

import {
  ExecutionState,
  MemoryRegion,
  MemoryAccess,
  InstructionLength,
  AddressingMode,
  InstructionCategory,
  ExecutionErrorType
} from '../../../types/cpu-types';

import {
  FlagEffect,
  ParsedInstruction,
  Operand
} from '../../../types/instruction-types';

describe('基础数据类型守卫测试', () => {
  describe('isRegister8', () => {
    it('应该正确验证有效的8位寄存器值', () => {
      expect(isRegister8(0)).toBe(true);
      expect(isRegister8(255)).toBe(true);
      expect(isRegister8(128)).toBe(true);
    });

    it('应该拒绝无效的8位寄存器值', () => {
      expect(isRegister8(-1)).toBe(false);
      expect(isRegister8(256)).toBe(false);
      expect(isRegister8(1.5)).toBe(false);
      expect(isRegister8('255')).toBe(false);
      expect(isRegister8(null)).toBe(false);
      expect(isRegister8(undefined)).toBe(false);
    });
  });

  describe('isRegister16', () => {
    it('应该正确验证有效的16位寄存器值', () => {
      expect(isRegister16(0)).toBe(true);
      expect(isRegister16(65535)).toBe(true);
      expect(isRegister16(32768)).toBe(true);
    });

    it('应该拒绝无效的16位寄存器值', () => {
      expect(isRegister16(-1)).toBe(false);
      expect(isRegister16(65536)).toBe(false);
      expect(isRegister16(1.5)).toBe(false);
      expect(isRegister16('65535')).toBe(false);
    });
  });

  describe('isMemoryAddress', () => {
    it('应该正确验证有效的内存地址', () => {
      expect(isMemoryAddress(0)).toBe(true);
      expect(isMemoryAddress(65535)).toBe(true);
      expect(isMemoryAddress(0x8000)).toBe(true);
    });

    it('应该拒绝无效的内存地址', () => {
      expect(isMemoryAddress(-1)).toBe(false);
      expect(isMemoryAddress(65536)).toBe(false);
      expect(isMemoryAddress('0x1234')).toBe(false);
    });
  });

  describe('isBitAddress', () => {
    it('应该正确验证有效的位地址', () => {
      expect(isBitAddress(0)).toBe(true);
      expect(isBitAddress(255)).toBe(true);
      expect(isBitAddress(128)).toBe(true);
    });

    it('应该拒绝无效的位地址', () => {
      expect(isBitAddress(-1)).toBe(false);
      expect(isBitAddress(256)).toBe(false);
      expect(isBitAddress(1.5)).toBe(false);
    });
  });

  describe('isCycleCount', () => {
    it('应该正确验证有效的机器周期数', () => {
      expect(isCycleCount(1)).toBe(true);
      expect(isCycleCount(4)).toBe(true);
      expect(isCycleCount(50)).toBe(true);
    });

    it('应该拒绝无效的机器周期数', () => {
      expect(isCycleCount(0)).toBe(false);
      expect(isCycleCount(-1)).toBe(false);
      expect(isCycleCount(101)).toBe(false); // 超过合理上限
      expect(isCycleCount(1.5)).toBe(false);
    });
  });

  describe('isOpCode', () => {
    it('应该正确验证有效的操作码', () => {
      expect(isOpCode(0)).toBe(true);
      expect(isOpCode(255)).toBe(true);
      expect(isOpCode(0x80)).toBe(true);
    });

    it('应该拒绝无效的操作码', () => {
      expect(isOpCode(-1)).toBe(false);
      expect(isOpCode(256)).toBe(false);
      expect(isOpCode(1.5)).toBe(false);
    });
  });
});

describe('枚举类型守卫测试', () => {
  describe('isExecutionState', () => {
    it('应该正确验证有效的执行状态', () => {
      expect(isExecutionState('idle')).toBe(true);
      expect(isExecutionState('running')).toBe(true);
      expect(isExecutionState('paused')).toBe(true);
      expect(isExecutionState('stopped')).toBe(true);
      expect(isExecutionState('error')).toBe(true);
      expect(isExecutionState('breakpoint')).toBe(true);
    });

    it('应该拒绝无效的执行状态', () => {
      expect(isExecutionState('invalid')).toBe(false);
      expect(isExecutionState('')).toBe(false);
      expect(isExecutionState(null)).toBe(false);
      expect(isExecutionState(123)).toBe(false);
    });
  });

  describe('isInstructionLength', () => {
    it('应该正确验证有效的指令长度', () => {
      expect(isInstructionLength(1)).toBe(true);
      expect(isInstructionLength(2)).toBe(true);
      expect(isInstructionLength(3)).toBe(true);
    });

    it('应该拒绝无效的指令长度', () => {
      expect(isInstructionLength(0)).toBe(false);
      expect(isInstructionLength(4)).toBe(false);
      expect(isInstructionLength(1.5)).toBe(false);
      expect(isInstructionLength('2')).toBe(false);
    });
  });

  describe('isMnemonic', () => {
    it('应该正确验证有效的助记符', () => {
      expect(isMnemonic('ADD')).toBe(true);
      expect(isMnemonic('MOV')).toBe(true);
      expect(isMnemonic('JMP')).toBe(true);
      expect(isMnemonic('NOP')).toBe(true);
    });

    it('应该拒绝无效的助记符', () => {
      expect(isMnemonic('INVALID')).toBe(false);
      expect(isMnemonic('')).toBe(false);
      expect(isMnemonic('add')).toBe(false); // 小写
      expect(isMnemonic(123)).toBe(false);
    });
  });

  describe('isFlagEffect', () => {
    it('应该正确验证有效的标志位影响类型', () => {
      expect(isFlagEffect('unchanged')).toBe(true);
      expect(isFlagEffect('set')).toBe(true);
      expect(isFlagEffect('clear')).toBe(true);
      expect(isFlagEffect('calculated')).toBe(true);
      expect(isFlagEffect('undefined')).toBe(true);
    });

    it('应该拒绝无效的标志位影响类型', () => {
      expect(isFlagEffect('invalid')).toBe(false);
      expect(isFlagEffect('')).toBe(false);
      expect(isFlagEffect(null)).toBe(false);
    });
  });
});

describe('复杂对象类型守卫测试', () => {
  describe('isProgramStatusWord', () => {
    it('应该正确验证有效的程序状态字', () => {
      const validPSW = {
        CY: true,
        AC: false,
        F0: true,
        RS1: false,
        RS0: true,
        OV: false,
        F1: false,
        P: true
      };
      
      expect(isProgramStatusWord(validPSW)).toBe(true);
    });

    it('应该拒绝无效的程序状态字', () => {
      expect(isProgramStatusWord(null)).toBe(false);
      expect(isProgramStatusWord({})).toBe(false);
      expect(isProgramStatusWord({ CY: 'true' })).toBe(false); // 字符串而非布尔
      
      const incompletePSW = {
        CY: true,
        AC: false
        // 缺少其他字段
      };
      expect(isProgramStatusWord(incompletePSW)).toBe(false);
    });
  });

  describe('isOperand', () => {
    it('应该正确验证有效的操作数', () => {
      const validOperand: Operand = {
        type: 'immediate',
        value: 0x55,
        size: 1
      };
      
      expect(isOperand(validOperand)).toBe(true);
      
      const registerOperand: Operand = {
        type: 'register',
        value: 3,
        size: 1
      };
      
      expect(isOperand(registerOperand)).toBe(true);
    });

    it('应该拒绝无效的操作数', () => {
      expect(isOperand(null)).toBe(false);
      expect(isOperand({})).toBe(false);
      expect(isOperand({ type: 'invalid', value: 0, size: 1 })).toBe(false);
      expect(isOperand({ type: 'immediate', value: 'invalid', size: 1 })).toBe(false);
      expect(isOperand({ type: 'immediate', value: 0, size: 0 })).toBe(false);
    });
  });

  describe('isParsedInstruction', () => {
    it('应该正确验证有效的解析指令', () => {
      const validInstruction: ParsedInstruction = {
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
        affectedFlags: ['CY', 'AC'],
        description: 'Move immediate to accumulator'
      };
      
      expect(isParsedInstruction(validInstruction)).toBe(true);
    });

    it('应该拒绝无效的解析指令', () => {
      expect(isParsedInstruction(null)).toBe(false);
      expect(isParsedInstruction({})).toBe(false);
      
      const invalidInstruction = {
        opcode: 'invalid', // 应该是数字
        mnemonic: 'MOV',
        operands: [],
        length: 2,
        addressingMode: 'immediate',
        category: 'data_transfer',
        cycleCount: 1,
        affectedFlags: [],
        description: 'Test'
      };
      
      expect(isParsedInstruction(invalidInstruction)).toBe(false);
    });
  });
});

describe('地址范围验证守卫测试', () => {
  describe('地址范围检查', () => {
    it('isInternalRAMAddress应该正确验证内部RAM地址', () => {
      expect(isInternalRAMAddress(0x00)).toBe(true);
      expect(isInternalRAMAddress(0x7F)).toBe(true);
      expect(isInternalRAMAddress(0x40)).toBe(true);
      
      expect(isInternalRAMAddress(0x80)).toBe(false);
      expect(isInternalRAMAddress(0xFF)).toBe(false);
    });

    it('isSFRAddress应该正确验证SFR地址', () => {
      expect(isSFRAddress(0x80)).toBe(true);
      expect(isSFRAddress(0xFF)).toBe(true);
      expect(isSFRAddress(0xE0)).toBe(true);
      
      expect(isSFRAddress(0x7F)).toBe(false);
      expect(isSFRAddress(0x00)).toBe(false);
    });

    it('isBitAddressableRAMAddress应该正确验证位寻址RAM地址', () => {
      expect(isBitAddressableRAMAddress(0x20)).toBe(true);
      expect(isBitAddressableRAMAddress(0x2F)).toBe(true);
      expect(isBitAddressableRAMAddress(0x25)).toBe(true);
      
      expect(isBitAddressableRAMAddress(0x1F)).toBe(false);
      expect(isBitAddressableRAMAddress(0x30)).toBe(false);
    });

    it('位地址范围检查应该正确工作', () => {
      expect(isRAMBitAddress(0x00)).toBe(true);
      expect(isRAMBitAddress(0x7F)).toBe(true);
      expect(isRAMBitAddress(0x40)).toBe(true);
      
      expect(isRAMBitAddress(0x80)).toBe(false);
      expect(isRAMBitAddress(0xFF)).toBe(false);
      
      expect(isSFRBitAddress(0x80)).toBe(true);
      expect(isSFRBitAddress(0xFF)).toBe(true);
      expect(isSFRBitAddress(0xC0)).toBe(true);
      
      expect(isSFRBitAddress(0x7F)).toBe(false);
      expect(isSFRBitAddress(0x00)).toBe(false);
    });
  });

  describe('寄存器编号验证', () => {
    it('isWorkingRegisterNumber应该正确验证工作寄存器编号', () => {
      expect(isWorkingRegisterNumber(0)).toBe(true);
      expect(isWorkingRegisterNumber(7)).toBe(true);
      expect(isWorkingRegisterNumber(3)).toBe(true);
      
      expect(isWorkingRegisterNumber(-1)).toBe(false);
      expect(isWorkingRegisterNumber(8)).toBe(false);
      expect(isWorkingRegisterNumber(1.5)).toBe(false);
    });

    it('isRegisterBankNumber应该正确验证寄存器组编号', () => {
      expect(isRegisterBankNumber(0)).toBe(true);
      expect(isRegisterBankNumber(3)).toBe(true);
      expect(isRegisterBankNumber(1)).toBe(true);
      
      expect(isRegisterBankNumber(-1)).toBe(false);
      expect(isRegisterBankNumber(4)).toBe(false);
      expect(isRegisterBankNumber(1.5)).toBe(false);
    });
  });
});

describe('数值范围验证守卫测试', () => {
  describe('地址和偏移验证', () => {
    it('isValidRelativeOffset应该正确验证相对偏移', () => {
      expect(isValidRelativeOffset(0)).toBe(true);
      expect(isValidRelativeOffset(127)).toBe(true);
      expect(isValidRelativeOffset(-128)).toBe(true);
      
      expect(isValidRelativeOffset(128)).toBe(false);
      expect(isValidRelativeOffset(-129)).toBe(false);
      expect(isValidRelativeOffset(1.5)).toBe(false);
    });

    it('isValid11BitAddress应该正确验证11位地址', () => {
      expect(isValid11BitAddress(0)).toBe(true);
      expect(isValid11BitAddress(0x7FF)).toBe(true);
      expect(isValid11BitAddress(0x400)).toBe(true);
      
      expect(isValid11BitAddress(-1)).toBe(false);
      expect(isValid11BitAddress(0x800)).toBe(false);
      expect(isValid11BitAddress(1.5)).toBe(false);
    });

    it('isValidStackPointer应该正确验证堆栈指针值', () => {
      expect(isValidStackPointer(0x07)).toBe(true); // 复位值
      expect(isValidStackPointer(0x7F)).toBe(true); // 最大值
      expect(isValidStackPointer(0x40)).toBe(true);
      
      expect(isValidStackPointer(0x06)).toBe(false); // 小于最小值
      expect(isValidStackPointer(0x80)).toBe(false); // 超出内部RAM
      expect(isValidStackPointer(256)).toBe(false);
    });

    it('isValidProgramCounter应该正确验证PC值', () => {
      expect(isValidProgramCounter(0)).toBe(true);
      expect(isValidProgramCounter(0xFFFF)).toBe(true);
      expect(isValidProgramCounter(0x8000)).toBe(true);
      
      expect(isValidProgramCounter(-1)).toBe(false);
      expect(isValidProgramCounter(0x10000)).toBe(false);
    });
  });

  describe('isRegisterInRange', () => {
    it('应该正确验证寄存器值是否在指定范围内', () => {
      expect(isRegisterInRange(50, 0, 100)).toBe(true);
      expect(isRegisterInRange(0, 0, 100)).toBe(true);
      expect(isRegisterInRange(100, 0, 100)).toBe(true);
      
      expect(isRegisterInRange(-1, 0, 100)).toBe(false);
      expect(isRegisterInRange(101, 0, 100)).toBe(false);
      expect(isRegisterInRange(50.5, 0, 100)).toBe(false);
      expect(isRegisterInRange('50', 0, 100)).toBe(false);
    });
  });
});

describe('组合验证守卫测试', () => {
  describe('内存访问验证', () => {
    it('isValidMemoryAccess应该正确验证内存访问权限', () => {
      // 内部RAM应该支持读写
      expect(isValidMemoryAccess(0x40, 'read_write')).toBe(true);
      expect(isValidMemoryAccess(0x40, 'read_only')).toBe(false);
      
      // SFR应该支持读写或只读
      expect(isValidMemoryAccess(0xE0, 'read_write')).toBe(true);
      expect(isValidMemoryAccess(0xE0, 'read_only')).toBe(true);
      expect(isValidMemoryAccess(0xE0, 'write_only')).toBe(false);
    });
  });

  describe('位操作验证', () => {
    it('isValidBitOperation应该正确验证位操作', () => {
      // RAM位寻址应该支持读写
      expect(isValidBitOperation(0x00, 'read')).toBe(true);
      expect(isValidBitOperation(0x7F, 'write')).toBe(true);
      
      // SFR位寻址应该检查具体寄存器
      expect(isValidBitOperation(0x80, 'read')).toBe(true); // P0可位寻址
      expect(isValidBitOperation(0x88, 'write')).toBe(true); // TCON可位寻址
    });
  });

  describe('跳转目标验证', () => {
    it('isValidJumpTarget应该正确验证跳转目标', () => {
      expect(isValidJumpTarget(0x1000, 0x2000, InstructionLength.TWO_BYTE)).toBe(true);
      expect(isValidJumpTarget(0x1000, 0x1000, InstructionLength.TWO_BYTE)).toBe(false); // 跳转到自身
      expect(isValidJumpTarget(0x1000, -1, InstructionLength.TWO_BYTE)).toBe(false); // 无效地址
    });
  });
});

describe('错误检查守卫测试', () => {
  describe('栈操作检查', () => {
    it('wouldCauseStackOverflow应该正确检测栈溢出', () => {
      expect(wouldCauseStackOverflow(0x7F, 'push')).toBe(true); // 栈顶溢出
      expect(wouldCauseStackOverflow(0x7E, 'push')).toBe(false);
      
      expect(wouldCauseStackOverflow(0x07, 'pop')).toBe(true); // 栈底溢出
      expect(wouldCauseStackOverflow(0x08, 'pop')).toBe(false);
    });
  });

  describe('除法检查', () => {
    it('wouldCauseDivisionByZero应该正确检测除零错误', () => {
      expect(wouldCauseDivisionByZero(0)).toBe(true);
      expect(wouldCauseDivisionByZero(1)).toBe(false);
      expect(wouldCauseDivisionByZero(255)).toBe(false);
    });
  });

  describe('无效指令检查', () => {
    it('isInvalidInstruction应该正确识别无效指令', () => {
      expect(isInvalidInstruction(0xA5)).toBe(true); // 0xA5通常是保留的
      expect(isInvalidInstruction(0x00)).toBe(false); // NOP是有效的
      expect(isInvalidInstruction(0x74)).toBe(false); // MOV是有效的
    });
  });
});

describe('断言类型守卫测试', () => {
  describe('成功断言', () => {
    it('assertRegister8应该在有效值时不抛出错误', () => {
      expect(() => assertRegister8(0)).not.toThrow();
      expect(() => assertRegister8(255)).not.toThrow();
    });

    it('assertRegister16应该在有效值时不抛出错误', () => {
      expect(() => assertRegister16(0)).not.toThrow();
      expect(() => assertRegister16(65535)).not.toThrow();
    });
  });

  describe('失败断言', () => {
    it('assertRegister8应该在无效值时抛出错误', () => {
      expect(() => assertRegister8(-1)).toThrow(TypeError);
      expect(() => assertRegister8(256)).toThrow(TypeError);
      expect(() => assertRegister8('255')).toThrow(TypeError);
    });

    it('assertRegister16应该在无效值时抛出错误', () => {
      expect(() => assertRegister16(-1)).toThrow(TypeError);
      expect(() => assertRegister16(65536)).toThrow(TypeError);
    });

    it('assertMemoryAddress应该在无效值时抛出错误', () => {
      expect(() => assertMemoryAddress(-1)).toThrow(TypeError);
      expect(() => assertMemoryAddress('0x1234')).toThrow(TypeError);
    });

    it('assertBitAddress应该在无效值时抛出错误', () => {
      expect(() => assertBitAddress(-1)).toThrow(TypeError);
      expect(() => assertBitAddress(256)).toThrow(TypeError);
    });

    it('assertOpCode应该在无效值时抛出错误', () => {
      expect(() => assertOpCode(-1)).toThrow(TypeError);
      expect(() => assertOpCode(256)).toThrow(TypeError);
    });
  });
});

describe('综合验证函数测试', () => {
  describe('validateCPUStateConsistency', () => {
    it('应该验证有效的CPU状态', () => {
      const validState = {
        pc: 0x1000,
        sp: 0x20,
        psw: {
          CY: false,
          AC: false,
          F0: false,
          RS1: false,
          RS0: false,
          OV: false,
          F1: false,
          P: false
        },
        registers: {
          A: 0x55,
          B: 0x33,
          R0: 0x10
        }
      };
      
      const result = validateCPUStateConsistency(validState);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('应该检测无效的CPU状态', () => {
      const invalidState = {
        pc: -1, // 无效PC
        sp: 0x05, // 无效SP (小于0x07)
        psw: { CY: 'invalid' }, // 无效PSW
        registers: {
          A: 256 // 无效寄存器值
        }
      };
      
      const result = validateCPUStateConsistency(invalidState);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('safeTypeCheck', () => {
    it('应该在类型检查通过时返回值', () => {
      const value = 42;
      const result = safeTypeCheck(isRegister8, value);
      expect(result).toBe(42);
    });

    it('应该在类型检查失败时抛出错误', () => {
      const value = 256;
      expect(() => safeTypeCheck(isRegister8, value)).toThrow(TypeError);
    });

    it('应该支持自定义错误消息', () => {
      const value = 256;
      const customMessage = 'Custom error message';
      expect(() => safeTypeCheck(isRegister8, value, customMessage)).toThrow(customMessage);
    });
  });
});

describe('性能测试', () => {
  it('类型守卫应该快速执行', () => {
    const startTime = performance.now();
    const iterations = 10000;
    
    for (let i = 0; i < iterations; i++) {
      isRegister8(i % 256);
      isRegister16(i % 65536);
      isMemoryAddress(i % 65536);
      isBitAddress(i % 256);
      isOpCode(i % 256);
    }
    
    const endTime = performance.now();
    const totalTime = endTime - startTime;
    const avgTime = totalTime / (iterations * 5); // 5个函数调用
    
    expect(avgTime).toBeLessThan(0.001); // 平均每次检查少于0.001ms
  });

  it('复杂类型守卫应该合理快速', () => {
    const validPSW = {
      CY: true,
      AC: false,
      F0: true,
      RS1: false,
      RS0: true,
      OV: false,
      F1: false,
      P: true
    };
    
    const startTime = performance.now();
    const iterations = 1000;
    
    for (let i = 0; i < iterations; i++) {
      isProgramStatusWord(validPSW);
      isValidMemoryAccess(0x40, 'read_write');
      validateCPUStateConsistency({ pc: 0x1000, sp: 0x20 });
    }
    
    const endTime = performance.now();
    const totalTime = endTime - startTime;
    const avgTime = totalTime / iterations;
    
    expect(avgTime).toBeLessThan(0.1); // 平均每次复杂验证少于0.1ms
  });
});