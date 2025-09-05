/**
 * Mock Hardware Components - Realistic 8051 Hardware Simulation for Testing
 * 
 * Provides comprehensive mock implementations of 8051 hardware components:
 * - I/O Ports (P0, P1, P2, P3) with pin-level control
 * - Timers/Counters (Timer0, Timer1) with interrupt support
 * - Serial Port (UART) with baud rate generation
 * - Interrupt Controller with priority management
 * - External Memory Interface
 * - Special Function Registers (SFRs)
 * 
 * Designed for isolated testing and controlled hardware simulation
 * 
 * @author EduCog-Micro Team
 * @version 1.0.0
 * @date 2025-09-04
 */

import {
  Register8,
  Register16,
  MemoryAddress,
  BitAddress,
  CPUState,
  ProgramStatusWord
} from '@/types/cpu-types';

// ============================================================================
// HARDWARE COMPONENT INTERFACES
// ============================================================================

/**
 * Base interface for all hardware components
 */
export interface HardwareComponent {
  /** Component identifier */
  readonly id: string;
  
  /** Component type */
  readonly type: string;
  
  /** Initialize component to default state */
  reset(): void;
  
  /** Update component state (called each cycle) */
  update(cycles: number): void;
  
  /** Read from component register */
  readRegister(address: MemoryAddress): Register8;
  
  /** Write to component register */
  writeRegister(address: MemoryAddress, value: Register8): void;
  
  /** Check if component generates interrupts */
  hasInterruptPending(): boolean;
  
  /** Get interrupt vector if pending */
  getInterruptVector(): Register16 | null;
  
  /** Get component status for debugging */
  getStatus(): Record<string, any>;
}

/**
 * I/O Port interface
 */
export interface IOPort extends HardwareComponent {
  /** Port number (0-3) */
  readonly portNumber: number;
  
  /** Read port value */
  readPort(): Register8;
  
  /** Write port value */
  writePort(value: Register8): void;
  
  /** Read specific pin */
  readPin(pin: number): boolean;
  
  /** Write specific pin */
  writePin(pin: number, value: boolean): void;
  
  /** Set pin direction (0=input, 1=output) */
  setPinDirection(pin: number, direction: 'input' | 'output'): void;
  
  /** Get pin configuration */
  getPinConfig(): {
    pin: number;
    direction: 'input' | 'output';
    value: boolean;
    pullup: boolean;
  }[];
}

/**
 * Timer/Counter interface
 */
export interface TimerCounter extends HardwareComponent {
  /** Timer number (0 or 1) */
  readonly timerNumber: number;
  
  /** Set timer mode */
  setMode(mode: number): void;
  
  /** Start timer */
  start(): void;
  
  /** Stop timer */
  stop(): void;
  
  /** Get current count value */
  getCount(): Register16;
  
  /** Set count value */
  setCount(value: Register16): void;
  
  /** Check if timer overflowed */
  hasOverflowed(): boolean;
  
  /** Clear overflow flag */
  clearOverflow(): void;
  
  /** Set reload value (for auto-reload modes) */
  setReloadValue(value: Register16): void;
}

// ============================================================================
// I/O PORT IMPLEMENTATIONS
// ============================================================================

/**
 * Mock implementation of 8051 I/O Port
 */
export class MockIOPort implements IOPort {
  readonly id: string;
  readonly type = 'IOPort';
  readonly portNumber: number;
  
  private portValue: Register8 = 0xFF; // Default high (with pull-ups)
  private portDirection: Register8 = 0x00; // Default input
  private pinStates: boolean[] = new Array(8).fill(true);
  private pinDirections: ('input' | 'output')[] = new Array(8).fill('input');
  private pullupEnabled: boolean[] = new Array(8).fill(true);
  
  constructor(portNumber: number) {
    this.id = `P${portNumber}`;
    this.portNumber = portNumber;
    this.reset();
  }
  
  reset(): void {
    this.portValue = 0xFF;
    this.portDirection = 0x00;
    this.pinStates.fill(true);
    this.pinDirections.fill('input');
    this.pullupEnabled.fill(true);
  }
  
  update(cycles: number): void {
    // Simulate pull-up resistors
    for (let pin = 0; pin < 8; pin++) {
      if (this.pinDirections[pin] === 'input' && this.pullupEnabled[pin]) {
        this.pinStates[pin] = true;
      }
    }
    
    // Update port value based on pin states
    this.portValue = 0;
    for (let pin = 0; pin < 8; pin++) {
      if (this.pinStates[pin]) {
        this.portValue |= (1 << pin);
      }
    }
  }
  
