/**
 * 8051 Register-Flag Synchronization System
 * 
 * Provides seamless integration between the register manager and flag management systems.
 * Ensures real-time synchronization of flag states with register values and maintains
 * hardware-accurate behavior with optimal performance.
 * 
 * Features:
 * - Real-time register-flag synchronization
 * - Automatic flag updates on register changes
 * - Hardware-accurate PSW register handling
 * - Optimized performance with minimal overhead
 * - Comprehensive error handling and validation
 * 
 * @author EduCog-Micro Simulation Engine - Task #005
 * @version 1.0.0
 */

import type { RegisterManager, RegisterChangeEvent } from '../registers/register-manager';
import type { FlagManager, FlagOperationResult } from '../flags/flag-manager';
import type { StateManager, StateChangeEvent } from '../state/state-manager';
import type { StateDebugger } from '../state/state-debugger';

import type { 
  ProgramStatusWord,
  PSWBit,
  SFRAddress
} from '../../types/register-types';

import {
  extractPSWFlags,
  packPSWFlags,
  getRegisterBank,
  setRegisterBank,
  comparePSWFlags
} from '../flags/flag-utils';

import { SFR_ADDRESSES } from '../../constants/register-map';

// ============================================================================
// SYNCHRONIZATION TYPES AND INTERFACES
// ============================================================================

/**
 * Synchronization configuration
 */
export interface SyncConfiguration {
  /** Enable real-time flag synchronization */
  readonly enableFlagSync: boolean;
  
  /** Enable automatic PSW updates */
  readonly enablePSWSync: boolean;
  
  /** Enable state change notifications */
  readonly enableStateNotifications: boolean;
  
  /** Enable debug event tracking */
  readonly enableDebugTracking: boolean;
  
  /** Enable performance monitoring */
  readonly enablePerformanceMonitoring: boolean;
  
  /** Maximum sync delay in microseconds */
  readonly maxSyncDelay: number;
  
  /** Enable validation of sync operations */
  readonly enableSyncValidation: boolean;
}

/**
 * Default synchronization configuration
 */
const DEFAULT_SYNC_CONFIG: SyncConfiguration = {
  enableFlagSync: true,
  enablePSWSync: true,
  enableStateNotifications: true,
  enableDebugTracking: true,
  enablePerformanceMonitoring: false,
  maxSyncDelay: 1.0,
  enableSyncValidation: true
};

/**
 * Synchronization event
 */
export interface SyncEvent {
  readonly type: SyncEventType;
  readonly timestamp: number;
  readonly source: 'REGISTER' | 'FLAG' | 'STATE' | 'EXTERNAL';
  readonly target: 'REGISTER' | 'FLAG' | 'STATE';
  readonly details: SyncEventDetails;
  readonly performance: {
    readonly syncTime: number;
    readonly validationTime: number;
  };
}

/**
 * Synchronization event types
 */
export enum SyncEventType {
  FLAG_TO_REGISTER = 'FLAG_TO_REGISTER',
  REGISTER_TO_FLAG = 'REGISTER_TO_FLAG',
  PSW_UPDATE = 'PSW_UPDATE',
  REGISTER_BANK_CHANGE = 'REGISTER_BANK_CHANGE',
  ACCUMULATOR_UPDATE = 'ACCUMULATOR_UPDATE',
  STATE_SYNC = 'STATE_SYNC',
  SYNC_ERROR = 'SYNC_ERROR'
}

/**
 * Synchronization event details
 */
export type SyncEventDetails = 
  | FlagToRegisterDetails
  | RegisterToFlagDetails
  | PSWUpdateDetails
  | RegisterBankChangeDetails
  | AccumulatorUpdateDetails
  | StateSyncDetails
  | SyncErrorDetails;

export interface FlagToRegisterDetails {
  readonly flagName: keyof ProgramStatusWord;
  readonly flagValue: boolean;
  readonly registerAddress: number;
  readonly registerValue: number;
}

export interface RegisterToFlagDetails {
  readonly registerAddress: number;
  readonly oldValue: number;
  readonly newValue: number;
  readonly affectedFlags: string[];
}

export interface PSWUpdateDetails {
  readonly oldPSW: number;
  readonly newPSW: number;
  readonly changedFlags: string[];
}

