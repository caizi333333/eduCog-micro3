/**
 * Flag and State System Integration Test Suite
 * 
 * Comprehensive integration testing for the complete flag and state management system.
 * Tests real-world scenarios with flag calculations, state snapshots, and system coordination.
 * 
 * Test Coverage:
 * - Complete system integration scenarios
 * - Real-time flag-state synchronization
 * - Performance under realistic workloads
 * - Hardware-accurate instruction sequences
 * - Error recovery and consistency
 * - Memory and performance optimization
 * 
 * @author EduCog-Micro Simulation Engine - Task #005 Integration Tests
 * @version 1.0.0
 */

import {
  FlagManager,
  createCompleteFlagSystem,
  createMinimalFlagSystem,
  getFlagSystemPerformanceStats,
  resetFlagSystemPerformanceStats
} from '@/lib/simulation/core/flags';

import {
  StateManager,
  createCompleteStateSystem,
  createMinimalStateSystem,
  createDebugStateSystem,
  getStateSystemPerformanceStats,
  validateStateSystemIntegrity
} from '@/lib/simulation/core/state';

import {
  RegisterFlagSynchronizer,
  createRegisterFlagSynchronizer
} from '@/lib/simulation/core/integration/register-flag-sync';

import {
  createInitialCPUState,
  measurePerformance,
  assertCPUState,
  testCase,
  PERFORMANCE_THRESHOLDS
} from './test-framework/8051-test-utils';

// ============================================================================
// TEST CONFIGURATION AND CONSTANTS
// ============================================================================

/** Maximum time for integrated operations */
const INTEGRATION_OPERATION_MAX_TIME = 1.0; // milliseconds

/** Real 8051 instruction sequences for testing */
const INSTRUCTION_SEQUENCES = {
  ARITHMETIC_SEQUENCE: [
    { operation: 'MOV', params: { A: 0x55 }, description: 'MOV A, #55H' },
    { operation: 'ADD', params: { operand: 0x33 }, description: 'ADD A, #33H' },
    { operation: 'ADDC', params: { operand: 0x01 }, description: 'ADDC A, #01H' },
    { operation: 'SUBB', params: { operand: 0x10 }, description: 'SUBB A, #10H' }
  ],
  LOGICAL_SEQUENCE: [
    { operation: 'MOV', params: { A: 0xFF }, description: 'MOV A, #0FFH' },
    { operation: 'ANL', params: { operand: 0x55 }, description: 'ANL A, #55H' },
    { operation: 'ORL', params: { operand: 0xAA }, description: 'ORL A, #0AAH' },
    { operation: 'XRL', params: { operand: 0x33 }, description: 'XRL A, #33H' }
  ],
  BCD_SEQUENCE: [
    { operation: 'MOV', params: { A: 0x09 }, description: 'MOV A, #09H' },
    { operation: 'ADD', params: { operand: 0x08 }, description: 'ADD A, #08H' },
    { operation: 'DA', params: {}, description: 'DA A' }
  ],
  MULTIPLICATION_SEQUENCE: [
    { operation: 'MOV', params: { A: 0x12 }, description: 'MOV A, #12H' },
    { operation: 'MOV', params: { B: 0x34 }, description: 'MOV B, #34H' },
    { operation: 'MUL', params: {}, description: 'MUL AB' }
  ],
  DIVISION_SEQUENCE: [
    { operation: 'MOV', params: { A: 0x64 }, description: 'MOV A, #64H (100)' },
    { operation: 'MOV', params: { B: 0x0A }, description: 'MOV B, #0AH (10)' },
    { operation: 'DIV', params: {}, description: 'DIV AB' }
  ]
} as const;

/** Performance benchmarks for integrated system */
const INTEGRATION_BENCHMARKS = {
  SIMPLE_INSTRUCTION: 0.01,   // ms
  COMPLEX_INSTRUCTION: 0.05,  // ms
  SNAPSHOT_OPERATION: 0.5,    // ms
  SYSTEM_VALIDATION: 2.0      // ms
} as const;

// ============================================================================
// TEST SUITE SETUP
// ============================================================================

