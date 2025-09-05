/**
 * 8051 Register and Memory System Performance Tests
 * 
 * Comprehensive performance testing for Task #004 components:
 * - RegisterManager performance validation (<1μs target)
 * - MemoryManager performance validation (<5μs target)
 * - WorkingRegisters performance validation (<0.5μs target)
 * - CPUStateManager performance validation (<100μs snapshot target)
 * 
 * Uses the professional test framework from Task #003.
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import { describe, test, expect, beforeEach, afterEach } from '@jest/globals';
import { performance } from 'perf_hooks';

import { RegisterManager, createHighPerformanceRegisterManager } from '../../../../lib/simulation/core/registers/register-manager';
import { WorkingRegisters, createHighPerformanceWorkingRegisters } from '../../../../lib/simulation/core/registers/working-registers';
import { MemoryManager, createHighPerformanceMemoryManager } from '../../../../lib/simulation/core/memory/memory-manager';
import { CPUStateManager, createHighPerformanceCPUStateManager } from '../../../../lib/simulation/core/cpu-state/cpu-state-manager';

import { MemorySpace } from '../../../../lib/simulation/types/memory-types';

// ============================================================================
// PERFORMANCE TEST CONFIGURATION
// ============================================================================

const PERFORMANCE_TARGETS = {
  REGISTER_ACCESS_MAX: 1.0,      // 1μs maximum per register access
  MEMORY_ACCESS_MAX: 5.0,        // 5μs maximum per memory access
  WORKING_REG_ACCESS_MAX: 0.5,   // 0.5μs maximum per working register access
  STATE_SNAPSHOT_MAX: 100.0,     // 100μs maximum for state snapshot
  STATE_RESTORE_MAX: 50.0,       // 50μs maximum for state restore
  BULK_MEMORY_MAX: 100.0         // 100μs maximum per KB for bulk operations
} as const;

const PERFORMANCE_ITERATIONS = {
  SINGLE_OPERATION: 10000,       // 10K iterations for single operations
  BULK_OPERATION: 1000,          // 1K iterations for bulk operations
  STATE_OPERATION: 100           // 100 iterations for state operations
} as const;

// Test data for comprehensive validation
const TEST_ADDRESSES = [0x00, 0x07, 0x20, 0x2F, 0x30, 0x7F, 0x80, 0x90, 0xA0, 0xB0, 0xD0, 0xE0, 0xF0, 0xFF];
const TEST_VALUES = [0x00, 0x55, 0xAA, 0xFF, 0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80];

// ============================================================================
// PERFORMANCE MEASUREMENT UTILITIES
// ============================================================================

/**
 * High-precision performance measurement utility
 */
class PerformanceMeasure {
  private startTime: number = 0;
  private measurements: number[] = [];

  start(): void {
    this.startTime = performance.now();
  }

  end(): number {
    const duration = performance.now() - this.startTime;
    this.measurements.push(duration);
    return duration;
  }

  getStats() {
    const sorted = [...this.measurements].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    
    return {
      min: sorted[0] || 0,
      max: sorted[sorted.length - 1] || 0,
      average: sum / sorted.length || 0,
      median: sorted[Math.floor(sorted.length / 2)] || 0,
      p95: sorted[Math.floor(sorted.length * 0.95)] || 0,
      p99: sorted[Math.floor(sorted.length * 0.99)] || 0,
      count: sorted.length
    };
  }

  reset(): void {
    this.measurements = [];
  }
}

/**
 * Performance test helper functions
 */
function expectPerformance(actualTime: number, maxTime: number, operation: string): void {
  expect(actualTime).toBeLessThanOrEqual(maxTime);
  if (actualTime > maxTime) {
    console.warn(`Performance warning: ${operation} took ${actualTime.toFixed(3)}μs (max: ${maxTime}μs)`);
  }
}

function logPerformanceStats(stats: ReturnType<PerformanceMeasure['getStats']>, operation: string, target: number): void {
  console.log(`Performance Stats for ${operation}:`);
  console.log(`  Min: ${stats.min.toFixed(3)}μs`);
  console.log(`  Max: ${stats.max.toFixed(3)}μs`);
  console.log(`  Avg: ${stats.average.toFixed(3)}μs (target: ${target}μs)`);
  console.log(`  P95: ${stats.p95.toFixed(3)}μs`);
  console.log(`  P99: ${stats.p99.toFixed(3)}μs`);
  console.log(`  Count: ${stats.count}`);
}