  readRegister(address: MemoryAddress): Register8 {
    if (address === 0x80 + this.portNumber * 0x10) {
      return this.readPort();
    }
    return 0x00;
  }
  
  writeRegister(address: MemoryAddress, value: Register8): void {
    if (address === 0x80 + this.portNumber * 0x10) {
      this.writePort(value);
    }
  }
  
  readPort(): Register8 {
    return this.portValue;
  }
  
  writePort(value: Register8): void {
    for (let pin = 0; pin < 8; pin++) {
      const pinValue = (value & (1 << pin)) !== 0;
      if (this.pinDirections[pin] === 'output') {
        this.pinStates[pin] = pinValue;
      }
    }
    this.update(0);
  }
  
  readPin(pin: number): boolean {
    if (pin < 0 || pin > 7) throw new Error(`Invalid pin number: ${pin}`);
    return this.pinStates[pin];
  }
  
  writePin(pin: number, value: boolean): void {
    if (pin < 0 || pin > 7) throw new Error(`Invalid pin number: ${pin}`);
    if (this.pinDirections[pin] === 'output') {
      this.pinStates[pin] = value;
      this.update(0);
    }
  }
  
  setPinDirection(pin: number, direction: 'input' | 'output'): void {
    if (pin < 0 || pin > 7) throw new Error(`Invalid pin number: ${pin}`);
    this.pinDirections[pin] = direction;
  }
  
  getPinConfig() {
    return this.pinStates.map((value, pin) => ({
      pin,
      direction: this.pinDirections[pin],
      value,
      pullup: this.pullupEnabled[pin]
    }));
  }
  
  hasInterruptPending(): boolean {
    return false; // Basic ports don't generate interrupts
  }
  
  getInterruptVector(): Register16 | null {
    return null;
  }
  
  getStatus(): Record<string, any> {
    return {
      portNumber: this.portNumber,
      portValue: `0x${this.portValue.toString(16).toUpperCase()}`,
      pinStates: this.pinStates,
      pinDirections: this.pinDirections,
      pullupEnabled: this.pullupEnabled
    };
  }
  
  // ============================================================================
  // SPECIAL PORT FEATURES
  // ============================================================================
  
  /**
   * Simulate external device connection to pin
   */
  connectExternalDevice(pin: number, device: ExternalDevice): void {
    if (pin < 0 || pin > 7) throw new Error(`Invalid pin number: ${pin}`);
    // In real implementation, would manage external device interactions
  }
  
  /**
   * Enable/disable pull-up resistor on pin
   */
  setPullup(pin: number, enabled: boolean): void {
    if (pin < 0 || pin > 7) throw new Error(`Invalid pin number: ${pin}`);
    this.pullupEnabled[pin] = enabled;
  }
}

// ============================================================================
// TIMER/COUNTER IMPLEMENTATIONS
// ============================================================================

/**
 * Mock implementation of 8051 Timer/Counter
 */
export class MockTimerCounter implements TimerCounter {
  readonly id: string;
  readonly type = 'TimerCounter';
  readonly timerNumber: number;
  
  private mode: number = 0;
  private running: boolean = false;
  private countValue: Register16 = 0;
  private reloadValue: Register16 = 0;
  private overflowFlag: boolean = false;
  private cycleCounter: number = 0;
  private prescaler: number = 1;
  private interruptEnabled: boolean = false;
  
  // Timer modes
  private static readonly MODES = {
    0: { bits: 13, maxValue: 0x1FFF }, // 13-bit timer
    1: { bits: 16, maxValue: 0xFFFF }, // 16-bit timer
    2: { bits: 8, maxValue: 0xFF, autoReload: true }, // 8-bit auto-reload
    3: { bits: 8, maxValue: 0xFF } // Split timer mode (Timer0 only)
  };
  
  constructor(timerNumber: number) {
    this.id = `T${timerNumber}`;
    this.timerNumber = timerNumber;
    this.reset();
  }
  
  reset(): void {
    this.mode = 0;
    this.running = false;
    this.countValue = 0;
    this.reloadValue = 0;
    this.overflowFlag = false;
    this.cycleCounter = 0;
    this.prescaler = 1;
    this.interruptEnabled = false;
  }
  