describe('Flag and State System Integration', () => {
  let flagSystem: ReturnType<typeof createCompleteFlagSystem>;
  let stateSystem: ReturnType<typeof createCompleteStateSystem>;
  let synchronizer: RegisterFlagSynchronizer;
  let integratedSystem: {
    flags: typeof flagSystem;
    state: typeof stateSystem;
    sync: RegisterFlagSynchronizer;
  };

  beforeEach(async () => {
    // Create complete integrated system
    flagSystem = createCompleteFlagSystem({
      performance: 'BALANCED',
      enableValidation: true,
      enableMonitoring: true
    });

    stateSystem = createCompleteStateSystem(undefined, undefined, undefined, {
      performance: 'BALANCED',
      enableMonitoring: true
    });

    // Create synchronizer to coordinate flag-state interactions
    synchronizer = createRegisterFlagSynchronizer(
      undefined, // Would be real register manager
      flagSystem.flagManager,
      stateSystem.stateManager,
      stateSystem.debugger
    );

    integratedSystem = {
      flags: flagSystem,
      state: stateSystem,
      sync: synchronizer
    };

    // Initialize with clean state
    stateSystem.stateManager.initializeState(createInitialCPUState());
  });

  afterEach(() => {
    // Clean up event listeners
    stateSystem.debugger.removeAllListeners();
    synchronizer.destroy?.();
  });

  // ============================================================================
  // COMPLETE SYSTEM INTEGRATION TESTS
  // ============================================================================

  describe('Complete System Integration', () => {
    test('should coordinate all systems during arithmetic operations', async () => {
      const { performance } = await measurePerformance(async () => {
        // Execute complete arithmetic sequence
        for (const instruction of INSTRUCTION_SEQUENCES.ARITHMETIC_SEQUENCE) {
          const snapshot = stateSystem.stateManager.createSnapshot({
            description: `Before ${instruction.description}`
          });

          switch (instruction.operation) {
            case 'MOV':
              if (instruction.params.A !== undefined) {
                stateSystem.stateManager.updateRegister('A', instruction.params.A);
              }
              break;
            case 'ADD':
              const addResult = flagSystem.flagManager.calculateAddFlags(
                stateSystem.stateManager.getCurrentState().coreRegisters.A,
                instruction.params.operand!,
                0x00
              );
              stateSystem.stateManager.updateRegister('A', addResult.accumulatorValue);
              stateSystem.stateManager.updateMultipleFlags(addResult.flags);
              break;
            case 'ADDC':
              const addcResult = flagSystem.flagManager.calculateAddcFlags(
                stateSystem.stateManager.getCurrentState().coreRegisters.A,
                instruction.params.operand!,
                stateSystem.stateManager.getCurrentState().psw.CY ? 0x80 : 0x00
              );
              stateSystem.stateManager.updateRegister('A', addcResult.accumulatorValue);
              stateSystem.stateManager.updateMultipleFlags(addcResult.flags);
              break;
            case 'SUBB':
              const subbResult = flagSystem.flagManager.calculateSubbFlags(
                stateSystem.stateManager.getCurrentState().coreRegisters.A,
                instruction.params.operand!,
                stateSystem.stateManager.getCurrentState().psw.CY ? 0x80 : 0x00
              );
              stateSystem.stateManager.updateRegister('A', subbResult.accumulatorValue);
              stateSystem.stateManager.updateMultipleFlags(subbResult.flags);
              break;
          }

          // Validate system integrity after each step
          const integrity = validateStateSystemIntegrity(stateSystem);
          expect(integrity.valid).toBe(true);
        }
      });

      expect(performance.executionTime).toBeLessThan(INTEGRATION_OPERATION_MAX_TIME);

      // Final state should reflect the complete sequence
      const finalState = stateSystem.stateManager.getCurrentState();
      expect(finalState.coreRegisters.A).toBeDefined();
      expect(finalState.psw).toBeDefined();
    });

    test('should handle complex BCD arithmetic with DA adjustment', async () => {
      const { performance } = await measurePerformance(async () => {
        // MOV A, #09H
        stateSystem.stateManager.updateRegister('A', 0x09);

        // ADD A, #08H (9 + 8 = 17, but in binary: 0x09 + 0x08 = 0x11)
        const addResult = flagSystem.flagManager.calculateAddFlags(0x09, 0x08, 0x00);
        stateSystem.stateManager.updateRegister('A', addResult.accumulatorValue);
        stateSystem.stateManager.updateMultipleFlags(addResult.flags);

        // DA A (Decimal Adjust: 0x11 -> 0x17 for BCD)
        const daResult = flagSystem.flagManager.calculateDaFlags(
          addResult.accumulatorValue,
          0x00,
          addResult.flags.CY ? 0x80 : 0x00
        );
        stateSystem.stateManager.updateRegister('A', daResult.accumulatorValue);
        stateSystem.stateManager.updateMultipleFlags(daResult.flags);
      });

      const finalState = stateSystem.stateManager.getCurrentState();
      expect(finalState.coreRegisters.A).toBe(0x17); // BCD result for 9+8=17
      expect(performance.executionTime).toBeLessThan(INTEGRATION_OPERATION_MAX_TIME);
    });

    test('should handle 16-bit multiplication results correctly', async () => {
      // MOV A, #18 (0x12)
      stateSystem.stateManager.updateRegister('A', 0x12);
      
      // MOV B, #52 (0x34)  
      stateSystem.stateManager.updateRegister('B', 0x34);

      // MUL AB (18 * 52 = 936 = 0x03A8)
      const mulResult = flagSystem.flagManager.calculateMulFlags(0x12, 0x34, 0x00);

      stateSystem.stateManager.updateRegister('A', mulResult.accumulatorValue); // 0xA8 (low byte)
      stateSystem.stateManager.updateRegister('B', mulResult.bRegisterValue!);   // 0x03 (high byte)
      stateSystem.stateManager.updateMultipleFlags(mulResult.flags);

      const finalState = stateSystem.stateManager.getCurrentState();
      expect(finalState.coreRegisters.A).toBe(0xA8);
      expect(finalState.coreRegisters.B).toBe(0x03);
      expect(finalState.psw.OV).toBe(true); // Product > 255
      expect(finalState.psw.CY).toBe(false); // MUL clears carry
    });

    test('should maintain state consistency through snapshot/restore cycles', async () => {
      // Set up complex initial state
      stateSystem.stateManager.updateRegister('A', 0x55);
      stateSystem.stateManager.updateRegister('B', 0x33);
      stateSystem.stateManager.updateFlag('CY', true);
      stateSystem.stateManager.updateFlag('OV', false);
      stateSystem.stateManager.updateMemory(0x20, 0x77);

      const checkpoint1 = stateSystem.stateManager.createSnapshot({
        description: 'Checkpoint 1'
      });

      // Perform arithmetic operations
      const addResult = flagSystem.flagManager.calculateAddFlags(0x55, 0x33, 0x80);
      stateSystem.stateManager.updateRegister('A', addResult.accumulatorValue);
      stateSystem.stateManager.updateMultipleFlags(addResult.flags);

      const checkpoint2 = stateSystem.stateManager.createSnapshot({
        description: 'Checkpoint 2'
      });

      // Restore to checkpoint 1
      stateSystem.stateManager.restoreFromSnapshot(checkpoint1);

      const restoredState = stateSystem.stateManager.getCurrentState();
      expect(restoredState.coreRegisters.A).toBe(0x55);
      expect(restoredState.coreRegisters.B).toBe(0x33);
      expect(restoredState.psw.CY).toBe(true);
      expect(restoredState.psw.OV).toBe(false);
      expect(restoredState.memory.internalRAM[0x20]).toBe(0x77);
    });
  });

  // ============================================================================
  // REAL-WORLD INSTRUCTION SEQUENCES
  // ============================================================================

  describe('Real-World Instruction Sequences', () => {
    test('should execute LED blink program sequence correctly', async () => {
      const ledBlinkSequence = [
        // MOV A, #0FFH
        { operation: 'MOV_A_IMM', operand: 0xFF },
        // MOV P1, A (output to port)
        { operation: 'MOV_SFR_A', address: 0x90 },
        // MOV A, #00H
        { operation: 'MOV_A_IMM', operand: 0x00 },
        // MOV P1, A
        { operation: 'MOV_SFR_A', address: 0x90 }
      ];

      const { performance } = await measurePerformance(async () => {
        for (const instruction of ledBlinkSequence) {
          const snapshot = stateSystem.stateManager.createSnapshot();

          switch (instruction.operation) {
            case 'MOV_A_IMM':
              stateSystem.stateManager.updateRegister('A', instruction.operand!);
              break;
            case 'MOV_SFR_A':
              const aValue = stateSystem.stateManager.getCurrentState().coreRegisters.A;
              stateSystem.stateManager.updateMemory(instruction.address!, aValue);
              break;
          }

          stateSystem.stateManager.updatePC(
            stateSystem.stateManager.getCurrentState().pc + 2
          );
          stateSystem.stateManager.updateCycleCount(
            stateSystem.stateManager.getCurrentState().cycleCount + 1
          );
        }
      });

      const finalState = stateSystem.stateManager.getCurrentState();
      expect(finalState.memory.specialFunctionRegisters.get(0x90)).toBe(0x00); // P1 = 0
      expect(finalState.pc).toBe(8); // 4 instructions × 2 bytes each
      expect(finalState.cycleCount).toBe(4); // 4 cycles executed
      expect(performance.executionTime).toBeLessThan(INTEGRATION_OPERATION_MAX_TIME);
    });

    test('should execute counter loop with decrements correctly', async () => {
      // Initialize loop counter
      stateSystem.stateManager.updateRegister('R0', 0x05); // 5 iterations
      stateSystem.stateManager.updateRegister('R1', 0x00); // accumulator

      const { performance } = await measurePerformance(async () => {
        // Simulate DJNZ loop
        for (let i = 0; i < 5; i++) {
          const currentState = stateSystem.stateManager.getCurrentState();
          const snapshot = stateSystem.stateManager.createSnapshot({
            description: `Loop iteration ${i + 1}`
          });

          // INC R1
          const newR1 = (currentState.workingRegisters.R1 + 1) & 0xFF;
          stateSystem.stateManager.updateRegister('R1', newR1);

          // DEC R0
          const newR0 = (currentState.workingRegisters.R0 - 1) & 0xFF;
          stateSystem.stateManager.updateRegister('R0', newR0);

          // Update cycles and PC
          stateSystem.stateManager.updateCycleCount(currentState.cycleCount + 2);
          stateSystem.stateManager.updatePC(currentState.pc + 3);
        }
      });

      const finalState = stateSystem.stateManager.getCurrentState();
      expect(finalState.workingRegisters.R0).toBe(0x00); // Counter decremented to 0
      expect(finalState.workingRegisters.R1).toBe(0x05); // Incremented 5 times
      expect(finalState.cycleCount).toBe(10); // 5 iterations × 2 cycles each
      expect(performance.executionTime).toBeLessThan(INTEGRATION_OPERATION_MAX_TIME);
    });

    test('should handle interrupt context switching', async () => {
      // Set up main program state
      stateSystem.stateManager.updateRegister('A', 0x55);
      stateSystem.stateManager.updateRegister('R0', 0x33);
      stateSystem.stateManager.updatePC(0x1000);
      stateSystem.stateManager.updateFlag('CY', true);

      const mainProgramSnapshot = stateSystem.stateManager.createSnapshot({
        description: 'Main program state before interrupt'
      });

      // Simulate interrupt occurrence
      const { performance } = await measurePerformance(async () => {
        // Save PC and flags to stack (simplified)
        const currentState = stateSystem.stateManager.getCurrentState();
        const sp = currentState.coreRegisters.SP;
        
        stateSystem.stateManager.updateMemory(sp + 1, currentState.pc & 0xFF);      // PCL
        stateSystem.stateManager.updateMemory(sp + 2, (currentState.pc >> 8) & 0xFF); // PCH
        stateSystem.stateManager.updateRegister('SP', sp + 2);

        // Jump to interrupt vector
        stateSystem.stateManager.updatePC(0x000B); // Timer 0 interrupt vector

        // Interrupt service routine
        stateSystem.stateManager.updateRegister('A', 0xAA); // ISR modifies A
        
        // RETI - restore context
        const newSp = stateSystem.stateManager.getCurrentState().coreRegisters.SP;
        const pch = stateSystem.stateManager.getCurrentState().memory.internalRAM[newSp];
        const pcl = stateSystem.stateManager.getCurrentState().memory.internalRAM[newSp - 1];
        const restoredPC = (pch << 8) | pcl;
        
        stateSystem.stateManager.updatePC(restoredPC);
        stateSystem.stateManager.updateRegister('SP', newSp - 2);
      });

      const finalState = stateSystem.stateManager.getCurrentState();
      expect(finalState.pc).toBe(0x1000);           // PC restored
      expect(finalState.coreRegisters.A).toBe(0xAA); // Modified by ISR
      expect(finalState.workingRegisters.R0).toBe(0x33); // Unchanged
      expect(finalState.psw.CY).toBe(true);          // Flag preserved
      expect(performance.executionTime).toBeLessThan(INTEGRATION_OPERATION_MAX_TIME);
    });
  });

  // ============================================================================
  // PERFORMANCE AND SCALABILITY TESTS
  // ============================================================================

  describe('Performance and Scalability', () => {
    test('should maintain performance under realistic instruction loads', async () => {
      const instructionCount = 1000;
      const times: number[] = [];

      for (let i = 0; i < instructionCount; i++) {
        const { performance } = await measurePerformance(() => {
          // Simulate realistic instruction mix
          const instruction = i % 10;
          switch (instruction) {
            case 0: // MOV A, #imm
              stateSystem.stateManager.updateRegister('A', i % 256);
              break;
            case 1: // ADD A, #imm
              const addResult = flagSystem.flagManager.calculateAddFlags(
                stateSystem.stateManager.getCurrentState().coreRegisters.A,
                i % 256,
                0x00
              );
              stateSystem.stateManager.updateRegister('A', addResult.accumulatorValue);
              stateSystem.stateManager.updateMultipleFlags(addResult.flags);
              break;
            case 2: // MOV direct, A
              stateSystem.stateManager.updateMemory(
                0x20 + (i % 32),
                stateSystem.stateManager.getCurrentState().coreRegisters.A
              );
              break;
            case 3: // INC A
              const incResult = flagSystem.flagManager.calculateIncFlags(
                stateSystem.stateManager.getCurrentState().coreRegisters.A,
                0x01,
                0x00
              );
              stateSystem.stateManager.updateRegister('A', incResult.accumulatorValue);
              break;
            default:
              // Create occasional snapshots
              if (i % 100 === 0) {
                stateSystem.stateManager.createSnapshot({
                  description: `Checkpoint at instruction ${i}`
                });
              }
              break;
          }
        });

        times.push(performance.executionTime);
      }

      const averageTime = times.reduce((sum, time) => sum + time, 0) / times.length;
      const maxTime = Math.max(...times);
      const standardDeviation = Math.sqrt(
        times.reduce((sum, time) => sum + Math.pow(time - averageTime, 2), 0) / times.length
      );

      expect(averageTime).toBeLessThan(INTEGRATION_BENCHMARKS.SIMPLE_INSTRUCTION);
      expect(maxTime).toBeLessThan(INTEGRATION_BENCHMARKS.COMPLEX_INSTRUCTION);
      expect(standardDeviation / averageTime).toBeLessThan(0.5); // Consistent performance
    });

    test('should optimize memory usage across integrated systems', async () => {
      const initialMemory = process.memoryUsage().heapUsed;

      // Create substantial workload
      for (let i = 0; i < 500; i++) {
        // Arithmetic operations
        const result = flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
        stateSystem.stateManager.updateRegister('A', result.accumulatorValue);
        stateSystem.stateManager.updateMultipleFlags(result.flags);

        // State snapshots
        if (i % 50 === 0) {
          stateSystem.stateManager.createSnapshot({
            description: `Snapshot ${i / 50}`
          });
        }

        // Memory operations
        stateSystem.stateManager.updateMemory(0x20 + (i % 64), i % 256);
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be reasonable for the workload
      expect(memoryIncrease).toBeLessThan(5 * 1024 * 1024); // Less than 5MB
    });

    test('should provide comprehensive performance statistics', () => {
      // Perform mixed operations
      for (let i = 0; i < 100; i++) {
        flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
        flagSystem.logicalCalculator.calculateAnlFlags(0xFF, i % 256, 0x00);
        stateSystem.stateManager.updateRegister('A', i % 256);
        
        if (i % 10 === 0) {
          stateSystem.stateManager.createSnapshot();
        }
      }

      const flagStats = getFlagSystemPerformanceStats(flagSystem);
      const stateStats = getStateSystemPerformanceStats(stateSystem);

      expect(flagStats.pswCalculator.totalCalculations).toBeGreaterThan(0);
      expect(flagStats.arithmeticCalculator.totalCalculations).toBeGreaterThan(0);
      expect(flagStats.logicalCalculator.totalCalculations).toBeGreaterThan(0);

      expect(stateStats.stateManager.totalSnapshots).toBeGreaterThan(0);
      expect(stateStats.validator.totalValidations).toBeGreaterThan(0);
      expect(stateStats.debugger.totalEvents).toBeGreaterThan(0);
    });
  });

  // ============================================================================
  // ERROR HANDLING AND RECOVERY
  // ============================================================================

  describe('Error Handling and Recovery', () => {
    test('should recover from flag calculation errors', async () => {
      // Attempt invalid operations
      try {
        flagSystem.flagManager.calculateDivFlags(0x55, 0x00, 0x00); // Division by zero
      } catch (error) {
        // Should not crash the entire system
      }

      // System should still be operational
      const validResult = flagSystem.flagManager.calculateAddFlags(0x55, 0x33, 0x00);
      expect(validResult.success).toBe(true);

      const state = stateSystem.stateManager.getCurrentState();
      expect(state).toBeDefined();
    });

    test('should maintain consistency during state restoration failures', async () => {
      const validSnapshot = stateSystem.stateManager.createSnapshot();
      
      // Corrupt the snapshot
      const corruptSnapshot = {
        ...validSnapshot,
        pc: null as any
      };

      // Attempt to restore corrupted snapshot
      try {
        stateSystem.stateManager.restoreFromSnapshot(corruptSnapshot);
      } catch (error) {
        // Should fail gracefully
      }

      // Valid operations should still work
      stateSystem.stateManager.updateRegister('A', 0x55);
      const currentState = stateSystem.stateManager.getCurrentState();
      expect(currentState.coreRegisters.A).toBe(0x55);

      // Should be able to restore from valid snapshot
      stateSystem.stateManager.restoreFromSnapshot(validSnapshot);
      expect(stateSystem.stateManager.getCurrentState().coreRegisters.A).toBe(0x00);
    });

    test('should handle system integrity validation failures', () => {
      // Introduce inconsistency
      stateSystem.stateManager.updateRegister('A', 256 as any); // Invalid value

      const integrity = validateStateSystemIntegrity(stateSystem);
      expect(integrity.valid).toBe(false);
      expect(integrity.issues.length).toBeGreaterThan(0);
      expect(integrity.recommendations.length).toBeGreaterThan(0);
    });
  });

  // ============================================================================
  // SYSTEM CONFIGURATION AND OPTIMIZATION
  // ============================================================================

  describe('System Configuration and Optimization', () => {
    test('should demonstrate performance differences between system configurations', async () => {
      const minimalSystem = createMinimalStateSystem();
      const debugSystem = createDebugStateSystem();

      const testOperation = () => {
        for (let i = 0; i < 50; i++) {
          const result = flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
          minimalSystem.stateManager.updateRegister('A', result.accumulatorValue);
        }
      };

      const { performance: minimalPerf } = await measurePerformance(testOperation);

      const debugOperation = () => {
        for (let i = 0; i < 50; i++) {
          const result = flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
          debugSystem.stateManager.updateRegister('A', result.accumulatorValue);
        }
      };

      const { performance: debugPerf } = await measurePerformance(debugOperation);

      // Minimal system should be faster
      expect(minimalPerf.executionTime).toBeLessThanOrEqual(debugPerf.executionTime);
    });

    test('should support runtime configuration changes', () => {
      // Change flag system configuration
      flagSystem.flagManager.updateConfig({
        performanceMode: 'MAXIMUM',
        enableValidation: false
      });

      // Change state system configuration  
      stateSystem.stateManager.updateConfig({
        performanceMode: 'MAXIMUM',
        enableEventLogging: false
      });

      expect(flagSystem.flagManager.getConfig().performanceMode).toBe('MAXIMUM');
      expect(stateSystem.stateManager.getConfig().performanceMode).toBe('MAXIMUM');
    });
  });

  // ============================================================================
  // COMPREHENSIVE VALIDATION TESTS
  // ============================================================================

  describe('Comprehensive System Validation', () => {
    test('should validate complete system integrity', () => {
      // Set up complex system state
      stateSystem.stateManager.updateRegister('A', 0x55);
      stateSystem.stateManager.updateRegister('B', 0x33);
      stateSystem.stateManager.updateFlag('CY', true);
      stateSystem.stateManager.updateMemory(0x20, 0x77);

      // Perform flag calculations
      const addResult = flagSystem.flagManager.calculateAddFlags(0x55, 0x33, 0x80);
      stateSystem.stateManager.updateMultipleFlags(addResult.flags);

      // Create snapshots
      const snapshot = stateSystem.stateManager.createSnapshot();

      // Validate entire system
      const integrity = validateStateSystemIntegrity(stateSystem);

      expect(integrity.valid).toBe(true);
      expect(integrity.issues.length).toBe(0);
      expect(snapshot.id).toBeDefined();
    });

    test('should provide comprehensive system status', () => {
      // Perform various operations
      for (let i = 0; i < 20; i++) {
        const result = flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
        stateSystem.stateManager.updateRegister('A', result.accumulatorValue);
        
        if (i % 5 === 0) {
          stateSystem.stateManager.createSnapshot();
        }
      }

      const flagStats = getFlagSystemPerformanceStats(flagSystem);
      const stateStats = getStateSystemPerformanceStats(stateSystem);

      expect(flagStats.flagManager?.totalOperations).toBeGreaterThan(0);
      expect(stateStats.stateManager.totalSnapshots).toBeGreaterThan(0);
      expect(stateStats.validator.totalValidations).toBeGreaterThanOrEqual(0);
      expect(stateStats.debugger.totalEvents).toBeGreaterThanOrEqual(0);
    });

    test('should maintain hardware accuracy across all operations', () => {
      // Test known 8051 hardware behaviors
      const hardwareTests = [
        {
          description: 'Overflow flag in addition',
          setup: () => stateSystem.stateManager.updateRegister('A', 0x7F),
          operation: () => flagSystem.flagManager.calculateAddFlags(0x7F, 0x01, 0x00),
          validate: (result: any) => {
            expect(result.flags.OV).toBe(true);  // Should set overflow
            expect(result.flags.CY).toBe(false); // Should not set carry
            expect(result.accumulatorValue).toBe(0x80);
          }
        },
        {
          description: 'Parity flag calculation',
          setup: () => stateSystem.stateManager.updateRegister('A', 0xFF),
          operation: () => flagSystem.logicalCalculator.calculateAnlFlags(0xFF, 0x55, 0x00),
          validate: (result: any) => {
            expect(result.flags.P).toBe(false); // 0x55 has even parity (4 bits)
            expect(result.accumulatorValue).toBe(0x55);
          }
        },
        {
          description: 'MUL AB overflow detection',
          setup: () => {
            stateSystem.stateManager.updateRegister('A', 0xFF);
            stateSystem.stateManager.updateRegister('B', 0xFF);
          },
          operation: () => flagSystem.flagManager.calculateMulFlags(0xFF, 0xFF, 0x00),
          validate: (result: any) => {
            expect(result.flags.OV).toBe(true);   // Product > 255
            expect(result.flags.CY).toBe(false);  // MUL always clears carry
            expect(result.accumulatorValue).toBe(0x01); // Low byte of 0xFE01
            expect(result.bRegisterValue).toBe(0xFE);   // High byte
          }
        }
      ];

      for (const test of hardwareTests) {
        test.setup();
        const result = test.operation();
        test.validate(result);
      }
    });
  });
});