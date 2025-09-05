/**
 * Test Suite for 8051 Arithmetic Executor - Comprehensive Unit Tests
 * 
 * Tests all arithmetic instructions with various addressing modes,
 * edge cases, and error conditions to ensure hardware-accurate behavior.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import { 
  ArithmeticExecutor,
  createArithmeticExecutor 
} from '@/lib/simulation/core/execution/executors/arithmetic-executor';

import { createRegisterManager } from '@/lib/simulation/core/registers/register-manager';
import { createMemoryManager } from '@/lib/simulation/core/memory/memory-manager';
import { createFlagManager } from '@/lib/simulation/core/flags/flag-manager';

import type { 
  InstructionDefinition,
  InstructionContext 
} from '@/lib/simulation/types/instruction-types';

import { InstructionCategory } from '@/lib/simulation/types/instruction-types';

describe('ArithmeticExecutor', () => {
  let arithmeticExecutor: ArithmeticExecutor;
  let registerManager: any;
  let memoryManager: any;
  let flagManager: any;

  beforeEach(() => {
    registerManager = createRegisterManager();
    memoryManager = createMemoryManager();
    flagManager = createFlagManager(registerManager);
    
    arithmeticExecutor = createArithmeticExecutor(
      registerManager,
      memoryManager,
      flagManager
    );
  });

  describe('Factory Functions', () => {
    test('createArithmeticExecutor creates valid executor', () => {
      expect(arithmeticExecutor).toBeInstanceOf(ArithmeticExecutor);
    });
  });

  describe('ADD Instructions', () => {
    test('ADD A,Rn - register direct addressing', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ADD',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x28,
        opcodes: [0x28],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'AC', 'OV'],
        description: 'Add register to accumulator',
        syntax: ['ADD A,R0']
      };

      // Setup: A = 0x50, R0 = 0x30
      registerManager.writeRegister(0xE0, 0x50); // Accumulator
      registerManager.writeRegister(0x00, 0x30); // R0

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: 'R0',
            type: 'REGISTER' as any,
            addressingMode: 'REGISTER' as any,
            registerIndex: 0
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x1001);
      expect(result.cyclesUsed).toBe(1);

      // Verify result: A = 0x50 + 0x30 = 0x80
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x80);

      // Verify flags
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0); // C flag should be clear
      expect(psw & 0x40).toBe(0); // AC flag should be clear
      expect(psw & 0x04).toBe(0); // OV flag should be clear
    });

    test('ADD A,#data - immediate addressing with overflow', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ADD',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x24,
        opcodes: [0x24],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'AC', 'OV'],
        description: 'Add immediate to accumulator',
        syntax: ['ADD A,#data']
      };

      // Setup: A = 0x7F (127), immediate = 0x01
      registerManager.writeRegister(0xE0, 0x7F); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#01H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x01
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x7F + 0x01 = 0x80 (signed overflow)
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x80);

      // Verify overflow flag is set
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x04).toBe(0x04); // OV flag should be set
    });

    test('ADD A,@Ri - indirect addressing with carry', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ADD',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x26,
        opcodes: [0x26],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'AC', 'OV'],
        description: 'Add indirect RAM to accumulator',
        syntax: ['ADD A,@R0']
      };

      // Setup: A = 0xFF, R0 = 0x30 (pointer), RAM[0x30] = 0x02
      registerManager.writeRegister(0xE0, 0xFF); // Accumulator
      registerManager.writeRegister(0x00, 0x30); // R0 as pointer
      memoryManager.writeMemory(0x30, 0x02); // Data in RAM

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '@R0',
            type: 'INDIRECT' as any,
            addressingMode: 'INDIRECT' as any,
            registerIndex: 0
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0xFF + 0x02 = 0x01 (with carry)
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x01);

      // Verify carry flag is set
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag should be set
    });
  });

  describe('ADDC Instructions', () => {
    test('ADDC A,#data - add with carry flag set', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ADDC',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x34,
        opcodes: [0x34],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'AC', 'OV'],
        description: 'Add immediate with carry to accumulator',
        syntax: ['ADDC A,#data']
      };

      // Setup: A = 0x50, immediate = 0x30, C flag = 1
      registerManager.writeRegister(0xE0, 0x50); // Accumulator
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag set

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#30H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x30
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x50 + 0x30 + 1 = 0x81
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x81);
    });
  });

  describe('SUBB Instructions', () => {
    test('SUBB A,#data - subtract with borrow', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SUBB',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x94,
        opcodes: [0x94],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'AC', 'OV'],
        description: 'Subtract immediate with borrow from accumulator',
        syntax: ['SUBB A,#data']
      };

      // Setup: A = 0x50, immediate = 0x30, C flag = 0
      registerManager.writeRegister(0xE0, 0x50); // Accumulator
      registerManager.writeRegister(0xD0, 0x00); // PSW with C flag clear

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#30H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x30
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x50 - 0x30 - 0 = 0x20
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x20);
    });

    test('SUBB A,#data - subtract with borrow flag', () => {
      // Setup: A = 0x30, immediate = 0x50, C flag = 1 (borrow)
      registerManager.writeRegister(0xE0, 0x30); // Accumulator
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag set

      const instruction: InstructionDefinition = {
        mnemonic: 'SUBB',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x94,
        opcodes: [0x94],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'AC', 'OV'],
        description: 'Subtract immediate with borrow from accumulator',
        syntax: ['SUBB A,#data']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#50H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x50
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x30 - 0x50 - 1 = 0xDF (underflow)
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xDF);

      // Verify carry flag remains set (borrow occurred)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag should be set
    });
  });

  describe('MUL AB Instruction', () => {
    test('MUL AB - basic multiplication', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MUL',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0xA4,
        opcodes: [0xA4, 0x00], // MUL AB has specific encoding
        length: 2,
        cycles: 4,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'OV'],
        description: 'Multiply A and B',
        syntax: ['MUL AB']
      };

      // Setup: A = 0x0A (10), B = 0x0C (12)
      registerManager.writeRegister(0xE0, 0x0A); // Accumulator
      registerManager.writeRegister(0xF0, 0x0C); // B register

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: 'B',
            type: 'REGISTER' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.cyclesUsed).toBe(4);

      // Verify result: 10 * 12 = 120 = 0x78
      // Low byte in A, high byte in B
      const accResult = registerManager.readRegister(0xE0);
      const bResult = registerManager.readRegister(0xF0);
      expect(accResult.value).toBe(0x78); // Low byte
      expect(bResult.value).toBe(0x00); // High byte

      // Verify flags (C cleared, OV cleared for result < 256)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0); // C flag cleared
      expect(psw & 0x04).toBe(0); // OV flag cleared
    });

    test('MUL AB - overflow result', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MUL',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0xA4,
        opcodes: [0xA4, 0x00],
        length: 2,
        cycles: 4,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'OV'],
        description: 'Multiply A and B',
        syntax: ['MUL AB']
      };

      // Setup: A = 0x20 (32), B = 0x10 (16)
      registerManager.writeRegister(0xE0, 0x20); // Accumulator
      registerManager.writeRegister(0xF0, 0x10); // B register

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: 'B',
            type: 'REGISTER' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: 32 * 16 = 512 = 0x0200
      const accResult = registerManager.readRegister(0xE0);
      const bResult = registerManager.readRegister(0xF0);
      expect(accResult.value).toBe(0x00); // Low byte
      expect(bResult.value).toBe(0x02); // High byte

      // Verify overflow flag set (result > 255)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x04).toBe(0x04); // OV flag should be set
    });
  });

  describe('DIV AB Instruction', () => {
    test('DIV AB - basic division', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'DIV',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x84,
        opcodes: [0x84, 0x00],
        length: 2,
        cycles: 4,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'OV'],
        description: 'Divide A by B',
        syntax: ['DIV AB']
      };

      // Setup: A = 0x50 (80), B = 0x0A (10)
      registerManager.writeRegister(0xE0, 0x50); // Accumulator
      registerManager.writeRegister(0xF0, 0x0A); // B register

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: 'B',
            type: 'REGISTER' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.cyclesUsed).toBe(4);

      // Verify result: 80 / 10 = 8 remainder 0
      const accResult = registerManager.readRegister(0xE0);
      const bResult = registerManager.readRegister(0xF0);
      expect(accResult.value).toBe(0x08); // Quotient in A
      expect(bResult.value).toBe(0x00); // Remainder in B

      // Verify flags (C cleared, OV cleared)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0); // C flag cleared
      expect(psw & 0x04).toBe(0); // OV flag cleared
    });

    test('DIV AB - division by zero', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'DIV',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x84,
        opcodes: [0x84, 0x00],
        length: 2,
        cycles: 4,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'OV'],
        description: 'Divide A by B',
        syntax: ['DIV AB']
      };

      // Setup: A = 0x50, B = 0x00 (divide by zero)
      registerManager.writeRegister(0xE0, 0x50); // Accumulator
      registerManager.writeRegister(0xF0, 0x00); // B register = 0

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: 'B',
            type: 'REGISTER' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify behavior: Division by zero sets OV flag, result undefined
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x04).toBe(0x04); // OV flag should be set
      expect(psw & 0x80).toBe(0); // C flag should be cleared
    });
  });

  describe('DA A Instruction', () => {
    test('DA A - decimal adjust after BCD addition', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'DA',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0xD4,
        opcodes: [0xD4],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: ['C'],
        description: 'Decimal adjust accumulator',
        syntax: ['DA A']
      };

      // Setup: A = 0x9C (BCD addition result that needs adjustment)
      // This represents 99 + 03 = 9C in hex, should be adjusted to 02 with carry
      registerManager.writeRegister(0xE0, 0x9C); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify decimal adjustment: 0x9C + 0x06 = 0xA2, but BCD needs further adjustment
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x02); // Proper BCD result

      // Verify carry flag set
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag should be set
    });
  });

  describe('INC Instructions', () => {
    test('INC A - increment accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'INC',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x04,
        opcodes: [0x04],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Increment accumulator',
        syntax: ['INC A']
      };

      // Setup: A = 0x7F
      registerManager.writeRegister(0xE0, 0x7F);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x7F + 1 = 0x80
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x80);
    });

    test('INC Rn - increment register', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'INC',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x08,
        opcodes: [0x08],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Increment register',
        syntax: ['INC R0']
      };

      // Setup: R0 = 0xFF
      registerManager.writeRegister(0x00, 0xFF);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'R0',
            type: 'REGISTER' as any,
            addressingMode: 'REGISTER' as any,
            registerIndex: 0
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify rollover: R0 = 0xFF + 1 = 0x00
      const regResult = registerManager.readRegister(0x00);
      expect(regResult.value).toBe(0x00);
    });

    test('INC @Ri - increment indirect RAM', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'INC',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x06,
        opcodes: [0x06],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Increment indirect RAM',
        syntax: ['INC @R0']
      };

      // Setup: R0 = 0x30 (pointer), RAM[0x30] = 0xFE
      registerManager.writeRegister(0x00, 0x30);
      memoryManager.writeMemory(0x30, 0xFE);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '@R0',
            type: 'INDIRECT' as any,
            addressingMode: 'INDIRECT' as any,
            registerIndex: 0
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify increment: RAM[0x30] = 0xFE + 1 = 0xFF
      const memResult = memoryManager.readMemory(0x30);
      expect(memResult.value).toBe(0xFF);
    });
  });

  describe('DEC Instructions', () => {
    test('DEC A - decrement accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'DEC',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x14,
        opcodes: [0x14],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Decrement accumulator',
        syntax: ['DEC A']
      };

      // Setup: A = 0x01
      registerManager.writeRegister(0xE0, 0x01);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x01 - 1 = 0x00
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x00);
    });

    test('DEC A - decrement with underflow', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'DEC',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x14,
        opcodes: [0x14],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Decrement accumulator',
        syntax: ['DEC A']
      };

      // Setup: A = 0x00
      registerManager.writeRegister(0xE0, 0x00);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify underflow: A = 0x00 - 1 = 0xFF
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xFF);
    });
  });

  describe('Error Handling', () => {
    test('handles invalid instruction mnemonic', () => {
      const invalidInstruction: InstructionDefinition = {
        mnemonic: 'INVALID_ARITH',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0xFF,
        opcodes: [0xFF],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Invalid arithmetic instruction',
        syntax: []
      };

      const context: InstructionContext = {
        instruction: invalidInstruction,
        operands: [],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported arithmetic instruction');
    });

    test('handles missing operands', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ADD',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x24,
        opcodes: [0x24],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Add immediate to accumulator',
        syntax: ['ADD A,#data']
      };

      const context: InstructionContext = {
        instruction,
        operands: [], // Missing operands
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = arithmeticExecutor.executeInstruction(context);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid operand count');
    });
  });

  describe('Performance Tests', () => {
    test('arithmetic operations complete within timing requirements', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ADD',
        category: InstructionCategory.ARITHMETIC,
        opcode: 0x24,
        opcodes: [0x24],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C', 'AC', 'OV'],
        description: 'Add immediate to accumulator',
        syntax: ['ADD A,#data']
      };

      registerManager.writeRegister(0xE0, 0x50);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#30H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x30
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const startTime = performance.now();
      const numExecutions = 1000;

      for (let i = 0; i < numExecutions; i++) {
        const result = arithmeticExecutor.executeInstruction(context);
        expect(result.success).toBe(true);
      }

      const endTime = performance.now();
      const averageTime = (endTime - startTime) / numExecutions;

      // Performance target: <50μs per arithmetic instruction
      expect(averageTime).toBeLessThan(50);

      console.log(`Arithmetic Executor Performance: ${averageTime.toFixed(3)}μs per instruction`);
    });
  });
});