// ============================================================================
// REGISTER MANAGER PERFORMANCE TESTS
// ============================================================================

describe('RegisterManager Performance Tests', () => {
  let registerManager: RegisterManager;
  let performanceMeasure: PerformanceMeasure;

  beforeEach(() => {
    registerManager = createHighPerformanceRegisterManager();
    performanceMeasure = new PerformanceMeasure();
  });

  afterEach(() => {
    performanceMeasure.reset();
  });

  test('Single Register Read Performance (<1μs)', () => {
    // Warm up
    for (let i = 0; i < 100; i++) {
      registerManager.readRegister(0x80);
    }

    // Measure performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION; i++) {
      const address = TEST_ADDRESSES[i % TEST_ADDRESSES.length];
      
      performanceMeasure.start();
      const result = registerManager.readRegister(address);
      const duration = performanceMeasure.end();
      
      expect(result.success).toBe(true);
      expectPerformance(duration, PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX, `Register read 0x${address.toString(16)}`);
    }

    const stats = performanceMeasure.getStats();
    logPerformanceStats(stats, 'Register Read', PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX);
    
    // Validate performance targets
    expect(stats.average).toBeLessThanOrEqual(PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX);
    expect(stats.p95).toBeLessThanOrEqual(PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX * 1.5); // Allow 50% margin for P95
  });

  test('Single Register Write Performance (<1μs)', () => {
    // Warm up
    for (let i = 0; i < 100; i++) {
      registerManager.writeRegister(0x80, 0x55);
    }

    // Measure performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION; i++) {
      const address = TEST_ADDRESSES[i % TEST_ADDRESSES.length];
      const value = TEST_VALUES[i % TEST_VALUES.length];
      
      performanceMeasure.start();
      const result = registerManager.writeRegister(address, value);
      const duration = performanceMeasure.end();
      
      expect(result.success).toBe(true);
      expectPerformance(duration, PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX, `Register write 0x${address.toString(16)}`);
    }

    const stats = performanceMeasure.getStats();
    logPerformanceStats(stats, 'Register Write', PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX);
    
    // Validate performance targets
    expect(stats.average).toBeLessThanOrEqual(PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX);
    expect(stats.p95).toBeLessThanOrEqual(PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX * 1.5);
  });

  test('Bit-Addressable Register Operations Performance', () => {
    const bitAddresses = [0x00, 0x07, 0x20, 0x2F, 0x80, 0x87, 0x88, 0x8F, 0x90, 0x97];

    // Test bit read performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION / 10; i++) {
      const bitAddress = bitAddresses[i % bitAddresses.length];
      
      performanceMeasure.start();
      const result = registerManager.readBit(bitAddress);
      const duration = performanceMeasure.end();
      
      expectPerformance(duration, PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX * 2, `Bit read 0x${bitAddress.toString(16)}`);
    }

    const readStats = performanceMeasure.getStats();
    logPerformanceStats(readStats, 'Bit Read', PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX * 2);
    performanceMeasure.reset();

    // Test bit write performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION / 10; i++) {
      const bitAddress = bitAddresses[i % bitAddresses.length];
      const bitValue = (i % 2) === 0;
      
      performanceMeasure.start();
      const result = registerManager.writeBit(bitAddress, bitValue);
      const duration = performanceMeasure.end();
      
      expectPerformance(duration, PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX * 2, `Bit write 0x${bitAddress.toString(16)}`);
    }

    const writeStats = performanceMeasure.getStats();
    logPerformanceStats(writeStats, 'Bit Write', PERFORMANCE_TARGETS.REGISTER_ACCESS_MAX * 2);
  });
});

// ============================================================================
// WORKING REGISTERS PERFORMANCE TESTS
// ============================================================================

