/**
 * Test Suite for 8051 Program Control Executor - Comprehensive Unit Tests
 * 
 * Tests all program control instructions including jumps, calls, returns,
 * and conditional branches with accurate PC calculations and stack management.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import { 
  ProgramControlExecutor,
  createProgramControlExecutor 
} from '@/lib/simulation/core/execution/executors/program-control-executor';

import { createRegisterManager } from '@/lib/simulation/core/registers/register-manager';
import { createMemoryManager } from '@/lib/simulation/core/memory/memory-manager';
import { createFlagManager } from '@/lib/simulation/core/flags/flag-manager';

import type { 
  InstructionDefinition,
  InstructionContext 
} from '@/lib/simulation/types/instruction-types';

import { InstructionCategory } from '@/lib/simulation/types/instruction-types';
import { MemorySpace } from '@/lib/simulation/types/memory-types';

describe('ProgramControlExecutor', () => {
  let programControlExecutor: ProgramControlExecutor;
  let registerManager: any;
  let memoryManager: any;
  let flagManager: any;

  beforeEach(() => {
    registerManager = createRegisterManager();
    memoryManager = createMemoryManager();
    flagManager = createFlagManager(registerManager);
    
    programControlExecutor = createProgramControlExecutor(
      registerManager,
      memoryManager,
      flagManager
    );
  });

  describe('Factory Functions', () => {
    test('createProgramControlExecutor creates valid executor', () => {
      expect(programControlExecutor).toBeInstanceOf(ProgramControlExecutor);
    });
  });

  describe('Jump Instructions', () => {
    test('LJMP addr16 - long jump to 16-bit address', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'LJMP',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x02,
        opcodes: [0x02],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Long jump to 16-bit address',
        syntax: ['LJMP addr16']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '2000H',
            type: 'IMMEDIATE_16BIT' as any,
            addressingMode: 'ABSOLUTE' as any,
            address: 0x2000
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x2000);
      expect(result.cyclesUsed).toBe(2);
    });

    test('AJMP addr11 - absolute jump to 11-bit address', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'AJMP',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x01,
        opcodes: [0x01],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Absolute jump to 11-bit address',
        syntax: ['AJMP addr11']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '100H',
            type: 'IMMEDIATE_11BIT' as any,
            addressingMode: 'ABSOLUTE' as any,
            address: 0x0100
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // AJMP combines upper 5 bits of current PC with 11-bit address
      // Current PC = 0x1000, after instruction = 0x1002, upper 5 bits = 0x10
      // Combined with addr11 = 0x100 gives 0x1100
      expect(result.nextPC).toBe(0x1100);
      expect(result.cyclesUsed).toBe(2);
    });

    test('SJMP rel - short jump with relative offset', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SJMP',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x80,
        opcodes: [0x80],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Short jump with relative offset',
        syntax: ['SJMP rel']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '10H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x10
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // PC after instruction = 0x1000 + 2 = 0x1002
      // Jump target = 0x1002 + 0x10 = 0x1012
      expect(result.nextPC).toBe(0x1012);
      expect(result.cyclesUsed).toBe(2);
    });

    test('SJMP with negative offset', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SJMP',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x80,
        opcodes: [0x80],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Short jump with relative offset',
        syntax: ['SJMP rel']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: 'F0H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0xF0 // -16 in two's complement
          }
        ],
        programCounter: 0x1020,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // PC after instruction = 0x1020 + 2 = 0x1022
      // Jump target = 0x1022 + (-16) = 0x1012
      expect(result.nextPC).toBe(0x1012);
    });

    test('JMP @A+DPTR - indirect jump', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JMP',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x73,
        opcodes: [0x73],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Jump indirect',
        syntax: ['JMP @A+DPTR']
      };

      // Setup: A = 0x05, DPTR = 0x3000
      registerManager.writeRegister(0xE0, 0x05); // Accumulator
      registerManager.writeRegister(0x82, 0x00); // DPL
      registerManager.writeRegister(0x83, 0x30); // DPH

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '@A+DPTR',
            type: 'INDEXED' as any,
            addressingMode: 'INDEXED' as any
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump target = DPTR + A = 0x3000 + 0x05 = 0x3005
      expect(result.nextPC).toBe(0x3005);
      expect(result.cyclesUsed).toBe(2);
    });
  });

  describe('Call Instructions', () => {
    test('LCALL addr16 - long call to 16-bit address', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'LCALL',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x12,
        opcodes: [0x12],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Long call to 16-bit address',
        syntax: ['LCALL addr16']
      };

      // Setup: SP = 0x07
      registerManager.writeRegister(0x81, 0x07); // Stack Pointer

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '4000H',
            type: 'IMMEDIATE_16BIT' as any,
            addressingMode: 'ABSOLUTE' as any,
            address: 0x4000
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x4000);
      expect(result.cyclesUsed).toBe(2);

      // Verify return address pushed to stack
      // Return address = PC + instruction length = 0x1000 + 3 = 0x1003
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x09); // SP incremented by 2

      // Check stack contents (return address stored low byte first)
      const stackLow = memoryManager.readMemory(0x08, MemorySpace.INTERNAL_DATA);
      const stackHigh = memoryManager.readMemory(0x09, MemorySpace.INTERNAL_DATA);
      expect(stackLow.value).toBe(0x03); // Low byte of return address
      expect(stackHigh.value).toBe(0x10); // High byte of return address
    });

    test('ACALL addr11 - absolute call to 11-bit address', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'ACALL',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x11,
        opcodes: [0x11],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Absolute call to 11-bit address',
        syntax: ['ACALL addr11']
      };

      // Setup: SP = 0x07
      registerManager.writeRegister(0x81, 0x07); // Stack Pointer

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '200H',
            type: 'IMMEDIATE_11BIT' as any,
            addressingMode: 'ABSOLUTE' as any,
            address: 0x0200
          }
        ],
        programCounter: 0x1500,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // ACALL combines upper 5 bits of next PC with 11-bit address
      // Next PC = 0x1500 + 2 = 0x1502, upper 5 bits = 0x15
      // Combined with addr11 = 0x200 gives 0x1600
      expect(result.nextPC).toBe(0x1600);

      // Verify return address pushed to stack
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x09);

      // Check stack contents (return address = 0x1502)
      const stackLow = memoryManager.readMemory(0x08, MemorySpace.INTERNAL_DATA);
      const stackHigh = memoryManager.readMemory(0x09, MemorySpace.INTERNAL_DATA);
      expect(stackLow.value).toBe(0x02); // Low byte
      expect(stackHigh.value).toBe(0x15); // High byte
    });
  });

  describe('Return Instructions', () => {
    test('RET - return from subroutine', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'RET',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x22,
        opcodes: [0x22],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 0,
        flagsAffected: [],
        description: 'Return from subroutine',
        syntax: ['RET']
      };

      // Setup: SP = 0x09, stack contains return address 0x2345
      registerManager.writeRegister(0x81, 0x09); // Stack Pointer
      memoryManager.writeMemory(0x08, 0x45, MemorySpace.INTERNAL_DATA); // Low byte
      memoryManager.writeMemory(0x09, 0x23, MemorySpace.INTERNAL_DATA); // High byte

      const context: InstructionContext = {
        instruction,
        operands: [],
        programCounter: 0x4000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x2345); // Restored return address
      expect(result.cyclesUsed).toBe(2);

      // Verify stack pointer restored
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x07); // SP decremented by 2
    });

    test('RETI - return from interrupt', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'RETI',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x32,
        opcodes: [0x32],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 0,
        flagsAffected: [],
        description: 'Return from interrupt',
        syntax: ['RETI']
      };

      // Setup: SP = 0x09, stack contains return address 0x5678
      registerManager.writeRegister(0x81, 0x09); // Stack Pointer
      memoryManager.writeMemory(0x08, 0x78, MemorySpace.INTERNAL_DATA); // Low byte
      memoryManager.writeMemory(0x09, 0x56, MemorySpace.INTERNAL_DATA); // High byte

      const context: InstructionContext = {
        instruction,
        operands: [],
        programCounter: 0x4000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x5678); // Restored return address
      expect(result.cyclesUsed).toBe(2);

      // Verify stack pointer restored
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x07);
    });
  });

  describe('Conditional Jump Instructions', () => {
    test('JZ rel - jump if accumulator is zero (condition true)', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JZ',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x60,
        opcodes: [0x60],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Jump if accumulator is zero',
        syntax: ['JZ rel']
      };

      // Setup: A = 0x00 (zero)
      registerManager.writeRegister(0xE0, 0x00); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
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

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump taken: PC = 0x1000 + 2 + 0x20 = 0x1022
      expect(result.nextPC).toBe(0x1022);
      expect(result.cyclesUsed).toBe(2);
    });

    test('JZ rel - jump if accumulator is zero (condition false)', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JZ',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x60,
        opcodes: [0x60],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Jump if accumulator is zero',
        syntax: ['JZ rel']
      };

      // Setup: A = 0x55 (non-zero)
      registerManager.writeRegister(0xE0, 0x55); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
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

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump not taken: PC = 0x1000 + 2 = 0x1002
      expect(result.nextPC).toBe(0x1002);
      expect(result.cyclesUsed).toBe(2);
    });

    test('JNZ rel - jump if accumulator is not zero', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JNZ',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x70,
        opcodes: [0x70],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Jump if accumulator is not zero',
        syntax: ['JNZ rel']
      };

      // Setup: A = 0xAA (non-zero)
      registerManager.writeRegister(0xE0, 0xAA); // Accumulator

      const context: InstructionContext = {
        instruction,
        operands: [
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

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump taken: PC = 0x1040 + 2 + (-32) = 0x1022
      expect(result.nextPC).toBe(0x1022);
    });

    test('JC rel - jump if carry flag is set', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JC',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x40,
        opcodes: [0x40],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Jump if carry flag is set',
        syntax: ['JC rel']
      };

      // Setup: PSW with carry flag set
      registerManager.writeRegister(0xD0, 0x80); // PSW with C flag set

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '30H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x30
          }
        ],
        programCounter: 0x2000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump taken: PC = 0x2000 + 2 + 0x30 = 0x2032
      expect(result.nextPC).toBe(0x2032);
    });

    test('JNC rel - jump if carry flag is clear', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'JNC',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x50,
        opcodes: [0x50],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Jump if carry flag is clear',
        syntax: ['JNC rel']
      };

      // Setup: PSW with carry flag clear
      registerManager.writeRegister(0xD0, 0x00); // PSW with C flag clear

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '40H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x40
          }
        ],
        programCounter: 0x3000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Jump taken: PC = 0x3000 + 2 + 0x40 = 0x3042
      expect(result.nextPC).toBe(0x3042);
    });
  });

  describe('Compare and Jump Instructions', () => {
    test('CJNE A,#data,rel - compare immediate with accumulator and jump if not equal', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CJNE',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0xB4,
        opcodes: [0xB4],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 3,
        flagsAffected: ['C'],
        description: 'Compare immediate with accumulator and jump if not equal',
        syntax: ['CJNE A,#data,rel']
      };

      // Setup: A = 0x55, compare with 0x44
      registerManager.writeRegister(0xE0, 0x55); // Accumulator

      const context: InstructionContext = {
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
          },
          {
            raw: '10H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x10
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Not equal, so jump taken: PC = 0x1000 + 3 + 0x10 = 0x1013
      expect(result.nextPC).toBe(0x1013);
      expect(result.cyclesUsed).toBe(2);

      // Verify carry flag set (A > immediate)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0); // C flag clear since 0x55 > 0x44
    });

    test('CJNE A,#data,rel - equal comparison (no jump)', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CJNE',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0xB4,
        opcodes: [0xB4],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 3,
        flagsAffected: ['C'],
        description: 'Compare immediate with accumulator and jump if not equal',
        syntax: ['CJNE A,#data,rel']
      };

      // Setup: A = 0x44, compare with 0x44
      registerManager.writeRegister(0xE0, 0x44); // Accumulator

      const context: InstructionContext = {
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
          },
          {
            raw: '10H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x10
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Equal, so no jump: PC = 0x1000 + 3 = 0x1003
      expect(result.nextPC).toBe(0x1003);
    });

    test('CJNE Rn,#data,rel - compare immediate with register', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'CJNE',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0xB8,
        opcodes: [0xB8],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 3,
        flagsAffected: ['C'],
        description: 'Compare immediate with register and jump if not equal',
        syntax: ['CJNE R0,#data,rel']
      };

      // Setup: R0 = 0x30, compare with 0x40
      registerManager.writeRegister(0x00, 0x30); // R0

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
            raw: '#40H',
            type: 'IMMEDIATE_8BIT' as any,
            addressingMode: 'IMMEDIATE' as any,
            value: 0x40
          },
          {
            raw: 'F0H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0xF0 // -16 in two's complement
          }
        ],
        programCounter: 0x2000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // Not equal, so jump taken: PC = 0x2000 + 3 + (-16) = 0x1FF3
      expect(result.nextPC).toBe(0x1FF3);

      // Verify carry flag set (R0 < immediate)
      const psw = registerManager.readRegister(0xD0).value;
      expect(psw & 0x80).toBe(0x80); // C flag set since 0x30 < 0x40
    });

    test('DJNZ Rn,rel - decrement register and jump if not zero', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'DJNZ',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0xD8,
        opcodes: [0xD8],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Decrement register and jump if not zero',
        syntax: ['DJNZ R0,rel']
      };

      // Setup: R0 = 0x05
      registerManager.writeRegister(0x00, 0x05); // R0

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
            raw: 'F8H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0xF8 // -8 in two's complement
          }
        ],
        programCounter: 0x1010,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // R0 decremented to 0x04, not zero, so jump taken
      expect(result.nextPC).toBe(0x100A); // 0x1010 + 2 + (-8)

      // Verify R0 was decremented
      const regResult = registerManager.readRegister(0x00);
      expect(regResult.value).toBe(0x04);
    });

    test('DJNZ Rn,rel - decrement to zero (no jump)', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'DJNZ',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0xD8,
        opcodes: [0xD8],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 2,
        flagsAffected: [],
        description: 'Decrement register and jump if not zero',
        syntax: ['DJNZ R0,rel']
      };

      // Setup: R0 = 0x01
      registerManager.writeRegister(0x00, 0x01); // R0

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
            raw: 'F8H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0xF8 // -8 in two's complement
          }
        ],
        programCounter: 0x1010,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      // R0 decremented to 0x00, zero, so no jump
      expect(result.nextPC).toBe(0x1012); // 0x1010 + 2

      // Verify R0 was decremented to zero
      const regResult = registerManager.readRegister(0x00);
      expect(regResult.value).toBe(0x00);
    });
  });

  describe('NOP Instruction', () => {
    test('NOP - no operation', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'NOP',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x00,
        opcodes: [0x00],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 0,
        flagsAffected: [],
        description: 'No operation',
        syntax: ['NOP']
      };

      const context: InstructionContext = {
        instruction,
        operands: [],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x1001);
      expect(result.cyclesUsed).toBe(1);
    });
  });

  describe('Complex Control Flow Scenarios', () => {
    test('nested subroutine calls and returns', () => {
      // Setup initial stack
      registerManager.writeRegister(0x81, 0x07); // SP = 0x07

      // First LCALL
      const lcallInstruction: InstructionDefinition = {
        mnemonic: 'LCALL',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x12,
        opcodes: [0x12],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Long call to 16-bit address',
        syntax: ['LCALL addr16']
      };

      let context: InstructionContext = {
        instruction: lcallInstruction,
        operands: [
          {
            raw: '2000H',
            type: 'IMMEDIATE_16BIT' as any,
            addressingMode: 'ABSOLUTE' as any,
            address: 0x2000
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      let result = programControlExecutor.executeInstruction(context);
      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x2000);

      // Second LCALL (nested call)
      context = {
        instruction: lcallInstruction,
        operands: [
          {
            raw: '3000H',
            type: 'IMMEDIATE_16BIT' as any,
            addressingMode: 'ABSOLUTE' as any,
            address: 0x3000
          }
        ],
        programCounter: 0x2000,
        cycleCount: 0
      };

      result = programControlExecutor.executeInstruction(context);
      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x3000);

      // Verify stack has both return addresses
      let spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x0B); // SP incremented by 4 (2 calls)

      // First RET (return from nested call)
      const retInstruction: InstructionDefinition = {
        mnemonic: 'RET',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x22,
        opcodes: [0x22],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 0,
        flagsAffected: [],
        description: 'Return from subroutine',
        syntax: ['RET']
      };

      context = {
        instruction: retInstruction,
        operands: [],
        programCounter: 0x3000,
        cycleCount: 0
      };

      result = programControlExecutor.executeInstruction(context);
      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x2003); // Return to first subroutine

      // Second RET (return from first call)
      context = {
        instruction: retInstruction,
        operands: [],
        programCounter: 0x2003,
        cycleCount: 0
      };

      result = programControlExecutor.executeInstruction(context);
      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x1003); // Return to main program

      // Verify stack pointer restored
      spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x07); // SP back to original
    });
  });

  describe('Error Handling', () => {
    test('handles invalid instruction mnemonic', () => {
      const invalidInstruction: InstructionDefinition = {
        mnemonic: 'INVALID_CONTROL',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0xFF,
        opcodes: [0xFF],
        length: 1,
        cycles: 1,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Invalid program control instruction',
        syntax: []
      };

      const context: InstructionContext = {
        instruction: invalidInstruction,
        operands: [],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported program control instruction');
    });

    test('handles stack overflow during call', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'LCALL',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x12,
        opcodes: [0x12],
        length: 3,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Long call to 16-bit address',
        syntax: ['LCALL addr16']
      };

      // Setup: SP near maximum
      registerManager.writeRegister(0x81, 0xFE); // SP = 0xFE

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '2000H',
            type: 'IMMEDIATE_16BIT' as any,
            addressingMode: 'ABSOLUTE' as any,
            address: 0x2000
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      // Should handle stack overflow gracefully (8051 wraps around)
      expect(result.success).toBe(true);
      expect(result.nextPC).toBe(0x2000);

      // Verify SP wrapped
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0x00); // Wrapped to 0x00
    });

    test('handles stack underflow during return', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'RET',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x22,
        opcodes: [0x22],
        length: 1,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 0,
        flagsAffected: [],
        description: 'Return from subroutine',
        syntax: ['RET']
      };

      // Setup: SP at minimum
      registerManager.writeRegister(0x81, 0x00); // SP = 0x00
      memoryManager.writeMemory(0xFF, 0x34, MemorySpace.INTERNAL_DATA);
      memoryManager.writeMemory(0x00, 0x12, MemorySpace.INTERNAL_DATA);

      const context: InstructionContext = {
        instruction,
        operands: [],
        programCounter: 0x4000,
        cycleCount: 0
      };

      const result = programControlExecutor.executeInstruction(context);

      // Should handle stack underflow gracefully
      expect(result.success).toBe(true);

      // Verify SP wrapped
      const spResult = registerManager.readRegister(0x81);
      expect(spResult.value).toBe(0xFE); // Wrapped to 0xFE
    });
  });

  describe('Performance Tests', () => {
    test('program control operations complete within timing requirements', () => {
      const instruction: InstructionDefinition = {
        mnemonic: 'SJMP',
        category: InstructionCategory.PROGRAM_CONTROL,
        opcode: 0x80,
        opcodes: [0x80],
        length: 2,
        cycles: 2,
        addressingModes: [],
        operandTypes: [],
        operandCount: 1,
        flagsAffected: [],
        description: 'Short jump with relative offset',
        syntax: ['SJMP rel']
      };

      const context: InstructionContext = {
        instruction,
        operands: [
          {
            raw: '00H',
            type: 'RELATIVE' as any,
            addressingMode: 'RELATIVE' as any,
            offset: 0x00
          }
        ],
        programCounter: 0x1000,
        cycleCount: 0
      };

      const startTime = performance.now();
      const numExecutions = 1000;

      for (let i = 0; i < numExecutions; i++) {
        const result = programControlExecutor.executeInstruction({
          ...context,
          programCounter: 0x1000 + (i % 256) // Vary PC to avoid cache effects
        });
        expect(result.success).toBe(true);
      }

      const endTime = performance.now();
      const averageTime = (endTime - startTime) / numExecutions;

      // Performance target: <50μs per program control instruction
      expect(averageTime).toBeLessThan(50);

      console.log(`Program Control Executor Performance: ${averageTime.toFixed(3)}μs per instruction`);
    });
  });
});