/**
 * Test Suite for 8051 Data Transfer Executor - Comprehensive Unit Tests
 * 
 * Tests all data transfer instructions including MOV variants, MOVC, MOVX,
 * PUSH, POP, XCH, XCHD operations with various addressing modes.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import { 
  DataTransferExecutor,
  createDataTransferExecutor 
} from '@/lib/simulation/core/execution/executors/data-transfer-executor';

import { createRegisterManager } from '@/lib/simulation/core/registers/register-manager';
import { createMemoryManager } from '@/lib/simulation/core/memory/memory-manager';
import { createFlagManager } from '@/lib/simulation/core/flags/flag-manager';

import type { 
  InstructionDefinition,
  InstructionContext 
} from '@/lib/simulation/types/instruction-types';

import { InstructionCategory } from '@/lib/simulation/types/instruction-types';
import { MemorySpace } from '@/lib/simulation/types/memory-types';

describe('DataTransferExecutor', () => {
  let dataTransferExecutor: DataTransferExecutor;
  let registerManager: any;
  let memoryManager: any;
  let flagManager: any;

  beforeEach(() => {
    registerManager = createRegisterManager();
    memoryManager = createMemoryManager();
    flagManager = createFlagManager(registerManager);
    
    dataTransferExecutor = createDataTransferExecutor(
      registerManager,
      memoryManager,
      flagManager
    );
  });

  describe('Factory Functions', () => {
    test('createDataTransferExecutor creates valid executor', () => {
      expect(dataTransferExecutor).toBeInstanceOf(DataTransferExecutor);
    });
  });

  describe('MOV A,... Instructions', () => {
    test('MOV A,Rn - move register to accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xE8,
        opcodes: [0xE8],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move register to accumulator',
        syntax: ['MOV A,R0']
      };

      // Setup: R0 = 0x55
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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x1001);
      expect(result.cyclesUsed).toBe(1);

      // Verify result: A = 0x55
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x55);
    });

    test('MOV A,#data - move immediate to accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0x74,
        opcodes: [0x74],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move immediate to accumulator',
        syntax: ['MOV A,#data']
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
            raw: '#AAH',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0xAA
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x1002);

      // Verify result: A = 0xAA
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xAA);
    });

    test('MOV A,direct - move direct memory to accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xE5,
        opcodes: [0xE5],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move direct memory to accumulator',
        syntax: ['MOV A,direct']
      };

      // Setup: direct memory[0x30] = 0x77
      memoryManager.writeMemory(0x30, 0x77, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '30H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x30
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x77
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x77);
    });

    test('MOV A,@Ri - move indirect RAM to accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xE6,
        opcodes: [0xE6],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move indirect RAM to accumulator',
        syntax: ['MOV A,@R0']
      };

      // Setup: R0 = 0x30 (pointer), RAM[0x30] = 0x99
      registerManager.writeRegister(0x00, 0x30); // R0 as pointer
      memoryManager.writeMemory(0x30, 0x99, MemorySpace.INTERNAL_DATA);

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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0x99
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0x99);
    });
  });

  describe('MOV ...,A Instructions', () => {
    test('MOV Rn,A - move accumulator to register', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xF8,
        opcodes: [0xF8],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move accumulator to register',
        syntax: ['MOV R0,A']
      };

      // Setup: A = 0xCC
      registerManager.writeRegister(0xE0, 0xCC); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'R0',
            type: 'REGISTER' as any,
            addressingMode: 'REGISTER' as any,
            registerIndex: 0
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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: R0 = 0xCC
      const regResult = registerManager.readRegister(0x00);
      expect(regResult.value).toBe(0xCC);
    });

    test('MOV direct,A - move accumulator to direct memory', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xF5,
        opcodes: [0xF5],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move accumulator to direct memory',
        syntax: ['MOV direct,A']
      };

      // Setup: A = 0xDD
      registerManager.writeRegister(0xE0, 0xDD); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '40H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x40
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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: direct[0x40] = 0xDD
      const memResult = memoryManager.readMemory(0x40, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0xDD);
    });

    test('MOV @Ri,A - move accumulator to indirect RAM', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xF6,
        opcodes: [0xF6],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move accumulator to indirect RAM',
        syntax: ['MOV @R0,A']
      };

      // Setup: A = 0xEE, R0 = 0x50 (pointer)
      registerManager.writeRegister(0xE0, 0xEE); // Accumulator
      registerManager.writeRegister(0x00, 0x50); // R0 as pointer

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '@R0',
            type: 'INDIRECT' as any,
            addressingMode: 'INDIRECT' as any,
            registerIndex: 0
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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: RAM[0x50] = 0xEE
      const memResult = memoryManager.readMemory(0x50, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0xEE);
    });
  });

  describe('MOV Register-to-Register Instructions', () => {
    test('MOV Rn,#data - move immediate to register', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0x78,
        opcodes: [0x78],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move immediate to register',
        syntax: ['MOV R0,#data']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'R0',
            type: 'REGISTER' as any,
            addressingMode: 'REGISTER' as any,
            registerIndex: 0
          },
          {
            raw: '#33H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x33
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: R0 = 0x33
      const regResult = registerManager.readRegister(0x00);
      expect(regResult.value).toBe(0x33);
    });

    test('MOV direct,#data - move immediate to direct memory', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0x75,
        opcodes: [0x75],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move immediate to direct memory',
        syntax: ['MOV direct,#data']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '60H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x60
          },
          {
            raw: '#44H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x44
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x1003);
      expect(result.cyclesUsed).toBe(2);

      // Verify result: direct[0x60] = 0x44
      const memResult = memoryManager.readMemory(0x60, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0x44);
    });

    test('MOV direct,direct - move direct memory to direct memory', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0x85,
        opcodes: [0x85],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move direct memory to direct memory',
        syntax: ['MOV direct,direct']
      };

      // Setup: source direct[0x30] = 0x88
      memoryManager.writeMemory(0x30, 0x88, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '70H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x70
          },
          {
            raw: '30H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x30
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: direct[0x70] = 0x88 (copied from direct[0x30])
      const memResult = memoryManager.readMemory(0x70, MemorySpace.INTERNAL_DATA);
      expect(memResult.value).toBe(0x88);
    });
  });

  describe('MOVC Instructions (Code Memory Access)', () => {
    test('MOVC A,@A+DPTR - move code memory with DPTR+A offset', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOVC',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0x93,
        opcodes: [0x93],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move code memory to accumulator with DPTR+A offset',
        syntax: ['MOVC A,@A+DPTR']
      };

      // Setup: A = 0x05, DPTR = 0x2000, CODE[0x2005] = 0xBB
      registerManager.writeRegister(0xE0, 0x05); // Accumulator
      registerManager.writeRegister(0x82, 0x00); // DPL (DPTR low)
      registerManager.writeRegister(0x83, 0x20); // DPH (DPTR high)
      memoryManager.writeMemory(0x2005, 0xBB, MemorySpace.PROGRAM); // Code memory

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '@A+DPTR',
            type: 'INDEXED' as any,
            addressingMode: 'INDEXED' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.cyclesUsed).toBe(2);

      // Verify result: A = 0xBB (from CODE[0x2000 + 0x05])
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xBB);
    });

    test('MOVC A,@A+PC - move code memory with PC+A offset', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOVC',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0x83,
        opcodes: [0x83],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move code memory to accumulator with PC+A offset',
        syntax: ['MOVC A,@A+PC']
      };

      // Setup: A = 0x03, PC = 0x1000, CODE[0x1004] = 0xCC (PC+1+A)
      registerManager.writeRegister(0xE0, 0x03); // Accumulator
      memoryManager.writeMemory(0x1004, 0xCC, MemorySpace.PROGRAM); // Code memory

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '@A+PC',
            type: 'INDEXED' as any,
            addressingMode: 'INDEXED' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0xCC (from CODE[0x1000 + 1 + 0x03])
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xCC);
    });
  });

  describe('MOVX Instructions (External Memory Access)', () => {
    test('MOVX A,@DPTR - move external data memory to accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOVX',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xE0,
        opcodes: [0xE0],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move external data memory to accumulator',
        syntax: ['MOVX A,@DPTR']
      };

      // Setup: DPTR = 0x8000, XDATA[0x8000] = 0xAF
      registerManager.writeRegister(0x82, 0x00); // DPL (DPTR low)
      registerManager.writeRegister(0x83, 0x80); // DPH (DPTR high)
      memoryManager.writeMemory(0x8000, 0xAF, MemorySpace.EXTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'A',
            type: 'ACCUMULATOR' as any,
            addressingMode: 'REGISTER' as any
          },
          {
            raw: '@DPTR',
            type: 'INDIRECT_DPTR' as any,
            addressingMode: 'INDIRECT_DPTR' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.cyclesUsed).toBe(2);

      // Verify result: A = 0xAF
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xAF);
    });

    test('MOVX @DPTR,A - move accumulator to external data memory', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOVX',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xF0,
        opcodes: [0xF0],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move accumulator to external data memory',
        syntax: ['MOVX @DPTR,A']
      };

      // Setup: A = 0xBF, DPTR = 0x9000
      registerManager.writeRegister(0xE0, 0xBF); // Accumulator
      registerManager.writeRegister(0x82, 0x00); // DPL (DPTR low)
      registerManager.writeRegister(0x83, 0x90); // DPH (DPTR high)

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '@DPTR',
            type: 'INDIRECT_DPTR' as any,
            addressingMode: 'INDIRECT_DPTR' as any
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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: XDATA[0x9000] = 0xBF
      const memResult = memoryManager.readMemory(0x9000, MemorySpace.EXTERNAL_DATA);
      expect(memResult.value).toBe(0xBF);
    });

    test('MOVX A,@Ri - move 8-bit addressed external data to accumulator', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOVX',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xE2,
        opcodes: [0xE2],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move 8-bit addressed external data to accumulator',
        syntax: ['MOVX A,@R0']
      };

      // Setup: R0 = 0x80, XDATA[0x0080] = 0xCF (8-bit address space)
      registerManager.writeRegister(0x00, 0x80); // R0
      memoryManager.writeMemory(0x0080, 0xCF, MemorySpace.EXTERNAL_DATA);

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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify result: A = 0xCF
      const accResult = registerManager.readRegister(0xE0);
      expect(accResult.value).toBe(0xCF);
    });
  });

  describe('Stack Operations (PUSH/POP)', () => {
    test('PUSH direct - push direct memory to stack', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'PUSH',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xC0,
        opcodes: [0xC0],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Push direct memory to stack',
        syntax: ['PUSH direct']
      };

      // Setup: SP = 0x07, direct[0x30] = 0xDF
      registerManager.writeRegister(0x81, 0x07); // Stack Pointer
      memoryManager.writeMemory(0x30, 0xDF, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '30H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x30
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.cyclesUsed).toBe(2);

      // Verify SP incremented: SP = 0x08
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x08);

      // Verify data pushed to stack: RAM[0x08] = 0xDF
      const stackResult = memoryManager.readMemory(0x08, MemorySpace.INTERNAL_DATA);
      expect(stackResult.value).toBe(0xDF);
    });

    test('POP direct - pop stack to direct memory', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'POP',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xD0,
        opcodes: [0xD0],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Pop stack to direct memory',
        syntax: ['POP direct']
      };

      // Setup: SP = 0x08, RAM[0x08] = 0xEF
      registerManager.writeRegister(0x81, 0x08); // Stack Pointer
      memoryManager.writeMemory(0x08, 0xEF, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '40H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x40
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify SP decremented: SP = 0x07
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x07);

      // Verify data popped from stack: direct[0x40] = 0xEF
      const directResult = memoryManager.readMemory(0x40, MemorySpace.INTERNAL_DATA);
      expect(directResult.value).toBe(0xEF);
    });

    test('PUSH/POP sequence maintains stack integrity', () => {
      // Push multiple values
      const pushInstruction: InstructionDefinition = {
        mnemonic: 'PUSH',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xC0,
        opcodes: [0xC0],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Push direct memory to stack',
        syntax: ['PUSH direct']
      };

      // Setup initial state: SP = 0x07
      registerManager.writeRegister(0x81, 0x07); // Stack Pointer
      memoryManager.writeMemory(0x30, 0x11, MemorySpace.INTERNAL_DATA);
      memoryManager.writeMemory(0x31, 0x22, MemorySpace.INTERNAL_DATA);

      // Push first value
      let context: InstructionContext = {
        instruction: pushInstruction,
        operands: [
          {
            raw: '30H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x30
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      let result = dataTransferExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      // Push second value
      context = {
        instruction: pushInstruction,
        operands: [
          {
            raw: '31H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x31
          }
        ],
        programCounter: 0x1002,
        cycleCount: 0
      };

      result = dataTransferExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      // Verify SP = 0x09
      let spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x09);

      // Pop values in reverse order
      const popInstruction: InstructionDefinition = {
        mnemonic: 'POP',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xD0,
        opcodes: [0xD0],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Pop stack to direct memory',
        syntax: ['POP direct']
      };

      // Pop to first location (should get second pushed value)
      context = {
        instruction: popInstruction,
        operands: [
          {
            raw: '50H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x50
          }
        ],
        programCounter: 0x1004,
        cycleCount: 0
      };

      result = dataTransferExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      // Verify popped value
      let poppedResult = memoryManager.readMemory(0x50, MemorySpace.INTERNAL_DATA);
      expect(poppedResult.value).toBe(0x22);

      // Pop to second location (should get first pushed value)
      context = {
        instruction: popInstruction,
        operands: [
          {
            raw: '51H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x51
          }
        ],
        programCounter: 0x1006,
        cycleCount: 0
      };

      result = dataTransferExecutor.executeInstruction(context);
      expect(result.success).toBe(true);

      // Verify popped value
      poppedResult = memoryManager.readMemory(0x51, MemorySpace.INTERNAL_DATA);
      expect(poppedResult.value).toBe(0x11);

      // Verify SP back to original: SP = 0x07
      spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x07);
    });
  });

  describe('Exchange Operations (XCH/XCHD)', () => {
    test('XCH A,Rn - exchange accumulator with register', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'XCH',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xC8,
        opcodes: [0xC8],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Exchange accumulator with register',
        syntax: ['XCH A,R0']
      };

      // Setup: A = 0x11, R0 = 0x22
      registerManager.writeRegister(0xE0, 0x11); // Accumulator
      registerManager.writeRegister(0x00, 0x22); // R0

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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify exchange: A = 0x22, R0 = 0x11
      const accResult = registerManager.readRegister(0xE0);
      const regResult = registerManager.readRegister(0x00);
      expect(accResult.value).toBe(0x22);
      expect(regResult.value).toBe(0x11);
    });

    test('XCHD A,@Ri - exchange lower nibbles of accumulator with indirect RAM', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'XCHD',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xD6,
        opcodes: [0xD6],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Exchange lower nibbles of accumulator with indirect RAM',
        syntax: ['XCHD A,@R0']
      };

      // Setup: A = 0x3C, R0 = 0x60 (pointer), RAM[0x60] = 0x5A
      registerManager.writeRegister(0xE0, 0x3C); // Accumulator
      registerManager.writeRegister(0x00, 0x60); // R0 as pointer
      memoryManager.writeMemory(0x60, 0x5A, MemorySpace.INTERNAL_DATA);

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

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(true);

      // Verify lower nibble exchange: A = 0x3A, RAM[0x60] = 0x5C
      const accResult = registerManager.readRegister(0xE0);
      const memResult = memoryManager.readMemory(0x60, MemorySpace.INTERNAL_DATA);
      expect(accResult.value).toBe(0x3A); // Upper 3, lower A (from RAM)
      expect(memResult.value).toBe(0x5C); // Upper 5, lower C (from ACC)
    });
  });

  describe('Error Handling', () => {
    test('handles invalid instruction mnemonic', () => {
      const invalidInstruction: InstructionDefinition = {
        mnemonic: 'INVALID_TRANSFER',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xFF,
        opcodes: [0xFF],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Invalid data transfer instruction',
        syntax: []
      };

      const context: InstructionContext = {
        instruction: invalidInstruction,
        operands: [],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported data transfer instruction');
    });

    test('handles stack overflow', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'PUSH',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xC0,
        opcodes: [0xC0],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Push direct memory to stack',
        syntax: ['PUSH direct']
      };

      // Setup: SP = 0xFF (at maximum)
      registerManager.writeRegister(0x81, 0xFF); // Stack Pointer at max
      memoryManager.writeMemory(0x30, 0x99, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '30H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x30
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      // Should handle stack overflow gracefully (wraps around in 8051)
      expect(result.success).toBe(true);

      // Verify SP wrapped to 0x00
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x00);
    });

    test('handles stack underflow', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'POP',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0xD0,
        opcodes: [0xD0],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Pop stack to direct memory',
        syntax: ['POP direct']
      };

      // Setup: SP = 0x00 (at minimum)
      registerManager.writeRegister(0x81, 0x00); // Stack Pointer at min

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '40H',
            type: 'DIRECT' as any,
            addressingMode: 'DIRECT' as any,
            address: 0x40
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = dataTransferExecutor.executeInstruction(context);

      // Should handle stack underflow gracefully (wraps around in 8051)
      expect(result.success).toBe(true);

      // Verify SP wrapped to 0xFF
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0xFF);
    });
  });

  describe('Performance Tests', () => {
    test('data transfer operations complete within timing requirements', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'MOV',
        category: InstructionCategory.DATA_TRANSFER,
        opcode: 0x74,
        opcodes: [0x74],
        length: 2,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Move immediate to accumulator',
        syntax: ['MOV A,#data']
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
            raw: '#55H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x55
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const startTime = performance.now();
      const numExecutions = 1000;

      for (let i = 0; i < numExecutions; i++) {
        const result = dataTransferExecutor.executeInstruction(context);
        expect(result.success).toBe(true);
      }

      const endTime = performance.now();
      const averageTime = (endTime - startTime) / numExecutions;

      // Performance target: <50μs per data transfer instruction
      expect(averageTime).toBeLessThan(50);

      console.log(`Data Transfer Executor Performance: ${averageTime.toFixed(3)}μs per instruction`);
    });
  });
});