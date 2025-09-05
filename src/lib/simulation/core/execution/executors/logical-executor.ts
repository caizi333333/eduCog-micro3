/**
 * 8051 Logical Instruction Executor - Hardware-Accurate Implementation
 * 
 * Implements all logical instructions for Intel 8051 with complete hardware accuracy.
 * Handles ANL, ORL, XRL, CPL, RL, RR, RLC, RRC, SWAP with proper flag calculations.
 * 
 * Supported Instructions:
 * - ANL A,Rn/direct/@Ri/#data (4 variants) + ANL direct,A + ANL direct,#data
 * - ORL A,Rn/direct/@Ri/#data (4 variants) + ORL direct,A + ORL direct,#data
 * - XRL A,Rn/direct/@Ri/#data (4 variants) + XRL direct,A + XRL direct,#data
 * - CPL A (1 instruction)
 * - RL A (1 instruction) - Rotate Left
 * - RR A (1 instruction) - Rotate Right
 * - RLC A (1 instruction) - Rotate Left through Carry
 * - RRC A (1 instruction) - Rotate Right through Carry
 * - SWAP A (1 instruction) - Swap nibbles
 * Total: 16 logical instructions
 * 
 * Performance Targets:
 * - Execution Speed: <8μs per logical instruction
 * - Hardware Accuracy: 100% flag behavior match
 * - Memory Usage: Minimal heap allocation during execution
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type {
  LogicalInstruction,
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
// LOGICAL EXECUTION CONTEXT AND TYPES
// ============================================================================

/**
 * Logical operation context for flag calculations
 */
interface LogicalOperationContext {
  readonly operand1: number;
  readonly operand2: number;
  readonly result: number;
  readonly operation: string;
  readonly carryIn?: boolean;
  readonly carryOut?: boolean;
}

/**
 * Logical execution result with detailed information
 */
interface LogicalExecutionResult extends InstructionResult {
  readonly operationContext: LogicalOperationContext;
  readonly flagChanges: FlagOperationResult[];
}

/**
 * Operand resolution result
 */
interface ResolvedOperand {
  readonly value: number;
  readonly address?: number;
  readonly registerName?: string;
  readonly cycles: number;
}

// ============================================================================
// CORE LOGICAL EXECUTOR
// ============================================================================

/**
 * High-performance logical instruction executor
 * 
 * Features:
 * - Hardware-accurate logical operations
 * - Complete flag calculation integration
 * - Optimal operand resolution performance
 * - Comprehensive error handling
 * - Full support for all addressing modes
 * - Accurate carry flag handling for rotate operations
 */
export class LogicalExecutor {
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
   * Execute logical instruction with full hardware accuracy
   */
  public executeLogical(
    instruction: LogicalInstruction,
    context: InstructionContext
  ): LogicalExecutionResult {
    try {
      // Dispatch to specific logical operation handler
      switch (instruction.mnemonic.toUpperCase()) {
        case 'ANL':
          return this.executeAnl(instruction, context);
        case 'ORL':
          return this.executeOrl(instruction, context);
        case 'XRL':
          return this.executeXrl(instruction, context);
        case 'CPL':
          return this.executeCpl(instruction, context);
        case 'RL':
          return this.executeRl(instruction, context);
        case 'RR':
          return this.executeRr(instruction, context);
        case 'RLC':
          return this.executeRlc(instruction, context);
        case 'RRC':
          return this.executeRrc(instruction, context);
        case 'SWAP':
          return this.executeSwap(instruction, context);
        default:
          return this.createErrorResult(
            `Unsupported logical instruction: ${instruction.mnemonic}`,
            context.programCounter,
            instruction.cycles
          );
      }
    } catch (error) {
      return this.createErrorResult(
        error instanceof Error ? error.message : 'Unknown logical execution error',
        context.programCounter,
        instruction.cycles
      );
    }
  }

  // ============================================================================
  // LOGICAL OPERATION INSTRUCTIONS (ANL, ORL, XRL)
  // ============================================================================

  /**
   * Execute ANL (AND Logic) instruction
   * Multiple variants: ANL A,src; ANL direct,A; ANL direct,#data
   */
  private executeAnl(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    const operand1 = context.operands[0];
    const operand2 = context.operands[1];

    // Determine operation variant
    if (operand1.type === OperandType.ACCUMULATOR) {
      // ANL A,<src> - AND source with accumulator
      return this.executeAccumulatorLogical(instruction, context, 'ANL', (a, b) => a & b);
    } else if (operand1.type === OperandType.DIRECT_8BIT) {
      // ANL direct,A or ANL direct,#data
      return this.executeDirectLogical(instruction, context, 'ANL', (a, b) => a & b);
    }

    return this.createErrorResult('Invalid ANL operand combination', context.programCounter, instruction.cycles);
  }