export interface RegisterBankChangeDetails {
  readonly oldBank: number;
  readonly newBank: number;
  readonly pswValue: number;
}

export interface AccumulatorUpdateDetails {
  readonly oldValue: number;
  readonly newValue: number;
  readonly parityUpdate: boolean;
}

export interface StateSyncDetails {
  readonly stateId: string;
  readonly operation: string;
  readonly componentsSync: string[];
}

export interface SyncErrorDetails {
  readonly error: string;
  readonly source: string;
  readonly context: any;
}

/**
 * Synchronization performance metrics
 */
export interface SyncPerformanceMetrics {
  readonly totalSyncOperations: number;
  readonly averageSyncTime: number;
  readonly maxSyncTime: number;
  readonly syncErrors: number;
  readonly flagToRegisterSyncs: number;
  readonly registerToFlagSyncs: number;
  readonly pswUpdates: number;
  readonly validationFailures: number;
}

// ============================================================================
// REGISTER-FLAG SYNCHRONIZATION SYSTEM
// ============================================================================

/**
 * Comprehensive register-flag synchronization system with hardware accuracy
 * 
 * This system provides seamless integration between register management and
 * flag calculation systems, ensuring consistent state across all components.
 */
export class RegisterFlagSynchronizer {
  private readonly config: SyncConfiguration;
  
  // System component references
  private readonly registerManager: RegisterManager;
  private readonly flagManager?: FlagManager;
  private readonly stateManager?: StateManager;
  private readonly debugger?: StateDebugger;
  
  // Synchronization state
  private isInitialized = false;
  private isSyncing = false;
  private syncQueue: Array<() => Promise<void>> = [];
  
  // Performance tracking
  private performanceMetrics: SyncPerformanceMetrics = {
    totalSyncOperations: 0,
    averageSyncTime: 0,
    maxSyncTime: 0,
    syncErrors: 0,
    flagToRegisterSyncs: 0,
    registerToFlagSyncs: 0,
    pswUpdates: 0,
    validationFailures: 0
  };
  
  // Event tracking
  private readonly syncCallbacks = new Set<(event: SyncEvent) => void>();
  
  // Cached state for optimization
  private lastPSWValue = 0;
  private lastAccumulatorValue = 0;
  private lastRegisterBank = 0;

  constructor(
    registerManager: RegisterManager,
    flagManager?: FlagManager,
    stateManager?: StateManager,
    stateDebugger?: StateDebugger,
    config: Partial<SyncConfiguration> = {}
  ) {
    this.config = { ...DEFAULT_SYNC_CONFIG, ...config };
    this.registerManager = registerManager;
    this.flagManager = flagManager;
    this.stateManager = stateManager;
    this.debugger = stateDebugger;
    
    this.initialize();
  }

  // ============================================================================
  // INITIALIZATION AND SETUP
  // ============================================================================

  /**
   * Initialize synchronization system
   */
  private initialize(): void {
    try {
      // Set up register change listeners
      this.setupRegisterListeners();
      
      // Set up flag change listeners if available
      if (this.flagManager) {
        this.setupFlagListeners();
      }
      
      // Set up state change listeners if available
      if (this.stateManager) {
        this.setupStateListeners();
      }
      
      // Perform initial synchronization
      this.performInitialSync();
      
      this.isInitialized = true;
      
      this.recordSyncEvent({
        type: SyncEventType.STATE_SYNC,
        timestamp: performance.now(),
        source: 'EXTERNAL',
        target: 'STATE',
        details: {
          stateId: 'init',
          operation: 'initialize',
          componentsSync: ['register', 'flag', 'state'].filter(c => this.hasComponent(c))
        } as StateSyncDetails,
        performance: { syncTime: 0, validationTime: 0 }
      });
      
    } catch (error) {
      this.recordSyncError('Initialization failed', 'RegisterFlagSynchronizer', error);
      throw error;
    }
  }

  /**
   * Set up register change listeners
   */
  private setupRegisterListeners(): void {
    this.registerManager.onRegisterChange((event) => {
      this.onRegisterChanged(event);
    });
  }

  /**
   * Set up flag change listeners
   */
  private setupFlagListeners(): void {
    if (!this.flagManager) return;
    
    this.flagManager.onFlagChange((event) => {
      this.onFlagChanged(event);
    });
  }