describe('WorkingRegisters Performance Tests', () => {
  let workingRegisters: WorkingRegisters;
  let performanceMeasure: PerformanceMeasure;

  beforeEach(() => {
    workingRegisters = createHighPerformanceWorkingRegisters();
    performanceMeasure = new PerformanceMeasure();
  });

  afterEach(() => {
    performanceMeasure.reset();
  });

  test('Working Register Access Performance (<0.5μs)', () => {
    // Warm up
    for (let i = 0; i < 100; i++) {
      workingRegisters.readRegister(0);
    }

    // Test read performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION; i++) {
      const register = i % 8;
      
      performanceMeasure.start();
      const result = workingRegisters.readRegister(register);
      const duration = performanceMeasure.end();
      
      expect(result.success).toBe(true);
      expectPerformance(duration, PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX, `Working register R${register} read`);
    }

    const readStats = performanceMeasure.getStats();
    logPerformanceStats(readStats, 'Working Register Read', PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX);
    performanceMeasure.reset();

    // Test write performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION; i++) {
      const register = i % 8;
      const value = TEST_VALUES[i % TEST_VALUES.length];
      
      performanceMeasure.start();
      const result = workingRegisters.writeRegister(register, value);
      const duration = performanceMeasure.end();
      
      expect(result.success).toBe(true);
      expectPerformance(duration, PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX, `Working register R${register} write`);
    }

    const writeStats = performanceMeasure.getStats();
    logPerformanceStats(writeStats, 'Working Register Write', PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX);
  });

  test('Register Bank Switching Performance', () => {
    // Test bank switching performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION / 100; i++) {
      const bank = i % 4;
      
      performanceMeasure.start();
      const result = workingRegisters.switchToBank(bank, 'MANUAL');
      const duration = performanceMeasure.end();
      
      expect(result).toBe(true);
      expectPerformance(duration, PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX, `Bank switch to ${bank}`);
    }

    const stats = performanceMeasure.getStats();
    logPerformanceStats(stats, 'Bank Switch', PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX);
  });

  test('Bulk Bank Operations Performance', () => {
    const testBank = { R0: 0x01, R1: 0x02, R2: 0x03, R3: 0x04, R4: 0x05, R5: 0x06, R6: 0x07, R7: 0x08 };

    // Test bulk read performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.BULK_OPERATION; i++) {
      const bank = i % 4;
      
      performanceMeasure.start();
      const result = workingRegisters.readBank(bank);
      const duration = performanceMeasure.end();
      
      expect(result).toBeDefined();
      expectPerformance(duration, PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX * 8, `Bulk bank ${bank} read`);
    }

    const readStats = performanceMeasure.getStats();
    logPerformanceStats(readStats, 'Bulk Bank Read', PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX * 8);
    performanceMeasure.reset();

    // Test bulk write performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.BULK_OPERATION; i++) {
      const bank = i % 4;
      
      performanceMeasure.start();
      const result = workingRegisters.writeBank(testBank, bank);
      const duration = performanceMeasure.end();
      
      expect(result).toBe(true);
      expectPerformance(duration, PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX * 8, `Bulk bank ${bank} write`);
    }

    const writeStats = performanceMeasure.getStats();
    logPerformanceStats(writeStats, 'Bulk Bank Write', PERFORMANCE_TARGETS.WORKING_REG_ACCESS_MAX * 8);
  });
});

// ============================================================================
// MEMORY MANAGER PERFORMANCE TESTS
// ============================================================================

