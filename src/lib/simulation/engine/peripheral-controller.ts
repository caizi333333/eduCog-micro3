/**
 * 外设控制器
 * 
 * 模块化的8051外设仿真控制器
 * 支持定时器、串口、ADC、PWM等外设仿真
 * 
 * @version 2.0
 * @date 2025-09-03
 */

import type { CPUState, Register8, Register16 } from '@/types/cpu-types';

// ============================================================================
// 外设配置接口
// ============================================================================

/** 外设配置 */
export interface PeripheralConfig {
  readonly enableTimers: boolean;
  readonly enableUART: boolean;
  readonly enableADC: boolean;
  readonly enablePWM: boolean;
}

/** 定时器状态 */
export interface TimerState {
  readonly TCON: Register8;
  readonly TMOD: Register8;
  readonly TH0: Register8;
  readonly TL0: Register8;
  readonly TH1: Register8;
  readonly TL1: Register8;
  readonly TR0: boolean;
  readonly TR1: boolean;
  readonly TF0: boolean;
  readonly TF1: boolean;
  readonly overflowCount0: number;
  readonly overflowCount1: number;
}

/** UART状态 */
export interface UARTState {
  readonly SCON: Register8;
  readonly SBUF: Register8;
  readonly TI: boolean;
  readonly RI: boolean;
  readonly transmitBuffer: string;
  readonly receiveBuffer: string;
  readonly baudRate: number;
  readonly dataTransmitting: boolean;
}

/** ADC状态 */
export interface ADCState {
  readonly channelSelect: number;
  readonly conversionActive: boolean;
  readonly conversionComplete: boolean;
  readonly lastResult: number;
  readonly inputVoltages: readonly number[];
  readonly referenceVoltage: number;
  readonly conversionTime: number;
}

/** PWM状态 */
export interface PWMState {
  readonly channels: readonly {
    readonly pin: string;
    readonly frequency: number;
    readonly dutyCycle: number;
    readonly enabled: boolean;
    readonly currentLevel: boolean;
  }[];
}

/** 蜂鸣器状态 */
export interface BuzzerState {
  readonly active: boolean;
  readonly frequency: number;
  readonly dutyCycle: number;
  readonly outputPin: string;
  readonly soundPattern: 'continuous' | 'beep' | 'alarm' | 'melody';
}

/** 键盘状态 */
export interface KeypadState {
  readonly matrix: readonly (readonly boolean[])[];
  readonly rowPins: readonly string[];
  readonly colPins: readonly string[];
  readonly lastKeyPressed: string;
  readonly scanActive: boolean;
  readonly debounceTime: number;
}

/** LCD状态 */
export interface LCDState {
  readonly displayEnabled: boolean;
  readonly cursorPosition: { readonly row: number; readonly col: number };
  readonly displayData: readonly (readonly string[])[];
  readonly backlight: boolean;
  readonly controlPins: {
    readonly RS: string;
    readonly EN: string;
    readonly RW: string;
  };
  readonly dataPins: readonly string[];
  readonly mode: '4bit' | '8bit';
  readonly initialized: boolean;
}

/** 步进电机状态 */
export interface StepperMotorState {
  readonly currentStep: number;
  readonly direction: 'clockwise' | 'counterclockwise';
  readonly speed: number;
  readonly controlPins: readonly string[];
  readonly stepPattern: readonly number[];
  readonly totalSteps: number;
  readonly isRunning: boolean;
}

/** 外设状态集合 */
export interface PeripheralStates {
  readonly timers: TimerState;
  readonly uart: UARTState;
  readonly adc: ADCState;
  readonly pwm: PWMState;
  readonly buzzer: BuzzerState;
  readonly keypad: KeypadState;
  readonly lcd: LCDState;
  readonly stepperMotor: StepperMotorState;
}

// ============================================================================
// 外设控制器类
// ============================================================================

export class PeripheralController {
  private readonly config: PeripheralConfig;
  private peripheralStates: PeripheralStates;
  private lastUpdateTime = 0;

  constructor(config: PeripheralConfig) {
    this.config = config;
    this.peripheralStates = this.createInitialStates();
  }

  // ============================================================================
  // 公共方法
  // ============================================================================

  /**
   * 获取所有外设状态
   * @returns 外设状态
   */
  public getStates(): PeripheralStates {
    return { ...this.peripheralStates };
  }

  /**
   * 获取定时器状态
   * @returns 定时器状态
   */
  public getTimerState(): TimerState {
    return { ...this.peripheralStates.timers };
  }

