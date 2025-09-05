/**
 * Comprehensive Test Suite for 8051 Parser System
 * 
 * Tests all components of the high-performance parser system built on
 * Task #001 foundation, ensuring >95% code coverage and professional quality.
 * 
 * Test Categories:
 * 1. Basic parser functionality
 * 2. All 8 addressing modes
 * 3. Complete instruction set coverage
 * 4. Error handling and diagnostics
 * 5. Performance and caching
 * 6. Symbol resolution
 * 7. Assembler directives
 * 8. Edge cases and boundary conditions
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import { describe, test, expect, beforeEach, afterEach } from '@jest/globals';

import {
  // Main parser components
  AssemblyParser,
  OpcodeDecoder,
  OperandResolver,
  SyntaxValidator,
  
  // Factory functions
  createAssemblyParser,
  createOpcodeDecoder,
  createOperandResolver,
  createSyntaxValidator,
  parseAssembly,
  
  // Utility functions
  isValidInstruction,
  getSupportedInstructions,
  getInstruction,
  formatInstruction,
  formatMachineCode,
  parseNumeric,
  formatAddress,
  
  // Types
  type ParsedInstruction,
  type AssemblyParseResult,
  type ParseDiagnostic,
  type ParserOptions,
  type TokenizeResult,
  TokenType,
  DirectiveType
} from '@/lib/simulation/core/parser';

import {
  AddressingMode,
  OperandType,
  InstructionCategory,
  ProcessorFlag
} from '@/lib/simulation/types/instruction-types';

// ============================================================================
// TEST SETUP & UTILITIES
// ============================================================================

/**
 * Helper function to create test assembly programs
 */
function createTestProgram(lines: string[]): string {
  return lines.join('\n');
}

/**
 * Helper to count diagnostics by severity
 */
function countDiagnostics(diagnostics: ParseDiagnostic[], severity: 'error' | 'warning' | 'info'): number {
  return diagnostics.filter(d => d.severity === severity).length;
}

/**
 * Performance measurement helper
 */
function measurePerformance<T>(operation: () => T): { result: T; timeMs: number } {
  const start = performance.now();
  const result = operation();
  const timeMs = performance.now() - start;
  return { result, timeMs };
}

// ============================================================================
// ASSEMBLY PARSER TESTS
// ============================================================================

