/**
 * 8051 Bit Operation Instruction Executor - Hardware-Accurate Implementation
 * 
 * Implements all bit manipulation instructions for Intel 8051 with complete hardware accuracy.
 * Handles SETB, CLR, CPL and bit-oriented MOV, ANL, ORL operations with precise bit addressing.
 * 
 * Supported Instructions:
 * - SETB bit / SETB C (2 instructions) - Set bit or carry flag
 * - CLR bit / CLR C (2 instructions) - Clear bit or carry flag  
 * - CPL bit / CPL C (2 instructions) - Complement bit or carry flag
 * - MOV C,bit / MOV bit,C (2 instructions) - Move between carry and bit
 * - ANL C,bit / ANL C,/bit (2 instructions) - AND carry with bit/complement
 * - ORL C,bit / ORL C,/bit (2 instructions) - OR carry with bit/complement
 * Total: 17 bit operation instructions
 * 
 * Bit Addressing:
 * - Bit-addressable RAM: 0x20-0x2F (128 bits: 0x00-0x7F)
 * - Bit-addressable SFR: 0x80, 0x88, 0x90, 0x98, 0xA0, 0xA8, 0xB0, 0xB8, 0xC0, 0xC8, 0xD0, 0xD8, 0xE0, 0xE8, 0xF0, 0xF8
 * - Carry flag: Special bit in PSW register
 * 
 * Performance Targets:
 * - Execution Speed: <5μs per bit operation
 * - Hardware Accuracy: 100% bit addressing behavior
 * - Precision: Single-bit manipulation without affecting other bits
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type {
  BitOperationInstruction,
  InstructionContext,
  InstructionResult,
  OperandType,
  ParsedOperand
} from '../../../types/instruction-types';

import type { RegisterManager, RegisterOperationResult } from '../../registers/register-manager';
import type { MemoryManager, MemoryOperationResult } from '../../memory/memory-manager';
import type { FlagManager, FlagOperationResult } from '../../flags/flag-manager';
import { MemorySpace } from '../../../types/memory-types';
import { SFRAddress } from '../../../constants/register-map';

// ============================================================================
// BIT OPERATION EXECUTION CONTEXT AND TYPES
// ============================================================================

/**
 * Bit operation context for detailed tracking
 */
interface BitOperationContext {
  readonly bitAddress: number;
  readonly byteAddress: number;
  readonly bitPosition: number;
  readonly originalBitValue: boolean;
  readonly newBitValue: boolean;
  readonly operation: string;
  readonly carryInvolved: boolean;
  readonly complementUsed?: boolean;
}

/**
 * Bit operation execution result with detailed information
 */
interface BitOperationExecutionResult extends InstructionResult {
  readonly operationContext: BitOperationContext;
  readonly flagChanges: FlagOperationResult[];
}

/**
 * Bit address resolution result
 */
interface BitAddressInfo {
  readonly bitAddress: number;
  readonly byteAddress: number;
  readonly bitPosition: number;
  readonly bitValue: boolean;
  readonly addressable: boolean;
  readonly isSFR: boolean;
  readonly isCarryFlag: boolean;
}

// ============================================================================
// CORE BIT OPERATION EXECUTOR
// ============================================================================

/**
 * High-performance bit operation instruction executor
 * 
 * Features:
 * - Complete bit addressable memory support (RAM + SFR)
 * - Hardware-accurate single-bit manipulation
 * - Carry flag special handling
 * - Bit-to-carry and carry-to-bit transfers
 * - Logical operations between carry and bits
 * - Complement operations with precise bit control
 * - Comprehensive bit address validation
 */
export class BitOperationExecutor {
  private readonly registerManager: RegisterManager;
  private readonly memoryManager: MemoryManager;
  private readonly flagManager: FlagManager;

  constructor(
    registerManager: RegisterManager,
    memoryManager: MemoryManager,
    flagManager: FlagManager
  ) {
    this.registerManager = registerManager;
    this.memoryManager = memoryManager;
    this.flagManager = flagManager;
  }

  // ============================================================================
  // MAIN EXECUTION INTERFACE
  // ============================================================================