  /**
   * 获取UART状态
   * @returns UART状态
   */
  public getUARTState(): UARTState {
    return { ...this.peripheralStates.uart };
  }

  /**
   * 获取ADC状态
   * @returns ADC状态
   */
  public getADCState(): ADCState {
    return { ...this.peripheralStates.adc };
  }

  /**
   * 更新外设状态
   * @param cpuState 当前CPU状态
   * @param deltaTime 时间增量（毫秒）
   */
  public update(cpuState: CPUState, deltaTime: number): void {
    const currentTime = Date.now();
    const actualDelta = this.lastUpdateTime ? currentTime - this.lastUpdateTime : deltaTime;
    this.lastUpdateTime = currentTime;

    if (this.config.enableTimers) {
      this.updateTimers(cpuState, actualDelta);
    }

    if (this.config.enableUART) {
      this.updateUART(cpuState, actualDelta);
    }

    if (this.config.enableADC) {
      this.updateADC(cpuState, actualDelta);
    }

    if (this.config.enablePWM) {
      this.updatePWM(cpuState, actualDelta);
    }

    // 更新其他外设
    this.updateBuzzer(cpuState, actualDelta);
    this.updateKeypad(cpuState, actualDelta);
    this.updateLCD(cpuState, actualDelta);
    this.updateStepperMotor(cpuState, actualDelta);
  }

  /**
   * 重置所有外设
   */
  public reset(): void {
    this.peripheralStates = this.createInitialStates();
    this.lastUpdateTime = 0;
  }

  /**
   * 设置定时器寄存器
   * @param register 寄存器名称
   * @param value 寄存器值
   */
  public setTimerRegister(register: keyof TimerState, value: number): void {
    if (!this.config.enableTimers) return;

    const newTimers = { ...this.peripheralStates.timers };

    switch (register) {
      case 'TCON':
        newTimers.TCON = value & 0xFF;
        newTimers.TR0 = (value & 0x10) !== 0;
        newTimers.TR1 = (value & 0x40) !== 0;
        newTimers.TF0 = (value & 0x20) !== 0;
        newTimers.TF1 = (value & 0x80) !== 0;
        break;
      case 'TMOD':
        newTimers.TMOD = value & 0xFF;
        break;
      case 'TH0':
        newTimers.TH0 = value & 0xFF;
        break;
      case 'TL0':
        newTimers.TL0 = value & 0xFF;
        break;
      case 'TH1':
        newTimers.TH1 = value & 0xFF;
        break;
      case 'TL1':
        newTimers.TL1 = value & 0xFF;
        break;
    }

    this.peripheralStates = {
      ...this.peripheralStates,
      timers: newTimers
    };
  }

  /**
   * 设置UART寄存器
   * @param register 寄存器名称
   * @param value 寄存器值
   */
  public setUARTRegister(register: keyof UARTState, value: number | string): void {
    if (!this.config.enableUART) return;

    const newUART = { ...this.peripheralStates.uart };

    switch (register) {
      case 'SCON':
        if (typeof value === 'number') {
          newUART.SCON = value & 0xFF;
          newUART.TI = (value & 0x02) !== 0;
          newUART.RI = (value & 0x01) !== 0;
        }
        break;
      case 'SBUF':
        if (typeof value === 'number') {
          newUART.SBUF = value & 0xFF;
          // 模拟数据传输
          if (value >= 0x20 && value <= 0x7E) { // 可打印ASCII字符
            newUART.transmitBuffer += String.fromCharCode(value);
          }
        }
        break;
    }

    this.peripheralStates = {
      ...this.peripheralStates,
      uart: newUART
    };
  }

  /**
   * 设置ADC通道输入电压
   * @param channel 通道号(0-7)
   * @param voltage 电压值(0-5V)
   */
  public setADCInput(channel: number, voltage: number): void {
    if (!this.config.enableADC) return;
    
    if (channel < 0 || channel > 7) return;
    if (voltage < 0 || voltage > 5) return;

    const newInputVoltages = [...this.peripheralStates.adc.inputVoltages];
    newInputVoltages[channel] = voltage;

    this.peripheralStates = {
      ...this.peripheralStates,
      adc: {
        ...this.peripheralStates.adc,
        inputVoltages: newInputVoltages
      }
    };
  }

