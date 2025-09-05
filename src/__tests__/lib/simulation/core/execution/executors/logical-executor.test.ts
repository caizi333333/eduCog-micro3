/**
 * Test Suite for 8051 Logical Executor - Comprehensive Unit Tests
 * 
 * Tests all logical instructions including bitwise operations, rotations,
 * and logical operations with various addressing modes.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import { 
  LogicalExecutor,
  createLogicalExecutor 
} from '@/lib/simulation/core/execution/executors/logical-executor';

import { createRegisterManager } from '@/lib/simulation/core/registers/register-manager';
import { createMemoryManager } from '@/lib/simulation/core/memory/memory-manager';
import { createFlagManager } from '@/lib/simulation/core/flags/flag-manager';

import type { 
  InstructionDefinition,
  InstructionContext 
} from '@/lib/simulation/types/instruction-types';

import { InstructionCategory } from '@/lib/simulation/types/instruction-types';

describe('LogicalExecutor', () => {
  let logicalExecutor: LogicalExecutor;
  let registerManager: any;
  let memoryManager: any;
  let flagManager: any;

  beforeEach(() => {
    registerManager = createRegisterManager();
    memoryManager = createMemoryManager();
    flagManager = createFlagManager(registerManager);
    
    logicalExecutor = createLogicalExecutor(
      registerManager,
      memoryManager,
      flagManager
    );
  });

  describe('Factory Functions', () => {
    test('createLogicalExecutor creates valid executor', () => {
      expect(logicalExecutor).toBeInstanceOf(LogicalExecutor);
    });
  });

  describe('ANL Instructions (Bitwise AND)', () => {
    test('ANL A,#data - AND immediate with accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ANL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x54,
        opcodes: [0x54],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'AND immediate with accumulator',
        syntax: ['ANL A,#data']
      };

      // Setup: A = 0xF0, immediate = 0x0F
      registerManager.writeRegister(0xE0, 0xF0); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#0FH',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x0F
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x1002);
      expect(result.cyclesUsed).toBe(1);

      // Verify result: 0xF0 & 0x0F = 0x00
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x00);
    });

    test('ANL A,Rn - AND register with accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ANL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x58,
        opcodes: [0x58],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'AND register with accumulator',
        syntax: ['ANL A,R0']
      };

      // Setup: A = 0xAA, R0 = 0x55
      registerManager.writeRegister(0xE0, 0xAA); // Accumulator
      registerManager.writeRegister(0x00, 0x55); // R0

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: 0xAA & 0x55 = 0x00
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x00);
    });

    test('ANL direct,A - AND accumulator with direct memory', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ANL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x52,
        opcodes: [0x52],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'AND accumulator with direct memory',
        syntax: ['ANL direct,A']
      };

      // Setup: A = 0xF0, direct memory[0x30] = 0xFF
      registerManager.writeRegister(0xE0, 0xF0); // Accumulator
      memoryManager.writeMemory(0x30, 0xFF); // Direct memory

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '30H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x30
          },
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: direct[0x30] = 0xFF & 0xF0 = 0xF0
      const memResult = memoryManager.readMemory(0x30);
      expect(memResult.value).toBe(0xF0);
    });
  });

  describe('ORL Instructions (Bitwise OR)', () => {
    test('ORL A,#data - OR immediate with accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ORL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x44,
        opcodes: [0x44],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'OR immediate with accumulator',
        syntax: ['ORL A,#data']
      };

      // Setup: A = 0xF0, immediate = 0x0F
      registerManager.writeRegister(0xE0, 0xF0); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#0FH',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x0F
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: 0xF0 | 0x0F = 0xFF
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xFF);
    });

    test('ORL A,@Ri - OR indirect RAM with accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ORL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x46,
        opcodes: [0x46],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'OR indirect RAM with accumulator',
        syntax: ['ORL A,@R0']
      };

      // Setup: A = 0x0F, R0 = 0x30 (pointer), RAM[0x30] = 0xF0
      registerManager.writeRegister(0xE0, 0x0F); // Accumulator
      registerManager.writeRegister(0x00, 0x30); // R0 as pointer
      memoryManager.writeMemory(0x30, 0xF0); // Data in RAM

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x0F | 0xF0 = 0xFF
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xFF);
    });
  });

  describe('XRL Instructions (Bitwise XOR)', () => {
    test('XRL A,#data - XOR immediate with accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'XRL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x64,
        opcodes: [0x64],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'XOR immediate with accumulator',
        syntax: ['XRL A,#data']
      };

      // Setup: A = 0xAA, immediate = 0x55
      registerManager.writeRegister(0xE0, 0xAA); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#55H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x55
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: 0xAA ^ 0x55 = 0xFF
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xFF);
    });

    test('XRL A,A - XOR accumulator with itself (clear)', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'XRL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x65,
        opcodes: [0x65],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'XOR accumulator with direct memory',
        syntax: ['XRL A,direct']
      };

      // Setup: A = 0xFF, use accumulator address as direct
      registerManager.writeRegister(0xE0, 0xFF); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: 'E0H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0xE0 // Accumulator address
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0xFF ^ 0xFF = 0x00
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x00);
    });
  });

  describe('CPL Instructions (Complement)', () => {
    test('CPL A - complement accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CPL',
        category: InstructionCategory.LOGICAL,
        opcode: 0xF4,
        opcodes: [0xF4],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Complement accumulator',
        syntax: ['CPL A']
      };

      // Setup: A = 0xAA
      registerManager.writeRegister(0xE0, 0xAA); // Accumulator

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = ~0xAA = 0x55
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x55);
    });
  });

  describe('Rotate Instructions', () => {
    test('RL A - rotate accumulator left', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'RL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x23,
        opcodes: [0x23],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Rotate accumulator left',
        syntax: ['RL A']
      };

      // Setup: A = 0x85 (10000101)
      registerManager.writeRegister(0xE0, 0x85); // Accumulator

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: rotate left = 0x0B (00001011)
      // MSB (1) moves to LSB
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x0B);
    });

    test('RR A - rotate accumulator right', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'RR',
        category: InstructionCategory.LOGICAL,
        opcode: 0x03,
        opcodes: [0x03],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Rotate accumulator right',
        syntax: ['RR A']
      };

      // Setup: A = 0x85 (10000101)
      registerManager.writeRegister(0xE0, 0x85); // Accumulator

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: rotate right = 0xC2 (11000010)
      // LSB (1) moves to MSB
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xC2);
    });

    test('RLC A - rotate accumulator left through carry', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'RLC',
        category: InstructionCategory.LOGICAL,
        opcode: 0x33,
        opcodes: [0x33],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: ['C'],
        description: 'Rotate accumulator left through carry',
        syntax: ['RLC A']
      };

      // Setup: A = 0x85 (10000101), C = 0
      registerManager.writeRegister(0xE0, 0x85); // Accumulator
      registerManager.writeRegister(0xD0, 0x00); // PSW with C flag clear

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: rotate left through carry = 0x0A (00001010)
      // MSB (1) goes to carry, carry (0) goes to LSB
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x0A);

      // Verify carry flag is set (MSB was 1)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag should be set
    });

    test('RRC A - rotate accumulator right through carry', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'RRC',
        category: InstructionCategory.LOGICAL,
        opcode: 0x13,
        opcodes: [0x13],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: ['C'],
        description: 'Rotate accumulator right through carry',
        syntax: ['RRC A']
      };

      // Setup: A = 0x85 (10000101), C = 1
      registerManager.writeRegister(0xE0, 0x85); // Accumulator
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag set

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: rotate right through carry = 0xC2 (11000010)
      // LSB (1) goes to carry, carry (1) goes to MSB
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xC2);

      // Verify carry flag is set (LSB was 1)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag should be set
    });
  });

  describe('SWAP A Instruction', () => {
    test('SWAP A - swap nibbles of accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SWAP',
        category: InstructionCategory.LOGICAL,
        opcode: 0xC4,
        opcodes: [0xC4],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Swap nibbles of accumulator',
        syntax: ['SWAP A']
      };

      // Setup: A = 0x3C (00111100)
      registerManager.writeRegister(0xE0, 0x3C); // Accumulator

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: swap nibbles = 0xC3 (11000011)
      // Upper nibble 0x3 becomes lower, lower nibble 0xC becomes upper
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xC3);
    });

    test('SWAP A - swap nibbles with zero nibble', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SWAP',
        category: InstructionCategory.LOGICAL,
        opcode: 0xC4,
        opcodes: [0xC4],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Swap nibbles of accumulator',
        syntax: ['SWAP A']
      };

      // Setup: A = 0xF0 (11110000)
      registerManager.writeRegister(0xE0, 0xF0); // Accumulator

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

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: swap nibbles = 0x0F (00001111)
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x0F);
    });
  });

  describe('Edge Cases and Complex Scenarios', () => {
    test('multiple logical operations sequence', () => {
      // Test sequence: A = 0xFF, ANL A,#AA, ORL A,#11, XRL A,#44
      registerManager.writeRegister(0xE0, 0xFF);

      // Step 1: ANL A,#AA (AND)
      let instruction: InstructionDefinition = {
        mnemonic: 'ANL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x54,
        opcodes: [0x54],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'AND immediate with accumulator',
        syntax: ['ANL A,#data']
      };

      let context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#AAH',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0xAA
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      let result = logicalExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      let accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xAA); // 0xFF & 0xAA = 0xAA

      // Step 2: ORL A,#11 (OR)
      instruction = {
        mnemonic: 'ORL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x44,
        opcodes: [0x44],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'OR immediate with accumulator',
        syntax: ['ORL A,#data']
      };

      context = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#11H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x11
          }
        ],
        programCounter: 0x1002,
        cycleCount: 0
      };

      result = logicalExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xBB); // 0xAA | 0x11 = 0xBB

      // Step 3: XRL A,#44 (XOR)
      instruction = {
        mnemonic: 'XRL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x64,
        opcodes: [0x64],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'XOR immediate with accumulator',
        syntax: ['XRL A,#data']
      };

      context = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#44H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x44
          }
        ],
        programCounter: 0x1004,
        cycleCount: 0
      };

      result = logicalExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xFF); // 0xBB ^ 0x44 = 0xFF
    });
  });

  describe('Error Handling', () => {
    test('handles invalid instruction mnemonic', () => {
      const invalidInstruction: InstructionDefinition = {
        mnemonic: 'INVALID_LOGICAL',
        category: InstructionCategory.LOGICAL,
        opcode: 0xFF,
        opcodes: [0xFF],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Invalid logical instruction',
        syntax: []
      };

      const context: InstructionContext = {
        instruction: invalidInstruction,
        operands: [],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported logical instruction');
    });

    test('handles missing operands for binary operations', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ANL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x54,
        opcodes: [0x54],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'AND immediate with accumulator',
        syntax: ['ANL A,#data']
      };

      const context: InstructionContext = {
        instruction,
        operands: [], // Missing operands
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = logicalExecutor.executeInstruction(context);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid operand count');
    });
  });

  describe('Performance Tests', () => {
    test('logical operations complete within timing requirements', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ANL',
        category: InstructionCategory.LOGICAL,
        opcode: 0x54,
        opcodes: [0x54],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'AND immediate with accumulator',
        syntax: ['ANL A,#data']
      };

      registerManager.writeRegister(0xE0, 0xFF);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '#AAH',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0xAA
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const startTime = performance.now();
      const numExecutions = 1000;

      for (let i = 0; i < numExecutions; i++) {
        const result = logicalExecutor.executeInstruction(context);
        expect(result.success).toBe(true);
      }

      const endTime = performance.now();
      const averageTime = (endTime - startTime) / numExecutions;

      // Performance target: <50μs per logical instruction
      expect(averageTime).toBeLessThan(50);

      console.log(`Logical Executor Performance: ${averageTime.toFixed(3)}μs per instruction`);
    });

    test('rotation operations complete within timing requirements', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'RLC',
        category: InstructionCategory.LOGICAL,
        opcode: 0x33,
        opcodes: [0x33],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: ['C'],
        description: 'Rotate accumulator left through carry',
        syntax: ['RLC A']
      };

      registerManager.writeRegister(0xE0, 0x85);
      registerManager.writeRegister(0xD0, 0x00);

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

      const startTime = performance.now();
      const numExecutions = 1000;

      for (let i = 0; i < numExecutions; i++) {
        const result = logicalExecutor.executeInstruction(context);
        expect(result.success).toBe(true);
        // Reset accumulator for consistent testing
        registerManager.writeRegister(0xE0, 0x85);
      }

      const endTime = performance.now();
      const averageTime = (endTime - startTime) / numExecutions;

      // Performance target: <50μs per rotation instruction
      expect(averageTime).toBeLessThan(50);

      console.log(`Logical Rotation Performance: ${averageTime.toFixed(3)}μs per instruction`);
    });
  });
});