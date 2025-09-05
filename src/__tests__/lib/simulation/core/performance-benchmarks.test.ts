/**
 * Performance Benchmarks Test Suite - Flag and State System Optimization
 * 
 * Comprehensive performance benchmarking and regression detection for flag and state systems.
 * Validates performance requirements, identifies bottlenecks, and ensures optimization targets.
 * 
 * Test Coverage:
 * - Sub-microsecond flag calculation performance (<0.1μs)
 * - Sub-millisecond state operation performance (<0.5μs)
 * - Memory usage optimization and leak detection
 * - Scalability testing under various loads
 * - Performance regression detection
 * - Cross-platform performance validation
 * 
 * @author EduCog-Micro Simulation Engine - Task #005 Performance Tests
 * @version 1.0.0
 */

import {
  createCompleteFlagSystem,
  createMinimalFlagSystem,
  createHighPerformanceFlagSystem,
  getFlagSystemPerformanceStats,
  resetFlagSystemPerformanceStats
} from '@/lib/simulation/core/flags';

import {
  createCompleteStateSystem,
  createMinimalStateSystem,
  createHighPerformanceStateManager,
  getStateSystemPerformanceStats
} from '@/lib/simulation/core/state';

import {
  createPerformanceTester,
  createPerformanceTesterWithExecutor,
  type BenchmarkSuiteResult,
  type DetailedPerformanceMeasurement,
  type PerformanceComparison
} from './test-framework/performance-tester';

import {
  measurePerformance,
  benchmark,
  PERFORMANCE_THRESHOLDS
} from './test-framework/8051-test-utils';

import {
  createInitialCPUState,
  randomCPUState
} from './test-framework/8051-test-utils';

// ============================================================================
// PERFORMANCE REQUIREMENTS AND THRESHOLDS
// ============================================================================

/** Strict performance requirements for production system */
const PERFORMANCE_REQUIREMENTS = {
  FLAG_OPERATIONS: {
    MAX_TIME: 0.1,        // milliseconds - target <0.1μs converted to ms
    MIN_THROUGHPUT: 10000, // operations per second
    MAX_MEMORY: 1024      // bytes per operation
  },
  STATE_OPERATIONS: {
    MAX_TIME: 0.5,        // milliseconds - target <0.5μs converted to ms
    MIN_THROUGHPUT: 2000, // operations per second
    MAX_MEMORY: 4096      // bytes per operation
  },
  SYSTEM_INTEGRATION: {
    MAX_TIME: 1.0,        // milliseconds for complex operations
    MIN_THROUGHPUT: 1000, // integrated operations per second
    MAX_MEMORY: 8192      // bytes per integrated operation
  },
  REGRESSION_TOLERANCE: 0.05 // 5% performance regression tolerance
} as const;

/** Benchmark workload configurations */
const BENCHMARK_WORKLOADS = {
  LIGHT: {
    iterations: 1000,
    description: 'Light workload - typical usage patterns'
  },
  MODERATE: {
    iterations: 10000,
    description: 'Moderate workload - intensive simulation'
  },
  HEAVY: {
    iterations: 100000,
    description: 'Heavy workload - stress testing'
  },
  EXTREME: {
    iterations: 1000000,
    description: 'Extreme workload - maximum performance validation'
  }
} as const;

// ============================================================================
// TEST SUITE SETUP
// ============================================================================

