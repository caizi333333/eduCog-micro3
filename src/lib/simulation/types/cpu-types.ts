/**
 * 8051 CPU State and Execution Context Type Definitions
 * 
 * Comprehensive CPU state management including:
 * - Processor execution state and control
 * - Interrupt handling and prioritization
 * - Timer/Counter subsystem state  
 * - Serial communication state
 * - Power management and control modes
 * - Hardware peripheral integration
 * 
 * Hardware-accurate state modeling for complete 8051 simulation.
 * 
 * @author EduCog-Micro Simulation Engine
 * @version 1.0.0
 */

import type { 
  Complete8051RegisterSystem,
  ProgramStatusWord,
  TimerControlRegister,
  TimerModeRegister,
  InterruptEnableRegister,
  InterruptPriorityRegister,
  SerialControlRegister
} from './register-types';

import type { Complete8051MemorySystem } from './memory-types';
import type { InstructionContext, InstructionResult } from './instruction-types';

// ============================================================================
// CPU EXECUTION STATE
// ============================================================================

/**
 * CPU execution modes
 */
export enum CPUExecutionMode {
  /** Normal execution mode */
  NORMAL = 'NORMAL',
  
  /** Single-step debugging mode */
  SINGLE_STEP = 'SINGLE_STEP',
  
  /** Stopped/halted state */
  STOPPED = 'STOPPED',
  
  /** Error state (unrecoverable) */
  ERROR = 'ERROR',
  
  /** Interrupt service routine execution */
  INTERRUPT_SERVICE = 'INTERRUPT_SERVICE',
  
  /** Power-down mode */
  POWER_DOWN = 'POWER_DOWN',
  
  /** Idle mode */
  IDLE = 'IDLE'
}

/**
 * CPU execution status
 */
export interface CPUExecutionStatus {
  /** Current execution mode */
  mode: CPUExecutionMode;
  
  /** Whether CPU is running */
  running: boolean;
  
  /** Current instruction being executed */
  currentInstruction?: InstructionContext;
  
  /** Program counter value */
  programCounter: number;
  
  /** Machine cycle counter */
  cycleCount: number;
  
  /** Instruction execution counter */
  instructionCount: number;
  
  /** Execution frequency (Hz) */
  clockFrequency: number;
  
  /** Execution start time */
  startTime: number;
  
  /** Last execution time */
  lastExecutionTime: number;
}

// ============================================================================
// INTERRUPT SYSTEM STATE
// ============================================================================

/**
 * 8051 Interrupt types with priority levels
 */
export enum InterruptType {
  EXTERNAL_INT0 = 'EXTERNAL_INT0',     // External Interrupt 0 (highest priority)
  TIMER0_OVERFLOW = 'TIMER0_OVERFLOW', // Timer 0 Overflow
  EXTERNAL_INT1 = 'EXTERNAL_INT1',     // External Interrupt 1
  TIMER1_OVERFLOW = 'TIMER1_OVERFLOW', // Timer 1 Overflow
  SERIAL_COMM = 'SERIAL_COMM'          // Serial Communication (lowest priority)
}

/**
 * Interrupt priority levels (0 = low, 1 = high)
 */
export enum InterruptPriority {
  LOW = 0,
  HIGH = 1
}

/**
 * Interrupt vector addresses
 */
export enum InterruptVector {
  RESET = 0x0000,           // Reset vector
  EXTERNAL_INT0 = 0x0003,   // External Interrupt 0
  TIMER0_OVERFLOW = 0x000B, // Timer 0 Overflow
  EXTERNAL_INT1 = 0x0013,   // External Interrupt 1
  TIMER1_OVERFLOW = 0x001B, // Timer 1 Overflow
  SERIAL_COMM = 0x0023      // Serial Communication
}

/**
 * Active interrupt information
 */
export interface ActiveInterrupt {
  /** Interrupt type */
  type: InterruptType;
  
  /** Interrupt vector address */
  vectorAddress: number;
  
  /** Priority level */
  priority: InterruptPriority;
  
  /** Timestamp when interrupt occurred */
  timestamp: number;
  
  /** Return address (where to resume execution) */
  returnAddress: number;
  
  /** Whether interrupt is being serviced */
  inService: boolean;
}

/**
 * Complete interrupt system state
 */
export interface InterruptSystemState {
  /** Interrupt enable register state */
  enableRegister: InterruptEnableRegister;
  
  /** Interrupt priority register state */
  priorityRegister: InterruptPriorityRegister;
  
  /** Currently active interrupts */
  activeInterrupts: ActiveInterrupt[];
  
  /** Pending interrupt requests */
  pendingInterrupts: InterruptType[];
  
  /** Interrupt nesting level */
  nestingLevel: number;
  
  /** Maximum nesting depth allowed */
  maxNestingDepth: number;
  
