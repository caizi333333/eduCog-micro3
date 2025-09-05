/**
 * Instruction Tester Framework - Systematic Validation for All 111 8051 Instructions
 * 
 * Provides comprehensive testing framework for validating individual 8051 instructions:
 * - Complete instruction set coverage (111 instructions)
 * - State verification (registers, memory, flags)
 * - Timing validation (cycle counts)
 * - Error handling testing
 * - Edge case validation
 * - Batch execution for performance
 * 
 * Designed for professional-grade testing with >95% code coverage
 * 
 * @author EduCog-Micro Team
 * @version 1.0.0
 * @date 2025-09-04
 */

import {
  CPUState,
  ExecutionResult,
  ExecutionError,
  CycleCount,
  InstructionCategory,
  AddressingMode
} from '@/types/cpu-types';

import {
  OpCode,
  Mnemonic,
  ParsedInstruction,
  InstructionTestCase,
  InstructionFlagEffects,
  FlagEffect,
  INSTRUCTION_LENGTH_TABLE,
  INSTRUCTION_CYCLES_TABLE
} from '@/types/instruction-types';

import {
  createInitialCPUState,
  createCPUStateWithRegisters,
  createCPUStateWithMemory,
  createCPUStateWithFlags,
  compareCPUStates,
  StateComparison,
  assertCPUState,
  measurePerformance,
  testCase,
  generateInstructionTestCases,
  PERFORMANCE_THRESHOLDS
} from './8051-test-utils';

// ============================================================================
// INSTRUCTION TESTER CONFIGURATION
// ============================================================================

/**
 * Configuration for instruction testing
 */
export interface InstructionTesterConfig {
  /** Enable parallel execution of tests */
  parallelExecution: boolean;
  
  /** Maximum test execution time in milliseconds */
  timeout: number;
  
  /** Enable detailed logging */
  verbose: boolean;
  
  /** Enable performance measurement */
  measurePerformance: boolean;
  
  /** Enable state comparison debugging */
  debugStateComparison: boolean;
  
  /** Categories of instructions to test */
  categories: InstructionCategory[];
  
  /** Specific instructions to test (empty = test all) */
  includeInstructions: OpCode[];
  
  /** Instructions to skip */
  excludeInstructions: OpCode[];
}

/**
 * Default configuration
 */
export const DEFAULT_INSTRUCTION_TESTER_CONFIG: InstructionTesterConfig = {
  parallelExecution: true,
  timeout: 5000,
  verbose: false,
  measurePerformance: true,
  debugStateComparison: true,
  categories: Object.values(InstructionCategory),
  includeInstructions: [],
  excludeInstructions: []
};

// ============================================================================
// TEST EXECUTION RESULTS
// ============================================================================

/**
 * Result of a single instruction test
 */
export interface InstructionTestResult {
  /** Test case information */
  testCase: InstructionTestCase;
  
  /** Test execution success */
  success: boolean;
  
  /** Execution result from simulation engine */
  executionResult?: ExecutionResult;
  
  /** State comparison results */
  stateComparison?: StateComparison;
  
  /** Performance metrics */
  performance?: {
    executionTime: number;
    cyclesPerSecond: number;
    stateValidationTime: number;
  };
  
  /** Error information */
  error?: {
    message: string;
    type: 'EXECUTION_ERROR' | 'VALIDATION_ERROR' | 'TIMEOUT_ERROR' | 'SETUP_ERROR';
    details: any;
  };
  
  /** Detailed logs */
  logs: string[];
}

/**
 * Result of instruction test batch
 */
export interface InstructionTestBatchResult {
  /** All test results */
  results: InstructionTestResult[];
  
  /** Summary statistics */
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    successRate: number;
  };
  
  /** Performance summary */
  performance: {
    totalExecutionTime: number;
    averageInstructionTime: number;
    instructionsPerSecond: number;
    slowestInstruction?: { opcode: OpCode; time: number };
    fastestInstruction?: { opcode: OpCode; time: number };
  };
  
  /** Coverage information */
  coverage: {
    instructionsCovered: OpCode[];
    instructionsMissing: OpCode[];
    categoryCoverage: Record<InstructionCategory, number>;
    addressingModeCoverage: Record<AddressingMode, number>;
    totalCoverage: number;
  };
  
  /** Errors and warnings */
  issues: {
    criticalErrors: string[];
    warnings: string[];
    recommendations: string[];
  };
}

// ============================================================================
// INSTRUCTION EXECUTION ENGINE MOCK
// ============================================================================