  /**
   * Execute bit operation instruction with full hardware accuracy
   */
  public executeBitOperation(
    instruction: BitOperationInstruction,
    context: InstructionContext
  ): BitOperationExecutionResult {
    try {
      // Dispatch to specific bit operation handler
      switch (instruction.mnemonic.toUpperCase()) {
        case 'SETB':
          return this.executeSetb(instruction, context);
        case 'CLR':
          return this.executeClr(instruction, context);
        case 'CPL':
          return this.executeCpl(instruction, context);
        case 'MOV':
          return this.executeMov(instruction, context);
        case 'ANL':
          return this.executeAnl(instruction, context);
        case 'ORL':
          return this.executeOrl(instruction, context);
        default:
          return this.createErrorResult(
            `Unsupported bit operation instruction: ${instruction.mnemonic}`,
            context.programCounter,
            instruction.cycles
          );
      }
    } catch (error) {
      return this.createErrorResult(
        error instanceof Error ? error.message : 'Unknown bit operation execution error',
        context.programCounter,
        instruction.cycles
      );
    }
  }

  // ============================================================================
  // BASIC BIT SET/CLEAR/COMPLEMENT OPERATIONS
  // ============================================================================

  /**
   * Execute SETB bit / SETB C - Set bit to 1
   * Opcodes: 0xD2 (bit), 0xD3 (C)
   */
  private executeSetb(instruction: BitOperationInstruction, context: InstructionContext): BitOperationExecutionResult {
    const operand = context.operands[0];
    
    // Handle SETB C (carry flag)
    if (operand.type === OperandType.CARRY_FLAG) {
      return this.executeCarryFlagOperation(instruction, context, 'SETB', true);
    }

    // Handle SETB bit
    const bitInfo = this.resolveBitAddress(operand);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid bit address for SETB', context.programCounter, instruction.cycles);
    }

    // Set the bit to 1
    const writeResult = this.writeBit(bitInfo, true);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to set bit', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags if needed
    const flagResult = this.flagManager.calculateSetbFlags(bitInfo.bitAddress);

    // Create operation context
    const operationContext: BitOperationContext = {
      bitAddress: bitInfo.bitAddress,
      byteAddress: bitInfo.byteAddress,
      bitPosition: bitInfo.bitPosition,
      originalBitValue: bitInfo.bitValue,
      newBitValue: true,
      operation: 'SETB',
      carryInvolved: false
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute CLR bit / CLR C - Clear bit to 0
   * Opcodes: 0xC2 (bit), 0xC3 (C)
   */
  private executeClr(instruction: BitOperationInstruction, context: InstructionContext): BitOperationExecutionResult {
    const operand = context.operands[0];
    
    // Handle CLR C (carry flag)
    if (operand.type === OperandType.CARRY_FLAG) {
      return this.executeCarryFlagOperation(instruction, context, 'CLR', false);
    }

    // Handle CLR bit
    const bitInfo = this.resolveBitAddress(operand);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid bit address for CLR', context.programCounter, instruction.cycles);
    }

    // Clear the bit to 0
    const writeResult = this.writeBit(bitInfo, false);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to clear bit', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags if needed
    const flagResult = this.flagManager.calculateClrFlags(bitInfo.bitAddress);

    // Create operation context
    const operationContext: BitOperationContext = {
      bitAddress: bitInfo.bitAddress,
      byteAddress: bitInfo.byteAddress,
      bitPosition: bitInfo.bitPosition,
      originalBitValue: bitInfo.bitValue,
      newBitValue: false,
      operation: 'CLR',
      carryInvolved: false
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute CPL bit / CPL C - Complement bit
   * Opcodes: 0xB2 (bit), 0xB3 (C)
   */
  private executeCpl(instruction: BitOperationInstruction, context: InstructionContext): BitOperationExecutionResult {
    const operand = context.operands[0];
    
    // Handle CPL C (carry flag)
    if (operand.type === OperandType.CARRY_FLAG) {
      // Get current carry flag value
      const carryValue = this.getCarryFlagValue();
      if (carryValue === null) {
        return this.createErrorResult('Failed to read carry flag', context.programCounter, instruction.cycles);
      }
      
      return this.executeCarryFlagOperation(instruction, context, 'CPL', !carryValue);
    }

    // Handle CPL bit
    const bitInfo = this.resolveBitAddress(operand);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid bit address for CPL', context.programCounter, instruction.cycles);
    }

    // Complement the bit
    const newValue = !bitInfo.bitValue;
    const writeResult = this.writeBit(bitInfo, newValue);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to complement bit', context.programCounter, instruction.cycles);
    }

    // No flag changes for bit complement operations (except carry flag CPL)
    const flagChanges: FlagOperationResult[] = [];

    // Create operation context
    const operationContext: BitOperationContext = {
      bitAddress: bitInfo.bitAddress,
      byteAddress: bitInfo.byteAddress,
      bitPosition: bitInfo.bitPosition,
      originalBitValue: bitInfo.bitValue,
      newBitValue: newValue,
      operation: 'CPL',
      carryInvolved: false
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      flagChanges
    );
  }