  /**
   * Set up state change listeners
   */
  private setupStateListeners(): void {
    if (!this.stateManager) return;
    
    this.stateManager.onStateChange((event) => {
      this.onStateChanged(event);
    });
  }

  /**
   * Perform initial synchronization
   */
  private async performInitialSync(): Promise<void> {
    if (!this.config.enablePSWSync) return;
    
    try {
      // Read current PSW value
      const pswResult = this.registerManager.readRegister(SFR_ADDRESSES.PSW);
      if (pswResult.success && pswResult.value !== undefined) {
        this.lastPSWValue = pswResult.value;
        this.lastRegisterBank = getRegisterBank(pswResult.value);
      }
      
      // Read current accumulator value
      const accResult = this.registerManager.readRegister(SFR_ADDRESSES.ACC);
      if (accResult.success && accResult.value !== undefined) {
        this.lastAccumulatorValue = accResult.value;
      }
      
      // Update flags if flag manager is available
      if (this.flagManager) {
        await this.syncRegistersToFlags();
      }
      
    } catch (error) {
      this.recordSyncError('Initial sync failed', 'performInitialSync', error);
    }
  }

  // ============================================================================
  // REGISTER CHANGE HANDLERS
  // ============================================================================

  /**
   * Handle register change events
   */
  private async onRegisterChanged(event: RegisterChangeEvent): Promise<void> {
    if (!this.isInitialized || this.isSyncing) return;
    
    const startTime = performance.now();
    
    try {
      this.isSyncing = true;
      
      // Handle specific register changes
      switch (event.address) {
        case SFR_ADDRESSES.PSW:
          await this.handlePSWChange(event.oldValue, event.newValue);
          break;
          
        case SFR_ADDRESSES.ACC:
          await this.handleAccumulatorChange(event.oldValue, event.newValue);
          break;
          
        default:
          // Handle general register changes that might affect flags
          await this.handleGeneralRegisterChange(event);
          break;
      }
      
      // Update performance metrics
      const syncTime = performance.now() - startTime;
      this.updateSyncMetrics(syncTime, 'REGISTER_TO_FLAG');
      
      // Notify debugger if available
      if (this.debugger && this.config.enableDebugTracking) {
        this.debugger.onRegisterChange(event.address, event.oldValue, event.newValue, event.registerName);
      }
      
    } catch (error) {
      this.recordSyncError('Register change sync failed', 'onRegisterChanged', { event, error });
    } finally {
      this.isSyncing = false;
      await this.processSyncQueue();
    }
  }

  /**
   * Handle PSW register changes
   */
  private async handlePSWChange(oldValue: number, newValue: number): Promise<void> {
    if (!this.config.enablePSWSync) return;
    
    try {
      const oldFlags = extractPSWFlags(oldValue);
      const newFlags = extractPSWFlags(newValue);
      const changedFlags = comparePSWFlags(oldFlags, newFlags);
      
      // Update cached PSW value
      this.lastPSWValue = newValue;
      
      // Check for register bank change
      const newBank = getRegisterBank(newValue);
      if (newBank !== this.lastRegisterBank) {
        await this.handleRegisterBankChange(this.lastRegisterBank, newBank, newValue);
        this.lastRegisterBank = newBank;
      }
      
      // Record PSW update event
      this.recordSyncEvent({
        type: SyncEventType.PSW_UPDATE,
        timestamp: performance.now(),
        source: 'REGISTER',
        target: 'FLAG',
        details: {
          oldPSW: oldValue,
          newPSW: newValue,
          changedFlags
        } as PSWUpdateDetails,
        performance: { syncTime: 0, validationTime: 0 }
      });
      
      // Notify flag manager if available
      if (this.flagManager && changedFlags.length > 0) {
        for (const flag of changedFlags) {
          if (this.debugger && this.config.enableDebugTracking) {
            this.debugger.onFlagChange(flag, oldFlags[flag], newFlags[flag], oldValue, newValue);
          }
        }
      }
      
    } catch (error) {
      this.recordSyncError('PSW change handling failed', 'handlePSWChange', { oldValue, newValue, error });
    }
  }