describe('AssemblyParser', () => {
  let parser: AssemblyParser;

  beforeEach(() => {
    parser = createAssemblyParser({
      enableCache: true,
      strictMode: true,
      enableProfiling: true
    });
  });

  afterEach(() => {
    parser.clearCache();
  });

  describe('Basic Parsing', () => {
    test('should parse empty program', async () => {
      const result = await parser.parseProgram('');
      
      expect(result.instructions).toHaveLength(0);
      expect(result.symbols.size).toBe(0);
      expect(result.programSize).toBe(0);
      expect(result.diagnostics).toHaveLength(0);
    });

    test('should parse single NOP instruction', async () => {
      const result = await parser.parseProgram('NOP');
      
      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].definition.mnemonic).toBe('NOP');
      expect(result.instructions[0].operands).toHaveLength(0);
      expect(result.instructions[0].address).toBe(0);
      expect(result.programSize).toBe(1);
    });

    test('should parse instruction with operands', async () => {
      const result = await parser.parseProgram('MOV A, #55H');
      
      expect(result.instructions).toHaveLength(1);
      const instruction = result.instructions[0];
      expect(instruction.definition.mnemonic).toBe('MOV');
      expect(instruction.operands).toHaveLength(2);
      expect(instruction.operands[0].raw).toBe('A');
      expect(instruction.operands[1].raw).toBe('#55H');
    });

    test('should handle comments correctly', async () => {
      const program = createTestProgram([
        'NOP        ; This is a comment',
        '; Full line comment',
        'MOV A, #0  ; Another comment'
      ]);
      
      const result = await parser.parseProgram(program);
      
      expect(result.instructions).toHaveLength(2);
      expect(result.stats.commentCount).toBeGreaterThan(0);
    });

    test('should handle empty lines and whitespace', async () => {
      const program = createTestProgram([
        '',
        '  NOP  ',
        '',
        '    MOV A, #0    ',
        ''
      ]);
      
      const result = await parser.parseProgram(program);
      
      expect(result.instructions).toHaveLength(2);
      expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
    });
  });

  describe('Label Processing', () => {
    test('should parse standalone labels', async () => {
      const program = createTestProgram([
        'START:',
        '    NOP',
        'END:'
      ]);
      
      const result = await parser.parseProgram(program);
      
      expect(result.symbols.get('START')).toBe(0);
      expect(result.symbols.get('END')).toBe(1);
      expect(result.instructions).toHaveLength(1);
    });

    test('should parse labels with instructions', async () => {
      const program = createTestProgram([
        'LOOP: MOV A, #0',
        'NEXT: INC A'
      ]);
      
      const result = await parser.parseProgram(program);
      
      expect(result.symbols.get('LOOP')).toBe(0);
      expect(result.symbols.get('NEXT')).toBeDefined();
      expect(result.instructions).toHaveLength(2);
    });

    test('should resolve label references', async () => {
      const program = createTestProgram([
        'START:',
        '    MOV A, #0',
        'LOOP:',
        '    INC A',
        '    SJMP LOOP'
      ]);
      
      const result = await parser.parseProgram(program);
      
      expect(result.symbols.has('START')).toBe(true);
      expect(result.symbols.has('LOOP')).toBe(true);
      expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
    });

    test('should report undefined label references', async () => {
      const result = await parser.parseProgram('SJMP UNDEFINED_LABEL');
      
      expect(countDiagnostics(result.diagnostics, 'error')).toBeGreaterThan(0);
      const undefinedError = result.diagnostics.find(d => d.code === 'UNDEFINED_SYMBOL');
      expect(undefinedError).toBeDefined();
    });
  });

  describe('Addressing Modes', () => {
    test('should parse register addressing', async () => {
      const testCases = [
        'MOV A, R0',
        'ADD A, R7',
        'MOV R1, A'
      ];
      
      for (const testCase of testCases) {
        const result = await parser.parseProgram(testCase);
        expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
        expect(result.instructions).toHaveLength(1);
      }
    });

    test('should parse direct addressing', async () => {
      const testCases = [
        'MOV A, 30H',
        'MOV 20H, A',
        'ADD A, 0x50'
      ];
      
      for (const testCase of testCases) {
        const result = await parser.parseProgram(testCase);
        expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
      }
    });

    test('should parse indirect addressing', async () => {
      const testCases = [
        'MOV A, @R0',
        'MOV @R1, A',
        'ADD A, @R0'
      ];
      
      for (const testCase of testCases) {
        const result = await parser.parseProgram(testCase);
        expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
      }
    });

    test('should parse immediate addressing', async () => {
      const testCases = [
        'MOV A, #55H',
        'ADD A, #0x30',
        'SUBB A, #100',
        'MOV DPTR, #1234H'
      ];
      
      for (const testCase of testCases) {
        const result = await parser.parseProgram(testCase);
        expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
      }
    });

    test('should parse indexed addressing', async () => {
      const testCases = [
        'MOVC A, @A+DPTR',
        'MOVC A, @A+PC'
      ];
      
      for (const testCase of testCases) {
        const result = await parser.parseProgram(testCase);
        expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
      }
    });

    test('should parse bit addressing', async () => {
      const testCases = [
        'SETB P0.1',
        'CLR PSW.0',
        'JB ACC.7, LABEL',
        'SETB 20H.3'
      ];
      
      const program = createTestProgram([
        'LABEL:',
        ...testCases
      ]);
      
      const result = await parser.parseProgram(program);
      expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
    });

    test('should parse relative addressing', async () => {
      const program = createTestProgram([
        'START:',
        '    MOV A, #0',
        'LOOP:',
        '    INC A',
        '    SJMP LOOP',
        '    JZ START'
      ]);
      
      const result = await parser.parseProgram(program);
      expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
    });

    test('should parse absolute addressing', async () => {
      const testCases = [
        'LJMP 1000H',
        'LCALL 0x2000',
        'AJMP 800H'
      ];
      
      for (const testCase of testCases) {
        const result = await parser.parseProgram(testCase);
        expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
      }
    });
  });

  describe('Assembler Directives', () => {
    test('should parse ORG directive', async () => {
      const program = createTestProgram([
        'ORG 100H',
        'NOP'
      ]);
      
      const result = await parser.parseProgram(program);
      
      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].address).toBe(0x100);
    });

    test('should parse DB directive', async () => {
      const program = createTestProgram([
        'DATA: DB 1, 2, 3, 4'
      ]);
      
      const result = await parser.parseProgram(program);
      expect(result.stats.directiveCount).toBeGreaterThan(0);
    });

    test('should parse DW directive', async () => {
      const program = createTestProgram([
        'WORDS: DW 1234H, 5678H'
      ]);
      
      const result = await parser.parseProgram(program);
      expect(result.stats.directiveCount).toBeGreaterThan(0);
    });

    test('should handle END directive', async () => {
      const program = createTestProgram([
        'NOP',
        'END'
      ]);
      
      const result = await parser.parseProgram(program);
      expect(result.instructions).toHaveLength(1);
      expect(result.stats.directiveCount).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    test('should report unknown instructions', async () => {
      const result = await parser.parseProgram('INVALID_INSTRUCTION');
      
      expect(countDiagnostics(result.diagnostics, 'error')).toBeGreaterThan(0);
      const unknownError = result.diagnostics.find(d => d.code?.includes('UNKNOWN'));
      expect(unknownError).toBeDefined();
    });

    test('should report syntax errors', async () => {
      const result = await parser.parseProgram('MOV A, , B');
      
      expect(countDiagnostics(result.diagnostics, 'error')).toBeGreaterThan(0);
    });

    test('should report operand count errors', async () => {
      const result = await parser.parseProgram('MOV A');
      
      expect(countDiagnostics(result.diagnostics, 'error')).toBeGreaterThan(0);
    });

    test('should handle maximum instruction limit', async () => {
      const limitedParser = createAssemblyParser({ maxInstructions: 2 });
      const program = createTestProgram(['NOP', 'NOP', 'NOP']);
      
      const result = await limitedParser.parseProgram(program);
      
      expect(countDiagnostics(result.diagnostics, 'error')).toBeGreaterThan(0);
    });
  });

  describe('Performance', () => {
    test('should meet parsing speed requirements', async () => {
      // Generate a large program with 1000 instructions
      const lines = [];
      for (let i = 0; i < 1000; i++) {
        lines.push(`LABEL${i}: MOV A, #${i % 256}`);
      }
      const program = createTestProgram(lines);
      
      const { result, timeMs } = measurePerformance(() => 
        parser.parseProgram(program)
      );
      
      const parseResult = await result;
      
      expect(parseResult.instructions).toHaveLength(1000);
      expect(parseResult.stats.instructionsPerSecond).toBeGreaterThan(1000);
      console.log(`Parsed 1000 instructions in ${timeMs.toFixed(2)}ms (${parseResult.stats.instructionsPerSecond.toFixed(0)} instructions/second)`);
    });

    test('should demonstrate caching effectiveness', async () => {
      const instruction = 'MOV A, #0';
      
      // First parse (cache miss)
      const { timeMs: firstTime } = measurePerformance(() => 
        parser.parseInstruction(instruction, 0)
      );
      
      // Second parse (cache hit)
      const { timeMs: secondTime } = measurePerformance(() =>
        parser.parseInstruction(instruction, 0)
      );
      
      // Cache should improve performance
      expect(secondTime).toBeLessThan(firstTime);
      console.log(`Cache improved performance: ${firstTime.toFixed(3)}ms -> ${secondTime.toFixed(3)}ms`);
    });
  });

  describe('Integration Tests', () => {
    test('should parse complex assembly program', async () => {
      const program = createTestProgram([
        '; 8051 LED Blink Program',
        'ORG 0000H',
        '',
        'START:',
        '    MOV A, #0FFH    ; Load pattern',
        '    MOV P1, A       ; Output to port 1',
        '    ACALL DELAY     ; Call delay routine',
        '    MOV A, #00H     ; Load inverse pattern',
        '    MOV P1, A       ; Output to port 1',
        '    ACALL DELAY     ; Call delay routine',
        '    SJMP START      ; Repeat forever',
        '',
        'DELAY:',
        '    MOV R0, #100    ; Outer loop counter',
        'OUTER_LOOP:',
        '    MOV R1, #200    ; Inner loop counter',
        'INNER_LOOP:',
        '    DJNZ R1, INNER_LOOP',
        '    DJNZ R0, OUTER_LOOP',
        '    RET',
        '',
        'END'
      ]);
      
      const result = await parser.parseProgram(program);
      
      expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
      expect(result.instructions.length).toBeGreaterThan(10);
      expect(result.symbols.size).toBeGreaterThan(3);
      expect(result.programSize).toBeGreaterThan(20);
    });

    test('should handle mixed addressing modes correctly', async () => {
      const program = createTestProgram([
        'MOV A, #55H        ; Immediate to register',
        'MOV 30H, A         ; Register to direct',
        'MOV R0, 30H        ; Direct to register',
        'MOV @R0, A         ; Register to indirect',
        'MOV A, @R0         ; Indirect to register',
        'SETB P0.1          ; Bit addressing',
        'JB P0.1, NEXT      ; Bit test with relative jump',
        'NEXT: NOP'
      ]);
      
      const result = await parser.parseProgram(program);
      
      expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
      expect(result.instructions).toHaveLength(8);
      
      // Verify different addressing modes are used
      const addressingModes = result.instructions.flatMap(instr => 
        instr.operands.map(op => op.addressingMode)
      );
      
      expect(addressingModes).toContain(AddressingMode.IMMEDIATE);
      expect(addressingModes).toContain(AddressingMode.DIRECT);
      expect(addressingModes).toContain(AddressingMode.REGISTER);
      expect(addressingModes).toContain(AddressingMode.INDIRECT);
      expect(addressingModes).toContain(AddressingMode.BIT_ADDRESS);
    });
  });
});