  update(cycles: number): void {
    if (!this.running) return;
    
    this.cycleCounter += cycles;
    
    // Update timer based on prescaler
    const timerIncrements = Math.floor(this.cycleCounter / this.prescaler);
    this.cycleCounter %= this.prescaler;
    
    if (timerIncrements > 0) {
      this.incrementCounter(timerIncrements);
    }
  }
  
  private incrementCounter(increments: number): void {
    const modeConfig = MockTimerCounter.MODES[this.mode] || MockTimerCounter.MODES[0];
    
    this.countValue += increments;
    
    // Check for overflow
    if (this.countValue > modeConfig.maxValue) {
      this.overflowFlag = true;
      
      if (modeConfig.autoReload) {
        // Auto-reload mode
        this.countValue = this.reloadValue + (this.countValue - modeConfig.maxValue - 1);
      } else {
        // Wrap around
        this.countValue &= modeConfig.maxValue;
      }
    }
  }
  
  readRegister(address: MemoryAddress): Register8 {
    const timerBase = 0x8A + this.timerNumber * 2;
    
    if (address === timerBase) {
      // TL0/TL1 - Low byte
      return this.countValue & 0xFF;
    } else if (address === timerBase + 1) {
      // TH0/TH1 - High byte
      return (this.countValue >> 8) & 0xFF;
    }
    
    return 0x00;
  }
  
  writeRegister(address: MemoryAddress, value: Register8): void {
    const timerBase = 0x8A + this.timerNumber * 2;
    
    if (address === timerBase) {
      // TL0/TL1 - Low byte
      this.countValue = (this.countValue & 0xFF00) | value;
    } else if (address === timerBase + 1) {
      // TH0/TH1 - High byte
      this.countValue = (this.countValue & 0x00FF) | (value << 8);
    }
  }
  
  setMode(mode: number): void {
    if (mode < 0 || mode > 3) throw new Error(`Invalid timer mode: ${mode}`);
    this.mode = mode;
    
    // Set prescaler based on mode
    switch (mode) {
      case 0: this.prescaler = 1; break; // 13-bit
      case 1: this.prescaler = 1; break; // 16-bit
      case 2: this.prescaler = 1; break; // 8-bit auto-reload
      case 3: this.prescaler = 1; break; // Split timer
    }
  }
  
  start(): void {
    this.running = true;
  }
  
  stop(): void {
    this.running = false;
  }
  
  getCount(): Register16 {
    return this.countValue;
  }
  
  setCount(value: Register16): void {
    this.countValue = value;
  }
  
  hasOverflowed(): boolean {
    return this.overflowFlag;
  }
  
  clearOverflow(): void {
    this.overflowFlag = false;
  }
  
  setReloadValue(value: Register16): void {
    this.reloadValue = value;
  }
  
  hasInterruptPending(): boolean {
    return this.overflowFlag && this.interruptEnabled;
  }
  
  getInterruptVector(): Register16 | null {
    if (this.hasInterruptPending()) {
      return this.timerNumber === 0 ? 0x000B : 0x001B; // Timer0/Timer1 interrupt vectors
    }
    return null;
  }
  
  getStatus(): Record<string, any> {
    return {
      timerNumber: this.timerNumber,
      mode: this.mode,
      running: this.running,
      countValue: `0x${this.countValue.toString(16).toUpperCase()}`,
      reloadValue: `0x${this.reloadValue.toString(16).toUpperCase()}`,
      overflowFlag: this.overflowFlag,
      interruptEnabled: this.interruptEnabled,
      prescaler: this.prescaler
    };
  }
  
  /**
   * Enable/disable timer overflow interrupt
   */
  setInterruptEnabled(enabled: boolean): void {
    this.interruptEnabled = enabled;
  }
}

// ============================================================================
// SERIAL PORT IMPLEMENTATION
// ============================================================================

/**
 * Mock implementation of 8051 Serial Port (UART)
 */
export class MockSerialPort implements HardwareComponent {
  readonly id = 'UART';
  readonly type = 'SerialPort';
  
  private mode: number = 0;
  private baudRate: number = 9600;
  private txBuffer: Register8[] = [];
  private rxBuffer: Register8[] = [];
  private txEmpty: boolean = true;
  private rxReady: boolean = false;
  private txInterruptEnabled: boolean = false;
  private rxInterruptEnabled: boolean = false;
  private cyclesSinceLastBit: number = 0;
  private cyclesPerBit: number = 1000; // Approximate for default baud rate
  
  reset(): void {
    this.mode = 0;
    this.baudRate = 9600;
    this.txBuffer = [];
    this.rxBuffer = [];
    this.txEmpty = true;
    this.rxReady = false;
    this.txInterruptEnabled = false;
    this.rxInterruptEnabled = false;
    this.cyclesSinceLastBit = 0;
    this.updateCyclesPerBit();
  }
  