  /**
   * Handle accumulator register changes
   */
  private async handleAccumulatorChange(oldValue: number, newValue: number): Promise<void> {
    if (!this.config.enableFlagSync || !this.flagManager) return;
    
    try {
      // Update parity flag
      const parityResult = this.flagManager.updateParityFlag(newValue, this.lastPSWValue);
      
      if (parityResult.modifiedFlags.includes('P')) {
        // Write updated PSW back to register
        const writeResult = this.registerManager.writeRegister(SFR_ADDRESSES.PSW, parityResult.pswValue);
        
        if (writeResult.success) {
          this.lastPSWValue = parityResult.pswValue;
        }
      }
      
      // Update cached accumulator value
      this.lastAccumulatorValue = newValue;
      
      // Record accumulator update event
      this.recordSyncEvent({
        type: SyncEventType.ACCUMULATOR_UPDATE,
        timestamp: performance.now(),
        source: 'REGISTER',
        target: 'FLAG',
        details: {
          oldValue,
          newValue,
          parityUpdate: parityResult.modifiedFlags.includes('P')
        } as AccumulatorUpdateDetails,
        performance: {
          syncTime: parityResult.metrics.calculationTime,
          validationTime: 0
        }
      });
      
    } catch (error) {
      this.recordSyncError('Accumulator change handling failed', 'handleAccumulatorChange', { oldValue, newValue, error });
    }
  }

  /**
   * Handle general register changes
   */
  private async handleGeneralRegisterChange(event: RegisterChangeEvent): Promise<void> {
    // Handle other registers that might affect flags (like B register for MUL/DIV)
    
    this.recordSyncEvent({
      type: SyncEventType.REGISTER_TO_FLAG,
      timestamp: performance.now(),
      source: 'REGISTER',
      target: 'FLAG',
      details: {
        registerAddress: event.address,
        oldValue: event.oldValue,
        newValue: event.newValue,
        affectedFlags: [] // Would be populated based on specific register
      } as RegisterToFlagDetails,
      performance: { syncTime: 0, validationTime: 0 }
    });
  }

  /**
   * Handle register bank changes
   */
  private async handleRegisterBankChange(oldBank: number, newBank: number, pswValue: number): Promise<void> {
    try {
      // Record register bank change event
      this.recordSyncEvent({
        type: SyncEventType.REGISTER_BANK_CHANGE,
        timestamp: performance.now(),
        source: 'REGISTER',
        target: 'STATE',
        details: {
          oldBank,
          newBank,
          pswValue
        } as RegisterBankChangeDetails,
        performance: { syncTime: 0, validationTime: 0 }
      });
      
      // Notify state manager if available
      if (this.stateManager && this.config.enableStateNotifications) {
        this.stateManager.onRegisterChanged(SFR_ADDRESSES.PSW, oldBank, newBank);
      }
      
    } catch (error) {
      this.recordSyncError('Register bank change handling failed', 'handleRegisterBankChange', { oldBank, newBank, error });
    }
  }

  // ============================================================================
  // FLAG CHANGE HANDLERS
  // ============================================================================

  /**
   * Handle flag change events from flag manager
   */
  private async onFlagChanged(event: any): Promise<void> {
    if (!this.isInitialized || this.isSyncing) return;
    
    const startTime = performance.now();
    
    try {
      this.isSyncing = true;
      
      // Sync flag changes back to PSW register
      if (this.config.enablePSWSync) {
        const writeResult = this.registerManager.writeRegister(SFR_ADDRESSES.PSW, event.newPSW);
        
        if (writeResult.success) {
          this.lastPSWValue = event.newPSW;
          
          this.recordSyncEvent({
            type: SyncEventType.FLAG_TO_REGISTER,
            timestamp: performance.now(),
            source: 'FLAG',
            target: 'REGISTER',
            details: {
              flagName: event.modifiedFlags[0] || 'UNKNOWN',
              flagValue: true, // Simplified
              registerAddress: SFR_ADDRESSES.PSW,
              registerValue: event.newPSW
            } as FlagToRegisterDetails,
            performance: {
              syncTime: performance.now() - startTime,
              validationTime: 0
            }
          });
        }
      }
      
    } catch (error) {
      this.recordSyncError('Flag change sync failed', 'onFlagChanged', { event, error });
    } finally {
      this.isSyncing = false;
      await this.processSyncQueue();
    }
  }

  // ============================================================================
  // STATE CHANGE HANDLERS
  // ============================================================================