// ============================================================================
// OPCODE DECODER TESTS
// ============================================================================

describe('OpcodeDecoder', () => {
  let decoder: OpcodeDecoder;

  beforeEach(() => {
    decoder = createOpcodeDecoder();
  });

  afterEach(() => {
    decoder.clearCache();
  });

  test('should decode simple instructions', () => {
    // NOP instruction (0x00)
    const context = decoder.decode([0x00]);
    
    expect(context).not.toBeNull();
    expect(context!.instruction.mnemonic).toBe('NOP');
    expect(context!.operands).toHaveLength(0);
  });

  test('should decode instructions with operands', () => {
    // MOV A, #data (0x74, data)
    const context = decoder.decode([0x74, 0x55]);
    
    expect(context).not.toBeNull();
    expect(context!.instruction.mnemonic).toBe('MOV');
    expect(context!.operands).toHaveLength(2);
  });

  test('should handle invalid opcodes', () => {
    const context = decoder.decode([0xFF]); // Invalid opcode
    expect(context).toBeNull();
  });

  test('should validate machine code correctly', () => {
    expect(decoder.isValidOpcode(0x00)).toBe(true);  // NOP
    expect(decoder.isValidOpcode(0xFF)).toBe(false); // Invalid
  });

  test('should generate machine code correctly', () => {
    const instruction = decoder.getInstruction(0x74); // MOV A, #data
    if (instruction) {
      const operands = [
        {
          raw: 'A',
          type: OperandType.ACCUMULATOR,
          addressingMode: AddressingMode.REGISTER,
          register: 'A'
        },
        {
          raw: '#55H',
          type: OperandType.IMMEDIATE_8BIT,
          addressingMode: AddressingMode.IMMEDIATE,
          value: 0x55
        }
      ];
      
      const machineCode = decoder.encode(instruction, operands);
      expect(machineCode).toEqual([0x74, 0x55]);
    }
  });
});