  /** Interrupt latency tracking */
  latencyStats: InterruptLatencyStats;
}

/**
 * Interrupt latency statistics
 */
export interface InterruptLatencyStats {
  /** Average interrupt response time (cycles) */
  averageLatency: number;
  
  /** Maximum interrupt latency observed */
  maxLatency: number;
  
  /** Minimum interrupt latency observed */
  minLatency: number;
  
  /** Total interrupts handled */
  totalInterrupts: number;
  
  /** Latency by interrupt type */
  latencyByType: Map<InterruptType, number>;
}

// ============================================================================
// TIMER/COUNTER SUBSYSTEM STATE
// ============================================================================

/**
 * Timer operation modes
 */
export enum TimerMode {
  /** Mode 0: 13-bit timer/counter */
  MODE_0 = 0,
  
  /** Mode 1: 16-bit timer/counter */
  MODE_1 = 1,
  
  /** Mode 2: 8-bit auto-reload timer/counter */
  MODE_2 = 2,
  
  /** Mode 3: Two 8-bit timers (Timer 0 only) */
  MODE_3 = 3
}

/**
 * Timer clock source
 */
export enum TimerClockSource {
  /** Internal clock (machine cycle) */
  INTERNAL = 'INTERNAL',
  
  /** External clock (T0/T1 pin) */
  EXTERNAL = 'EXTERNAL'
}

/**
 * Individual timer state
 */
export interface TimerState {
  /** Timer number (0 or 1) */
  timerNumber: number;
  
  /** Current timer mode */
  mode: TimerMode;
  
  /** Clock source */
  clockSource: TimerClockSource;
  
  /** Timer running flag */
  running: boolean;
  
  /** Current timer value (16-bit) */
  currentValue: number;
  
  /** Reload value (for mode 2) */
  reloadValue: number;
  
  /** Overflow flag */
  overflowFlag: boolean;
  
  /** Overflow count */
  overflowCount: number;
  
  /** Gate control enabled */
  gateControl: boolean;
  
  /** External gate pin state */
  gatePin: boolean;
  
  /** Timer frequency (Hz) */
  frequency: number;
  
  /** Last update timestamp */
  lastUpdate: number;
}

/**
 * Complete timer subsystem state
 */
export interface TimerSubsystemState {
  /** Timer control register */
  controlRegister: TimerControlRegister;
  
  /** Timer mode register */
  modeRegister: TimerModeRegister;
  
  /** Timer 0 state */
  timer0: TimerState;
  
  /** Timer 1 state */
  timer1: TimerState;
  
  /** Timer update frequency (Hz) */
  updateFrequency: number;
  
  /** Timer precision (nanoseconds) */
  precision: number;
}

// ============================================================================
// SERIAL COMMUNICATION STATE
// ============================================================================

/**
 * Serial communication modes
 */
export enum SerialMode {
  /** Mode 0: Shift register, fixed baud rate */
  MODE_0 = 0,
  
  /** Mode 1: 8-bit UART, variable baud rate */
  MODE_1 = 1,
  
  /** Mode 2: 9-bit UART, fixed baud rate */
  MODE_2 = 2,
  
  /** Mode 3: 9-bit UART, variable baud rate */
  MODE_3 = 3
}

/**
 * Serial transmission state
 */
export interface SerialTransmissionState {
  /** Transmission in progress */
  active: boolean;
  
  /** Data being transmitted */
  data: number;
  
  /** Bit position (0-8) */
  bitPosition: number;
  
  /** Transmission start time */
  startTime: number;
  
  /** Expected completion time */
  completionTime: number;
  
  /** Baud rate */
  baudRate: number;
}

/**
 * Serial reception state
 */
export interface SerialReceptionState {
  /** Reception in progress */
  active: boolean;
  
  /** Received data buffer */
  dataBuffer: number;
  
  /** Bit position (0-8) */
  bitPosition: number;
  
  /** Reception start time */
  startTime: number;
  
  /** Frame error detected */
  frameError: boolean;
  
  /** Parity error detected */
  parityError: boolean;
}

/**
 * Complete serial communication state
 */
export interface SerialCommunicationState {
  /** Serial control register */
  controlRegister: SerialControlRegister;
  
  /** Serial buffer register */
  bufferRegister: number;
  
  /** Current serial mode */
  mode: SerialMode;
  
  /** Transmission state */
  transmission: SerialTransmissionState;
  
  /** Reception state */
  reception: SerialReceptionState;
  
  /** Baud rate generation */
  baudRate: number;
  
  /** Multiprocessor communication enabled */
  multiprocessor: boolean;
  
  /** Receive queue */
  receiveQueue: number[];
  
  /** Transmit queue */
  transmitQueue: number[];
  
  /** Communication statistics */
  stats: SerialCommunicationStats;
}

/**
 * Serial communication statistics
 */