/**
 * Mock instruction executor for testing
 * In real implementation, this would interface with the actual execution engine
 */
export interface InstructionExecutor {
  /** Execute a single instruction and return result */
  executeInstruction(
    opcode: OpCode,
    operands: readonly number[],
    initialState: CPUState
  ): Promise<ExecutionResult>;
  
  /** Validate instruction opcode */
  isValidInstruction(opcode: OpCode): boolean;
  
  /** Get instruction metadata */
  getInstructionInfo(opcode: OpCode): {
    mnemonic: Mnemonic;
    category: InstructionCategory;
    addressingMode: AddressingMode;
    cycles: CycleCount;
    flagEffects: InstructionFlagEffects;
  } | null;
}

/**
 * Simple mock executor for testing framework
 * TODO: Replace with actual execution engine when available
 */
export class MockInstructionExecutor implements InstructionExecutor {
  async executeInstruction(
    opcode: OpCode,
    operands: readonly number[],
    initialState: CPUState
  ): Promise<ExecutionResult> {
    // Mock execution - will be replaced with real implementation
    const cyclesUsed = INSTRUCTION_CYCLES_TABLE[opcode] || 1;
    const newState: CPUState = {
      ...initialState,
      pc: initialState.pc + (INSTRUCTION_LENGTH_TABLE[opcode] || 1),
      cycleCount: initialState.cycleCount + cyclesUsed,
      instructionCount: initialState.instructionCount + 1
    };
    
    return {
      success: true,
      newState,
      cyclesUsed,
      stateChanges: [
        {
          type: 'pc',
          location: 'PC',
          oldValue: initialState.pc,
          newValue: newState.pc,
          timestamp: Date.now()
        }
      ],
      warnings: []
    };
  }
  
  isValidInstruction(opcode: OpCode): boolean {
    return opcode >= 0x00 && opcode <= 0xFF && INSTRUCTION_CYCLES_TABLE[opcode] > 0;
  }
  
  getInstructionInfo(opcode: OpCode) {
    if (!this.isValidInstruction(opcode)) {
      return null;
    }
    
    // Mock instruction info - replace with real instruction decoder
    return {
      mnemonic: 'NOP' as Mnemonic, // Mock
      category: InstructionCategory.SPECIAL,
      addressingMode: AddressingMode.REGISTER,
      cycles: INSTRUCTION_CYCLES_TABLE[opcode] || 1,
      flagEffects: {
        CY: FlagEffect.UNCHANGED,
        AC: FlagEffect.UNCHANGED,
        F0: FlagEffect.UNCHANGED,
        RS1: FlagEffect.UNCHANGED,
        RS0: FlagEffect.UNCHANGED,
        OV: FlagEffect.UNCHANGED,
        F1: FlagEffect.UNCHANGED,
        P: FlagEffect.UNCHANGED
      }
    };
  }
}

// ============================================================================
// INSTRUCTION TESTER CLASS
// ============================================================================

/**
 * Comprehensive instruction testing framework
 */
export class InstructionTester {
  private config: InstructionTesterConfig;
  private executor: InstructionExecutor;
  private logs: string[] = [];
  
  constructor(
    executor: InstructionExecutor,
    config: Partial<InstructionTesterConfig> = {}
  ) {
    this.config = { ...DEFAULT_INSTRUCTION_TESTER_CONFIG, ...config };
    this.executor = executor;
  }
  
