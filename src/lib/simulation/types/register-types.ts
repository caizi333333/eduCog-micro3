/**
 * 8051 Register System Type Definitions
 * 
 * Comprehensive type definitions for the Intel 8051 register architecture,
 * including working registers, Special Function Registers (SFR), and bit-addressable locations.
 * 
 * Hardware-accurate register mappings with proper address ranges and access patterns.
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

// ============================================================================
// WORKING REGISTER BANK SYSTEM
// ============================================================================

/**
 * 8051 Working Register Banks (4 banks × 8 registers each)
 * Banks selected via PSW register bits RS1:RS0
 */
export interface WorkingRegisterBank {
  R0: number;  // Register 0
  R1: number;  // Register 1
  R2: number;  // Register 2
  R3: number;  // Register 3
  R4: number;  // Register 4
  R5: number;  // Register 5
  R6: number;  // Register 6
  R7: number;  // Register 7
}

/**
 * Complete working register system (all 4 banks)
 */
export interface WorkingRegisterSystem {
  /** Active register bank (0-3) */
  activeBank: number;
  
  /** Register bank 0 (00H-07H) */
  bank0: WorkingRegisterBank;
  
  /** Register bank 1 (08H-0FH) */
  bank1: WorkingRegisterBank;
  
  /** Register bank 2 (10H-17H) */
  bank2: WorkingRegisterBank;
  
  /** Register bank 3 (18H-1FH) */
  bank3: WorkingRegisterBank;
}

/**
 * Register bank addresses in internal RAM
 */
export enum RegisterBankAddress {
  BANK0_BASE = 0x00,  // Bank 0: 00H-07H
  BANK1_BASE = 0x08,  // Bank 1: 08H-0FH
  BANK2_BASE = 0x10,  // Bank 2: 10H-17H
  BANK3_BASE = 0x18   // Bank 3: 18H-1FH
}

// ============================================================================
// SPECIAL FUNCTION REGISTERS (SFR)
// ============================================================================

/**
 * Complete 8051 Special Function Register (SFR) system
 * Address range: 80H-FFH (128 locations)
 * Hardware-accurate addresses and bit definitions
 */
export interface SpecialFunctionRegisters {
  // ---- CPU Core Registers ----
  /** Accumulator (E0H) - Bit addressable */
  ACC: number;
  
  /** B Register (F0H) - Bit addressable, used in MUL/DIV */
  B: number;
  
  /** Program Status Word (D0H) - Bit addressable */
  PSW: number;
  
  /** Stack Pointer (81H) */
  SP: number;
  
  /** Data Pointer Low (82H) */
  DPL: number;
  
  /** Data Pointer High (83H) */
  DPH: number;
  
  // ---- I/O Port Registers ----
  /** Port 0 (80H) - Bit addressable */
  P0: number;
  
  /** Port 1 (90H) - Bit addressable */
  P1: number;
  
  /** Port 2 (A0H) - Bit addressable */
  P2: number;
  
  /** Port 3 (B0H) - Bit addressable */
  P3: number;
  
  // ---- Timer/Counter Registers ----
  /** Timer Control (88H) - Bit addressable */
  TCON: number;
  
  /** Timer Mode (89H) */
  TMOD: number;
  
  /** Timer 0 Low Byte (8AH) */
  TL0: number;
  
  /** Timer 1 Low Byte (8BH) */
  TL1: number;
  
  /** Timer 0 High Byte (8CH) */
  TH0: number;
  
  /** Timer 1 High Byte (8DH) */
  TH1: number;
  
  // ---- Interrupt System Registers ----
  /** Interrupt Enable (A8H) - Bit addressable */
  IE: number;
  
  /** Interrupt Priority (B8H) - Bit addressable */
  IP: number;
  
  // ---- Serial Communication Registers ----
  /** Serial Control (98H) - Bit addressable */
  SCON: number;
  
  /** Serial Buffer (99H) */
  SBUF: number;
  
  // ---- Power Control Register ----
  /** Power Control (87H) */
  PCON: number;
}

