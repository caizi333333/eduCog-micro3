/**
 * State Manager Test Suite - Comprehensive CPU State Management Testing
 * 
 * Tests complete CPU state management with snapshot/restore capabilities.
 * Validates state integrity, performance requirements, and debugging features.
 * 
 * Test Coverage:
 * - State snapshot and restoration operations
 * - State comparison and validation
 * - Performance requirements (<0.5μs for state operations)
 * - Memory optimization and leak detection
 * - Integration with register and flag systems
 * - Error handling and recovery scenarios
 * 
 * @author EduCog-Micro Simulation Engine - Task #005 Tests
 * @version 1.0.0
 */

import {
  StateManager,
  createStateManager,
  createHighPerformanceStateManager,
  createDebugStateManager,
  type CPUState,
  type StateChangeEvent,
  type StateOperation,
  type StateComparison,
  type StateManagerConfig
} from '@/lib/simulation/core/state/state-manager';

import {
  ProgramStatusWord,
  CoreRegisters,
  WorkingRegisters,
  MemoryState,
  ExecutionState,
  RegisterBank
} from '@/types/register-types';

import {
  createInitialCPUState,
  createCPUStateWithRegisters,
  createCPUStateWithMemory,
  createCPUStateWithFlags,
  compareCPUStates,
  measurePerformance,
  assertCPUState,
  randomCPUState,
  PERFORMANCE_THRESHOLDS
} from '../test-framework/8051-test-utils';

// ============================================================================
// TEST CONFIGURATION AND CONSTANTS
// ============================================================================

/** Maximum time for state operations */
const STATE_OPERATION_MAX_TIME = 0.5; // milliseconds

/** Test state configurations for comprehensive validation */
const TEST_STATES = {
  BASIC: {
    description: 'Basic initialized state',
    state: createInitialCPUState()
  },
  WITH_REGISTERS: {
    description: 'State with register values',
    state: createCPUStateWithRegisters({
      A: 0x55,
      B: 0x33,
      R0: 0x11,
      R1: 0x22,
      SP: 0x07,
      DPL: 0xCD,
      DPH: 0xAB
    })
  },
  WITH_FLAGS: {
    description: 'State with flag values',
    state: createCPUStateWithFlags({
      CY: true,
      AC: true,
      OV: false,
      P: true,
      RS1: true,
      RS0: false
    })
  },
  WITH_MEMORY: {
    description: 'State with memory content',
    state: createCPUStateWithMemory({
      0x20: 0x55,
      0x21: 0x33,
      0x30: 0x11,
      0x80: 0x40, // P0 SFR
      0x81: 0x55  // SP SFR
    })
  },
  COMPLEX: {
    description: 'Complex state with all components',
    state: (() => {
      let state = createInitialCPUState();
      state = createCPUStateWithRegisters({
        A: 0xAA,
        B: 0x55,
        R0: 0x10,
        R1: 0x20,
        R2: 0x30,
        R3: 0x40
      });
      state = createCPUStateWithFlags({
        CY: true,
        OV: true,
        P: false
      });
      state = createCPUStateWithMemory({
        0x20: 0x11,
        0x21: 0x22,
        0x22: 0x33,
        0x80: 0xFF
      });
      state.pc = 0x1000;
      state.cycleCount = 150;
      state.instructionCount = 25;
      return state;
    })()
  }
} as const;

// ============================================================================
// TEST SUITE SETUP
// ============================================================================

