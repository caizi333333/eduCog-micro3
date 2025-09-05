export interface SimulatorState {
  registers: {
    A: number;
    B: number;
    SP: number;
    DPL: number;
    DPH: number;
    [key: string]: number; // For R0-R7
  };
  ram: Uint8Array;
  pc: number; // Program Counter
  psw: {
    CY: boolean; // Carry
    AC: boolean; // Auxiliary Carry
    F0: boolean; // User Flag 0
    RS1: boolean;
    RS0: boolean;
    OV: boolean; // Overflow
    P: boolean;  // Parity
  };
  portValues: {
    P0: number;
    P1: number;
    P2: number;
    P3: number;
  };
  /** 当前指令在源代码中的行号(从0开始)。找不到则为 -1 */
  currentLine: number;
  /**
   * 汇编指令文本数组，用于 UI 显示和进度计算。
   * 长度与内部 instructions 数组保持一致。
   */
  memory: string[];
  // 串口通信状态
  uart: {
    SCON: number;    // 串口控制寄存器
    SBUF: number;    // 串口缓冲器
    TI: boolean;     // 发送中断标志
    RI: boolean;     // 接收中断标志
    transmitBuffer: string;  // 发送缓冲区
    receiveBuffer: string;   // 接收缓冲区
    baudRate: number;        // 波特率
    dataTransmitting: boolean; // 正在传输数据
  };
  // 定时器状态
  timers: {
    TCON: number;    // 定时器控制寄存器
    TMOD: number;    // 定时器模式寄存器
    TH0: number;     // 定时器0高8位
    TL0: number;     // 定时器0低8位
    TH1: number;     // 定时器1高8位
    TL1: number;     // 定时器1低8位
    TR0: boolean;    // 定时器0运行控制
    TR1: boolean;    // 定时器1运行控制
    TF0: boolean;    // 定时器0溢出标志
    TF1: boolean;    // 定时器1溢出标志
    overflowCount0: number;  // 定时器0溢出计数
    overflowCount1: number;  // 定时器1溢出计数
  };
  // 中断状态
  interrupts: {
    IE: number;      // 中断允许寄存器
    IP: number;      // 中断优先级寄存器
    EA: boolean;     // 总中断允许
    ET0: boolean;    // 定时器0中断允许
    ET1: boolean;    // 定时器1中断允许
    EX0: boolean;    // 外部中断0允许
    EX1: boolean;    // 外部中断1允许
    ES: boolean;     // 串口中断允许
    pendingInterrupts: string[]; // 待处理中断队列
  };
  // ADC状态 (ADC0809)
  adc: {
    channelSelect: number;   // 当前选择的通道(0-7)
    conversionActive: boolean; // 转换进行中
    conversionComplete: boolean; // 转换完成
    lastResult: number;      // 最后转换结果
    inputVoltages: number[]; // 8个通道的输入电压(0-5V)
    referenceVoltage: number; // 参考电压
    conversionTime: number;  // 转换时间(微秒)
  };
  // 蜂鸣器状态
  buzzer: {
    active: boolean;         // 蜂鸣器是否激活
    frequency: number;       // 频率(Hz)
    dutyCycle: number;      // 占空比(%)
    outputPin: string;      // 输出引脚(如P2.1)
    soundPattern: 'continuous' | 'beep' | 'alarm' | 'melody'; // 声音模式
  };
  // 矩阵键盘状态 (4x4)
  keypad: {
    matrix: boolean[][];     // 4x4按键状态矩阵
    rowPins: string[];      // 行扫描引脚
    colPins: string[];      // 列读取引脚
    lastKeyPressed: string; // 最后按下的键
    scanActive: boolean;    // 是否正在扫描
    debounceTime: number;   // 去抖延时
  };
  // LCD显示器状态 (1602/2004)
  lcd: {
    displayEnabled: boolean; // 显示使能
    cursorPosition: { row: number; col: number }; // 光标位置
    displayData: string[][]; // 显示内容(2行x16列 或 4行x20列)
    backlight: boolean;     // 背光状态
    controlPins: {
      RS: string;  // 寄存器选择引脚
      EN: string;  // 使能引脚
      RW: string;  // 读写选择引脚
    };
    dataPins: string[];     // 数据引脚(4位或8位模式)
    mode: '4bit' | '8bit';  // 数据位模式
    initialized: boolean;   // 是否已初始化
  };
  // 步进电机状态
  stepperMotor: {
    currentStep: number;    // 当前步序(0-7)
    direction: 'clockwise' | 'counterclockwise'; // 转动方向
    speed: number;          // 转速(步/秒)
    controlPins: string[];  // 控制引脚(A, B, C, D相)
    stepPattern: number[];  // 步序表
    totalSteps: number;     // 总步数计数
    isRunning: boolean;     // 是否正在运行
  };
  // PWM输出状态
  pwm: {
    channels: {
      pin: string;
      frequency: number;    // 频率(Hz)
      dutyCycle: number;   // 占空比(0-100%)
      enabled: boolean;    // 是否使能
      currentLevel: boolean; // 当前输出电平
    }[];
  };
  terminated: boolean;
}

export interface Instruction {
  label?: string;
  mnemonic: string;
  operands: string[];
  line: number;
  address: number; // Add address property
}

export class Simulator {
  private code: string;
  private instructions: Instruction[] = [];
  private instructionMap: Map<number, Instruction> = new Map();
  private labels: Map<string, number> = new Map();
  private pcHistory: number[] = []; // PC历史记录用于循环检测
  private sfrMap: Map<number, string> = new Map([
    [0x80, 'P0'], [0x90, 'P1'], [0xA0, 'P2'], [0xB0, 'P3'],
    [0x81, 'SP'], [0x82, 'DPL'], [0x83, 'DPH'],
    [0xD0, 'PSW'], [0xE0, 'A'], [0xF0, 'B'],
    [0x88, 'TCON'], [0x89, 'TMOD'], [0x8A, 'TL0'], [0x8B, 'TL1'],
    [0x8C, 'TH0'], [0x8D, 'TH1'], [0x8E, 'PCON'], [0x8F, 'SCON'],
    [0x98, 'SBUF'], [0xA8, 'IE'], [0xB8, 'IP'],
    [0xC8, 'T2CON'], [0xCA, 'RCAP2L'], [0xCB, 'RCAP2H'], [0xCC, 'TL2'],
    [0xCD, 'TH2'],
    [0x87, 'PCON'], [0x99, 'SCON'], [0x9A, 'SBUF'], [0xA9, 'IE'], [0xB9, 'IP'],
    [0x8E, 'TMOD'], [0x8F, 'TCON'], [0x8A, 'TL0'], [0x8B, 'TL1'], [0x8C, 'TH0'], [0x8D, 'TH1'],
    [0x85, 'DPL'], [0x86, 'DPH'], [0x81, 'SP'], [0xD0, 'PSW'], [0xE0, 'ACC'], [0xF0, 'B'],
    [0x91, 'P1'], [0xA1, 'P2'], [0xB1, 'P3'], [0x81, 'SP'], [0x82, 'DPL'], [0x83, 'DPH'],
    [0x84, 'PCON'], [0x88, 'TCON'], [0x89, 'TMOD'], [0x8A, 'TL0'], [0x8B, 'TL1'], [0x8C, 'TH0'], [0x8D, 'TH1'],
    [0x98, 'SCON'], [0x99, 'SBUF'], [0xA8, 'IE'], [0xB8, 'IP'], [0xC8, 'T2CON'], [0xCA, 'RCAP2L'], [0xCB, 'RCAP2H'], [0xCC, 'TL2'], [0xCD, 'TH2'],
    // Common SFRs
    [0xE0, 'ACC'], [0xF0, 'B'], [0xD0, 'PSW'], [0x81, 'SP'], [0x82, 'DPL'], [0x83, 'DPH'],
    [0x87, 'PCON'], [0x88, 'TCON'], [0x89, 'TMOD'], [0x8A, 'TL0'], [0x8B, 'TL1'], [0x8C, 'TH0'], [0x8D, 'TH1'],
    [0x98, 'SCON'], [0x99, 'SBUF'], [0xA8, 'IE'], [0xB8, 'IP'], [0xC8, 'T2CON'], [0xCA, 'RCAP2L'], [0xCB, 'RCAP2H'], [0xCC, 'TL2'], [0xCD, 'TH2'],
    [0x80, 'P0'], [0x90, 'P1'], [0xA0, 'P2'], [0xB0, 'P3'],
  ]);
  