export interface SerialCommunicationStats {
  /** Total bytes transmitted */
  bytesTransmitted: number;
  
  /** Total bytes received */
  bytesReceived: number;
  
  /** Frame errors */
  frameErrors: number;
  
  /** Parity errors */
  parityErrors: number;
  
  /** Buffer overruns */
  bufferOverruns: number;
  
  /** Average transmission time */
  averageTransmissionTime: number;
}

// ============================================================================
// POWER MANAGEMENT STATE
// ============================================================================

/**
 * Power control modes
 */
export enum PowerMode {
  /** Normal operation */
  NORMAL = 'NORMAL',
  
  /** Idle mode (CPU stopped, peripherals running) */
  IDLE = 'IDLE',
  
  /** Power-down mode (oscillator stopped) */
  POWER_DOWN = 'POWER_DOWN'
}

/**
 * Power management state
 */
export interface PowerManagementState {
  /** Current power mode */
  mode: PowerMode;
  
  /** Power control register value */
  powerControlRegister: number;
  
  /** Idle mode enabled */
  idleMode: boolean;
  
  /** Power-down mode enabled */
  powerDownMode: boolean;
  
  /** External interrupt wake-up enabled */
  wakeUpEnabled: boolean;
  
  /** Power consumption estimate (mW) */
  powerConsumption: number;
  
  /** Battery level (0-100%) */
  batteryLevel: number;
  
  /** Power statistics */
  powerStats: PowerStatistics;
}

/**
 * Power consumption statistics
 */
export interface PowerStatistics {
  /** Total energy consumed (mWh) */
  totalEnergyConsumed: number;
  
  /** Time in each power mode */
  timeInModes: Map<PowerMode, number>;
  
  /** Average power consumption */
  averagePowerConsumption: number;
  
  /** Peak power consumption */
  peakPowerConsumption: number;
  
  /** Number of mode switches */
  modeSwitches: number;
}

// ============================================================================
// PERIPHERAL SYSTEM STATE
// ============================================================================

/**
 * I/O Port state
 */
export interface IOPortState {
  /** Port number (0-3) */
  portNumber: number;
  
  /** Current port value */
  value: number;
  
  /** Pin direction (1=input, 0=output) */
  direction: number;
  
  /** Pull-up resistor enabled */
  pullUpEnabled: boolean;
  
  /** Interrupt on change enabled */
  interruptOnChange: boolean;
  
  /** Pin change history */
  changeHistory: PinChangeEvent[];
}

/**
 * Pin change event
 */
export interface PinChangeEvent {
  /** Pin number (0-7) */
  pinNumber: number;
  
  /** Old value */
  oldValue: boolean;
  
  /** New value */
  newValue: boolean;
  
  /** Timestamp */
  timestamp: number;
  
  /** Source of change */
  source: 'SOFTWARE' | 'HARDWARE' | 'SIMULATION';
}

/**
 * Hardware peripheral integration
 */
export interface PeripheralSystemState {
  /** I/O port states */
  ports: IOPortState[];
  
  /** External memory interface */
  externalMemoryEnabled: boolean;
  
  /** Watchdog timer state */
  watchdogEnabled: boolean;
  watchdogTimeout: number;
  
  /** Analog-to-Digital Converter (if present) */
  adcEnabled: boolean;
  adcChannels: number[];
  
  /** PWM outputs (if present) */
  pwmOutputs: PWMOutputState[];
  
  /** SPI interface (if present) */
  spiEnabled: boolean;
  spiMode: number;
  
  /** I2C interface (if present) */
  i2cEnabled: boolean;
  i2cAddress: number;
}

/**
 * PWM output state
 */
export interface PWMOutputState {
  /** PWM channel number */
  channel: number;
  
  /** Duty cycle (0-100%) */
  dutyCycle: number;
  
  /** Frequency (Hz) */
  frequency: number;
  
  /** Enabled flag */
  enabled: boolean;
  
  /** Current output value */
  currentValue: boolean;
}

// ============================================================================
// COMPLETE CPU STATE
// ============================================================================

/**
 * Complete 8051 CPU State
 * Integrates all subsystems into a unified state model
 */
export interface Complete8051CPUState {
  /** Execution status and control */
  execution: CPUExecutionStatus;
  
  /** Complete register system */
  registers: Complete8051RegisterSystem;
  
  /** Complete memory system */
  memory: Complete8051MemorySystem;
  
  /** Interrupt system state */
  interrupts: InterruptSystemState;
  
  /** Timer/counter subsystem */
  timers: TimerSubsystemState;
  
  /** Serial communication */
  serial: SerialCommunicationState;
  
  /** Power management */
  power: PowerManagementState;
  
  /** Peripheral systems */
  peripherals: PeripheralSystemState;
  
  /** Debugging information */
  debug: CPUDebugState;
  