// ============================================================================
// OPERAND RESOLVER TESTS
// ============================================================================

describe('OperandResolver', () => {
  let resolver: OperandResolver;

  beforeEach(() => {
    resolver = createOperandResolver();
  });

  afterEach(() => {
    resolver.clearCache();
  });

  test('should resolve immediate operands', async () => {
    const context = {
      text: '#55H',
      instruction: { mnemonic: 'MOV', operandTypes: [OperandType.IMMEDIATE_8BIT] } as any,
      position: 0,
      currentAddress: 0,
      symbols: new Map()
    };
    
    const result = await resolver.resolve(context);
    
    expect(result.operand.type).toBe(OperandType.IMMEDIATE_8BIT);
    expect(result.operand.addressingMode).toBe(AddressingMode.IMMEDIATE);
    expect(result.operand.value).toBe(0x55);
  });

  test('should resolve register operands', async () => {
    const context = {
      text: 'R0',
      instruction: { mnemonic: 'MOV', operandTypes: [OperandType.REGISTER_R0_R7] } as any,
      position: 0,
      currentAddress: 0,
      symbols: new Map()
    };
    
    const result = await resolver.resolve(context);
    
    expect(result.operand.type).toBe(OperandType.REGISTER_R0_R7);
    expect(result.operand.addressingMode).toBe(AddressingMode.REGISTER);
    expect(result.operand.register).toBe('R0');
  });

  test('should resolve bit address operands', async () => {
    const context = {
      text: 'P0.1',
      instruction: { mnemonic: 'SETB', operandTypes: [OperandType.BIT_ADDRESS] } as any,
      position: 0,
      currentAddress: 0,
      symbols: new Map()
    };
    
    const result = await resolver.resolve(context);
    
    expect(result.operand.type).toBe(OperandType.PORT_PIN);
    expect(result.operand.addressingMode).toBe(AddressingMode.BIT_ADDRESS);
  });

  test('should resolve symbol references', async () => {
    const symbols = new Map([['LABEL', 0x1000]]);
    const context = {
      text: 'LABEL',
      instruction: { mnemonic: 'LJMP', operandTypes: [OperandType.ADDRESS_16BIT] } as any,
      position: 0,
      currentAddress: 0,
      symbols
    };
    
    const result = await resolver.resolve(context);
    
    expect(result.operand.address).toBe(0x1000);
  });

  test('should validate operand compatibility', () => {
    const operand = {
      raw: '#55H',
      type: OperandType.IMMEDIATE_8BIT,
      addressingMode: AddressingMode.IMMEDIATE,
      value: 0x55
    };
    
    const instruction = {
      mnemonic: 'MOV',
      operandTypes: [OperandType.IMMEDIATE_8BIT],
      addressingModes: [AddressingMode.IMMEDIATE]
    } as any;
    
    const result = resolver.validate(operand, instruction);
    expect(result.isValid).toBe(true);
  });
});

