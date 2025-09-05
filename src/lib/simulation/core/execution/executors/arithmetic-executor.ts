/**
 * 8051 Arithmetic Instruction Executor - Hardware-Accurate Implementation
 * 
 * Implements all arithmetic instructions for Intel 8051 with complete hardware accuracy.
 * Handles ADD, ADDC, SUBB, MUL AB, DIV AB, DA A, INC, DEC with proper flag calculations.
 * 
 * Supported Instructions:
 * - ADD A,Rn/direct/\@Ri/#data (4 variants)
 * - ADDC A,Rn/direct/\@Ri/#data (4 variants) 
 * - SUBB A,Rn/direct/\@Ri/#data (4 variants)
 * - MUL AB (1 instruction)
 * - DIV AB (1 instruction) 
 * - DA A (1 instruction)
 * - INC A/Rn/direct/\@Ri (4 variants)
 * - DEC A/Rn/direct/\@Ri (4 variants)
 * Total: 24 arithmetic instructions
 * 
 * Performance Targets:
 * - Execution Speed: <10μs per arithmetic instruction
 * - Hardware Accuracy: 100% flag behavior match
 * - Memory Usage: Minimal heap allocation during execution
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type {
  ArithmeticInstruction,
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
// ARITHMETIC EXECUTION CONTEXT AND TYPES
// ============================================================================

/**
 * Arithmetic operation context for flag calculations
 */
interface ArithmeticOperationContext {
  readonly operand1: number;
  readonly operand2: number;
  readonly result: number;
  readonly carryIn?: boolean;
  readonly operation: string;
}

/**
 * Arithmetic execution result with detailed information
 */
interface ArithmeticExecutionResult extends InstructionResult {
  readonly operationContext: ArithmeticOperationContext;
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
// CORE ARITHMETIC EXECUTOR
// ============================================================================

/**
 * High-performance arithmetic instruction executor
 * 
 * Features:
 * - Hardware-accurate arithmetic operations
 * - Complete flag calculation integration
 * - Optimal operand resolution performance
 * - Comprehensive error handling
 * - Full support for all addressing modes
 */
export class ArithmeticExecutor {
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
   * Execute arithmetic instruction with full hardware accuracy
   */
  public executeArithmetic(
    instruction: ArithmeticInstruction,
    context: InstructionContext
  ): ArithmeticExecutionResult {
    try {
      // Dispatch to specific arithmetic operation handler
      switch (instruction.mnemonic.toUpperCase()) {
        case 'ADD':
          return this.executeAdd(instruction, context);
        case 'ADDC':
          return this.executeAddc(instruction, context);
        case 'SUBB':
          return this.executeSubb(instruction, context);
        case 'MUL':
          return this.executeMul(instruction, context);
        case 'DIV':
          return this.executeDiv(instruction, context);
        case 'DA':
          return this.executeDa(instruction, context);
        case 'INC':
          return this.executeInc(instruction, context);
        case 'DEC':
          return this.executeDec(instruction, context);
        default:
          return this.createErrorResult(
            `Unsupported arithmetic instruction: ${instruction.mnemonic}`,
            context.programCounter,
            instruction.cycles
          );
      }
    } catch (error) {
      return this.createErrorResult(
        error instanceof Error ? error.message : 'Unknown arithmetic execution error',
        context.programCounter,
        instruction.cycles
      );
    }
  }

  // ============================================================================
  // ADD INSTRUCTION FAMILY
  // ============================================================================

