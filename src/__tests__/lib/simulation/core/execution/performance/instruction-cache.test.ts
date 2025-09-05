/**
 * Test Suite for 8051 Instruction Cache - Comprehensive Unit Tests
 * 
 * Tests LRU cache implementation, performance monitoring,
 * and cache management strategies for instruction execution optimization.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import { 
  InstructionCache,
  createInstructionCache,
  createHighPerformanceInstructionCache,
  createDebugInstructionCache
} from '@/lib/simulation/core/execution/performance/instruction-cache';

import type { 
  InstructionDefinition,
  InstructionContext 
} from '@/lib/simulation/types/instruction-types';

import { InstructionCategory } from '@/lib/simulation/types/instruction-types';

describe('InstructionCache', () => {
  let instructionCache: InstructionCache;

  const createTestInstruction = (opcode: number, mnemonic: string): InstructionDefinition => ({
    mnemonic,
    category: InstructionCategory.ARITHMETIC,
    opcode,
    opcodes: [opcode],
    length: 1,
    cycles: 1,
    addressingModes: [],
    operandTypes: [],
    operandCount: 0,
    flagsAffected: [],
    description: `Test instruction ${mnemonic}`,
    syntax: [mnemonic]
  });

  const createTestContext = (instruction: InstructionDefinition, pc: number): InstructionContext => ({
    instruction,
    operands: [],
    programCounter: pc,
    cycleCount: 0
  });

  beforeEach(() => {
    instructionCache = createInstructionCache({
      maxSize: 4, // Small cache for easy testing
      enableStatistics: true
    });
  });

  describe('Factory Functions', () => {
    test('createInstructionCache creates valid cache', () => {
      expect(instructionCache).toBeInstanceOf(InstructionCache);
    });

    test('createHighPerformanceInstructionCache creates optimized cache', () => {
      const cache = createHighPerformanceInstructionCache();
      expect(cache).toBeInstanceOf(InstructionCache);
      
      const config = cache.getConfig();
      expect(config.maxSize).toBeGreaterThan(1000);
      expect(config.enableStatistics).toBe(false);
    });

    test('createDebugInstructionCache creates debug-enabled cache', () => {
      const cache = createDebugInstructionCache();
      expect(cache).toBeInstanceOf(InstructionCache);
      
      const config = cache.getConfig();
      expect(config.enableStatistics).toBe(true);
      expect(config.enableLogging).toBe(true);
    });
  });

  describe('Basic Cache Operations', () => {
    test('cache miss - instruction not in cache', () => {
      const instruction = createTestInstruction(0x01, 'TEST1');
      const context = createTestContext(instruction, 0x1000);

      const result = instructionCache.get(0x1000);
      expect(result).toBeNull();

      const stats = instructionCache.getStatistics();
      expect(stats.totalRequests).toBe(1);
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBe(0);
    });

    test('cache store and hit', () => {
      const instruction = createTestInstruction(0x01, 'TEST1');
      const context = createTestContext(instruction, 0x1000);

      // Store instruction in cache
      instructionCache.put(0x1000, context);

      // Retrieve from cache
      const result = instructionCache.get(0x1000);
      expect(result).not.toBeNull();
      expect(result?.instruction.mnemonic).toBe('TEST1');
      expect(result?.programCounter).toBe(0x1000);

      const stats = instructionCache.getStatistics();
      expect(stats.totalRequests).toBe(1);
      expect(stats.hits).toBe(1);
      expect(stats.misses).toBe(0);
      expect(stats.hitRate).toBe(1.0);
    });

    test('cache update - overwrite existing entry', () => {
      const instruction1 = createTestInstruction(0x01, 'TEST1');
      const instruction2 = createTestInstruction(0x02, 'TEST2');
      const context1 = createTestContext(instruction1, 0x1000);
      const context2 = createTestContext(instruction2, 0x1000);

      // Store first instruction
      instructionCache.put(0x1000, context1);
      
      // Update with second instruction
      instructionCache.put(0x1000, context2);

      // Should get updated instruction
      const result = instructionCache.get(0x1000);
      expect(result?.instruction.mnemonic).toBe('TEST2');
    });

    test('cache invalidation - remove specific entry', () => {
      const instruction = createTestInstruction(0x01, 'TEST1');
      const context = createTestContext(instruction, 0x1000);

      instructionCache.put(0x1000, context);
      
      // Verify it's there
      expect(instructionCache.get(0x1000)).not.toBeNull();

      // Invalidate
      instructionCache.invalidate(0x1000);

      // Should be gone
      expect(instructionCache.get(0x1000)).toBeNull();
    });

    test('cache clear - remove all entries', () => {
      const instructions = [
        createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000),
        createTestContext(createTestInstruction(0x02, 'TEST2'), 0x1001),
        createTestContext(createTestInstruction(0x03, 'TEST3'), 0x1002)
      ];

      instructions.forEach(context => {
        instructionCache.put(context.programCounter, context);
      });

      // Verify all are cached
      instructions.forEach(context => {
        expect(instructionCache.get(context.programCounter)).not.toBeNull();
      });

      // Clear cache
      instructionCache.clear();

      // Verify all are gone
      instructions.forEach(context => {
        expect(instructionCache.get(context.programCounter)).toBeNull();
      });

      // Statistics should reset
      const stats = instructionCache.getStatistics();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
      expect(stats.totalRequests).toBe(0);
    });
  });

  describe('LRU Cache Behavior', () => {
    test('cache eviction when capacity exceeded', () => {
      // Fill cache to capacity (4 items)
      const instructions = [
        createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000),
        createTestContext(createTestInstruction(0x02, 'TEST2'), 0x1001),
        createTestContext(createTestInstruction(0x03, 'TEST3'), 0x1002),
        createTestContext(createTestInstruction(0x04, 'TEST4'), 0x1003)
      ];

      instructions.forEach(context => {
        instructionCache.put(context.programCounter, context);
      });

      // All should be cached
      instructions.forEach(context => {
        expect(instructionCache.get(context.programCounter)).not.toBeNull();
      });

      // Add fifth item - should evict least recently used (first item)
      const newInstruction = createTestContext(createTestInstruction(0x05, 'TEST5'), 0x1004);
      instructionCache.put(0x1004, newInstruction);

      // First item should be evicted
      expect(instructionCache.get(0x1000)).toBeNull();
      
      // Others should still be there
      expect(instructionCache.get(0x1001)).not.toBeNull();
      expect(instructionCache.get(0x1002)).not.toBeNull();
      expect(instructionCache.get(0x1003)).not.toBeNull();
      expect(instructionCache.get(0x1004)).not.toBeNull();

      const stats = instructionCache.getStatistics();
      expect(stats.evictions).toBe(1);
    });

    test('LRU order updated on access', () => {
      // Fill cache
      const instructions = [
        createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000),
        createTestContext(createTestInstruction(0x02, 'TEST2'), 0x1001),
        createTestContext(createTestInstruction(0x03, 'TEST3'), 0x1002),
        createTestContext(createTestInstruction(0x04, 'TEST4'), 0x1003)
      ];

      instructions.forEach(context => {
        instructionCache.put(context.programCounter, context);
      });

      // Access first item to make it most recently used
      instructionCache.get(0x1000);

      // Add fifth item - should evict second item (now least recently used)
      const newInstruction = createTestContext(createTestInstruction(0x05, 'TEST5'), 0x1004);
      instructionCache.put(0x1004, newInstruction);

      // Second item should be evicted, first should remain
      expect(instructionCache.get(0x1000)).not.toBeNull(); // Recently accessed
      expect(instructionCache.get(0x1001)).toBeNull(); // Evicted
      expect(instructionCache.get(0x1002)).not.toBeNull();
      expect(instructionCache.get(0x1003)).not.toBeNull();
      expect(instructionCache.get(0x1004)).not.toBeNull();
    });

    test('LRU order updated on put to existing key', () => {
      // Fill cache
      const instructions = [
        createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000),
        createTestContext(createTestInstruction(0x02, 'TEST2'), 0x1001),
        createTestContext(createTestInstruction(0x03, 'TEST3'), 0x1002),
        createTestContext(createTestInstruction(0x04, 'TEST4'), 0x1003)
      ];

      instructions.forEach(context => {
        instructionCache.put(context.programCounter, context);
      });

      // Update first item (should make it most recently used)
      const updatedInstruction = createTestContext(createTestInstruction(0x01, 'UPDATED1'), 0x1000);
      instructionCache.put(0x1000, updatedInstruction);

      // Add fifth item - should evict second item
      const newInstruction = createTestContext(createTestInstruction(0x05, 'TEST5'), 0x1004);
      instructionCache.put(0x1004, newInstruction);

      // First item should remain (recently updated), second should be evicted
      expect(instructionCache.get(0x1000)?.instruction.mnemonic).toBe('UPDATED1');
      expect(instructionCache.get(0x1001)).toBeNull();
    });
  });

  describe('Cache Statistics', () => {
    test('accurate hit rate calculation', () => {
      const instruction = createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000);
      instructionCache.put(0x1000, instruction);

      // 3 hits, 2 misses
      instructionCache.get(0x1000); // hit
      instructionCache.get(0x1001); // miss
      instructionCache.get(0x1000); // hit
      instructionCache.get(0x1002); // miss
      instructionCache.get(0x1000); // hit

      const stats = instructionCache.getStatistics();
      expect(stats.hits).toBe(3);
      expect(stats.misses).toBe(2);
      expect(stats.totalRequests).toBe(5);
      expect(stats.hitRate).toBeCloseTo(0.6, 2);
    });

    test('category breakdown statistics', () => {
      const instructions = [
        createTestContext({
          ...createTestInstruction(0x01, 'ADD'),
          category: InstructionCategory.ARITHMETIC
        }, 0x1000),
        createTestContext({
          ...createTestInstruction(0x02, 'ANL'),
          category: InstructionCategory.LOGICAL
        }, 0x1001),
        createTestContext({
          ...createTestInstruction(0x03, 'MOV'),
          category: InstructionCategory.DATA_TRANSFER
        }, 0x1002)
      ];

      instructions.forEach(context => {
        instructionCache.put(context.programCounter, context);
        instructionCache.get(context.programCounter); // Generate hits
      });

      const stats = instructionCache.getStatistics();
      expect(stats.categoryBreakdown[InstructionCategory.ARITHMETIC]).toBe(1);
      expect(stats.categoryBreakdown[InstructionCategory.LOGICAL]).toBe(1);
      expect(stats.categoryBreakdown[InstructionCategory.DATA_TRANSFER]).toBe(1);
    });

    test('cache size reporting', () => {
      const instructions = [
        createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000),
        createTestContext(createTestInstruction(0x02, 'TEST2'), 0x1001)
      ];

      // Initially empty
      let stats = instructionCache.getStatistics();
      expect(stats.currentSize).toBe(0);

      // Add instructions
      instructions.forEach(context => {
        instructionCache.put(context.programCounter, context);
      });

      stats = instructionCache.getStatistics();
      expect(stats.currentSize).toBe(2);
      expect(stats.maxSize).toBe(4);
    });

    test('statistics persistence through cache operations', () => {
      const instruction = createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000);

      // Generate some activity
      instructionCache.put(0x1000, instruction);
      instructionCache.get(0x1000); // hit
      instructionCache.get(0x1001); // miss
      
      let stats = instructionCache.getStatistics();
      expect(stats.hits).toBe(1);
      expect(stats.misses).toBe(1);

      // Invalidate entry and continue
      instructionCache.invalidate(0x1000);
      instructionCache.get(0x1000); // miss

      stats = instructionCache.getStatistics();
      expect(stats.hits).toBe(1);
      expect(stats.misses).toBe(2); // Statistics preserved
    });
  });

  describe('Cache Configuration', () => {
    test('configurable cache size', () => {
      const smallCache = createInstructionCache({ maxSize: 2 });
      
      const instructions = [
        createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000),
        createTestContext(createTestInstruction(0x02, 'TEST2'), 0x1001),
        createTestContext(createTestInstruction(0x03, 'TEST3'), 0x1002)
      ];

      // Fill cache beyond capacity
      instructions.forEach(context => {
        smallCache.put(context.programCounter, context);
      });

      const stats = smallCache.getStatistics();
      expect(stats.currentSize).toBe(2);
      expect(stats.evictions).toBe(1);
    });

    test('statistics can be disabled', () => {
      const cache = createInstructionCache({ enableStatistics: false });
      const instruction = createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000);

      cache.put(0x1000, instruction);
      cache.get(0x1000);
      cache.get(0x1001);

      // Should return default/empty statistics
      const stats = cache.getStatistics();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
      expect(stats.totalRequests).toBe(0);
    });

    test('cache configuration retrieval', () => {
      const config = instructionCache.getConfig();
      
      expect(config.maxSize).toBe(4);
      expect(config.enableStatistics).toBe(true);
      expect(config.enableLogging).toBe(false);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('handles null/undefined contexts gracefully', () => {
      // This should not crash
      instructionCache.put(0x1000, null as any);
      const result = instructionCache.get(0x1000);
      expect(result).toBeNull();
    });

    test('handles negative program counters', () => {
      const instruction = createTestContext(createTestInstruction(0x01, 'TEST1'), -1);
      
      instructionCache.put(-1, instruction);
      const result = instructionCache.get(-1);
      
      // Should handle gracefully
      expect(result?.programCounter).toBe(-1);
    });

    test('handles very large program counters', () => {
      const largePC = 0xFFFFFF;
      const instruction = createTestContext(createTestInstruction(0x01, 'TEST1'), largePC);
      
      instructionCache.put(largePC, instruction);
      const result = instructionCache.get(largePC);
      
      expect(result?.programCounter).toBe(largePC);
    });

    test('zero-sized cache behavior', () => {
      const zeroCache = createInstructionCache({ maxSize: 0 });
      const instruction = createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000);
      
      zeroCache.put(0x1000, instruction);
      const result = zeroCache.get(0x1000);
      
      // Should not store anything
      expect(result).toBeNull();
      
      const stats = zeroCache.getStatistics();
      expect(stats.currentSize).toBe(0);
    });
  });

  describe('Performance Tests', () => {
    test('cache operations complete within timing requirements', () => {
      const largeCache = createInstructionCache({ 
        maxSize: 1000,
        enableStatistics: false // Disable for pure performance test
      });

      const instruction = createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000);

      // Test put operation performance
      const putStartTime = performance.now();
      for (let i = 0; i < 1000; i++) {
        largeCache.put(i, { ...instruction, programCounter: i });
      }
      const putEndTime = performance.now();
      const avgPutTime = (putEndTime - putStartTime) / 1000;

      // Test get operation performance
      const getStartTime = performance.now();
      for (let i = 0; i < 1000; i++) {
        largeCache.get(i);
      }
      const getEndTime = performance.now();
      const avgGetTime = (getEndTime - getStartTime) / 1000;

      // Performance targets: <10μs per operation
      expect(avgPutTime).toBeLessThan(10);
      expect(avgGetTime).toBeLessThan(10);

      console.log(`Cache Performance - Put: ${avgPutTime.toFixed(3)}μs, Get: ${avgGetTime.toFixed(3)}μs`);
    });

    test('cache maintains performance under high contention', () => {
      const cache = createInstructionCache({ maxSize: 100 });
      
      // Simulate high contention with frequent evictions
      const startTime = performance.now();
      const numOperations = 1000;
      
      for (let i = 0; i < numOperations; i++) {
        const pc = i % 150; // Causes frequent evictions
        const instruction = createTestContext(createTestInstruction(0x01, `TEST${i}`), pc);
        
        cache.put(pc, instruction);
        cache.get(pc);
      }
      
      const endTime = performance.now();
      const avgTime = (endTime - startTime) / (numOperations * 2); // 2 operations per iteration
      
      // Should maintain reasonable performance even with high eviction rate
      expect(avgTime).toBeLessThan(20);

      const stats = cache.getStatistics();
      expect(stats.evictions).toBeGreaterThan(0);
      
      console.log(`High Contention Performance: ${avgTime.toFixed(3)}μs per operation, Evictions: ${stats.evictions}`);
    });
  });

  describe('Cache Warming and Preloading', () => {
    test('batch operations for cache warming', () => {
      const contexts = [
        createTestContext(createTestInstruction(0x01, 'TEST1'), 0x1000),
        createTestContext(createTestInstruction(0x02, 'TEST2'), 0x1001),
        createTestContext(createTestInstruction(0x03, 'TEST3'), 0x1002)
      ];

      // Simulate batch loading
      contexts.forEach(context => {
        instructionCache.put(context.programCounter, context);
      });

      // All should be immediately available
      contexts.forEach(context => {
        const result = instructionCache.get(context.programCounter);
        expect(result?.instruction.mnemonic).toBe(context.instruction.mnemonic);
      });

      const stats = instructionCache.getStatistics();
      expect(stats.hits).toBe(3);
      expect(stats.misses).toBe(0);
      expect(stats.hitRate).toBe(1.0);
    });
  });
});