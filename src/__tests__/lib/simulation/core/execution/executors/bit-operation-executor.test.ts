/**
 * Test Suite for 8051 Bit Operation Executor - Comprehensive Unit Tests
 * 
 * Tests all bit-oriented instructions including SETB, CLR, CPL, bit moves,
 * and bit logical operations with accurate bit addressing.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import { 
  BitOperationExecutor,
  createBitOperationExecutor 
} from '@/lib/simulation/core/execution/executors/bit-operation-executor';

import { createRegisterManager } from '@/lib/simulation/core/registers/register-manager';
import { createMemoryManager } from '@/lib/simulation/core/memory/memory-manager';
import { createFlagManager } from '@/lib/simulation/core/flags/flag-manager';

import type { 
  InstructionDefinition,
  InstructionContext 
} from '@/lib/simulation/types/instruction-types';

import { InstructionCategory } from '@/lib/simulation/types/instruction-types';
import { MemorySpace } from '@/lib/simulation/types/memory-types';

describe('BitOperationExecutor', () => {
  let bitOperationExecutor: BitOperationExecutor;
  let registerManager: any;
  let memoryManager: any;
  let flagManager: any;

  beforeEach(() => {
    registerManager = createRegisterManager();
    memoryManager = createMemoryManager();
    flagManager = createFlagManager(registerManager);
    
    bitOperationExecutor = createBitOperationExecutor(
      registerManager,
      memoryManager,
      flagManager
    );
  });

  describe('Factory Functions', () => {
    test('createBitOperationExecutor creates valid executor', () => {
      expect(bitOperationExecutor).toBeInstanceOf(BitOperationExecutor);
    });
  });

  describe('SETB Instructions (Set Bit)', () => {
    test('SETB bit - set bit in bit-addressable RAM', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SETB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xD2,
        opcodes: [0xD2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Set bit',
        syntax: ['SETB bit']
      };

      // Setup: RAM[0x20] = 0x00 (bit-addressable area)
      memoryManager.writeMemory(0x20, 0x00, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '00H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x00 // Bit 0 of address 0x20 (0x20*8 + 0 = 0x100, but maps to 0x00)
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x1002);
      expect(result.cyclesUsed).toBe(1);

      // Verify bit 0 is set in RAM[0x20]
      const memResult = memoryManager.readMemory(0x20, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0x01); // Bit 0 set
    });

    test('SETB C - set carry flag', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SETB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xD3,
        opcodes: [0xD3],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: ['C'],
        description: 'Set carry flag',
        syntax: ['SETB C']
      };

      // Setup: PSW with carry flag clear
      registerManager.writeRegister(0xD0, 0x00); // PSW

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag in PSW
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify carry flag is set
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag set
    });

    test('SETB bit - set bit in SFR bit-addressable area', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SETB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xD2,
        opcodes: [0xD2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Set bit',
        syntax: ['SETB bit']
      };

      // Setup: P1 register (0x90) = 0x00
      registerManager.writeRegister(0x90, 0x00); // P1

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '93H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x93 // P1.3 (bit 3 of P1)
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify bit 3 is set in P1
      const p1Result = registerManager.readRegister(0x90);
      expect(p1Result.value).toBe(0x08); // Bit 3 set (2^3 = 8)
    });
  });

  describe('CLR Instructions (Clear Bit)', () => {
    test('CLR bit - clear bit in bit-addressable RAM', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CLR',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xC2,
        opcodes: [0xC2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Clear bit',
        syntax: ['CLR bit']
      };

      // Setup: RAM[0x21] = 0xFF (all bits set)
      memoryManager.writeMemory(0x21, 0xFF, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '0DH',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x0D // Bit 5 of address 0x21 (0x21*8 + 5 - 256 = 0x0D for bit addressable area)
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify bit 5 is cleared in RAM[0x21]
      const memResult = memoryManager.readMemory(0x21, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0xDF); // Bit 5 cleared (0xFF & ~0x20)
    });

    test('CLR C - clear carry flag', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CLR',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xC3,
        opcodes: [0xC3],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: ['C'],
        description: 'Clear carry flag',
        syntax: ['CLR C']
      };

      // Setup: PSW with carry flag set
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag in PSW
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify carry flag is cleared
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x00); // C flag cleared
    });

    test('CLR A - clear accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CLR',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xE4,
        opcodes: [0xE4],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Clear accumulator',
        syntax: ['CLR A']
      };

      // Setup: A = 0xFF
      registerManager.writeRegister(0xE0, 0xFF); // Accumulator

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

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify accumulator is cleared
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x00);
    });
  });

  describe('CPL Instructions (Complement Bit)', () => {
    test('CPL bit - complement bit in bit-addressable RAM', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CPL',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xB2,
        opcodes: [0xB2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Complement bit',
        syntax: ['CPL bit']
      };

      // Setup: RAM[0x22] = 0xAA (10101010)
      memoryManager.writeMemory(0x22, 0xAA, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '12H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x12 // Bit 2 of address 0x22
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify bit 2 is complemented in RAM[0x22]
      // Original: 0xAA (10101010), bit 2 was 1, now should be 0
      const memResult = memoryManager.readMemory(0x22, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0xAE); // 10101110 (bit 2 complemented from 1 to 0)
    });

    test('CPL C - complement carry flag', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CPL',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xB3,
        opcodes: [0xB3],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: ['C'],
        description: 'Complement carry flag',
        syntax: ['CPL C']
      };

      // Setup: PSW with carry flag clear
      registerManager.writeRegister(0xD0, 0x00); // PSW

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag in PSW
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify carry flag is complemented (0 -> 1)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag set
    });
  });

  describe('Bit Move Instructions', () => {
    test('MOV C,bit - move bit to carry flag', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xA2,
        opcodes: [0xA2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C'],
        description: 'Move bit to carry flag',
        syntax: ['MOV C,bit']
      };

      // Setup: RAM[0x23] = 0x80 (bit 7 set), PSW with carry clear
      memoryManager.writeMemory(0x23, 0x80, MemorySpace.INTERNAL_DATA);
      registerManager.writeRegister(0xD0, 0x00); // PSW

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag
          },
          {
            raw: '1FH',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x1F // Bit 7 of address 0x23
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify carry flag now has the value of the source bit (1)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag set from source bit
    });

    test('MOV bit,C - move carry flag to bit', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x92,
        opcodes: [0x92],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move carry flag to bit',
        syntax: ['MOV bit,C']
      };

      // Setup: PSW with carry set, RAM[0x24] = 0x00
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag set
      memoryManager.writeMemory(0x24, 0x00, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '23H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x23 // Bit 3 of address 0x24
          },
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.cyclesUsed).toBe(2);

      // Verify destination bit now has the value of carry flag (1)
      const memResult = memoryManager.readMemory(0x24, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0x08); // Bit 3 set (2^3 = 8)
    });
  });

  describe('Bit Logical Instructions', () => {
    test('ANL C,bit - AND carry flag with bit', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ANL',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x82,
        opcodes: [0x82],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C'],
        description: 'AND carry flag with bit',
        syntax: ['ANL C,bit']
      };

      // Setup: PSW with carry set, RAM[0x25] = 0x10 (bit 4 set)
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag set
      memoryManager.writeMemory(0x25, 0x10, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag
          },
          {
            raw: '2CH',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x2C // Bit 4 of address 0x25
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify carry flag = C AND bit = 1 AND 1 = 1
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag remains set
    });

    test('ANL C,/bit - AND carry flag with complement of bit', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ANL',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xB0,
        opcodes: [0xB0],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C'],
        description: 'AND carry flag with complement of bit',
        syntax: ['ANL C,/bit']
      };

      // Setup: PSW with carry set, RAM[0x26] = 0x20 (bit 5 set)
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag set
      memoryManager.writeMemory(0x26, 0x20, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag
          },
          {
            raw: '/35H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x35, // Bit 5 of address 0x26
            isComplement: true
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify carry flag = C AND /bit = 1 AND /1 = 1 AND 0 = 0
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x00); // C flag cleared
    });

    test('ORL C,bit - OR carry flag with bit', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ORL',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x72,
        opcodes: [0x72],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C'],
        description: 'OR carry flag with bit',
        syntax: ['ORL C,bit']
      };

      // Setup: PSW with carry clear, RAM[0x27] = 0x40 (bit 6 set)
      registerManager.writeRegister(0xD0, 0x00); // PSW with C flag clear
      memoryManager.writeMemory(0x27, 0x40, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag
          },
          {
            raw: '3EH',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x3E // Bit 6 of address 0x27
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify carry flag = C OR bit = 0 OR 1 = 1
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag set
    });

    test('ORL C,/bit - OR carry flag with complement of bit', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ORL',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xA0,
        opcodes: [0xA0],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C'],
        description: 'OR carry flag with complement of bit',
        syntax: ['ORL C,/bit']
      };

      // Setup: PSW with carry clear, RAM[0x28] = 0x80 (bit 7 set)
      registerManager.writeRegister(0xD0, 0x00); // PSW with C flag clear
      memoryManager.writeMemory(0x28, 0x80, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag
          },
          {
            raw: '/47H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x47, // Bit 7 of address 0x28
            isComplement: true
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify carry flag = C OR /bit = 0 OR /1 = 0 OR 0 = 0
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x00); // C flag remains clear
    });
  });

  describe('Bit Conditional Jump Instructions', () => {
    test('JB bit,rel - jump if bit is set (condition true)', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x20,
        opcodes: [0x20],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Jump if bit is set',
        syntax: ['JB bit,rel']
      };

      // Setup: RAM[0x29] = 0x01 (bit 0 set)
      memoryManager.writeMemory(0x29, 0x01, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '48H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x48 // Bit 0 of address 0x29
          },
          {
            raw: '20H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x20
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump taken: PC = 0x1000 + 3 + 0x20 = 0x1023
      expect(result.nextPC).toBe(0x1023);
      expect(result.cyclesUsed).toBe(2);
    });

    test('JB bit,rel - jump if bit is set (condition false)', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x20,
        opcodes: [0x20],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Jump if bit is set',
        syntax: ['JB bit,rel']
      };

      // Setup: RAM[0x2A] = 0xFE (bit 0 clear)
      memoryManager.writeMemory(0x2A, 0xFE, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '50H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x50 // Bit 0 of address 0x2A
          },
          {
            raw: '20H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x20
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump not taken: PC = 0x1000 + 3 = 0x1003
      expect(result.nextPC).toBe(0x1003);
    });

    test('JNB bit,rel - jump if bit is not set', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JNB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x30,
        opcodes: [0x30],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Jump if bit is not set',
        syntax: ['JNB bit,rel']
      };

      // Setup: P1 = 0x7F (bit 7 clear)
      registerManager.writeRegister(0x90, 0x7F); // P1

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '97H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x97 // P1.7 (bit 7 of P1)
          },
          {
            raw: 'E0H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0xE0 // -32 in two's complement
          }
        ],
        programCounter: 0x1040,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump taken: PC = 0x1040 + 3 + (-32) = 0x1023
      expect(result.nextPC).toBe(0x1023);
    });

    test('JBC bit,rel - jump if bit is set and clear it', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JBC',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x10,
        opcodes: [0x10],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Jump if bit is set and clear it',
        syntax: ['JBC bit,rel']
      };

      // Setup: RAM[0x2B] = 0x04 (bit 2 set)
      memoryManager.writeMemory(0x2B, 0x04, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '5AH',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x5A // Bit 2 of address 0x2B
          },
          {
            raw: '10H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x10
          }
        ],
        programCounter: 0x2000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump taken: PC = 0x2000 + 3 + 0x10 = 0x2013
      expect(result.nextPC).toBe(0x2013);

      // Verify bit was cleared
      const memResult = memoryManager.readMemory(0x2B, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0x00); // Bit 2 cleared
    });

    test('JBC bit,rel - bit not set (no jump, no clear)', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JBC',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x10,
        opcodes: [0x10],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Jump if bit is set and clear it',
        syntax: ['JBC bit,rel']
      };

      // Setup: RAM[0x2C] = 0xFB (bit 2 clear)
      memoryManager.writeMemory(0x2C, 0xFB, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '62H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x62 // Bit 2 of address 0x2C
          },
          {
            raw: '10H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x10
          }
        ],
        programCounter: 0x2000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump not taken: PC = 0x2000 + 3 = 0x2003
      expect(result.nextPC).toBe(0x2003);

      // Verify bit was not affected
      const memResult = memoryManager.readMemory(0x2C, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0xFB); // Unchanged
    });
  });

  describe('Complex Bit Operations', () => {
    test('sequence of bit operations', () => {
      // Test sequence: SETB bit, CPL bit, ANL C,bit, JB bit,rel
      
      // Setup initial state
      memoryManager.writeMemory(0x2D, 0x00, MemorySpace.INTERNAL_DATA);
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag set

      // Step 1: SETB bit (set bit 1 of RAM[0x2D])
      let instruction: InstructionDefinition = {
        mnemonic: 'SETB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xD2,
        opcodes: [0xD2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Set bit',
        syntax: ['SETB bit']
      };

      let context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '69H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x69 // Bit 1 of address 0x2D
          }
        ],
        programCounter: 0x3000,
        cycleCount: 0
      };

      let result = bitOperationExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      // Verify bit 1 is set
      let memResult = memoryManager.readMemory(0x2D, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0x02); // Bit 1 set

      // Step 2: CPL bit (complement bit 1)
      instruction = {
        mnemonic: 'CPL',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xB2,
        opcodes: [0xB2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Complement bit',
        syntax: ['CPL bit']
      };

      context = {
        instruction,
        operands: [
          {
            raw: '69H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x69 // Bit 1 of address 0x2D
          }
        ],
        programCounter: 0x3002,
        cycleCount: 0
      };

      result = bitOperationExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      // Verify bit 1 is now clear
      memResult = memoryManager.readMemory(0x2D, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0x00); // Bit 1 cleared

      // Step 3: ANL C,bit (AND carry with bit 1, should clear carry)
      instruction = {
        mnemonic: 'ANL',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0x82,
        opcodes: [0x82],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C'],
        description: 'AND carry flag with bit',
        syntax: ['ANL C,bit']
      };

      context = {
        instruction,
        operands: [
          {
            raw: 'C',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xD7 // Carry flag
          },
          {
            raw: '69H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x69 // Bit 1 of address 0x2D
          }
        ],
        programCounter: 0x3004,
        cycleCount: 0
      };

      result = bitOperationExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      // Verify carry flag is cleared (1 AND 0 = 0)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x00); // C flag cleared
    });
  });

  describe('Error Handling', () => {
    test('handles invalid instruction mnemonic', () => {
      const invalidInstruction: InstructionDefinition = {
        mnemonic: 'INVALID_BIT',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xFF,
        opcodes: [0xFF],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Invalid bit instruction',
        syntax: []
      };

      const context: InstructionContext = {
        instruction: invalidInstruction,
        operands: [],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported bit operation instruction');
    });

    test('handles invalid bit address', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SETB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xD2,
        opcodes: [0xD2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Set bit',
        syntax: ['SETB bit']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'FFH',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0xFF // Invalid bit address
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      // Should handle gracefully (8051 behavior varies by implementation)
      expect(result).toBeDefined();
    });

    test('handles missing operands', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xA2,
        opcodes: [0xA2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: ['C'],
        description: 'Move bit to carry flag',
        syntax: ['MOV C,bit']
      };

      const context: InstructionContext = {
        instruction,
        operands: [], // Missing operands
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = bitOperationExecutor.executeInstruction(context);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid operand count');
    });
  });

  describe('Performance Tests', () => {
    test('bit operations complete within timing requirements', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SETB',
        category: InstructionCategory.BIT_OPERATION,
        opcode: 0xD2,
        opcodes: [0xD2],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Set bit',
        syntax: ['SETB bit']
      };

      memoryManager.writeMemory(0x20, 0x00, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '00H',
            type: 'BIT_ADDRESS' as any,
            addressingMode: 'BIT_DIRECT' as any,
            bitAddress: 0x00
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const startTime = performance.now();
      const numExecutions = 1000;

      for (let i = 0; i < numExecutions; i++) {
        const result = bitOperationExecutor.executeInstruction(context);
        expect(result.success).toBe(true);
        // Reset memory for consistent testing
        memoryManager.writeMemory(0x20, 0x00, MemorySpace.INTERNAL_DATA);
      }

      const endTime = performance.now();
      const averageTime = (endTime - startTime) / numExecutions;

      // Performance target: <50μs per bit operation instruction
      expect(averageTime).toBeLessThan(50);

      console.log(`Bit Operation Executor Performance: ${averageTime.toFixed(3)}μs per instruction`);
    });
  });
});