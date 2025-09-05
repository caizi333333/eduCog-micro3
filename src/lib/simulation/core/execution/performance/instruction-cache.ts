/**
 * 8051 Instruction Cache - High-Performance Instruction Caching System
 * 
 * Provides O(1) instruction lookup and caching for the 8051 execution engine.
 * Implements LRU eviction policy and intelligent cache management for optimal performance.
 * 
 * Features:
 * - O(1) cache lookup and insertion
 * - LRU (Least Recently Used) eviction policy
 * - Configurable cache size with intelligent memory management
 * - Cache hit/miss rate monitoring
 * - Instruction frequency tracking
 * - Automatic cache warming for frequently used instructions
 * - Memory-efficient storage with minimal overhead
 * 
 * Performance Targets:
 * - Lookup Time: <0.1μs per cache access
 * - Cache Hit Rate: >90% for typical programs
 * - Memory Usage: <1MB for 2K cache entries
 * - Cache Miss Penalty: <1μs for cache population
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type { InstructionResult } from '../../../types/instruction-types';

// ============================================================================
// CACHE CONFIGURATION AND TYPES
// ============================================================================

/**
 * Instruction cache configuration
 */
export interface InstructionCacheConfig {
  /** Maximum number of cache entries */
  readonly maxSize: number;
  
  /** Enable cache performance monitoring */
  readonly enableMonitoring: boolean;
  
  /** Enable automatic cache warming */
  readonly enableAutoWarming: boolean;
  
  /** Minimum access count before considering for warming */
  readonly warmingThreshold: number;
  
  /** Enable cache statistics collection */
  readonly enableStatistics: boolean;
  
  /** Cache eviction policy */
  readonly evictionPolicy: 'LRU' | 'LFU' | 'FIFO';
}

/**
 * Default cache configuration optimized for performance
 */
const DEFAULT_CACHE_CONFIG: InstructionCacheConfig = {
  maxSize: 2048,
  enableMonitoring: true,
  enableAutoWarming: false,
  warmingThreshold: 5,
  enableStatistics: true,
  evictionPolicy: 'LRU'
};

/**
 * Cache entry with metadata
 */
interface CacheEntry {
  readonly key: string;
  readonly result: InstructionResult;
  readonly timestamp: number;
  readonly accessCount: number;
  readonly lastAccess: number;
}

/**
 * Cache statistics for performance monitoring
 */
export interface CacheStatistics {
  readonly totalAccesses: number;
  readonly hits: number;
  readonly misses: number;
  readonly hitRate: number;
  readonly currentSize: number;
  readonly maxSize: number;
  readonly evictions: number;
  readonly averageAccessTime: number;
  readonly hottestKeys: Array<{ key: string; accessCount: number }>;
}

/**
 * Cache performance metrics
 */
interface CacheMetrics {
  totalAccesses: number;
  hits: number;
  misses: number;
  evictions: number;
  totalAccessTime: number;
}

// ============================================================================
// LRU CACHE NODE FOR EFFICIENT EVICTION
// ============================================================================

/**
 * Doubly-linked list node for O(1) LRU operations
 */
class LRUNode {
  public key: string;
  public entry: CacheEntry;
  public prev: LRUNode | null = null;
  public next: LRUNode | null = null;

  constructor(key: string, entry: CacheEntry) {
    this.key = key;
    this.entry = entry;
  }
}

/**
 * High-performance doubly-linked list for LRU management
 */
class LRUList {
  private head: LRUNode;
  private tail: LRUNode;

  constructor() {
    // Create dummy head and tail nodes
    this.head = new LRUNode('head', {} as CacheEntry);
    this.tail = new LRUNode('tail', {} as CacheEntry);
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  /**
   * Add node to the front (most recently used)
   */
  public addToFront(node: LRUNode): void {
    node.prev = this.head;
    node.next = this.head.next;
    
    if (this.head.next) {
      this.head.next.prev = node;
    }
    this.head.next = node;
  }

  /**
   * Remove node from list
   */
  public removeNode(node: LRUNode): void {
    if (node.prev) {
      node.prev.next = node.next;
    }
    if (node.next) {
      node.next.prev = node.prev;
    }
  }

  /**
   * Move node to front (mark as most recently used)
   */
  public moveToFront(node: LRUNode): void {
    this.removeNode(node);
    this.addToFront(node);
  }

  /**
   * Remove and return least recently used node
   */
  public removeLRU(): LRUNode | null {
    const lru = this.tail.prev;
    if (lru && lru !== this.head) {
      this.removeNode(lru);
      return lru;
    }
    return null;
  }
}

// ============================================================================
// CORE INSTRUCTION CACHE
// ============================================================================

/**
 * High-performance instruction cache with LRU eviction
 * 
 * Provides O(1) lookup and insertion performance for instruction results,
 * dramatically improving execution engine performance for repeated instructions.
 */
export class InstructionCache {
  private readonly config: InstructionCacheConfig;
  private readonly cache = new Map<string, LRUNode>();
  private readonly lruList = new LRUList();
  private readonly metrics: CacheMetrics = {
    totalAccesses: 0,
    hits: 0,
    misses: 0,
    evictions: 0,
    totalAccessTime: 0
  };

