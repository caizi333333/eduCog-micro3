/**
 * 8051 Test Utilities - Professional Testing Framework for 8051 Simulation Engine
 * 
 * Provides comprehensive utilities for testing the 8051 simulation engine including:
 * - CPU state manipulation and verification
 * - Memory state testing
 * - Register state validation 
 * - Flag state verification
 * - Instruction execution testing
 * - Performance measurement
 * 
 * Designed for high-performance, reliable testing of all 111 8051 instructions
 * 
 * @author EduCog-Micro Team
 * @version 1.0.0
 * @date 2025-09-04
 */

import { 
  CPUState, 
  CoreRegisters, 
  WorkingRegisters, 
  ProgramStatusWord, 
  MemoryState,
  ExecutionResult,
  ExecutionError,
  StateChange,
  Register8,
  Register16,
  MemoryAddress,
  CycleCount,
  RegisterBank,
  ExecutionState,
  InstructionLength,
  AddressingMode,
  InstructionCategory,
  DEFAULT_CPU_CONFIG,
  MEMORY_LAYOUT,
  REGISTER_ADDRESSES
} from '@/types/cpu-types';

import {
  OpCode,
  Mnemonic,
  ParsedInstruction,
  InstructionFormat,
  CompleteInstructionDef,
  InstructionTestCase,
  FlagEffect,
  InstructionFlagEffects,
  INSTRUCTION_LENGTH_TABLE,
  INSTRUCTION_CYCLES_TABLE
} from '@/types/instruction-types';

// ============================================================================
// TEST CONFIGURATION AND CONSTANTS
// ============================================================================

/** Test execution timeout in milliseconds */
export const TEST_TIMEOUT = 10000;

/** Performance benchmark thresholds */
export const PERFORMANCE_THRESHOLDS = {
  MAX_INSTRUCTION_EXECUTION_TIME: 1, // ms
  MAX_FULL_SUITE_TIME: 10000, // ms (10 seconds)
  MIN_INSTRUCTIONS_PER_SECOND: 10000,
  REGRESSION_TOLERANCE: 0.05 // 5% performance regression tolerance
} as const;

/** Test result accuracy requirements */
export const ACCURACY_REQUIREMENTS = {
  MIN_CODE_COVERAGE: 0.95, // 95% minimum
  MAX_ACCEPTABLE_ERRORS: 0,
  MAX_ACCEPTABLE_WARNINGS: 5
} as const;

// ============================================================================
// CPU STATE BUILDERS AND FACTORIES
// ============================================================================

/**
 * Creates a clean, initial CPU state for testing
 */
export function createInitialCPUState(overrides?: Partial<CPUState>): CPUState {
  const baseState: CPUState = {
    pc: 0x0000,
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
    coreRegisters: {
      A: 0x00,
      B: 0x00,
      SP: 0x07,
      DPL: 0x00,
      DPH: 0x00
    },
    workingRegisters: {
      R0: 0x00,
      R1: 0x00,
      R2: 0x00,
      R3: 0x00,
      R4: 0x00,
      R5: 0x00,
      R6: 0x00,
      R7: 0x00,
      bank: RegisterBank.BANK_0
    },
    dataPointer: {
      value: 0x0000,
      high: 0x00,
      low: 0x00
    },
    memory: {
      internalRAM: new Uint8Array(MEMORY_LAYOUT.INTERNAL_RAM_SIZE),
      specialFunctionRegisters: new Map(),
      externalRAM: new Uint8Array(MEMORY_LAYOUT.EXTERNAL_MEMORY_SIZE),
      programMemory: new Uint8Array(MEMORY_LAYOUT.EXTERNAL_MEMORY_SIZE),
      timestamp: Date.now()
    },
    executionState: ExecutionState.IDLE,
    cycleCount: 0,
    instructionCount: 0,
    lastInstruction: null,
    interrupts: {
      IE: 0x00,
      IP: 0x00,
      pending: [],
      serving: null
    },
    currentLine: 0,
    executionHistory: [],
    breakpoints: [],
    timestamp: Date.now()
  };

  return { ...baseState, ...overrides };
}

/**
 * Creates a CPU state with specific register values
 */