  /** Performance metrics */
  performance: CPUPerformanceMetrics;
}

// ============================================================================
// DEBUG AND PROFILING
// ============================================================================

/**
 * CPU debugging state
 */
export interface CPUDebugState {
  /** Debug mode enabled */
  debugMode: boolean;
  
  /** Breakpoints */
  breakpoints: Breakpoint[];
  
  /** Watchpoints */
  watchpoints: Watchpoint[];
  
  /** Execution trace */
  executionTrace: ExecutionTraceEntry[];
  
  /** Maximum trace length */
  maxTraceLength: number;
  
  /** Single-step mode */
  singleStepMode: boolean;
  
  /** Debug statistics */
  debugStats: DebugStatistics;
}

/**
 * Breakpoint definition
 */
export interface Breakpoint {
  /** Breakpoint ID */
  id: string;
  
  /** Program counter address */
  address: number;
  
  /** Breakpoint condition */
  condition?: string;
  
  /** Hit count */
  hitCount: number;
  
  /** Enabled flag */
  enabled: boolean;
  
  /** Description */
  description: string;
}

/**
 * Watchpoint definition
 */
export interface Watchpoint {
  /** Watchpoint ID */
  id: string;
  
  /** Memory address to watch */
  address: number;
  
  /** Watch type */
  type: 'READ' | 'WRITE' | 'ACCESS';
  
  /** Old value */
  oldValue?: number;
  
  /** Condition */
  condition?: string;
  
  /** Hit count */
  hitCount: number;
  
  /** Enabled flag */
  enabled: boolean;
  
  /** Description */
  description: string;
}

/**
 * Execution trace entry
 */
export interface ExecutionTraceEntry {
  /** Sequence number */
  sequence: number;
  
  /** Program counter */
  programCounter: number;
  
  /** Instruction executed */
  instruction: InstructionContext;
  
  /** Execution result */
  result: InstructionResult;
  
  /** Register state snapshot */
  registerSnapshot: Record<string, number>;
  
  /** Timestamp */
  timestamp: number;
  
  /** Execution time (cycles) */
  executionTime: number;
}

/**
 * Debug statistics
 */
export interface DebugStatistics {
  /** Total breakpoint hits */
  breakpointHits: number;
  
  /** Total watchpoint hits */
  watchpointHits: number;
  
  /** Single-step operations */
  singleStepOperations: number;
  
  /** Trace entries captured */
  traceEntriesCaptured: number;
  
  /** Debug session duration */
  sessionDuration: number;
}

// ============================================================================
// PERFORMANCE METRICS
// ============================================================================

/**
 * CPU performance metrics
 */
export interface CPUPerformanceMetrics {
  /** Instructions per second */
  instructionsPerSecond: number;
  
  /** Average instruction execution time */
  averageInstructionTime: number;
  
  /** CPU utilization percentage */
  cpuUtilization: number;
  
  /** Memory access frequency */
  memoryAccessFrequency: number;
  
  /** Cache hit rate (if applicable) */
  cacheHitRate: number;
  
  /** Interrupt overhead percentage */
  interruptOverhead: number;
  
  /** Performance history */
  performanceHistory: PerformanceSnapshot[];
  
  /** Bottleneck analysis */
  bottlenecks: PerformanceBottleneck[];
}

/**
 * Performance snapshot
 */
export interface PerformanceSnapshot {
  /** Timestamp */
  timestamp: number;
  
  /** Instructions per second at this time */
  ips: number;
  
  /** CPU utilization at this time */
  utilization: number;
  
  /** Memory access rate */
  memoryAccessRate: number;
  
  /** Active interrupt count */
  activeInterrupts: number;
}

/**
 * Performance bottleneck identification
 */
export interface PerformanceBottleneck {
  /** Bottleneck type */
  type: 'MEMORY' | 'INTERRUPT' | 'PERIPHERAL' | 'INSTRUCTION';
  
  /** Severity (0-100) */
  severity: number;
  
  /** Description */
  description: string;
  
  /** Recommended solution */
  recommendation: string;
  
  /** Impact on performance */
  performanceImpact: number;
}

/**
 * Export all CPU types
 */
export type {
  CPUExecutionStatus,
  ActiveInterrupt,
  InterruptSystemState,
  InterruptLatencyStats,
  TimerState,
  TimerSubsystemState,
  SerialTransmissionState,
  SerialReceptionState,
  SerialCommunicationState,
  SerialCommunicationStats,
  PowerManagementState,
  PowerStatistics,
  IOPortState,
  PinChangeEvent,
  PeripheralSystemState,
  PWMOutputState,
  Complete8051CPUState,
  CPUDebugState,
  Breakpoint,
  Watchpoint,
  ExecutionTraceEntry,
  DebugStatistics,
  CPUPerformanceMetrics,
  PerformanceSnapshot,
  PerformanceBottleneck
};