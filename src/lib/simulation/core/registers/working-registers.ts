/**
 * 8051 Working Registers Manager - High-Performance Register Bank System
 * 
 * Specialized management for the 4 register banks (32 registers total) with
 * hardware-accurate bank switching via PSW.RS1:RS0 bits.
 * 
 * Performance optimized with TypedArrays for sub-microsecond access times.
 * Supports concurrent access patterns and automatic bank switching.
 * 
 * @author EduCog-Micro Simulation Engine  
 * @version 1.0.0
 */

import type {
  WorkingRegisterBank,
  WorkingRegisterSystem,
  RegisterBankAddress,
  ProgramStatusWord,
  PSWBit
} from '../../types/register-types';

// ============================================================================
// PERFORMANCE CONFIGURATION
// ============================================================================

/**
 * Working registers configuration
 */
export interface WorkingRegistersConfig {
  /** Enable register access validation */
  readonly enableValidation: boolean;
  
  /** Enable bank switch callbacks */
  readonly enableBankSwitchCallbacks: boolean;
  
  /** Enable access statistics */
  readonly enableStatistics: boolean;
}

/**
 * High-performance default configuration
 */
const DEFAULT_CONFIG: WorkingRegistersConfig = {
  enableValidation: true,
  enableBankSwitchCallbacks: true,
  enableStatistics: false
};

/**
 * Register access result
 */
export interface RegisterAccessResult {
  readonly success: boolean;
  readonly value?: number;
  readonly error?: string;
  readonly bank: number;
  readonly register: number;
}

/**
 * Bank switch event
 */
export interface BankSwitchEvent {
  readonly fromBank: number;
  readonly toBank: number;
  readonly timestamp: number;
  readonly trigger: 'PSW_WRITE' | 'MANUAL';
}

/**
 * Working registers access statistics
 */
export interface WorkingRegisterStats {
  readonly totalAccesses: number;
  readonly accessesByBank: readonly [number, number, number, number];
  readonly accessesByRegister: readonly [number, number, number, number, number, number, number, number];
  readonly bankSwitches: number;
  readonly averageAccessTime: number;
}

// ============================================================================
// HIGH-PERFORMANCE WORKING REGISTERS MANAGER
// ============================================================================

/**
 * Ultra-fast working register bank manager
 * 
 * Uses Float64Array for optimal JavaScript performance with automatic
 * integer conversion. Provides hardware-accurate 8051 register behavior
 * with automatic bank switching based on PSW register state.
 */
export class WorkingRegisters {
  // Core storage - optimized for maximum performance
  private readonly registers: Float64Array;  // 32 registers (4 banks × 8)
  private activeBank: number = 0;            // Currently active bank (0-3)
  
  // Configuration and callbacks
  private readonly config: WorkingRegistersConfig;
  private readonly bankSwitchCallbacks: Set<(event: BankSwitchEvent) => void>;
  
  // Statistics tracking
  private accessCount = 0;
  private bankSwitchCount = 0;
  private readonly bankAccessCounts: [number, number, number, number] = [0, 0, 0, 0];
  private readonly registerAccessCounts: [number, number, number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0, 0, 0];

  constructor(config?: Partial<WorkingRegistersConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    
    // Initialize register storage with 32 8-bit registers
    this.registers = new Float64Array(32);  // 4 banks × 8 registers
    
    // Initialize callback system
    this.bankSwitchCallbacks = new Set();
    
    // Initialize all registers to 0 (hardware reset state)
    this.reset();
  }

  // ============================================================================
  // CORE REGISTER ACCESS - OPTIMIZED FOR <1μs PERFORMANCE
  // ============================================================================

  /**
   * Read register from current active bank
   * Performance target: <0.5μs
   * 
   * @param register Register number (0-7 for R0-R7)
   * @returns Register value (0-255)
   */
  public readRegister(register: number): RegisterAccessResult {
    if (this.config.enableValidation && (register < 0 || register > 7)) {
      return { success: false, error: 'Invalid register number', bank: this.activeBank, register };
    }
    
    const index = this.activeBank * 8 + register;
    const value = Math.floor(this.registers[index]) & 0xFF;
    
    // Update statistics
    if (this.config.enableStatistics) {
      this.accessCount++;
      this.bankAccessCounts[this.activeBank]++;
      this.registerAccessCounts[register]++;
    }
    
    return { success: true, value, bank: this.activeBank, register };
  }

