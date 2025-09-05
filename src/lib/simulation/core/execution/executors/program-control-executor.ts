/**
 * 8051 Program Control Instruction Executor - Hardware-Accurate Implementation
 * 
 * Implements all program control instructions for Intel 8051 with complete hardware accuracy.
 * Handles jumps, calls, returns, and conditional branching with precise program counter management.
 * 
 * Supported Instructions:
 * - JMP @A+DPTR (1 instruction) - Indirect jump
 * - AJMP addr11 (8 instructions) - Absolute jump within 2KB page
 * - LJMP addr16 (1 instruction) - Long jump to 16-bit address
 * - SJMP rel (1 instruction) - Short relative jump
 * - JZ/JNZ rel (2 instructions) - Jump on zero/non-zero
 * - JC/JNC rel (2 instructions) - Jump on carry/no-carry  
 * - JB/JNB/JBC bit,rel (3 instructions) - Bit-based conditional jumps
 * - CJNE A/Rn,data/direct,rel (5 instructions) - Compare and jump if not equal
 * - DJNZ Rn/direct,rel (9 instructions) - Decrement and jump if not zero
 * - ACALL addr11 (8 instructions) - Absolute call within 2KB page
 * - LCALL addr16 (1 instruction) - Long call to 16-bit address
 * - RET (1 instruction) - Return from subroutine
 * - RETI (1 instruction) - Return from interrupt
 * - NOP (1 instruction) - No operation
 * Total: 17+ program control instructions
 * 
 * Performance Targets:
 * - Execution Speed: <15μs per control instruction
 * - Hardware Accuracy: 100% program counter behavior
 * - Stack Management: Accurate call/return stack operations
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type {
  ProgramControlInstruction,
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
// PROGRAM CONTROL EXECUTION CONTEXT AND TYPES
// ============================================================================

/**
 * Program control operation context
 */
interface ProgramControlOperationContext {
  readonly originalPC: number;
  readonly targetPC: number;
  readonly operation: string;
  readonly conditionMet?: boolean;
  readonly branchTaken: boolean;
  readonly stackOperation?: 'PUSH_PC' | 'POP_PC';
  readonly comparisonResult?: number;
}

/**
 * Program control execution result with detailed information
 */
interface ProgramControlExecutionResult extends InstructionResult {
  readonly operationContext: ProgramControlOperationContext;
  readonly flagChanges: FlagOperationResult[];
  readonly stackPointerChange?: number;
  readonly branchTaken: boolean;
}

/**
 * Conditional jump evaluation result
 */
interface ConditionEvaluation {
  readonly conditionMet: boolean;
  readonly comparisonValue?: number;
  readonly flagsUsed: string[];
}

/**
 * Bit address resolution result
 */
interface BitAddressInfo {
  readonly byteAddress: number;
  readonly bitPosition: number;
  readonly bitValue: boolean;
  readonly addressable: boolean;
}

// ============================================================================
// CORE PROGRAM CONTROL EXECUTOR
// ============================================================================

/**
 * High-performance program control instruction executor
 * 
 * Features:
 * - Complete jump instruction family (AJMP, LJMP, SJMP, JMP)
 * - Conditional branching with accurate flag evaluation
 * - Subroutine calls with hardware-accurate stack management
 * - Bit-based conditional operations
 * - Compare-and-jump operations with flag setting
 * - Decrement-and-jump with register modification
 * - Interrupt handling support (RETI)
 * - Precise program counter calculations
 */