  /**
   * 启动ADC转换
   * @param channel 转换通道
   */
  public startADCConversion(channel: number): void {
    if (!this.config.enableADC) return;
    
    if (channel < 0 || channel > 7) return;

    this.peripheralStates = {
      ...this.peripheralStates,
      adc: {
        ...this.peripheralStates.adc,
        channelSelect: channel,
        conversionActive: true,
        conversionComplete: false
      }
    };
  }

  // ============================================================================
  // 私有方法 - 外设更新逻辑
  // ============================================================================

  /**
   * 更新定时器
   * @param cpuState CPU状态
   * @param deltaTime 时间增量
   */
  private updateTimers(cpuState: CPUState, deltaTime: number): void {
    const timers = { ...this.peripheralStates.timers };
    let changed = false;

    // 定时器0更新
    if (timers.TR0) {
      // 简化的定时器计算 - 实际应该基于时钟频率
      const increment = Math.floor(deltaTime * 0.1); // 假设的增量
      let timer0Value = (timers.TH0 << 8) | timers.TL0;
      timer0Value += increment;

      if (timer0Value > 0xFFFF) {
        // 溢出
        timers.TF0 = true;
        timers.overflowCount0++;
        timer0Value &= 0xFFFF;
        changed = true;
      }

      timers.TH0 = (timer0Value >> 8) & 0xFF;
      timers.TL0 = timer0Value & 0xFF;
      
      // 更新TCON寄存器
      if (timers.TF0) {
        timers.TCON |= 0x20;
      }
    }

    // 定时器1更新
    if (timers.TR1) {
      const increment = Math.floor(deltaTime * 0.1);
      let timer1Value = (timers.TH1 << 8) | timers.TL1;
      timer1Value += increment;

      if (timer1Value > 0xFFFF) {
        timers.TF1 = true;
        timers.overflowCount1++;
        timer1Value &= 0xFFFF;
        changed = true;
      }

      timers.TH1 = (timer1Value >> 8) & 0xFF;
      timers.TL1 = timer1Value & 0xFF;
      
      if (timers.TF1) {
        timers.TCON |= 0x80;
      }
    }

    if (changed) {
      this.peripheralStates = {
        ...this.peripheralStates,
        timers
      };
    }
  }

  /**
   * 更新UART
   * @param cpuState CPU状态
   * @param deltaTime 时间增量
   */
  private updateUART(cpuState: CPUState, deltaTime: number): void {
    // UART的实际更新逻辑会更复杂，这里只是一个简化版本
    if (this.peripheralStates.uart.dataTransmitting) {
      // 模拟传输完成
      const uart = {
        ...this.peripheralStates.uart,
        dataTransmitting: false,
        TI: true,
        SCON: this.peripheralStates.uart.SCON | 0x02
      };

      this.peripheralStates = {
        ...this.peripheralStates,
        uart
      };
    }
  }

  /**
   * 更新ADC
   * @param cpuState CPU状态
   * @param deltaTime 时间增量
   */
  private updateADC(cpuState: CPUState, deltaTime: number): void {
    const adc = this.peripheralStates.adc;
    
    if (adc.conversionActive && !adc.conversionComplete) {
      // 模拟ADC转换时间（通常100-200μs）
      if (deltaTime >= 0.2) { // 200μs
        const inputVoltage = adc.inputVoltages[adc.channelSelect];
        const digitalValue = Math.round((inputVoltage / adc.referenceVoltage) * 255);

        this.peripheralStates = {
          ...this.peripheralStates,
          adc: {
            ...adc,
            conversionActive: false,
            conversionComplete: true,
            lastResult: digitalValue
          }
        };
      }
    }
  }

  /**
   * 更新PWM
   * @param cpuState CPU状态
   * @param deltaTime 时间增量
   */
  private updatePWM(cpuState: CPUState, deltaTime: number): void {
    const pwm = this.peripheralStates.pwm;
    const newChannels = pwm.channels.map(channel => {
      if (channel.enabled && channel.frequency > 0) {
        // 简化的PWM波形生成
        const period = 1000 / channel.frequency; // 周期（毫秒）
        const dutyCycleTime = period * (channel.dutyCycle / 100);
        const timeInPeriod = (Date.now() % period);
        
        return {
          ...channel,
          currentLevel: timeInPeriod < dutyCycleTime
        };
      }
      return channel;
    });

    this.peripheralStates = {
      ...this.peripheralStates,
      pwm: {
        channels: newChannels
      }
    };
  }

  /**
   * 更新蜂鸣器
   * @param cpuState CPU状态
   * @param deltaTime 时间增量
   */
  private updateBuzzer(cpuState: CPUState, deltaTime: number): void {
    // 蜂鸣器更新逻辑
    // 这里可以根据端口状态来控制蜂鸣器
  }

