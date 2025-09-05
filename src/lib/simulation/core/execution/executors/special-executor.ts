/**
 * 8051 Special Instructions Executor
 * 
 * Handles special control instructions like NOP and other non-standard operations.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006  
 * @version 1.0.0
 */

import type {
  InstructionDefinition,
  InstructionContext,
  InstructionResult,
  SpecialInstruction
} from '../../../types/instruction-types';

import type { RegisterManager } from '../../registers/register-manager';
import type { MemoryManager } from '../../memory/memory-manager';
import type { FlagManager } from '../../flags/flag-manager';

import { createBaseExecutionResult } from '../utils/execution-utils';

/**
 * Special Instructions Executor
 * Handles NOP and other special control instructions
 */
export class SpecialExecutor {
  constructor(
    private readonly registerManager: RegisterManager,
    private readonly memoryManager: MemoryManager,
    private readonly flagManager: FlagManager
  ) {}

  /**
   * Execute special instruction
   */
  executeInstruction(context: InstructionContext): InstructionResult {
    const { instruction } = context;

    switch (instruction.mnemonic) {
      case 'NOP':
        return this.executeNop(context);
      default:
        throw new Error(`Unsupported special instruction: ${instruction.mnemonic}`);
    }
  }

  /**
   * Execute NOP (No Operation)
   * 
   * Simply consumes one cycle and advances the program counter
   */
  private executeNop(context: InstructionContext): InstructionResult {
    const { instruction, programCounter } = context;

    // NOP does absolutely nothing except consume time
    return createBaseExecutionResult(
      true,
      programCounter + instruction.length,
      instruction.cycles,
      []
    );
  }
}

/**
 * Factory function for creating special executor
 */
export function createSpecialExecutor(
  registerManager: RegisterManager,
  memoryManager: MemoryManager,
  flagManager: FlagManager
): SpecialExecutor {
  return new SpecialExecutor(registerManager, memoryManager, flagManager);
}