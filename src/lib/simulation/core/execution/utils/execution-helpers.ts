/**
 * 8051 Execution Helpers
 * 
 * Helper functions and utilities for execution engine operation.
 * 
 * @author EduCog-Micro Simulation Engine - Task #006
 * @version 1.0.0
 */

import type { InstructionContext, InstructionResult } from '../../../types/instruction-types';

/**
 * Execution helpers for common operations
 */
export interface ExecutionHelpers {
  validateContext: (context: InstructionContext) => boolean;
  calculateTimings: (context: InstructionContext) => number;
}

/**
 * Create execution helpers
 */
export function createExecutionHelpers(): ExecutionHelpers {
  return {
    validateContext(context: InstructionContext): boolean {
      return context && context.instruction && context.operands !== undefined;
    },

    calculateTimings(context: InstructionContext): number {
      return context.instruction.cycles || 1;
    }
  };
}

/**
 * Error handlers for execution engine
 */
export interface ErrorHandlers {
  handleInvalidInstruction: (error: string) => InstructionResult;
  handleExecutionError: (error: string, context: InstructionContext) => InstructionResult;
}

/**
 * Create error handlers
 */
export function createErrorHandlers(): ErrorHandlers {
  return {
    handleInvalidInstruction(error: string): InstructionResult {
      return {
        success: false,
        nextPC: 0,
        cyclesUsed: 0,
        error,
        executionTime: 0,
        executorCategory: 'SPECIAL' as any,
        cacheHit: false,
        sideEffects: {
          registersChanged: [],
          memoryChanged: [],
          flagsChanged: [],
          interruptsTriggered: false
        },
        performanceMetrics: {
          decodingTime: 0,
          executionTime: 0,
          flagUpdateTime: 0,
          totalTime: 0
        }
      };
    },

    handleExecutionError(error: string, context: InstructionContext): InstructionResult {
      return {
        success: false,
        nextPC: context.programCounter,
        cyclesUsed: 0,
        error,
        executionTime: 0,
        executorCategory: context.instruction.category as any,
        cacheHit: false,
        sideEffects: {
          registersChanged: [],
          memoryChanged: [],
          flagsChanged: [],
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
  };
}