  /**
   * Execute ADD A,<src> instruction
   * Opcodes: 0x28-0x2F (8 variants)
   */
  private executeAdd(instruction: ArithmeticInstruction, context: InstructionContext): ArithmeticExecutionResult {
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

    // Perform addition
    const result = (accumulator + sourceOperand.value) & 0xFF;
    const carryOut = (accumulator + sourceOperand.value) > 0xFF;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateAddFlags(accumulator, sourceOperand.value);

    // Create operation context
    const operationContext: ArithmeticOperationContext = {
      operand1: accumulator,
      operand2: sourceOperand.value,
      result,
      operation: 'ADD'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + sourceOperand.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute ADDC A,<src> instruction (Add with Carry)
   * Opcodes: 0x38-0x3F (8 variants)
   */
  private executeAddc(instruction: ArithmeticInstruction, context: InstructionContext): ArithmeticExecutionResult {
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

    // Get carry flag
    const pswResult = this.registerManager.readRegister(SFRAddress.PSW);
    if (!pswResult.success || pswResult.value === undefined) {
      return this.createErrorResult('Failed to read PSW', context.programCounter, instruction.cycles);
    }
    const carryIn = (pswResult.value & 0x80) !== 0; // CY flag is bit 7

    // Perform addition with carry
    const sum = accumulator + sourceOperand.value + (carryIn ? 1 : 0);
    const result = sum & 0xFF;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateAddcFlags(accumulator, sourceOperand.value);

    // Create operation context
    const operationContext: ArithmeticOperationContext = {
      operand1: accumulator,
      operand2: sourceOperand.value,
      result,
      carryIn,
      operation: 'ADDC'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + sourceOperand.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // SUBTRACTION INSTRUCTION FAMILY
  // ============================================================================

  /**
   * Execute SUBB A,<src> instruction (Subtract with Borrow)
   * Opcodes: 0x98-0x9F (8 variants)
   */
  private executeSubb(instruction: ArithmeticInstruction, context: InstructionContext): ArithmeticExecutionResult {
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

    // Get carry flag (borrow)
    const pswResult = this.registerManager.readRegister(SFRAddress.PSW);
    if (!pswResult.success || pswResult.value === undefined) {
      return this.createErrorResult('Failed to read PSW', context.programCounter, instruction.cycles);
    }
    const borrowIn = (pswResult.value & 0x80) !== 0; // CY flag is bit 7

    // Perform subtraction with borrow
    const difference = accumulator - sourceOperand.value - (borrowIn ? 1 : 0);
    const result = difference & 0xFF;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateSubbFlags(accumulator, sourceOperand.value);

    // Create operation context
    const operationContext: ArithmeticOperationContext = {
      operand1: accumulator,
      operand2: sourceOperand.value,
      result,
      carryIn: borrowIn,
      operation: 'SUBB'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + sourceOperand.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // MULTIPLICATION AND DIVISION
  // ============================================================================

  /**
   * Execute MUL AB instruction
   * Opcode: 0xA4
   */
  private executeMul(instruction: ArithmeticInstruction, context: InstructionContext): ArithmeticExecutionResult {
    // Get accumulator and B register values
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    const bResult = this.registerManager.readRegister(SFRAddress.B);
    
    if (!accResult.success || accResult.value === undefined || 
        !bResult.success || bResult.value === undefined) {
      return this.createErrorResult('Failed to read A or B register', context.programCounter, instruction.cycles);
    }

    const accumulator = accResult.value;
    const bRegister = bResult.value;

    // Perform multiplication
    const product = accumulator * bRegister;
    const lowByte = product & 0xFF;
    const highByte = (product >> 8) & 0xFF;

    // Store results: low byte in A, high byte in B
    const writeAccResult = this.registerManager.writeRegister(SFRAddress.ACC, lowByte);
    const writeBResult = this.registerManager.writeRegister(SFRAddress.B, highByte);
    
    if (!writeAccResult.success || !writeBResult.success) {
      return this.createErrorResult('Failed to write multiplication result', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateMulFlags(accumulator, bRegister);

    // Create operation context
    const operationContext: ArithmeticOperationContext = {
      operand1: accumulator,
      operand2: bRegister,
      result: product,
      operation: 'MUL'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute DIV AB instruction
   * Opcode: 0x84
   */
  private executeDiv(instruction: ArithmeticInstruction, context: InstructionContext): ArithmeticExecutionResult {
    // Get accumulator and B register values
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    const bResult = this.registerManager.readRegister(SFRAddress.B);
    
    if (!accResult.success || accResult.value === undefined || 
        !bResult.success || bResult.value === undefined) {
      return this.createErrorResult('Failed to read A or B register', context.programCounter, instruction.cycles);
    }

    const dividend = accResult.value;
    const divisor = bResult.value;

    // Check for division by zero
    if (divisor === 0) {
      // On 8051, division by zero sets OV flag and result is undefined
      // We'll set A=FF and B=FF to match typical hardware behavior
      this.registerManager.writeRegister(SFRAddress.ACC, 0xFF);
      this.registerManager.writeRegister(SFRAddress.B, 0xFF);
      
      const flagResult = this.flagManager.calculateDivFlags(dividend, divisor);
      
      const operationContext: ArithmeticOperationContext = {
        operand1: dividend,
        operand2: divisor,
        result: 0xFF, // Undefined result
        operation: 'DIV_ZERO'
      };

      return this.createSuccessResult(
        context.programCounter + instruction.length,
        instruction.cycles,
        operationContext,
        [flagResult]
      );
    }

    // Perform division
    const quotient = Math.floor(dividend / divisor);
    const remainder = dividend % divisor;

    // Store results: quotient in A, remainder in B
    const writeAccResult = this.registerManager.writeRegister(SFRAddress.ACC, quotient);
    const writeBResult = this.registerManager.writeRegister(SFRAddress.B, remainder);
    
    if (!writeAccResult.success || !writeBResult.success) {
      return this.createErrorResult('Failed to write division result', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateDivFlags(dividend, divisor);

    // Create operation context
    const operationContext: ArithmeticOperationContext = {
      operand1: dividend,
      operand2: divisor,
      result: quotient,
      operation: 'DIV'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  // ============================================================================
  // DECIMAL ADJUST AND INCREMENT/DECREMENT
  // ============================================================================

  /**
   * Execute DA A instruction (Decimal Adjust Accumulator)
   * Opcode: 0xD4
   */
  private executeDa(instruction: ArithmeticInstruction, context: InstructionContext): ArithmeticExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    const original = accResult.value;
    let adjusted = original;

    // Get auxiliary carry flag
    const pswResult = this.registerManager.readRegister(SFRAddress.PSW);
    if (!pswResult.success || pswResult.value === undefined) {
      return this.createErrorResult('Failed to read PSW', context.programCounter, instruction.cycles);
    }
    const auxCarry = (pswResult.value & 0x40) !== 0; // AC flag is bit 6

    // Decimal adjust algorithm
    const lowerNibble = original & 0x0F;
    const upperNibble = (original >> 4) & 0x0F;

    // Adjust lower nibble
    if (lowerNibble > 9 || auxCarry) {
      adjusted += 0x06;
    }

    // Adjust upper nibble
    if (upperNibble > 9 || adjusted > 0x99) {
      adjusted += 0x60;
    }

    const result = adjusted & 0xFF;

    // Write result back to accumulator
    const writeResult = this.registerManager.writeRegister(SFRAddress.ACC, result);
    if (!writeResult.success) {
      return this.createErrorResult('Failed to write accumulator', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags
    const flagResult = this.flagManager.calculateDAFlags(original);

    // Create operation context
    const operationContext: ArithmeticOperationContext = {
      operand1: original,
      operand2: 0, // DA is unary operation
      result,
      operation: 'DA'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute INC <dst> instruction
   * Opcodes: 0x04 (A), 0x08-0x0F (Rn), 0x05 (direct), 0x06-0x07 (@Ri)
   */
  private executeInc(instruction: ArithmeticInstruction, context: InstructionContext): ArithmeticExecutionResult {
    const operand = context.operands[0];
    
    // Resolve destination operand
    const destOperand = this.resolveOperand(operand, context);
    if (destOperand === null) {
      return this.createErrorResult('Failed to resolve destination operand', context.programCounter, instruction.cycles);
    }

    // Perform increment
    const original = destOperand.value;
    const result = (original + 1) & 0xFF;

    // Write result back
    const writeSuccess = this.writeOperandValue(operand, result, context);
    if (!writeSuccess) {
      return this.createErrorResult('Failed to write incremented value', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags (INC doesn't affect carry flag)
    const flagResult = this.flagManager.calculateIncFlags(original);

    // Create operation context
    const operationContext: ArithmeticOperationContext = {
      operand1: original,
      operand2: 1,
      result,
      operation: 'INC'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + destOperand.cycles,
      operationContext,
      [flagResult]
    );
  }

  /**
   * Execute DEC <dst> instruction
   * Opcodes: 0x14 (A), 0x18-0x1F (Rn), 0x15 (direct), 0x16-0x17 (@Ri)
   */
  private executeDec(instruction: ArithmeticInstruction, context: InstructionContext): ArithmeticExecutionResult {
    const operand = context.operands[0];
    
    // Resolve destination operand
    const destOperand = this.resolveOperand(operand, context);
    if (destOperand === null) {
      return this.createErrorResult('Failed to resolve destination operand', context.programCounter, instruction.cycles);
    }

    // Perform decrement
    const original = destOperand.value;
    const result = (original - 1) & 0xFF;

    // Write result back
    const writeSuccess = this.writeOperandValue(operand, result, context);
    if (!writeSuccess) {
      return this.createErrorResult('Failed to write decremented value', context.programCounter, instruction.cycles);
    }

    // Calculate and update flags (DEC doesn't affect carry flag)
    const flagResult = this.flagManager.calculateDecFlags(original);

    // Create operation context
    const operationContext: ArithmeticOperationContext = {
      operand1: original,
      operand2: 1,
      result,
      operation: 'DEC'
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles + destOperand.cycles,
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
  // RESULT CREATION HELPERS
  // ============================================================================

  /**
   * Create successful arithmetic execution result
   */
  private createSuccessResult(
    nextPC: number,
    cycles: number,
    operationContext: ArithmeticOperationContext,
    flagChanges: FlagOperationResult[]
  ): ArithmeticExecutionResult {
    return {
      success: true,
      nextPC,
      cyclesUsed: cycles,
      operationContext,
      flagChanges
    };
  }

  /**
   * Create error arithmetic execution result
   */
  private createErrorResult(
    error: string,
    currentPC: number,
    cycles: number
  ): ArithmeticExecutionResult {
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
 * Create arithmetic executor instance
 */
export function createArithmeticExecutor(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): ArithmeticExecutor {
  return new ArithmeticExecutor(registerManager, memoryManager, flagManager);
}