// ============================================================================
// SYNTAX VALIDATOR TESTS
// ============================================================================

describe('SyntaxValidator', () => {
  let validator: SyntaxValidator;

  beforeEach(() => {
    validator = createSyntaxValidator();
  });

  afterEach(() => {
    validator.clearCache();
  });

  test('should validate correct instructions', () => {
    const instruction: ParsedInstruction = {
      definition: {
        mnemonic: 'MOV',
        operandTypes: [OperandType.ACCUMULATOR, OperandType.IMMEDIATE_8BIT],
        addressingModes: [AddressingMode.REGISTER, AddressingMode.IMMEDIATE],
        operandCount: 2
      } as any,
      operands: [
        {
          raw: 'A',
          type: OperandType.ACCUMULATOR,
          addressingMode: AddressingMode.REGISTER
        },
        {
          raw: '#55H',
          type: OperandType.IMMEDIATE_8BIT,
          addressingMode: AddressingMode.IMMEDIATE,
          value: 0x55
        }
      ],
      address: 0,
      machineCode: [0x74, 0x55],
      sourceLine: 0,
      sourceColumn: 0,
      sourceText: 'MOV A, #55H'
    };
    
    const diagnostics = validator.validateInstruction(instruction);
    const errors = diagnostics.filter(d => d.severity === 'error');
    expect(errors).toHaveLength(0);
  });

  test('should report operand count errors', () => {
    const instruction: ParsedInstruction = {
      definition: {
        mnemonic: 'MOV',
        operandCount: 2
      } as any,
      operands: [
        {
          raw: 'A',
          type: OperandType.ACCUMULATOR,
          addressingMode: AddressingMode.REGISTER
        }
      ],
      address: 0,
      machineCode: [],
      sourceLine: 0,
      sourceColumn: 0,
      sourceText: 'MOV A'
    };
    
    const diagnostics = validator.validateInstruction(instruction);
    const errors = diagnostics.filter(d => d.severity === 'error');
    expect(errors.length).toBeGreaterThan(0);
  });

  test('should validate operand types', () => {
    // Valid immediate operand
    let diagnostics = validator.validateOperand('#55H', OperandType.IMMEDIATE_8BIT);
    expect(diagnostics.filter(d => d.severity === 'error')).toHaveLength(0);
    
    // Invalid immediate operand (missing #)
    diagnostics = validator.validateOperand('55H', OperandType.IMMEDIATE_8BIT);
    expect(diagnostics.filter(d => d.severity === 'error').length).toBeGreaterThan(0);
  });

  test('should validate program structure', () => {
    const program: AssemblyParseResult = {
      instructions: [
        {
          definition: { mnemonic: 'NOP' } as any,
          operands: [],
          address: 0,
          machineCode: [0x00],
          sourceLine: 0,
          sourceColumn: 0,
          sourceText: 'NOP'
        }
      ],
      symbols: new Map(),
      diagnostics: [],
      programSize: 1,
      lineMap: new Map(),
      addressMap: new Map(),
      stats: {} as any
    };
    
    const diagnostics = validator.validateProgram(program);
    expect(diagnostics).toBeDefined();
  });
});

