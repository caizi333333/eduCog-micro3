/**
 * 8051 Data Transfer Instruction Executor - Hardware-Accurate Implementation
 * 
 * Implements all data transfer instructions for Intel 8051 with complete hardware accuracy.
 * Handles the complex MOV instruction family, PUSH/POP, XCH/XCHD, MOVC/MOVX operations.
 * 
 * Supported Instructions:
 * - MOV A,src / MOV dst,A (multiple variants - 16+ opcodes)
 * - MOV Rn,src / MOV dst,Rn (multiple variants)
 * - MOV direct,src / MOV dst,direct (multiple variants)
 * - MOV @Ri,src / MOV dst,@Ri (multiple variants)
 * - MOV DPTR,#data16 (1 instruction)
 * - MOVC A,@A+DPTR / MOVC A,@A+PC (2 instructions)
 * - MOVX A,@Ri / MOVX @Ri,A / MOVX A,@DPTR / MOVX @DPTR,A (4 instructions)
 * - PUSH direct / POP direct (2 instructions)
 * - XCH A,src (4 variants)
 * - XCHD A,@Ri (2 variants)
 * Total: 28+ data transfer instructions
 * 
 * Performance Targets:
 * - Execution Speed: <12μs per data transfer instruction
 * - Hardware Accuracy: 100% addressing mode behavior
 * - Memory Usage: Efficient bulk transfer operations
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type {
  DataTransferInstruction,
  InstructionContext,
  InstructionResult,
  ParsedOperand
} from '../../../types/instruction-types';

import { OperandType } from '../../../types/instruction-types';

import type { RegisterManager, RegisterOperationResult } from '../../registers/register-manager';
import type { MemoryManager, MemoryOperationResult } from '../../memory/memory-manager';
import type { FlagManager, FlagOperationResult } from '../../flags/flag-manager';
import { MemorySpace } from '../../../types/memory-types';
import { SFR_ADDRESSES } from '../../../constants/register-map';

// ============================================================================
// DATA TRANSFER EXECUTION CONTEXT AND TYPES
// ============================================================================

/**
 * Data transfer operation context
 */
interface DataTransferOperationContext {
  readonly sourceValue: number;
  readonly destinationAddress?: number;
  readonly sourceAddress?: number;
  readonly operation: string;
  readonly transferSize: number; // 8-bit or 16-bit transfer
  readonly memorySpace: MemorySpace;
}

/**
 * Data transfer execution result with detailed information
 */
interface DataTransferExecutionResult extends InstructionResult {
  readonly operationContext: DataTransferOperationContext;
  readonly flagChanges: FlagOperationResult[];
  readonly stackPointerChange?: number;
}

/**
 * Operand resolution result with extended information
 */
interface ResolvedOperand {
  readonly value: number;
  readonly address?: number;
  readonly registerName?: string;
  readonly memorySpace?: MemorySpace;
  readonly cycles: number;
  readonly is16Bit?: boolean;
}

/**
 * Stack operation context
 */
interface StackOperationContext {
  readonly stackPointer: number;
  readonly newStackPointer: number;
  readonly operation: 'PUSH' | 'POP';
  readonly value: number;
}

// ============================================================================
// CORE DATA TRANSFER EXECUTOR
// ============================================================================

/**
 * High-performance data transfer instruction executor
 * 
 * Features:
 * - Complete MOV instruction family support
 * - Hardware-accurate stack operations (PUSH/POP)
 * - External memory access (MOVX) with proper timing
 * - Code memory access (MOVC) with indexed addressing
 * - Exchange operations (XCH/XCHD) with nibble precision
 * - Optimal addressing mode resolution
 * - Comprehensive error handling and validation
 */
export class DataTransferExecutor {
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
   * Execute data transfer instruction with full hardware accuracy
   */
  public executeDataTransfer(
    instruction: DataTransferInstruction,
    context: InstructionContext
  ): DataTransferExecutionResult {
    try {
      // Dispatch to specific data transfer operation handler
      switch (instruction.mnemonic.toUpperCase()) {
        case 'MOV':
          return this.executeMov(instruction, context);
        case 'MOVC':
          return this.executeMovc(instruction, context);
        case 'MOVX':
          return this.executeMovx(instruction, context);
        case 'PUSH':
          return this.executePush(instruction, context);
        case 'POP':
          return this.executePop(instruction, context);
        case 'XCH':
          return this.executeXch(instruction, context);
        case 'XCHD':
          return this.executeXchd(instruction, context);
        default:
          return this.createErrorResult(
            `Unsupported data transfer instruction: ${instruction.mnemonic}`,
            context.programCounter,
            instruction.cycles
          );
      }
    } catch (error) {
      return this.createErrorResult(
        error instanceof Error ? error.message : 'Unknown data transfer execution error',
        context.programCounter,
        instruction.cycles
      );
    }
  }

