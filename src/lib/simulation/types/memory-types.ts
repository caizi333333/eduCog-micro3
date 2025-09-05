/**
 * 8051 Memory System Type Definitions
 * 
 * Complete type system for Intel 8051 memory architecture including:
 * - Program Memory (ROM/EPROM) - 64KB address space
 * - Internal Data Memory (RAM) - 256 bytes (00H-FFH)  
 * - External Data Memory (XRAM) - 64KB address space
 * - Bit-addressable Memory - 16 bytes (20H-2FH) = 128 bits
 * 
 * Hardware-accurate memory mapping with proper address validation and access patterns.
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

// ============================================================================
// MEMORY ARCHITECTURE OVERVIEW
// ============================================================================

/**
 * 8051 Memory Space Types
 * The 8051 has separate address spaces for different memory types
 */
export enum MemorySpace {
  /** Program Memory (CODE) - 64KB, read-only during execution */
  PROGRAM = 'PROGRAM',
  
  /** Internal Data Memory (IDATA) - 256 bytes internal RAM */
  INTERNAL_DATA = 'INTERNAL_DATA',
  
  /** External Data Memory (XDATA) - 64KB external RAM */
  EXTERNAL_DATA = 'EXTERNAL_DATA',
  
  /** Special Function Registers (SFR) - 128 bytes mapped in upper IDATA */
  SFR = 'SFR'
}

/**
 * Memory address ranges for different spaces
 */
export enum MemoryRange {
  // Internal Data Memory (256 bytes)
  IDATA_MIN = 0x00,
  IDATA_MAX = 0xFF,
  
  // Register Banks (32 bytes)
  REGISTER_BANKS_MIN = 0x00,
  REGISTER_BANKS_MAX = 0x1F,
  
  // Bit-addressable RAM (16 bytes = 128 bits)
  BIT_ADDRESSABLE_MIN = 0x20,
  BIT_ADDRESSABLE_MAX = 0x2F,
  
  // General Purpose RAM (80 bytes)
  GENERAL_RAM_MIN = 0x30,
  GENERAL_RAM_MAX = 0x7F,
  
  // Special Function Registers (128 bytes)
  SFR_MIN = 0x80,
  SFR_MAX = 0xFF,
  
  // Program Memory (64KB)
  PROGRAM_MIN = 0x0000,
  PROGRAM_MAX = 0xFFFF,
  
  // External Data Memory (64KB)
  XDATA_MIN = 0x0000,
  XDATA_MAX = 0xFFFF
}

// ============================================================================
// PROGRAM MEMORY (CODE SPACE)
// ============================================================================

/**
 * Program Memory interface for storing executable code
 * 64KB address space (0000H-FFFFH)
 */
export interface ProgramMemory {
  /** Raw program memory array (64KB) */
  data: Uint8Array;
  
  /** Size of program memory */
  size: number;
  
  /** Program entry point address */
  entryPoint: number;
  
  /** Loaded program size */
  programSize: number;
  
  /** Source code mapping (address -> source line) */
  sourceMapping: Map<number, number>;
  
  /** Label addresses (label name -> address) */
  labelAddresses: Map<string, number>;
  
  /** Address labels (address -> label name) */
  addressLabels: Map<number, string>;
}

/**
 * Program memory segment information
 */
export interface ProgramSegment {
  /** Segment name */
  name: string;
  
  /** Start address */
  startAddress: number;
  
  /** End address */
  endAddress: number;
  
  /** Segment size in bytes */
  size: number;
  
  /** Segment type */
  type: 'CODE' | 'DATA' | 'CONST';
  
  /** Source file reference */
  sourceFile?: string;
}

// ============================================================================
// INTERNAL DATA MEMORY (IDATA SPACE)
// ============================================================================

/**
 * Internal Data Memory structure (256 bytes)
 * Physically implemented as on-chip RAM
 */
export interface InternalDataMemory {
  /** Raw internal RAM array (256 bytes) */
  data: Uint8Array;
  
  /** Register bank area (00H-1FH) - 32 bytes */
  registerBanks: Uint8Array;
  
  /** Bit-addressable area (20H-2FH) - 16 bytes */
  bitAddressable: Uint8Array;
  
  /** General purpose RAM (30H-7FH) - 80 bytes */
  generalPurpose: Uint8Array;
  
  /** Upper 128 bytes (80H-FFH) - SFR space (indirectly addressable as stack) */
  upperRAM: Uint8Array;
}

/**
 * Memory region metadata
 */
export interface MemoryRegion {
  /** Region name */
  name: string;
  
  /** Start address */
  startAddress: number;
  
  /** End address */
  endAddress: number;
  
  /** Size in bytes */
  size: number;
  
  /** Access permissions */
  permissions: MemoryPermissions;
  
  /** Special properties */
  properties: MemoryProperties[];
  
  /** Description */
  description: string;
}

/**
 * Memory access permissions
 */
export interface MemoryPermissions {
  /** Can be read */
  readable: boolean;
  