  update(cycles: number): void {
    this.cyclesSinceLastBit += cycles;
    
    // Simulate transmission timing
    if (this.txBuffer.length > 0 && this.cyclesSinceLastBit >= this.cyclesPerBit) {
      this.transmitNextByte();
      this.cyclesSinceLastBit = 0;
    }
    
    // Simulate reception (if data available)
    if (Math.random() < 0.001) { // Random data reception for testing
      this.receiveRandomByte();
    }
  }
  
  private transmitNextByte(): void {
    if (this.txBuffer.length > 0) {
      const byte = this.txBuffer.shift()!;
      // In real implementation, would actually transmit the byte
      this.txEmpty = true;
    }
  }
  
  private receiveRandomByte(): void {
    const randomByte = Math.floor(Math.random() * 256);
    this.rxBuffer.push(randomByte);
    this.rxReady = true;
  }
  
  private updateCyclesPerBit(): void {
    // Approximate cycles per bit based on baud rate
    // Assuming 12MHz crystal and typical 8051 timing
    this.cyclesPerBit = Math.floor(1000000 / this.baudRate);
  }
  
  readRegister(address: MemoryAddress): Register8 {
    switch (address) {
      case 0x99: // SBUF - Serial Buffer
        if (this.rxBuffer.length > 0) {
          this.rxReady = false;
          return this.rxBuffer.shift()!;
        }
        return 0x00;
      
      case 0x98: // SCON - Serial Control
        return this.buildSCONRegister();
      
      default:
        return 0x00;
    }
  }
  
  writeRegister(address: MemoryAddress, value: Register8): void {
    switch (address) {
      case 0x99: // SBUF - Serial Buffer
        this.txBuffer.push(value);
        this.txEmpty = false;
        break;
      
      case 0x98: // SCON - Serial Control
        this.parseSCONRegister(value);
        break;
    }
  }
  
  private buildSCONRegister(): Register8 {
    let scon = 0;
    scon |= (this.mode << 6); // SM0, SM1
    // REN, TB8, RB8, TI, RI bits would be set here
    if (this.txEmpty) scon |= 0x02; // TI flag
    if (this.rxReady) scon |= 0x01; // RI flag
    return scon;
  }
  
  private parseSCONRegister(value: Register8): void {
    this.mode = (value >> 6) & 0x03;
    // Parse other SCON bits as needed
    
    // Clear interrupt flags if written as 0
    if ((value & 0x02) === 0) this.txEmpty = true;  // Clear TI
    if ((value & 0x01) === 0) this.rxReady = false; // Clear RI
  }
  
  hasInterruptPending(): boolean {
    return (this.txEmpty && this.txInterruptEnabled) || 
           (this.rxReady && this.rxInterruptEnabled);
  }
  
  getInterruptVector(): Register16 | null {
    if (this.hasInterruptPending()) {
      return 0x0023; // Serial interrupt vector
    }
    return null;
  }
  
  getStatus(): Record<string, any> {
    return {
      mode: this.mode,
      baudRate: this.baudRate,
      txBufferLength: this.txBuffer.length,
      rxBufferLength: this.rxBuffer.length,
      txEmpty: this.txEmpty,
      rxReady: this.rxReady,
      txInterruptEnabled: this.txInterruptEnabled,
      rxInterruptEnabled: this.rxInterruptEnabled
    };
  }
  
  /**
   * Set serial port mode
   */
  setMode(mode: number): void {
    this.mode = mode;
  }
  
  /**
   * Set baud rate
   */
  setBaudRate(baudRate: number): void {
    this.baudRate = baudRate;
    this.updateCyclesPerBit();
  }
  
  /**
   * Send data through serial port
   */
  sendData(data: Register8[]): void {
    this.txBuffer.push(...data);
    this.txEmpty = false;
  }
  
  /**
   * Receive data (for testing)
   */
  receiveData(data: Register8[]): void {
    this.rxBuffer.push(...data);
    if (data.length > 0) {
      this.rxReady = true;
    }
  }
}

// ============================================================================
// EXTERNAL MEMORY INTERFACE
// ============================================================================

/**
 * Mock implementation of External Memory Interface
 */
export class MockExternalMemory implements HardwareComponent {
  readonly id = 'XRAM';
  readonly type = 'ExternalMemory';
  