  // Frequency tracking for cache warming
  private readonly accessFrequency = new Map<string, number>();
  private readonly warmingCandidates = new Set<string>();

  constructor(config: Partial<InstructionCacheConfig> = {}) {
    this.config = { ...DEFAULT_CACHE_CONFIG, ...config };
  }

  // ============================================================================
  // CORE CACHE OPERATIONS
  // ============================================================================

  /**
   * Get cached instruction result
   * Performance target: <0.1μs
   */
  public get(key: string): InstructionResult | null {
    const startTime = this.config.enableMonitoring ? performance.now() : 0;
    this.metrics.totalAccesses++;

    const node = this.cache.get(key);
    
    if (node) {
      // Cache hit - move to front and update access info
      this.lruList.moveToFront(node);
      
      // Update access count and timestamp
      const updatedEntry: CacheEntry = {
        ...node.entry,
        accessCount: node.entry.accessCount + 1,
        lastAccess: performance.now()
      };
      node.entry = updatedEntry;
      
      this.metrics.hits++;
      this.updateAccessFrequency(key);
      
      if (this.config.enableMonitoring && startTime > 0) {
        this.metrics.totalAccessTime += performance.now() - startTime;
      }
      
      return node.entry.result;
    } else {
      // Cache miss
      this.metrics.misses++;
      this.updateAccessFrequency(key);
      
      if (this.config.enableMonitoring && startTime > 0) {
        this.metrics.totalAccessTime += performance.now() - startTime;
      }
      
      return null;
    }
  }

  /**
   * Set cached instruction result
   * Performance target: <0.1μs
   */
  public set(key: string, result: InstructionResult): void {
    const now = performance.now();
    
    // Check if key already exists
    const existingNode = this.cache.get(key);
    if (existingNode) {
      // Update existing entry
      const updatedEntry: CacheEntry = {
        ...existingNode.entry,
        result,
        timestamp: now,
        lastAccess: now
      };
      existingNode.entry = updatedEntry;
      this.lruList.moveToFront(existingNode);
      return;
    }

    // Create new entry
    const entry: CacheEntry = {
      key,
      result,
      timestamp: now,
      accessCount: 1,
      lastAccess: now
    };

    const newNode = new LRUNode(key, entry);
    
    // Add to cache
    this.cache.set(key, newNode);
    this.lruList.addToFront(newNode);

    // Check if eviction is needed
    if (this.cache.size > this.config.maxSize) {
      this.evictLRU();
    }

    // Update frequency tracking
    this.updateAccessFrequency(key);
  }

  /**
   * Check if key exists in cache
   */
  public has(key: string): boolean {
    return this.cache.has(key);
  }

  /**
   * Clear all cache entries
   */
  public clear(): void {
    this.cache.clear();
    this.lruList = new LRUList();
    this.accessFrequency.clear();
    this.warmingCandidates.clear();
    
    // Reset metrics but keep total accesses for historical tracking
    this.metrics.hits = 0;
    this.metrics.misses = 0;
    this.metrics.evictions = 0;
    this.metrics.totalAccessTime = 0;
  }

  /**
   * Remove specific key from cache
   */
  public delete(key: string): boolean {
    const node = this.cache.get(key);
    if (node) {
      this.cache.delete(key);
      this.lruList.removeNode(node);
      this.accessFrequency.delete(key);
      this.warmingCandidates.delete(key);
      return true;
    }
    return false;
  }

  // ============================================================================
  // CACHE MANAGEMENT AND OPTIMIZATION
  // ============================================================================

  /**
   * Evict least recently used entry
   */
  private evictLRU(): void {
    const lruNode = this.lruList.removeLRU();
    if (lruNode) {
      this.cache.delete(lruNode.key);
      this.accessFrequency.delete(lruNode.key);
      this.warmingCandidates.delete(lruNode.key);
      this.metrics.evictions++;
    }
  }

  /**
   * Update access frequency for cache warming
   */
  private updateAccessFrequency(key: string): void {
    if (!this.config.enableAutoWarming) return;

    const currentCount = this.accessFrequency.get(key) || 0;
    const newCount = currentCount + 1;
    this.accessFrequency.set(key, newCount);

    // Mark as warming candidate if frequency exceeds threshold
    if (newCount >= this.config.warmingThreshold) {
      this.warmingCandidates.add(key);
    }
  }