/**
 * SFR Address mappings (hardware-accurate)
 */
export enum SFRAddress {
  // CPU Core Registers
  P0 = 0x80,      // Port 0
  SP = 0x81,      // Stack Pointer
  DPL = 0x82,     // Data Pointer Low
  DPH = 0x83,     // Data Pointer High
  PCON = 0x87,    // Power Control
  TCON = 0x88,    // Timer Control
  TMOD = 0x89,    // Timer Mode
  TL0 = 0x8A,     // Timer 0 Low
  TL1 = 0x8B,     // Timer 1 Low
  TH0 = 0x8C,     // Timer 0 High
  TH1 = 0x8D,     // Timer 1 High
  P1 = 0x90,      // Port 1
  SCON = 0x98,    // Serial Control
  SBUF = 0x99,    // Serial Buffer
  P2 = 0xA0,      // Port 2
  IE = 0xA8,      // Interrupt Enable
  P3 = 0xB0,      // Port 3
  IP = 0xB8,      // Interrupt Priority
  PSW = 0xD0,     // Program Status Word
  ACC = 0xE0,     // Accumulator
  B = 0xF0        // B Register
}

/**
 * Bit-addressable SFR locations
 * These registers can be accessed at bit level using bit addresses
 */
export const BIT_ADDRESSABLE_SFRS = [
  SFRAddress.P0,    // 80H: Port 0 (bits 80H-87H)
  SFRAddress.TCON,  // 88H: Timer Control (bits 88H-8FH)
  SFRAddress.P1,    // 90H: Port 1 (bits 90H-97H)
  SFRAddress.SCON,  // 98H: Serial Control (bits 98H-9FH)
  SFRAddress.P2,    // A0H: Port 2 (bits A0H-A7H)
  SFRAddress.IE,    // A8H: Interrupt Enable (bits A8H-AFH)
  SFRAddress.P3,    // B0H: Port 3 (bits B0H-B7H)
  SFRAddress.IP,    // B8H: Interrupt Priority (bits B8H-BFH)
  SFRAddress.PSW,   // D0H: Program Status Word (bits D0H-D7H)
  SFRAddress.ACC,   // E0H: Accumulator (bits E0H-E7H)
  SFRAddress.B      // F0H: B Register (bits F0H-F7H)
] as const;

// ============================================================================
// PROGRAM STATUS WORD (PSW) BIT DEFINITIONS
// ============================================================================

/**
 * PSW Register (D0H) bit definitions
 * Controls processor state and register bank selection
 */
export interface ProgramStatusWord {
  /** Carry Flag (bit 7) */
  CY: boolean;
  
  /** Auxiliary Carry (bit 6) */
  AC: boolean;
  
  /** User Flag 0 (bit 5) */
  F0: boolean;
  
  /** Register Bank Select 1 (bit 4) */
  RS1: boolean;
  
  /** Register Bank Select 0 (bit 3) */
  RS0: boolean;
  
  /** Overflow Flag (bit 2) */
  OV: boolean;
  
  /** User Flag 1 (bit 1) */
  F1: boolean;
  
  /** Parity Flag (bit 0) - Even parity of ACC */
  P: boolean;
}

/**
 * PSW bit positions
 */
export enum PSWBit {
  CY = 7,   // Carry
  AC = 6,   // Auxiliary Carry
  F0 = 5,   // Flag 0
  RS1 = 4,  // Register Bank Select 1
  RS0 = 3,  // Register Bank Select 0
  OV = 2,   // Overflow
  F1 = 1,   // Flag 1
  P = 0     // Parity
}

// ============================================================================
// TIMER CONTROL REGISTERS
// ============================================================================

/**
 * Timer Control Register (TCON - 88H) bit definitions
 */
export interface TimerControlRegister {
  /** Timer 1 overflow flag (bit 7) */
  TF1: boolean;
  
  /** Timer 1 run control (bit 6) */
  TR1: boolean;
  
  /** Timer 0 overflow flag (bit 5) */
  TF0: boolean;
  