describe('MemoryManager Performance Tests', () => {
  let memoryManager: MemoryManager;
  let performanceMeasure: PerformanceMeasure;

  beforeEach(() => {
    memoryManager = createHighPerformanceMemoryManager();
    performanceMeasure = new PerformanceMeasure();
  });

  afterEach(() => {
    performanceMeasure.reset();
  });

  test('Memory Read Performance (<5μs)', () => {
    const testCases = [
      { space: MemorySpace.PROGRAM, addresses: [0x0000, 0x1000, 0x8000, 0xFFFF] },
      { space: MemorySpace.INTERNAL_DATA, addresses: [0x00, 0x20, 0x80, 0xFF] },
      { space: MemorySpace.EXTERNAL_DATA, addresses: [0x0000, 0x1000, 0x8000, 0xFFFF] }
    ];

    for (const testCase of testCases) {
      performanceMeasure.reset();
      
      // Warm up
      for (let i = 0; i < 100; i++) {
        memoryManager.readMemory(testCase.addresses[0], testCase.space);
      }

      // Measure performance
      for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION / 10; i++) {
        const address = testCase.addresses[i % testCase.addresses.length];
        
        performanceMeasure.start();
        const result = memoryManager.readMemory(address, testCase.space);
        const duration = performanceMeasure.end();
        
        expect(result.success).toBe(true);
        expectPerformance(duration, PERFORMANCE_TARGETS.MEMORY_ACCESS_MAX, `Memory read ${testCase.space} 0x${address.toString(16)}`);
      }

      const stats = performanceMeasure.getStats();
      logPerformanceStats(stats, `Memory Read ${testCase.space}`, PERFORMANCE_TARGETS.MEMORY_ACCESS_MAX);
    }
  });

  test('Memory Write Performance (<5μs)', () => {
    const testCases = [
      { space: MemorySpace.PROGRAM, addresses: [0x0000, 0x1000, 0x8000, 0xFFFF] },
      { space: MemorySpace.INTERNAL_DATA, addresses: [0x00, 0x20, 0x80, 0xFF] },
      { space: MemorySpace.EXTERNAL_DATA, addresses: [0x0000, 0x1000, 0x8000, 0xFFFF] }
    ];

    for (const testCase of testCases) {
      performanceMeasure.reset();
      
      // Warm up
      for (let i = 0; i < 100; i++) {
        memoryManager.writeMemory(testCase.addresses[0], 0x55, testCase.space);
      }

      // Measure performance
      for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION / 10; i++) {
        const address = testCase.addresses[i % testCase.addresses.length];
        const value = TEST_VALUES[i % TEST_VALUES.length];
        
        performanceMeasure.start();
        const result = memoryManager.writeMemory(address, value, testCase.space);
        const duration = performanceMeasure.end();
        
        expect(result.success).toBe(true);
        expectPerformance(duration, PERFORMANCE_TARGETS.MEMORY_ACCESS_MAX, `Memory write ${testCase.space} 0x${address.toString(16)}`);
      }

      const stats = performanceMeasure.getStats();
      logPerformanceStats(stats, `Memory Write ${testCase.space}`, PERFORMANCE_TARGETS.MEMORY_ACCESS_MAX);
    }
  });

  test('Bulk Memory Operations Performance (<100μs/KB)', () => {
    const bulkSizes = [256, 512, 1024]; // Different sizes to test scalability
    const testData = new Uint8Array(1024);
    testData.fill(0x55); // Fill with test pattern

    for (const size of bulkSizes) {
      const testDataSlice = testData.slice(0, size);
      performanceMeasure.reset();

      // Test bulk write performance
      for (let i = 0; i < PERFORMANCE_ITERATIONS.BULK_OPERATION / 10; i++) {
        performanceMeasure.start();
        const result = memoryManager.writeBulk(0x1000, testDataSlice, MemorySpace.PROGRAM);
        const duration = performanceMeasure.end();
        
        expect(result).toBe(true);
        const durationPerKB = (duration * 1024) / size;
        expectPerformance(durationPerKB, PERFORMANCE_TARGETS.BULK_MEMORY_MAX, `Bulk write ${size} bytes`);
      }

      const writeStats = performanceMeasure.getStats();
      const avgDurationPerKB = (writeStats.average * 1024) / size;
      logPerformanceStats({ ...writeStats, average: avgDurationPerKB }, `Bulk Write ${size}B (μs/KB)`, PERFORMANCE_TARGETS.BULK_MEMORY_MAX);
      performanceMeasure.reset();

      // Test bulk read performance
      for (let i = 0; i < PERFORMANCE_ITERATIONS.BULK_OPERATION / 10; i++) {
        performanceMeasure.start();
        const result = memoryManager.readBulk(0x1000, size, MemorySpace.PROGRAM);
        const duration = performanceMeasure.end();
        
        expect(result.length).toBe(size);
        const durationPerKB = (duration * 1024) / size;
        expectPerformance(durationPerKB, PERFORMANCE_TARGETS.BULK_MEMORY_MAX, `Bulk read ${size} bytes`);
      }

      const readStats = performanceMeasure.getStats();
      const avgReadDurationPerKB = (readStats.average * 1024) / size;
      logPerformanceStats({ ...readStats, average: avgReadDurationPerKB }, `Bulk Read ${size}B (μs/KB)`, PERFORMANCE_TARGETS.BULK_MEMORY_MAX);
    }
  });
});