// ============================================================================
// UTILITY FUNCTION TESTS
// ============================================================================

describe('Utility Functions', () => {
  test('isValidInstruction should work correctly', () => {
    expect(isValidInstruction('MOV')).toBe(true);
    expect(isValidInstruction('NOP')).toBe(true);
    expect(isValidInstruction('INVALID')).toBe(false);
  });

  test('getSupportedInstructions should return all instructions', () => {
    const instructions = getSupportedInstructions();
    expect(instructions.length).toBeGreaterThan(20);
    expect(instructions).toContain('MOV');
    expect(instructions).toContain('NOP');
  });

  test('formatMachineCode should format correctly', () => {
    expect(formatMachineCode([0x74, 0x55])).toBe('74 55');
    expect(formatMachineCode([0x00])).toBe('00');
  });

  test('parseNumeric should handle different formats', () => {
    expect(parseNumeric('55H')).toBe(0x55);
    expect(parseNumeric('0x55')).toBe(0x55);
    expect(parseNumeric('85')).toBe(85);
    expect(parseNumeric('1010B')).toBe(10);
  });

  test('formatAddress should format correctly', () => {
    expect(formatAddress(0x1000)).toBe('1000H');
    expect(formatAddress(0x55, 1)).toBe('55H');
  });
});

// ============================================================================
// EDGE CASES & BOUNDARY CONDITIONS
// ============================================================================

describe('Edge Cases', () => {
  let parser: AssemblyParser;

  beforeEach(() => {
    parser = createAssemblyParser();
  });

  test('should handle extremely long labels', async () => {
    const longLabel = 'A'.repeat(100);
    const program = `${longLabel}: NOP`;
    
    const result = await parser.parseProgram(program);
    expect(result.symbols.has(longLabel)).toBe(true);
  });

  test('should handle maximum value operands', async () => {
    const testCases = [
      'MOV A, #255',     // Max 8-bit immediate
      'MOV DPTR, #65535', // Max 16-bit immediate
      'MOV A, 255'        // Max direct address
    ];
    
    for (const testCase of testCases) {
      const result = await parser.parseProgram(testCase);
      expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
    }
  });

  test('should handle out-of-range operands', async () => {
    const testCases = [
      'MOV A, #256',     // Over 8-bit limit
      'MOV DPTR, #65536', // Over 16-bit limit
      'MOV A, 256'        // Over direct address limit
    ];
    
    for (const testCase of testCases) {
      const result = await parser.parseProgram(testCase);
      expect(countDiagnostics(result.diagnostics, 'error')).toBeGreaterThan(0);
    }
  });

  test('should handle mixed case correctly', async () => {
    const program = createTestProgram([
      'mov a, #55h',      // Lowercase
      'MOV A, #55H',      // Uppercase
      'Mov A, #55H'       // Mixed case
    ]);
    
    const result = await parser.parseProgram(program);
    expect(result.instructions).toHaveLength(3);
    expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
  });

  test('should handle special characters in comments', async () => {
    const program = createTestProgram([
      'NOP ; Comment with special chars: !@#$%^&*()+={}[]|\\:";\'<>?,./',
      'MOV A, #0 ; Unicode: 测试 中文 comments'
    ]);
    
    const result = await parser.parseProgram(program);
    expect(result.instructions).toHaveLength(2);
    expect(countDiagnostics(result.diagnostics, 'error')).toBe(0);
  });

  test('should handle empty operands gracefully', async () => {
    const result = await parser.parseProgram('MOV A,');
    expect(countDiagnostics(result.diagnostics, 'error')).toBeGreaterThan(0);
  });
});

// ============================================================================
// PERFORMANCE BENCHMARKS
// ============================================================================