  /**
   * Write register in current active bank
   * Performance target: <0.5μs
   * 
   * @param register Register number (0-7 for R0-R7)
   * @param value Value to write (0-255, will be masked)
   */
  public writeRegister(register: number, value: number): RegisterAccessResult {
    if (this.config.enableValidation && (register < 0 || register > 7)) {
      return { success: false, error: 'Invalid register number', bank: this.activeBank, register };
    }
    
    const sanitizedValue = value & 0xFF;
    const index = this.activeBank * 8 + register;
    this.registers[index] = sanitizedValue;
    
    // Update statistics
    if (this.config.enableStatistics) {
      this.accessCount++;
      this.bankAccessCounts[this.activeBank]++;
      this.registerAccessCounts[register]++;
    }
    
    return { success: true, value: sanitizedValue, bank: this.activeBank, register };
  }

  /**
   * Read register from specific bank (bypass active bank)
   * Used for direct memory access to register bank areas
   * 
   * @param bank Bank number (0-3)
   * @param register Register number (0-7)
   */
  public readRegisterDirect(bank: number, register: number): RegisterAccessResult {
    if (this.config.enableValidation) {
      if (bank < 0 || bank > 3 || register < 0 || register > 7) {
        return { success: false, error: 'Invalid bank or register number', bank, register };
      }
    }
    
    const index = bank * 8 + register;
    const value = Math.floor(this.registers[index]) & 0xFF;
    
    return { success: true, value, bank, register };
  }

  /**
   * Write register to specific bank (bypass active bank)
   * Used for direct memory access to register bank areas
   * 
   * @param bank Bank number (0-3)
   * @param register Register number (0-7)
   * @param value Value to write (0-255)
   */
  public writeRegisterDirect(bank: number, register: number, value: number): RegisterAccessResult {
    if (this.config.enableValidation) {
      if (bank < 0 || bank > 3 || register < 0 || register > 7) {
        return { success: false, error: 'Invalid bank or register number', bank, register };
      }
    }
    
    const sanitizedValue = value & 0xFF;
    const index = bank * 8 + register;
    this.registers[index] = sanitizedValue;
    
    return { success: true, value: sanitizedValue, bank, register };
  }

  // ============================================================================
  // REGISTER BANK MANAGEMENT
  // ============================================================================

  /**
   * Get currently active register bank number
   */
  public getActiveBank(): number {
    return this.activeBank;
  }

  /**
   * Switch to specific register bank
   * This is typically called when PSW.RS1:RS0 changes
   * 
   * @param bank New bank number (0-3)
   * @param trigger What triggered the switch
   */
  public switchToBank(bank: number, trigger: 'PSW_WRITE' | 'MANUAL' = 'MANUAL'): boolean {
    if (this.config.enableValidation && (bank < 0 || bank > 3)) {
      return false;
    }
    
    if (bank !== this.activeBank) {
      const oldBank = this.activeBank;
      this.activeBank = bank;
      
      // Update statistics
      if (this.config.enableStatistics) {
        this.bankSwitchCount++;
      }
      
      // Fire bank switch event
      if (this.config.enableBankSwitchCallbacks && this.bankSwitchCallbacks.size > 0) {
        const event: BankSwitchEvent = {
          fromBank: oldBank,
          toBank: bank,
          timestamp: performance.now(),
          trigger
        };
        
        for (const callback of this.bankSwitchCallbacks) {
          try {
            callback(event);
          } catch (error) {
            console.warn('Bank switch callback error:', error);
          }
        }
      }
    }
    
    return true;
  }

  /**
   * Update register bank based on PSW register value
   * Extracts RS1:RS0 bits and switches to appropriate bank
   * 
   * @param pswValue Current PSW register value
   */
  public updateBankFromPSW(pswValue: number): void {
    const rs1 = (pswValue & (1 << PSWBit.RS1)) !== 0;
    const rs0 = (pswValue & (1 << PSWBit.RS0)) !== 0;
    
    let targetBank = 0;
    if (rs1 && rs0) targetBank = 3;       // RS1=1, RS0=1 → Bank 3
    else if (rs1 && !rs0) targetBank = 2; // RS1=1, RS0=0 → Bank 2
    else if (!rs1 && rs0) targetBank = 1; // RS1=0, RS0=1 → Bank 1
    else targetBank = 0;                  // RS1=0, RS0=0 → Bank 0
    
    this.switchToBank(targetBank, 'PSW_WRITE');
  }