  public state: SimulatorState;

  constructor(code: string = '') {
    this.code = code || '';
    this.state = this.getInitialState();
    this.parseCode();
  }

  public reset(): void {
    this.state = this.getInitialState();
    this.pcHistory = []; // 重置PC历史记录
  }

  public updateCode(code: string): void {
    this.code = code || '';
    this.instructions = [];
    this.instructionMap.clear();
    this.labels.clear();
    this.pcHistory = []; // 重置PC历史记录
    this.state = this.getInitialState();
    this.parseCode();
  }

  private getInitialState(): SimulatorState {
    return {
      registers: {
        A: 0, B: 0, SP: 0x07, DPL: 0, DPH: 0,
        R0: 0, R1: 0, R2: 0, R3: 0, R4: 0, R5: 0, R6: 0, R7: 0,
      },
      ram: new Uint8Array(128),
      pc: 0,
      psw: { CY: false, AC: false, F0: false, RS1: false, RS0: false, OV: false, P: false },
      portValues: { P0: 0xFF, P1: 0xFF, P2: 0xFF, P3: 0xFF },
      currentLine: -1,
      memory: [],
      // 串口通信初始状态
      uart: {
        SCON: 0x00,
        SBUF: 0x00,
        TI: false,
        RI: false,
        transmitBuffer: '',
        receiveBuffer: '',
        baudRate: 9600,
        dataTransmitting: false,
      },
      // 定时器初始状态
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
        overflowCount1: 0,
      },
      // 中断初始状态
      interrupts: {
        IE: 0x00,
        IP: 0x00,
        EA: false,
        ET0: false,
        ET1: false,
        EX0: false,
        EX1: false,
        ES: false,
        pendingInterrupts: [],
      },
      // ADC初始状态
      adc: {
        channelSelect: 0,
        conversionActive: false,
        conversionComplete: true,
        lastResult: 0,
        inputVoltages: [0, 0, 0, 0, 0, 0, 0, 0],
        referenceVoltage: 5,
        conversionTime: 0,
      },
      // 蜂鸣器初始状态
      buzzer: {
        active: false,
        frequency: 0,
        dutyCycle: 50,
        outputPin: 'P2.1',
        soundPattern: 'continuous',
      },
      // 矩阵键盘初始状态
      keypad: {
        matrix: Array.from({ length: 4 }, () => Array(4).fill(false)),
        rowPins: ['P3.0', 'P3.1', 'P3.2', 'P3.3'],
        colPins: ['P2.0', 'P2.1', 'P2.2', 'P2.3'],
        lastKeyPressed: '',
        scanActive: false,
        debounceTime: 0,
      },
      // LCD初始状态
      lcd: {
        displayEnabled: false,
        cursorPosition: { row: 0, col: 0 },
        displayData: Array.from({ length: 2 }, () => Array(16).fill('')),
        backlight: true,
        controlPins: {
          RS: 'P0.0',
          EN: 'P0.1',
          RW: 'P0.2',
        },
        dataPins: ['P1.0', 'P1.1', 'P1.2', 'P1.3'],
        mode: '4bit',
        initialized: false,
      },
      // 步进电机初始状态
      stepperMotor: {
        currentStep: 0,
        direction: 'clockwise',
        speed: 0,
        controlPins: ['P2.0', 'P2.1', 'P2.2', 'P2.3'],
        stepPattern: [0b1000, 0b1100, 0b0100, 0b0110, 0b0010, 0b0011, 0b0001, 0b1001],
        totalSteps: 0,
        isRunning: false,
      },
      // PWM初始状态
      pwm: {
        channels: [
          { pin: 'P1.4', frequency: 0, dutyCycle: 0, enabled: false, currentLevel: false },
          { pin: 'P1.5', frequency: 0, dutyCycle: 0, enabled: false, currentLevel: false },
          { pin: 'P1.6', frequency: 0, dutyCycle: 0, enabled: false, currentLevel: false },
          { pin: 'P1.7', frequency: 0, dutyCycle: 0, enabled: false, currentLevel: false },
        ],
      },
      terminated: false,
    };
  }

  private parseCode(): void {
    if (!this.code) return;
    const lines = this.code.split('\n');
    let currentAddress = 0; // Track current memory address

    lines.forEach((line, index) => {
      const cleanedLine = line.replace(/;.*$/, '').trim(); // Remove comments and trim
      if (!cleanedLine) return;

      // Handle lines that contain only a label (e.g., "MAIN:")
      if (/^\w+:$/.test(cleanedLine)) {
        const soloLabel = cleanedLine.slice(0, -1); // Remove trailing ':'
        this.labels.set(soloLabel, currentAddress);
        return; // No instruction on this line
      }

      const match = cleanedLine.match(/^(\w+:)?\s*(\w+)\s*(.*)$/);
      if (!match) return;

      const [, label, mnemonic, operandsStr] = match;
      if (!mnemonic) return;
      
      const operands = operandsStr ? operandsStr.split(',').map(op => op.trim()).filter(Boolean) : [];

      const dirUpper = mnemonic.toUpperCase();
      if (dirUpper === 'ORG') {
        if (operands[0]) {
          currentAddress = parseInt(operands[0].replace(/H/i, ''), 16);
        }
        return; // ORG is a directive, not an instruction
      }

      // END directive marks end of source – but we still need to track it as an instruction
      if (dirUpper === 'END') {
        if (label) {
          this.labels.set(label.slice(0, -1), currentAddress);
        }
        
        const instruction = {
          mnemonic: 'END',
          operands: [],
          line: index,
          address: currentAddress,
        };
        this.instructions.push(instruction);
        this.instructionMap.set(currentAddress, instruction);
        
        // Add instruction text to memory array for UI display
        this.state.memory.push('END');
        
        currentAddress += 1; // END instruction takes 1 byte
        return;
      }

      if (label) {
        this.labels.set(label.slice(0, -1), currentAddress);
      }
      
      // Determine instruction length more accurately
      let instructionLength = 1; // Default to 1 byte (for single-byte instructions)

      if (['NOP', 'RET', 'RETI', 'ACALL', 'LCALL', 'AJMP', 'LJMP', 'SJMP', 'JMP', 'JZ', 'JNZ', 'JC', 'JNC', 'JB', 'JNB', 'JBC', 'DJNZ', 'CJNE', 'DA', 'SWAP', 'XCH', 'XCHD', 'ADD', 'ADDC', 'SUBB', 'ANL', 'ORL', 'XRL', 'CLR', 'CPL', 'RL', 'RLC', 'RR', 'RRC', 'INC', 'DEC', 'MUL', 'DIV', 'MOV', 'PUSH', 'POP', 'SETB'].includes(dirUpper)) {
        switch (dirUpper) {
          case 'ACALL':
            instructionLength = 2; // ACALL is a 2-byte instruction (opcode + 11-bit address)
            break;
          case 'LCALL':
          case 'LJMP':
            instructionLength = 3; // LCALL / LJMP are 3-byte instructions (opcode + 16-bit address)
            break;
          case 'AJMP':
          case 'SJMP':
          case 'JZ':
          case 'JNZ':
          case 'JC':
          case 'JNC':
          case 'JB':
          case 'JNB':
          case 'JBC':
          case 'DJNZ':
            instructionLength = 2; // 2-byte relative/absolute jump instructions
            break;
          case 'CJNE':
            instructionLength = 3; // CJNE is 3 bytes (operand, immediate, rel addr)
            break;
          case 'MOV':
            // MOV instruction length varies based on operands
            if (operands.length === 2 && operands[0] && operands[1]) {
              const dest = operands[0].toUpperCase();
              const src = operands[1].toUpperCase();

              if (src.startsWith('#')) { // MOV dest, #data
                if (dest === 'DPTR') {
                  instructionLength = 3; // MOV DPTR, #data16
                } else if (dest === 'A' || dest.match(/^R[0-7]$/) || dest.match(/^@R[01]$/)) {
                  instructionLength = 2; // MOV A/Rn/@Ri, #data8
                } else {
                  instructionLength = 3; // MOV direct, #data8 (including P0-P3)
                }
              } else if (dest.match(/^[0-9A-F]{2}H$/) || dest.match(/^P[0-3]$/)) {
                // Destination is direct address (incl. ports)
                if (src === 'A' || src.match(/^[0-9A-F]{2}H$/) || src.match(/^R[0-7]$/)) {
                  instructionLength = 2; // MOV direct, A/Rn or MOV A/direct
                } else {
                  instructionLength = 2; // default
                }
              } else {
                // All other variants default to 1-byte (e.g., MOV A, Rn)
                instructionLength = 1;
              }
            }
            break;
          case 'SETB':
          case 'CLR':
          case 'CPL':
            if (!operands[0]) break;
            const bitOperand = operands[0].toUpperCase();
            // Check for bit-addressable SFR bits and port pins
            if (bitOperand.match(/^P[0-3]\.\d$/i) || 
                bitOperand === 'CY' || 
                bitOperand === 'AC' || 
                bitOperand === 'F0' || 
                bitOperand === 'RS1' || 
                bitOperand === 'RS0' || 
                bitOperand === 'OV' || 
                bitOperand === 'P' ||
                bitOperand === 'TF1' || 
                bitOperand === 'TR1' || 
                bitOperand === 'TF0' || 
                bitOperand === 'TR0' ||
                bitOperand === 'IE1' || 
                bitOperand === 'IT1' || 
                bitOperand === 'IE0' || 
                bitOperand === 'IT0' ||
                bitOperand === 'EA' || 
                bitOperand === 'ET2' || 
                bitOperand === 'ES' || 
                bitOperand === 'ET1' ||
                bitOperand === 'EX1' || 
                bitOperand === 'ET0' || 
                bitOperand === 'EX0' ||
                bitOperand === 'RI' || 
                bitOperand === 'TI') {
              instructionLength = 1; // Bit addressable
            } else {
              instructionLength = 2; // Direct address
            }
            break;
          case 'DJNZ':
            // DJNZ reg, rel (2 bytes) or DJNZ direct, rel (3 bytes)
            instructionLength = operands[0] && operands[0].match(/^R[0-7]$/i) ? 2 : 3;
            break;
          case 'PUSH':
          case 'POP':
            instructionLength = 2; // PUSH direct / POP direct → 2 bytes
            break;
          default:
            instructionLength = 1; // Default for single-byte instructions
        }
      }

      const instruction = {
        mnemonic: mnemonic.toUpperCase(),
        operands,
        line: index,
        address: currentAddress,
      };
      this.instructions.push(instruction);
      this.instructionMap.set(currentAddress, instruction);
      
      // Add instruction text to memory array for UI display
      const instructionText = operands.length > 0 
        ? `${mnemonic.toUpperCase()} ${operands.join(', ')}`
        : mnemonic.toUpperCase();
      this.state.memory.push(instructionText);
      
      currentAddress += instructionLength;
    });
    // Set PC to the first instruction's address, or 0 if no instructions
    if (this.instructions.length > 0) {
      this.state.pc = this.instructions[0]?.address ?? 0;
    } else {
      this.state.pc = 0;
    }
  }

  public step(): SimulatorState {
    if (this.state.terminated) {
      return this.getState();
    }

    // 循环检测：记录PC历史
    this.pcHistory.push(this.state.pc);
    if (this.pcHistory.length > 20) {
      this.pcHistory.shift(); // 保持历史记录在合理范围内
    }

    // 简单循环检测：如果PC在最近几步中重复出现多次
    if (this.pcHistory.length >= 5) {
      const currentPC = this.state.pc;
      const recentOccurrences = this.pcHistory.filter(pc => pc === currentPC).length;
      if (recentOccurrences >= 3) {
        console.warn(`检测到循环，PC: ${currentPC.toString(16).toUpperCase()}H`);
        this.state.terminated = true;
        return this.getState();
      }
    }

    // Find the instruction at the current PC (optimized lookup)
    const instr = this.instructionMap.get(this.state.pc);

    if (!instr) {
        // 检查是否PC超出了有效范围
        const maxAddress = Math.max(...Array.from(this.instructionMap.keys()));
        if (this.state.pc > maxAddress) {
          this.state.terminated = true;
          console.log(`程序执行完成，PC: ${this.state.pc.toString(16).toUpperCase()}H`);
          return this.getState();
        }
        
        // 尝试查找最近的有效指令
        let nearestPC = this.state.pc;
        for (let offset = 1; offset <= 10; offset++) {
          if (this.instructionMap.has(this.state.pc + offset)) {
            nearestPC = this.state.pc + offset;
            break;
          }
          if (this.instructionMap.has(this.state.pc - offset)) {
            nearestPC = this.state.pc - offset;
            break;
          }
        }
        
        if (nearestPC !== this.state.pc && this.instructionMap.has(nearestPC)) {
          console.warn(`PC地址${this.state.pc.toString(16).toUpperCase()}H无指令，跳转到${nearestPC.toString(16).toUpperCase()}H`);
          this.state.pc = nearestPC;
          const nearestInstr = this.instructionMap.get(nearestPC);
          if (nearestInstr) {
            this.execute(nearestInstr);
            return this.getState();
          }
        }
        
        this.state.terminated = true;
        console.error(`No instruction found at PC: ${this.state.pc.toString(16).toUpperCase()}H`);
        return this.getState();
    }

    this.execute(instr);
    return this.getState();
  }

  /**
   * 运行程序，解析代码并执行
   * @param code 汇编代码
   * @returns Promise<SimulatorState> 执行后的状态
   */
  public async run(code: string): Promise<SimulatorState> {
    try {
      // 更新代码并重新解析
      this.updateCode(code);
      
      // 如果没有指令，返回初始状态
      if (this.instructions.length === 0) {
        return this.getState();
      }
      
      // 执行程序
      this.simulate();
      
      // 返回完整的状态
      return this.getState();
    } catch (error) {
      this.state.terminated = true;
      throw error;
    }
  }

  private execute(instr: Instruction): void {
    // Placeholder for execution logic
    // Removed console.log for performance - was logging every instruction
    
    switch (instr.mnemonic) {
      case 'MOV':
        this.executeMOV(instr.operands);
        break;
      case 'ACALL':
        this.executeACALL(instr.operands);
        break;
      case 'RET':
        this.executeRET();
        break;
      case 'DJNZ':
        this.executeDJNZ(instr.operands);
        break;
      case 'CJNE':
        this.executeCJNE(instr.operands);
        break;
      case 'RL':
        this.executeRL(instr.operands);
        break;
      case 'RR':
        this.executeRR(instr.operands);
        break;
      case 'SETB':
        this.executeSETB(instr.operands);
        break;
      case 'CLR':
        this.executeCLR(instr.operands);
        break;
      case 'CPL':
        this.executeCPL(instr.operands);
        break;
      case 'ADD':
        this.executeADD(instr.operands);
        break;
      case 'ADDC':
        this.executeADDC(instr.operands);
        break;
      case 'SUBB':
        this.executeSUBB(instr.operands);
        break;
      case 'DA':
        this.executeDA(instr.operands);
        break;
      case 'SWAP':
        this.executeSWAP(instr.operands);
        break;
      case 'XCH':
        this.executeXCH(instr.operands);
        break;
      case 'XCHD':
        this.executeXCHD(instr.operands);
        break;
      case 'RLC':
        this.executeRLC(instr.operands);
        break;
      case 'RRC':
        this.executeRRC(instr.operands);
        break;
      case 'ANL':
        this.executeANL(instr.operands);
        break;
      case 'ORL':
        this.executeORL(instr.operands);
        break;
      case 'XRL':
        this.executeXRL(instr.operands);
        break;
      case 'PUSH':
        this.executePUSH(instr.operands);
        break;
      case 'POP':
        this.executePOP(instr.operands);
        break;
      case 'MOVC':
        this.executeMOVC(instr.operands);
        break;
      case 'SJMP':
        this.executeSJMP(instr.operands);
        break;
      case 'LJMP':
        this.executeLJMP(instr.operands);
        break;
      case 'LCALL':
        this.executeLCALL(instr.operands);
        break;
      case 'AJMP':
        this.executeAJMP(instr.operands);
        break;
      case 'JMP':
        this.executeJMP(instr.operands);
        break;
      case 'JZ':
        this.executeJZ(instr.operands);
        break;
      case 'JNZ':
        this.executeJNZ(instr.operands);
        break;
      case 'JC':
        this.executeJC(instr.operands);
        break;
      case 'JNC':
        this.executeJNC(instr.operands);
        break;
      case 'JB':
        this.executeJB(instr.operands);
        break;
      case 'JNB':
        this.executeJNB(instr.operands);
        break;
      case 'INC':
        this.executeINC(instr.operands);
        break;
      case 'DEC':
        this.executeDEC(instr.operands);
        break;
      case 'MUL':
        this.executeMUL(instr.operands);
        break;
      case 'DIV':
        this.executeDIV(instr.operands);
        break;
      case 'END':
        this.executeEND();
        return; // END指令执行后立即返回，不递增PC
      case 'NOP':
        // NOP指令不做任何操作，只递增PC
        this.state.pc++;
        break;
      default:
        // For unknown instructions, just advance the PC
        this.state.pc++;
        break;
    }
  }

  private getValue(operand: string | undefined): number {
    if (!operand) return 0;
    
    // Immediate addressing
    if (operand.startsWith('#')) {
        return parseInt(operand.substring(1).replace(/H/i, ''), 16);
    }
    
    // Indirect addressing (@R0, @R1)
    if (operand.match(/^@R[01]$/i)) {
        const regName = operand.substring(1).toUpperCase();
        const address = this.state.registers[regName] || 0;
        return this.state.ram[address] || 0;
    }
    
    // Register addressing
    if (operand.toUpperCase() in this.state.registers) {
        return this.state.registers[operand.toUpperCase()] || 0;
    }
    
    // Special SFR names
    const operandUpper = operand.toUpperCase();
    switch (operandUpper) {
        case 'TMOD': return this.state.timers.TMOD;
        case 'TCON': return this.state.timers.TCON;
        case 'TH0': return this.state.timers.TH0;
        case 'TL0': return this.state.timers.TL0;
        case 'TH1': return this.state.timers.TH1;
        case 'TL1': return this.state.timers.TL1;
        case 'SCON': return this.state.uart.SCON;
        case 'SBUF': return this.state.uart.SBUF;
        case 'IE': return this.state.interrupts.IE;
        case 'IP': return this.state.interrupts.IP;
        case 'ACC': return this.state.registers.A;
        case 'PSW': {
            let psw = 0;
            if (this.state.psw.CY) psw |= 0x80;
            if (this.state.psw.AC) psw |= 0x40;
            if (this.state.psw.F0) psw |= 0x20;
            if (this.state.psw.RS1) psw |= 0x10;
            if (this.state.psw.RS0) psw |= 0x08;
            if (this.state.psw.OV) psw |= 0x04;
            if (this.state.psw.P) psw |= 0x01;
            return psw;
        }
    }
    
    // Direct addressing or SFR by address
    const address = parseInt(operand.replace(/H/i, ''), 16);
    if (!isNaN(address)) {
        const sfrName = this.sfrMap.get(address);
        if (sfrName) {
            if (sfrName.startsWith('P')) {
                return this.state.portValues[sfrName as keyof typeof this.state.portValues];
            } else {
                return this.state.registers[sfrName as keyof typeof this.state.registers] || 0;
            }
        } else if (address < 128) { // Internal RAM
            return this.state.ram[address] || 0;
        }
    }
    
    return 0;
  }

  private setValue(operand: string | undefined, value: number): void {
    if (!operand) return;
    value = value & 0xFF; // Ensure it's a byte
    
    // Indirect addressing (@R0, @R1)
    if (operand.match(/^@R[01]$/i)) {
        const regName = operand.substring(1).toUpperCase();
        const address = this.state.registers[regName] || 0;
        this.state.ram[address] = value;
        return;
    }
    
    // Register addressing
    if (operand.toUpperCase() in this.state.registers) {
        this.state.registers[operand.toUpperCase()] = value;
        return;
    }
    
    // Special SFR names
    const operandUpper = operand.toUpperCase();
    switch (operandUpper) {
        case 'TMOD': 
            this.state.timers.TMOD = value;
            return;
        case 'TCON': 
            this.state.timers.TCON = value;
            // Update individual timer control bits
            this.state.timers.TR0 = (value & 0x10) !== 0;
            this.state.timers.TR1 = (value & 0x40) !== 0;
            this.state.timers.TF0 = (value & 0x20) !== 0;
            this.state.timers.TF1 = (value & 0x80) !== 0;
            return;
        case 'TH0': 
            this.state.timers.TH0 = value;
            return;
        case 'TL0': 
            this.state.timers.TL0 = value;
            return;
        case 'TH1': 
            this.state.timers.TH1 = value;
            return;
        case 'TL1': 
            this.state.timers.TL1 = value;
            return;
        case 'SCON': 
            this.state.uart.SCON = value;
            // Update individual UART control bits
            this.state.uart.TI = (value & 0x02) !== 0;
            this.state.uart.RI = (value & 0x01) !== 0;
            return;
        case 'SBUF': 
            this.state.uart.SBUF = value;
            return;
        case 'IE': 
            this.state.interrupts.IE = value;
            // Update individual interrupt enable bits
            this.state.interrupts.EA = (value & 0x80) !== 0;
            this.state.interrupts.ES = (value & 0x10) !== 0;
            this.state.interrupts.ET1 = (value & 0x08) !== 0;
            this.state.interrupts.EX1 = (value & 0x04) !== 0;
            this.state.interrupts.ET0 = (value & 0x02) !== 0;
            this.state.interrupts.EX0 = (value & 0x01) !== 0;
            return;
        case 'IP': 
            this.state.interrupts.IP = value;
            return;
        case 'ACC': 
            this.state.registers.A = value;
            return;
        case 'PSW': {
            this.state.psw.CY = (value & 0x80) !== 0;
            this.state.psw.AC = (value & 0x40) !== 0;
            this.state.psw.F0 = (value & 0x20) !== 0;
            this.state.psw.RS1 = (value & 0x10) !== 0;
            this.state.psw.RS0 = (value & 0x08) !== 0;
            this.state.psw.OV = (value & 0x04) !== 0;
            this.state.psw.P = (value & 0x01) !== 0;
            return;
        }
    }
    
    // Port addressing (direct operand like P1)
    if (operandUpper.startsWith('P') && operand[1]) {
        const portNum = parseInt(operand[1], 10);
        if (portNum >= 0 && portNum <= 3) {
            this.state.portValues[`P${portNum}` as keyof typeof this.state.portValues] = value;
            return;
        }
    }
    
    // Direct addressing or SFR by address
    const address = parseInt(operand.replace(/H/i, ''), 16);
    if (!isNaN(address)) {
        const sfrName = this.sfrMap.get(address);
        if (sfrName) {
            if (sfrName.startsWith('P')) {
                this.state.portValues[sfrName as keyof typeof this.state.portValues] = value;
            } else {
                this.state.registers[sfrName as keyof typeof this.state.registers] = value;
            }
        } else if (address < 128) { // Internal RAM
            this.state.ram[address] = value;
        }
    }
  }

  private executeMOV(operands: string[]): void {
    if (operands.length !== 2) {
        this.state.pc++;
        return;
    }
    const dest = operands[0];
    const src = operands[1];
    if (!dest || !src) {
        this.state.pc++;
        return;
    }
    const value = this.getValue(src);
    this.setValue(dest, value);
    
    let instructionLength = 1;
    const isDestReg = dest.toUpperCase() === 'A' || dest.match(/^R[0-7]$/i) || dest.match(/^@R[01]$/i);
    const isDestDirect = dest.match(/^[0-9A-F]{2}H$/i) || dest.match(/^P[0-3]$/i);
    const isSrcDirect = src.match(/^[0-9A-F]{2}H$/i) || src.match(/^P[0-3]$/i);

    if (dest.toUpperCase() === 'DPTR' && src.startsWith('#')) {
      instructionLength = 3; // MOV DPTR, #data16
    } else if (src.startsWith('#')) {
      // Immediate to register/@Ri/A  -> 2 bytes, otherwise direct -> 3 bytes
      instructionLength = isDestReg ? 2 : 3;
    } else if (isDestDirect || isSrcDirect) {
      // Any operand is direct address/port register -> 2 bytes
      instructionLength = 2;
    }
    this.state.pc += instructionLength;
  }

  private executeACALL(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc++;
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 2;
      return;
    }
    const targetPC = this.labels.get(targetLabel);
    if (targetPC !== undefined) {
      this.pushToStack16(this.state.pc + 2); // Push return address (PC + 2 for ACALL)
      this.state.pc = targetPC;
    } else {
      // If label not found, advance PC by instruction length (2 bytes for ACALL)
      this.state.pc += 2;
    }
  }

  private executeRET(): void {
    const returnAddress = this.popFromStack16();
    this.state.pc = returnAddress;
  }

  private executeDJNZ(operands: string[]): void {
    if (operands.length !== 2) {
      this.state.pc++;
      return;
    }
    const operand = operands[0];
    const targetLabel = operands[1];
    if (!operand || !targetLabel) {
      this.state.pc += 2;
      return;
    }
    let value = this.getValue(operand);
    value = (value - 1) & 0xFF;
    this.setValue(operand, value);

    const instructionLength = (operand.toUpperCase() in this.state.registers) ? 2 : 3; // DJNZ reg, rel is 2 bytes; DJNZ direct, rel is 3 bytes

    if (value !== 0) {
      const targetPC = this.labels.get(targetLabel);
      if (targetPC !== undefined) {
        this.state.pc = targetPC;
      } else {
        this.state.pc += instructionLength; // Advance if label not found
      }
    } else {
      this.state.pc += instructionLength;
    }
  }

  private executeCJNE(operands: string[]): void {
    if (operands.length !== 3) {
      this.state.pc += 3; // CJNE is a 3-byte instruction
      return;
    }
    const op1 = operands[0];
    const op2 = operands[1];
    const targetLabel = operands[2];
    if (!op1 || !op2 || !targetLabel) {
      this.state.pc += 3;
      return;
    }

    const val1 = this.getValue(op1);
    const val2 = this.getValue(op2);

    if (val1 !== val2) {
      const targetPC = this.labels.get(targetLabel);
      if (targetPC !== undefined) {
        this.state.pc = targetPC;
      } else {
        this.state.pc += 3; // Advance if label not found
      }
    } else {
      this.state.pc += 3;
    }
  }

  private executeRL(operands: string[]): void {
    if (operands.length !== 1 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // RL is a 1-byte instruction
      return;
    }
    let value = this.state.registers.A;
    value = ((value << 1) | (value >> 7)) & 0xFF;
    this.state.registers.A = value;
    this.state.pc += 1; // RL is a 1-byte instruction
  }

  private executeRR(operands: string[]): void {
    if (operands.length !== 1 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // RR is a 1-byte instruction
      return;
    }
    let value = this.state.registers.A;
    value = ((value >> 1) | (value << 7)) & 0xFF;
    this.state.registers.A = value;
    this.state.pc += 1; // RR is a 1-byte instruction
  }

  private executeSETB(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 1; // SETB is a 1-byte instruction
      return;
    }
    const operand = operands[0];
    if (!operand) {
      this.state.pc += 1;
      return;
    }
    
    const operandUpper = operand.toUpperCase();
    
    // Handle special control bits
    switch (operandUpper) {
      case 'C':
      case 'CY':
        this.state.psw.CY = true;
        this.state.pc += 1;
        return;
      case 'TR0':
        this.state.timers.TR0 = true;
        this.state.timers.TCON |= 0x10; // Set TR0 bit in TCON
        this.state.pc += 1;
        return;
      case 'TR1':
        this.state.timers.TR1 = true;
        this.state.timers.TCON |= 0x40; // Set TR1 bit in TCON
        this.state.pc += 1;
        return;
      case 'TF0':
        this.state.timers.TF0 = true;
        this.state.timers.TCON |= 0x20; // Set TF0 bit in TCON
        this.state.pc += 1;
        return;
      case 'TF1':
        this.state.timers.TF1 = true;
        this.state.timers.TCON |= 0x80; // Set TF1 bit in TCON
        this.state.pc += 1;
        return;
      case 'TI':
        this.state.uart.TI = true;
        this.state.uart.SCON |= 0x02; // Set TI bit in SCON
        this.state.pc += 1;
        return;
      case 'RI':
        this.state.uart.RI = true;
        this.state.uart.SCON |= 0x01; // Set RI bit in SCON
        this.state.pc += 1;
        return;
      case 'EA':
        this.state.interrupts.EA = true;
        this.state.interrupts.IE |= 0x80; // Set EA bit in IE
        this.state.pc += 1;
        return;
      case 'ET0':
        this.state.interrupts.ET0 = true;
        this.state.interrupts.IE |= 0x02; // Set ET0 bit in IE
        this.state.pc += 1;
        return;
      case 'ET1':
        this.state.interrupts.ET1 = true;
        this.state.interrupts.IE |= 0x08; // Set ET1 bit in IE
        this.state.pc += 1;
        return;
      case 'EX0':
        this.state.interrupts.EX0 = true;
        this.state.interrupts.IE |= 0x01; // Set EX0 bit in IE
        this.state.pc += 1;
        return;
      case 'EX1':
        this.state.interrupts.EX1 = true;
        this.state.interrupts.IE |= 0x04; // Set EX1 bit in IE
        this.state.pc += 1;
        return;
      case 'ES':
        this.state.interrupts.ES = true;
        this.state.interrupts.IE |= 0x10; // Set ES bit in IE
        this.state.pc += 1;
        return;
    }
    
    // Handle port bit addressing (e.g., P1.0)
    if (operand.match(/^P[0-3]\.\d$/i)) {
      const [port, bit] = operand.toUpperCase().split('.');
      if (port && bit && port[1]) {
        const portNum = parseInt(port[1], 10);
        const bitNum = parseInt(bit, 10);
        if (portNum >= 0 && portNum <= 3 && bitNum >= 0 && bitNum <= 7) {
          this.state.portValues[`P${portNum}` as keyof typeof this.state.portValues] |= (1 << bitNum);
        }
      }
      this.state.pc += 2;
      return;
    }
    
    // Handle direct address bit
    const address = parseInt(operand.replace(/H/i, ''), 16);
    if (!isNaN(address) && address < 128 && this.state.ram[address] !== undefined) {
      // This is simplified, actual bit addressing is more complex
      this.state.ram[address] |= 0x01; // Just setting the LSB for now
      this.state.pc += 2;
      return;
    }
    
    // Default case
    this.state.pc += 1;
  }

  private executeCLR(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 1; // CLR is a 1-byte instruction
      return;
    }
    const operand = operands[0];
    if (!operand) {
      this.state.pc += 1;
      return;
    }
    
    const operandUpper = operand.toUpperCase();
    
    // Handle special control bits
    switch (operandUpper) {
      case 'C':
      case 'CY':
        this.state.psw.CY = false;
        this.state.pc += 1;
        return;
      case 'TR0':
        this.state.timers.TR0 = false;
        this.state.timers.TCON &= ~0x10; // Clear TR0 bit in TCON
        this.state.pc += 1;
        return;
      case 'TR1':
        this.state.timers.TR1 = false;
        this.state.timers.TCON &= ~0x40; // Clear TR1 bit in TCON
        this.state.pc += 1;
        return;
      case 'TF0':
        this.state.timers.TF0 = false;
        this.state.timers.TCON &= ~0x20; // Clear TF0 bit in TCON
        this.state.pc += 1;
        return;
      case 'TF1':
        this.state.timers.TF1 = false;
        this.state.timers.TCON &= ~0x80; // Clear TF1 bit in TCON
        this.state.pc += 1;
        return;
      case 'TI':
        this.state.uart.TI = false;
        this.state.uart.SCON &= ~0x02; // Clear TI bit in SCON
        this.state.pc += 1;
        return;
      case 'RI':
        this.state.uart.RI = false;
        this.state.uart.SCON &= ~0x01; // Clear RI bit in SCON
        this.state.pc += 1;
        return;
      case 'EA':
         this.state.interrupts.EA = false;
         this.state.interrupts.IE &= ~0x80; // Clear EA bit in IE
         this.state.pc += 1;
         return;
       case 'ET0':
         this.state.interrupts.ET0 = false;
         this.state.interrupts.IE &= ~0x02; // Clear ET0 bit in IE
         this.state.pc += 1;
         return;
       case 'ET1':
         this.state.interrupts.ET1 = false;
         this.state.interrupts.IE &= ~0x08; // Clear ET1 bit in IE
         this.state.pc += 1;
         return;
       case 'EX0':
         this.state.interrupts.EX0 = false;
         this.state.interrupts.IE &= ~0x01; // Clear EX0 bit in IE
         this.state.pc += 1;
         return;
       case 'EX1':
         this.state.interrupts.EX1 = false;
         this.state.interrupts.IE &= ~0x04; // Clear EX1 bit in IE
         this.state.pc += 1;
         return;
       case 'ES':
         this.state.interrupts.ES = false;
         this.state.interrupts.IE &= ~0x10; // Clear ES bit in IE
         this.state.pc += 1;
         return;
     }
    
    // Handle port bit addressing (e.g., P1.0)
    if (operand.match(/^P[0-3]\.\d$/i)) {
      const [port, bit] = operand.toUpperCase().split('.');
      if (port && bit && port[1]) {
        const portNum = parseInt(port[1], 10);
        const bitNum = parseInt(bit, 10);
        if (portNum >= 0 && portNum <= 3 && bitNum >= 0 && bitNum <= 7) {
          this.state.portValues[`P${portNum}` as keyof typeof this.state.portValues] &= ~(1 << bitNum);
        }
      }
      this.state.pc += 2;
      return;
    }
    
    // Handle direct address bit
    const address = parseInt(operand.replace(/H/i, ''), 16);
    if (!isNaN(address) && address < 128 && this.state.ram[address] !== undefined) {
      this.state.ram[address] &= ~0x01; // Just clearing the LSB for now
      this.state.pc += 2;
      return;
    }
    
    // Default case
    this.state.pc += 1;
  }

  private executeCPL(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 1; // CPL is a 1-byte instruction
      return;
    }
    const operand = operands[0];
    if (!operand) {
      this.state.pc += 1;
      return;
    }
    const operandUpper = operand.toUpperCase();
    if (operandUpper === 'C' || operandUpper === 'CY') {
      this.state.psw.CY = !this.state.psw.CY;
      this.state.pc += 1;
    } else if (operandUpper === 'A') {
      // Complement accumulator
      this.state.registers.A = (~this.state.registers.A) & 0xFF;
      this.state.pc += 1;
    } else if (operand.match(/^P[0-3]\.\d$/i)) {
      const [port, bit] = operand.toUpperCase().split('.');
      if (port && bit && port[1]) {
        const portNum = parseInt(port[1], 10);
        const bitNum = parseInt(bit, 10);
        if (portNum >= 0 && portNum <= 3 && bitNum >= 0 && bitNum <= 7) {
          this.state.portValues[`P${portNum}` as keyof typeof this.state.portValues] ^= (1 << bitNum);
        }
      }
      this.state.pc += 2;
    } else { // Direct address bit
      const address = parseInt(operand.replace(/H/i, ''), 16);
      if (!isNaN(address) && address < 128 && this.state.ram[address] !== undefined) {
        this.state.ram[address] ^= 0x01; // Just toggling the LSB for now
      }
      this.state.pc += 2;
    }
  }

  private executePUSH(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 2; // PUSH is a 2-byte instruction
      return;
    }
    const operand = operands[0];
    const value = this.getValue(operand);
    this.pushToStack(value);
    this.state.pc += 2; // PUSH is a 2-byte instruction
  }

  private executePOP(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 2; // POP is a 2-byte instruction
      return;
    }
    const operand = operands[0];
    const value = this.popFromStack();
    this.setValue(operand, value);
    this.state.pc += 2; // POP is a 2-byte instruction
  }

  private pushToStack(value: number): void {
    // For 8-bit values, just push the value
    this.state.registers.SP = (this.state.registers.SP + 1) & 0xFF;
    this.state.ram[this.state.registers.SP] = value & 0xFF;
  }

  private pushToStack16(value: number): void {
    // For 16-bit values (like return addresses), push low byte first, then high byte
    // Push low byte
    this.state.registers.SP = (this.state.registers.SP + 1) & 0xFF;
    this.state.ram[this.state.registers.SP] = value & 0xFF;
    // Push high byte
    this.state.registers.SP = (this.state.registers.SP + 1) & 0xFF;
    this.state.ram[this.state.registers.SP] = (value >> 8) & 0xFF;
  }

  private popFromStack(): number {
    const value = this.state.ram[this.state.registers.SP] || 0;
    this.state.registers.SP = (this.state.registers.SP - 1) & 0xFF; // Decrement SP, wrap around 256
    return value;
  }

  private popFromStack16(): number {
    // Pop high byte first
    const highByte = this.state.ram[this.state.registers.SP] || 0;
    this.state.registers.SP = (this.state.registers.SP - 1) & 0xFF;
    // Pop low byte
    const lowByte = this.state.ram[this.state.registers.SP] || 0;
    this.state.registers.SP = (this.state.registers.SP - 1) & 0xFF;
    return (highByte << 8) | lowByte;
  }

  private executeMOVC(operands: string[]): void {
    if (operands.length !== 2 || !operands[0] || !operands[1] || operands[0].toUpperCase() !== 'A' || !operands[1].toUpperCase().includes('DPTR')) {
      this.state.pc += 1; // MOVC is a 1-byte instruction
      return;
    }
    // Simplified MOVC A, @A+DPTR
    const address = (this.state.registers.A + ((this.state.registers.DPH << 8) | this.state.registers.DPL)) & 0xFFFF;
    // Assuming code memory is part of the instructions array for simplicity
    // In a real simulator, this would read from a separate code memory array
    const data = this.instructions.find(i => i.address === address)?.line; // Using line number as placeholder data
    if (data !== undefined) {
      this.state.registers.A = data & 0xFF;
    }
  }

  private executeSJMP(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 2; // SJMP is a 2-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 2;
      return;
    }
    const targetPC = this.labels.get(targetLabel);
    if (targetPC !== undefined) {
      this.state.pc = targetPC;
    } else {
      this.state.pc += 2; // SJMP is a 2-byte instruction
    }
  }

  private executeLJMP(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 3; // LJMP is a 3-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 3;
      return;
    }
    const targetPC = this.labels.get(targetLabel);
    if (targetPC !== undefined) {
      this.state.pc = targetPC;
    } else {
      this.state.pc += 3; // LJMP is a 3-byte instruction
    }
  }

  private executeINC(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 1; // INC is a 1-byte instruction
      return;
    }
    const operand = operands[0];
    let value = this.getValue(operand);
    value = (value + 1) & 0xFF;
    this.setValue(operand, value);
    this.state.pc += 1; // INC is a 1-byte instruction
  }

  private executeDEC(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 1; // DEC is a 1-byte instruction
      return;
    }
    const operand = operands[0];
    let value = this.getValue(operand);
    value = (value - 1) & 0xFF;
    this.setValue(operand, value);
    this.state.pc += 1; // DEC is a 1-byte instruction
  }

  private executeJMP(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 1; // JMP is a 1-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 1;
      return;
    }
    const targetPC = this.labels.get(targetLabel);
    if (targetPC !== undefined) {
      this.state.pc = targetPC;
    } else {
      this.state.pc += 1; // Advance if label not found
    }
  }

  private executeJZ(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 2; // JZ is a 2-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 2;
      return;
    }
    if (this.state.registers.A === 0) {
      const targetPC = this.labels.get(targetLabel);
      if (targetPC !== undefined) {
        this.state.pc = targetPC;
      } else {
        this.state.pc += 2; // Advance if label not found
      }
    } else {
      this.state.pc += 2;
    }
  }

  private executeJNZ(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 2; // JNZ is a 2-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 2;
      return;
    }
    if (this.state.registers.A !== 0) {
      const targetPC = this.labels.get(targetLabel);
      if (targetPC !== undefined) {
        this.state.pc = targetPC;
      } else {
        this.state.pc += 2; // Advance if label not found
      }
    } else {
      this.state.pc += 2;
    }
  }

  private executeJC(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 2; // JC is a 2-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 2;
      return;
    }
    if (this.state.psw.CY) {
      const targetPC = this.labels.get(targetLabel);
      if (targetPC !== undefined) {
        this.state.pc = targetPC;
      } else {
        this.state.pc += 2; // Advance if label not found
      }
    } else {
      this.state.pc += 2;
    }
  }

  private executeJNC(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 2; // JNC is a 2-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 2;
      return;
    }
    if (!this.state.psw.CY) {
      const targetPC = this.labels.get(targetLabel);
      if (targetPC !== undefined) {
        this.state.pc = targetPC;
      } else {
        this.state.pc += 2; // Advance if label not found
      }
    } else {
      this.state.pc += 2;
    }
  }

  private executeJB(operands: string[]): void {
    if (operands.length !== 2) {
      this.state.pc += 3; // JB is a 3-byte instruction
      return;
    }
    const bitOperand = operands[0];
    const targetLabel = operands[1];
    if (!bitOperand || !targetLabel) {
      this.state.pc += 3;
      return;
    }
    
    let bitValue = false;
    const bitOperandUpper = bitOperand.toUpperCase();
    
    // Handle special control bits
    switch (bitOperandUpper) {
      case 'CY':
      case 'C':
        bitValue = this.state.psw.CY;
        break;
      case 'TR0':
        bitValue = this.state.timers.TR0;
        break;
      case 'TR1':
        bitValue = this.state.timers.TR1;
        break;
      case 'TF0':
        bitValue = this.state.timers.TF0;
        break;
      case 'TF1':
        bitValue = this.state.timers.TF1;
        break;
      case 'TI':
        bitValue = this.state.uart.TI;
        break;
      case 'RI':
        bitValue = this.state.uart.RI;
        break;
      default:
        // Handle port bit addressing (e.g., P1.0)
        if (bitOperand.match(/^P[0-3]\.[0-7]$/i)) {
          const [port, bit] = bitOperand.toUpperCase().split('.');
          if (port && bit && port[1]) {
            const portNum = parseInt(port[1], 10);
            const bitNum = parseInt(bit, 10);
            if (portNum >= 0 && portNum <= 3 && bitNum >= 0 && bitNum <= 7) {
              const portValue = this.state.portValues[`P${portNum}` as keyof typeof this.state.portValues];
              bitValue = (portValue & (1 << bitNum)) !== 0;
            }
          }
        }
        break;
    }
    
    if (bitValue) {
      const targetPC = this.labels.get(targetLabel);
      if (targetPC !== undefined) {
        this.state.pc = targetPC;
      } else {
        this.state.pc += 3; // Advance if label not found
      }
    } else {
      this.state.pc += 3;
    }
  }

  private executeJNB(operands: string[]): void {
    if (operands.length !== 2) {
      this.state.pc += 3; // JNB is a 3-byte instruction
      return;
    }
    const bitOperand = operands[0];
    const targetLabel = operands[1];
    if (!bitOperand || !targetLabel) {
      this.state.pc += 3;
      return;
    }
    
    let bitValue = false;
    const bitOperandUpper = bitOperand.toUpperCase();
    
    // Handle special control bits
    switch (bitOperandUpper) {
      case 'CY':
      case 'C':
        bitValue = this.state.psw.CY;
        break;
      case 'TR0':
        bitValue = this.state.timers.TR0;
        break;
      case 'TR1':
        bitValue = this.state.timers.TR1;
        break;
      case 'TF0':
        bitValue = this.state.timers.TF0;
        break;
      case 'TF1':
        bitValue = this.state.timers.TF1;
        break;
      case 'TI':
        bitValue = this.state.uart.TI;
        break;
      case 'RI':
        bitValue = this.state.uart.RI;
        break;
      default:
        // Handle port bit addressing (e.g., P1.0)
        if (bitOperand.match(/^P[0-3]\.[0-7]$/i)) {
          const [port, bit] = bitOperand.toUpperCase().split('.');
          if (port && bit && port[1]) {
            const portNum = parseInt(port[1], 10);
            const bitNum = parseInt(bit, 10);
            if (portNum >= 0 && portNum <= 3 && bitNum >= 0 && bitNum <= 7) {
              const portValue = this.state.portValues[`P${portNum}` as keyof typeof this.state.portValues];
              bitValue = (portValue & (1 << bitNum)) !== 0;
            }
          }
        }
        break;
    }
    
    if (!bitValue) {
      const targetPC = this.labels.get(targetLabel);
      if (targetPC !== undefined) {
        this.state.pc = targetPC;
      } else {
        this.state.pc += 3; // Advance if label not found
      }
    } else {
      this.state.pc += 3;
    }
  }

  private executeANL(operands: string[]): void {
    if (operands.length !== 2) {
      this.state.pc += 2; // ANL is a 2-byte instruction
      return;
    }
    const dest = operands[0];
    const src = operands[1];
    const value1 = this.getValue(dest);
    const value2 = this.getValue(src);
    this.setValue(dest, value1 & value2);
    this.state.pc += 2; // ANL is a 2-byte instruction
  }

  private executeORL(operands: string[]): void {
    if (operands.length !== 2) {
      this.state.pc += 2; // ORL is a 2-byte instruction
      return;
    }
    const dest = operands[0];
    const src = operands[1];
    const value1 = this.getValue(dest);
    const value2 = this.getValue(src);
    this.setValue(dest, value1 | value2);
    this.state.pc += 2; // ORL is a 2-byte instruction
  }

  private executeXRL(operands: string[]): void {
    if (operands.length !== 2) {
      this.state.pc += 2; // XRL is a 2-byte instruction
      return;
    }
    const dest = operands[0];
    const src = operands[1];
    const value1 = this.getValue(dest);
    const value2 = this.getValue(src);
    this.setValue(dest, value1 ^ value2);
    this.state.pc += 2; // XRL is a 2-byte instruction
  }

  private executeRLC(operands: string[]): void {
    if (operands.length !== 1 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // RLC is a 1-byte instruction
      return;
    }
    let value = this.state.registers.A;
    let cy = this.state.psw.CY ? 1 : 0;
    this.state.psw.CY = (value & 0x80) !== 0; // Old bit 7 goes to CY
    value = ((value << 1) | cy) & 0xFF;
    this.state.registers.A = value;
    this.state.pc += 1; // RLC is a 1-byte instruction
  }

  private executeRRC(operands: string[]): void {
    if (operands.length !== 1 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // RRC is a 1-byte instruction
      return;
    }
    let value = this.state.registers.A;
    let cy = this.state.psw.CY ? 1 : 0;
    this.state.psw.CY = (value & 0x01) !== 0; // Old bit 0 goes to CY
    value = (cy << 7) | (value >> 1);
    this.state.registers.A = value;
    this.state.pc += 1; // RRC is a 1-byte instruction
  }

  private executeADD(operands: string[]): void {
    if (operands.length !== 2 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // ADD A, Rn or ADD A, direct
      return;
    }
    const srcValue = this.getValue(operands[1]);
    const result = this.state.registers.A + srcValue;
    this.state.psw.CY = result > 0xFF;
    this.state.psw.AC = ((this.state.registers.A & 0x0F) + (srcValue & 0x0F)) > 0x0F;
    this.state.psw.OV = ((this.state.registers.A ^ result) & (srcValue ^ result) & 0x80) !== 0;
    this.state.registers.A = result & 0xFF;
    this.state.pc += 1; // ADD A, Rn or ADD A, direct
  }

  private executeADDC(operands: string[]): void {
    if (operands.length !== 2 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // ADDC A, Rn or ADDC A, direct
      return;
    }
    const srcValue = this.getValue(operands[1]);
    const cy = this.state.psw.CY ? 1 : 0;
    const result = this.state.registers.A + srcValue + cy;
    this.state.psw.CY = result > 0xFF;
    this.state.psw.AC = ((this.state.registers.A & 0x0F) + (srcValue & 0x0F) + cy) > 0x0F;
    this.state.psw.OV = ((this.state.registers.A ^ result) & (srcValue ^ result) & 0x80) !== 0;
    this.state.registers.A = result & 0xFF;
    this.state.pc += 1; // ADDC A, Rn or ADDC A, direct
  }

  private executeSUBB(operands: string[]): void {
    if (operands.length !== 2 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // SUBB A, Rn or SUBB A, direct
      return;
    }
    const srcValue = this.getValue(operands[1]);
    const cy = this.state.psw.CY ? 1 : 0;
    const result = this.state.registers.A - srcValue - cy;
    this.state.psw.CY = result < 0;
    this.state.psw.AC = ((this.state.registers.A & 0x0F) - (srcValue & 0x0F) - cy) < 0;
    this.state.psw.OV = ((this.state.registers.A ^ result) & (~srcValue ^ result) & 0x80) !== 0;
    this.state.registers.A = result & 0xFF;
    this.state.pc += 1; // SUBB A, Rn or SUBB A, direct
  }

  private executeDA(operands: string[]): void {
    if (operands.length !== 0) {
      this.state.pc += 1; // DA is a 1-byte instruction
      return;
    }
    let a = this.state.registers.A;
    if ((a & 0x0F) > 9 || this.state.psw.AC) {
      a += 6;
    }
    if ((a & 0xF0) > 0x90 || this.state.psw.CY) {
      a += 0x60;
    }
    this.state.registers.A = a & 0xFF;
    this.state.pc += 1; // DA is a 1-byte instruction
  }

  private executeSWAP(operands: string[]): void {
    if (operands.length !== 1 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // SWAP is a 1-byte instruction
      return;
    }
    let a = this.state.registers.A;
    this.state.registers.A = ((a & 0x0F) << 4) | ((a & 0xF0) >> 4);
    this.state.pc += 1; // SWAP is a 1-byte instruction
  }

  private executeXCH(operands: string[]): void {
    if (operands.length !== 2 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // XCH is a 1-byte instruction (simplified)
      return;
    }
    const dest = operands[1];
    const valueA = this.state.registers.A;
    const valueDest = this.getValue(dest);
    this.state.registers.A = valueDest;
    this.setValue(dest, valueA);
    this.state.pc += 1; // XCH is a 1-byte instruction
  }

  private executeXCHD(operands: string[]): void {
    if (operands.length !== 2 || !operands[0] || operands[0].toUpperCase() !== 'A') {
      this.state.pc += 1; // XCHD is a 1-byte instruction (simplified)
      return;
    }
    const dest = operands[1];
    const valueA = this.state.registers.A;
    const valueDest = this.getValue(dest);

    this.state.registers.A = (valueA & 0xF0) | (valueDest & 0x0F);
    this.setValue(dest, (valueDest & 0xF0) | (valueA & 0x0F));
    this.state.pc += 1; // XCHD is a 1-byte instruction
  }

  private executeLCALL(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 3; // LCALL is a 3-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 3;
      return;
    }
    const targetPC = this.labels.get(targetLabel);
    if (targetPC !== undefined) {
      this.pushToStack16(this.state.pc + 3); // Push return address (PC + 3 for LCALL)
      this.state.pc = targetPC;
    } else {
      this.state.pc += 3; // Advance if label not found
    }
  }

  private executeAJMP(operands: string[]): void {
    if (operands.length !== 1) {
      this.state.pc += 2; // AJMP is a 2-byte instruction
      return;
    }
    const targetLabel = operands[0];
    if (!targetLabel) {
      this.state.pc += 2;
      return;
    }
    const targetPC = this.labels.get(targetLabel);
    if (targetPC !== undefined) {
      this.state.pc = targetPC;
    } else {
      this.state.pc += 2; // Advance if label not found
    }
  }

  private executeEND(): void {
    // END指令标记程序结束
    this.state.terminated = true;
  }

  private executeMUL(operands: string[]): void {
    if (operands.length !== 1 || !operands[0] || operands[0].toUpperCase() !== 'AB') {
      this.state.pc += 1; // MUL is a 1-byte instruction
      return;
    }
    const result = this.state.registers.A * this.state.registers.B;
    this.state.registers.A = result & 0xFF; // Low byte
    this.state.registers.B = (result >> 8) & 0xFF; // High byte
    this.state.psw.CY = false; // CY is always cleared
    this.state.psw.OV = result > 0xFF; // OV is set if result > 255
    this.state.pc += 1; // MUL is a 1-byte instruction
  }

  private executeDIV(operands: string[]): void {
    if (operands.length !== 1 || !operands[0] || operands[0].toUpperCase() !== 'AB') {
      this.state.pc += 1; // DIV is a 1-byte instruction
      return;
    }
    if (this.state.registers.B === 0) {
      // Division by zero
      this.state.psw.OV = true; // Set overflow flag
      this.state.psw.CY = false; // CY is cleared
      // A and B remain unchanged in case of division by zero
    } else {
      const quotient = Math.floor(this.state.registers.A / this.state.registers.B);
      const remainder = this.state.registers.A % this.state.registers.B;
      this.state.registers.A = quotient & 0xFF;
      this.state.registers.B = remainder & 0xFF;
      this.state.psw.OV = false; // Clear overflow flag
      this.state.psw.CY = false; // CY is always cleared
    }
    this.state.pc += 1; // DIV is a 1-byte instruction
  }

  public getState(): SimulatorState {
    // 返回当前状态的深拷贝，避免外部直接修改内部状态
    const snapshot = JSON.parse(JSON.stringify(this.state)) as SimulatorState;
    // 动态补齐 memory，以免因深拷贝缺失导致 undefined
    snapshot.memory = this.instructions.map(i => `${i.mnemonic} ${i.operands.join(' ')}`.trim());
    // 计算当前 PC 对应的源代码行号
    const currentInstr = this.instructions.find(i => i.address === this.state.pc);
    snapshot.currentLine = currentInstr ? currentInstr.line : -1;
    return snapshot;
  }



  /**
   * 全速执行程序，直到到达程序尾、出现 Terminate 标志或达到最大步数。
   * @param maxSteps   防御性限制，避免陷入死循环
   * @returns          执行完毕后整理的监控数据，供 UI 直接渲染
   */
  public simulate(maxSteps: number = 50000) {
    let steps = 0;
    const pcHistory: number[] = [];
    const loopDetectionWindow = 100; // 检测循环的窗口大小
    
    while (!this.state.terminated && steps < maxSteps) {
      // 检查当前PC是否有对应的指令
      if (!this.instructionMap.has(this.state.pc)) {
        // 如果PC超出了有效指令范围，程序应该终止
        const maxAddress = Math.max(...Array.from(this.instructionMap.keys()));
        if (this.state.pc > maxAddress || this.instructionMap.size === 0) {
          console.log(`程序执行完成，PC: ${this.state.pc.toString(16).toUpperCase()}H，总执行步数: ${steps}`);
          this.state.terminated = true;
          break;
        }
      }
      
      // 记录PC历史用于循环检测
      pcHistory.push(this.state.pc);
      if (pcHistory.length > loopDetectionWindow) {
        pcHistory.shift();
      }
      
      // 简单的循环检测：如果PC在短时间内重复出现多次
      if (steps > 10 && pcHistory.length >= 10) {
        const currentPC = this.state.pc;
        const recentOccurrences = pcHistory.filter(pc => pc === currentPC).length;
        if (recentOccurrences > 5) {
          console.warn(`检测到可能的无限循环，PC: ${currentPC.toString(16).toUpperCase()}H，总执行步数: ${steps}`);
          this.state.terminated = true;
          break;
        }
      }
      
      // 更快的循环检测：检测连续的相同PC值
      if (steps > 5 && pcHistory.length >= 3) {
        const lastThree = pcHistory.slice(-3);
        if (lastThree.every(pc => pc === this.state.pc)) {
          console.warn(`检测到简单无限循环，PC: ${this.state.pc.toString(16).toUpperCase()}H，总执行步数: ${steps}`);
          this.state.terminated = true;
          break;
        }
      }
      
      this.step();
      steps++;
      
      // 如果step()执行后程序被标记为终止，也应该退出循环
      if (this.state.terminated) {
        console.log(`程序遇到END指令或其他终止条件，总执行步数: ${steps}`);
        break;
      }
    }
    
    // 如果达到最大步数限制
    if (steps >= maxSteps) {
      console.warn(`程序执行达到最大步数限制 (${maxSteps})，可能存在死循环`);
      this.state.terminated = true;
    }

    // 将 P1 口的值转换成 LED 点亮模式（低电平点亮）
    const ledPattern = this.getLedPatternFromPort(this.state.portValues.P1);

    return {
      registers: { ...this.state.registers },
      portValues: {
        P0: '0x' + this.state.portValues.P0.toString(16).toUpperCase().padStart(2, '0'),
        P1: '0x' + this.state.portValues.P1.toString(16).toUpperCase().padStart(2, '0'),
        P2: '0x' + this.state.portValues.P2.toString(16).toUpperCase().padStart(2, '0'),
        P3: '0x' + this.state.portValues.P3.toString(16).toUpperCase().padStart(2, '0'),
      },
      leds: ledPattern,
      psw: { ...this.state.psw },
    };
  }

  // 根据 P1 端口值生成 LED 点亮布尔数组（低电平点亮）
  private getLedPatternFromPort(portValue: number): boolean[] {
    const pattern: boolean[] = [];
    for (let i = 0; i < 8; i++) {
      // 低电平(0) 表示灯亮
      pattern.push(((portValue >> i) & 1) === 0);
    }
    return pattern;
  }
}