  // ============================================================================
  // MOV INSTRUCTION FAMILY - CORE DATA MOVEMENT
  // ============================================================================

  /**
   * Execute MOV instruction with comprehensive addressing mode support
   * Handles all 16+ MOV variants with different operand combinations
   */
  private executeMov(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    const destOperand = context.operands[0];
    const srcOperand = context.operands[1];

    // Special case: MOV DPTR,#data16 (16-bit immediate to DPTR)
    if (destOperand.type === OperandType.DPTR && srcOperand.type === OperandType.IMMEDIATE_16BIT) {
      return this.executeMovDptr(instruction, context);
    }

    // Resolve source operand
    const sourceResolved = this.resolveOperand(srcOperand, context);
    if (sourceResolved === null) {
      return this.createErrorResult('Failed to resolve source operand', context.programCounter, instruction.cycles);
    }

    // Perform the move operation
    const writeSuccess = this.writeOperandValue(destOperand, sourceResolved.value, context);
    if (!writeSuccess) {
      return this.createErrorResult('Failed to write destination operand', context.programCounter, instruction.cycles);
    }

    // Determine memory space for operation context
    const memorySpace = this.getOperandMemorySpace(destOperand, srcOperand);

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: sourceResolved.value,
      sourceAddress: sourceResolved.address,
      destinationAddress: this.getOperandAddress(destOperand),
      operation: 'MOV',
      transferSize: 8,
      memorySpace
    };