export class ProgramControlExecutor {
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
   * Execute program control instruction with full hardware accuracy
   */
  public executeProgramControl(
    instruction: ProgramControlInstruction,
    context: InstructionContext
  ): ProgramControlExecutionResult {
    try {
      // Dispatch to specific program control operation handler
      switch (instruction.mnemonic.toUpperCase()) {
        case 'JMP':
          return this.executeJmp(instruction, context);
        case 'AJMP':
          return this.executeAjmp(instruction, context);
        case 'LJMP':
          return this.executeLjmp(instruction, context);
        case 'SJMP':
          return this.executeSjmp(instruction, context);
        case 'JZ':
          return this.executeJz(instruction, context);
        case 'JNZ':
          return this.executeJnz(instruction, context);
        case 'JC':
          return this.executeJc(instruction, context);
        case 'JNC':
          return this.executeJnc(instruction, context);
        case 'JB':
          return this.executeJb(instruction, context);
        case 'JNB':
          return this.executeJnb(instruction, context);
        case 'JBC':
          return this.executeJbc(instruction, context);
        case 'CJNE':
          return this.executeCjne(instruction, context);
        case 'DJNZ':
          return this.executeDjnz(instruction, context);
        case 'ACALL':
          return this.executeAcall(instruction, context);
        case 'LCALL':
          return this.executeLcall(instruction, context);
        case 'RET':
          return this.executeRet(instruction, context);
        case 'RETI':
          return this.executeReti(instruction, context);
        case 'NOP':
          return this.executeNop(instruction, context);
        default:
          return this.createErrorResult(
            `Unsupported program control instruction: ${instruction.mnemonic}`,
            context.programCounter,
            instruction.cycles
          );
      }
    } catch (error) {
      return this.createErrorResult(
        error instanceof Error ? error.message : 'Unknown program control execution error',
        context.programCounter,
        instruction.cycles
      );
    }
  }

  // ============================================================================
  // UNCONDITIONAL JUMP INSTRUCTIONS
  // ============================================================================

  /**
   * Execute JMP @A+DPTR - Indirect jump through accumulator and DPTR
   * Opcode: 0x73
   */
  private executeJmp(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    // Get accumulator value
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    // Get DPTR value
    const dphResult = this.registerManager.readRegister(SFRAddress.DPH);
    const dplResult = this.registerManager.readRegister(SFRAddress.DPL);
    if (!dphResult.success || dphResult.value === undefined ||
        !dplResult.success || dplResult.value === undefined) {
      return this.createErrorResult('Failed to read DPTR', context.programCounter, instruction.cycles);
    }

    // Calculate jump address: A + DPTR
    const dptr = (dphResult.value << 8) | dplResult.value;
    const jumpAddress = (accResult.value + dptr) & 0xFFFF;

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: jumpAddress,
      operation: 'JMP_INDIRECT',
      branchTaken: true
    };