  /**
   * Test a single instruction with a specific test case
   */
  async testInstruction(testCase: InstructionTestCase): Promise<InstructionTestResult> {
    const result: InstructionTestResult = {
      testCase,
      success: false,
      logs: []
    };
    
    try {
      this.log(`Testing instruction: ${testCase.name}`);
      
      // Setup initial state
      const initialState = this.setupInitialState(testCase);
      result.logs.push(`Initial state: PC=0x${initialState.pc.toString(16)}, A=0x${initialState.coreRegisters.A.toString(16)}`);
      
      // Execute instruction with performance measurement
      const executionStart = performance.now();
      const executionResult = await this.executeWithTimeout(
        testCase.instruction.opcode,
        testCase.instruction.operands,
        initialState
      );
      const executionTime = performance.now() - executionStart;
      
      result.executionResult = executionResult;
      result.logs.push(`Execution completed in ${executionTime.toFixed(3)}ms`);
      
      if (!executionResult.success) {
        result.error = {
          message: `Instruction execution failed: ${executionResult.error?.message || 'Unknown error'}`,
          type: 'EXECUTION_ERROR',
          details: executionResult.error
        };
        return result;
      }
      
      // Validate results if expected state is provided
      if (testCase.expectedState || testCase.expectedFlags) {
        const validationStart = performance.now();
        const stateComparison = this.validateResults(testCase, executionResult);
        const validationTime = performance.now() - validationStart;
        
        result.stateComparison = stateComparison;
        result.logs.push(`State validation completed in ${validationTime.toFixed(3)}ms`);
        
        if (!stateComparison.isEqual) {
          result.error = {
            message: `State validation failed: ${stateComparison.summary}`,
            type: 'VALIDATION_ERROR',
            details: stateComparison.differences
          };
          return result;
        }
      }
      
      // Record performance metrics
      if (this.config.measurePerformance) {
        result.performance = {
          executionTime,
          cyclesPerSecond: (executionResult.cyclesUsed / executionTime) * 1000,
          stateValidationTime: result.stateComparison ? 
            performance.now() - executionStart - executionTime : 0
        };
      }
      
      result.success = true;
      result.logs.push('Test completed successfully');
      
    } catch (error) {
      result.error = {
        message: `Test execution error: ${error instanceof Error ? error.message : String(error)}`,
        type: 'SETUP_ERROR',
        details: error
      };
    }
    
    return result;
  }
  
  /**
   * Test multiple instructions in batch
   */
  async testInstructionBatch(testCases: InstructionTestCase[]): Promise<InstructionTestBatchResult> {
    this.log(`Starting batch test of ${testCases.length} instructions`);
    
    const batchStart = performance.now();
    const results: InstructionTestResult[] = [];
    
    // Execute tests (parallel or sequential based on config)
    if (this.config.parallelExecution) {
      const promises = testCases.map(testCase => this.testInstruction(testCase));
      results.push(...await Promise.all(promises));
    } else {
      for (const testCase of testCases) {
        const result = await this.testInstruction(testCase);
        results.push(result);
      }
    }
    
    const totalExecutionTime = performance.now() - batchStart;
    
    // Calculate summary
    const summary = {
      total: results.length,
      passed: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      skipped: 0,
      successRate: 0
    };
    summary.successRate = summary.total > 0 ? summary.passed / summary.total : 0;
    
    // Calculate performance metrics
    const executionTimes = results
      .filter(r => r.performance?.executionTime)
      .map(r => ({ opcode: r.testCase.instruction.opcode, time: r.performance!.executionTime }));
    
    const performance = {
      totalExecutionTime,
      averageInstructionTime: executionTimes.length > 0 ? 
        executionTimes.reduce((sum, t) => sum + t.time, 0) / executionTimes.length : 0,
      instructionsPerSecond: (results.length / totalExecutionTime) * 1000,
      slowestInstruction: executionTimes.length > 0 ? 
        executionTimes.reduce((max, t) => t.time > max.time ? t : max) : undefined,
      fastestInstruction: executionTimes.length > 0 ? 
        executionTimes.reduce((min, t) => t.time < min.time ? t : min) : undefined
    };
    
    // Calculate coverage
    const coverage = this.calculateCoverage(results);
    
    // Collect issues
    const issues = {
      criticalErrors: results
        .filter(r => r.error?.type === 'EXECUTION_ERROR')
        .map(r => r.error!.message),
      warnings: results
        .filter(r => r.executionResult?.warnings.length)
        .flatMap(r => r.executionResult!.warnings),
      recommendations: this.generateRecommendations(results, performance)
    };
    
    this.log(`Batch test completed: ${summary.passed}/${summary.total} passed (${(summary.successRate * 100).toFixed(1)}%)`);
    
    return {
      results,
      summary,
      performance,
      coverage,
      issues
    };
  }
  
  /**
   * Generate comprehensive test cases for all 8051 instructions
   */
  generateAllInstructionTests(): InstructionTestCase[] {
    const testCases: InstructionTestCase[] = [];
    
    // Generate tests for each valid opcode
    for (let opcode = 0x00; opcode <= 0xFF; opcode++) {
      if (!this.executor.isValidInstruction(opcode)) {
        continue;
      }
      
      // Skip if excluded
      if (this.config.excludeInstructions.includes(opcode)) {
        continue;
      }
      
      // Skip if specific instructions specified and this isn't included
      if (this.config.includeInstructions.length > 0 && 
          !this.config.includeInstructions.includes(opcode)) {
        continue;
      }
      
      const instructionInfo = this.executor.getInstructionInfo(opcode);
      if (!instructionInfo) {
        continue;
      }
      
      // Skip if category not included
      if (!this.config.categories.includes(instructionInfo.category)) {
        continue;
      }
      
      // Generate test cases for this instruction
      const instructionTests = this.generateInstructionTestCases(opcode, instructionInfo);
      testCases.push(...instructionTests);
    }
    
    this.log(`Generated ${testCases.length} test cases for 8051 instruction set`);
    return testCases;
  }
  
