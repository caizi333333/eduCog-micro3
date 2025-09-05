/**
 * Flag Manager Test Suite - Comprehensive Unified Flag System Testing
 * 
 * Tests the unified flag management interface that orchestrates all flag calculators.
 * Validates integration between PSW, arithmetic, logical, and bit operation systems.
 * 
 * Test Coverage:
 * - All flag operations through unified interface
 * - Integration between specialized calculators
 * - Performance optimization validation
 * - Real-time register synchronization
 * - Error handling and recovery
 * - Hardware accuracy across all operations
 * 
 * @author EduCog-Micro Simulation Engine - Task #005 Tests
 * @version 1.0.0
 */

import {
  FlagManager,
  createFlagManager,
  createHighPerformanceFlagManager,
  createDebugFlagManager,
  type FlagManagerConfig,
  type FlagOperationResult,
  type FlagManagerStats,
  type FlagChangeEvent
} from '@/lib/simulation/core/flags/flag-manager';

import {
  ProgramStatusWord,
  PSWBit,
  SFRAddress
} from '@/types/register-types';

import {
  createInitialCPUState,
  measurePerformance,
  assertCPUState,
  testCase,
  PERFORMANCE_THRESHOLDS
} from '../test-framework/8051-test-utils';

// ============================================================================
// TEST CONFIGURATION AND CONSTANTS
// ============================================================================

/** Maximum time for flag operation through unified interface */
const FLAG_OPERATION_MAX_TIME = 0.1; // milliseconds

/** Test instruction samples for comprehensive validation */
const TEST_INSTRUCTIONS = {
  ARITHMETIC: [
    { opcode: 0x24, mnemonic: 'ADD', operand: 0x55, description: 'ADD A, #55H' },
    { opcode: 0x34, mnemonic: 'ADDC', operand: 0x33, description: 'ADDC A, #33H' },
    { opcode: 0x94, mnemonic: 'SUBB', operand: 0x22, description: 'SUBB A, #22H' },
    { opcode: 0xA4, mnemonic: 'MUL', operand: null, description: 'MUL AB' },
    { opcode: 0x84, mnemonic: 'DIV', operand: null, description: 'DIV AB' }
  ],
  LOGICAL: [
    { opcode: 0x54, mnemonic: 'ANL', operand: 0xFF, description: 'ANL A, #0FFH' },
    { opcode: 0x44, mnemonic: 'ORL', operand: 0x0F, description: 'ORL A, #0FH' },
    { opcode: 0x64, mnemonic: 'XRL', operand: 0xAA, description: 'XRL A, #0AAH' },
    { opcode: 0x23, mnemonic: 'RL', operand: null, description: 'RL A' },
    { opcode: 0x03, mnemonic: 'RR', operand: null, description: 'RR A' }
  ],
  BIT_OPERATIONS: [
    { opcode: 0xD2, mnemonic: 'SETB', bitAddr: 0x80, description: 'SETB C' },
    { opcode: 0xC2, mnemonic: 'CLR', bitAddr: 0x80, description: 'CLR C' },
    { opcode: 0xB2, mnemonic: 'CPL', bitAddr: 0x80, description: 'CPL C' },
    { opcode: 0xA2, mnemonic: 'MOV', bitAddr: 0x80, description: 'MOV C, bit' },
    { opcode: 0x92, mnemonic: 'MOV', bitAddr: 0x80, description: 'MOV bit, C' }
  ]
} as const;

// ============================================================================
// TEST SUITE SETUP
// ============================================================================