    return this.createSuccessResult(
      jumpAddress,
      instruction.cycles,
      operationContext,
      [],
      true
    );
  }

  /**
   * Execute AJMP addr11 - Absolute jump within 2KB page
   * Opcodes: 0x01, 0x21, 0x41, 0x61, 0x81, 0xA1, 0xC1, 0xE1
   */
  private executeAjmp(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    if (context.operands.length === 0 || context.operands[0].value === undefined) {
      return this.createErrorResult('Invalid AJMP address', context.programCounter, instruction.cycles);
    }

    const addr11 = context.operands[0].value & 0x7FF; // 11-bit address
    const currentPage = (context.programCounter + instruction.length) & 0xF800; // Current 2KB page
    const jumpAddress = currentPage | addr11;

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: jumpAddress,
      operation: 'AJMP',
      branchTaken: true
    };

    return this.createSuccessResult(
      jumpAddress,
      instruction.cycles,
      operationContext,
      [],
      true
    );
  }

  /**
   * Execute LJMP addr16 - Long jump to 16-bit address
   * Opcode: 0x02
   */
  private executeLjmp(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    if (context.operands.length === 0 || context.operands[0].value === undefined) {
      return this.createErrorResult('Invalid LJMP address', context.programCounter, instruction.cycles);
    }

    const jumpAddress = context.operands[0].value & 0xFFFF; // 16-bit address

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: jumpAddress,
      operation: 'LJMP',
      branchTaken: true
    };

    return this.createSuccessResult(
      jumpAddress,
      instruction.cycles,
      operationContext,
      [],
      true
    );
  }

  /**
   * Execute SJMP rel - Short relative jump
   * Opcode: 0x80
   */
  private executeSjmp(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    if (context.operands.length === 0 || context.operands[0].value === undefined) {
      return this.createErrorResult('Invalid SJMP relative address', context.programCounter, instruction.cycles);
    }

    const relativeOffset = this.signExtend8Bit(context.operands[0].value);
    const jumpAddress = (context.programCounter + instruction.length + relativeOffset) & 0xFFFF;

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: jumpAddress,
      operation: 'SJMP',
      branchTaken: true
    };

    return this.createSuccessResult(
      jumpAddress,
      instruction.cycles,
      operationContext,
      [],
      true
    );
  }

  // ============================================================================
  // CONDITIONAL JUMP INSTRUCTIONS
  // ============================================================================

  /**
   * Execute JZ rel - Jump if accumulator is zero
   * Opcode: 0x60
   */
  private executeJz(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    const condition = accResult.value === 0;
    return this.executeConditionalJump(instruction, context, condition, 'JZ');
  }

  /**
   * Execute JNZ rel - Jump if accumulator is not zero
   * Opcode: 0x70
   */
  private executeJnz(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    const accResult = this.registerManager.readRegister(SFRAddress.ACC);
    if (!accResult.success || accResult.value === undefined) {
      return this.createErrorResult('Failed to read accumulator', context.programCounter, instruction.cycles);
    }

    const condition = accResult.value !== 0;
    return this.executeConditionalJump(instruction, context, condition, 'JNZ');
  }

  /**
   * Execute JC rel - Jump if carry flag is set
   * Opcode: 0x40
   */
  private executeJc(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    const pswResult = this.registerManager.readRegister(SFRAddress.PSW);
    if (!pswResult.success || pswResult.value === undefined) {
      return this.createErrorResult('Failed to read PSW', context.programCounter, instruction.cycles);
    }

    const condition = (pswResult.value & 0x80) !== 0; // CY flag is bit 7
    return this.executeConditionalJump(instruction, context, condition, 'JC');
  }

  /**
   * Execute JNC rel - Jump if carry flag is clear
   * Opcode: 0x50
   */
  private executeJnc(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    const pswResult = this.registerManager.readRegister(SFRAddress.PSW);
    if (!pswResult.success || pswResult.value === undefined) {
      return this.createErrorResult('Failed to read PSW', context.programCounter, instruction.cycles);
    }

    const condition = (pswResult.value & 0x80) === 0; // CY flag is bit 7
    return this.executeConditionalJump(instruction, context, condition, 'JNC');
  }

  /**
   * Execute conditional jump with relative addressing
   */
  private executeConditionalJump(
    instruction: ProgramControlInstruction,
    context: InstructionContext,
    condition: boolean,
    operation: string
  ): ProgramControlExecutionResult {
    if (context.operands.length === 0 || context.operands[0].value === undefined) {
      return this.createErrorResult(`Invalid ${operation} relative address`, context.programCounter, instruction.cycles);
    }

    const nextPC = context.programCounter + instruction.length;
    let targetPC = nextPC;
    
    if (condition) {
      const relativeOffset = this.signExtend8Bit(context.operands[0].value);
      targetPC = (nextPC + relativeOffset) & 0xFFFF;
    }

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC,
      operation,
      conditionMet: condition,
      branchTaken: condition
    };

    return this.createSuccessResult(
      targetPC,
      instruction.cycles,
      operationContext,
      [],
      condition
    );
  }

  // ============================================================================
  // BIT-BASED CONDITIONAL JUMPS
  // ============================================================================

  /**
   * Execute JB bit,rel - Jump if bit is set
   * Opcode: 0x20
   */
  private executeJb(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    const bitInfo = this.resolveBitAddress(context.operands[0]);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid bit address for JB', context.programCounter, instruction.cycles);
    }

    const condition = bitInfo.bitValue;
    return this.executeBitConditionalJump(instruction, context, condition, 'JB', bitInfo);
  }

  /**
   * Execute JNB bit,rel - Jump if bit is clear
   * Opcode: 0x30
   */
  private executeJnb(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    const bitInfo = this.resolveBitAddress(context.operands[0]);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid bit address for JNB', context.programCounter, instruction.cycles);
    }

    const condition = !bitInfo.bitValue;
    return this.executeBitConditionalJump(instruction, context, condition, 'JNB', bitInfo);
  }

  /**
   * Execute JBC bit,rel - Jump if bit is set and clear bit
   * Opcode: 0x10
   */
  private executeJbc(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    const bitInfo = this.resolveBitAddress(context.operands[0]);
    if (!bitInfo.addressable) {
      return this.createErrorResult('Invalid bit address for JBC', context.programCounter, instruction.cycles);
    }

    const condition = bitInfo.bitValue;
    
    // Clear the bit if it was set (JBC always clears the bit)
    if (condition) {
      const bitResult = this.registerManager.writeBit(context.operands[0].value || 0, false);
      if (!bitResult.success) {
        return this.createErrorResult('Failed to clear bit in JBC', context.programCounter, instruction.cycles);
      }
    }

    return this.executeBitConditionalJump(instruction, context, condition, 'JBC', bitInfo);
  }

  /**
   * Execute bit-based conditional jump
   */
  private executeBitConditionalJump(
    instruction: ProgramControlInstruction,
    context: InstructionContext,
    condition: boolean,
    operation: string,
    bitInfo: BitAddressInfo
  ): ProgramControlExecutionResult {
    if (context.operands.length < 2 || context.operands[1].value === undefined) {
      return this.createErrorResult(`Invalid ${operation} relative address`, context.programCounter, instruction.cycles);
    }

    const nextPC = context.programCounter + instruction.length;
    let targetPC = nextPC;
    
    if (condition) {
      const relativeOffset = this.signExtend8Bit(context.operands[1].value);
      targetPC = (nextPC + relativeOffset) & 0xFFFF;
    }

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC,
      operation,
      conditionMet: condition,
      branchTaken: condition
    };

    return this.createSuccessResult(
      targetPC,
      instruction.cycles,
      operationContext,
      [],
      condition
    );
  }

  // ============================================================================
  // COMPARE AND JUMP INSTRUCTIONS
  // ============================================================================

  /**
   * Execute CJNE A,#data,rel / CJNE A,direct,rel / CJNE Rn,#data,rel / CJNE @Ri,#data,rel
   * Opcodes: 0xB4, 0xB5, 0xB6-0xBF
   */
  private executeCjne(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    if (context.operands.length < 3) {
      return this.createErrorResult('Invalid CJNE operand count', context.programCounter, instruction.cycles);
    }

    // Resolve first operand (A, Rn, or @Ri)
    const value1 = this.resolveOperandValue(context.operands[0], context);
    if (value1 === null) {
      return this.createErrorResult('Failed to resolve first operand', context.programCounter, instruction.cycles);
    }

    // Resolve second operand (data or direct)
    const value2 = this.resolveOperandValue(context.operands[1], context);
    if (value2 === null) {
      return this.createErrorResult('Failed to resolve second operand', context.programCounter, instruction.cycles);
    }

    // Compare values
    const condition = value1 !== value2;
    const comparison = value1 - value2;

    // Set carry flag based on comparison (value1 < value2)
    const carryFlag = this.flagManager.setFlag('CY', value1 < value2);

    const nextPC = context.programCounter + instruction.length;
    let targetPC = nextPC;
    
    if (condition) {
      const relativeOffset = this.signExtend8Bit(context.operands[2].value || 0);
      targetPC = (nextPC + relativeOffset) & 0xFFFF;
    }

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC,
      operation: 'CJNE',
      conditionMet: condition,
      branchTaken: condition,
      comparisonResult: comparison
    };

    return this.createSuccessResult(
      targetPC,
      instruction.cycles,
      operationContext,
      [carryFlag],
      condition
    );
  }

  // ============================================================================
  // DECREMENT AND JUMP INSTRUCTION
  // ============================================================================

  /**
   * Execute DJNZ Rn,rel / DJNZ direct,rel
   * Opcodes: 0xD8-0xDF (Rn), 0xD5 (direct)
   */
  private executeDjnz(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    if (context.operands.length < 2) {
      return this.createErrorResult('Invalid DJNZ operand count', context.programCounter, instruction.cycles);
    }

    // Get current value
    const currentValue = this.resolveOperandValue(context.operands[0], context);
    if (currentValue === null) {
      return this.createErrorResult('Failed to resolve DJNZ operand', context.programCounter, instruction.cycles);
    }

    // Decrement value
    const newValue = (currentValue - 1) & 0xFF;

    // Write back decremented value
    const writeSuccess = this.writeOperandValue(context.operands[0], newValue, context);
    if (!writeSuccess) {
      return this.createErrorResult('Failed to write decremented value', context.programCounter, instruction.cycles);
    }

    // Check condition (jump if new value is not zero)
    const condition = newValue !== 0;

    const nextPC = context.programCounter + instruction.length;
    let targetPC = nextPC;
    
    if (condition) {
      const relativeOffset = this.signExtend8Bit(context.operands[1].value || 0);
      targetPC = (nextPC + relativeOffset) & 0xFFFF;
    }

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC,
      operation: 'DJNZ',
      conditionMet: condition,
      branchTaken: condition,
      comparisonResult: newValue
    };

    return this.createSuccessResult(
      targetPC,
      instruction.cycles,
      operationContext,
      [],
      condition
    );
  }

  // ============================================================================
  // SUBROUTINE CALL AND RETURN INSTRUCTIONS
  // ============================================================================

  /**
   * Execute ACALL addr11 - Absolute call within 2KB page
   * Opcodes: 0x11, 0x31, 0x51, 0x71, 0x91, 0xB1, 0xD1, 0xF1
   */
  private executeAcall(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    if (context.operands.length === 0 || context.operands[0].value === undefined) {
      return this.createErrorResult('Invalid ACALL address', context.programCounter, instruction.cycles);
    }

    const returnAddress = context.programCounter + instruction.length;
    
    // Push return address onto stack
    const stackResult = this.pushAddressToStack(returnAddress);
    if (!stackResult.success) {
      return this.createErrorResult('Failed to push return address', context.programCounter, instruction.cycles);
    }

    const addr11 = context.operands[0].value & 0x7FF; // 11-bit address
    const currentPage = returnAddress & 0xF800; // Current 2KB page
    const callAddress = currentPage | addr11;

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: callAddress,
      operation: 'ACALL',
      branchTaken: true,
      stackOperation: 'PUSH_PC'
    };

    return this.createSuccessResult(
      callAddress,
      instruction.cycles,
      operationContext,
      [],
      true,
      stackResult.stackChange
    );
  }

  /**
   * Execute LCALL addr16 - Long call to 16-bit address
   * Opcode: 0x12
   */
  private executeLcall(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    if (context.operands.length === 0 || context.operands[0].value === undefined) {
      return this.createErrorResult('Invalid LCALL address', context.programCounter, instruction.cycles);
    }

    const returnAddress = context.programCounter + instruction.length;
    
    // Push return address onto stack
    const stackResult = this.pushAddressToStack(returnAddress);
    if (!stackResult.success) {
      return this.createErrorResult('Failed to push return address', context.programCounter, instruction.cycles);
    }

    const callAddress = context.operands[0].value & 0xFFFF; // 16-bit address

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: callAddress,
      operation: 'LCALL',
      branchTaken: true,
      stackOperation: 'PUSH_PC'
    };

    return this.createSuccessResult(
      callAddress,
      instruction.cycles,
      operationContext,
      [],
      true,
      stackResult.stackChange
    );
  }

  /**
   * Execute RET - Return from subroutine
   * Opcode: 0x22
   */
  private executeRet(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    // Pop return address from stack
    const stackResult = this.popAddressFromStack();
    if (!stackResult.success) {
      return this.createErrorResult('Failed to pop return address', context.programCounter, instruction.cycles);
    }

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: stackResult.address,
      operation: 'RET',
      branchTaken: true,
      stackOperation: 'POP_PC'
    };

    return this.createSuccessResult(
      stackResult.address,
      instruction.cycles,
      operationContext,
      [],
      true,
      stackResult.stackChange
    );
  }

  /**
   * Execute RETI - Return from interrupt
   * Opcode: 0x32
   */
  private executeReti(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    // Pop return address from stack
    const stackResult = this.popAddressFromStack();
    if (!stackResult.success) {
      return this.createErrorResult('Failed to pop return address', context.programCounter, instruction.cycles);
    }

    // TODO: Re-enable interrupts (EA bit in IE register)
    // This would be implemented when interrupt system is added

    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: stackResult.address,
      operation: 'RETI',
      branchTaken: true,
      stackOperation: 'POP_PC'
    };

    return this.createSuccessResult(
      stackResult.address,
      instruction.cycles,
      operationContext,
      [],
      true,
      stackResult.stackChange
    );
  }

  // ============================================================================
  // NO OPERATION INSTRUCTION
  // ============================================================================

  /**
   * Execute NOP - No operation
   * Opcode: 0x00
   */
  private executeNop(instruction: ProgramControlInstruction, context: InstructionContext): ProgramControlExecutionResult {
    // Create operation context
    const operationContext: ProgramControlOperationContext = {
      originalPC: context.programCounter,
      targetPC: context.programCounter + instruction.length,
      operation: 'NOP',
      branchTaken: false
    };

    return this.createSuccessResult(
      context.programCounter + instruction.length,
      instruction.cycles,
      operationContext,
      [],
      false
    );
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Sign-extend 8-bit value to signed integer
   */
  private signExtend8Bit(value: number): number {
    return value > 127 ? value - 256 : value;
  }

  /**
   * Resolve bit address to byte address and bit position
   */
  private resolveBitAddress(operand: ParsedOperand): BitAddressInfo {
    const bitAddress = operand.value || 0;

    if (bitAddress <= 0x7F) {
      // Bit-addressable RAM area (0x20-0x2F)
      const byteAddress = 0x20 + Math.floor(bitAddress / 8);
      const bitPosition = bitAddress % 8;
      
      // Read the byte and extract bit value
      const memResult = this.memoryManager.readMemory(byteAddress, MemorySpace.INTERNAL_DATA);
      const bitValue = memResult.success && memResult.value !== undefined
        ? (memResult.value >> bitPosition) & 1
        : false;

      return {
        byteAddress,
        bitPosition,
        bitValue: bitValue !== 0,
        addressable: true
      };
    } else {
      // Bit-addressable SFR area
      const byteAddress = bitAddress & 0xF8;
      const bitPosition = bitAddress & 0x07;
      
      // Read the SFR and extract bit value
      const regResult = this.registerManager.readRegister(byteAddress);
      const bitValue = regResult.success && regResult.value !== undefined
        ? (regResult.value >> bitPosition) & 1
        : false;

      return {
        byteAddress,
        bitPosition,
        bitValue: bitValue !== 0,
        addressable: byteAddress >= 0x80 && byteAddress <= 0xFF
      };
    }
  }

  /**
   * Resolve operand value for comparison operations
   */
  private resolveOperandValue(operand: ParsedOperand, context: InstructionContext): number | null {
    try {
      switch (operand.type) {
        case OperandType.ACCUMULATOR:
          const accResult = this.registerManager.readRegister(SFRAddress.ACC);
          return accResult.success && accResult.value !== undefined ? accResult.value : null;

        case OperandType.REGISTER_R0_R7:
          if (operand.register) {
            const regNum = parseInt(operand.register.charAt(1));
            const regResult = this.registerManager.readRegister(regNum);
            return regResult.success && regResult.value !== undefined ? regResult.value : null;
          }
          return null;

        case OperandType.DIRECT_8BIT:
          if (operand.address !== undefined) {
            const memResult = this.memoryManager.readMemory(operand.address, MemorySpace.INTERNAL_DATA);
            return memResult.success && memResult.value !== undefined ? memResult.value : null;
          }
          return null;

        case OperandType.INDIRECT_R0:
        case OperandType.INDIRECT_R1:
          const indirectRegNum = operand.type === OperandType.INDIRECT_R0 ? 0 : 1;
          const indirectRegResult = this.registerManager.readRegister(indirectRegNum);
          if (indirectRegResult.success && indirectRegResult.value !== undefined) {
            const memResult = this.memoryManager.readMemory(indirectRegResult.value, MemorySpace.INTERNAL_DATA);
            return memResult.success && memResult.value !== undefined ? memResult.value : null;
          }
          return null;

        case OperandType.IMMEDIATE_8BIT:
          return operand.value !== undefined ? (operand.value & 0xFF) : null;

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
          return this.registerManager.writeRegister(SFRAddress.ACC, sanitizedValue).success;

        case OperandType.REGISTER_R0_R7:
          if (operand.register) {
            const regNum = parseInt(operand.register.charAt(1));
            return this.registerManager.writeRegister(regNum, sanitizedValue).success;
          }
          return false;

        case OperandType.DIRECT_8BIT:
          if (operand.address !== undefined) {
            return this.memoryManager.writeMemory(operand.address, sanitizedValue, MemorySpace.INTERNAL_DATA).success;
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
   * Push 16-bit address onto stack (for CALL instructions)
   */
  private pushAddressToStack(address: number): { success: boolean; stackChange: number } {
    try {
      // Get current stack pointer
      const spResult = this.registerManager.readRegister(SFRAddress.SP);
      if (!spResult.success || spResult.value === undefined) {
        return { success: false, stackChange: 0 };
      }
      const currentSP = spResult.value;

      // Push high byte first
      const highByte = (address >> 8) & 0xFF;
      const lowByte = address & 0xFF;

      const newSP1 = (currentSP + 1) & 0xFF;
      const stack1Result = this.memoryManager.writeMemory(newSP1, lowByte, MemorySpace.INTERNAL_DATA);
      if (!stack1Result.success) {
        return { success: false, stackChange: 0 };
      }

      const newSP2 = (newSP1 + 1) & 0xFF;
      const stack2Result = this.memoryManager.writeMemory(newSP2, highByte, MemorySpace.INTERNAL_DATA);
      if (!stack2Result.success) {
        return { success: false, stackChange: 0 };
      }

      // Update stack pointer
      const spWriteResult = this.registerManager.writeRegister(SFRAddress.SP, newSP2);
      if (!spWriteResult.success) {
        return { success: false, stackChange: 0 };
      }

      return { success: true, stackChange: 2 };
    } catch (error) {
      return { success: false, stackChange: 0 };
    }
  }

  /**
   * Pop 16-bit address from stack (for RET instructions)
   */
  private popAddressFromStack(): { success: boolean; address: number; stackChange: number } {
    try {
      // Get current stack pointer
      const spResult = this.registerManager.readRegister(SFRAddress.SP);
      if (!spResult.success || spResult.value === undefined) {
        return { success: false, address: 0, stackChange: 0 };
      }
      const currentSP = spResult.value;

      if (currentSP < 2) {
        return { success: false, address: 0, stackChange: 0 }; // Stack underflow
      }

      // Pop high byte first
      const highByteResult = this.memoryManager.readMemory(currentSP, MemorySpace.INTERNAL_DATA);
      if (!highByteResult.success || highByteResult.value === undefined) {
        return { success: false, address: 0, stackChange: 0 };
      }

      const lowByteResult = this.memoryManager.readMemory(currentSP - 1, MemorySpace.INTERNAL_DATA);
      if (!lowByteResult.success || lowByteResult.value === undefined) {
        return { success: false, address: 0, stackChange: 0 };
      }

      const address = (highByteResult.value << 8) | lowByteResult.value;

      // Update stack pointer
      const newSP = (currentSP - 2) & 0xFF;
      const spWriteResult = this.registerManager.writeRegister(SFRAddress.SP, newSP);
      if (!spWriteResult.success) {
        return { success: false, address: 0, stackChange: 0 };
      }

      return { success: true, address, stackChange: -2 };
    } catch (error) {
      return { success: false, address: 0, stackChange: 0 };
    }
  }

  // ============================================================================
  // RESULT CREATION HELPERS
  // ============================================================================

  /**
   * Create successful program control execution result
   */
  private createSuccessResult(
    nextPC: number,
    cycles: number,
    operationContext: ProgramControlOperationContext,
    flagChanges: FlagOperationResult[],
    branchTaken: boolean,
    stackPointerChange?: number
  ): ProgramControlExecutionResult {
    return {
      success: true,
      nextPC,
      cyclesUsed: cycles,
      operationContext,
      flagChanges,
      branchTaken,
      stackPointerChange
    };
  }

  /**
   * Create error program control execution result
   */
  private createErrorResult(
    error: string,
    currentPC: number,
    cycles: number
  ): ProgramControlExecutionResult {
    return {
      success: false,
      nextPC: currentPC,
      cyclesUsed: cycles,
      error,
      operationContext: {
        originalPC: currentPC,
        targetPC: currentPC,
        operation: 'ERROR',
        branchTaken: false
      },
      flagChanges: [],
      branchTaken: false
    };
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Create program control executor instance
 */
export function createProgramControlExecutor(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): ProgramControlExecutor {
  return new ProgramControlExecutor(registerManager, memoryManager, flagManager);
}