export function createCPUStateWithRegisters(
  registers: Partial<CoreRegisters & WorkingRegisters>
): CPUState {
  const state = createInitialCPUState();
  
  return {
    ...state,
    coreRegisters: { ...state.coreRegisters, ...registers },
    workingRegisters: { ...state.workingRegisters, ...registers }
  };
}

/**
 * Creates a CPU state with specific memory content
 */
export function createCPUStateWithMemory(
  memoryData: Record<MemoryAddress, Register8>
): CPUState {
  const state = createInitialCPUState();
  const newMemory = { ...state.memory };
  
  // Set internal RAM values
  for (const [address, value] of Object.entries(memoryData)) {
    const addr = Number(address);
    if (addr >= 0x00 && addr <= 0x7F) {
      newMemory.internalRAM[addr] = value;
    } else if (addr >= 0x80 && addr <= 0xFF) {
      newMemory.specialFunctionRegisters.set(addr, value);
    }
  }
  
  return {
    ...state,
    memory: newMemory
  };
}

/**
 * Creates a CPU state with specific flag values
 */
export function createCPUStateWithFlags(flags: Partial<ProgramStatusWord>): CPUState {
  const state = createInitialCPUState();
  return {
    ...state,
    psw: { ...state.psw, ...flags }
  };
}

// ============================================================================
// STATE COMPARISON AND VALIDATION
// ============================================================================

/**
 * Compares two CPU states and returns differences
 */
export interface StateComparison {
  isEqual: boolean;
  differences: {
    pc?: { expected: Register16; actual: Register16 };
    registers?: Record<string, { expected: Register8; actual: Register8 }>;
    flags?: Record<keyof ProgramStatusWord, { expected: boolean; actual: boolean }>;
    memory?: Record<MemoryAddress, { expected: Register8; actual: Register8 }>;
    cycleCount?: { expected: number; actual: number };
  };
  summary: string;
}

export function compareCPUStates(expected: CPUState, actual: CPUState): StateComparison {
  const differences: StateComparison['differences'] = {};
  let isEqual = true;

  // Compare PC
  if (expected.pc !== actual.pc) {
    differences.pc = { expected: expected.pc, actual: actual.pc };
    isEqual = false;
  }

  // Compare core registers
  const registerDiffs: Record<string, { expected: Register8; actual: Register8 }> = {};
  for (const [reg, expectedValue] of Object.entries(expected.coreRegisters)) {
    const actualValue = (actual.coreRegisters as any)[reg];
    if (expectedValue !== actualValue) {
      registerDiffs[reg] = { expected: expectedValue, actual: actualValue };
      isEqual = false;
    }
  }

  // Compare working registers
  for (const [reg, expectedValue] of Object.entries(expected.workingRegisters)) {
    if (reg === 'bank') continue; // Skip bank enum
    const actualValue = (actual.workingRegisters as any)[reg];
    if (expectedValue !== actualValue) {
      registerDiffs[reg] = { expected: expectedValue, actual: actualValue };
      isEqual = false;
    }
  }

  if (Object.keys(registerDiffs).length > 0) {
    differences.registers = registerDiffs;
  }

  // Compare flags
  const flagDiffs: Record<keyof ProgramStatusWord, { expected: boolean; actual: boolean }> = {};
  for (const [flag, expectedValue] of Object.entries(expected.psw)) {
    const actualValue = (actual.psw as any)[flag];
    if (expectedValue !== actualValue) {
      (flagDiffs as any)[flag] = { expected: expectedValue, actual: actualValue };
      isEqual = false;
    }
  }

  if (Object.keys(flagDiffs).length > 0) {
    differences.flags = flagDiffs;
  }

  // Compare cycle count
  if (expected.cycleCount !== actual.cycleCount) {
    differences.cycleCount = { expected: expected.cycleCount, actual: actual.cycleCount };
    isEqual = false;
  }

  // Generate summary
  const summary = isEqual ? 
    'CPU states are identical' : 
    `CPU states differ in: ${Object.keys(differences).join(', ')}`;

  return { isEqual, differences, summary };
}

// ============================================================================
// INSTRUCTION TEST CASE BUILDERS
// ============================================================================

/**
 * Builder for creating instruction test cases
 */
export class InstructionTestCaseBuilder {
  private testCase: Partial<InstructionTestCase> = {};