  /** Timer 0 run control (bit 4) */
  TR0: boolean;
  
  /** External interrupt 1 edge flag (bit 3) */
  IE1: boolean;
  
  /** External interrupt 1 type control (bit 2) */
  IT1: boolean;
  
  /** External interrupt 0 edge flag (bit 1) */
  IE0: boolean;
  
  /** External interrupt 0 type control (bit 0) */
  IT0: boolean;
}

/**
 * Timer Mode Register (TMOD - 89H) structure
 */
export interface TimerModeRegister {
  /** Timer 1 gate control (bit 7) */
  T1_GATE: boolean;
  
  /** Timer 1 counter/timer select (bit 6) */
  T1_CT: boolean;
  
  /** Timer 1 mode select bits (bits 5-4) */
  T1_MODE: number;
  
  /** Timer 0 gate control (bit 3) */
  T0_GATE: boolean;
  
  /** Timer 0 counter/timer select (bit 2) */
  T0_CT: boolean;
  
  /** Timer 0 mode select bits (bits 1-0) */
  T0_MODE: number;
}

// ============================================================================
// INTERRUPT CONTROL REGISTERS
// ============================================================================

/**
 * Interrupt Enable Register (IE - A8H) bit definitions
 */
export interface InterruptEnableRegister {
  /** Enable All interrupts (bit 7) */
  EA: boolean;
  
  /** Reserved (bit 6) */
  reserved6: boolean;
  
  /** Reserved (bit 5) */
  reserved5: boolean;
  
  /** Enable Serial interrupt (bit 4) */
  ES: boolean;
  
  /** Enable Timer 1 interrupt (bit 3) */
  ET1: boolean;
  
  /** Enable External interrupt 1 (bit 2) */
  EX1: boolean;
  
  /** Enable Timer 0 interrupt (bit 1) */
  ET0: boolean;
  
  /** Enable External interrupt 0 (bit 0) */
  EX0: boolean;
}

/**
 * Interrupt Priority Register (IP - B8H) bit definitions
 */
export interface InterruptPriorityRegister {
  /** Reserved (bit 7) */
  reserved7: boolean;
  
  /** Reserved (bit 6) */
  reserved6: boolean;
  
  /** Reserved (bit 5) */
  reserved5: boolean;
  
  /** Serial interrupt priority (bit 4) */
  PS: boolean;
  
  /** Timer 1 interrupt priority (bit 3) */
  PT1: boolean;
  
  /** External interrupt 1 priority (bit 2) */
  PX1: boolean;
  
  /** Timer 0 interrupt priority (bit 1) */
  PT0: boolean;
  
  /** External interrupt 0 priority (bit 0) */
  PX0: boolean;
}

// ============================================================================
// SERIAL COMMUNICATION REGISTERS
// ============================================================================

/**
 * Serial Control Register (SCON - 98H) bit definitions
 */
export interface SerialControlRegister {
  /** Serial mode bit 1 (bit 7) */
  SM1: boolean;
  
  /** Serial mode bit 0 (bit 6) */
  SM0: boolean;
  
  /** Enable multiprocessor communication (bit 5) */
  SM2: boolean;
  
  /** Enable reception (bit 4) */
  REN: boolean;
  
  /** Transmit bit 8 (bit 3) */
  TB8: boolean;
  
  /** Receive bit 8 (bit 2) */
  RB8: boolean;
  
  /** Transmit interrupt flag (bit 1) */
  TI: boolean;
  
  /** Receive interrupt flag (bit 0) */
  RI: boolean;
}

// ============================================================================
// BIT-ADDRESSABLE LOCATIONS
// ============================================================================

/**
 * Bit address calculation for bit-addressable SFRs
 * Formula: bit_address = (byte_address - 0x80) * 8 + bit_position
 */
export interface BitAddressableLocation {
  /** Byte address of the SFR */
  byteAddress: number;
  
  /** Bit position within the byte (0-7) */
  bitPosition: number;
  
  /** Calculated bit address */
  bitAddress: number;
  