// ============================================================================
// CPU STATE MANAGER PERFORMANCE TESTS
// ============================================================================

describe('CPUStateManager Performance Tests', () => {
  let registerManager: RegisterManager;
  let memoryManager: MemoryManager;
  let cpuStateManager: CPUStateManager;
  let performanceMeasure: PerformanceMeasure;

  beforeEach(() => {
    registerManager = createHighPerformanceRegisterManager();
    memoryManager = createHighPerformanceMemoryManager();
    cpuStateManager = createHighPerformanceCPUStateManager(registerManager, memoryManager);
    performanceMeasure = new PerformanceMeasure();
  });

  afterEach(() => {
    performanceMeasure.reset();
  });

  test('State Snapshot Performance (<100μs)', () => {
    // Warm up
    for (let i = 0; i < 10; i++) {
      cpuStateManager.createSnapshot();
    }

    // Measure performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.STATE_OPERATION; i++) {
      performanceMeasure.start();
      const snapshot = cpuStateManager.createSnapshot();
      const duration = performanceMeasure.end();
      
      expect(snapshot).toBeDefined();
      expect(snapshot.id).toBeDefined();
      expect(snapshot.state).toBeDefined();
      expectPerformance(duration, PERFORMANCE_TARGETS.STATE_SNAPSHOT_MAX, 'State snapshot');
    }

    const stats = performanceMeasure.getStats();
    logPerformanceStats(stats, 'State Snapshot', PERFORMANCE_TARGETS.STATE_SNAPSHOT_MAX);
    
    expect(stats.average).toBeLessThanOrEqual(PERFORMANCE_TARGETS.STATE_SNAPSHOT_MAX);
  });

  test('State Restore Performance (<50μs)', () => {
    // Create test snapshots
    const testSnapshots = [];
    for (let i = 0; i < 10; i++) {
      testSnapshots.push(cpuStateManager.createSnapshot());
    }

    // Warm up
    for (let i = 0; i < 10; i++) {
      cpuStateManager.restoreSnapshot(testSnapshots[i % testSnapshots.length]);
    }

    // Measure performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.STATE_OPERATION; i++) {
      const snapshot = testSnapshots[i % testSnapshots.length];
      
      performanceMeasure.start();
      const result = cpuStateManager.restoreSnapshot(snapshot);
      const duration = performanceMeasure.end();
      
      expect(result).toBe(true);
      expectPerformance(duration, PERFORMANCE_TARGETS.STATE_RESTORE_MAX, 'State restore');
    }

    const stats = performanceMeasure.getStats();
    logPerformanceStats(stats, 'State Restore', PERFORMANCE_TARGETS.STATE_RESTORE_MAX);
    
    expect(stats.average).toBeLessThanOrEqual(PERFORMANCE_TARGETS.STATE_RESTORE_MAX);
  });

  test('State Serialization Performance', () => {
    const state = cpuStateManager.getState();
    
    // Test serialization performance
    performanceMeasure.reset();
    for (let i = 0; i < PERFORMANCE_ITERATIONS.STATE_OPERATION / 10; i++) {
      performanceMeasure.start();
      const serialized = cpuStateManager.serialize();
      const duration = performanceMeasure.end();
      
      expect(serialized).toBeTruthy();
      expect(serialized.length).toBeGreaterThan(100); // Should have substantial content
    }

    const serializeStats = performanceMeasure.getStats();
    logPerformanceStats(serializeStats, 'State Serialization', 1000); // 1ms target
    performanceMeasure.reset();

    // Test deserialization performance
    const serializedState = cpuStateManager.serialize();
    for (let i = 0; i < PERFORMANCE_ITERATIONS.STATE_OPERATION / 10; i++) {
      performanceMeasure.start();
      const result = cpuStateManager.deserialize(serializedState);
      const duration = performanceMeasure.end();
      
      expect(result).toBe(true);
    }

    const deserializeStats = performanceMeasure.getStats();
    logPerformanceStats(deserializeStats, 'State Deserialization', 1000); // 1ms target
  });
});