  constructor(name: string, description: string) {
    this.testCase = { name, description };
  }

  /**
   * Set initial CPU state
   */
  withInitialState(state: Partial<CPUState>): this {
    this.testCase.initialState = state;
    return this;
  }

  /**
   * Set initial registers
   */
  withInitialRegisters(registers: Partial<CoreRegisters & WorkingRegisters>): this {
    if (!this.testCase.initialState) {
      this.testCase.initialState = {};
    }
    Object.assign(this.testCase.initialState, registers);
    return this;
  }

  /**
   * Set initial memory values
   */
  withInitialMemory(memory: Record<MemoryAddress, Register8>): this {
    if (!this.testCase.initialState) {
      this.testCase.initialState = {};
    }
    this.testCase.initialState.memory = memory;
    return this;
  }

  /**
   * Set initial flags
   */
  withInitialFlags(flags: Partial<ProgramStatusWord>): this {
    if (!this.testCase.initialState) {
      this.testCase.initialState = {};
    }
    Object.assign(this.testCase.initialState, flags);
    return this;
  }

  /**
   * Set the instruction to execute
   */
  withInstruction(opcode: OpCode, operands: readonly number[] = []): this {
    this.testCase.instruction = { opcode, operands };
    return this;
  }

  /**
   * Set expected final state
   */
  withExpectedState(state: Partial<CPUState>): this {
    this.testCase.expectedState = state;
    return this;
  }

  /**
   * Set expected registers
   */
  withExpectedRegisters(registers: Partial<CoreRegisters & WorkingRegisters>): this {
    if (!this.testCase.expectedState) {
      this.testCase.expectedState = {};
    }
    Object.assign(this.testCase.expectedState, registers);
    return this;
  }

  /**
   * Set expected memory values
   */
  withExpectedMemory(memory: Record<MemoryAddress, Register8>): this {
    if (!this.testCase.expectedState) {
      this.testCase.expectedState = {};
    }
    this.testCase.expectedState.memory = memory;
    return this;
  }

  /**
   * Set expected flags
   */
  withExpectedFlags(flags: Partial<ProgramStatusWord>): this {
    if (!this.testCase.expectedState) {
      this.testCase.expectedState = {};
    }
    this.testCase.expectedFlags = flags;
    return this;
  }

  /**
   * Set expected cycle count
   */
  withExpectedCycles(cycles: CycleCount): this {
    if (!this.testCase.expectedState) {
      this.testCase.expectedState = {};
    }
    this.testCase.expectedState.cycles = cycles;
    return this;
  }

  /**
   * Build the test case
   */
  build(): InstructionTestCase {
    if (!this.testCase.name || !this.testCase.description || !this.testCase.instruction) {
      throw new Error('Incomplete test case: name, description, and instruction are required');
    }
    return this.testCase as InstructionTestCase;
  }
}

/**
 * Helper function to create test case builder
 */
export function testCase(name: string, description: string): InstructionTestCaseBuilder {
  return new InstructionTestCaseBuilder(name, description);
}

// ============================================================================
// PERFORMANCE MEASUREMENT UTILITIES
// ============================================================================

/**
 * Performance measurement result
 */
export interface PerformanceResult {
  executionTime: number; // milliseconds
  instructionsPerSecond: number;
  cyclesPerSecond: number;
  memoryUsage?: number; // bytes
  cacheHitRate?: number; // 0-1
}

/**
 * Measures performance of a test operation
 */
export function measurePerformance<T>(
  operation: () => T | Promise<T>,
  label?: string
): Promise<{ result: T; performance: PerformanceResult }> {
  return new Promise(async (resolve) => {
    const startTime = performance.now();
    const startMemory = (performance as any).memory?.usedJSHeapSize;
    
    const result = await operation();
    
    const endTime = performance.now();
    const endMemory = (performance as any).memory?.usedJSHeapSize;
    
    const executionTime = endTime - startTime;
    const memoryUsage = endMemory ? endMemory - startMemory : undefined;
    
    const performanceResult: PerformanceResult = {
      executionTime,
      instructionsPerSecond: 1000 / executionTime, // Approximate for single instruction
      cyclesPerSecond: 1000 / executionTime, // Will be adjusted by actual test
      memoryUsage
    };
    
    if (label) {
      console.log(`Performance [${label}]: ${executionTime.toFixed(3)}ms`);
    }
    
    resolve({ result, performance: performanceResult });
  });
}