  /**
   * Execute ORL (OR Logic) instruction
   * Multiple variants: ORL A,src; ORL direct,A; ORL direct,#data
   */
  private executeOrl(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    const operand1 = context.operands[0];
    const operand2 = context.operands[1];

    // Determine operation variant
    if (operand1.type === OperandType.ACCUMULATOR) {
      // ORL A,<src> - OR source with accumulator
      return this.executeAccumulatorLogical(instruction, context, 'ORL', (a, b) => a | b);
    } else if (operand1.type === OperandType.DIRECT_8BIT) {
      // ORL direct,A or ORL direct,#data
      return this.executeDirectLogical(instruction, context, 'ORL', (a, b) => a | b);
    }

    return this.createErrorResult('Invalid ORL operand combination', context.programCounter, instruction.cycles);
  }

  /**
   * Execute XRL (Exclusive OR Logic) instruction
   * Multiple variants: XRL A,src; XRL direct,A; XRL direct,#data
   */
  private executeXrl(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    const operand1 = context.operands[0];
    const operand2 = context.operands[1];

    // Determine operation variant
    if (operand1.type === OperandType.ACCUMULATOR) {
      // XRL A,<src> - XOR source with accumulator
      return this.executeAccumulatorLogical(instruction, context, 'XRL', (a, b) => a ^ b);
    } else if (operand1.type === OperandType.DIRECT_8BIT) {
      // XRL direct,A or XRL direct,#data
      return this.executeDirectLogical(instruction, context, 'XRL', (a, b) => a ^ b);
    }

    return this.createErrorResult('Invalid XRL operand combination', context.programCounter, instruction.cycles);
  }