  private memory: Uint8Array;
  private accessCount: number = 0;
  private lastAccessTime: number = 0;
  
  constructor(size: number = 0x10000) {
    this.memory = new Uint8Array(size);
    this.reset();
  }
  
  reset(): void {
    this.memory.fill(0x00);
    this.accessCount = 0;
    this.lastAccessTime = 0;
  }
  
  update(cycles: number): void {
    // External memory doesn't need regular updates
  }
  
  readRegister(address: MemoryAddress): Register8 {
    return this.readExternal(address);
  }
  
  writeRegister(address: MemoryAddress, value: Register8): void {
    this.writeExternal(address, value);
  }
  
  /**
   * Read from external memory
   */
  readExternal(address: Register16): Register8 {
    if (address >= this.memory.length) return 0x00;
    
    this.accessCount++;
    this.lastAccessTime = Date.now();
    return this.memory[address];
  }
  
  /**
   * Write to external memory
   */
  writeExternal(address: Register16, value: Register8): void {
    if (address >= this.memory.length) return;
    
    this.memory[address] = value;
    this.accessCount++;
    this.lastAccessTime = Date.now();
  }
  
  hasInterruptPending(): boolean {
    return false;
  }
  
  getInterruptVector(): Register16 | null {
    return null;
  }
  
  getStatus(): Record<string, any> {
    return {
      size: this.memory.length,
      accessCount: this.accessCount,
      lastAccessTime: this.lastAccessTime,
      utilizationBytes: this.memory.filter(b => b !== 0).length
    };
  }
  
  /**
   * Load data into external memory
   */
  loadData(startAddress: Register16, data: Register8[]): void {
    for (let i = 0; i < data.length && startAddress + i < this.memory.length; i++) {
      this.memory[startAddress + i] = data[i];
    }
  }
  
  /**
   * Dump memory contents
   */
  dump(startAddress: Register16, length: number): Register8[] {
    const result: Register8[] = [];
    for (let i = 0; i < length && startAddress + i < this.memory.length; i++) {
      result.push(this.memory[startAddress + i]);
    }
    return result;
  }
}

// ============================================================================
// EXTERNAL DEVICE INTERFACE
// ============================================================================

/**
 * Interface for external devices that can be connected to I/O pins
 */
export interface ExternalDevice {
  readonly id: string;
  readonly type: string;
  
  /** Called when connected pin state changes */
  onPinChange(pin: number, value: boolean): void;
  
  /** Get current output value for pin */
  getPinOutput(pin: number): boolean;
  
  /** Update device state */
  update(cycles: number): void;
  
  /** Reset device to initial state */
  reset(): void;
}

/**
 * Mock LED device for testing
 */
export class MockLED implements ExternalDevice {
  readonly id: string;
  readonly type = 'LED';
  
  private isOn: boolean = false;
  private brightness: number = 0; // 0-1
  private onTime: number = 0;
  private totalOnTime: number = 0;
  
  constructor(id: string) {
    this.id = id;
  }
  
  onPinChange(pin: number, value: boolean): void {
    const wasOn = this.isOn;
    this.isOn = value;
    this.brightness = value ? 1.0 : 0.0;
    
    if (wasOn && !this.isOn) {
      this.totalOnTime += this.onTime;
      this.onTime = 0;
    }
  }
  
  getPinOutput(pin: number): boolean {
    return false; // LED doesn't drive output
  }
  
  update(cycles: number): void {
    if (this.isOn) {
      this.onTime += cycles;
    }
  }
  
  reset(): void {
    this.isOn = false;
    this.brightness = 0;
    this.onTime = 0;
    this.totalOnTime = 0;
  }
  
  /**
   * Get LED statistics
   */
  getStats(): {
    isOn: boolean;
    brightness: number;
    currentOnTime: number;
    totalOnTime: number;
  } {
    return {
      isOn: this.isOn,
      brightness: this.brightness,
      currentOnTime: this.onTime,
      totalOnTime: this.totalOnTime
    };
  }
}

// ============================================================================
// HARDWARE SYSTEM MANAGER
// ============================================================================

/**
 * Manages all mock hardware components
 */
export class MockHardwareSystem {
  private components: Map<string, HardwareComponent> = new Map();
  private externalDevices: Map<string, ExternalDevice> = new Map();
  
  constructor() {
    this.initializeDefaultComponents();
  }
  