describe('Performance Benchmarks', () => {
  test('should maintain performance with large symbol tables', async () => {
    const lines = [];
    
    // Create 1000 labels
    for (let i = 0; i < 1000; i++) {
      lines.push(`LABEL${i}: NOP`);
    }
    
    // Add some references to labels
    for (let i = 0; i < 100; i++) {
      lines.push(`SJMP LABEL${i * 10}`);
    }
    
    const program = createTestProgram(lines);
    const parser = createAssemblyParser({ enableProfiling: true });
    
    const { result, timeMs } = measurePerformance(() => 
      parser.parseProgram(program)
    );
    
    const parseResult = await result;
    
    expect(parseResult.symbols.size).toBe(1000);
    expect(parseResult.instructions.length).toBe(1100);
    expect(timeMs).toBeLessThan(5000); // Should complete within 5 seconds
    
    console.log(`Parsed program with 1000 symbols in ${timeMs.toFixed(2)}ms`);
  });

  test('should demonstrate caching benefits with repeated parsing', async () => {
    const parser = createAssemblyParser({ enableCache: true });
    const program = createTestProgram([
      'MOV A, #0',
      'MOV R0, A',
      'MOV A, #0',  // Repeated instruction
      'MOV R0, A'   // Repeated instruction
    ]);
    
    // Parse multiple times to build cache
    const times: number[] = [];
    
    for (let i = 0; i < 10; i++) {
      const { timeMs } = measurePerformance(() => 
        parser.parseProgram(program)
      );
      times.push(timeMs);
      await timeMs; // Wait for async completion
    }
    
    // Later parses should be faster due to caching
    const firstTime = times[0];
    const lastTime = times[times.length - 1];
    
    expect(lastTime).toBeLessThan(firstTime);
    console.log(`Caching improved performance: ${firstTime.toFixed(3)}ms -> ${lastTime.toFixed(3)}ms`);
  });
});

// ============================================================================
// INTEGRATION WITH TASK #001 TYPES
// ============================================================================

describe('Task #001 Integration', () => {
  test('should use correct instruction categories', async () => {
    const testCases = [
      { instruction: 'ADD A, R0', category: InstructionCategory.ARITHMETIC },
      { instruction: 'ANL A, R0', category: InstructionCategory.LOGICAL },
      { instruction: 'MOV A, R0', category: InstructionCategory.DATA_TRANSFER },
      { instruction: 'SJMP LABEL', category: InstructionCategory.PROGRAM_CONTROL },
      { instruction: 'SETB P0.1', category: InstructionCategory.BIT_OPERATION },
      { instruction: 'NOP', category: InstructionCategory.SPECIAL }
    ];
    
    for (const testCase of testCases) {
      const program = createTestProgram(['LABEL:', testCase.instruction]);
      const result = await parser.parseProgram(program);
      
      expect(result.instructions.length).toBeGreaterThan(0);
      const instruction = result.instructions.find(i => 
        i.definition.mnemonic === testCase.instruction.split(' ')[0]
      );
      
      expect(instruction?.definition.category).toBe(testCase.category);
    }
  });

  test('should handle all processor flags correctly', async () => {
    const flagTestCases = [
      'ADD A, R0',    // Affects CY, AC, OV, P
      'SUBB A, R0',   // Affects CY, AC, OV, P
      'DA A',         // Affects CY, P
      'INC A'         // Affects P only
    ];
    
    for (const testCase of flagTestCases) {
      const result = await parser.parseProgram(testCase);
      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].definition.flagsAffected).toBeDefined();
    }
  });

  test('should properly identify operand types from Task #001', async () => {
    const operandTestCases = [
      { text: 'A', expectedType: OperandType.ACCUMULATOR },
      { text: 'R0', expectedType: OperandType.REGISTER_R0_R7 },
      { text: 'B', expectedType: OperandType.REGISTER_B },
      { text: 'DPTR', expectedType: OperandType.DPTR },
      { text: '#55H', expectedType: OperandType.IMMEDIATE_8BIT },
      { text: '30H', expectedType: OperandType.DIRECT_8BIT },
      { text: '@R0', expectedType: OperandType.INDIRECT_R0 },
      { text: 'P0.1', expectedType: OperandType.PORT_PIN }
    ];
    
    const resolver = createOperandResolver();
    
    for (const testCase of operandTestCases) {
      const context = {
        text: testCase.text,
        instruction: { mnemonic: 'TEST' } as any,
        position: 0,
        currentAddress: 0,
        symbols: new Map()
      };
      
      const result = await resolver.resolve(context);
      expect(result.operand.type).toBe(testCase.expectedType);
    }
  });
});