describe('State Manager - Complete CPU State Management', () => {
  let stateManager: StateManager;
  let highPerformanceStateManager: StateManager;
  let debugStateManager: StateManager;
  let eventLog: StateChangeEvent[];

  beforeEach(() => {
    eventLog = [];
    
    const eventHandler = (event: StateChangeEvent) => {
      eventLog.push(event);
    };

    stateManager = createStateManager();
    highPerformanceStateManager = createHighPerformanceStateManager();
    debugStateManager = createDebugStateManager({
      enableEventLogging: true,
      enableTracing: true
    });

    // Subscribe to state change events
    debugStateManager.on('stateChange', eventHandler);
  });

  afterEach(() => {
    debugStateManager.removeAllListeners();
  });

  // ============================================================================
  // BASIC STATE OPERATIONS
  // ============================================================================

  describe('State Creation and Initialization', () => {
    test('should create valid initial CPU state', () => {
      const state = stateManager.getCurrentState();

      expect(state.pc).toBe(0x0000);
      expect(state.psw.CY).toBe(false);
      expect(state.psw.AC).toBe(false);
      expect(state.psw.OV).toBe(false);
      expect(state.psw.P).toBe(false);
      expect(state.coreRegisters.A).toBe(0x00);
      expect(state.coreRegisters.SP).toBe(0x07);
      expect(state.workingRegisters.bank).toBe(RegisterBank.BANK_0);
      expect(state.executionState).toBe(ExecutionState.IDLE);
      expect(state.cycleCount).toBe(0);
      expect(state.instructionCount).toBe(0);
    });

    test('should initialize with custom state', () => {
      const customState = TEST_STATES.COMPLEX.state;
      stateManager.initializeState(customState);

      const currentState = stateManager.getCurrentState();

      expect(currentState.pc).toBe(0x1000);
      expect(currentState.coreRegisters.A).toBe(0xAA);
      expect(currentState.coreRegisters.B).toBe(0x55);
      expect(currentState.psw.CY).toBe(true);
      expect(currentState.psw.OV).toBe(true);
      expect(currentState.cycleCount).toBe(150);
    });

    test('should validate state integrity on initialization', () => {
      const invalidState = {
        ...createInitialCPUState(),
        pc: 0x10000, // Invalid PC > 16-bit
        coreRegisters: {
          ...createInitialCPUState().coreRegisters,
          A: 256 // Invalid 8-bit value
        }
      } as any;

      expect(() => {
        stateManager.initializeState(invalidState);
      }).toThrow();
    });
  });

  describe('State Update Operations', () => {
    test('should update individual registers correctly', async () => {
      const { performance } = await measurePerformance(() => {
        stateManager.updateRegister('A', 0x55);
      });

      const state = stateManager.getCurrentState();
      expect(state.coreRegisters.A).toBe(0x55);
      expect(performance.executionTime).toBeLessThan(STATE_OPERATION_MAX_TIME);
    });

    test('should update multiple registers atomically', async () => {
      const registerUpdates = {
        A: 0xAA,
        B: 0x55,
        R0: 0x11,
        R1: 0x22
      };

      const { performance } = await measurePerformance(() => {
        stateManager.updateMultipleRegisters(registerUpdates);
      });

      const state = stateManager.getCurrentState();
      expect(state.coreRegisters.A).toBe(0xAA);
      expect(state.coreRegisters.B).toBe(0x55);
      expect(state.workingRegisters.R0).toBe(0x11);
      expect(state.workingRegisters.R1).toBe(0x22);
      expect(performance.executionTime).toBeLessThan(STATE_OPERATION_MAX_TIME);
    });

    test('should update flags correctly', () => {
      stateManager.updateFlag('CY', true);
      stateManager.updateFlag('OV', true);
      stateManager.updateFlag('P', false);

      const state = stateManager.getCurrentState();
      expect(state.psw.CY).toBe(true);
      expect(state.psw.OV).toBe(true);
      expect(state.psw.P).toBe(false);
    });

    test('should update memory correctly', () => {
      stateManager.updateMemory(0x20, 0x55);
      stateManager.updateMemory(0x80, 0x33); // SFR

      const state = stateManager.getCurrentState();
      expect(state.memory.internalRAM[0x20]).toBe(0x55);
      expect(state.memory.specialFunctionRegisters.get(0x80)).toBe(0x33);
    });

    test('should update PC and execution counters', () => {
      stateManager.updatePC(0x1000);
      stateManager.updateCycleCount(150);
      stateManager.updateInstructionCount(25);

      const state = stateManager.getCurrentState();
      expect(state.pc).toBe(0x1000);
      expect(state.cycleCount).toBe(150);
      expect(state.instructionCount).toBe(25);
    });
  });

  // ============================================================================
  // SNAPSHOT AND RESTORE OPERATIONS
  // ============================================================================

  describe('State Snapshot Operations', () => {
    test('should create state snapshot correctly', async () => {
      // Set up a complex state
      stateManager.initializeState(TEST_STATES.COMPLEX.state);

      const { result: snapshot, performance } = await measurePerformance(() => {
        return stateManager.createSnapshot({ description: 'Test snapshot' });
      });

      expect(snapshot.id).toBeDefined();
      expect(snapshot.timestamp).toBeDefined();
      expect(snapshot.metadata?.description).toBe('Test snapshot');
      expect(snapshot.pc).toBe(0x1000);
      expect(snapshot.coreRegisters.A).toBe(0xAA);
      expect(performance.executionTime).toBeLessThan(STATE_OPERATION_MAX_TIME);
    });

    test('should create multiple snapshots with unique IDs', () => {
      const snapshot1 = stateManager.createSnapshot({ description: 'Snapshot 1' });
      
      stateManager.updateRegister('A', 0x55);
      const snapshot2 = stateManager.createSnapshot({ description: 'Snapshot 2' });

      expect(snapshot1.id).not.toBe(snapshot2.id);
      expect(snapshot1.coreRegisters.A).not.toBe(snapshot2.coreRegisters.A);
    });

    test('should handle snapshot metadata correctly', () => {
      const metadata = {
        description: 'Debug checkpoint',
        category: 'debug',
        tags: ['arithmetic', 'flags'],
        userId: 'test-user'
      };

      const snapshot = stateManager.createSnapshot(metadata);

      expect(snapshot.metadata?.description).toBe('Debug checkpoint');
      expect(snapshot.metadata?.category).toBe('debug');
      expect(snapshot.metadata?.tags).toEqual(['arithmetic', 'flags']);
      expect(snapshot.metadata?.userId).toBe('test-user');
    });

    test('should create deep copies in snapshots', () => {
      stateManager.updateMemory(0x20, 0x11);
      const snapshot = stateManager.createSnapshot();

      // Modify original state
      stateManager.updateMemory(0x20, 0x22);

      // Snapshot should preserve original value
      expect(snapshot.memory.internalRAM[0x20]).toBe(0x11);
      expect(stateManager.getCurrentState().memory.internalRAM[0x20]).toBe(0x22);
    });
  });

  describe('State Restoration Operations', () => {
    test('should restore state from snapshot correctly', async () => {
      // Create initial state and snapshot
      stateManager.initializeState(TEST_STATES.COMPLEX.state);
      const snapshot = stateManager.createSnapshot();

      // Modify state
      stateManager.updateRegister('A', 0x00);
      stateManager.updateFlag('CY', false);
      stateManager.updatePC(0x0000);

      // Restore from snapshot
      const { performance } = await measurePerformance(() => {
        stateManager.restoreFromSnapshot(snapshot);
      });

      const restoredState = stateManager.getCurrentState();
      expect(restoredState.pc).toBe(0x1000);
      expect(restoredState.coreRegisters.A).toBe(0xAA);
      expect(restoredState.psw.CY).toBe(true);
      expect(performance.executionTime).toBeLessThan(STATE_OPERATION_MAX_TIME);
    });

    test('should maintain snapshot history', () => {
      // Create multiple snapshots
      const snapshot1 = stateManager.createSnapshot({ description: 'Point 1' });
      
      stateManager.updateRegister('A', 0x55);
      const snapshot2 = stateManager.createSnapshot({ description: 'Point 2' });
      
      stateManager.updateRegister('A', 0xAA);
      const snapshot3 = stateManager.createSnapshot({ description: 'Point 3' });

      const history = stateManager.getSnapshotHistory();
      expect(history.length).toBe(3);
      expect(history[0].metadata?.description).toBe('Point 1');
      expect(history[1].metadata?.description).toBe('Point 2');
      expect(history[2].metadata?.description).toBe('Point 3');
    });

    test('should handle snapshot validation', () => {
      const invalidSnapshot = {
        ...TEST_STATES.BASIC.state,
        id: 'invalid-snapshot',
        timestamp: Date.now(),
        pc: 0x10000 // Invalid PC
      } as any;

      expect(() => {
        stateManager.restoreFromSnapshot(invalidSnapshot);
      }).toThrow();
    });
  });

  // ============================================================================
  // STATE COMPARISON AND VALIDATION
  // ============================================================================

  describe('State Comparison Operations', () => {
    test('should compare identical states correctly', () => {
      const state1 = stateManager.getCurrentState();
      const state2 = stateManager.createSnapshot();

      const comparison = stateManager.compareStates(state1, state2);

      expect(comparison.isEqual).toBe(true);
      expect(comparison.differences).toEqual({});
      expect(comparison.summary).toBe('States are identical');
    });

    test('should detect register differences', () => {
      const snapshot = stateManager.createSnapshot();
      
      stateManager.updateRegister('A', 0x55);
      stateManager.updateRegister('B', 0x33);
      
      const currentState = stateManager.getCurrentState();
      const comparison = stateManager.compareStates(snapshot, currentState);

      expect(comparison.isEqual).toBe(false);
      expect(comparison.differences.registers).toBeDefined();
      expect(comparison.differences.registers!.A).toEqual({
        expected: 0x00,
        actual: 0x55
      });
      expect(comparison.differences.registers!.B).toEqual({
        expected: 0x00,
        actual: 0x33
      });
    });

    test('should detect flag differences', () => {
      const snapshot = stateManager.createSnapshot();
      
      stateManager.updateFlag('CY', true);
      stateManager.updateFlag('OV', true);
      
      const currentState = stateManager.getCurrentState();
      const comparison = stateManager.compareStates(snapshot, currentState);

      expect(comparison.isEqual).toBe(false);
      expect(comparison.differences.flags).toBeDefined();
      expect(comparison.differences.flags!.CY).toEqual({
        expected: false,
        actual: true
      });
      expect(comparison.differences.flags!.OV).toEqual({
        expected: false,
        actual: true
      });
    });

    test('should detect memory differences', () => {
      const snapshot = stateManager.createSnapshot();
      
      stateManager.updateMemory(0x20, 0x55);
      stateManager.updateMemory(0x80, 0x33);
      
      const currentState = stateManager.getCurrentState();
      const comparison = stateManager.compareStates(snapshot, currentState);

      expect(comparison.isEqual).toBe(false);
      expect(comparison.differences.memory).toBeDefined();
      expect(comparison.differences.memory![0x20]).toEqual({
        expected: 0x00,
        actual: 0x55
      });
    });

    test('should provide comprehensive comparison summary', () => {
      const snapshot = stateManager.createSnapshot();
      
      stateManager.updateRegister('A', 0x55);
      stateManager.updateFlag('CY', true);
      stateManager.updateMemory(0x20, 0x33);
      stateManager.updatePC(0x1000);
      
      const currentState = stateManager.getCurrentState();
      const comparison = stateManager.compareStates(snapshot, currentState);

      expect(comparison.summary).toContain('registers');
      expect(comparison.summary).toContain('flags');
      expect(comparison.summary).toContain('memory');
      expect(comparison.summary).toContain('pc');
    });
  });

  // ============================================================================
  // PERFORMANCE AND OPTIMIZATION TESTS
  // ============================================================================

  describe('Performance Requirements', () => {
    test('should meet performance requirements across all managers', async () => {
      const testOperations = [
        () => stateManager.createSnapshot(),
        () => highPerformanceStateManager.createSnapshot(),
        () => debugStateManager.createSnapshot()
      ];

      for (const operation of testOperations) {
        const { performance } = await measurePerformance(operation);
        expect(performance.executionTime).toBeLessThan(STATE_OPERATION_MAX_TIME);
      }
    });

    test('should demonstrate performance differences between manager variants', async () => {
      const standardOp = () => {
        for (let i = 0; i < 100; i++) {
          stateManager.updateRegister('A', i % 256);
        }
      };

      const highPerfOp = () => {
        for (let i = 0; i < 100; i++) {
          highPerformanceStateManager.updateRegister('A', i % 256);
        }
      };

      const { performance: standardPerf } = await measurePerformance(standardOp);
      const { performance: highPerfPerf } = await measurePerformance(highPerfOp);

      // High performance manager should be faster or equal
      expect(highPerfPerf.executionTime).toBeLessThanOrEqual(standardPerf.executionTime * 1.1);
    });

    test('should handle high-frequency updates without degradation', async () => {
      const iterations = 1000;
      const times: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const { performance } = await measurePerformance(() => {
          stateManager.updateRegister('A', i % 256);
        });
        times.push(performance.executionTime);
      }

      const averageTime = times.reduce((sum, time) => sum + time, 0) / times.length;
      const maxTime = Math.max(...times);

      expect(averageTime).toBeLessThan(STATE_OPERATION_MAX_TIME);
      expect(maxTime).toBeLessThan(STATE_OPERATION_MAX_TIME * 3); // Allow some variance
    });

    test('should optimize memory usage for large snapshot histories', () => {
      const initialMemory = process.memoryUsage().heapUsed;

      // Create many snapshots
      for (let i = 0; i < 100; i++) {
        stateManager.updateRegister('A', i % 256);
        stateManager.createSnapshot({ description: `Snapshot ${i}` });
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be reasonable (less than 10MB for 100 snapshots)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });
  });

  describe('Memory Management', () => {
    test('should clean up old snapshots based on retention policy', () => {
      // Configure with short retention
      const managerWithRetention = createStateManager({
        maxSnapshots: 5,
        enableAutomaticCleanup: true
      });

      // Create more snapshots than the limit
      for (let i = 0; i < 10; i++) {
        managerWithRetention.updateRegister('A', i);
        managerWithRetention.createSnapshot({ description: `Snapshot ${i}` });
      }

      const history = managerWithRetention.getSnapshotHistory();
      expect(history.length).toBeLessThanOrEqual(5);

      // Should keep the most recent snapshots
      expect(history[history.length - 1].metadata?.description).toBe('Snapshot 9');
    });

    test('should provide memory usage statistics', () => {
      // Create snapshots with varying data
      for (let i = 0; i < 10; i++) {
        stateManager.updateRegister('A', i);
        stateManager.updateMemory(0x20 + i, i * 2);
        stateManager.createSnapshot();
      }

      const stats = stateManager.getMemoryStats();
      
      expect(stats.totalSnapshots).toBe(10);
      expect(stats.approximateMemoryUsage).toBeGreaterThan(0);
      expect(stats.averageSnapshotSize).toBeGreaterThan(0);
    });
  });

  // ============================================================================
  // EVENT SYSTEM AND MONITORING
  // ============================================================================

  describe('Event System', () => {
    test('should emit state change events', () => {
      eventLog = [];
      
      debugStateManager.updateRegister('A', 0x55);
      debugStateManager.updateFlag('CY', true);

      expect(eventLog.length).toBeGreaterThan(0);
      
      const registerEvent = eventLog.find(event => 
        event.type === 'REGISTER_UPDATE' && event.register === 'A'
      );
      
      expect(registerEvent).toBeDefined();
      expect(registerEvent!.oldValue).toBe(0x00);
      expect(registerEvent!.newValue).toBe(0x55);
    });

    test('should provide detailed operation tracking in debug mode', () => {
      debugStateManager.updateRegister('A', 0x55);
      debugStateManager.createSnapshot();
      debugStateManager.updateFlag('CY', true);

      const operationHistory = debugStateManager.getOperationHistory();
      
      expect(operationHistory.length).toBeGreaterThanOrEqual(3);
      expect(operationHistory[0].operation).toBe('UPDATE_REGISTER');
      expect(operationHistory[1].operation).toBe('CREATE_SNAPSHOT');
      expect(operationHistory[2].operation).toBe('UPDATE_FLAG');
    });

    test('should track performance statistics', () => {
      // Perform various operations
      for (let i = 0; i < 10; i++) {
        stateManager.updateRegister('A', i);
        if (i % 3 === 0) {
          stateManager.createSnapshot();
        }
      }

      const stats = stateManager.getPerformanceStats();
      
      expect(stats.totalOperations).toBeGreaterThanOrEqual(10);
      expect(stats.averageOperationTime).toBeGreaterThan(0);
      expect(stats.operationCounts.UPDATE_REGISTER).toBeGreaterThanOrEqual(10);
      expect(stats.operationCounts.CREATE_SNAPSHOT).toBeGreaterThanOrEqual(3);
    });
  });

  // ============================================================================
  // ERROR HANDLING AND EDGE CASES
  // ============================================================================

  describe('Error Handling', () => {
    test('should handle invalid register updates gracefully', () => {
      expect(() => {
        stateManager.updateRegister('A', 256); // Invalid 8-bit value
      }).toThrow();

      expect(() => {
        stateManager.updateRegister('INVALID' as any, 0x55);
      }).toThrow();
    });

    test('should handle invalid memory addresses', () => {
      expect(() => {
        stateManager.updateMemory(-1, 0x55); // Invalid address
      }).toThrow();

      expect(() => {
        stateManager.updateMemory(0x10000, 0x55); // Address too large
      }).toThrow();
    });

    test('should validate snapshot integrity before restoration', () => {
      const corruptedSnapshot = {
        ...stateManager.getCurrentState(),
        id: 'corrupted',
        timestamp: Date.now(),
        pc: null as any // Corrupted data
      };

      expect(() => {
        stateManager.restoreFromSnapshot(corruptedSnapshot);
      }).toThrow();
    });

    test('should recover from internal errors gracefully', () => {
      // This tests that the state manager doesn't enter an invalid state
      try {
        stateManager.updateRegister('A', 256); // This will throw
      } catch (error) {
        // Should still be able to perform valid operations
      }

      expect(() => {
        stateManager.updateRegister('A', 0x55);
      }).not.toThrow();

      expect(stateManager.getCurrentState().coreRegisters.A).toBe(0x55);
    });
  });

  // ============================================================================
  // INTEGRATION TESTS
  // ============================================================================

  describe('System Integration', () => {
    test('should integrate with flag management system', () => {
      // Update flags through state manager
      stateManager.updateFlag('CY', true);
      stateManager.updateFlag('OV', true);
      stateManager.updateFlag('P', false);

      const state = stateManager.getCurrentState();
      
      // State should be compatible with flag system expectations
      expect(typeof state.psw.CY).toBe('boolean');
      expect(typeof state.psw.OV).toBe('boolean');
      expect(typeof state.psw.P).toBe('boolean');
      expect(state.psw.CY).toBe(true);
      expect(state.psw.OV).toBe(true);
      expect(state.psw.P).toBe(false);
    });

    test('should integrate with register management system', () => {
      // Update registers through state manager
      stateManager.updateRegister('A', 0xAA);
      stateManager.updateRegister('B', 0x55);
      stateManager.updateRegister('R0', 0x11);

      const state = stateManager.getCurrentState();
      
      // State should be compatible with register system expectations
      expect(state.coreRegisters.A).toBe(0xAA);
      expect(state.coreRegisters.B).toBe(0x55);
      expect(state.workingRegisters.R0).toBe(0x11);
    });

    test('should provide consistent state across multiple operations', () => {
      const operations = [
        () => stateManager.updateRegister('A', 0x55),
        () => stateManager.updateFlag('CY', true),
        () => stateManager.updateMemory(0x20, 0x33),
        () => stateManager.updatePC(0x1000),
        () => stateManager.createSnapshot()
      ];

      for (const operation of operations) {
        const stateBefore = stateManager.getCurrentState();
        operation();
        const stateAfter = stateManager.getCurrentState();

        // State should be valid after each operation
        expect(stateAfter.timestamp).toBeGreaterThanOrEqual(stateBefore.timestamp);
        expect(stateAfter.pc).toBeGreaterThanOrEqual(0);
        expect(stateAfter.pc).toBeLessThan(0x10000);
      }
    });
  });

  // ============================================================================
  // CONFIGURATION AND CUSTOMIZATION TESTS
  // ============================================================================

  describe('Configuration Management', () => {
    test('should apply custom configuration correctly', () => {
      const customConfig: StateManagerConfig = {
        enableValidation: true,
        enableEventLogging: true,
        maxSnapshots: 50,
        enableAutomaticCleanup: true,
        performanceMode: 'DEBUG'
      };

      const customManager = createStateManager(customConfig);
      
      expect(customManager.getConfig().enableValidation).toBe(true);
      expect(customManager.getConfig().enableEventLogging).toBe(true);
      expect(customManager.getConfig().maxSnapshots).toBe(50);
    });

    test('should allow runtime configuration updates', () => {
      stateManager.updateConfig({
        enableEventLogging: true,
        performanceMode: 'MAXIMUM'
      });

      expect(stateManager.getConfig().enableEventLogging).toBe(true);
      expect(stateManager.getConfig().performanceMode).toBe('MAXIMUM');
    });
  });

  // ============================================================================
  // FUZZ TESTING AND RANDOM SCENARIOS
  // ============================================================================

  describe('Fuzz Testing', () => {
    test('should handle random state mutations correctly', () => {
      for (let i = 0; i < 50; i++) {
        const randomState = randomCPUState();
        
        expect(() => {
          stateManager.initializeState(randomState);
        }).not.toThrow();

        const currentState = stateManager.getCurrentState();
        expect(currentState.pc).toBeGreaterThanOrEqual(0);
        expect(currentState.pc).toBeLessThan(0x10000);
      }
    });

    test('should maintain consistency under rapid state changes', async () => {
      const operations = 1000;
      let errors = 0;

      for (let i = 0; i < operations; i++) {
        try {
          const operation = Math.floor(Math.random() * 4);
          switch (operation) {
            case 0:
              stateManager.updateRegister('A', Math.floor(Math.random() * 256));
              break;
            case 1:
              stateManager.updateFlag('CY', Math.random() > 0.5);
              break;
            case 2:
              stateManager.updateMemory(
                Math.floor(Math.random() * 128), 
                Math.floor(Math.random() * 256)
              );
              break;
            case 3:
              if (i % 10 === 0) { // Occasional snapshots
                stateManager.createSnapshot();
              }
              break;
          }
        } catch (error) {
          errors++;
        }
      }

      // Should handle most random operations successfully
      expect(errors).toBeLessThan(operations * 0.1); // Less than 10% errors
    });
  });
});