  /** Human-readable name (e.g., 'P1.5', 'CY', 'TF0') */
  name: string;
}

/**
 * Pre-calculated bit addresses for commonly used flags
 */
export enum CommonBitAddresses {
  // PSW bits (D0H-D7H)
  CY = 0xD7,    // Carry flag
  AC = 0xD6,    // Auxiliary carry
  F0 = 0xD5,    // User flag 0
  RS1 = 0xD4,   // Register bank select 1
  RS0 = 0xD3,   // Register bank select 0
  OV = 0xD2,    // Overflow
  P = 0xD0,     // Parity
  
  // TCON bits (88H-8FH)
  TF1 = 0x8F,   // Timer 1 overflow
  TR1 = 0x8E,   // Timer 1 run
  TF0 = 0x8D,   // Timer 0 overflow
  TR0 = 0x8C,   // Timer 0 run
  IE1 = 0x8B,   // External interrupt 1
  IT1 = 0x8A,   // Interrupt 1 type
  IE0 = 0x89,   // External interrupt 0
  IT0 = 0x88,   // Interrupt 0 type
  
  // IE bits (A8H-AFH)
  EA = 0xAF,    // Enable all interrupts
  ES = 0xAC,    // Enable serial
  ET1 = 0xAB,   // Enable timer 1
  EX1 = 0xAA,   // Enable external 1
  ET0 = 0xA9,   // Enable timer 0
  EX0 = 0xA8,   // Enable external 0
  
  // SCON bits (98H-9FH)
  SM1 = 0x9F,   // Serial mode 1
  SM0 = 0x9E,   // Serial mode 0
  SM2 = 0x9D,   // Multiprocessor
  REN = 0x9C,   // Receive enable
  TB8 = 0x9B,   // Transmit bit 8
  RB8 = 0x9A,   // Receive bit 8
  TI = 0x99,    // Transmit interrupt
  RI = 0x98     // Receive interrupt
}

// ============================================================================
// COMPLETE REGISTER SYSTEM
// ============================================================================

/**
 * Complete 8051 register system interface
 * Combines working registers, SFRs, and bit-addressable locations
 */
export interface Complete8051RegisterSystem {
  /** Working register banks (00H-1FH) */
  workingRegisters: WorkingRegisterSystem;
  
  /** Special Function Registers (80H-FFH) */
  sfr: SpecialFunctionRegisters;
  
  /** Structured PSW register */
  psw: ProgramStatusWord;
  
  /** Timer control registers */
  timerControl: TimerControlRegister;
  timerMode: TimerModeRegister;
  
  /** Interrupt control registers */
  interruptEnable: InterruptEnableRegister;
  interruptPriority: InterruptPriorityRegister;
  
  /** Serial communication register */
  serialControl: SerialControlRegister;
  
  /** 16-bit Data Pointer (DPTR = DPH:DPL) */
  dptr: number;
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

/**
 * Register access types
 */
export enum RegisterAccessType {
  READ_ONLY = 'READ_ONLY',
  WRITE_ONLY = 'WRITE_ONLY',
  READ_WRITE = 'READ_WRITE',
  BIT_ADDRESSABLE = 'BIT_ADDRESSABLE'
}

/**
 * Register metadata for validation and debugging
 */
export interface RegisterMetadata {
  /** Register name */
  name: string;
  
  /** Register address */
  address: number;
  
  /** Access type */
  accessType: RegisterAccessType;
  
  /** Whether register is bit-addressable */
  bitAddressable: boolean;
  
  /** Reset value */
  resetValue: number;
  
  /** Register description */
  description: string;
}

/**
 * Export all register types
 */
export type {
  WorkingRegisterBank,
  WorkingRegisterSystem,
  SpecialFunctionRegisters,
  ProgramStatusWord,
  TimerControlRegister,
  TimerModeRegister,
  InterruptEnableRegister,
  InterruptPriorityRegister,
  SerialControlRegister,
  BitAddressableLocation,
  Complete8051RegisterSystem,
  RegisterMetadata
};