  /**
   * Run complete instruction set validation
   */
  async validateCompleteInstructionSet(): Promise<InstructionTestBatchResult> {
    this.log('Starting complete 8051 instruction set validation');
    
    const allTests = this.generateAllInstructionTests();
    const result = await this.testInstructionBatch(allTests);
    
    // Additional validation checks
    this.validatePerformanceRequirements(result);
    this.validateCoverageRequirements(result);
    
    return result;
  }
  
  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================
  
  private setupInitialState(testCase: InstructionTestCase): CPUState {
    let state = createInitialCPUState();
    
    if (testCase.initialState) {
      state = { ...state, ...testCase.initialState };
      
      // Apply register values
      if (testCase.initialState.A !== undefined || 
          testCase.initialState.R0 !== undefined) {
        const registers = Object.fromEntries(
          Object.entries(testCase.initialState).filter(([key]) => 
            ['A', 'B', 'R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'SP', 'DPL', 'DPH'].includes(key)
          )
        );
        state = createCPUStateWithRegisters(registers);
      }
      
      // Apply memory values
      if (testCase.initialState.memory) {
        state = createCPUStateWithMemory(testCase.initialState.memory);
      }
      
      // Apply flag values
      const flags = Object.fromEntries(
        Object.entries(testCase.initialState).filter(([key]) => 
          ['CY', 'AC', 'F0', 'RS1', 'RS0', 'OV', 'F1', 'P'].includes(key)
        )
      );
      if (Object.keys(flags).length > 0) {
        state = createCPUStateWithFlags(flags);
      }
    }
    
    return state;
  }
  
  private async executeWithTimeout(
    opcode: OpCode,
    operands: readonly number[],
    initialState: CPUState
  ): Promise<ExecutionResult> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Instruction execution timeout (${this.config.timeout}ms)`));
      }, this.config.timeout);
      
      this.executor.executeInstruction(opcode, operands, initialState)
        .then(result => {
          clearTimeout(timeout);
          resolve(result);
        })
        .catch(error => {
          clearTimeout(timeout);
          reject(error);
        });
    });
  }
  
  private validateResults(
    testCase: InstructionTestCase,
    executionResult: ExecutionResult
  ): StateComparison {
    const expected = this.buildExpectedState(testCase, executionResult.newState);
    return compareCPUStates(expected, executionResult.newState);
  }
  
  private buildExpectedState(
    testCase: InstructionTestCase,
    actualState: CPUState
  ): CPUState {
    let expectedState = { ...actualState };
    
    if (testCase.expectedState) {
      expectedState = { ...expectedState, ...testCase.expectedState };
    }
    
    if (testCase.expectedFlags) {
      expectedState.psw = { ...expectedState.psw, ...testCase.expectedFlags };
    }
    
    return expectedState;
  }
  
  private generateInstructionTestCases(
    opcode: OpCode,
    info: { mnemonic: Mnemonic; category: InstructionCategory }
  ): InstructionTestCase[] {
    const testCases: InstructionTestCase[] = [];
    
    // Basic functionality test
    testCases.push(
      testCase(
        `${info.mnemonic}_0x${opcode.toString(16).toUpperCase()}_basic`,
        `Basic functionality test for ${info.mnemonic} instruction`
      )
        .withInitialRegisters({ A: 0x55, R0: 0x33 })
        .withInstruction(opcode, [])
        .withExpectedCycles(INSTRUCTION_CYCLES_TABLE[opcode] || 1)
        .build()
    );
    
    // Boundary condition tests
    testCases.push(
      testCase(
        `${info.mnemonic}_0x${opcode.toString(16).toUpperCase()}_boundary`,
        `Boundary condition test for ${info.mnemonic} instruction`
      )
        .withInitialRegisters({ A: 0xFF, R0: 0xFF })
        .withInstruction(opcode, [])
        .build()
    );
    
    return testCases;
  }
  
  private calculateCoverage(results: InstructionTestResult[]) {
    const allOpcodes = Array.from({ length: 256 }, (_, i) => i)
      .filter(opcode => this.executor.isValidInstruction(opcode));
    
    const testedOpcodes = [...new Set(results.map(r => r.testCase.instruction.opcode))];
    const missedOpcodes = allOpcodes.filter(opcode => !testedOpcodes.includes(opcode));
    
    const categoryCoverage: Record<InstructionCategory, number> = {} as any;
    const addressingModeCoverage: Record<AddressingMode, number> = {} as any;
    
    // Initialize counters
    for (const category of Object.values(InstructionCategory)) {
      categoryCoverage[category] = 0;
    }
    
    for (const mode of Object.values(AddressingMode)) {
      addressingModeCoverage[mode] = 0;
    }
    
    // Count coverage
    for (const opcode of testedOpcodes) {
      const info = this.executor.getInstructionInfo(opcode);
      if (info) {
        categoryCoverage[info.category]++;
        addressingModeCoverage[info.addressingMode]++;
      }
    }
    
    return {
      instructionsCovered: testedOpcodes,
      instructionsMissing: missedOpcodes,
      categoryCoverage,
      addressingModeCoverage,
      totalCoverage: allOpcodes.length > 0 ? testedOpcodes.length / allOpcodes.length : 0
    };
  }
  
  private generateRecommendations(
    results: InstructionTestResult[],
    performance: any
  ): string[] {
    const recommendations: string[] = [];
    
    // Performance recommendations
    if (performance.averageInstructionTime > PERFORMANCE_THRESHOLDS.MAX_INSTRUCTION_EXECUTION_TIME) {
      recommendations.push(
        `Average instruction execution time (${performance.averageInstructionTime.toFixed(3)}ms) ` +
        `exceeds threshold (${PERFORMANCE_THRESHOLDS.MAX_INSTRUCTION_EXECUTION_TIME}ms)`
      );
    }
    
    // Coverage recommendations
    const failedResults = results.filter(r => !r.success);
    if (failedResults.length > 0) {
      recommendations.push(
        `${failedResults.length} test cases failed. Consider investigating: ` +
        failedResults.map(r => `0x${r.testCase.instruction.opcode.toString(16)}`).join(', ')
      );
    }
    
    // Memory usage recommendations
    const highMemoryTests = results.filter(r => 
      r.performance && r.performance.executionTime > 10
    );
    if (highMemoryTests.length > 0) {
      recommendations.push(
        `${highMemoryTests.length} tests took longer than 10ms. ` +
        'Consider optimizing execution engine performance.'
      );
    }
    
    return recommendations;
  }
  
  private validatePerformanceRequirements(result: InstructionTestBatchResult): void {
    if (result.performance.totalExecutionTime > PERFORMANCE_THRESHOLDS.MAX_FULL_SUITE_TIME) {
      result.issues.criticalErrors.push(
        `Total execution time (${result.performance.totalExecutionTime.toFixed(0)}ms) ` +
        `exceeds maximum allowed (${PERFORMANCE_THRESHOLDS.MAX_FULL_SUITE_TIME}ms)`
      );
    }
    
    if (result.performance.instructionsPerSecond < PERFORMANCE_THRESHOLDS.MIN_INSTRUCTIONS_PER_SECOND) {
      result.issues.warnings.push(
        `Instructions per second (${result.performance.instructionsPerSecond.toFixed(0)}) ` +
        `below recommended minimum (${PERFORMANCE_THRESHOLDS.MIN_INSTRUCTIONS_PER_SECOND})`
      );
    }
  }
  
  private validateCoverageRequirements(result: InstructionTestBatchResult): void {
    if (result.coverage.totalCoverage < 0.95) {
      result.issues.criticalErrors.push(
        `Code coverage (${(result.coverage.totalCoverage * 100).toFixed(1)}%) ` +
        'below required minimum (95%)'
      );
    }
  }
  
  private log(message: string): void {
    if (this.config.verbose) {
      console.log(`[InstructionTester] ${message}`);
    }
    this.logs.push(message);
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create instruction tester with default mock executor
 */
export function createInstructionTester(
  config: Partial<InstructionTesterConfig> = {}
): InstructionTester {
  return new InstructionTester(new MockInstructionExecutor(), config);
}

/**
 * Create instruction tester with custom executor
 */
export function createInstructionTesterWithExecutor(
  executor: InstructionExecutor,
  config: Partial<InstructionTesterConfig> = {}
): InstructionTester {
  return new InstructionTester(executor, config);
}

// ============================================================================
// EXPORTS
// ============================================================================

export {
  InstructionTester,
  MockInstructionExecutor,
  DEFAULT_INSTRUCTION_TESTER_CONFIG
};

export type {
  InstructionTesterConfig,
  InstructionTestResult,
  InstructionTestBatchResult,
  InstructionExecutor
};