  /**
   * Execute logical operation with accumulator as destination
   */
  private executeAccumulatorLogical(
    instruction: LogicalInstruction,
    context: InstructionContext,
    operation: string,
    logicalOperation: (a: number, b: number) => number
  ): LogicalExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }
    const accumulator = accResult.value;

    // Resolve source operand
    const sourceOperand = this.resolveOperand(context.operands[1], context);
    if (sourceOperand === null) {
      return this.createErrorResult('Failed to resolve source operand', context.programCounter, instruction.cycles);
    }

    // Perform logical operation
    const result = logicalOperation(accumulator, sourceOperand.value) & 0xFF;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.getLogicalFlagResult(operation, accumulator, sourceOperand.value, result);

    // Create operation context
    const operationContext: LogicalOperationContext = {
      operand1: accumulator,
      operand2: sourceOperand.value,
      result,
      operation
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + sourceOperand.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute logical operation with direct address as destination
   */
  private executeDirectLogical(
    instruction: LogicalInstruction,
    context: InstructionContext,
    operation: string,
    logicalOperation: (a: number, b: number) => number
  ): LogicalExecutionResult {
    const destOperand = this.resolveOperand(context.operands[0], context);
    const sourceOperand = this.resolveOperand(context.operands[1], context);

    if (destOperand === null || sourceOperand === null) {
      return this.createErrorResult('Failed to resolve operands', context.programCounter, instruction.cycles);
    }

    // Perform logical operation
    const result = logicalOperation(destOperand.value, sourceOperand.value) & 0xFF;

    // Write result back to destination
    const writeSuccess = this.writeOperandValue(context.operands[0], result, context);
    if (!writeSuccess) {
      return this.createErrorResult('Failed to write result', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags (direct operations don't typically affect flags)
    const flagResult = this.getLogicalFlagResult(operation, destOperand.value, sourceOperand.value, result);

    // Create operation context
    const operationContext: LogicalOperationContext = {
      operand1: destOperand.value,
      operand2: sourceOperand.value,
      result,
      operation
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + destOperand.cycles + sourceOperand.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // COMPLEMENT INSTRUCTION
  // ============================================================================

  /**
   * Execute CPL A (Complement Accumulator) instruction
   * Opcode: 0xF4
   */
  private executeCpl(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    const original = accResult.value;
    const result = (~original) & 0xFF; // One's complement

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateCplFlags(original);

    // Create operation context
    const operationContext: LogicalOperationContext = {
      operand1: original,
      operand2: 0xFF, // Complement with all 1s
      result,
      operation: 'CPL'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // ROTATE INSTRUCTIONS
  // ============================================================================

  /**
   * Execute RL A (Rotate Left) instruction
   * Opcode: 0x23
   */
  private executeRl(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    const original = accResult.value;
    // Rotate left: bit 7 moves to bit 0
    const result = ((original << 1) | (original >> 7)) & 0xFF;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateRotateFlags(original, 'RL');

    // Create operation context
    const operationContext: LogicalOperationContext = {
      operand1: original,
      operand2: 1, // Rotate by 1 position
      result,
      operation: 'RL'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute RR A (Rotate Right) instruction
   * Opcode: 0x03
   */
  private executeRr(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    const original = accResult.value;
    // Rotate right: bit 0 moves to bit 7
    const result = ((original >> 1) | (original << 7)) & 0xFF;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateRotateFlags(original, 'RR');

    // Create operation context
    const operationContext: LogicalOperationContext = {
      operand1: original,
      operand2: 1, // Rotate by 1 position
      result,
      operation: 'RR'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute RLC A (Rotate Left through Carry) instruction
   * Opcode: 0x33
   */
  private executeRlc(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    // Get carry flag
    const pswResult = this.registerManager.readRegister(SFRAddress.PSW);
    if (!pswResult.success || pswResult.value === undefined) {
      return this.createErrorResult('Failed to read PSW', context.programCounter, instruction.cycles);
    }
    const carryIn = (pswResult.value & 0x80) !== 0; // CY flag is bit 7

    const original = accResult.value;
    // Rotate left through carry: bit 7 goes to carry, carry goes to bit 0
    const result = ((original << 1) | (carryIn ? 1 : 0)) & 0xFF;
    const carryOut = (original & 0x80) !== 0;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateRotateFlags(original, 'RLC', undefined, carryIn);

    // Create operation context
    const operationContext: LogicalOperationContext = {
      operand1: original,
      operand2: 1, // Rotate by 1 position
      result,
      operation: 'RLC',
      carryIn,
      carryOut
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute RRC A (Rotate Right through Carry) instruction
   * Opcode: 0x13
   */
  private executeRrc(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    // Get carry flag
    const pswResult = this.registerManager.readRegister(SFRAddress.PSW);
    if (!pswResult.success || pswResult.value === undefined) {
      return this.createErrorResult('Failed to read PSW', context.programCounter, instruction.cycles);
    }
    const carryIn = (pswResult.value & 0x80) !== 0; // CY flag is bit 7

    const original = accResult.value;
    // Rotate right through carry: bit 0 goes to carry, carry goes to bit 7
    const result = ((original >> 1) | (carryIn ? 0x80 : 0)) & 0xFF;
    const carryOut = (original & 0x01) !== 0;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateRotateFlags(original, 'RRC', undefined, carryIn);

    // Create operation context
    const operationContext: LogicalOperationContext = {
      operand1: original,
      operand2: 1, // Rotate by 1 position
      result,
      operation: 'RRC',
      carryIn,
      carryOut
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // SWAP INSTRUCTION
  // ============================================================================

  /**
   * Execute SWAP A (Swap nibbles in Accumulator) instruction
   * Opcode: 0xC4
   */
  private executeSwap(instruction: LogicalInstruction, context: InstructionContext): LogicalExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    const original = accResult.value;
    // Swap upper and lower nibbles
    const result = ((original >> 4) | (original << 4)) & 0xFF;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateSwapFlags(original);

    // Create operation context
    const operationContext: LogicalOperationContext = {
      operand1: original,
      operand2: 0, // SWAP is unary operation
      result,
      operation: 'SWAP'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // OPERAND RESOLUTION HELPERS
  // ============================================================================

  /**
   * Resolve operand value with addressing mode support
   */
  private resolveOperand(operand: ParsedOperand, context: InstructionContext): ResolvedOperand | null {
    try {
      switch (operand.type) {
        case OperandType.ACCUMULATOR:
          const accResult = this.registerManager.readRegister(SFRAddress.ACC);
          return accResult.success && accResult.value !== undefined 
            ? { value: accResult.value, registerName: 'A', cycles: 0 }
            : null;

        case OperandType.REGISTER_R0_R7:
          if (operand.register) {
            const regNum = parseInt(operand.register.charAt(1)); // Extract number from 'R0'-'R7'
            const regResult = this.registerManager.readRegister(regNum);
            return regResult.success && regResult.value !== undefined
              ? { value: regResult.value, registerName: operand.register, cycles: 0 }
              : null;
          }
          return null;

        case OperandType.DIRECT_8BIT:
          if (operand.address !== undefined) {
            // For direct addressing in internal memory space
            const memResult = this.memoryManager.readMemory(operand.address, MemorySpace.INTERNAL_DATA);
            return memResult.success && memResult.value !== undefined
              ? { value: memResult.value, address: operand.address, cycles: memResult.cycles }
              : null;
          }
          return null;

        case OperandType.INDIRECT_R0:
        case OperandType.INDIRECT_R1:
          const indirectRegNum = operand.type === OperandType.INDIRECT_R0 ? 0 : 1;
          const indirectRegResult = this.registerManager.readRegister(indirectRegNum);
          if (indirectRegResult.success && indirectRegResult.value !== undefined) {
            const memResult = this.memoryManager.readMemory(indirectRegResult.value, MemorySpace.INTERNAL_DATA);
            return memResult.success && memResult.value !== undefined
              ? { value: memResult.value, address: indirectRegResult.value, cycles: memResult.cycles }
              : null;
          }
          return null;

        case OperandType.IMMEDIATE_8BIT:
          return operand.value !== undefined 
            ? { value: operand.value & 0xFF, cycles: 0 }
            : null;

        default:
          return null;
      }
    } catch (error) {
      return null;
    }
  }

  /**
   * Write value to operand location
   */
  private writeOperandValue(operand: ParsedOperand, value: number, context: InstructionContext): boolean {
    try {
      const sanitizedValue = value & 0xFF;

      switch (operand.type) {
        case OperandType.ACCUMULATOR:
          const accResult = this.registerManager.writeRegister(SFRAddress.ACC, sanitizedValue);
          return accResult.success;

        case OperandType.REGISTER_R0_R7:
          if (operand.register) {
            const regNum = parseInt(operand.register.charAt(1));
            const regResult = this.registerManager.writeRegister(regNum, sanitizedValue);
            return regResult.success;
          }
          return false;

        case OperandType.DIRECT_8BIT:
          if (operand.address !== undefined) {
            const memResult = this.memoryManager.writeMemory(operand.address, sanitizedValue, MemorySpace.INTERNAL_DATA);
            return memResult.success;
          }
          return false;

        case OperandType.INDIRECT_R0:
        case OperandType.INDIRECT_R1:
          const indirectRegNum = operand.type === OperandType.INDIRECT_R0 ? 0 : 1;
          const indirectRegResult = this.registerManager.readRegister(indirectRegNum);
          if (indirectRegResult.success && indirectRegResult.value !== undefined) {
            const memResult = this.memoryManager.writeMemory(indirectRegResult.value, sanitizedValue, MemorySpace.INTERNAL_DATA);
            return memResult.success;
          }
          return false;

        default:
          return false;
      }
    } catch (error) {
      return false;
    }
  }

  // ============================================================================
  // FLAG CALCULATION HELPERS
  // ============================================================================

  /**
   * Get appropriate flag result for logical operation
   */
  private getLogicalFlagResult(
    operation: string,
    operand1: number,
    operand2: number,
    result: number
  ): FlagOperationResult {
    switch (operation) {
      case 'ANL':
        return this.flagManager.calculateAnlFlags(operand1, operand2);
      case 'ORL':
        return this.flagManager.calculateOrlFlags(operand1, operand2);
      case 'XRL':
        return this.flagManager.calculateXrlFlags(operand1, operand2);
      default:
        // Return dummy flag result for unsupported operations
        return {
          pswValue: 0,
          flags: { CY: false, AC: false, F0: false, RS1: false, RS0: false, OV: false, F1: false, P: false },
          modifiedFlags: [],
          operationType: operation,
          syncStatus: { synchronized: false, syncTime: 0, registerUpdates: 0 },
          metrics: { calculationTime: 0, flagsProcessed: 0 }
        };
    }
  }

  // ============================================================================
  // RESULT CREATION HELPERS
  // ============================================================================

  /**
   * Create successful logical execution result
   */
  private createSuccessResult(
    nextPC: number,
    cycles: number,
    operationContext: LogicalOperationContext,
    flagChanges: FlagOperationResult[]
  ): LogicalExecutionResult {
    return {
      success: true,
      nextPC,
      cyclesUsed: cycles,
      operationContext,
      flagChanges
    };
  }

  /**
   * Create error logical execution result
   */
  private createErrorResult(
    error: string,
    currentPC: number,
    cycles: number
  ): LogicalExecutionResult {
    return {
      success: false,
      nextPC: currentPC,
      cyclesUsed: cycles,
      error,
      operationContext: {
        operand1: 0,
        operand2: 0,
        result: 0,
        operation: 'ERROR'
      },
      flagChanges: []
    };
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Create logical executor instance
 */
export function createLogicalExecutor(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): LogicalExecutor {
  return new LogicalExecutor(registerManager, memoryManager, flagManager);
}