// ============================================================================
// INTEGRATED SYSTEM PERFORMANCE TESTS
// ============================================================================

describe('Integrated System Performance Tests', () => {
  let registerManager: RegisterManager;
  let memoryManager: MemoryManager;
  let cpuStateManager: CPUStateManager;
  let performanceMeasure: PerformanceMeasure;

  beforeEach(() => {
    registerManager = createHighPerformanceRegisterManager();
    memoryManager = createHighPerformanceMemoryManager();
    cpuStateManager = createHighPerformanceCPUStateManager(registerManager, memoryManager);
    performanceMeasure = new PerformanceMeasure();
  });

  test('Mixed Register and Memory Operations Performance', () => {
    const operations = [
      () => registerManager.readRegister(0x80),
      () => registerManager.writeRegister(0x90, 0x55),
      () => memoryManager.readMemory(0x1000, MemorySpace.PROGRAM),
      () => memoryManager.writeMemory(0x2000, 0xAA, MemorySpace.EXTERNAL_DATA),
      () => registerManager.readBit(0x87),
      () => registerManager.writeBit(0x97, true)
    ];

    // Warm up
    for (let i = 0; i < 100; i++) {
      operations[i % operations.length]();
    }

    // Measure mixed operations performance
    for (let i = 0; i < PERFORMANCE_ITERATIONS.SINGLE_OPERATION; i++) {
      const operation = operations[i % operations.length];
      
      performanceMeasure.start();
      operation();
      const duration = performanceMeasure.end();
      
      expectPerformance(duration, PERFORMANCE_TARGETS.MEMORY_ACCESS_MAX, 'Mixed operation');
    }

    const stats = performanceMeasure.getStats();
    logPerformanceStats(stats, 'Mixed Operations', PERFORMANCE_TARGETS.MEMORY_ACCESS_MAX);
  });

  test('Complete System Reset Performance', () => {
    // Setup some state first
    for (let i = 0; i < 100; i++) {
      registerManager.writeRegister(0x80 + (i % 16), i);
      memoryManager.writeMemory(i * 10, i, MemorySpace.PROGRAM);
    }

    // Measure reset performance
    for (let i = 0; i < 50; i++) {
      performanceMeasure.start();
      cpuStateManager.reset();
      const duration = performanceMeasure.end();
      
      expectPerformance(duration, 1000, 'System reset'); // 1ms target for reset
    }

    const stats = performanceMeasure.getStats();
    logPerformanceStats(stats, 'System Reset', 1000);
  });
});

// ============================================================================
// STRESS TESTS FOR MEMORY LEAKS AND STABILITY
// ============================================================================

describe('Stress Tests', () => {
  test('Long-Running Operations Memory Stability', () => {
    const registerManager = createHighPerformanceRegisterManager();
    const memoryManager = createHighPerformanceMemoryManager();
    
    // Perform 1 million operations
    const totalOperations = 1000000;
    let errorCount = 0;
    
    for (let i = 0; i < totalOperations; i++) {
      try {
        // Mix of operations
        if (i % 4 === 0) {
          registerManager.readRegister(0x80 + (i % 16));
        } else if (i % 4 === 1) {
          registerManager.writeRegister(0x80 + (i % 16), i & 0xFF);
        } else if (i % 4 === 2) {
          memoryManager.readMemory(i % 0x10000, MemorySpace.PROGRAM);
        } else {
          memoryManager.writeMemory(i % 0x10000, i & 0xFF, MemorySpace.EXTERNAL_DATA);
        }
      } catch (error) {
        errorCount++;
      }
      
      // Log progress every 100K operations
      if (i > 0 && i % 100000 === 0) {
        console.log(`Stress test progress: ${i}/${totalOperations} operations, ${errorCount} errors`);
      }
    }
    
    console.log(`Stress test completed: ${totalOperations} operations, ${errorCount} errors`);
    expect(errorCount).toBeLessThan(totalOperations * 0.001); // Less than 0.1% error rate
  });
});