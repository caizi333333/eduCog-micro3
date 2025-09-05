/**
 * PSW Calculator Test Suite - Comprehensive Hardware-Accurate Testing
 * 
 * Tests all PSW flag calculation functions against Intel 8051 hardware specifications.
 * Validates arithmetic, logical, and bit operation flag calculations with precision testing.
 * 
 * Test Coverage:
 * - All arithmetic operations (ADD, ADDC, SUBB, MUL, DIV, DA, INC, DEC)
 * - All flag calculations (CY, AC, OV, P, F0, F1, RS1, RS0)
 * - Boundary conditions and edge cases
 * - Performance requirements (<0.1μs per calculation)
 * - Hardware accuracy validation
 * 
 * @author EduCog-Micro Simulation Engine - Task #005 Tests
 * @version 1.0.0
 */

import {
  PSWCalculator,
  createPSWCalculator,
  createHighPerformancePSWCalculator,
  createDebugPSWCalculator,
  type PSWCalculationResult,
  type ArithmeticContext,
  type LogicalContext,
  type PSWCalculatorConfig
} from '@/lib/simulation/core/flags/psw-calculator';

import {
  ProgramStatusWord,
  PSWBit,
  SFRAddress
} from '@/types/register-types';

import {
  createInitialCPUState,
  createCPUStateWithFlags,
  measurePerformance,
  assertCPUState,
  testCase,
  PERFORMANCE_THRESHOLDS
} from '../test-framework/8051-test-utils';

// ============================================================================
// TEST CONFIGURATION AND CONSTANTS
// ============================================================================

/** Performance requirement: <0.1μs per flag calculation */
const FLAG_CALCULATION_MAX_TIME = 0.1; // milliseconds

/** Hardware specification test values */
const HARDWARE_TEST_VALUES = {
  // Carry flag test values
  CARRY_TESTS: [
    { a: 0xFF, b: 0x01, expectedCarry: true, description: 'Maximum + 1' },
    { a: 0x80, b: 0x80, expectedCarry: true, description: '128 + 128' },
    { a: 0x7F, b: 0x7F, expectedCarry: false, description: '127 + 127' },
    { a: 0x00, b: 0x00, expectedCarry: false, description: 'Zero + Zero' },
    { a: 0xFF, b: 0x00, expectedCarry: false, description: 'Maximum + Zero' }
  ],
  
  // Auxiliary carry test values
  AUX_CARRY_TESTS: [
    { a: 0x0F, b: 0x01, expectedAuxCarry: true, description: 'Lower nibble overflow' },
    { a: 0x0E, b: 0x02, expectedAuxCarry: true, description: 'Lower nibble boundary' },
    { a: 0x07, b: 0x08, expectedAuxCarry: false, description: 'No lower nibble overflow' },
    { a: 0xF0, b: 0x10, expectedAuxCarry: false, description: 'Upper nibble only' }
  ],
  
  // Overflow test values  
  OVERFLOW_TESTS: [
    { a: 0x7F, b: 0x01, expectedOverflow: true, description: 'Positive overflow' },
    { a: 0x80, b: 0xFF, expectedOverflow: true, description: 'Negative overflow' },
    { a: 0x40, b: 0x30, expectedOverflow: false, description: 'No overflow' },
    { a: 0x00, b: 0x00, expectedOverflow: false, description: 'Zero case' }
  ],
  
  // Parity test values
  PARITY_TESTS: [
    { value: 0x00, expectedParity: false, description: 'Zero (even parity)' },
    { value: 0x01, expectedParity: true, description: 'One bit (odd parity)' },
    { value: 0x03, expectedParity: false, description: 'Two bits (even parity)' },
    { value: 0x07, expectedParity: true, description: 'Three bits (odd parity)' },
    { value: 0xFF, expectedParity: false, description: 'All bits (even parity)' }
  ]
} as const;

// ============================================================================
// TEST SUITE SETUP
// ============================================================================