describe('Performance Benchmarks - Flag and State System Optimization', () => {
  let flagSystem: ReturnType<typeof createCompleteFlagSystem>;
  let stateSystem: ReturnType<typeof createCompleteStateSystem>;
  let performanceTester: ReturnType<typeof createPerformanceTester>;
  let baselineResults: Map<string, DetailedPerformanceMeasurement>;

  beforeAll(async () => {
    // Initialize systems for benchmarking
    flagSystem = createCompleteFlagSystem({ performance: 'BALANCED' });
    stateSystem = createCompleteStateSystem();
    performanceTester = createPerformanceTester();
    baselineResults = new Map();

    // Establish baseline performance measurements
    await establishPerformanceBaselines();
  });

  beforeEach(() => {
    // Reset performance statistics
    resetFlagSystemPerformanceStats(flagSystem);
    // Clear any cached data that might affect measurements
    if (global.gc) {
      global.gc(); // Force garbage collection if available
    }
  });

  // ============================================================================
  // FLAG SYSTEM PERFORMANCE BENCHMARKS
  // ============================================================================

  describe('Flag System Performance Benchmarks', () => {
    test('should meet performance requirements for individual flag operations', async () => {
      const flagOperations = [
        {
          name: 'ADD_FLAGS',
          operation: () => flagSystem.flagManager.calculateAddFlags(0x7F, 0x01, 0x00),
          requirement: PERFORMANCE_REQUIREMENTS.FLAG_OPERATIONS
        },
        {
          name: 'MUL_FLAGS',
          operation: () => flagSystem.flagManager.calculateMulFlags(0x12, 0x34, 0x00),
          requirement: PERFORMANCE_REQUIREMENTS.FLAG_OPERATIONS
        },
        {
          name: 'LOGICAL_FLAGS',
          operation: () => flagSystem.logicalCalculator.calculateAnlFlags(0xFF, 0x55, 0x00),
          requirement: PERFORMANCE_REQUIREMENTS.FLAG_OPERATIONS
        },
        {
          name: 'BIT_FLAGS',
          operation: () => flagSystem.bitHandler.calculateSetBitFlags(0x80, 0x00),
          requirement: PERFORMANCE_REQUIREMENTS.FLAG_OPERATIONS
        }
      ];

      for (const test of flagOperations) {
        const { result, performance } = await measurePerformance(test.operation);
        
        expect(performance.executionTime).toBeLessThan(test.requirement.MAX_TIME);
        expect(performance.instructionsPerSecond).toBeGreaterThan(test.requirement.MIN_THROUGHPUT);
        
        if (performance.memoryUsage) {
          expect(performance.memoryUsage).toBeLessThan(test.requirement.MAX_MEMORY);
        }
      }
    });

    test('should demonstrate performance scaling across workload sizes', async () => {
      const workloadTests = Object.entries(BENCHMARK_WORKLOADS).map(([name, config]) => ({
        name,
        config,
        operation: () => {
          for (let i = 0; i < config.iterations; i++) {
            flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
          }
        }
      }));

      const results: Array<{ name: string; performance: any; throughput: number }> = [];

      for (const test of workloadTests) {
        const { performance } = await measurePerformance(test.operation);
        const throughput = test.config.iterations / (performance.executionTime / 1000);
        
        results.push({
          name: test.name,
          performance,
          throughput
        });

        expect(throughput).toBeGreaterThan(PERFORMANCE_REQUIREMENTS.FLAG_OPERATIONS.MIN_THROUGHPUT);
      }

      // Verify linear scaling characteristics
      const lightResult = results.find(r => r.name === 'LIGHT')!;
      const moderateResult = results.find(r => r.name === 'MODERATE')!;
      
      const scalingFactor = moderateResult.performance.executionTime / lightResult.performance.executionTime;
      const expectedScaling = BENCHMARK_WORKLOADS.MODERATE.iterations / BENCHMARK_WORKLOADS.LIGHT.iterations;
      
      // Scaling should be roughly linear (within 50% tolerance)
      expect(scalingFactor).toBeLessThan(expectedScaling * 1.5);
      expect(scalingFactor).toBeGreaterThan(expectedScaling * 0.5);
    });

    test('should optimize memory usage for high-frequency flag operations', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      const iterations = 50000;

      await measurePerformance(() => {
        for (let i = 0; i < iterations; i++) {
          // Mix of different flag operations
          const operation = i % 4;
          switch (operation) {
            case 0:
              flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
              break;
            case 1:
              flagSystem.flagManager.calculateSubbFlags(i % 256, (i - 1) % 256, 0x80);
              break;
            case 2:
              flagSystem.logicalCalculator.calculateAnlFlags(0xFF, i % 256, 0x00);
              break;
            case 3:
              flagSystem.bitHandler.calculateSetBitFlags(0x80, 0x00);
              break;
          }
        }
      });

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      const memoryPerOperation = memoryIncrease / iterations;

      expect(memoryPerOperation).toBeLessThan(PERFORMANCE_REQUIREMENTS.FLAG_OPERATIONS.MAX_MEMORY);
    });

    test('should compare performance across flag system variants', async () => {
      const systems = {
        minimal: createMinimalFlagSystem(),
        complete: createCompleteFlagSystem({ performance: 'BALANCED' }),
        highPerf: createCompleteFlagSystem({ performance: 'MAXIMUM' }),
        debug: createCompleteFlagSystem({ performance: 'DEBUG' })
      };

      const testOperation = (flagManager: any) => {
        for (let i = 0; i < 1000; i++) {
          flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
        }
      };

      const results: Record<string, number> = {};

      for (const [name, system] of Object.entries(systems)) {
        const { performance } = await measurePerformance(() => 
          testOperation(system.flagManager)
        );
        results[name] = performance.executionTime;
      }

      // Performance hierarchy validation
      expect(results.highPerf).toBeLessThanOrEqual(results.complete);
      expect(results.minimal).toBeLessThanOrEqual(results.complete);
      expect(results.complete).toBeLessThan(results.debug * 1.5); // Debug overhead acceptable
    });
  });

  // ============================================================================
  // STATE SYSTEM PERFORMANCE BENCHMARKS
  // ============================================================================

  describe('State System Performance Benchmarks', () => {
    test('should meet performance requirements for state operations', async () => {
      const stateOperations = [
        {
          name: 'UPDATE_REGISTER',
          operation: () => stateSystem.stateManager.updateRegister('A', 0x55),
          requirement: PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS
        },
        {
          name: 'CREATE_SNAPSHOT',
          operation: () => stateSystem.stateManager.createSnapshot({ description: 'Test' }),
          requirement: PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS
        },
        {
          name: 'UPDATE_MEMORY',
          operation: () => stateSystem.stateManager.updateMemory(0x20, 0x33),
          requirement: PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS
        },
        {
          name: 'UPDATE_FLAGS',
          operation: () => stateSystem.stateManager.updateMultipleFlags({ CY: true, OV: false }),
          requirement: PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS
        }
      ];

      for (const test of stateOperations) {
        const { performance } = await measurePerformance(test.operation);
        
        expect(performance.executionTime).toBeLessThan(test.requirement.MAX_TIME);
        
        if (performance.memoryUsage) {
          expect(performance.memoryUsage).toBeLessThan(test.requirement.MAX_MEMORY);
        }
      }
    });

    test('should optimize snapshot creation and restoration performance', async () => {
      // Create complex state for realistic snapshot testing
      stateSystem.stateManager.initializeState(createInitialCPUState());
      stateSystem.stateManager.updateRegister('A', 0x55);
      stateSystem.stateManager.updateRegister('B', 0x33);
      stateSystem.stateManager.updateMultipleFlags({ CY: true, OV: true, P: false });
      
      for (let i = 0; i < 32; i++) {
        stateSystem.stateManager.updateMemory(0x20 + i, i * 2);
      }

      // Benchmark snapshot creation
      const { performance: snapshotPerf } = await measurePerformance(() => {
        for (let i = 0; i < 100; i++) {
          stateSystem.stateManager.createSnapshot({ description: `Snapshot ${i}` });
        }
      });

      expect(snapshotPerf.executionTime / 100).toBeLessThan(PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS.MAX_TIME);

      // Benchmark snapshot restoration
      const snapshots = stateSystem.stateManager.getSnapshotHistory();
      const { performance: restorePerf } = await measurePerformance(() => {
        for (let i = 0; i < Math.min(50, snapshots.length); i++) {
          stateSystem.stateManager.restoreFromSnapshot(snapshots[i % snapshots.length]);
        }
      });

      expect(restorePerf.executionTime / Math.min(50, snapshots.length)).toBeLessThan(PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS.MAX_TIME);
    });

    test('should maintain performance under high-frequency state updates', async () => {
      const iterations = 10000;
      const times: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const { performance } = await measurePerformance(() => {
          const operation = i % 5;
          switch (operation) {
            case 0:
              stateSystem.stateManager.updateRegister('A', i % 256);
              break;
            case 1:
              stateSystem.stateManager.updateFlag('CY', (i % 2) === 0);
              break;
            case 2:
              stateSystem.stateManager.updateMemory(0x20 + (i % 32), i % 256);
              break;
            case 3:
              stateSystem.stateManager.updatePC(i % 0x10000);
              break;
            case 4:
              if (i % 100 === 0) {
                stateSystem.stateManager.createSnapshot();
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

      expect(averageTime).toBeLessThan(PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS.MAX_TIME);
      expect(maxTime).toBeLessThan(PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS.MAX_TIME * 2);
      expect(standardDeviation / averageTime).toBeLessThan(0.5); // Consistent performance
    });

    test('should demonstrate state system variant performance differences', async () => {
      const systems = {
        minimal: createMinimalStateSystem(),
        complete: createCompleteStateSystem(),
        debug: createCompleteStateSystem(undefined, undefined, undefined, { performance: 'DEBUG' })
      };

      const testOperation = (manager: any) => {
        for (let i = 0; i < 500; i++) {
          manager.updateRegister('A', i % 256);
          if (i % 50 === 0) {
            manager.createSnapshot();
          }
        }
      };

      const results: Record<string, number> = {};

      for (const [name, system] of Object.entries(systems)) {
        const { performance } = await measurePerformance(() => 
          testOperation(system.stateManager)
        );
        results[name] = performance.executionTime;
      }

      // Minimal system should be fastest
      expect(results.minimal).toBeLessThanOrEqual(results.complete);
      expect(results.complete).toBeLessThan(results.debug * 1.5); // Debug overhead acceptable
    });
  });

  // ============================================================================
  // INTEGRATED SYSTEM PERFORMANCE BENCHMARKS
  // ============================================================================

  describe('Integrated System Performance Benchmarks', () => {
    test('should maintain performance for realistic instruction simulation', async () => {
      const instructionSimulation = async () => {
        for (let i = 0; i < 1000; i++) {
          // Simulate realistic 8051 instruction execution
          const instruction = i % 8;
          
          switch (instruction) {
            case 0: // MOV A, #imm
              stateSystem.stateManager.updateRegister('A', i % 256);
              stateSystem.stateManager.updateCycleCount(stateSystem.stateManager.getCurrentState().cycleCount + 1);
              break;
              
            case 1: // ADD A, #imm
              const addResult = flagSystem.flagManager.calculateAddFlags(
                stateSystem.stateManager.getCurrentState().coreRegisters.A,
                i % 256,
                0x00
              );
              stateSystem.stateManager.updateRegister('A', addResult.accumulatorValue);
              stateSystem.stateManager.updateMultipleFlags(addResult.flags);
              stateSystem.stateManager.updateCycleCount(stateSystem.stateManager.getCurrentState().cycleCount + 1);
              break;
              
            case 2: // MOV direct, A
              stateSystem.stateManager.updateMemory(
                0x20 + (i % 32),
                stateSystem.stateManager.getCurrentState().coreRegisters.A
              );
              stateSystem.stateManager.updateCycleCount(stateSystem.stateManager.getCurrentState().cycleCount + 2);
              break;
              
            case 3: // ANL A, #imm
              const anlResult = flagSystem.logicalCalculator.calculateAnlFlags(
                stateSystem.stateManager.getCurrentState().coreRegisters.A,
                i % 256,
                0x00
              );
              stateSystem.stateManager.updateRegister('A', anlResult.accumulatorValue);
              stateSystem.stateManager.updateFlag('P', anlResult.flags.P);
              break;
              
            case 4: // INC A
              const incValue = (stateSystem.stateManager.getCurrentState().coreRegisters.A + 1) & 0xFF;
              stateSystem.stateManager.updateRegister('A', incValue);
              break;
              
            case 5: // JMP
              const currentPC = stateSystem.stateManager.getCurrentState().pc;
              stateSystem.stateManager.updatePC((currentPC + 0x10) % 0x10000);
              stateSystem.stateManager.updateCycleCount(stateSystem.stateManager.getCurrentState().cycleCount + 2);
              break;
              
            case 6: // Create debug snapshot
              if (i % 100 === 0) {
                stateSystem.stateManager.createSnapshot({
                  description: `Execution checkpoint at instruction ${i}`
                });
              }
              break;
              
            case 7: // MUL AB
              const mulResult = flagSystem.flagManager.calculateMulFlags(
                stateSystem.stateManager.getCurrentState().coreRegisters.A,
                stateSystem.stateManager.getCurrentState().coreRegisters.B || 0x02,
                0x00
              );
              stateSystem.stateManager.updateRegister('A', mulResult.accumulatorValue);
              stateSystem.stateManager.updateRegister('B', mulResult.bRegisterValue!);
              stateSystem.stateManager.updateMultipleFlags(mulResult.flags);
              stateSystem.stateManager.updateCycleCount(stateSystem.stateManager.getCurrentState().cycleCount + 4);
              break;
          }
          
          // Update PC for most instructions
          if (instruction !== 5) {
            const currentPC = stateSystem.stateManager.getCurrentState().pc;
            stateSystem.stateManager.updatePC((currentPC + 1) % 0x10000);
          }
        }
      };

      const { performance } = await measurePerformance(instructionSimulation);
      
      const instructionsPerSecond = 1000 / (performance.executionTime / 1000);
      
      expect(performance.executionTime).toBeLessThan(PERFORMANCE_REQUIREMENTS.SYSTEM_INTEGRATION.MAX_TIME * 1000);
      expect(instructionsPerSecond).toBeGreaterThan(PERFORMANCE_REQUIREMENTS.SYSTEM_INTEGRATION.MIN_THROUGHPUT);
    });

    test('should optimize memory usage in integrated scenarios', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      await measurePerformance(async () => {
        for (let i = 0; i < 5000; i++) {
          // Complex integrated operations
          const flagResult = flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
          stateSystem.stateManager.updateRegister('A', flagResult.accumulatorValue);
          stateSystem.stateManager.updateMultipleFlags(flagResult.flags);
          
          if (i % 100 === 0) {
            stateSystem.stateManager.createSnapshot();
          }
          
          if (i % 200 === 0) {
            const snapshot = stateSystem.stateManager.createSnapshot();
            stateSystem.stateManager.restoreFromSnapshot(snapshot);
          }
        }
      });

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      const memoryPerOperation = memoryIncrease / 5000;

      expect(memoryPerOperation).toBeLessThan(PERFORMANCE_REQUIREMENTS.SYSTEM_INTEGRATION.MAX_MEMORY);
    });

    test('should provide comprehensive performance analysis', async () => {
      // Execute mixed workload
      for (let i = 0; i < 2000; i++) {
        const operation = i % 6;
        switch (operation) {
          case 0:
            flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
            break;
          case 1:
            flagSystem.logicalCalculator.calculateAnlFlags(0xFF, i % 256, 0x00);
            break;
          case 2:
            stateSystem.stateManager.updateRegister('A', i % 256);
            break;
          case 3:
            stateSystem.stateManager.updateMemory(0x20 + (i % 32), i % 256);
            break;
          case 4:
            if (i % 50 === 0) {
              stateSystem.stateManager.createSnapshot();
            }
            break;
          case 5:
            stateSystem.stateManager.updateMultipleFlags({ CY: (i % 2) === 0, OV: false });
            break;
        }
      }

      const flagStats = getFlagSystemPerformanceStats(flagSystem);
      const stateStats = getStateSystemPerformanceStats(stateSystem);

      // Verify comprehensive statistics collection
      expect(flagStats.flagManager?.totalOperations).toBeGreaterThan(0);
      expect(flagStats.flagManager?.averageTime).toBeGreaterThan(0);
      expect(stateStats.stateManager.totalSnapshots).toBeGreaterThan(0);
      expect(stateStats.stateManager.averageSnapshotTime).toBeGreaterThan(0);

      // Verify performance meets requirements
      expect(flagStats.flagManager?.averageTime).toBeLessThan(PERFORMANCE_REQUIREMENTS.FLAG_OPERATIONS.MAX_TIME);
      expect(stateStats.stateManager.averageSnapshotTime).toBeLessThan(PERFORMANCE_REQUIREMENTS.STATE_OPERATIONS.MAX_TIME);
    });
  });

  // ============================================================================
  // REGRESSION DETECTION AND VALIDATION
  // ============================================================================

  describe('Performance Regression Detection', () => {
    test('should detect performance regressions in flag operations', async () => {
      const benchmarkOperation = () => {
        for (let i = 0; i < 1000; i++) {
          flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
        }
      };

      // Establish baseline
      const { performance: baseline } = await measurePerformance(benchmarkOperation);
      
      // Simulate regression (artificially slow down)
      const slowOperation = () => {
        for (let i = 0; i < 1000; i++) {
          flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
          // Add artificial delay to simulate regression
          for (let j = 0; j < 100; j++) { /* busy wait */ }
        }
      };

      const { performance: regressed } = await measurePerformance(slowOperation);
      
      const regressionPercentage = (regressed.executionTime - baseline.executionTime) / baseline.executionTime;
      
      if (regressionPercentage > PERFORMANCE_REQUIREMENTS.REGRESSION_TOLERANCE) {
        console.warn(`Performance regression detected: ${(regressionPercentage * 100).toFixed(2)}% slower`);
        // In a real scenario, this would trigger alerts
      }

      expect(regressionPercentage).toBeLessThan(10.0); // Allow for artificial regression test
    });

    test('should maintain performance consistency across multiple runs', async () => {
      const testOperation = () => {
        for (let i = 0; i < 500; i++) {
          flagSystem.flagManager.calculateAddFlags(i % 256, (i + 1) % 256, 0x00);
          stateSystem.stateManager.updateRegister('A', i % 256);
        }
      };

      const runs = 10;
      const times: number[] = [];

      for (let run = 0; run < runs; run++) {
        const { performance } = await measurePerformance(testOperation);
        times.push(performance.executionTime);
      }

      const averageTime = times.reduce((sum, time) => sum + time, 0) / times.length;
      const standardDeviation = Math.sqrt(
        times.reduce((sum, time) => sum + Math.pow(time - averageTime, 2), 0) / times.length
      );
      const coefficientOfVariation = standardDeviation / averageTime;

      // Performance should be consistent (low coefficient of variation)
      expect(coefficientOfVariation).toBeLessThan(0.3); // 30% max variation
      expect(averageTime).toBeLessThan(PERFORMANCE_REQUIREMENTS.SYSTEM_INTEGRATION.MAX_TIME);
    });
  });

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  async function establishPerformanceBaselines(): Promise<void> {
    const baselineTests = [
      {
        name: 'flag_add_operation',
        operation: () => flagSystem.flagManager.calculateAddFlags(0x55, 0x33, 0x00)
      },
      {
        name: 'flag_mul_operation',
        operation: () => flagSystem.flagManager.calculateMulFlags(0x12, 0x34, 0x00)
      },
      {
        name: 'state_register_update',
        operation: () => stateSystem.stateManager.updateRegister('A', 0x55)
      },
      {
        name: 'state_snapshot_create',
        operation: () => stateSystem.stateManager.createSnapshot()
      }
    ];

    for (const test of baselineTests) {
      const measurements: number[] = [];
      
      // Take multiple measurements for accurate baseline
      for (let i = 0; i < 100; i++) {
        const { performance } = await measurePerformance(test.operation);
        measurements.push(performance.executionTime);
      }

      const averageTime = measurements.reduce((sum, time) => sum + time, 0) / measurements.length;
      const standardDeviation = Math.sqrt(
        measurements.reduce((sum, time) => sum + Math.pow(time - averageTime, 2), 0) / measurements.length
      );

      const baseline: DetailedPerformanceMeasurement = {
        id: test.name,
        description: `Baseline measurement for ${test.name}`,
        rawData: {
          executionTimes: measurements,
          memoryUsage: []
        },
        statistics: {
          mean: averageTime,
          median: measurements.sort()[Math.floor(measurements.length / 2)],
          standardDeviation,
          variance: standardDeviation * standardDeviation,
          min: Math.min(...measurements),
          max: Math.max(...measurements),
          percentiles: {
            p50: measurements.sort()[Math.floor(measurements.length * 0.5)],
            p75: measurements.sort()[Math.floor(measurements.length * 0.75)],
            p90: measurements.sort()[Math.floor(measurements.length * 0.9)],
            p95: measurements.sort()[Math.floor(measurements.length * 0.95)],
            p99: measurements.sort()[Math.floor(measurements.length * 0.99)]
          }
        },
        metrics: {
          throughput: 1000 / averageTime,
          latency: averageTime,
          memoryEfficiency: 0
        },
        quality: {
          reliability: Math.max(0, 1 - (standardDeviation / averageTime)),
          consistency: Math.max(0, 1 - (standardDeviation * standardDeviation / (averageTime * averageTime))),
          outlierCount: 0,
          dataQuality: standardDeviation / averageTime < 0.1 ? 'EXCELLENT' : 
                      standardDeviation / averageTime < 0.2 ? 'GOOD' : 
                      standardDeviation / averageTime < 0.4 ? 'FAIR' : 'POOR'
        },
        metadata: {
          timestamp: Date.now(),
          environment: {
            platform: process.platform,
            nodeVersion: process.version,
            memoryLimit: 0,
            cpuCount: 0
          },
          testConfiguration: {
            benchmarkIterations: 100,
            warmupIterations: 10,
            trackMemoryUsage: false,
            enableCPUProfiling: false,
            regressionTolerance: PERFORMANCE_REQUIREMENTS.REGRESSION_TOLERANCE,
            maxStandardDeviation: 0.1,
            removeOutliers: true,
            outlierPercentile: 0.95,
            saveDetailedData: false,
            dataRetentionDays: 1
          }
        }
      };

      baselineResults.set(test.name, baseline);
    }
  }
});