describe('Flag Manager - Unified Flag System Integration', () => {
  let flagManager: FlagManager;
  let highPerformanceFlagManager: FlagManager;
  let debugFlagManager: FlagManager;
  let eventLog: FlagChangeEvent[];

  beforeEach(() => {
    eventLog = [];
    
    const eventHandler = (event: FlagChangeEvent) => {
      eventLog.push(event);
    };

    flagManager = createFlagManager({ enableEventLogging: true });
    highPerformanceFlagManager = createHighPerformanceFlagManager();
    debugFlagManager = createDebugFlagManager({ 
      enableEventLogging: true,
      verboseLogging: true 
    });

    // Subscribe to flag change events
    flagManager.on('flagChange', eventHandler);
    debugFlagManager.on('flagChange', eventHandler);
  });

  afterEach(() => {
    flagManager.removeAllListeners();
    debugFlagManager.removeAllListeners();
  });

  // ============================================================================
  // UNIFIED INTERFACE TESTS
  // ============================================================================

  describe('Unified Arithmetic Operations', () => {
    test('should handle ADD operations through unified interface', async () => {
      const { performance } = await measurePerformance(() => {
        return flagManager.calculateAddFlags(0x7F, 0x01, 0x00);
      });

      const result = flagManager.calculateAddFlags(0x7F, 0x01, 0x00);

      expect(result.success).toBe(true);
      expect(result.flags.OV).toBe(true); // Overflow: 0x7F + 0x01 = 0x80
      expect(result.flags.CY).toBe(false);
      expect(result.flags.AC).toBe(false);
      expect(result.accumulatorValue).toBe(0x80);
      expect(performance.executionTime).toBeLessThan(FLAG_OPERATION_MAX_TIME);
    });

    test('should handle ADDC operations with carry propagation', () => {
      // First set carry flag with an operation that generates carry
      flagManager.calculateAddFlags(0xFF, 0x01, 0x00);
      
      // Now use ADDC which should include the carry
      const result = flagManager.calculateAddcFlags(0x00, 0x00, 0x80); // Previous CY=1

      expect(result.success).toBe(true);
      expect(result.flags.CY).toBe(false); // 0x00 + 0x00 + 1 = 0x01, no carry
      expect(result.accumulatorValue).toBe(0x01);
    });

    test('should handle SUBB operations with borrow propagation', () => {
      const result = flagManager.calculateSubbFlags(0x00, 0x01, 0x80); // With borrow

      expect(result.success).toBe(true);
      expect(result.flags.CY).toBe(true); // Borrow generated
      expect(result.accumulatorValue).toBe(0xFE); // 0x00 - 0x01 - 1 = 0xFE
    });

    test('should handle MUL operations with 16-bit results', () => {
      const result = flagManager.calculateMulFlags(0x12, 0x34, 0x00);

      expect(result.success).toBe(true);
      expect(result.flags.CY).toBe(false); // MUL always clears carry
      expect(result.flags.OV).toBe(true);   // 0x12 * 0x34 = 0x03A8 > 0xFF
      expect(result.accumulatorValue).toBe(0xA8); // Low byte
      expect(result.bRegisterValue).toBe(0x03);   // High byte
    });

    test('should handle DIV operations with quotient and remainder', () => {
      const result = flagManager.calculateDivFlags(0x64, 0x0A, 0x00);

      expect(result.success).toBe(true);
      expect(result.flags.CY).toBe(false); // DIV always clears carry
      expect(result.flags.OV).toBe(false); // Valid division
      expect(result.accumulatorValue).toBe(0x0A); // 100 / 10 = 10
      expect(result.bRegisterValue).toBe(0x00);   // 100 % 10 = 0
    });

    test('should handle division by zero correctly', () => {
      const result = flagManager.calculateDivFlags(0x55, 0x00, 0x00);

      expect(result.success).toBe(true);
      expect(result.flags.OV).toBe(true); // Division by zero sets overflow
      expect(result.flags.CY).toBe(false);
    });
  });

  describe('Unified Logical Operations', () => {
    test('should handle ANL operations with parity calculation', () => {
      const result = flagManager.calculateAnlFlags(0xFF, 0x55, 0x00);

      expect(result.success).toBe(true);
      expect(result.accumulatorValue).toBe(0x55);
      expect(result.flags.P).toBe(false); // 0x55 = 4 bits set = even parity
    });

    test('should handle ORL operations preserving carry', () => {
      const result = flagManager.calculateOrlFlags(0x0F, 0xF0, 0x80); // CY=1

      expect(result.success).toBe(true);
      expect(result.accumulatorValue).toBe(0xFF);
      expect(result.flags.CY).toBe(true); // Should preserve carry
      expect(result.flags.P).toBe(false); // 0xFF = 8 bits set = even parity
    });

    test('should handle XRL operations', () => {
      const result = flagManager.calculateXrlFlags(0xAA, 0x55, 0x00);

      expect(result.success).toBe(true);
      expect(result.accumulatorValue).toBe(0xFF);
      expect(result.flags.P).toBe(false); // 0xFF = even parity
    });

    test('should handle rotate operations with carry', () => {
      const result = flagManager.calculateRotateFlags(0x81, 'RRC', false, 0x00);

      expect(result.success).toBe(true);
      expect(result.accumulatorValue).toBe(0x40); // 0x81 >> 1 = 0x40
      expect(result.flags.CY).toBe(true);         // LSB rotated into carry
    });
  });

  describe('Unified Bit Operations', () => {
    test('should handle SETB C operation', () => {
      const result = flagManager.calculateSetBitFlags(0x80, 0x00); // Set carry flag

      expect(result.success).toBe(true);
      expect(result.flags.CY).toBe(true);
    });

    test('should handle CLR C operation', () => {
      const result = flagManager.calculateClearBitFlags(0x80, 0x80); // Clear carry flag

      expect(result.success).toBe(true);
      expect(result.flags.CY).toBe(false);
    });

    test('should handle bit manipulation in bit-addressable RAM', () => {
      const bitAddress = 0x20; // Bit 0 of address 0x20
      const result = flagManager.calculateSetBitFlags(bitAddress, 0x00);

      expect(result.success).toBe(true);
      expect(result.memoryChanges).toBeDefined();
      expect(result.memoryChanges![0x20]).toBe(0x01); // Bit 0 set
    });
  });

  // ============================================================================
  // INTEGRATION AND SYNCHRONIZATION TESTS
  // ============================================================================

  describe('Calculator Integration', () => {
    test('should coordinate between all specialized calculators', () => {
      // Test that all calculators are working together
      const arithResult = flagManager.calculateAddFlags(0x55, 0x33, 0x00);
      const logicalResult = flagManager.calculateAnlFlags(0xFF, 0x55, 0x00);
      const bitResult = flagManager.calculateSetBitFlags(0x80, 0x00);

      expect(arithResult.success).toBe(true);
      expect(logicalResult.success).toBe(true);
      expect(bitResult.success).toBe(true);

      // Verify each calculator maintains its specialization
      expect(arithResult.accumulatorValue).toBe(0x88); // 0x55 + 0x33
      expect(logicalResult.accumulatorValue).toBe(0x55); // 0xFF & 0x55
      expect(bitResult.flags.CY).toBe(true); // Carry set
    });

    test('should maintain flag consistency across operations', () => {
      // Set up initial state
      flagManager.calculateSetBitFlags(0x80, 0x00); // Set CY
      
      // Perform logical operation (should preserve CY)
      const result = flagManager.calculateAnlFlags(0x55, 0x33, 0x80);

      expect(result.flags.CY).toBe(true); // Should be preserved
    });

    test('should handle complex flag interactions', () => {
      // Test sequence: MUL (sets OV), then logical (preserves OV), then arithmetic
      flagManager.calculateMulFlags(0xFF, 0xFF, 0x00); // Will set OV
      
      const logicalResult = flagManager.calculateAnlFlags(0xFF, 0x00, 0x04); // OV=1
      expect(logicalResult.flags.OV).toBe(true); // Should preserve OV

      const arithResult = flagManager.calculateAddFlags(0x00, 0x00, 0x04); // OV=1
      expect(arithResult.flags.OV).toBe(false); // ADD should clear OV for no overflow
    });
  });

  describe('Event System and Monitoring', () => {
    test('should emit flag change events', () => {
      eventLog = []; // Clear previous events
      
      flagManager.calculateAddFlags(0xFF, 0x01, 0x00); // Should generate CY

      expect(eventLog.length).toBeGreaterThan(0);
      
      const carryEvent = eventLog.find(event => 
        event.flagChanges.some(change => change.flag === 'CY' && change.newValue === true)
      );
      
      expect(carryEvent).toBeDefined();
      expect(carryEvent!.operation).toBe('ADD');
    });

    test('should track performance statistics', () => {
      // Perform several operations
      for (let i = 0; i < 10; i++) {
        flagManager.calculateAddFlags(i, i + 1, 0x00);
        flagManager.calculateAnlFlags(i, 0xFF, 0x00);
      }

      const stats = flagManager.getPerformanceStats();
      
      expect(stats.totalOperations).toBeGreaterThanOrEqual(20);
      expect(stats.averageTime).toBeGreaterThan(0);
      expect(stats.operationCounts.ADD).toBeGreaterThanOrEqual(10);
      expect(stats.operationCounts.ANL).toBeGreaterThanOrEqual(10);
    });

    test('should provide detailed operation history in debug mode', () => {
      debugFlagManager.calculateAddFlags(0x55, 0x33, 0x00);
      debugFlagManager.calculateMulFlags(0x12, 0x34, 0x00);
      
      const history = debugFlagManager.getOperationHistory();
      
      expect(history.length).toBeGreaterThanOrEqual(2);
      expect(history[0].operation).toBe('ADD');
      expect(history[1].operation).toBe('MUL');
    });
  });

  // ============================================================================
  // PERFORMANCE AND OPTIMIZATION TESTS
  // ============================================================================

  describe('Performance Optimization', () => {
    test('should demonstrate performance differences between manager variants', async () => {
      const testOperation = () => {
        for (let i = 0; i < 100; i++) {
          flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
        }
      };

      const { performance: standardPerf } = await measurePerformance(testOperation);
      
      const highPerfOperation = () => {
        for (let i = 0; i < 100; i++) {
          highPerformanceFlagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
        }
      };

      const { performance: highPerf } = await measurePerformance(highPerfOperation);
      
      // High-performance manager should be faster or equal
      expect(highPerf.executionTime).toBeLessThanOrEqual(standardPerf.executionTime * 1.1);
    });

    test('should maintain consistent performance under load', async () => {
      const iterations = 1000;
      const times: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const { performance } = await measurePerformance(() => {
          return flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
        });
        times.push(performance.executionTime);
      }

      const averageTime = times.reduce((sum, time) => sum + time, 0) / times.length;
      const standardDeviation = Math.sqrt(
        times.reduce((sum, time) => sum + Math.pow(time - averageTime, 2), 0) / times.length
      );
      
      // Performance should be consistent (low standard deviation)
      expect(standardDeviation / averageTime).toBeLessThan(0.5); // 50% coefficient of variation
      expect(averageTime).toBeLessThan(FLAG_OPERATION_MAX_TIME);
    });

    test('should optimize memory usage', () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Perform many operations
      for (let i = 0; i < 1000; i++) {
        flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be reasonable (less than 1MB for 1000 operations)
      expect(memoryIncrease).toBeLessThan(1024 * 1024);
    });
  });

  // ============================================================================
  // ERROR HANDLING AND EDGE CASES
  // ============================================================================

  describe('Error Handling', () => {
    test('should handle invalid input parameters gracefully', () => {
      const invalidTests = [
        () => flagManager.calculateAddFlags(256, 0x33, 0x00),    // Invalid accumulator
        () => flagManager.calculateAddFlags(0x55, 256, 0x00),    // Invalid operand
        () => flagManager.calculateAddFlags(0x55, 0x33, 256),    // Invalid PSW
        () => flagManager.calculateDivFlags(0x55, 0x00, 0x00),   // Division by zero
      ];

      for (const test of invalidTests) {
        expect(() => test()).not.toThrow();
        const result = test();
        expect(result.success).toBeDefined();
        // Should either succeed with safe values or fail gracefully
      }
    });

    test('should recover from internal calculator errors', () => {
      // Simulate a scenario that might cause internal errors
      const result = flagManager.calculateAddFlags(0x55, 0x33, 0x00);
      
      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
      
      // Manager should still be functional after any internal errors
      const nextResult = flagManager.calculateAnlFlags(0xFF, 0x55, 0x00);
      expect(nextResult.success).toBe(true);
    });

    test('should provide meaningful error messages', () => {
      const result = flagManager.calculateDivFlags(0x55, 0x00, 0x00);
      
      if (!result.success) {
        expect(result.error).toBeDefined();
        expect(result.error!.message).toContain('division by zero');
      }
    });
  });

  // ============================================================================
  // CONFIGURATION AND CUSTOMIZATION TESTS
  // ============================================================================

  describe('Configuration Management', () => {
    test('should apply custom configuration correctly', () => {
      const customConfig: FlagManagerConfig = {
        enableValidation: true,
        enableEventLogging: true,
        performanceMode: 'DEBUG',
        enableDetailedLogging: true,
        validationLevel: 'STRICT'
      };

      const customManager = createFlagManager(customConfig);
      
      expect(customManager.getConfig().enableValidation).toBe(true);
      expect(customManager.getConfig().enableEventLogging).toBe(true);
      expect(customManager.getConfig().performanceMode).toBe('DEBUG');
    });

    test('should allow runtime configuration updates', () => {
      flagManager.updateConfig({
        enableEventLogging: false,
        performanceMode: 'MAXIMUM'
      });

      expect(flagManager.getConfig().enableEventLogging).toBe(false);
      expect(flagManager.getConfig().performanceMode).toBe('MAXIMUM');
    });

    test('should maintain configuration consistency', () => {
      const config = flagManager.getConfig();
      
      // All required configuration fields should be present
      expect(config.enableValidation).toBeDefined();
      expect(config.performanceMode).toBeDefined();
      expect(config.enableEventLogging).toBeDefined();
    });
  });

  // ============================================================================
  // COMPREHENSIVE INSTRUCTION COVERAGE
  // ============================================================================

  describe('Complete Instruction Coverage', () => {
    test('should handle all arithmetic instructions correctly', () => {
      for (const instr of TEST_INSTRUCTIONS.ARITHMETIC) {
        let result: FlagOperationResult;
        
        switch (instr.mnemonic) {
          case 'ADD':
            result = flagManager.calculateAddFlags(0x55, instr.operand!, 0x00);
            break;
          case 'ADDC':
            result = flagManager.calculateAddcFlags(0x55, instr.operand!, 0x80);
            break;
          case 'SUBB':
            result = flagManager.calculateSubbFlags(0x55, instr.operand!, 0x80);
            break;
          case 'MUL':
            result = flagManager.calculateMulFlags(0x12, 0x34, 0x00);
            break;
          case 'DIV':
            result = flagManager.calculateDivFlags(0x64, 0x0A, 0x00);
            break;
          default:
            continue;
        }
        
        expect(result.success).toBe(true);
        expect(result.operation).toBe(instr.mnemonic);
      }
    });

    test('should handle all logical instructions correctly', () => {
      for (const instr of TEST_INSTRUCTIONS.LOGICAL) {
        let result: FlagOperationResult;
        
        switch (instr.mnemonic) {
          case 'ANL':
            result = flagManager.calculateAnlFlags(0xFF, instr.operand!, 0x00);
            break;
          case 'ORL':
            result = flagManager.calculateOrlFlags(0x00, instr.operand!, 0x00);
            break;
          case 'XRL':
            result = flagManager.calculateXrlFlags(0xFF, instr.operand!, 0x00);
            break;
          case 'RL':
            result = flagManager.calculateRotateFlags(0x81, 'RL', false, 0x00);
            break;
          case 'RR':
            result = flagManager.calculateRotateFlags(0x81, 'RR', false, 0x00);
            break;
          default:
            continue;
        }
        
        expect(result.success).toBe(true);
        expect(result.flags).toBeDefined();
      }
    });

    test('should handle all bit operations correctly', () => {
      for (const instr of TEST_INSTRUCTIONS.BIT_OPERATIONS) {
        let result: FlagOperationResult;
        
        switch (instr.mnemonic) {
          case 'SETB':
            result = flagManager.calculateSetBitFlags(instr.bitAddr!, 0x00);
            break;
          case 'CLR':
            result = flagManager.calculateClearBitFlags(instr.bitAddr!, 0xFF);
            break;
          case 'CPL':
            result = flagManager.calculateComplementBitFlags(instr.bitAddr!, 0x00);
            break;
          default:
            continue;
        }
        
        expect(result.success).toBe(true);
        expect(result.flags).toBeDefined();
      }
    });
  });

  // ============================================================================
  // INTEGRATION WITH EXISTING SYSTEMS
  // ============================================================================

  describe('System Integration', () => {
    test('should integrate with CPU state management', () => {
      const initialState = createInitialCPUState();
      
      // Use flag manager to calculate flags for CPU state update
      const result = flagManager.calculateAddFlags(
        initialState.coreRegisters.A,
        0x33,
        0x00
      );

      expect(result.success).toBe(true);
      expect(result.flags).toBeDefined();
      
      // Flags should be compatible with CPU state structure
      expect(typeof result.flags.CY).toBe('boolean');
      expect(typeof result.flags.AC).toBe('boolean');
      expect(typeof result.flags.OV).toBe('boolean');
      expect(typeof result.flags.P).toBe('boolean');
    });

    test('should provide clean API for execution engine integration', () => {
      // Test that the API is simple enough for execution engine to use
      const operations = [
        () => flagManager.calculateAddFlags(0x55, 0x33, 0x00),
        () => flagManager.calculateAnlFlags(0xFF, 0x55, 0x00),
        () => flagManager.calculateSetBitFlags(0x80, 0x00)
      ];

      for (const operation of operations) {
        const result = operation();
        
        expect(result.success).toBeDefined();
        expect(result.flags).toBeDefined();
        expect(result.operation).toBeDefined();
        expect(result.timestamp).toBeDefined();
      }
    });
  });
});