  // ============================================================================
  // BIT TRANSFER OPERATIONS (MOV)
  // ============================================================================

  /**
   * Execute MOV C,bit / MOV bit,C - Transfer between carry and bit
   * Opcodes: 0xA2 (C,bit), 0x92 (bit,C)
   */
  private executeMov(instruction: BitOperationInstruction, context: InstructionContext): BitOperationExecutionResult {
    const destOperand = context.operands[0];
    const srcOperand = context.operands[1];

    // MOV C,bit - Transfer bit to carry
    if (destOperand.type === OperandType.CARRY_FLAG) {
      return this.executeMovCarryBit(instruction, context, srcOperand, false);
    }

    // MOV bit,C - Transfer carry to bit
    if (srcOperand.type === OperandType.CARRY_FLAG) {
      return this.executeMovBitCarry(instruction, context, destOperand);
    }

    return this.createErrorResult('Invalid MOV bit operand combination', context.programCounter, instruction.cycles);
  }

  /**
   * Execute MOV C,bit - Transfer bit to carry flag
   */
  private executeMovCarryBit(
    instruction: BitOperationInstruction,
    context: InstructionContext,
    srcOperand: ParsedOperand,
    complement: boolean
  ): BitOperationExecutionResult {
    // Resolve source bit
    const bitInfo = this.resolveBitAddress(srcOperand);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid source bit address', context.programCounter, instruction.cycles);
    }

    // Transfer bit value to carry (optionally complemented)
    const carryValue = complement ? !bitInfo.bitValue : bitInfo.bitValue;
    const flagResult = this.flagManager.calculateMovCBitFlags(bitInfo.bitValue, undefined, complement);

    // Create operation context
    const operationContext: BitOperationContext = {
      bitAddress: bitInfo.bitAddress,
      byteAddress: bitInfo.byteAddress,
      bitPosition: bitInfo.bitPosition,
      originalBitValue: bitInfo.bitValue,
      newBitValue: carryValue, // In this context, represents the new carry value
      operation: complement ? 'MOV_C_NOTBIT' : 'MOV_C_BIT',
      carryInvolved: true,
      complementUsed: complement
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute MOV bit,C - Transfer carry flag to bit
   */
  private executeMovBitCarry(
    instruction: BitOperationInstruction,
    context: InstructionContext,
    destOperand: ParsedOperand
  ): BitOperationExecutionResult {
    // Resolve destination bit
    const bitInfo = this.resolveBitAddress(destOperand);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid destination bit address', context.programCounter, instruction.cycles);
    }

    // Get carry flag value
    const carryValue = this.getCarryFlagValue();
    if (carryValue === null) {
      return this.createErrorResult('Failed to read carry flag', context.programCounter, instruction.cycles);
    }

    // Transfer carry to bit
    const writeResult = this.writeBit(bitInfo, carryValue);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write destination bit', context.programCounter, instruction.cycles);
    }

    // No flag changes for carry-to-bit transfer
    const flagChanges: FlagOperationResult[] = [];