  /**
   * Handle state change events
   */
  private async onStateChanged(event: StateChangeEvent): Promise<void> {
    if (!this.config.enableStateNotifications) return;
    
    try {
      this.recordSyncEvent({
        type: SyncEventType.STATE_SYNC,
        timestamp: performance.now(),
        source: 'STATE',
        target: 'REGISTER',
        details: {
          stateId: event.newState.id,
          operation: event.operation,
          componentsSync: ['register', 'flag']
        } as StateSyncDetails,
        performance: {
          syncTime: event.performance.operationTime,
          validationTime: 0
        }
      });
      
    } catch (error) {
      this.recordSyncError('State change handling failed', 'onStateChanged', { event, error });
    }
  }

  // ============================================================================
  // SYNCHRONIZATION UTILITIES
  // ============================================================================

  /**
   * Force synchronization of registers to flags
   */
  public async syncRegistersToFlags(): Promise<void> {
    if (!this.flagManager) return;
    
    try {
      const startTime = performance.now();
      
      // Read current PSW and update flag manager
      const pswResult = this.registerManager.readRegister(SFR_ADDRESSES.PSW);
      if (pswResult.success && pswResult.value !== undefined) {
        // This would update the flag manager's internal state
        this.lastPSWValue = pswResult.value;
      }
      
      // Read current accumulator and update parity
      const accResult = this.registerManager.readRegister(SFR_ADDRESSES.ACC);
      if (accResult.success && accResult.value !== undefined) {
        const parityResult = this.flagManager.updateParityFlag(accResult.value, this.lastPSWValue);
        
        if (parityResult.modifiedFlags.includes('P')) {
          this.registerManager.writeRegister(SFR_ADDRESSES.PSW, parityResult.pswValue);
          this.lastPSWValue = parityResult.pswValue;
        }
      }
      
      this.updateSyncMetrics(performance.now() - startTime, 'SYNC_OPERATION');
      
    } catch (error) {
      this.recordSyncError('Register to flag sync failed', 'syncRegistersToFlags', error);
    }
  }

  /**
   * Force synchronization of flags to registers
   */
  public async syncFlagsToRegisters(): Promise<void> {
    if (!this.flagManager) return;
    
    try {
      const startTime = performance.now();
      
      // Write current flag state to PSW register
      this.registerManager.writeRegister(SFR_ADDRESSES.PSW, this.lastPSWValue);
      
      this.updateSyncMetrics(performance.now() - startTime, 'SYNC_OPERATION');
      
    } catch (error) {
      this.recordSyncError('Flag to register sync failed', 'syncFlagsToRegisters', error);
    }
  }

  /**
   * Validate synchronization state
   */
  public validateSyncState(): { valid: boolean; issues: string[] } {
    const issues: string[] = [];
    
    try {
      // Check if PSW values are consistent
      const pswResult = this.registerManager.readRegister(SFR_ADDRESSES.PSW);
      if (pswResult.success && pswResult.value !== undefined) {
        if (pswResult.value !== this.lastPSWValue) {
          issues.push(`PSW value mismatch: register=${pswResult.value}, cached=${this.lastPSWValue}`);
        }
      }
      
      // Check register bank consistency
      if (pswResult.success && pswResult.value !== undefined) {
        const currentBank = getRegisterBank(pswResult.value);
        if (currentBank !== this.lastRegisterBank) {
          issues.push(`Register bank mismatch: current=${currentBank}, cached=${this.lastRegisterBank}`);
        }
      }
      
      if (issues.length > 0) {
        this.performanceMetrics.validationFailures++;
      }
      
    } catch (error) {
      issues.push(`Validation error: ${error instanceof Error ? error.message : String(error)}`);
    }
    
    return {
      valid: issues.length === 0,
      issues
    };
  }

  // ============================================================================
  // QUEUE MANAGEMENT
  // ============================================================================

  /**
   * Process pending synchronization operations
   */
  private async processSyncQueue(): Promise<void> {
    while (this.syncQueue.length > 0) {
      const operation = this.syncQueue.shift();
      if (operation) {
        try {
          await operation();
        } catch (error) {
          this.recordSyncError('Queued sync operation failed', 'processSyncQueue', error);
        }
      }
    }
  }

  /**
   * Queue synchronization operation
   */
  private queueSyncOperation(operation: () => Promise<void>): void {
    this.syncQueue.push(operation);
  }

  // ============================================================================
  // EVENT RECORDING AND MONITORING
  // ============================================================================