/**
 * Benchmark multiple operations and compare results
 */
export async function benchmark(
  operations: Record<string, () => any | Promise<any>>,
  iterations: number = 1000
): Promise<Record<string, PerformanceResult>> {
  const results: Record<string, PerformanceResult> = {};
  
  for (const [name, operation] of Object.entries(operations)) {
    const times: number[] = [];
    
    for (let i = 0; i < iterations; i++) {
      const { performance: perf } = await measurePerformance(operation);
      times.push(perf.executionTime);
    }
    
    const avgTime = times.reduce((sum, t) => sum + t, 0) / times.length;
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);
    
    results[name] = {
      executionTime: avgTime,
      instructionsPerSecond: 1000 / avgTime,
      cyclesPerSecond: 1000 / avgTime,
      memoryUsage: 0 // Will be set by specific implementations
    };
    
    console.log(`Benchmark [${name}]: avg=${avgTime.toFixed(3)}ms, min=${minTime.toFixed(3)}ms, max=${maxTime.toFixed(3)}ms`);
  }
  
  return results;
}

// ============================================================================
// TEST DATA GENERATORS
// ============================================================================

/**
 * Generates test data for boundary conditions
 */
export function generateBoundaryTestData(): {
  registers: Array<{ name: string; value: Register8 }>;
  addresses: Array<{ name: string; value: MemoryAddress }>;
  immediates: Array<{ name: string; value: number }>;
} {
  return {
    registers: [
      { name: 'zero', value: 0x00 },
      { name: 'max_8bit', value: 0xFF },
      { name: 'mid_8bit', value: 0x7F },
      { name: 'power_of_2', value: 0x80 }
    ],
    addresses: [
      { name: 'start_internal_ram', value: 0x00 },
      { name: 'end_internal_ram', value: 0x7F },
      { name: 'start_sfr', value: 0x80 },
      { name: 'end_sfr', value: 0xFF },
      { name: 'max_16bit', value: 0xFFFF }
    ],
    immediates: [
      { name: 'zero', value: 0 },
      { name: 'one', value: 1 },
      { name: 'max_7bit', value: 127 },
      { name: 'min_8bit_signed', value: -128 },
      { name: 'max_8bit', value: 255 },
      { name: 'max_16bit', value: 65535 }
    ]
  };
}

/**
 * Generates comprehensive test cases for a specific instruction
 */
export function generateInstructionTestCases(
  mnemonic: Mnemonic,
  opcode: OpCode,
  operandPatterns: string[][]
): InstructionTestCase[] {
  const testCases: InstructionTestCase[] = [];
  const boundaryData = generateBoundaryTestData();
  
  // Basic functionality test
  testCases.push(
    testCase(`${mnemonic}_basic`, `Basic functionality test for ${mnemonic}`)
      .withInitialRegisters({ A: 0x55, R0: 0x33 })
      .withInstruction(opcode, [])
      .withExpectedCycles(INSTRUCTION_CYCLES_TABLE[opcode])
      .build()
  );
  
  // Boundary condition tests
  for (const boundaryReg of boundaryData.registers) {
    testCases.push(
      testCase(
        `${mnemonic}_boundary_${boundaryReg.name}`, 
        `Test ${mnemonic} with ${boundaryReg.name} value (${boundaryReg.value})`
      )
        .withInitialRegisters({ A: boundaryReg.value })
        .withInstruction(opcode, [])
        .build()
    );
  }
  
  return testCases;
}

// ============================================================================
// ASSERTION HELPERS
// ============================================================================

/**
 * Enhanced assertion functions for CPU state testing
 */
export class CPUStateAssertions {
  constructor(private actual: CPUState) {}

  /**
   * Assert register value matches expected
   */
  hasRegister(register: keyof (CoreRegisters & WorkingRegisters), expected: Register8): this {
    const actual = (this.actual.coreRegisters as any)[register] ?? 
                  (this.actual.workingRegisters as any)[register];
    
    if (actual !== expected) {
      throw new Error(
        `Register ${register} assertion failed: expected ${expected} (0x${expected.toString(16)}), ` +
        `got ${actual} (0x${actual.toString(16)})`
      );
    }
    return this;
  }