  /** Can be written */
  writable: boolean;
  
  /** Can execute code */
  executable: boolean;
  
  /** Can be accessed indirectly */
  indirectAccess: boolean;
  
  /** Can be accessed directly */
  directAccess: boolean;
}

/**
 * Special memory properties
 */
export enum MemoryProperties {
  BIT_ADDRESSABLE = 'BIT_ADDRESSABLE',       // Can be accessed at bit level
  STACK_ACCESSIBLE = 'STACK_ACCESSIBLE',     // Can be used for stack operations
  SFR_OVERLAY = 'SFR_OVERLAY',               // Overlaid with SFR space
  BATTERY_BACKED = 'BATTERY_BACKED',         // Retains data when power off
  FAST_ACCESS = 'FAST_ACCESS'                // Single-cycle access
}

// ============================================================================
// BIT-ADDRESSABLE MEMORY
// ============================================================================

/**
 * Bit-addressable memory management
 * 16 bytes (20H-2FH) = 128 individually addressable bits
 */
export interface BitAddressableMemory {
  /** Byte-level data (16 bytes) */
  bytes: Uint8Array;
  
  /** Bit-level access interface */
  bits: BitArray;
  
  /** Bit address to byte/bit mapping */
  addressMapping: BitAddressMapping[];
}

/**
 * Individual bit access array (128 bits)
 */
export interface BitArray {
  /** Get bit value by bit address (00H-7FH) */
  getBit(bitAddress: number): boolean;
  
  /** Set bit value by bit address */
  setBit(bitAddress: number, value: boolean): void;
  
  /** Toggle bit value */
  toggleBit(bitAddress: number): void;
  
  /** Get multiple bits as byte */
  getByte(byteOffset: number): number;
  
  /** Set multiple bits from byte */
  setByte(byteOffset: number, value: number): void;
}

/**
 * Bit address mapping (bit address -> byte address + bit position)
 */
export interface BitAddressMapping {
  /** Bit address (00H-7FH for internal RAM bits 20H-2FH) */
  bitAddress: number;
  
  /** Corresponding byte address (20H-2FH) */
  byteAddress: number;
  
  /** Bit position within byte (0-7) */
  bitPosition: number;
  
  /** Human-readable name (if applicable) */
  name?: string;
}

// ============================================================================
// EXTERNAL DATA MEMORY (XDATA SPACE)
// ============================================================================

/**
 * External Data Memory interface (64KB address space)
 * Accessed via MOVX instructions using @DPTR or @Ri
 */
export interface ExternalDataMemory {
  /** Raw external memory array (64KB) */
  data: Uint8Array;
  
  /** Size of external memory */
  size: number;
  
  /** Memory-mapped I/O regions */
  mmioRegions: MemoryMappedIORegion[];
  
  /** Access control for different regions */
  accessControl: ExternalMemoryAccess[];
}

/**
 * Memory-mapped I/O region definition
 */
export interface MemoryMappedIORegion {
  /** Region name */
  name: string;
  
  /** Start address */
  startAddress: number;
  
  /** End address */
  endAddress: number;
  
  /** Device type */
  deviceType: string;
  
  /** Read handler function */
  readHandler?: (address: number) => number;
  
  /** Write handler function */
  writeHandler?: (address: number, value: number) => void;
  
  /** Region description */
  description: string;
}

/**
 * External memory access control
 */
export interface ExternalMemoryAccess {
  /** Address range start */
  startAddress: number;
  
  /** Address range end */
  endAddress: number;
  
  /** Access permissions */
  permissions: MemoryPermissions;
  
  /** Access timing (wait states) */
  waitStates: number;
  
  /** Bus width (8 or 16 bits) */
  busWidth: number;
}

// ============================================================================
// COMPLETE MEMORY SYSTEM
// ============================================================================

/**
 * Complete 8051 Memory System
 * Integrates all memory spaces with proper isolation and access control
 */
export interface Complete8051MemorySystem {
  /** Program memory (CODE space) */
  program: ProgramMemory;
  
  /** Internal data memory (IDATA space) */
  internalData: InternalDataMemory;
  
  /** External data memory (XDATA space) */
  externalData: ExternalDataMemory;
  
  /** Memory region definitions */
  regions: MemoryRegion[];
  
  /** Memory access statistics */
  accessStats: MemoryAccessStatistics;
  
  /** Memory protection settings */
  protection: MemoryProtection;
}

/**
 * Memory access statistics for debugging and optimization
 */
export interface MemoryAccessStatistics {
  /** Total read operations */
  totalReads: number;
  
  /** Total write operations */
  totalWrites: number;
  
  /** Reads by memory space */
  readsBySpace: Map<MemorySpace, number>;
  
  /** Writes by memory space */
  writesBySpace: Map<MemorySpace, number>;
  
  /** Most frequently accessed addresses */
  hotAddresses: Map<number, number>;
  
  /** Access time tracking */
  accessTimes: MemoryAccessTime[];
}

