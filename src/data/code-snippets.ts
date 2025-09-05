import { CodeSnippet, CodeSnippetData } from '@/types/experiment';

/**
 * Code snippets for course chapters
 * Extracted from inline data in main page component
 */
export const codeSnippets = {
  ch2: `ORG 0000H
; 直接地址访问: 将数据存入通用RAM区的 40H 和 41H 单元
MOV 40H, #55H  ; 将立即数 55H 存入 RAM 的 40H 单元
MOV 41H, #0AAH ; 将立即数 AAH 存入 RAM 的 41H 单元

; 间接地址访问: 通过寄存器 R0 作指针
MOV R0, #40H   ; R0 指向 40H 地址
MOV A, @R0     ; 将 R0 所指向单元的内容 (55H) 移入累加器 A
  
SJMP $         ; 无限循环
END`,
  
  ch3: `ORG 0000H
LOOP:
  MOV P1, #0FFH ; P1口输出高电平，熄灭所有LED（假设共阴极）
  ACALL DELAY   ; 调用延时
  MOV P1, #00H  ; P1口输出低电平，点亮所有LED
  ACALL DELAY   ; 调用延时
  SJMP LOOP

; 简单的软件延时子程序
DELAY:
  MOV R6, #200
D1:
  MOV R7, #250
  DJNZ R7, $  ; 此处循环，消耗时间
  DJNZ R6, D1
  RET

END`,

  ch4: `ORG 0000H     ; 程序起始地址
MOV A, #25H   ; 立即寻址: 将立即数 25H 载入累加器 A
MOV R0, #34H  ; 立即寻址: 将立即数 34H 载入寄存器 R0
ADD A, R0     ; 寄存器寻址: 将累加器 A 和寄存器 R0 的内容相加，结果存回 A
              ; A 结果为 59H
HERE: SJMP HERE ; 无限循环，停在此处
END           ; 程序结束`,

  ch5: `; 目标: 使用定时器0，模式1，生成1ms的定时中断
; 假设晶振频率为12MHz, 机器周期为1us (12MHz / 12)
; 1ms = 1000us, 所以需要计数1000次.
; 16位定时器最大值为65536.
; 定时器初值 = 65536 - 1000 = 64536
; 64536 的十六进制为 FC18H. TH0 = FCH, TL0 = 18H.
;
; 注：有些计算用65535，区别在于溢出后从0开始还是1开始计数
; 此处用65536更常见。
; 为了代码简洁，这里用一个近似值。
;
TIMER0_INIT:
    MOV TMOD, #01H ; 设置定时器0为模式1（16位），门控位GATE=0
    MOV TH0, #0FCH ; 加载1ms定时初值的高8位
    MOV TL0, #18H  ; 加载1ms定时初值的低8位
    SETB ET0       ; 允许定时器0中断 (在IE寄存器中)
    SETB EA        ; 开启总中断 (在IE寄存器中)
    SETB TR0       ; 启动定时器0 (在TCON寄存器中)
    RET`,

  ch6: `ORG 0000H
LJMP MAIN      ; 程序开始，跳转到主程序

ORG 0003H      ; 外部中断0的中断向量地址
LJMP EX0_ISR   ; 跳转到中断服务程序

MAIN:
  MOV P1, #0FFH  ; 初始化P1口
  SETB IT0     ; 设置 INT0 为下降沿触发 (在TCON寄存器中)
  SETB EX0     ; 允许外部中断0 (在IE寄存器中)
  SETB EA      ; 开启总中断 (在IE寄存器中)
IDLE:
  SJMP IDLE    ; 主程序在此无限循环，等待中断发生

EX0_ISR:
  CPL P1.0     ; 在中断服务程序中，切换 P1.0 引脚状态
  RETI         ; 中断返回指令，从中断中返回

END`,

  ch7: `; 假设 P2 控制位选, P0 控制段选
; DISPLAY_DATA 内存区存放4个要显示的数字 (0-9)
; SEG_TABLE 是 0-9 的共阴极7段码表
SCAN_LOOP:
    MOV R0, #OFFSET DISPLAY_DATA ; 指向显示数据缓冲区
    MOV P2, #11111110B      ; 位选码, P2.0=0, 选中第一位
    
    MOV R1, #4              ; 4位数码管
SCAN_DIGIT:
    MOV A, @R0              ; 读取要显示的数字
    MOV DPTR, #SEG_TABLE
    MOVC A, @A+DPTR         ; 查表获取段码
    MOV P0, A               ; 输出段码
    
    ACALL DELAY_MS          ; 短暂延时 (e.g. 1ms)
    MOV P0, #0FFH           ; 消隐，防止切换时留下鬼影
    
    INC R0                  ; 指向下一个数据
    MOV A, P2
    RL A                    ; 循环左移位选码 (FEH → FDH → FBH → F7H)
    MOV P2, A
    DJNZ R1, SCAN_DIGIT     ; 扫描下一位
    SJMP SCAN_LOOP          ; 循环扫描
DELAY_MS:
    ; ... 一个约1毫秒的延时子程序 ...
    RET
SEG_TABLE: DB 3FH, 06H, 5BH, 4FH, 66H, 6DH, 7DH, 07H, 7FH, 6FH`,

  ch8: `; 假设ADC0804数据线接P1, 控制线接P3
ADC_DATA EQU P1
ADC_RD   EQU P3.7
ADC_WR   EQU P3.6
ADC_INTR EQU P3.2

MAIN:
    MOV ADC_DATA, #0FFH ; 将P1口设置为输入
    SETB ADC_INTR      ; 将P3.2设置为输入
LOOP:
    ACALL START_CONVERSION
WAIT:
    JNB ADC_INTR, WAIT ; 等待转换完成 (查询INTR是否变低)
    ACALL READ_ADC     ; 读取结果到A寄存器
    ; ... 此处可以处理A中的数字结果, 例如送到P0口显示 ...
    MOV P0, A
    SJMP LOOP

; 启动一次ADC转换
START_CONVERSION:
    CLR ADC_WR      ; WR下降沿
    NOP
    SETB ADC_WR     ; WR上升沿, 启动转换
    RET

; 读取ADC转换结果
READ_ADC:
    CLR ADC_RD      ; RD = 0, 使能数据总线输出
    MOV A, ADC_DATA ; 从P1读取数据
    SETB ADC_RD     ; RD = 1, 禁止数据输出
    RET`,

  ch9: `; 初始化串行口为 9600 波特率 (11.0592MHz 晶振)
INIT_SERIAL:
    MOV TMOD, #20H  ; 定时器1, 模式2 (8位自动重装)
    MOV SCON, #50H  ; 串行口模式1(8位数据,波特率可变), 允许接收(REN=1)
    MOV TH1, #0FDH  ; 9600 波特率的初值
    SETB TR1        ; 启动定时器1
    CLR TI          ; 清除发送中断标志，准备发送
    RET

; 发送一个字节 (在 A 寄存器中)
SEND_CHAR:
    MOV SBUF, A     ; 将数据载入发送缓冲器，硬件自动开始发送
WAIT_TI:
    JNB TI, WAIT_TI ; 查询发送中断标志TI，等待其置1 (表示发送完成)
    CLR TI          ; 软件清除发送中断标志，为下一次发送做准备
    RET`
} as const;

