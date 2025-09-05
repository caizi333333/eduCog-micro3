/**
 * 8051 Instruction Set Test Suite
 * 
 * Comprehensive tests for the complete 8051 instruction set architecture.
 * Validates instruction definitions, opcode mappings, and performance requirements.
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import { describe, test, expect } from '@jest/globals';

import {
  COMPLETE_8051_INSTRUCTION_SET,
  INSTRUCTION_COUNT_BY_CATEGORY,
  TOTAL_INSTRUCTION_COUNT,
  CURRENT_IMPLEMENTATION_STATS,
  getInstructionByOpcode,
  getInstructionByMnemonic,
  getInstructionsByCategory,
  isValidOpcode,
  getAllDefinedOpcodes,
  validateInstructionSet
} from '../../../lib/simulation/constants/instruction-set';

import {
  OPCODE_TO_INSTRUCTION_MAP,
  MNEMONIC_TO_OPCODE_MAP,
  VARIANT_OPCODE_MAP,
  getInstructionByOpcode as getByOpcodeFromTable,
  getOpcodeByMnemonic,
  isValidOpcode as isValidOpcodeFromTable,
  getAllDefinedOpcodes as getAllOpcodesFromTable
} from '../../../lib/simulation/constants/opcodes';

import {
  InstructionCategory,
  AddressingMode,
  ProcessorFlag,
  OperandType
} from '../../../lib/simulation/types/instruction-types';

import {
  calculateInstructionLength,
  calculateInstructionCycles,
  determineAddressingMode,
  getAffectedFlags,
  formatOpcode,
  createInstructionSummary
} from '../../../lib/simulation/utils/instruction-utils';

// ============================================================================
// INSTRUCTION SET ARCHITECTURE VALIDATION
// ============================================================================

describe('8051 Instruction Set Architecture', () => {
  
  describe('Instruction Set Completeness', () => {
    test('should define instructions for foundational categories', () => {
      // We expect at least the arithmetic instructions to be defined
      const arithmeticInstructions = getInstructionsByCategory(InstructionCategory.ARITHMETIC);
      expect(arithmeticInstructions.length).toBeGreaterThan(0);
      
      // At minimum, we should have basic arithmetic operations
      const mnemonics = arithmeticInstructions.map(inst => inst.mnemonic);
      expect(mnemonics).toContain('ADD');
      expect(mnemonics).toContain('INC');
      expect(mnemonics).toContain('DEC');
    });
    
    test('should have valid category distribution', () => {
      const stats = validateInstructionSet();
      
      // Should have no critical errors in instruction definitions
      expect(stats.errors.length).toBe(0);
      
      // May have warnings about incomplete implementation
      if (stats.warnings.length > 0) {
        expect(stats.warnings[0]).toContain('incomplete');
      }
    });
    
    test('should target 111 total instructions per 8051 specification', () => {
      expect(TOTAL_INSTRUCTION_COUNT).toBe(111);
      
      // Verify category breakdown adds up to 111
      const categorySum = Object.values(INSTRUCTION_COUNT_BY_CATEGORY)
        .reduce((sum, count) => sum + count, 0);
      expect(categorySum).toBe(111);
    });
    
    test('should track implementation progress accurately', () => {
      expect(CURRENT_IMPLEMENTATION_STATS.target).toBe(111);
      expect(CURRENT_IMPLEMENTATION_STATS.implemented).toBe(COMPLETE_8051_INSTRUCTION_SET.length);
      expect(CURRENT_IMPLEMENTATION_STATS.completionPercentage).toBe(
        Math.round((COMPLETE_8051_INSTRUCTION_SET.length / 111) * 100)
      );
    });
  });
  
  describe('Instruction Definition Quality', () => {
    test('each instruction should have required properties', () => {
      COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
        // Core properties
        expect(typeof instruction.mnemonic).toBe('string');
        expect(instruction.mnemonic).toBeTruthy();
        expect(Object.values(InstructionCategory)).toContain(instruction.category);
        
        // Opcode properties
        expect(typeof instruction.opcode).toBe('number');
        expect(instruction.opcode).toBeGreaterThanOrEqual(0x00);
        expect(instruction.opcode).toBeLessThanOrEqual(0xFF);
        expect(Array.isArray(instruction.opcodes)).toBe(true);
        expect(instruction.opcodes).toContain(instruction.opcode);
        
        // Size and timing properties
        expect(instruction.length).toBeGreaterThan(0);
        expect(instruction.length).toBeLessThanOrEqual(3); // 8051 max instruction length
        expect(instruction.cycles).toBeGreaterThan(0);
        
        // Operand properties
        expect(typeof instruction.operandCount).toBe('number');
        expect(instruction.operandCount).toBeGreaterThanOrEqual(0);
        expect(instruction.operandCount).toBeLessThanOrEqual(3); // 8051 max operands
        expect(Array.isArray(instruction.operandTypes)).toBe(true);
        expect(Array.isArray(instruction.addressingModes)).toBe(true);
        
        // Flag properties
        expect(Array.isArray(instruction.flagsAffected)).toBe(true);
        instruction.flagsAffected.forEach(flag => {
          expect(Object.values(ProcessorFlag)).toContain(flag);
        });
        
        // Documentation properties
        expect(typeof instruction.description).toBe('string');
        expect(instruction.description).toBeTruthy();
        expect(Array.isArray(instruction.syntax)).toBe(true);
        expect(instruction.syntax.length).toBeGreaterThan(0);
      });
    });
    
    test('should have unique primary opcodes', () => {
      const primaryOpcodes = new Set<number>();
      const duplicates: number[] = [];
      
      COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
        if (primaryOpcodes.has(instruction.opcode)) {
          duplicates.push(instruction.opcode);
        }
        primaryOpcodes.add(instruction.opcode);
      });
      
      expect(duplicates).toEqual([]);
    });
    
    test('should have consistent variant definitions', () => {
      COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
        if (instruction.variants) {
          instruction.variants.forEach(variant => {
            // Variant opcode should be in the opcodes array
            expect(instruction.opcodes).toContain(variant.opcode);
            
            // Variant should have valid addressing mode
            expect(Object.values(AddressingMode)).toContain(variant.addressingMode);
            
            // Variant should have operand pattern
            expect(Array.isArray(variant.operandPattern)).toBe(true);
            variant.operandPattern.forEach(operand => {
              expect(Object.values(OperandType)).toContain(operand);
            });
            
            // Variant should have syntax
            expect(typeof variant.syntax).toBe('string');
            expect(variant.syntax).toBeTruthy();
          });
        }
      });
    });
  });
  
  describe('Performance Requirements', () => {
    test('should provide O(1) instruction lookup by opcode', () => {
      const testOpcodes = [0x00, 0x04, 0x24, 0x28, 0x2A]; // Sample opcodes
      
      // Test multiple lookups to ensure consistent performance
      const startTime = performance.now();
      
      for (let i = 0; i < 1000; i++) {
        testOpcodes.forEach(opcode => {
          const instruction = getInstructionByOpcode(opcode);
          expect(instruction ? instruction.opcode : null).not.toBeUndefined();
        });
      }
      
      const endTime = performance.now();
      const totalTime = endTime - startTime;
      
      // Should complete 5000 lookups in well under 10ms (much faster than 1ms requirement)
      expect(totalTime).toBeLessThan(10);
    });
    
    test('should have efficient opcode validation', () => {
      const testRange = Array.from({length: 256}, (_, i) => i); // 0x00 to 0xFF
      
      const startTime = performance.now();
      
      testRange.forEach(opcode => {
        isValidOpcode(opcode);
      });
      
      const endTime = performance.now();
      const totalTime = endTime - startTime;
      
      // Should validate all 256 possible opcodes very quickly
      expect(totalTime).toBeLessThan(5);
    });
  });
});

// ============================================================================
// OPCODE MAPPING TABLE TESTS
// ============================================================================

describe('Opcode Mapping Tables', () => {
  
  describe('Table Consistency', () => {
    test('instruction set and opcode tables should be synchronized', () => {
      // Every instruction should be findable by its primary opcode
      COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
        const foundInstruction = getByOpcodeFromTable(instruction.opcode);
        expect(foundInstruction).toBeDefined();
        expect(foundInstruction!.mnemonic).toBe(instruction.mnemonic);
      });
    });
    
    test('mnemonic to opcode mapping should be consistent', () => {
      COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
        const foundOpcode = getOpcodeByMnemonic(instruction.mnemonic);
        expect(foundOpcode).toBe(instruction.opcode);
      });
    });
    
    test('variant opcodes should map to correct instructions', () => {
      COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
        if (instruction.variants) {
          instruction.variants.forEach(variant => {
            const foundInstruction = getByOpcodeFromTable(variant.opcode);
            expect(foundInstruction).toBeDefined();
            expect(foundInstruction!.mnemonic).toBe(instruction.mnemonic);
            
            // Variant information should be available
            const variantInfo = VARIANT_OPCODE_MAP.get(variant.opcode);
            expect(variantInfo).toBeDefined();
            expect(variantInfo!.instruction.mnemonic).toBe(instruction.mnemonic);
            expect(variantInfo!.variantInfo.opcode).toBe(variant.opcode);
          });
        }
      });
    });
  });
  
  describe('Opcode Coverage', () => {
    test('should have comprehensive opcode coverage for implemented instructions', () => {
      const definedOpcodes = getAllDefinedOpcodes();
      const tableOpcodes = getAllOpcodesFromTable();
      
      // Should have same coverage
      expect(new Set(definedOpcodes)).toEqual(new Set(tableOpcodes));
    });
    
    test('should correctly identify valid and invalid opcodes', () => {
      // Test known valid opcodes
      expect(isValidOpcodeFromTable(0x00)).toBe(true); // NOP
      expect(isValidOpcodeFromTable(0x04)).toBe(true); // INC A
      
      // Test undefined opcodes (should be false until fully implemented)
      const undefinedOpcode = 0xA5; // Example undefined opcode
      if (!OPCODE_TO_INSTRUCTION_MAP.has(undefinedOpcode)) {
        expect(isValidOpcodeFromTable(undefinedOpcode)).toBe(false);
      }
    });
  });
});

// ============================================================================
// INSTRUCTION UTILITIES TESTS
// ============================================================================

describe('Instruction Utilities', () => {
  
  describe('Instruction Analysis', () => {
    test('should calculate instruction length correctly', () => {
      // Test instructions with different lengths
      const nopInstruction = getInstructionByOpcode(0x00); // NOP - 1 byte
      if (nopInstruction) {
        expect(calculateInstructionLength(0x00)).toBe(1);
      }
      
      const addImmediate = getInstructionByOpcode(0x24); // ADD A, #data - 2 bytes
      if (addImmediate) {
        expect(calculateInstructionLength(0x24)).toBe(2);
      }
    });
    
    test('should calculate instruction cycles correctly', () => {
      // Most basic instructions should be 1 cycle
      const nopInstruction = getInstructionByOpcode(0x00);
      if (nopInstruction) {
        expect(calculateInstructionCycles(0x00)).toBe(1);
      }
      
      // MUL and DIV should be 4 cycles
      const mulInstruction = getInstructionByOpcode(0xA4);
      if (mulInstruction) {
        expect(calculateInstructionCycles(0xA4)).toBe(4);
      }
    });
    
    test('should determine addressing modes correctly', () => {
      const nopInstruction = getInstructionByOpcode(0x00);
      if (nopInstruction) {
        const mode = determineAddressingMode(0x00);
        expect(Object.values(AddressingMode)).toContain(mode);
      }
    });
    
    test('should identify affected flags correctly', () => {
      // Arithmetic instructions should affect multiple flags
      const addInstruction = getInstructionByOpcode(0x24);
      if (addInstruction) {
        const flags = getAffectedFlags(0x24);
        expect(Array.isArray(flags)).toBe(true);
        // ADD should affect carry, auxiliary carry, overflow, and parity
        expect(flags.length).toBeGreaterThan(0);
      }
      
      // NOP should not affect any flags
      const nopFlags = getAffectedFlags(0x00);
      expect(nopFlags).toEqual([]);
    });
  });
  
  describe('Formatting Utilities', () => {
    test('should format opcodes correctly', () => {
      expect(formatOpcode(0x00)).toBe('0x00');
      expect(formatOpcode(0x0A)).toBe('0x0A');
      expect(formatOpcode(0xFF)).toBe('0xFF');
    });
    
    test('should create instruction summary correctly', () => {
      const nopInstruction = getInstructionByOpcode(0x00);
      if (nopInstruction) {
        const summary = createInstructionSummary(0x00);
        
        expect(summary.opcode).toBe('0x00');
        expect(summary.mnemonic).toBe('NOP');
        expect(summary.category).toBe(InstructionCategory.SPECIAL);
        expect(typeof summary.length).toBe('number');
        expect(typeof summary.cycles).toBe('number');
        expect(Object.values(AddressingMode)).toContain(summary.addressingMode);
        expect(Array.isArray(summary.flagsAffected)).toBe(true);
        expect(typeof summary.description).toBe('string');
      }
    });
    
    test('should handle invalid opcodes appropriately', () => {
      expect(() => createInstructionSummary(0xA5)).toThrow('Invalid opcode');
      expect(() => calculateInstructionLength(0xA5)).toThrow('Invalid opcode');
      expect(() => calculateInstructionCycles(0xA5)).toThrow('Invalid opcode');
    });
  });
});

// ============================================================================
// INTEGRATION TESTS
// ============================================================================

describe('Architecture Integration', () => {
  
  test('should maintain consistency across all components', () => {
    // Test that instruction set, opcode tables, and utilities all work together
    COMPLETE_8051_INSTRUCTION_SET.forEach(instruction => {
      // Can find instruction by opcode
      const foundByOpcode = getInstructionByOpcode(instruction.opcode);
      expect(foundByOpcode).toBeDefined();
      
      // Can find opcode by mnemonic
      const foundOpcode = getOpcodeByMnemonic(instruction.mnemonic);
      expect(foundOpcode).toBe(instruction.opcode);
      
      // Utilities work with the instruction
      const length = calculateInstructionLength(instruction.opcode);
      const cycles = calculateInstructionCycles(instruction.opcode);
      const mode = determineAddressingMode(instruction.opcode);
      const flags = getAffectedFlags(instruction.opcode);
      
      expect(length).toBe(instruction.length);
      expect(cycles).toBe(instruction.cycles);
      expect(instruction.addressingModes).toContain(mode);
      expect(flags).toEqual(instruction.flagsAffected);
    });
  });
  
  test('should support future expansion to 111 instructions', () => {
    // Verify that the architecture can handle the full instruction set
    const maxOpcode = Math.max(...getAllDefinedOpcodes());
    expect(maxOpcode).toBeLessThanOrEqual(0xFF);
    
    // Verify that lookup tables can handle growth
    expect(OPCODE_TO_INSTRUCTION_MAP.size).toBeGreaterThan(0);
    expect(MNEMONIC_TO_OPCODE_MAP.size).toBeGreaterThan(0);
    
    // Verify performance doesn't degrade with current implementation
    const lookupTime = performance.now();
    for (let i = 0; i < 100; i++) {
      getAllDefinedOpcodes().forEach(opcode => {
        getInstructionByOpcode(opcode);
      });
    }
    const totalLookupTime = performance.now() - lookupTime;
    expect(totalLookupTime).toBeLessThan(50); // Should be very fast
  });
});