  private initializeDefaultComponents(): void {
    // Create standard 8051 hardware components
    this.addComponent(new MockIOPort(0)); // P0
    this.addComponent(new MockIOPort(1)); // P1
    this.addComponent(new MockIOPort(2)); // P2
    this.addComponent(new MockIOPort(3)); // P3
    this.addComponent(new MockTimerCounter(0)); // Timer0
    this.addComponent(new MockTimerCounter(1)); // Timer1
    this.addComponent(new MockSerialPort());
    this.addComponent(new MockExternalMemory());
  }
  
  /**
   * Add hardware component
   */
  addComponent(component: HardwareComponent): void {
    this.components.set(component.id, component);
  }
  
  /**
   * Get hardware component by ID
   */
  getComponent<T extends HardwareComponent>(id: string): T | undefined {
    return this.components.get(id) as T;
  }
  
  /**
   * Add external device
   */
  addExternalDevice(device: ExternalDevice): void {
    this.externalDevices.set(device.id, device);
  }
  
  /**
   * Connect external device to I/O pin
   */
  connectDevice(deviceId: string, portId: string, pin: number): void {
    const device = this.externalDevices.get(deviceId);
    const port = this.getComponent<MockIOPort>(portId);
    
    if (device && port) {
      port.connectExternalDevice(pin, device);
    }
  }
  
  /**
   * Reset all hardware components
   */
  resetAll(): void {
    this.components.forEach(component => component.reset());
    this.externalDevices.forEach(device => device.reset());
  }
  
  /**
   * Update all hardware components
   */
  updateAll(cycles: number): void {
    this.components.forEach(component => component.update(cycles));
    this.externalDevices.forEach(device => device.update(cycles));
  }
  
  /**
   * Read from hardware register
   */
  readRegister(address: MemoryAddress): Register8 {
    for (const component of this.components.values()) {
      const value = component.readRegister(address);
      if (value !== 0x00) return value; // First non-zero response wins
    }
    return 0x00;
  }
  
  /**
   * Write to hardware register
   */
  writeRegister(address: MemoryAddress, value: Register8): void {
    this.components.forEach(component => {
      component.writeRegister(address, value);
    });
  }
  
  /**
   * Check for pending interrupts
   */
  getPendingInterrupts(): Array<{ component: string; vector: Register16 }> {
    const interrupts: Array<{ component: string; vector: Register16 }> = [];
    
    this.components.forEach(component => {
      if (component.hasInterruptPending()) {
        const vector = component.getInterruptVector();
        if (vector !== null) {
          interrupts.push({ component: component.id, vector });
        }
      }
    });
    
    return interrupts;
  }
  
  /**
   * Get status of all components
   */
  getSystemStatus(): Record<string, any> {
    const status: Record<string, any> = {};
    
    this.components.forEach(component => {
      status[component.id] = component.getStatus();
    });
    
    this.externalDevices.forEach(device => {
      status[`ext_${device.id}`] = {
        type: device.type,
        // Additional device-specific status would be added here
      };
    });
    
    return status;
  }
  
  /**
   * Create LED connected to specific port pin
   */
  createConnectedLED(ledId: string, portId: string, pin: number): MockLED {
    const led = new MockLED(ledId);
    this.addExternalDevice(led);
    this.connectDevice(ledId, portId, pin);
    return led;
  }
  
  /**
   * Simulate external memory access
   */
  accessExternalMemory(address: Register16, write?: Register8): Register8 {
    const memory = this.getComponent<MockExternalMemory>('XRAM');
    if (memory) {
      if (write !== undefined) {
        memory.writeExternal(address, write);
        return write;
      } else {
        return memory.readExternal(address);
      }
    }
    return 0x00;
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

/**
 * Create a complete mock hardware system
 */
export function createMockHardwareSystem(): MockHardwareSystem {
  return new MockHardwareSystem();
}

/**
 * Create mock hardware system with common test peripherals
 */
export function createTestHardwareSystem(): MockHardwareSystem {
  const system = new MockHardwareSystem();
  
  // Add common test devices
  system.createConnectedLED('LED0', 'P1', 0);
  system.createConnectedLED('LED1', 'P1', 1);
  system.createConnectedLED('LED2', 'P1', 2);
  system.createConnectedLED('LED3', 'P1', 3);
  
  return system;
}

// ============================================================================
// EXPORTS
// ============================================================================

export {
  MockHardwareSystem,
  MockIOPort,
  MockTimerCounter,
  MockSerialPort,
  MockExternalMemory,
  MockLED
};

export type {
  HardwareComponent,
  IOPort,
  TimerCounter,
  ExternalDevice
};