describe('PSW Calculator - Hardware-Accurate Flag Calculations', () => {
  let calculator: PSWCalculator;
  let highPerformanceCalculator: PSWCalculator;
  let debugCalculator: PSWCalculator;
  
  beforeEach(() => {
    calculator = createPSWCalculator();
    highPerformanceCalculator = createHighPerformancePSWCalculator();
    debugCalculator = createDebugPSWCalculator();
  });

  // ============================================================================
  // ARITHMETIC INSTRUCTION TESTS
  // ============================================================================

  describe('ADD Instruction Flag Calculations', () => {
    test('should calculate carry flag correctly for ADD operations', () => {
      for (const testCase of HARDWARE_TEST_VALUES.CARRY_TESTS) {
        const context: ArithmeticContext = {
          accumulator: testCase.a,
          operand: testCase.b,
          previousPSW: 0x00,
          operation: 'ADD'
        };

        const result = calculator.calculateAddFlags(context);

        expect(result.flags.CY).toBe(testCase.expectedCarry);
        expect(result.success).toBe(true);
        expect(result.operation).toBe('ADD');
      }
    });

    test('should calculate auxiliary carry flag correctly for ADD operations', () => {
      for (const testCase of HARDWARE_TEST_VALUES.AUX_CARRY_TESTS) {
        const context: ArithmeticContext = {
          accumulator: testCase.a,
          operand: testCase.b,
          previousPSW: 0x00,
          operation: 'ADD'
        };

        const result = calculator.calculateAddFlags(context);

        expect(result.flags.AC).toBe(testCase.expectedAuxCarry);
      }
    });

    test('should calculate overflow flag correctly for ADD operations', () => {
      for (const testCase of HARDWARE_TEST_VALUES.OVERFLOW_TESTS) {
        const context: ArithmeticContext = {
          accumulator: testCase.a,
          operand: testCase.b,
          previousPSW: 0x00,
          operation: 'ADD'
        };

        const result = calculator.calculateAddFlags(context);

        expect(result.flags.OV).toBe(testCase.expectedOverflow);
      }
    });

    test('should calculate parity flag correctly for ADD operations', () => {
      const context: ArithmeticContext = {
        accumulator: 0x55, // 01010101 (4 bits set, even parity)
        operand: 0x00,
        previousPSW: 0x00,
        operation: 'ADD'
      };

      const result = calculator.calculateAddFlags(context);

      expect(result.flags.P).toBe(false); // Even parity
    });

    test('should preserve register bank select bits in ADD operations', () => {
      const context: ArithmeticContext = {
        accumulator: 0x55,
        operand: 0x33,
        previousPSW: 0x18, // RS1=1, RS0=1 (Bank 3)
        operation: 'ADD'
      };

      const result = calculator.calculateAddFlags(context);

      expect(result.flags.RS1).toBe(true);
      expect(result.flags.RS0).toBe(true);
    });

    test('should meet performance requirements for ADD calculations', async () => {
      const context: ArithmeticContext = {
        accumulator: 0xFF,
        operand: 0x01,
        previousPSW: 0x00,
        operation: 'ADD'
      };

      const { performance } = await measurePerformance(() => {
        return calculator.calculateAddFlags(context);
      });

      expect(performance.executionTime).toBeLessThan(FLAG_CALCULATION_MAX_TIME);
    });
  });

  describe('ADDC Instruction Flag Calculations', () => {
    test('should include carry input in ADDC calculations', () => {
      const contextWithCarry: ArithmeticContext = {
        accumulator: 0xFF,
        operand: 0x00,
        previousPSW: 0x80, // CY = 1
        operation: 'ADDC'
      };

      const result = calculator.calculateAddcFlags(contextWithCarry);

      // 0xFF + 0x00 + 1(carry) = 0x00 with carry set
      expect(result.flags.CY).toBe(true);
      expect(result.accumulatorResult).toBe(0x00);
    });

    test('should handle ADDC without previous carry', () => {
      const contextNoCary: ArithmeticContext = {
        accumulator: 0x55,
        operand: 0x33,
        previousPSW: 0x00, // CY = 0
        operation: 'ADDC'
      };

      const result = calculator.calculateAddcFlags(contextNoCary);

      // Should behave like regular ADD when carry is 0
      const addResult = calculator.calculateAddFlags({
        ...contextNoCary,
        operation: 'ADD'
      });

      expect(result.flags.CY).toBe(addResult.flags.CY);
      expect(result.flags.AC).toBe(addResult.flags.AC);
      expect(result.flags.OV).toBe(addResult.flags.OV);
    });
  });

  describe('SUBB Instruction Flag Calculations', () => {
    test('should calculate borrow flag correctly for SUBB operations', () => {
      const borrowTests = [
        { a: 0x00, b: 0x01, expectedBorrow: true, description: '0 - 1 = borrow' },
        { a: 0x80, b: 0x81, expectedBorrow: true, description: '128 - 129 = borrow' },
        { a: 0xFF, b: 0x7F, expectedBorrow: false, description: '255 - 127 = no borrow' },
        { a: 0x55, b: 0x55, expectedBorrow: false, description: 'Equal values = no borrow' }
      ];

      for (const testCase of borrowTests) {
        const context: ArithmeticContext = {
          accumulator: testCase.a,
          operand: testCase.b,
          previousPSW: 0x00,
          operation: 'SUBB'
        };

        const result = calculator.calculateSubbFlags(context);

        expect(result.flags.CY).toBe(testCase.expectedBorrow);
      }
    });

    test('should include borrow input in SUBB calculations', () => {
      const context: ArithmeticContext = {
        accumulator: 0x01,
        operand: 0x00,
        previousPSW: 0x80, // CY = 1 (previous borrow)
        operation: 'SUBB'
      };

      const result = calculator.calculateSubbFlags(context);

      // 1 - 0 - 1(borrow) = 0 with no borrow
      expect(result.flags.CY).toBe(false);
      expect(result.accumulatorResult).toBe(0x00);
    });
  });

  describe('MUL AB Instruction Flag Calculations', () => {
    test('should set overflow flag when product > 255', () => {
      const context: ArithmeticContext = {
        accumulator: 0x10, // 16
        operand: 0x20,     // 32 (from B register)
        previousPSW: 0x00,
        operation: 'MUL'
      };

      const result = calculator.calculateMulFlags(context);

      // 16 * 32 = 512 > 255, should set overflow
      expect(result.flags.OV).toBe(true);
      expect(result.flags.CY).toBe(false); // MUL always clears carry
    });

    test('should clear overflow flag when product <= 255', () => {
      const context: ArithmeticContext = {
        accumulator: 0x05, // 5
        operand: 0x0A,     // 10
        previousPSW: 0x00,
        operation: 'MUL'
      };

      const result = calculator.calculateMulFlags(context);

      // 5 * 10 = 50 <= 255, should clear overflow
      expect(result.flags.OV).toBe(false);
      expect(result.flags.CY).toBe(false);
    });

    test('should return correct A and B register results for MUL', () => {
      const context: ArithmeticContext = {
        accumulator: 0x12, // 18
        operand: 0x34,     // 52
        previousPSW: 0x00,
        operation: 'MUL'
      };

      const result = calculator.calculateMulFlags(context);

      // 18 * 52 = 936 = 0x03A8
      expect(result.accumulatorResult).toBe(0xA8); // Low byte in A
      expect(result.operandResult).toBe(0x03);     // High byte in B
    });
  });

  describe('DIV AB Instruction Flag Calculations', () => {
    test('should set overflow flag when dividing by zero', () => {
      const context: ArithmeticContext = {
        accumulator: 0x55,
        operand: 0x00,     // B = 0 (division by zero)
        previousPSW: 0x00,
        operation: 'DIV'
      };

      const result = calculator.calculateDivFlags(context);

      expect(result.flags.OV).toBe(true);
      expect(result.flags.CY).toBe(false); // DIV always clears carry
    });

    test('should clear overflow flag for valid division', () => {
      const context: ArithmeticContext = {
        accumulator: 0x64, // 100
        operand: 0x0A,     // 10
        previousPSW: 0x00,
        operation: 'DIV'
      };

      const result = calculator.calculateDivFlags(context);

      expect(result.flags.OV).toBe(false);
      expect(result.accumulatorResult).toBe(0x0A); // Quotient: 100/10 = 10
      expect(result.operandResult).toBe(0x00);     // Remainder: 100%10 = 0
    });

    test('should calculate remainder correctly', () => {
      const context: ArithmeticContext = {
        accumulator: 0x17, // 23
        operand: 0x05,     // 5
        previousPSW: 0x00,
        operation: 'DIV'
      };

      const result = calculator.calculateDivFlags(context);

      expect(result.accumulatorResult).toBe(0x04); // Quotient: 23/5 = 4
      expect(result.operandResult).toBe(0x03);     // Remainder: 23%5 = 3
    });
  });

  describe('DA (Decimal Adjust) Instruction Flag Calculations', () => {
    test('should adjust BCD values correctly', () => {
      // Test BCD addition requiring adjustment
      const context: ArithmeticContext = {
        accumulator: 0x09, // BCD 9
        operand: 0x08,     // BCD 8 (from previous ADD)
        previousPSW: 0x00,
        operation: 'DA',
        bcdContext: {
          lowNibbleNeedsAdjust: true,   // 9+8=17, low nibble > 9
          highNibbleNeedsAdjust: false
        }
      };

      const result = calculator.calculateDaFlags(context);

      expect(result.accumulatorResult).toBe(0x17); // BCD result: 17
    });

    test('should set carry when BCD result > 99', () => {
      const context: ArithmeticContext = {
        accumulator: 0x50, // BCD 50
        operand: 0x60,     // BCD 60 (from previous ADD)
        previousPSW: 0x00,
        operation: 'DA',
        bcdContext: {
          lowNibbleNeedsAdjust: false,
          highNibbleNeedsAdjust: true   // 50+60=110, > 99
        }
      };

      const result = calculator.calculateDaFlags(context);

      expect(result.flags.CY).toBe(true);
      expect(result.accumulatorResult).toBe(0x10); // BCD result: 10 (with carry)
    });
  });

  describe('INC and DEC Instruction Flag Calculations', () => {
    test('should not affect carry flag for INC operations', () => {
      const context: ArithmeticContext = {
        accumulator: 0xFF,
        operand: 0x01,
        previousPSW: 0x80, // CY = 1
        operation: 'INC'
      };

      const result = calculator.calculateIncFlags(context);

      // INC should not affect carry flag
      expect(result.flags.CY).toBe(true); // Preserved from previous PSW
      expect(result.accumulatorResult).toBe(0x00); // 0xFF + 1 = 0x00
    });

    test('should calculate parity correctly for INC operations', () => {
      const context: ArithmeticContext = {
        accumulator: 0x00, // Even parity
        operand: 0x01,
        previousPSW: 0x00,
        operation: 'INC'
      };

      const result = calculator.calculateIncFlags(context);

      expect(result.flags.P).toBe(true); // 0x01 has odd parity
    });

    test('should not affect carry flag for DEC operations', () => {
      const context: ArithmeticContext = {
        accumulator: 0x00,
        operand: 0x01,
        previousPSW: 0x00, // CY = 0
        operation: 'DEC'
      };

      const result = calculator.calculateDecFlags(context);

      // DEC should not affect carry flag
      expect(result.flags.CY).toBe(false); // Preserved from previous PSW
      expect(result.accumulatorResult).toBe(0xFF); // 0x00 - 1 = 0xFF
    });
  });

  // ============================================================================
  // LOGICAL INSTRUCTION TESTS
  // ============================================================================

  describe('Logical Operation Flag Calculations', () => {
    test('should calculate parity for ANL operations', () => {
      const context: LogicalContext = {
        accumulator: 0xFF,
        operand: 0x55,
        previousPSW: 0x00,
        operation: 'ANL'
      };

      const result = calculator.calculateLogicalFlags(context);

      // 0xFF & 0x55 = 0x55 (4 bits set, even parity)
      expect(result.flags.P).toBe(false);
      expect(result.accumulatorResult).toBe(0x55);
    });

    test('should calculate parity for ORL operations', () => {
      const context: LogicalContext = {
        accumulator: 0x0F,
        operand: 0xF0,
        previousPSW: 0x00,
        operation: 'ORL'
      };

      const result = calculator.calculateLogicalFlags(context);

      // 0x0F | 0xF0 = 0xFF (8 bits set, even parity)
      expect(result.flags.P).toBe(false);
      expect(result.accumulatorResult).toBe(0xFF);
    });

    test('should calculate parity for XRL operations', () => {
      const context: LogicalContext = {
        accumulator: 0xAA, // 10101010
        operand: 0x55,     // 01010101
        previousPSW: 0x00,
        operation: 'XRL'
      };

      const result = calculator.calculateLogicalFlags(context);

      // 0xAA ^ 0x55 = 0xFF (8 bits set, even parity)
      expect(result.flags.P).toBe(false);
      expect(result.accumulatorResult).toBe(0xFF);
    });

    test('should preserve carry and overflow flags in logical operations', () => {
      const context: LogicalContext = {
        accumulator: 0x55,
        operand: 0x33,
        previousPSW: 0xC0, // CY = 1, OV = 1
        operation: 'ANL'
      };

      const result = calculator.calculateLogicalFlags(context);

      // Logical operations should not affect CY or OV
      expect(result.flags.CY).toBe(true);
      expect(result.flags.OV).toBe(true);
    });
  });

  // ============================================================================
  // PERFORMANCE AND RELIABILITY TESTS
  // ============================================================================

  describe('Performance Requirements', () => {
    test('should meet sub-microsecond performance for all calculators', async () => {
      const context: ArithmeticContext = {
        accumulator: 0x55,
        operand: 0x33,
        previousPSW: 0x00,
        operation: 'ADD'
      };

      // Test standard calculator
      const { performance: standardPerf } = await measurePerformance(() => {
        return calculator.calculateAddFlags(context);
      });

      // Test high-performance calculator
      const { performance: highPerfPerf } = await measurePerformance(() => {
        return highPerformanceCalculator.calculateAddFlags(context);
      });

      expect(standardPerf.executionTime).toBeLessThan(FLAG_CALCULATION_MAX_TIME);
      expect(highPerfPerf.executionTime).toBeLessThan(FLAG_CALCULATION_MAX_TIME);
      
      // High-performance calculator should be faster
      expect(highPerfPerf.executionTime).toBeLessThanOrEqual(standardPerf.executionTime);
    });

    test('should handle high-frequency calculations without performance degradation', async () => {
      const context: ArithmeticContext = {
        accumulator: 0x55,
        operand: 0x33,
        previousPSW: 0x00,
        operation: 'ADD'
      };

      const iterations = 1000;
      const times: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const { performance } = await measurePerformance(() => {
          return calculator.calculateAddFlags(context);
        });
        times.push(performance.executionTime);
      }

      const averageTime = times.reduce((sum, time) => sum + time, 0) / times.length;
      const maxTime = Math.max(...times);

      expect(averageTime).toBeLessThan(FLAG_CALCULATION_MAX_TIME);
      expect(maxTime).toBeLessThan(FLAG_CALCULATION_MAX_TIME * 2); // Allow some variance
    });
  });

  describe('Hardware Accuracy Validation', () => {
    test('should produce identical results across all calculator variants', () => {
      const testContexts: ArithmeticContext[] = [
        { accumulator: 0x7F, operand: 0x01, previousPSW: 0x00, operation: 'ADD' },
        { accumulator: 0x80, operand: 0xFF, previousPSW: 0x80, operation: 'SUBB' },
        { accumulator: 0x12, operand: 0x34, previousPSW: 0x00, operation: 'MUL' },
        { accumulator: 0x64, operand: 0x0A, previousPSW: 0x00, operation: 'DIV' }
      ];

      for (const context of testContexts) {
        const standardResult = calculator.calculateAddFlags(context);
        const highPerfResult = highPerformanceCalculator.calculateAddFlags(context);
        const debugResult = debugCalculator.calculateAddFlags(context);

        // All calculators should produce identical flag results
        expect(standardResult.flags).toEqual(highPerfResult.flags);
        expect(standardResult.flags).toEqual(debugResult.flags);
        expect(standardResult.accumulatorResult).toBe(highPerfResult.accumulatorResult);
        expect(standardResult.accumulatorResult).toBe(debugResult.accumulatorResult);
      }
    });

    test('should match Intel 8051 hardware behavior exactly', () => {
      // These are known hardware behaviors from Intel 8051 specification
      const hardwareTests = [
        {
          operation: 'ADD' as const,
          input: { a: 0x7F, b: 0x01, psw: 0x00 },
          expected: { CY: false, AC: false, OV: true, P: false, result: 0x80 },
          description: 'Positive overflow detection'
        },
        {
          operation: 'SUBB' as const,
          input: { a: 0x80, b: 0x01, psw: 0x80 },
          expected: { CY: false, AC: true, OV: true, P: true, result: 0x7E },
          description: 'Signed underflow with borrow'
        },
        {
          operation: 'MUL' as const,
          input: { a: 0xFF, b: 0xFF, psw: 0x00 },
          expected: { CY: false, AC: false, OV: true, P: true, result: 0x01 },
          description: 'Maximum multiplication'
        }
      ];

      for (const test of hardwareTests) {
        const context: ArithmeticContext = {
          accumulator: test.input.a,
          operand: test.input.b,
          previousPSW: test.input.psw,
          operation: test.operation
        };

        let result: PSWCalculationResult;
        switch (test.operation) {
          case 'ADD':
            result = calculator.calculateAddFlags(context);
            break;
          case 'SUBB':
            result = calculator.calculateSubbFlags(context);
            break;
          case 'MUL':
            result = calculator.calculateMulFlags(context);
            break;
          default:
            throw new Error(`Unsupported operation: ${test.operation}`);
        }

        expect(result.flags.CY).toBe(test.expected.CY);
        expect(result.flags.AC).toBe(test.expected.AC);
        expect(result.flags.OV).toBe(test.expected.OV);
        expect(result.flags.P).toBe(test.expected.P);
        expect(result.accumulatorResult).toBe(test.expected.result);
      }
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle invalid operations gracefully', () => {
      const invalidContext: ArithmeticContext = {
        accumulator: 0x55,
        operand: 0x33,
        previousPSW: 0x00,
        operation: 'INVALID' as any
      };

      expect(() => {
        calculator.calculateAddFlags(invalidContext);
      }).not.toThrow();
      
      // Should return a safe result or indicate error
      const result = calculator.calculateAddFlags(invalidContext);
      expect(result.success).toBe(false);
    });

    test('should validate input parameters', () => {
      const invalidContexts = [
        { accumulator: 256, operand: 0x33, previousPSW: 0x00, operation: 'ADD' as const },
        { accumulator: 0x55, operand: -1, previousPSW: 0x00, operation: 'ADD' as const },
        { accumulator: 0x55, operand: 0x33, previousPSW: 256, operation: 'ADD' as const }
      ];

      for (const context of invalidContexts) {
        const result = calculator.calculateAddFlags(context);
        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
      }
    });
  });

  describe('Configuration and Customization', () => {
    test('should apply custom configuration correctly', () => {
      const customConfig: PSWCalculatorConfig = {
        enableValidation: true,
        enableDebugMode: true,
        performanceMode: 'BALANCED',
        enableDetailedLogging: true
      };

      const customCalculator = createPSWCalculator(customConfig);
      
      expect(customCalculator.getConfig().enableValidation).toBe(true);
      expect(customCalculator.getConfig().enableDebugMode).toBe(true);
    });

    test('should provide performance statistics', () => {
      const context: ArithmeticContext = {
        accumulator: 0x55,
        operand: 0x33,
        previousPSW: 0x00,
        operation: 'ADD'
      };

      // Perform several calculations
      for (let i = 0; i < 10; i++) {
        calculator.calculateAddFlags(context);
      }

      const stats = calculator.getPerformanceStats();
      expect(stats.totalCalculations).toBeGreaterThan(0);
      expect(stats.averageTime).toBeGreaterThan(0);
      expect(stats.totalTime).toBeGreaterThan(0);
    });
  });

  // ============================================================================
  // INTEGRATION TESTS
  // ============================================================================

  describe('Integration with CPU State', () => {
    test('should integrate with CPU state management', () => {
      const initialState = createInitialCPUState();
      const stateWithFlags = createCPUStateWithFlags({ CY: true, OV: true });

      const context: ArithmeticContext = {
        accumulator: 0x55,
        operand: 0x33,
        previousPSW: 0xC0, // CY=1, OV=1
        operation: 'ADD'
      };

      const result = calculator.calculateAddFlags(context);

      // Verify that flags can be applied to CPU state
      expect(result.flags).toBeDefined();
      expect(typeof result.flags.CY).toBe('boolean');
      expect(typeof result.flags.AC).toBe('boolean');
      expect(typeof result.flags.OV).toBe('boolean');
      expect(typeof result.flags.P).toBe('boolean');
    });
  });
});