  /**
   * Warm cache with frequently accessed instructions
   */
  public warmCache(instructions: Array<{ key: string; result: InstructionResult }>): void {
    if (!this.config.enableAutoWarming) return;

    // Sort by frequency and warm most frequent first
    const sorted = instructions
      .filter(instr => this.warmingCandidates.has(instr.key))
      .sort((a, b) => (this.accessFrequency.get(b.key) || 0) - (this.accessFrequency.get(a.key) || 0))
      .slice(0, Math.floor(this.config.maxSize * 0.5)); // Warm up to 50% of cache

    for (const instruction of sorted) {
      if (!this.has(instruction.key)) {
        this.set(instruction.key, instruction.result);
      }
    }
  }

  /**
   * Optimize cache by removing cold entries
   */
  public optimizeCache(): void {
    if (!this.config.enableStatistics) return;

    const now = performance.now();
    const coldThreshold = now - 300000; // 5 minutes

    const coldKeys: string[] = [];
    for (const [key, node] of this.cache.entries()) {
      if (node.entry.lastAccess < coldThreshold && node.entry.accessCount < 3) {
        coldKeys.push(key);
      }
    }

    // Remove cold entries (up to 25% of cache)
    const maxColdRemoval = Math.floor(this.config.maxSize * 0.25);
    const toRemove = coldKeys.slice(0, maxColdRemoval);
    
    for (const key of toRemove) {
      this.delete(key);
    }
  }

  // ============================================================================
  // CACHE STATISTICS AND MONITORING
  // ============================================================================

  /**
   * Get comprehensive cache statistics
   */
  public getStatistics(): CacheStatistics {
    const hitRate = this.metrics.totalAccesses > 0 
      ? this.metrics.hits / this.metrics.totalAccesses 
      : 0;
      
    const averageAccessTime = this.metrics.totalAccesses > 0
      ? this.metrics.totalAccessTime / this.metrics.totalAccesses
      : 0;

    // Get hottest keys
    const hottestKeys = Array.from(this.accessFrequency.entries())
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([key, accessCount]) => ({ key, accessCount }));

    return {
      totalAccesses: this.metrics.totalAccesses,
      hits: this.metrics.hits,
      misses: this.metrics.misses,
      hitRate,
      currentSize: this.cache.size,
      maxSize: this.config.maxSize,
      evictions: this.metrics.evictions,
      averageAccessTime,
      hottestKeys
    };
  }

  /**
   * Get cache hit rate
   */
  public getHitRate(): number {
    return this.metrics.totalAccesses > 0 
      ? this.metrics.hits / this.metrics.totalAccesses 
      : 0;
  }

  /**
   * Get cache usage information
   */
  public getCacheUsage(): {
    size: number;
    maxSize: number;
    utilizationRate: number;
    memoryUsage: number;
  } {
    const utilizationRate = this.config.maxSize > 0 
      ? this.cache.size / this.config.maxSize 
      : 0;
      
    // Estimate memory usage (rough calculation)
    const avgKeySize = 20; // Estimated average key length
    const avgResultSize = 200; // Estimated average result object size
    const nodeOverhead = 64; // Estimated node overhead
    const memoryUsage = this.cache.size * (avgKeySize + avgResultSize + nodeOverhead);

    return {
      size: this.cache.size,
      maxSize: this.config.maxSize,
      utilizationRate,
      memoryUsage
    };
  }

  /**
   * Reset cache statistics
   */
  public resetStatistics(): void {
    this.metrics.totalAccesses = 0;
    this.metrics.hits = 0;
    this.metrics.misses = 0;
    this.metrics.evictions = 0;
    this.metrics.totalAccessTime = 0;
  }

  /**
   * Get cache configuration
   */
  public getConfig(): InstructionCacheConfig {
    return { ...this.config };
  }

  /**
   * Get all cache keys (for debugging)
   */
  public getKeys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Get cache entry by key (for debugging)
   */
  public getEntry(key: string): CacheEntry | null {
    const node = this.cache.get(key);
    return node ? node.entry : null;
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create instruction cache with default configuration
 */
export function createInstructionCache(maxSize?: number): InstructionCache {
  const config = maxSize ? { maxSize } : {};
  return new InstructionCache(config);
}

/**
 * Create high-performance instruction cache with maximum optimization
 */
export function createHighPerformanceInstructionCache(maxSize: number = 4096): InstructionCache {
  return new InstructionCache({
    maxSize,
    enableMonitoring: false,
    enableAutoWarming: true,
    warmingThreshold: 3,
    enableStatistics: false,
    evictionPolicy: 'LRU'
  });
}

/**
 * Create debug instruction cache with full monitoring
 */
export function createDebugInstructionCache(maxSize: number = 1024): InstructionCache {
  return new InstructionCache({
    maxSize,
    enableMonitoring: true,
    enableAutoWarming: false,
    warmingThreshold: 10,
    enableStatistics: true,
    evictionPolicy: 'LRU'
  });
}