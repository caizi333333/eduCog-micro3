import { ExperimentData, ExperimentTemplateData } from '@/types/experiment';

/**
 * Experiment templates for quick creation based on existing experiments
 * These templates modify base experiments to create variations
 */
export const experimentTemplates: ExperimentTemplateData = [
  {
    id: 'template-led-advanced',
    name: '高级LED流水灯模板',
    description: '基于实验一的高级LED控制模板，增加了多种模式',
    baseExperiment: 'exp01',
    modifications: {
      objectives: [
        '掌握8051单片机复杂IO操作',
        '理解LED控制的多种模式实现',
        '学会使用P1口进行复杂输出控制',
        '掌握高级的延时程序设计',
        '学会模式切换和状态管理'
      ],
      code: `; 桂林航天工业学院 - 高级LED流水灯实验
; 功能: 多模式LED流水灯，支持按键切换模式
; 模式1: 单点左右流水  模式2: 奇偶交替  模式3: 中心扩散

ORG 0000H
LJMP MAIN

MAIN:
    MOV R2, #1          ; 模式选择变量，默认模式1
    
MODE_LOOP:
    ; 检查模式切换按键
    JNB P3.2, CHANGE_MODE
    
    ; 根据当前模式执行相应的LED控制
    MOV A, R2
    CJNE A, #1, CHECK_MODE2
    ACALL MODE1_SINGLE_FLOW
    SJMP MODE_LOOP
    
CHECK_MODE2:
    CJNE A, #2, CHECK_MODE3
    ACALL MODE2_ODD_EVEN
    SJMP MODE_LOOP
    
CHECK_MODE3:
    ACALL MODE3_CENTER_OUT
    SJMP MODE_LOOP

CHANGE_MODE:
    ACALL KEY_DELAY     ; 按键消抖
    INC R2
    MOV A, R2
    CJNE A, #4, MODE_LOOP
    MOV R2, #1          ; 模式循环
    SJMP MODE_LOOP

; 模式1: 单点流水灯
MODE1_SINGLE_FLOW:
    MOV P1, #0FEH       ; 点亮第一个LED
    ACALL DELAY
    MOV P1, #0FDH       ; 点亮第二个LED
    ACALL DELAY
    MOV P1, #0FBH
    ACALL DELAY
    MOV P1, #0F7H
    ACALL DELAY
    MOV P1, #0EFH
    ACALL DELAY
    MOV P1, #0DFH
    ACALL DELAY
    MOV P1, #0BFH
    ACALL DELAY
    MOV P1, #7FH
    ACALL DELAY
    RET

; 模式2: 奇偶交替闪烁
MODE2_ODD_EVEN:
    MOV P1, #0AAH       ; 奇数位LED亮
    ACALL DELAY
    MOV P1, #55H        ; 偶数位LED亮
    ACALL DELAY
    RET

; 模式3: 中心向外扩散
MODE3_CENTER_OUT:
    MOV P1, #0E7H       ; 中间两个LED
    ACALL DELAY
    MOV P1, #0C3H       ; 向外扩散
    ACALL DELAY
    MOV P1, #81H        ; 两端LED
    ACALL DELAY
    MOV P1, #00H        ; 全部点亮
    ACALL DELAY
    MOV P1, #0FFH       ; 全部熄灭
    ACALL DELAY
    RET

; 延时子程序
DELAY:
    PUSH ACC
    MOV R6, #100
D1:
    MOV R7, #200
D2:
    DJNZ R7, D2
    DJNZ R6, D1
    POP ACC
    RET

; 按键延时消抖
KEY_DELAY:
    PUSH ACC
    MOV R7, #50
KD_LOOP:
    MOV R0, #100
    DJNZ R0, $
    DJNZ R7, KD_LOOP
    POP ACC
    RET

END`,
      expectedResults: [
        '按键可以切换三种不同的LED显示模式',
        '模式1：LED依次点亮形成流水效果',
        '模式2：奇偶位LED交替闪烁',
        '模式3：LED从中心向两边扩散',
        '按键响应灵敏，模式切换正常'
      ],
      extensions: [
        '增加更多LED模式（呼吸灯、随机闪烁等）',
        '添加LED亮度控制',
        '实现可调节的切换速度',
        '添加模式指示LED'
      ]
    }
  },

  {
    id: 'template-timer-pwm',
    name: 'PWM波形生成模板',
    description: '基于定时器实验的PWM控制模板',
    baseExperiment: 'exp03',
    modifications: {
      objectives: [
        '掌握使用定时器生成PWM波形',
        '理解PWM的工作原理和占空比概念',
        '学会通过PWM控制LED亮度',
        '掌握可变占空比的编程实现'
      ],
      code: `; 桂林航天工业学院 - PWM波形生成实验
; 功能: 使用定时器T0生成PWM波形，控制LED亮度变化
; PWM频率: 1kHz, 占空比: 0%-100%可调

ORG 0000H
LJMP MAIN

ORG 000BH               ; 定时器T0中断向量
LJMP T0_INT

MAIN:
    ; 初始化定时器T0
    MOV TMOD, #02H      ; T0模式2，8位自动重装
    MOV TH0, #0F6H      ; 设置PWM频率为1kHz
    MOV TL0, #0F6H      ; 重装值
    SETB ET0            ; 允许T0中断
    SETB EA             ; 开总中断
    SETB TR0            ; 启动T0
    
    ; 初始化PWM参数
    MOV R0, #0          ; PWM计数器
    MOV R1, #50         ; 占空比 (0-100)
    MOV R2, #0          ; 亮度变化方向 (0:增加, 1:减少)
    
    ; 主循环 - 实现呼吸灯效果
MAIN_LOOP:
    ; 每100个PWM周期调整一次亮度
    MOV A, R3
    CJNE A, #100, MAIN_LOOP
    MOV R3, #0
    
    ; 调整占空比实现呼吸效果
    JB R2.0, DECREASE_DUTY
    
INCREASE_DUTY:
    INC R1
    MOV A, R1
    CJNE A, #100, MAIN_LOOP
    SETB R2.0           ; 切换到减少方向
    SJMP MAIN_LOOP
    
DECREASE_DUTY:
    DEC R1
    MOV A, R1
    JNZ MAIN_LOOP
    CLR R2.0            ; 切换到增加方向
    SJMP MAIN_LOOP

; 定时器T0中断服务程序 - PWM生成
T0_INT:
    PUSH ACC
    
    ; PWM计数器递增
    INC R0
    MOV A, R0
    CJNE A, #100, CHECK_DUTY
    MOV R0, #0          ; PWM周期结束，重置计数器
    INC R3              ; 亮度调整计数器
    
CHECK_DUTY:
    ; 比较当前计数与占空比
    CLR C
    MOV A, R0
    SUBB A, R1          ; A = R0 - R1
    JC SET_HIGH         ; 如果 R0 < R1，输出高电平
    
SET_LOW:
    CLR P1.0            ; 输出低电平
    SJMP PWM_EXIT
    
SET_HIGH:
    SETB P1.0           ; 输出高电平
    
PWM_EXIT:
    POP ACC
    RETI

END`,
      expectedResults: [
        'LED呈现平滑的呼吸灯效果',
        'PWM波形频率稳定在1kHz',
        '占空比在0%-100%范围内连续变化',
        'LED亮度变化平滑，无明显闪烁'
      ]
    }
  },

  {
    id: 'template-interrupt-priority',
    name: '中断优先级管理模板',
    description: '基于中断系统的多中断优先级处理模板',
    baseExperiment: 'exp06',
    modifications: {
      objectives: [
        '理解中断优先级的设置和管理',
        '掌握多个中断源的协调处理',
        '学会中断嵌套的编程实现',
        '理解高优先级中断对低优先级中断的抢占'
      ],
      code: `; 桂林航天工业学院 - 多中断优先级管理实验
; 功能: 演示不同优先级中断的处理和嵌套
; INT0: 高优先级 (紧急停止)
; T0: 低优先级 (LED闪烁)

ORG 0000H
LJMP MAIN

ORG 0003H               ; 外部中断0向量 (高优先级)
LJMP INT0_ISR

ORG 000BH               ; 定时器0向量 (低优先级)
LJMP T0_ISR

MAIN:
    ; 设置中断优先级
    MOV IP, #01H        ; 设置INT0为高优先级
    
    ; 配置外部中断0
    SETB IT0            ; 下降沿触发
    SETB EX0            ; 允许外部中断0
    
    ; 配置定时器T0
    MOV TMOD, #01H      ; T0模式1
    MOV TH0, #3CH       ; 50ms定时
    MOV TL0, #0B0H
    SETB ET0            ; 允许T0中断
    SETB TR0            ; 启动T0
    
    ; 开总中断
    SETB EA
    
    ; 初始化变量
    MOV R0, #0          ; LED状态
    MOV R1, #0          ; 紧急停止标志
    
    ; 主程序循环
MAIN_LOOP:
    JB R1.0, EMERGENCY_STOP
    ; 正常运行指示
    CPL P2.0            ; 系统运行指示灯
    ACALL LONG_DELAY
    SJMP MAIN_LOOP
    
EMERGENCY_STOP:
    ; 紧急停止状态
    CLR P1              ; 关闭所有LED
    SETB P2.1           ; 点亮紧急停止指示灯
    SJMP EMERGENCY_STOP

; 外部中断0服务程序 (高优先级 - 紧急停止)
INT0_ISR:
    PUSH ACC
    PUSH PSW
    
    ; 设置紧急停止标志
    SETB R1.0
    
    ; 停止所有定时器
    CLR TR0
    
    ; 立即关闭所有输出
    CLR P1
    
    ; 紧急处理完成
    POP PSW
    POP ACC
    RETI

; 定时器T0中断服务程序 (低优先级 - LED控制)
T0_ISR:
    PUSH ACC
    PUSH PSW
    
    ; 检查是否处于紧急停止状态
    JB R1.0, T0_EXIT
    
    ; 重装定时器初值
    MOV TH0, #3CH
    MOV TL0, #0B0H
    
    ; LED流水灯控制
    MOV A, R0
    CJNE A, #0, CHECK1
    MOV P1, #0FEH
    INC R0
    SJMP T0_EXIT
    
CHECK1:
    CJNE A, #1, CHECK2
    MOV P1, #0FDH
    INC R0
    SJMP T0_EXIT
    
CHECK2:
    CJNE A, #2, CHECK3
    MOV P1, #0FBH
    INC R0
    SJMP T0_EXIT
    
CHECK3:
    MOV P1, #0F7H
    MOV R0, #0
    
T0_EXIT:
    POP PSW
    POP ACC
    RETI

; 长延时子程序
LONG_DELAY:
    PUSH ACC
    MOV R6, #200
LD1:
    MOV R7, #250
LD2:
    DJNZ R7, LD2
    DJNZ R6, LD1
    POP ACC
    RET

END`,
      expectedResults: [
        '正常情况下LED呈现流水灯效果',
        '系统运行指示灯正常闪烁',
        '按下INT0按键时立即停止所有LED',
        '紧急停止指示灯点亮',
        '高优先级中断能打断低优先级中断'
      ]
    }
  }
];

/**
 * Get experiment template by ID
 */
export const getExperimentTemplate = (id: string) => {
  return experimentTemplates.find(template => template.id === id);
};

/**
 * Get all available experiment template names
 */
export const getExperimentTemplateNames = () => {
  return experimentTemplates.map(template => ({
    id: template.id,
    name: template.name,
    description: template.description
  }));
};

/**
 * Apply template modifications to a base experiment
 */
export const applyTemplate = (baseExperiment: any, template: any) => {
  return {
    ...baseExperiment,
    id: `${baseExperiment.id}-${template.id}`,
    title: `${baseExperiment.title} (${template.name})`,
    ...template.modifications
  };
};

export default experimentTemplates;