/**
 * Memory access timing information
 */
export interface MemoryAccessTime {
  /** Memory address */
  address: number;
  
  /** Memory space */
  space: MemorySpace;
  
  /** Access type */
  type: 'READ' | 'WRITE';
  
  /** Timestamp */
  timestamp: number;
  
  /** Access duration (cycles) */
  cycles: number;
}

/**
 * Memory protection and validation
 */
export interface MemoryProtection {
  /** Enable address range checking */
  rangeChecking: boolean;
  
  /** Enable access permission validation */
  permissionChecking: boolean;
  
  /** Protected address ranges */
  protectedRanges: ProtectedRange[];
  
  /** Stack overflow detection */
  stackOverflowDetection: boolean;
  
  /** Maximum stack depth */
  maxStackDepth: number;
}

/**
 * Protected memory range definition
 */
export interface ProtectedRange {
  /** Range name */
  name: string;
  
  /** Start address */
  startAddress: number;
  
  /** End address */
  endAddress: number;
  
  /** Memory space */
  space: MemorySpace;
  
  /** Protection type */
  protectionType: 'READ_ONLY' | 'NO_ACCESS' | 'EXECUTE_ONLY';
  
  /** Exception behavior */
  onViolation: 'IGNORE' | 'WARNING' | 'EXCEPTION';
}

// ============================================================================
// MEMORY OPERATION INTERFACES
// ============================================================================

/**
 * Memory operation result
 */
export interface MemoryOperationResult {
  /** Operation successful */
  success: boolean;
  
  /** Value read/written */
  value?: number;
  
  /** Error message if failed */
  error?: string;
  
  /** Number of cycles consumed */
  cycles: number;
  
  /** Warnings (e.g., uninitialized read) */
  warnings?: string[];
}

/**
 * Memory validator interface
 */
export interface MemoryValidator {
  /** Validate address range */
  validateAddress(address: number, space: MemorySpace): boolean;
  
  /** Validate access permissions */
  validateAccess(address: number, space: MemorySpace, operation: 'READ' | 'WRITE'): boolean;
  
  /** Check memory alignment */
  validateAlignment(address: number, accessWidth: number): boolean;
  
  /** Validate bit address */
  validateBitAddress(bitAddress: number): boolean;
}

// ============================================================================
// STACK MANAGEMENT
// ============================================================================

/**
 * Stack management for PUSH/POP operations
 * Uses upper 128 bytes of internal RAM (indirectly addressable)
 */
export interface StackManager {
  /** Current stack pointer value */
  stackPointer: number;
  
  /** Stack base address (initialized to 07H) */
  stackBase: number;
  
  /** Maximum stack size */
  maxStackSize: number;
  
  /** Current stack depth */
  currentDepth: number;
  
  /** Stack contents for debugging */
  stackContents: number[];
  
  /** Stack overflow detection */
  overflowDetection: boolean;
  
  /** Stack underflow detection */
  underflowDetection: boolean;
}

// ============================================================================
// UTILITY TYPES AND HELPERS
// ============================================================================

/**
 * Memory address validation result
 */
export interface AddressValidationResult {
  /** Address is valid */
  valid: boolean;
  
  /** Memory space */
  space: MemorySpace;
  
  /** Memory region */
  region?: MemoryRegion;
  
  /** Access permissions */
  permissions?: MemoryPermissions;
  
  /** Validation error message */
  error?: string;
}

/**
 * Memory initialization configuration
 */
export interface MemoryInitialization {
  /** Initialize program memory to zero */
  clearProgram: boolean;
  
  /** Initialize internal RAM to zero */
  clearInternalRAM: boolean;
  
  /** Initialize external RAM to zero */
  clearExternalRAM: boolean;
  
  /** Initialize SFR to reset values */
  initializeSFR: boolean;
  
  /** Custom initialization patterns */
  customPatterns: InitializationPattern[];
}

/**
 * Custom memory initialization pattern
 */
export interface InitializationPattern {
  /** Pattern name */
  name: string;
  
  /** Start address */
  startAddress: number;
  
  /** End address */
  endAddress: number;
  
  /** Memory space */
  space: MemorySpace;
  
  /** Fill pattern */
  pattern: number | number[] | 'RANDOM' | 'INCREMENTAL';
  
  /** Pattern description */
  description: string;
}

/**
 * Export all memory types
 */
export type {
  ProgramMemory,
  ProgramSegment,
  InternalDataMemory,
  MemoryRegion,
  MemoryPermissions,
  BitAddressableMemory,
  BitArray,
  BitAddressMapping,
  ExternalDataMemory,
  MemoryMappedIORegion,
  ExternalMemoryAccess,
  Complete8051MemorySystem,
  MemoryAccessStatistics,
  MemoryAccessTime,
  MemoryProtection,
  ProtectedRange,
  MemoryOperationResult,
  MemoryValidator,
  StackManager,
  AddressValidationResult,
  MemoryInitialization,
  InitializationPattern
};