  // ============================================================================
  // BULK OPERATIONS FOR PERFORMANCE
  // ============================================================================

  /**
   * Read entire register bank as structured object
   * Optimized for getting complete bank state
   * 
   * @param bank Bank number (0-3), defaults to active bank
   */
  public readBank(bank?: number): WorkingRegisterBank {
    const targetBank = bank ?? this.activeBank;
    
    if (this.config.enableValidation && (targetBank < 0 || targetBank > 3)) {
      // Return empty bank on error
      return { R0: 0, R1: 0, R2: 0, R3: 0, R4: 0, R5: 0, R6: 0, R7: 0 };
    }
    
    const baseIndex = targetBank * 8;
    return {
      R0: Math.floor(this.registers[baseIndex + 0]) & 0xFF,
      R1: Math.floor(this.registers[baseIndex + 1]) & 0xFF,
      R2: Math.floor(this.registers[baseIndex + 2]) & 0xFF,
      R3: Math.floor(this.registers[baseIndex + 3]) & 0xFF,
      R4: Math.floor(this.registers[baseIndex + 4]) & 0xFF,
      R5: Math.floor(this.registers[baseIndex + 5]) & 0xFF,
      R6: Math.floor(this.registers[baseIndex + 6]) & 0xFF,
      R7: Math.floor(this.registers[baseIndex + 7]) & 0xFF
    };
  }

  /**
   * Write entire register bank from structured object
   * Optimized for setting complete bank state
   * 
   * @param bankData Bank data to write
   * @param bank Bank number (0-3), defaults to active bank
   */
  public writeBank(bankData: WorkingRegisterBank, bank?: number): boolean {
    const targetBank = bank ?? this.activeBank;
    
    if (this.config.enableValidation && (targetBank < 0 || targetBank > 3)) {
      return false;
    }
    
    const baseIndex = targetBank * 8;
    this.registers[baseIndex + 0] = bankData.R0 & 0xFF;
    this.registers[baseIndex + 1] = bankData.R1 & 0xFF;
    this.registers[baseIndex + 2] = bankData.R2 & 0xFF;
    this.registers[baseIndex + 3] = bankData.R3 & 0xFF;
    this.registers[baseIndex + 4] = bankData.R4 & 0xFF;
    this.registers[baseIndex + 5] = bankData.R5 & 0xFF;
    this.registers[baseIndex + 6] = bankData.R6 & 0xFF;
    this.registers[baseIndex + 7] = bankData.R7 & 0xFF;
    
    return true;
  }

  /**
   * Get complete working register system state
   * Returns all 4 banks plus current active bank info
   */
  public getRegisterSystem(): WorkingRegisterSystem {
    return {
      activeBank: this.activeBank,
      bank0: this.readBank(0),
      bank1: this.readBank(1),
      bank2: this.readBank(2),
      bank3: this.readBank(3)
    };
  }

  /**
   * Set complete working register system state
   * Efficiently updates all banks and active bank selection
   */
  public setRegisterSystem(system: WorkingRegisterSystem): void {
    // Update all banks
    this.writeBank(system.bank0, 0);
    this.writeBank(system.bank1, 1);
    this.writeBank(system.bank2, 2);
    this.writeBank(system.bank3, 3);
    
    // Update active bank
    this.switchToBank(system.activeBank, 'MANUAL');
  }

  // ============================================================================
  // MEMORY-MAPPED ACCESS (for direct RAM access)
  // ============================================================================

  /**
   * Read register by absolute memory address (0x00-0x1F)
   * Used when accessing registers via memory addresses
   * 
   * @param address Memory address (0x00-0x1F)
   */
  public readByAddress(address: number): number {
    if (address < 0x00 || address > 0x1F) {
      return 0; // Invalid address returns 0
    }
    
    // Direct index into register array
    return Math.floor(this.registers[address]) & 0xFF;
  }

  /**
   * Write register by absolute memory address (0x00-0x1F)
   * Used when accessing registers via memory addresses
   * 
   * @param address Memory address (0x00-0x1F)
   * @param value Value to write (0-255)
   */
  public writeByAddress(address: number, value: number): boolean {
    if (address < 0x00 || address > 0x1F) {
      return false; // Invalid address
    }
    
    this.registers[address] = value & 0xFF;
    return true;
  }