    // Create operation context
    const operationContext: BitOperationContext = {
      bitAddress: bitInfo.bitAddress,
      byteAddress: bitInfo.byteAddress,
      bitPosition: bitInfo.bitPosition,
      originalBitValue: bitInfo.bitValue,
      newBitValue: carryValue,
      operation: 'MOV_BIT_C',
      carryInvolved: true
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      flagChanges
    );
  }

  // ============================================================================
  // BIT LOGICAL OPERATIONS WITH CARRY
  // ============================================================================

  /**
   * Execute ANL C,bit / ANL C,/bit - AND carry with bit or complement
   * Opcodes: 0x82 (C,bit), 0xB0 (C,/bit)
   */
  private executeAnl(instruction: BitOperationInstruction, context: InstructionContext): BitOperationExecutionResult {
    const destOperand = context.operands[0];
    const srcOperand = context.operands[1];

    if (destOperand.type !== OperandType.CARRY_FLAG) {
      return this.createErrorResult('ANL bit operation requires carry as destination', context.programCounter, instruction.cycles);
    }

    // Check if complement is used (ANL C,/bit)
    const complement = srcOperand.raw.startsWith('/') || srcOperand.raw.startsWith('NOT');

    return this.executeCarryLogicalOperation(instruction, context, srcOperand, 'ANL', complement, (c, b) => c && b);
  }

  /**
   * Execute ORL C,bit / ORL C,/bit - OR carry with bit or complement
   * Opcodes: 0x72 (C,bit), 0xA0 (C,/bit)
   */
  private executeOrl(instruction: BitOperationInstruction, context: InstructionContext): BitOperationExecutionResult {
    const destOperand = context.operands[0];
    const srcOperand = context.operands[1];

    if (destOperand.type !== OperandType.CARRY_FLAG) {
      return this.createErrorResult('ORL bit operation requires carry as destination', context.programCounter, instruction.cycles);
    }

    // Check if complement is used (ORL C,/bit)
    const complement = srcOperand.raw.startsWith('/') || srcOperand.raw.startsWith('NOT');

    return this.executeCarryLogicalOperation(instruction, context, srcOperand, 'ORL', complement, (c, b) => c || b);
  }

  /**
   * Execute logical operation between carry flag and bit
   */
  private executeCarryLogicalOperation(
    instruction: BitOperationInstruction,
    context: InstructionContext,
    srcOperand: ParsedOperand,
    operation: string,
    complement: boolean,
    logicalOperation: (carry: boolean, bit: boolean) => boolean
  ): BitOperationExecutionResult {
    // Get carry flag value
    const carryValue = this.getCarryFlagValue();
    if (carryValue === null) {
      return this.createErrorResult('Failed to read carry flag', context.programCounter, instruction.cycles);
    }

    // Resolve source bit
    const bitInfo = this.resolveBitAddress(srcOperand);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid source bit address', context.programCounter, instruction.cycles);
    }

    // Apply complement if needed
    const bitValue = complement ? !bitInfo.bitValue : bitInfo.bitValue;

    // Perform logical operation
    const resultValue = logicalOperation(carryValue, bitValue);

    // Update carry flag
    const flagResult = operation === 'ANL' 
      ? this.flagManager.calculateAnlCBitFlags(bitInfo.bitValue, undefined, complement)
      : this.flagManager.calculateOrlCBitFlags(bitInfo.bitValue, undefined, complement);

    // Create operation context
    const operationContext: BitOperationContext = {
      bitAddress: bitInfo.bitAddress,
      byteAddress: bitInfo.byteAddress,
      bitPosition: bitInfo.bitPosition,
      originalBitValue: bitInfo.bitValue,
      newBitValue: resultValue, // New carry flag value
      operation: complement ? `${operation}_C_NOTBIT` : `${operation}_C_BIT`,
      carryInvolved: true,
      complementUsed: complement
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // CARRY FLAG OPERATIONS
  // ============================================================================

  /**
   * Execute carry flag specific operations
   */
  private executeCarryFlagOperation(
    instruction: BitOperationInstruction,
    context: InstructionContext,
    operation: string,
    newValue: boolean
  ): BitOperationExecutionResult {
    // Get current carry flag value
    const currentCarryValue = this.getCarryFlagValue();
    if (currentCarryValue === null) {
      return this.createErrorResult('Failed to read carry flag', context.programCounter, instruction.cycles);
    }

    // Update carry flag
    const flagResult = this.flagManager.setFlag('CY', newValue);

    // Create operation context
    const operationContext: BitOperationContext = {
      bitAddress: 0xD7, // Carry flag bit address
      byteAddress: SFRAddress.PSW,
      bitPosition: 7, // CY is bit 7 of PSW
      originalBitValue: currentCarryValue,
      newBitValue: newValue,
      operation: `${operation}_C`,
      carryInvolved: true
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // BIT ADDRESS RESOLUTION HELPERS
  // ============================================================================

  /**
   * Resolve bit address to detailed bit information
   */
  private resolveBitAddress(operand: ParsedOperand): BitAddressInfo {
    const bitAddress = operand.value || 0;

    // Validate bit address range
    if (bitAddress < 0 || bitAddress > 0xFF) {
      return {
        bitAddress,
        byteAddress: 0,
        bitPosition: 0,
        bitValue: false,
        addressable: false,
        isSFR: false,
        isCarryFlag: false
      };
    }

    // Special case: carry flag
    if (bitAddress === 0xD7) {
      const carryValue = this.getCarryFlagValue();
      return {
        bitAddress,
        byteAddress: SFRAddress.PSW,
        bitPosition: 7,
        bitValue: carryValue || false,
        addressable: true,
        isSFR: true,
        isCarryFlag: true
      };
    }

    if (bitAddress <= 0x7F) {
      // Bit-addressable RAM area (0x20-0x2F)
      const byteAddress = 0x20 + Math.floor(bitAddress / 8);
      const bitPosition = bitAddress % 8;
      
      // Read the byte and extract bit value
      const memResult = this.memoryManager.readMemory(byteAddress, MemorySpace.INTERNAL_DATA);
      const bitValue = memResult.success && memResult.value !== undefined
        ? (memResult.value >> bitPosition) & 1
        : 0;

      return {
        bitAddress,
        byteAddress,
        bitPosition,
        bitValue: bitValue !== 0,
        addressable: true,
        isSFR: false,
        isCarryFlag: false
      };
    } else {
      // Bit-addressable SFR area
      const byteAddress = bitAddress & 0xF8; // Clear lower 3 bits
      const bitPosition = bitAddress & 0x07; // Lower 3 bits
      
      // Validate SFR bit-addressability
      const isBitAddressableSFR = this.isBitAddressableSFR(byteAddress);
      
      if (!isBitAddressableSFR) {
        return {
          bitAddress,
          byteAddress,
          bitPosition,
          bitValue: false,
          addressable: false,
          isSFR: true,
          isCarryFlag: false
        };
      }
      
      // Read the SFR and extract bit value
      const regResult = this.registerManager.readRegister(byteAddress);
      const bitValue = regResult.success && regResult.value !== undefined
        ? (regResult.value >> bitPosition) & 1
        : 0;

      return {
        bitAddress,
        byteAddress,
        bitPosition,
        bitValue: bitValue !== 0,
        addressable: true,
        isSFR: true,
        isCarryFlag: false
      };
    }
  }

  /**
   * Check if SFR address is bit-addressable
   */
  private isBitAddressableSFR(address: number): boolean {
    // Bit-addressable SFRs are at addresses ending in 0 or 8
    const bitAddressableSFRs = [
      0x80, 0x88, 0x90, 0x98, 0xA0, 0xA8, 0xB0, 0xB8,
      0xC0, 0xC8, 0xD0, 0xD8, 0xE0, 0xE8, 0xF0, 0xF8
    ];
    return bitAddressableSFRs.includes(address);
  }

  /**
   * Write bit value to resolved bit location
   */
  private writeBit(bitInfo: BitAddressInfo, value: boolean): RegisterOperationResult {
    if (bitInfo.isCarryFlag) {
      // Use flag manager for carry flag
      return { success: true, cycles: 1 }; // Flag manager will handle this
    } else if (bitInfo.isSFR) {
      // Use register manager for SFR bits
      return this.registerManager.writeBit(bitInfo.bitAddress, value);
    } else {
      // Handle RAM bit manually
      const memResult = this.memoryManager.readMemory(bitInfo.byteAddress, MemorySpace.INTERNAL_DATA);
      if (!memResult.success || memResult.value === undefined) {
        return { success: false, error: 'Failed to read byte for bit operation', cycles: 1 };
      }

      const mask = 1 << bitInfo.bitPosition;
      const newByteValue = value 
        ? (memResult.value | mask)
        : (memResult.value & ~mask);

      const writeResult = this.memoryManager.writeMemory(bitInfo.byteAddress, newByteValue, MemorySpace.INTERNAL_DATA);
      return { success: writeResult.success, error: writeResult.error, cycles: writeResult.cycles };
    }
  }

  /**
   * Get current carry flag value
   */
  private getCarryFlagValue(): boolean | null {
    const pswResult = this.registerManager.readRegister(SFRAddress.PSW);
    if (!pswResult.success || pswResult.value === undefined) {
      return null;
    }
    return (pswResult.value & 0x80) !== 0; // CY flag is bit 7
  }

  // ============================================================================
  // RESULT CREATION HELPERS
  // ============================================================================

  /**
   * Create successful bit operation execution result
   */
  private createSuccessResult(
    nextPC: number,
    cycles: number,
    operationContext: BitOperationContext,
    flagChanges: FlagOperationResult[]
  ): BitOperationExecutionResult {
    return {
      success: true,
      nextPC,
      cyclesUsed: cycles,
      operationContext,
      flagChanges
    };
  }

  /**
   * Create error bit operation execution result
   */
  private createErrorResult(
    error: string,
    currentPC: number,
    cycles: number
  ): BitOperationExecutionResult {
    return {
      success: false,
      nextPC: currentPC,
      cyclesUsed: cycles,
      error,
      operationContext: {
        bitAddress: 0,
        byteAddress: 0,
        bitPosition: 0,
        originalBitValue: false,
        newBitValue: false,
        operation: 'ERROR',
        carryInvolved: false
      },
      flagChanges: []
    };
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Create bit operation executor instance
 */
export function createBitOperationExecutor(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): BitOperationExecutor {
  return new BitOperationExecutor(registerManager, memoryManager, flagManager);
}