  /**
   * 更新键盘
   * @param cpuState CPU状态
   * @param deltaTime 时间增量
   */
  private updateKeypad(cpuState: CPUState, deltaTime: number): void {
    // 键盘扫描逻辑
    // 这里可以模拟键盘扫描过程
  }

  /**
   * 更新LCD
   * @param cpuState CPU状态
   * @param deltaTime 时间增量
   */
  private updateLCD(cpuState: CPUState, deltaTime: number): void {
    // LCD控制逻辑
    // 这里可以解析LCD命令和数据
  }

  /**
   * 更新步进电机
   * @param cpuState CPU状态
   * @param deltaTime 时间增量
   */
  private updateStepperMotor(cpuState: CPUState, deltaTime: number): void {
    const motor = this.peripheralStates.stepperMotor;
    
    if (motor.isRunning && motor.speed > 0) {
      // 计算是否需要步进
      const stepInterval = 1000 / motor.speed; // 毫秒
      
      if (deltaTime >= stepInterval) {
        const newStep = motor.direction === 'clockwise' 
          ? (motor.currentStep + 1) % motor.stepPattern.length
          : (motor.currentStep - 1 + motor.stepPattern.length) % motor.stepPattern.length;

        this.peripheralStates = {
          ...this.peripheralStates,
          stepperMotor: {
            ...motor,
            currentStep: newStep,
            totalSteps: motor.totalSteps + 1
          }
        };
      }
    }
  }

  // ============================================================================
  // 私有方法 - 初始化
  // ============================================================================

  /**
   * 创建初始外设状态
   * @returns 初始外设状态
   */
  private createInitialStates(): PeripheralStates {
    return {
      timers: {
        TCON: 0x00,
        TMOD: 0x00,
        TH0: 0x00,
        TL0: 0x00,
        TH1: 0x00,
        TL1: 0x00,
        TR0: false,
        TR1: false,
        TF0: false,
        TF1: false,
        overflowCount0: 0,
        overflowCount1: 0
      },
      uart: {
        SCON: 0x00,
        SBUF: 0x00,
        TI: false,
        RI: false,
        transmitBuffer: '',
        receiveBuffer: '',
        baudRate: 9600,
        dataTransmitting: false
      },
      adc: {
        channelSelect: 0,
        conversionActive: false,
        conversionComplete: true,
        lastResult: 0,
        inputVoltages: [0, 0, 0, 0, 0, 0, 0, 0],
        referenceVoltage: 5,
        conversionTime: 0
      },
      pwm: {
        channels: [
          { pin: 'P1.4', frequency: 0, dutyCycle: 0, enabled: false, currentLevel: false },
          { pin: 'P1.5', frequency: 0, dutyCycle: 0, enabled: false, currentLevel: false },
          { pin: 'P1.6', frequency: 0, dutyCycle: 0, enabled: false, currentLevel: false },
          { pin: 'P1.7', frequency: 0, dutyCycle: 0, enabled: false, currentLevel: false }
        ]
      },
      buzzer: {
        active: false,
        frequency: 0,
        dutyCycle: 50,
        outputPin: 'P2.1',
        soundPattern: 'continuous'
      },
      keypad: {
        matrix: Array.from({ length: 4 }, () => Array(4).fill(false)),
        rowPins: ['P3.0', 'P3.1', 'P3.2', 'P3.3'],
        colPins: ['P2.0', 'P2.1', 'P2.2', 'P2.3'],
        lastKeyPressed: '',
        scanActive: false,
        debounceTime: 0
      },
      lcd: {
        displayEnabled: false,
        cursorPosition: { row: 0, col: 0 },
        displayData: Array.from({ length: 2 }, () => Array(16).fill('')),
        backlight: true,
        controlPins: {
          RS: 'P0.0',
          EN: 'P0.1',
          RW: 'P0.2'
        },
        dataPins: ['P1.0', 'P1.1', 'P1.2', 'P1.3'],
        mode: '4bit',
        initialized: false
      },
      stepperMotor: {
        currentStep: 0,
        direction: 'clockwise',
        speed: 0,
        controlPins: ['P2.0', 'P2.1', 'P2.2', 'P2.3'],
        stepPattern: [0b1000, 0b1100, 0b0100, 0b0110, 0b0010, 0b0011, 0b0001, 0b1001],
        totalSteps: 0,
        isRunning: false
      }
    };
  }
}