    // MOV instructions don't typically affect flags, except MOV A,src updates parity
    const flagChanges: FlagOperationResult[] = [];
    if (destOperand.type === OperandType.ACCUMULATOR) {
      const parityFlag = this.flagManager.updateParityFlag(sourceResolved.value);
      flagChanges.push(parityFlag);
    }

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + sourceResolved.cycles,
      operationContext,
      flagChanges
    );
  }

  /**
   * Execute MOV DPTR,#data16 - 16-bit immediate to Data Pointer
   * Opcode: 0x90
   */
  private executeMovDptr(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    const immediate16 = context.operands[1].value;
    if (immediate16 === undefined || immediate16 < 0 || immediate16 > 0xFFFF) {
      return this.createErrorResult('Invalid 16-bit immediate value', context.programCounter, instruction.cycles);
    }

    const highByte = (immediate16 >> 8) & 0xFF;
    const lowByte = immediate16 & 0xFF;

    // Write to DPH and DPL registers
    const dphResult = this.registerManager.writeRegister(SFR_ADDRESSES.DPH, highByte);
    const dplResult = this.registerManager.writeRegister(SFR_ADDRESSES.DPL, lowByte);

    if (!dphResult.success || !dplResult.success) {
      return this.createErrorResult('Failed to write DPTR registers', context.programCounter, instruction.cycles);
    }

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: immediate16,
      operation: 'MOV_DPTR',
      transferSize: 16,
      memorySpace: MemorySpace.INTERNAL_DATA
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      []
    );
  }

  // ============================================================================
  // CODE MEMORY ACCESS - MOVC INSTRUCTIONS
  // ============================================================================

  /**
   * Execute MOVC A,@A+DPTR or MOVC A,@A+PC - Code memory read with indexed addressing
   * Opcodes: 0x93 (@A+DPTR), 0x83 (@A+PC)
   */
  private executeMovc(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    // Get accumulator value for index
    const accResult = this.registerManager.readRegister(SFR_ADDRESSES.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }
    const accValue = accResult.value;

    let baseAddress: number;
    let operationName: string;

    // Determine base address based on second operand
    const indexOperand = context.operands[1];
    if (indexOperand.type === OperandType.INDIRECT_DPTR) {
      // MOVC A,@A+DPTR
      const dphResult = this.registerManager.readRegister(SFR_ADDRESSES.DPH);
      const dplResult = this.registerManager.readRegister(SFR_ADDRESSES.DPL);
      
      if (!dphResult.success || dphResult.value === undefined ||
          !dplResult.success || dplResult.value === undefined) {
        return this.createErrorResult('Failed to read DPTR', context.programCounter, instruction.cycles);
      }
      
      baseAddress = (dphResult.value << 8) | dplResult.value;
      operationName = 'MOVC_DPTR';
    } else if (indexOperand.type === OperandType.INDIRECT_PC) {
      // MOVC A,@A+PC
      baseAddress = context.programCounter + instruction.length; // PC after instruction
      operationName = 'MOVC_PC';
    } else {
      return this.createErrorResult('Invalid MOVC addressing mode', context.programCounter, instruction.cycles);
    }

    // Calculate effective address
    const effectiveAddress = (baseAddress + accValue) & 0xFFFF;

    // Read from program memory (CODE space)
    const codeResult = this.memoryManager.readMemory(effectiveAddress, MemorySpace.PROGRAM);
    if (!codeResult.success || codeResult.value === undefined) {
      return this.createErrorResult('Failed to read code memory', context.programCounter, instruction.cycles);
    }

    // Write result to accumulator
    const writeResult = this.registerManager.writeRegister(SFR_ADDRESSES.ACC, codeResult.value);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Update parity flag
    const parityFlag = this.flagManager.updateParityFlag(codeResult.value);

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: codeResult.value,
      sourceAddress: effectiveAddress,
      operation: operationName,
      transferSize: 8,
      memorySpace: MemorySpace.PROGRAM
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + codeResult.cycles,
      operationContext,
      [parityFlag]
    );
  }

  // ============================================================================
  // EXTERNAL MEMORY ACCESS - MOVX INSTRUCTIONS
  // ============================================================================

  /**
   * Execute MOVX instructions for external data memory access
   * Opcodes: 0xE0 (A,@DPTR), 0xF0 (@DPTR,A), 0xE2/E3 (A,@Ri), 0xF2/F3 (@Ri,A)
   */
  private executeMovx(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    const destOperand = context.operands[0];
    const srcOperand = context.operands[1];

    // Determine MOVX variant
    if (destOperand.type === OperandType.ACCUMULATOR) {
      // MOVX A,@DPTR or MOVX A,@Ri - Read from external memory
      return this.executeMovxRead(instruction, context);
    } else if (srcOperand.type === OperandType.ACCUMULATOR) {
      // MOVX @DPTR,A or MOVX @Ri,A - Write to external memory
      return this.executeMovxWrite(instruction, context);
    }

    return this.createErrorResult('Invalid MOVX operand combination', context.programCounter, instruction.cycles);
  }

  /**
   * Execute MOVX read operations (A <- external memory)
   */
  private executeMovxRead(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    const srcOperand = context.operands[1];
    let externalAddress: number;
    let operationName: string;

    // Determine external memory address
    if (srcOperand.type === OperandType.INDIRECT_DPTR) {
      // MOVX A,@DPTR
      const dphResult = this.registerManager.readRegister(SFR_ADDRESSES.DPH);
      const dplResult = this.registerManager.readRegister(SFR_ADDRESSES.DPL);
      
      if (!dphResult.success || dphResult.value === undefined ||
          !dplResult.success || dplResult.value === undefined) {
        return this.createErrorResult('Failed to read DPTR', context.programCounter, instruction.cycles);
      }
      
      externalAddress = (dphResult.value << 8) | dplResult.value;
      operationName = 'MOVX_READ_DPTR';
    } else if (srcOperand.type === OperandType.INDIRECT_R0 || srcOperand.type === OperandType.INDIRECT_R1) {
      // MOVX A,@Ri
      const regNum = srcOperand.type === OperandType.INDIRECT_R0 ? 0 : 1;
      const regResult = this.registerManager.readRegister(regNum);
      
      if (!regResult.success || regResult.value === undefined) {
        return this.createErrorResult(`Failed to read R${regNum}`, context.programCounter, instruction.cycles);
      }
      
      externalAddress = regResult.value; // 8-bit address for @Ri
      operationName = `MOVX_READ_R${regNum}`;
    } else {
      return this.createErrorResult('Invalid MOVX read addressing', context.programCounter, instruction.cycles);
    }

    // Read from external data memory
    const xdataResult = this.memoryManager.readMemory(externalAddress, MemorySpace.EXTERNAL_DATA);
    if (!xdataResult.success || xdataResult.value === undefined) {
      return this.createErrorResult('Failed to read external memory', context.programCounter, instruction.cycles);
    }

    // Write result to accumulator
    const writeResult = this.registerManager.writeRegister(SFR_ADDRESSES.ACC, xdataResult.value);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Update parity flag
    const parityFlag = this.flagManager.updateParityFlag(xdataResult.value);

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: xdataResult.value,
      sourceAddress: externalAddress,
      operation: operationName,
      transferSize: 8,
      memorySpace: MemorySpace.EXTERNAL_DATA
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + xdataResult.cycles,
      operationContext,
      [parityFlag]
    );
  }

  /**
   * Execute MOVX write operations (external memory <- A)
   */
  private executeMovxWrite(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFR_ADDRESSES.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }
    const accValue = accResult.value;

    const destOperand = context.operands[0];
    let externalAddress: number;
    let operationName: string;

    // Determine external memory address
    if (destOperand.type === OperandType.INDIRECT_DPTR) {
      // MOVX @DPTR,A
      const dphResult = this.registerManager.readRegister(SFR_ADDRESSES.DPH);
      const dplResult = this.registerManager.readRegister(SFR_ADDRESSES.DPL);
      
      if (!dphResult.success || dphResult.value === undefined ||
          !dplResult.success || dplResult.value === undefined) {
        return this.createErrorResult('Failed to read DPTR', context.programCounter, instruction.cycles);
      }
      
      externalAddress = (dphResult.value << 8) | dplResult.value;
      operationName = 'MOVX_WRITE_DPTR';
    } else if (destOperand.type === OperandType.INDIRECT_R0 || destOperand.type === OperandType.INDIRECT_R1) {
      // MOVX @Ri,A
      const regNum = destOperand.type === OperandType.INDIRECT_R0 ? 0 : 1;
      const regResult = this.registerManager.readRegister(regNum);
      
      if (!regResult.success || regResult.value === undefined) {
        return this.createErrorResult(`Failed to read R${regNum}`, context.programCounter, instruction.cycles);
      }
      
      externalAddress = regResult.value; // 8-bit address for @Ri
      operationName = `MOVX_WRITE_R${regNum}`;
    } else {
      return this.createErrorResult('Invalid MOVX write addressing', context.programCounter, instruction.cycles);
    }

    // Write to external data memory
    const xdataResult = this.memoryManager.writeMemory(externalAddress, accValue, MemorySpace.EXTERNAL_DATA);
    if (!xdataResult.success) {
      return this.createErrorResult('Failed to write external memory', context.programCounter, instruction.cycles);
    }

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: accValue,
      destinationAddress: externalAddress,
      operation: operationName,
      transferSize: 8,
      memorySpace: MemorySpace.EXTERNAL_DATA
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + xdataResult.cycles,
      operationContext,
      []
    );
  }

  // ============================================================================
  // STACK OPERATIONS - PUSH AND POP
  // ============================================================================

  /**
   * Execute PUSH direct - Push direct byte onto stack
   * Opcode: 0xC0
   */
  private executePush(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    // Get current stack pointer
    const spResult = this.registerManager.readRegister(SFR_ADDRESSES.SP);
    if (!spResult.success || spResult.value === undefined) {
      return this.createErrorResult('Failed to read stack pointer', context.programCounter, instruction.cycles);
    }
    const currentSP = spResult.value;

    // Resolve source operand
    const sourceOperand = this.resolveOperand(context.operands[0], context);
    if (sourceOperand === null) {
      return this.createErrorResult('Failed to resolve source operand', context.programCounter, instruction.cycles);
    }

    // Increment stack pointer
    const newSP = (currentSP + 1) & 0xFF;
    const spWriteResult = this.registerManager.writeRegister(SFR_ADDRESSES.SP, newSP);
    if (!spWriteResult.success) {
      return this.createErrorResult('Failed to update stack pointer', context.programCounter, instruction.cycles);
    }

    // Push data to stack (internal memory at SP address)
    const stackResult = this.memoryManager.writeMemory(newSP, sourceOperand.value, MemorySpace.INTERNAL_DATA);
    if (!stackResult.success) {
      return this.createErrorResult('Failed to write to stack', context.programCounter, instruction.cycles);
    }

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: sourceOperand.value,
      sourceAddress: sourceOperand.address,
      destinationAddress: newSP,
      operation: 'PUSH',
      transferSize: 8,
      memorySpace: MemorySpace.INTERNAL_DATA
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + sourceOperand.cycles + stackResult.cycles,
      operationContext,
      [],
      newSP - currentSP
    );
  }

  /**
   * Execute POP direct - Pop byte from stack to direct address
   * Opcode: 0xD0
   */
  private executePop(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    // Get current stack pointer
    const spResult = this.registerManager.readRegister(SFR_ADDRESSES.SP);
    if (!spResult.success || spResult.value === undefined) {
      return this.createErrorResult('Failed to read stack pointer', context.programCounter, instruction.cycles);
    }
    const currentSP = spResult.value;

    if (currentSP === 0) {
      return this.createErrorResult('Stack underflow', context.programCounter, instruction.cycles);
    }

    // Pop data from stack
    const stackResult = this.memoryManager.readMemory(currentSP, MemorySpace.INTERNAL_DATA);
    if (!stackResult.success || stackResult.value === undefined) {
      return this.createErrorResult('Failed to read from stack', context.programCounter, instruction.cycles);
    }

    // Write popped data to destination
    const writeSuccess = this.writeOperandValue(context.operands[0], stackResult.value, context);
    if (!writeSuccess) {
      return this.createErrorResult('Failed to write destination operand', context.programCounter, instruction.cycles);
    }

    // Decrement stack pointer
    const newSP = (currentSP - 1) & 0xFF;
    const spWriteResult = this.registerManager.writeRegister(SFR_ADDRESSES.SP, newSP);
    if (!spWriteResult.success) {
      return this.createErrorResult('Failed to update stack pointer', context.programCounter, instruction.cycles);
    }

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: stackResult.value,
      sourceAddress: currentSP,
      destinationAddress: this.getOperandAddress(context.operands[0]),
      operation: 'POP',
      transferSize: 8,
      memorySpace: MemorySpace.INTERNAL_DATA
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + stackResult.cycles,
      operationContext,
      [],
      newSP - currentSP
    );
  }

  // ============================================================================
  // EXCHANGE OPERATIONS - XCH AND XCHD
  // ============================================================================

  /**
   * Execute XCH A,<src> - Exchange accumulator with source
   * Opcodes: 0xC8-0xCF (Rn), 0xC5 (direct), 0xC6-0xC7 (@Ri)
   */
  private executeXch(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFR_ADDRESSES.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }
    const accValue = accResult.value;

    // Resolve source operand
    const sourceOperand = this.resolveOperand(context.operands[1], context);
    if (sourceOperand === null) {
      return this.createErrorResult('Failed to resolve source operand', context.programCounter, instruction.cycles);
    }
    const sourceValue = sourceOperand.value;

    // Perform exchange: A gets source value, source gets A value
    const accWriteResult = this.registerManager.writeRegister(SFR_ADDRESSES.ACC, sourceValue);
    if (!accWriteResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    const sourceWriteSuccess = this.writeOperandValue(context.operands[1], accValue, context);
    if (!sourceWriteSuccess) {
      return this.createErrorResult('Failed to write source operand', context.programCounter, instruction.cycles);
    }

    // Update parity flag for new accumulator value
    const parityFlag = this.flagManager.updateParityFlag(sourceValue);

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: sourceValue,
      sourceAddress: sourceOperand.address,
      operation: 'XCH',
      transferSize: 8,
      memorySpace: MemorySpace.INTERNAL_DATA
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + sourceOperand.cycles,
      operationContext,
      [parityFlag]
    );
  }

  /**
   * Execute XCHD A,@Ri - Exchange lower nibbles of accumulator and indirect RAM
   * Opcodes: 0xD6 (@R0), 0xD7 (@R1)
   */
  private executeXchd(instruction: DataTransferInstruction, context: InstructionContext): DataTransferExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFR_ADDRESSES.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }
    const accValue = accResult.value;

    // Resolve indirect operand
    const sourceOperand = this.resolveOperand(context.operands[1], context);
    if (sourceOperand === null) {
      return this.createErrorResult('Failed to resolve indirect operand', context.programCounter, instruction.cycles);
    }
    const sourceValue = sourceOperand.value;

    // Exchange lower nibbles only
    const accLowerNibble = accValue & 0x0F;
    const sourceLowerNibble = sourceValue & 0x0F;
    
    const newAccValue = (accValue & 0xF0) | sourceLowerNibble;
    const newSourceValue = (sourceValue & 0xF0) | accLowerNibble;

    // Write back values
    const accWriteResult = this.registerManager.writeRegister(SFR_ADDRESSES.ACC, newAccValue);
    if (!accWriteResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    const sourceWriteSuccess = this.writeOperandValue(context.operands[1], newSourceValue, context);
    if (!sourceWriteSuccess) {
      return this.createErrorResult('Failed to write indirect operand', context.programCounter, instruction.cycles);
    }

    // Update parity flag for new accumulator value
    const parityFlag = this.flagManager.updateParityFlag(newAccValue);

    // Create operation context
    const operationContext: DataTransferOperationContext = {
      sourceValue: newAccValue,
      sourceAddress: sourceOperand.address,
      operation: 'XCHD',
      transferSize: 4, // Nibble exchange
      memorySpace: MemorySpace.INTERNAL_DATA
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + sourceOperand.cycles,
      operationContext,
      [parityFlag]
    );
  }

  // ============================================================================
  // OPERAND RESOLUTION AND UTILITY HELPERS
  // ============================================================================

  /**
   * Resolve operand value with comprehensive addressing mode support
   */
  private resolveOperand(operand: ParsedOperand, context: InstructionContext): ResolvedOperand | null {
    try {
      switch (operand.type) {
        case OperandType.ACCUMULATOR:
          const accResult = this.registerManager.readRegister(SFR_ADDRESSES.ACC);
          return accResult.success && accResult.value !== undefined 
            ? { value: accResult.value, registerName: 'A', cycles: 0 }
            : null;

        case OperandType.REGISTER_R0_R7:
          if (operand.register) {
            const regNum = parseInt(operand.register.charAt(1));
            const regResult = this.registerManager.readRegister(regNum);
            return regResult.success && regResult.value !== undefined
              ? { value: regResult.value, registerName: operand.register, cycles: 0 }
              : null;
          }
          return null;

        case OperandType.REGISTER_B:
          const bResult = this.registerManager.readRegister(SFR_ADDRESSES.B);
          return bResult.success && bResult.value !== undefined
            ? { value: bResult.value, registerName: 'B', cycles: 0 }
            : null;

        case OperandType.DPTR:
          const dphResult = this.registerManager.readRegister(SFR_ADDRESSES.DPH);
          const dplResult = this.registerManager.readRegister(SFR_ADDRESSES.DPL);
          if (dphResult.success && dphResult.value !== undefined &&
              dplResult.success && dplResult.value !== undefined) {
            const dptr = (dphResult.value << 8) | dplResult.value;
            return { value: dptr, registerName: 'DPTR', cycles: 0, is16Bit: true };
          }
          return null;

        case OperandType.DIRECT_8BIT:
          if (operand.address !== undefined) {
            // Check if address is SFR range or internal RAM
            const memorySpace = operand.address >= 0x80 ? MemorySpace.SFR : MemorySpace.INTERNAL_DATA;
            
            if (memorySpace === MemorySpace.SFR) {
              // Use register manager for SFR access
              const regResult = this.registerManager.readRegister(operand.address);
              return regResult.success && regResult.value !== undefined
                ? { value: regResult.value, address: operand.address, memorySpace, cycles: regResult.cycles }
                : null;
            } else {
              // Use memory manager for internal RAM access
              const memResult = this.memoryManager.readMemory(operand.address, memorySpace);
              return memResult.success && memResult.value !== undefined
                ? { value: memResult.value, address: operand.address, memorySpace, cycles: memResult.cycles }
                : null;
            }
          }
          return null;

        case OperandType.INDIRECT_R0:
        case OperandType.INDIRECT_R1:
          const indirectRegNum = operand.type === OperandType.INDIRECT_R0 ? 0 : 1;
          const indirectRegResult = this.registerManager.readRegister(indirectRegNum);
          if (indirectRegResult.success && indirectRegResult.value !== undefined) {
            const memResult = this.memoryManager.readMemory(indirectRegResult.value, MemorySpace.INTERNAL_DATA);
            return memResult.success && memResult.value !== undefined
              ? { value: memResult.value, address: indirectRegResult.value, memorySpace: MemorySpace.INTERNAL_DATA, cycles: memResult.cycles }
              : null;
          }
          return null;

        case OperandType.IMMEDIATE_8BIT:
          return operand.value !== undefined 
            ? { value: operand.value & 0xFF, cycles: 0 }
            : null;

        case OperandType.IMMEDIATE_16BIT:
          return operand.value !== undefined 
            ? { value: operand.value & 0xFFFF, cycles: 0, is16Bit: true }
            : null;

        default:
          return null;
      }
    } catch (error) {
      return null;
    }
  }

  /**
   * Write value to operand location with comprehensive addressing support
   */
  private writeOperandValue(operand: ParsedOperand, value: number, context: InstructionContext): boolean {
    try {
      const sanitizedValue = operand.type === OperandType.DPTR || operand.type === OperandType.IMMEDIATE_16BIT
        ? value & 0xFFFF
        : value & 0xFF;

      switch (operand.type) {
        case OperandType.ACCUMULATOR:
          return this.registerManager.writeRegister(SFR_ADDRESSES.ACC, sanitizedValue).success;

        case OperandType.REGISTER_R0_R7:
          if (operand.register) {
            const regNum = parseInt(operand.register.charAt(1));
            return this.registerManager.writeRegister(regNum, sanitizedValue).success;
          }
          return false;

        case OperandType.REGISTER_B:
          return this.registerManager.writeRegister(SFR_ADDRESSES.B, sanitizedValue).success;

        case OperandType.DPTR:
          const highByte = (sanitizedValue >> 8) & 0xFF;
          const lowByte = sanitizedValue & 0xFF;
          const dphResult = this.registerManager.writeRegister(SFR_ADDRESSES.DPH, highByte);
          const dplResult = this.registerManager.writeRegister(SFR_ADDRESSES.DPL, lowByte);
          return dphResult.success && dplResult.success;

        case OperandType.DIRECT_8BIT:
          if (operand.address !== undefined) {
            // Check if address is SFR range or internal RAM
            const memorySpace = operand.address >= 0x80 ? MemorySpace.SFR : MemorySpace.INTERNAL_DATA;
            
            if (memorySpace === MemorySpace.SFR) {
              return this.registerManager.writeRegister(operand.address, sanitizedValue).success;
            } else {
              return this.memoryManager.writeMemory(operand.address, sanitizedValue, memorySpace).success;
            }
          }
          return false;

        case OperandType.INDIRECT_R0:
        case OperandType.INDIRECT_R1:
          const indirectRegNum = operand.type === OperandType.INDIRECT_R0 ? 0 : 1;
          const indirectRegResult = this.registerManager.readRegister(indirectRegNum);
          if (indirectRegResult.success && indirectRegResult.value !== undefined) {
            return this.memoryManager.writeMemory(indirectRegResult.value, sanitizedValue, MemorySpace.INTERNAL_DATA).success;
          }
          return false;

        default:
          return false;
      }
    } catch (error) {
      return false;
    }
  }

  /**
   * Get operand address for operation context
   */
  private getOperandAddress(operand: ParsedOperand): number | undefined {
    return operand.address;
  }

  /**
   * Determine memory space for operation context
   */
  private getOperandMemorySpace(destOperand: ParsedOperand, srcOperand: ParsedOperand): MemorySpace {
    if (destOperand.address !== undefined && destOperand.address >= 0x80) {
      return MemorySpace.SFR;
    }
    if (srcOperand.address !== undefined && srcOperand.address >= 0x80) {
      return MemorySpace.SFR;
    }
    return MemorySpace.INTERNAL_DATA;
  }

  // ============================================================================
  // RESULT CREATION HELPERS
  // ============================================================================

  /**
   * Create successful data transfer execution result
   */
  private createSuccessResult(
    nextPC: number,
    cycles: number,
    operationContext: DataTransferOperationContext,
    flagChanges: FlagOperationResult[],
    stackPointerChange?: number
  ): DataTransferExecutionResult {
    return {
      success: true,
      nextPC,
      cyclesUsed: cycles,
      operationContext,
      flagChanges,
      stackPointerChange
    };
  }

  /**
   * Create error data transfer execution result
   */
  private createErrorResult(
    error: string,
    currentPC: number,
    cycles: number
  ): DataTransferExecutionResult {
    return {
      success: false,
      nextPC: currentPC,
      cyclesUsed: cycles,
      error,
      operationContext: {
        sourceValue: 0,
        operation: 'ERROR',
        transferSize: 0,
        memorySpace: MemorySpace.INTERNAL_DATA
      },
      flagChanges: []
    };
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Create data transfer executor instance
 */
export function createDataTransferExecutor(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): DataTransferExecutor {
  return new DataTransferExecutor(registerManager, memoryManager, flagManager);
}