/**
 * Structured code snippet data for reusability and organization
 */
export const structuredCodeSnippets: CodeSnippetData = [
  {
    id: 'ch2-memory-access',
    title: '内存访问方式演示',
    description: '展示直接寻址和间接寻址访问8051内部RAM的方法',
    language: 'assembly',
    category: '存储器操作',
    difficulty: 'basic',
    code: codeSnippets.ch2,
    explanation: [
      '直接寻址: MOV 40H, #55H 直接指定内存地址40H',
      '间接寻址: MOV A, @R0 通过寄存器R0指向的地址读取数据',
      '这种方式展示了8051两种基本的内存访问模式'
    ],
    relatedExperiments: ['exp01'],
    tags: ['寻址方式', '内存访问', 'RAM操作']
  },
  
  {
    id: 'ch3-led-control',
    title: 'LED闪烁控制',
    description: 'P1口控制LED闪烁的基础程序',
    language: 'assembly',
    category: 'I/O控制',
    difficulty: 'basic',
    code: codeSnippets.ch3,
    explanation: [
      'P1口输出高电平(0FFH)熄灭LED，输出低电平(00H)点亮LED',
      '使用ACALL指令调用延时子程序',
      'DJNZ指令实现嵌套循环延时',
      '这是最基础的I/O控制和延时编程示例'
    ],
    relatedExperiments: ['exp01', 'exp02'],
    tags: ['LED控制', 'I/O端口', '延时程序', '循环']
  },

  {
    id: 'ch4-addressing-modes',
    title: '寻址方式演示',
    description: '展示立即寻址和寄存器寻址的使用',
    language: 'assembly',
    category: '指令系统',
    difficulty: 'basic',
    code: codeSnippets.ch4,
    explanation: [
      'MOV A, #25H 使用立即寻址，将立即数25H放入累加器',
      'MOV R0, #34H 将立即数34H放入寄存器R0',
      'ADD A, R0 使用寄存器寻址，将A和R0的内容相加',
      '演示了数据传送和算术运算的基本操作'
    ],
    relatedExperiments: ['exp01'],
    tags: ['寻址方式', '立即寻址', '寄存器寻址', '算术运算']
  },

  {
    id: 'ch5-timer-interrupt',
    title: '定时器中断初始化',
    description: '定时器0模式1产生1ms中断的配置程序',
    language: 'assembly',
    category: '定时器应用',
    difficulty: 'intermediate',
    code: codeSnippets.ch5,
    explanation: [
      '12MHz晶振下，机器周期为1μs',
      '1ms需要1000个机器周期',
      '16位定时器初值 = 65536 - 1000 = 64536 (FC18H)',
      'TMOD设置为01H表示定时器0工作在模式1',
      'IE寄存器的ET0和EA位开启定时器中断和总中断'
    ],
    relatedExperiments: ['exp03'],
    tags: ['定时器', '中断配置', '定时计算', 'TMOD', 'IE寄存器']
  },

  {
    id: 'ch6-external-interrupt',
    title: '外部中断0程序',
    description: '外部中断0的配置和中断服务程序',
    language: 'assembly',
    category: '中断系统',
    difficulty: 'intermediate',
    code: codeSnippets.ch6,
    explanation: [
      'ORG 0003H定义外部中断0的中断向量地址',
      'IT0位设置为下降沿触发方式',
      'EX0位允许外部中断0，EA位开启总中断',
      '中断服务程序中执行CPL P1.0切换P1.0状态',
      'RETI指令实现中断返回'
    ],
    relatedExperiments: ['exp05'],
    tags: ['外部中断', '中断向量', 'TCON寄存器', 'IE寄存器', 'RETI']
  },

  {
    id: 'ch7-led-scanning',
    title: '数码管动态扫描',
    description: '4位数码管的动态扫描显示程序',
    language: 'assembly',
    category: '显示控制',
    difficulty: 'intermediate',
    code: codeSnippets.ch7,
    explanation: [
      'P2口控制位选，P0口控制段选',
      '通过循环左移P2实现位选切换',
      'MOVC指令查表获取7段码',
      '消隐操作防止显示"鬼影"',
      'DJNZ指令控制扫描循环'
    ],
    relatedExperiments: ['exp04'],
    tags: ['数码管', '动态扫描', '查表程序', '位选', '段选']
  },

  {
    id: 'ch8-adc-interface',
    title: 'ADC0804接口程序',
    description: '与ADC0804模数转换器的接口控制程序',
    language: 'assembly',
    category: '模数转换',
    difficulty: 'intermediate',
    code: codeSnippets.ch8,
    explanation: [
      'WR引脚负脉冲启动ADC转换',
      'INTR引脚查询转换完成状态',
      'RD引脚控制数据总线的读取使能',
      '典型的查询方式ADC控制流程',
      '转换结果通过P1口读取'
    ],
    relatedExperiments: [],
    tags: ['ADC0804', '模数转换', '接口编程', '查询方式']
  },

  {
    id: 'ch9-uart-communication',
    title: 'UART串行通信',
    description: '串行口初始化和字符发送程序',
    language: 'assembly',
    category: '串行通信',
    difficulty: 'intermediate',
    code: codeSnippets.ch9,
    explanation: [
      '定时器1模式2产生波特率',
      '11.0592MHz晶振，TH1=0FDH产生9600波特率',
      'SCON设置为50H表示模式1，允许接收',
      'TI标志位指示发送完成',
      'SBUF寄存器是发送和接收缓冲器'
    ],
    relatedExperiments: ['exp09'],
    tags: ['串行通信', 'UART', '波特率', 'SCON', 'SBUF']
  }
];

/**
 * Get code snippet by chapter
 */
export const getCodeSnippetByChapter = (chapter: keyof typeof codeSnippets) => {
  return codeSnippets[chapter];
};

/**
 * Get structured code snippet by ID
 */
export const getStructuredCodeSnippet = (id: string) => {
  return structuredCodeSnippets.find(snippet => snippet.id === id);
};

/**
 * Get code snippets by category
 */
export const getCodeSnippetsByCategory = (category: string) => {
  return structuredCodeSnippets.filter(snippet => snippet.category === category);
};

/**
 * Get code snippets by difficulty
 */
export const getCodeSnippetsByDifficulty = (difficulty: 'basic' | 'intermediate' | 'advanced') => {
  return structuredCodeSnippets.filter(snippet => snippet.difficulty === difficulty);
};

export default codeSnippets;