/**
 * 8051 Execution Utilities
 * 
 * Common utility functions for instruction execution and result creation.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type { InstructionResult } from '../../../types/instruction-types';
import type { RegisterOperationResult } from '../../registers/register-manager';
import type { MemoryOperationResult } from '../../memory/memory-manager';
import type { FlagOperationResult } from '../../flags/flag-manager';

/**
 * Create base execution result structure
 */
export function createBaseExecutionResult(
  success: boolean,
  nextPC: number,
  cyclesUsed: number,
  sideEffects: Array<RegisterOperationResult | MemoryOperationResult | FlagOperationResult>
): InstructionResult {
  return {
    success,
    nextPC,
    cyclesUsed,
    error: success ? undefined : 'Execution failed',
    executionTime: 0, // Will be filled by engine
    executorCategory: 'SPECIAL' as any,
    cacheHit: false,
    sideEffects: {
      registersChanged: sideEffects.filter(e => 'register' in e) as RegisterOperationResult[],
      memoryChanged: sideEffects.filter(e => 'address' in e) as MemoryOperationResult[],
      flagsChanged: sideEffects.filter(e => 'flagName' in e) as FlagOperationResult[],
      interruptsTriggered: false
    },
    performanceMetrics: {
      decodingTime: 0,
      executionTime: 0,
      flagUpdateTime: 0,
      totalTime: 0
    }
  };
}

/**
 * Create error execution result
 */
export function createErrorExecutionResult(
  error: string,
  programCounter: number
): InstructionResult {
  return createBaseExecutionResult(false, programCounter, 0, []);
}