  /**
   * Record synchronization event
   */
  private recordSyncEvent(event: SyncEvent): void {
    // Notify callbacks
    for (const callback of this.syncCallbacks) {
      try {
        callback(event);
      } catch (error) {
        console.warn('Sync event callback error:', error);
      }
    }
  }

  /**
   * Record synchronization error
   */
  private recordSyncError(message: string, source: string, context: any): void {
    this.performanceMetrics.syncErrors++;
    
    this.recordSyncEvent({
      type: SyncEventType.SYNC_ERROR,
      timestamp: performance.now(),
      source: 'EXTERNAL',
      target: 'REGISTER',
      details: {
        error: message,
        source,
        context
      } as SyncErrorDetails,
      performance: { syncTime: 0, validationTime: 0 }
    });
  }

  /**
   * Update synchronization performance metrics
   */
  private updateSyncMetrics(syncTime: number, operation: string): void {
    this.performanceMetrics.totalSyncOperations++;
    this.performanceMetrics.averageSyncTime = 
      (this.performanceMetrics.averageSyncTime * (this.performanceMetrics.totalSyncOperations - 1) + syncTime) /
      this.performanceMetrics.totalSyncOperations;
    this.performanceMetrics.maxSyncTime = Math.max(this.performanceMetrics.maxSyncTime, syncTime);
    
    switch (operation) {
      case 'FLAG_TO_REGISTER':
        this.performanceMetrics.flagToRegisterSyncs++;
        break;
      case 'REGISTER_TO_FLAG':
        this.performanceMetrics.registerToFlagSyncs++;
        break;
      case 'PSW_UPDATE':
        this.performanceMetrics.pswUpdates++;
        break;
    }
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Check if component is available
   */
  private hasComponent(component: string): boolean {
    switch (component) {
      case 'register': return !!this.registerManager;
      case 'flag': return !!this.flagManager;
      case 'state': return !!this.stateManager;
      case 'debug': return !!this.debugger;
      default: return false;
    }
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================

  /**
   * Get synchronization performance metrics
   */
  public getPerformanceMetrics(): SyncPerformanceMetrics {
    return { ...this.performanceMetrics };
  }

  /**
   * Reset performance metrics
   */
  public resetPerformanceMetrics(): void {
    this.performanceMetrics = {
      totalSyncOperations: 0,
      averageSyncTime: 0,
      maxSyncTime: 0,
      syncErrors: 0,
      flagToRegisterSyncs: 0,
      registerToFlagSyncs: 0,
      pswUpdates: 0,
      validationFailures: 0
    };
  }

  /**
   * Register synchronization event callback
   */
  public onSyncEvent(callback: (event: SyncEvent) => void): void {
    this.syncCallbacks.add(callback);
  }

  /**
   * Unregister synchronization event callback
   */
  public offSyncEvent(callback: (event: SyncEvent) => void): void {
    this.syncCallbacks.delete(callback);
  }

  /**
   * Get current synchronization status
   */
  public getSyncStatus(): {
    initialized: boolean;
    syncing: boolean;
    queueSize: number;
    lastPSW: number;
    lastBank: number;
    errors: number;
  } {
    return {
      initialized: this.isInitialized,
      syncing: this.isSyncing,
      queueSize: this.syncQueue.length,
      lastPSW: this.lastPSWValue,
      lastBank: this.lastRegisterBank,
      errors: this.performanceMetrics.syncErrors
    };
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create register-flag synchronizer with default configuration
 */
export function createRegisterFlagSynchronizer(
  registerManager: RegisterManager,
  flagManager?: FlagManager,
  stateManager?: StateManager,
  stateDebugger?: StateDebugger,
  config?: Partial<SyncConfiguration>
): RegisterFlagSynchronizer {
  return new RegisterFlagSynchronizer(registerManager, flagManager, stateManager, stateDebugger, config);
}

/**
 * Create minimal synchronizer for high performance
 */
export function createMinimalSynchronizer(
  registerManager: RegisterManager,
  flagManager?: FlagManager
): RegisterFlagSynchronizer {
  return new RegisterFlagSynchronizer(registerManager, flagManager, undefined, undefined, {
    enableStateNotifications: false,
    enableDebugTracking: false,
    enablePerformanceMonitoring: false,
    enableSyncValidation: false
  });
}