  /**
   * Assert flag value matches expected
   */
  hasFlag(flag: keyof ProgramStatusWord, expected: boolean): this {
    const actual = this.actual.psw[flag];
    if (actual !== expected) {
      throw new Error(`Flag ${flag} assertion failed: expected ${expected}, got ${actual}`);
    }
    return this;
  }

  /**
   * Assert memory value matches expected
   */
  hasMemory(address: MemoryAddress, expected: Register8): this {
    let actual: Register8 | undefined;
    
    if (address >= 0x00 && address <= 0x7F) {
      actual = this.actual.memory.internalRAM[address];
    } else if (address >= 0x80 && address <= 0xFF) {
      actual = this.actual.memory.specialFunctionRegisters.get(address);
    }
    
    if (actual !== expected) {
      throw new Error(
        `Memory[0x${address.toString(16)}] assertion failed: ` +
        `expected ${expected} (0x${expected.toString(16)}), got ${actual} (0x${(actual ?? 0).toString(16)})`
      );
    }
    return this;
  }

  /**
   * Assert PC value matches expected
   */
  hasPC(expected: Register16): this {
    if (this.actual.pc !== expected) {
      throw new Error(`PC assertion failed: expected 0x${expected.toString(16)}, got 0x${this.actual.pc.toString(16)}`);
    }
    return this;
  }

  /**
   * Assert cycle count matches expected
   */
  hasCycles(expected: number): this {
    if (this.actual.cycleCount !== expected) {
      throw new Error(`Cycle count assertion failed: expected ${expected}, got ${this.actual.cycleCount}`);
    }
    return this;
  }
}

/**
 * Create CPU state assertions helper
 */
export function assertCPUState(state: CPUState): CPUStateAssertions {
  return new CPUStateAssertions(state);
}

// ============================================================================
// RANDOM TEST DATA GENERATION
// ============================================================================

/**
 * Generate random valid register value
 */
export function randomRegister8(): Register8 {
  return Math.floor(Math.random() * 256);
}

/**
 * Generate random valid 16-bit value
 */
export function randomRegister16(): Register16 {
  return Math.floor(Math.random() * 65536);
}

/**
 * Generate random valid memory address
 */
export function randomMemoryAddress(region: 'internal' | 'sfr' | 'external' = 'internal'): MemoryAddress {
  switch (region) {
    case 'internal':
      return Math.floor(Math.random() * 128); // 0x00-0x7F
    case 'sfr':
      return 0x80 + Math.floor(Math.random() * 128); // 0x80-0xFF
    case 'external':
      return Math.floor(Math.random() * 65536); // 0x0000-0xFFFF
    default:
      return Math.floor(Math.random() * 256); // 0x00-0xFF
  }
}

/**
 * Generate random CPU state for fuzz testing
 */
export function randomCPUState(): CPUState {
  return createInitialCPUState({
    pc: randomRegister16(),
    psw: {
      CY: Math.random() > 0.5,
      AC: Math.random() > 0.5,
      F0: Math.random() > 0.5,
      RS1: Math.random() > 0.5,
      RS0: Math.random() > 0.5,
      OV: Math.random() > 0.5,
      F1: Math.random() > 0.5,
      P: Math.random() > 0.5
    },
    coreRegisters: {
      A: randomRegister8(),
      B: randomRegister8(),
      SP: randomRegister8(),
      DPL: randomRegister8(),
      DPH: randomRegister8()
    },
    workingRegisters: {
      R0: randomRegister8(),
      R1: randomRegister8(),
      R2: randomRegister8(),
      R3: randomRegister8(),
      R4: randomRegister8(),
      R5: randomRegister8(),
      R6: randomRegister8(),
      R7: randomRegister8(),
      bank: Math.floor(Math.random() * 4) as RegisterBank
    }
  });
}

// ============================================================================
// EXPORTS
// ============================================================================

export {
  TEST_TIMEOUT,
  PERFORMANCE_THRESHOLDS,
  ACCURACY_REQUIREMENTS
};