  /**
   * Get bank and register numbers from memory address
   * Useful for debugging and analysis
   * 
   * @param address Memory address (0x00-0x1F)
   */
  public getAddressInfo(address: number): { bank: number; register: number; isValid: boolean } {
    if (address < 0x00 || address > 0x1F) {
      return { bank: -1, register: -1, isValid: false };
    }
    
    return {
      bank: Math.floor(address / 8),
      register: address % 8,
      isValid: true
    };
  }

  // ============================================================================
  // CALLBACK MANAGEMENT
  // ============================================================================

  /**
   * Register callback for bank switch events
   */
  public onBankSwitch(callback: (event: BankSwitchEvent) => void): void {
    if (this.config.enableBankSwitchCallbacks) {
      this.bankSwitchCallbacks.add(callback);
    }
  }

  /**
   * Unregister bank switch callback
   */
  public offBankSwitch(callback: (event: BankSwitchEvent) => void): void {
    this.bankSwitchCallbacks.delete(callback);
  }

  // ============================================================================
  // STATISTICS AND MONITORING
  // ============================================================================

  /**
   * Get working register access statistics
   */
  public getStatistics(): WorkingRegisterStats {
    return {
      totalAccesses: this.accessCount,
      accessesByBank: [...this.bankAccessCounts] as const,
      accessesByRegister: [...this.registerAccessCounts] as const,
      bankSwitches: this.bankSwitchCount,
      averageAccessTime: 0 // Would need timing measurements
    };
  }

  /**
   * Reset all statistics counters
   */
  public resetStatistics(): void {
    this.accessCount = 0;
    this.bankSwitchCount = 0;
    this.bankAccessCounts.fill(0);
    this.registerAccessCounts.fill(0);
  }

  // ============================================================================
  // SYSTEM MANAGEMENT
  // ============================================================================

  /**
   * Reset all working registers to hardware reset state
   * All registers cleared to 0, bank 0 selected
   */
  public reset(): void {
    // Clear all registers to 0
    this.registers.fill(0);
    
    // Reset to bank 0
    this.activeBank = 0;
    
    // Reset statistics
    this.resetStatistics();
  }

  /**
   * Get raw register array for advanced operations
   * Use with caution - direct manipulation bypasses validation
   */
  public getRawRegisters(): Float64Array {
    return this.registers;
  }

  /**
   * Validate register system integrity
   * Checks for corruption or invalid states
   */
  public validateIntegrity(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // Check active bank range
    if (this.activeBank < 0 || this.activeBank > 3) {
      errors.push(`Invalid active bank: ${this.activeBank}`);
    }
    
    // Check register values are within 8-bit range
    for (let i = 0; i < 32; i++) {
      const value = this.registers[i];
      if (value < 0 || value > 255 || !Number.isInteger(value)) {
        const bank = Math.floor(i / 8);
        const reg = i % 8;
        errors.push(`Invalid register value at Bank ${bank} R${reg}: ${value}`);
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create standard working registers manager
 */
export function createWorkingRegisters(config?: Partial<WorkingRegistersConfig>): WorkingRegisters {
  return new WorkingRegisters(config);
}

/**
 * Create high-performance working registers manager with minimal overhead
 */
export function createHighPerformanceWorkingRegisters(): WorkingRegisters {
  return new WorkingRegisters({
    enableValidation: false,
    enableBankSwitchCallbacks: false,
    enableStatistics: false
  });
}

/**
 * Create debugging-enabled working registers manager
 */
export function createDebuggingWorkingRegisters(): WorkingRegisters {
  return new WorkingRegisters({
    enableValidation: true,
    enableBankSwitchCallbacks: true,
    enableStatistics: true
  });
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Calculate PSW register value from register bank number
 */
export function createPSWForBank(bank: number, basePSW: number = 0): number {
  if (bank < 0 || bank > 3) return basePSW;
  
  // Clear existing RS1:RS0 bits
  let psw = basePSW & ~((1 << PSWBit.RS1) | (1 << PSWBit.RS0));
  
  // Set new bank bits
  if (bank & 2) psw |= (1 << PSWBit.RS1);  // RS1
  if (bank & 1) psw |= (1 << PSWBit.RS0);  // RS0
  
  return psw;
}

/**
 * Extract register bank number from PSW value
 */
export function extractBankFromPSW(pswValue: number): number {
  const rs1 = (pswValue & (1 << PSWBit.RS1)) !== 0;
  const rs0 = (pswValue & (1 << PSWBit.RS0)) !== 0;
  
  if (rs1 && rs0) return 3;
  if (rs1) return 2;
  if (rs0) return 1;
  return 0;
}