import React from 'react';
import { CourseData } from '@/types/course';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { 
  Lightbulb, 
  Siren, 
  Share2, 
  FlaskConical, 
  Zap, 
  Globe,
  Copy 
} from 'lucide-react';

// Helper components that would be imported in the actual page
const KeywordLink = ({ nodeId, children }: { nodeId: string; children: React.ReactNode }) => (
  <span className="text-primary font-semibold hover:underline cursor-pointer" data-node-id={nodeId}>
    {children}
  </span>
);

const EnrichmentCard = ({ icon, title, children }: { 
  icon: React.ReactNode; 
  title: string; 
  children: React.ReactNode; 
}) => (
  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 my-4">
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <h4 className="font-semibold text-blue-800">{title}</h4>
    </div>
    <div className="text-blue-700">{children}</div>
  </div>
);

// Mock function for copy handler - would be properly implemented in actual usage
const handleCopy = (code: string, e: React.MouseEvent) => {
  e.preventDefault();
  navigator.clipboard.writeText(code);
};

/**
 * Course chapters data extracted from main page inline content
 * Contains complete chapter information including JSX content
 */
export const courseChaptersData: CourseData = [
  {
    id: "item-1",
    title: "第 1 章：绪论",
    estimatedTime: "约 15 分钟",
    goals: {
      knowledge: [
        '了解单片机的特点及发展概况',
        '掌握单片机的定义和基本组成',
        '熟悉常用单片机系列产品',
        '理解单片机的应用领域和应用方式'
      ],
      skills: [
        '能够区分微处理器、微型机和单片机的概念',
        '能够描述单片机的冯·诺依曼结构',
        '能够列举单片机在各领域的典型应用'
      ],
      ideology: '通过学习单片机的发展历程，了解国内外微控制器技术发展趋势，增强民族自豪感和科技创新意识，培养学生的工程素养和责任担当在"卡脖子"技术突围中的重要战略意义，激发学生的科技报国情怀。'
    },
    content: (
      <>
        <p>
          <KeywordLink nodeId="mcu">单片机（Microcontroller Unit, MCU）</KeywordLink>可以被想象成电子世界里的"瑞士军刀"。它是一块小小的芯片，却集成了计算机的核心部件：<KeywordLink nodeId="cpu">中央处理器（CPU）</KeywordLink>、<KeywordLink nodeId="memory">内存（RAM 和 ROM）</KeywordLink>、<KeywordLink nodeId="timers">定时器</KeywordLink>、<KeywordLink nodeId="io">I/O 端口</KeywordLink>等，构成了一个完整的微型计算机系统。与需要众多外部芯片辅助才能工作的通用微处理器（MPU）不同，MCU天生就是为了"控制"而生，专为各种嵌入式应用量身打造，追求的是高可靠性、低功耗和高性价比。
        </p>
        <p>
          MCU 的核心魅力在于其"麻雀虽小，五脏俱全"的高度集成化。这种一体化设计极大地简化了硬件电路，缩小了产品体积，降低了功耗，并提升了系统的稳定性。从家里的洗衣机、微波炉，到汽车的引擎控制系统，再到工厂里的机器人手臂，MCU的身影无处不在，是现代电子设备的幕后英雄。
        </p>
        <div className="rounded-lg bg-background/50 my-6">
          <div className="flex items-center justify-between px-4 py-2 border-b">
              <h3 className="text-sm font-semibold text-primary">关键组件</h3>
          </div>
          <ul className="list-disc list-inside p-4 font-code text-sm">
            <li><strong>CPU (中央处理器):</strong> 微控制器的大脑，负责执行指令和处理数据。8051 使用的是一个8位的CISC（复杂指令集计算机）CPU。</li>
            <li><strong>RAM (随机存取存储器):</strong> 用于存储程序运行时的变量、临时数据和堆栈。掉电后数据会丢失。</li>
            <li><strong>ROM/Flash (只读存储器):</strong> 用于存储程序代码和固定数据。其内容在掉电后不会丢失。</li>
            <li><strong>I/O 端口 (输入/输出端口):</strong> 与外部世界（如传感器、执行器、显示器）交互的接口。</li>
            <li><strong>定时器/计数器:</strong> 用于产生精确的时间延迟、生成特定波形或对外部事件进行计数。</li>
            <li><strong>中断系统:</strong> 允许微控制器响应外部或内部发生的紧急事件，暂停当前任务，转而处理该事件，处理完毕后再返回原任务。</li>
            <li><strong>串行端口 (UART):</strong> 用于与其他设备（如计算机、其他微控制器）进行串行通信。</li>
          </ul>
        </div>
        <p>
          学习微控制器编程，其本质就是学习如何通过代码，像指挥家一样去调动和协调这些片上的硬件资源（外设），让它们精准地协同工作，最终实现千变万化的控制任务。这就像是学习一门能与硬件直接对话的语言。
        </p>
         <EnrichmentCard icon={<Lightbulb className="w-5 h-5" />} title="真实世界案例：智能家居的心脏">
            <p>我们日常使用的智能灯泡、智能插座，其核心往往就是一个小小的微控制器。</p>
            <ul className="list-disc list-inside mt-2 space-y-1 pl-4">
                <li><strong>控制核心:</strong> MCU负责接收来自手机App或语音助手的指令（如通过Wi-Fi或蓝牙模块）。</li>
                <li><strong>执行任务:</strong> 它精确控制LED驱动电路以实现调光、调色，或控制继电器来开关插座电源。</li>
                <li><strong>状态上报:</strong> MCU还会将设备当前的状态（开关、亮度）反馈给App。</li>
                <li><strong>核心价值:</strong> 这一切复杂的逻辑都由一个低成本、高效率的MCU完成，是智能家居得以普及的关键。</li>
            </ul>
        </EnrichmentCard>
         <div className="mt-6 flex justify-end">
            <Button asChild variant="outline" size="sm">
                <Link href="/knowledge-graph?chapter=ch1">
                    <Share2 className="mr-2 h-4 w-4" />
                    在知识图谱中探索
                </Link>
            </Button>
        </div>
      </>
    ),
    highlights: {
      keyPoints: [
        <>MCU (微控制器) 是一个集成了<KeywordLink nodeId="cpu">CPU</KeywordLink>、<KeywordLink nodeId="memory">存储器</KeywordLink>和多种<KeywordLink nodeId="io">I/O外设</KeywordLink>于一体的单片微型计算机。</>,
        <>8051是一款经典的8位微控制器，采用<KeywordLink nodeId="harvard">哈佛结构</KeywordLink>，拥有独立的程序和数据存储空间。</>,
      ],
      difficultPoints: [
        <>深入理解"集成"的概念：它不仅是物理上的堆砌，更是功能上的协同。例如，<KeywordLink nodeId="timers">定时器</KeywordLink>的溢出可以自动触发<KeywordLink nodeId="interrupts">中断</KeywordLink>，无需CPU干预，这就是集成带来的高效。</>,
        <>区分MCU与MPU：MCU是自给自足的"系统"，自带RAM/ROM，强调控制；MPU是高性能"大脑"，需外挂RAM/ROM等芯片组成系统，强调计算。</>,
      ],
      commonMistakes: [
        <>将微控制器（MCU）与中央处理器（CPU）混为一谈。CPU只是MCU的一个核心组成部分。</>,
        <>认为所有微控制器的存储结构都和PC一样。8051的哈佛结构是其重要特点。</>,
      ],
      examPoints: [
        <>MCU的基本组成部分有哪些？（CPU、RAM、ROM、I/O口、定时器、中断系统等）</>,
        <>哈佛结构与冯·诺依曼结构的主要区别是什么？（程序与数据总线是否分离）</>,
      ],
    },
  },
  
  {
    id: "item-2",
    title: "第 2 章：8051 存储器结构",
    estimatedTime: "约 20 分钟",
    goals: {
      knowledge: ['理解哈佛结构与冯诺依曼结构的区别', '掌握8051内部RAM的区域划分和功能', '了解特殊功能寄存器(SFR)的作用'],
      skills: ['能够编写代码访问内部RAM的不同区域', '能够根据地址判断存储器类型（RAM/SFR）'],
      ideology: '结合国家"东数西算"工程，探讨数据存储在国家战略安全、数字经济发展中的基础性地位，强调安全、可靠的存储技术的重要性。'
    },
    content: (
      <>
        <p>
          8051 在架构上的一大特色是采用了<KeywordLink nodeId="harvard">哈佛结构</KeywordLink>。你可以把它想象成拥有两条独立的专用高速公路：一条专用于运输指令（从程序存储器到CPU），另一条专用于存取数据（在数据存储器和CPU之间）。这使得CPU可以同时进行取指令和读写数据两项操作，大大提升了工作效率。与之相对的是冯·诺依曼结构，它只有一条公路，指令和数据需要排队共享，效率稍逊一筹。
        </p>
        <p>
          <strong><KeywordLink nodeId="program_mem">程序存储器 (Program Memory, ROM)</KeywordLink>:</strong> 这里是存放用户程序代码的"图书馆"，指令被永久保存在这里。标准的 8051 内部有 4KB 的 ROM。当程序体积超过内部 ROM 容量时，可以通过将 EA (External Access) 引脚接地来访问外部 ROM，最大可扩展至 64KB。
        </p>
        <p>
          <strong><KeywordLink nodeId="data_mem">数据存储器 (Data Memory, RAM)</KeywordLink>:</strong> 这是存放程序运行时变量和临时数据的地方，就像是MCU的"草稿纸"，掉电后内容会丢失。它分为内部RAM和外部RAM。对于8051来说，<KeywordLink nodeId="internal_ram">内部 RAM</KeywordLink> 空间非常宝贵，标准型号只有128字节（00H - 7FH），但这寸土寸金的空间被精心划分为三个功能区：
        </p>
        <ol className="list-decimal list-inside ml-4 my-2">
            <li><strong><KeywordLink nodeId="register_banks">工作寄存器区 (00H - 1FH, 32字节)</KeywordLink>:</strong> 这是CPU最常用的"工具箱"，分为4个寄存器组（Bank 0-3），每组8个寄存器（R0-R7）。通过程序状态字（PSW）中的RS1和RS0位来选择当前使用哪个工具箱。</li>
            <li><strong><KeywordLink nodeId="bit_addr_ram">可位寻址区 (20H - 2FH, 16字节)</KeywordLink>:</strong> 这是MCU的"开关面板"，这16个字节（共128位）中的每一位都可以被单独置1或清0，非常适合用于存放布尔标志位。</li>
            <li><strong><KeywordLink nodeId="general_ram">通用 RAM 区 (30H - 7FH, 80字节)</KeywordLink>:</strong> 这是可自由使用的"储物间"，可用作普通的数据存储和堆栈空间。</li>
        </ol>
        <p>
          <strong><KeywordLink nodeId="sfr">特殊功能寄存器 (Special Function Registers, SFR)</KeywordLink>:</strong> 如果说MCU是一个功能强大的设备，那么SFR就是它的"控制面板"。这些寄存器专门用来配置和控制I/O口、定时器、串口等各种外设的工作状态。它们在物理上不属于通用RAM，但为了方便访问，被映射到了内部RAM的高128字节地址空间 (80H - FFH)。操作它们就像是按下控制面板上的各种开关和旋钮。
        </p>
        <div className="rounded-lg bg-background/50 my-6">
          <div className="flex items-center justify-between px-4 py-2 border-b">
              <h3 className="text-sm font-semibold text-primary">汇编代码示例：访问内部RAM</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => handleCopy(`ORG 0000H
; 直接地址访问: 将数据存入通用RAM区的 40H 和 41H 单元
MOV 40H, #55H  ; 将立即数 55H 存入 RAM 的 40H 单元
MOV 41H, #0AAH ; 将立即数 AAH 存入 RAM 的 41H 单元

; 间接地址访问: 通过寄存器 R0 作指针
MOV R0, #40H   ; R0 指向 40H 地址
MOV A, @R0     ; 将 R0 所指向单元的内容 (55H) 移入累加器 A
  
SJMP $         ; 无限循环
END`, e)}>
                  <Copy className="h-4 w-4"/>
                  <span className="sr-only">复制代码</span>
              </Button>
          </div>
          <pre className="font-code text-sm p-4 overflow-x-auto">
            <code className="language-asm">
{`ORG 0000H
; 直接地址访问: 将数据存入通用RAM区的 40H 和 41H 单元
MOV 40H, #55H  ; 将立即数 55H 存入 RAM 的 40H 单元
MOV 41H, #0AAH ; 将立即数 AAH 存入 RAM 的 41H 单元

; 间接地址访问: 通过寄存器 R0 作指针
MOV R0, #40H   ; R0 指向 40H 地址
MOV A, @R0     ; 将 R0 所指向单元的内容 (55H) 移入累加器 A
  
SJMP $         ; 无限循环
END`}
            </code>
          </pre>
        </div>
        <EnrichmentCard icon={<Siren className="w-5 h-5" />} title="Mini-Project 构想：堆栈溢出警报器">
            <p>挑战自己，编写一个程序来直观地理解堆栈（Stack）的工作方式和"溢出"的危险。</p>
            <ul className="list-disc list-inside mt-2 space-y-1 pl-4">
                <li><strong>核心思路:</strong> 程序的关键部分不断执行`PUSH`指令，将数据压入堆栈，同时监控堆栈指针`SP`的值。</li>
                <li><strong>实现方法:</strong> 在主循环中，每次循环都`PUSH`一个寄存器（如A）。在循环之后，检查`SP`的值是否超过了预设的安全边界（例如 `7FH`）。</li>
                <li><strong>触发警报:</strong> 如果`SP`超过边界，就点亮一个连接在P1口的"警报"LED灯。</li>
                <li><strong>学习价值:</strong> 这个实验能让你深刻理解堆栈的增长方向、SP指针的作用，以及为何滥用递归或函数调用会导致灾难性的"堆栈溢出"错误。</li>
            </ul>
        </EnrichmentCard>
         <div className="mt-6 flex justify-end">
            <Button asChild variant="outline" size="sm">
                <Link href="/knowledge-graph?chapter=ch2">
                    <Share2 className="mr-2 h-4 w-4" />
                    在知识图谱中探索
                </Link>
            </Button>
        </div>
      </>
    ),
    highlights: {
      keyPoints: [
        <>程序存储器（ROM）和数据存储器（RAM）地址空间独立，这是<KeywordLink nodeId="harvard">哈佛结构</KeywordLink>的核心。</>,
        <>内部RAM分为三个区域：<KeywordLink nodeId="register_banks">工作寄存器区</KeywordLink>、<KeywordLink nodeId="bit_addr_ram">可位寻址区</KeywordLink>和通用RAM区。</>,
        <><KeywordLink nodeId="sfr">SFR (特殊功能寄存器)</KeywordLink>用于控制外设，地址映射在内部RAM的高128字节。</>,
      ],
      difficultPoints: [
        <>高区地址二义性：内部RAM高128字节(80H-FFH)与<KeywordLink nodeId="sfr">SFR</KeywordLink>地址空间重叠。必须牢记：使用<KeywordLink nodeId="direct_addr">直接寻址</KeywordLink>（如 `MOV A, 80H`）访问的是SFR（P0口），而使用<KeywordLink nodeId="indirect_addr">间接寻址</KeywordLink>（如 `MOV R0, #80H; MOV A, @R0`）访问的是通用RAM。</>,
        <>堆栈操作的本质：堆栈指针SP永远指向"下一个可用的空位置"。`PUSH`操作是先将SP加一，再存入数据；`POP`操作是先取出数据，再将SP减一。</>,
      ],
      commonMistakes: [
        <>立即数与地址混淆：忘记立即数前的'#'号。`MOV A, #30H` 是将数值 30H 放入 A，而`MOV A, 30H`是将内部 RAM 30H 地址单元的内容放入 A。</>,
        <>高区RAM寻址错误：试图用 `MOV 81H, #55H` 向RAM的81H单元写数据，这实际上会错误地写入<KeywordLink nodeId="sfr">SFR</KeywordLink>（这里是SP堆栈指针），可能导致程序崩溃。必须用间接寻址。</>,
      ],
      examPoints: [
        <>8051内部RAM的三个区域及其地址范围和功能。</>,
        <>什么是SFR？它有什么作用？</>,
        <>数据指针<KeywordLink nodeId="dptr">DPTR</KeywordLink>是多少位的寄存器？（16位），它由哪两个8位SFR组成？（DPH和DPL）</>,
      ],
    },
  },

  
  {
    id: "item-3",
    title: "第 3 章：I/O 端口编程",
    estimatedTime: "约 15 分钟",
    goals: {
      knowledge: ['掌握8051四个I/O端口（P0-P3）的特性和区别', '理解"准双向口"和"漏极开路"的概念', '了解P3口的第二功能'],
      skills: ['能够编写代码实现对I/O口的读写操作', '能够正确连接外部上拉电阻以使用P0口', '能够通过编程点亮LED、读取按键状态'],
      ideology: 'I/O端口是连接数字世界与物理世界的桥梁。以此为引，探讨"一带一路"中的"数字丝绸之路"建设，理解信息基础设施互联互通对构建人类命运共同体的重大意义。'
    },
    content: (
      <>
        <p>
          如果说CPU是微控制器的大脑，那么四个8位的并行 <KeywordLink nodeId="io">I/O 端口</KeywordLink>（P0, P1, P2, P3）就是它的"感官和四肢"。它们是微控制器与外部世界（如按键、LED、传感器）进行信息交换和物理交互的桥梁，共提供了32个引脚。
        </p>
        <p>
          除了P1口，其他端口都身兼数职，拥有第二功能。在作为通用I/O口使用时，P1、P2、P3口都是**准双向口**，内部自带一个弱上拉电阻。这意味着，当你想从外部读取信号（作输入）时，必须先向该端口写入'1'，以"松开"内部的控制，让外部信号能够主导引脚的电平。
        </p>
        <ul className="list-disc list-inside space-y-2 my-2">
            <li><strong><KeywordLink nodeId="p0">P0 口 (地址 80H)</KeywordLink>:</strong> 这是一个"性格开放"的漏极开路口。用作通用I/O时，它需要外接上拉电阻才能可靠地输出高电平。它的主要第二职业是作为地址/数据复用总线，在访问外部存储器时非常繁忙。</li>
            <li><strong><KeywordLink nodeId="p1">P1 口 (地址 90H)</KeywordLink>:</strong> 这是最"单纯"的一个端口，是一个纯粹的8位准双向I/O口，没有其他第二功能。非常适合用于简单的开关控制和信号读取任务。</li>
            <li><strong><KeywordLink nodeId="p2">P2 口 (地址 A0H)</KeywordLink>:</strong> 性格与P1类似，但有第二功能：在访问大容量外部存储器时，它负责提供高8位的地址信息(A8-A15)。</li>
            <li><strong><KeywordLink nodeId="p3">P3 口 (地址 B0H)</KeywordLink>:</strong> 这是最"多才多艺"的端口。它的每个引脚都有一个重要的第二功能，是串行通信 (RXD, TXD)、外部中断 (INT0, INT1)、定时器脉冲输入 (T0, T1) 等关键任务的指定端口。</li>
        </ul>
        <div className="rounded-lg bg-background/50 my-6">
          <div className="flex items-center justify-between px-4 py-2 border-b">
              <h3 className="text-sm font-semibold text-primary">汇编代码示例：使P1口的LED闪烁</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => handleCopy(`ORG 0000H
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

END`, e)}>
                  <Copy className="h-4 w-4"/>
                  <span className="sr-only">复制代码</span>
              </Button>
          </div>
          <pre className="font-code text-sm p-4 overflow-x-auto">
            <code className="language-asm">
{`ORG 0000H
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

END`}
            </code>
          </pre>
        </div>
        <p>
          记住一个关键原则：对端口进行写操作时，是改变端口锁存器的值；进行读操作时，是读取引脚的实际电平状态。读引脚前，先对该位写'1'，是确保输入功能正常的标准做法。
        </p>
        <EnrichmentCard icon={<FlaskConical className="w-5 h-5" />} title="Mini-Project 构想：交通信号灯">
            <p>这是一个经典的I/O应用项目，非常适合练习端口操作和延时编程。</p>
            <ul className="list-disc list-inside mt-2 space-y-1 pl-4">
                <li><strong>硬件连接:</strong> 将三个LED（红、黄、绿）分别连接到P1口的三个不同引脚，如P1.0, P1.1, P1.2。</li>
                <li><strong>逻辑流程:</strong> 编写一个主循环，按照"绿灯亮 → 绿灯闪烁 → 黄灯亮 → 红灯亮"的顺序来控制三个LED。</li>
                <li><strong>精髓所在:</strong> 你需要为不同的亮灯和闪烁阶段编写精确的延时子程序。</li>
                <li><strong>学习价值:</strong> 完美地练习了对I/O口的位操作、循环编程和软件延时，是许多复杂时序控制系统的基础。</li>
            </ul>
        </EnrichmentCard>
         <div className="mt-6 flex justify-end">
            <Button asChild variant="outline" size="sm">
                <Link href="/knowledge-graph?chapter=ch3">
                    <Share2 className="mr-2 h-4 w-4" />
                    在知识图谱中探索
                </Link>
            </Button>
        </div>
      </>
    ),
    highlights: {
      keyPoints: [
        <>四个8位I/O端口（<KeywordLink nodeId="p0">P0</KeywordLink>, <KeywordLink nodeId="p1">P1</KeywordLink>, <KeywordLink nodeId="p2">P2</KeywordLink>, <KeywordLink nodeId="p3">P3</KeywordLink>）是MCU与外部世界交互的接口。</>,
        <>P0口是漏极开路，用作输出时需外接上拉电阻才能输出高电平。</>,
        <>P1, P2, P3是准双向口，内部有弱上拉，作输入时需先对该位写1。</>,
      ],
      difficultPoints: [
        <>"读-修改-写"操作的潜在问题：对端口的部分位进行操作时（如`SETB P1.0`），CPU会先读整个P1口，修改第0位后再整个写回。如果此时P1.1引脚被外部电路拉低，这个低电平会被读回并最终被"固化"，导致P1.1意外变为低电平输出。这是准双向口的一个固有缺陷。</>,
      ],
      commonMistakes: [
        <>使用P0口作通用I/O时，忘记外接上拉电阻，导致无法输出高电平。</>,
        <>将P1/P2/P3口用作输入时，忘记先向该端口位写入'1'，导致读到错误的低电平。</>,
      ],
      examPoints: [
        <>P0, P1, P2, P3四个端口的结构特性和主要区别。</>,
        <>P3口各引脚的第二功能？（P3.0:RXD, P3.1:TXD, P3.2:INT0, P3.3:INT1, P3.4:T0, P3.5:T1, P3.6:WR, P3.7:RD）</>,
      ],
    },
  },

  // Continue with remaining chapters...
  {
    id: "item-4",
    title: "第 4 章：8051 汇编语言基础",
    estimatedTime: "约 30 分钟",
    goals: {
      knowledge: ['理解汇编语言的作用和基本格式', '掌握五种核心寻址方式（立即、直接、寄存器、间接、变址）', '熟悉常用伪指令（ORG, END, DB）的用法'],
      skills: ['能够阅读简单的汇编代码', '能够使用MOV, ADD等基本指令编写简单的数据操作程序', '能够使用DJNZ指令构建循环'],
      ideology: '学习汇编语言需要极致的严谨和对细节的精确把控。以此培养学生的"工匠精神"，理解在核心技术领域精益求精、追求卓越的时代价值。'
    },
    content: (
      <>
         <p>
           <KeywordLink nodeId="assembly">汇编语言</KeywordLink>是CPU能直接理解的机器指令的文本表示，是硬件的"母语"。虽然C语言等高级语言更易于编写和维护，但学习汇编能让你深入微控制器的内心，理解每一条指令如何影响硬件，从而在性能和代码体积要求极致的场景下写出最精炼高效的代码。
        </p>
        <p>
            指令的核心在于如何找到它要操作的数据，这就是<strong><KeywordLink nodeId="addressing_modes">寻址方式</KeywordLink></strong>。8051提供了多种灵活的寻址方式，就像给了你不同的方法去获取一个东西：
        </p>
         <div className="rounded-lg bg-background/50 my-6">
          <div className="flex items-center justify-between px-4 py-2 border-b">
              <h3 className="text-sm font-semibold text-primary">寻址方式示例</h3>
          </div>
          <ul className="list-disc list-inside p-4 font-code text-sm">
            <li><strong><KeywordLink nodeId="immediate_addr">立即寻址</KeywordLink>:</strong> "我直接给你钱"，操作数就跟在指令后面。 e.g., <code className="language-asm">MOV A, #30H</code></li>
            <li><strong><KeywordLink nodeId="direct_addr">直接寻址</KeywordLink>:</strong> "钱在XX号信箱里"，指令里直接给出了数据所在的内存地址。 e.g., <code className="language-asm">MOV A, 30H</code></li>
            <li><strong><KeywordLink nodeId="register_addr">寄存器寻址</KeywordLink>:</strong> "钱在你的左边口袋（R0）里"，数据就在指定的寄存器中。 e.g., <code className="language-asm">MOV A, R0</code></li>
            <li><strong><KeywordLink nodeId="indirect_addr">寄存器间接寻址</KeywordLink>:</strong> "存放钱的信箱号码写在了你的左手心（R0）里"，数据地址存储在R0或R1寄存器中。 e.g., <code className="language-asm">MOV A, @R0</code></li>
            <li><strong>变址寻址:</strong> "去书架（DPTR）上第A本书里找"，常用于查表。 e.g., <code className="language-asm">MOVC A, @A+DPTR</code></li>
          </ul>
        </div>
        <div className="rounded-lg bg-background/50 my-6">
          <div className="flex items-center justify-between px-4 py-2 border-b">
              <h3 className="text-sm font-semibold text-primary">代码示例：汇编实现加法</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => handleCopy(`ORG 0000H     ; 程序起始地址
MOV A, #25H   ; 立即寻址: 将立即数 25H 载入累加器 A
MOV R0, #34H  ; 立即寻址: 将立即数 34H 载入寄存器 R0
ADD A, R0     ; 寄存器寻址: 将累加器 A 和寄存器 R0 的内容相加，结果存回 A
              ; A 结果为 59H
HERE: SJMP HERE ; 无限循环，停在此处
END           ; 程序结束`, e)}>
                  <Copy className="h-4 w-4"/>
                  <span className="sr-only">复制代码</span>
              </Button>
          </div>
          <pre className="font-code text-sm p-4 overflow-x-auto">
            <code className="language-asm">
{`ORG 0000H     ; 程序起始地址
MOV A, #25H   ; 立即寻址: 将立即数 25H 载入累加器 A
MOV R0, #34H  ; 立即寻址: 将立即数 34H 载入寄存器 R0
ADD A, R0     ; 寄存器寻址: 将累加器 A 和寄存器 R0 的内容相加，结果存回 A
              ; A 结果为 59H
HERE: SJMP HERE ; 无限循环，停在此处
END           ; 程序结束`}
            </code>
          </pre>
        </div>
        <p>
            在汇编中，`MOV` 是最基本的数据搬运工。`#` 符号是立即数的标志，千万不能漏掉。`ORG` 和 `END` 这种被称为伪指令，它们不被CPU执行，而是给汇编器看的"注释"，用于指导编译过程。
        </p>
        <EnrichmentCard icon={<Zap className="w-5 h-5" />} title="真实世界案例：高性能引导加载程序 (Bootloader)">
            <p>虽然现代嵌入式开发多用C语言，但在对性能和体积要求极为苛刻的场景，汇编语言仍是王者，最典型的就是Bootloader。</p>
            <ul className="list-disc list-inside mt-2 space-y-1 pl-4">
                <li><strong>极致速度:</strong> Bootloader是设备上电后运行的第一段代码，它的任务是快速初始化最基本的硬件（如时钟、内存），然后加载主应用程序。这个过程必须快，汇编能实现最直接的硬件控制，无任何额外开销。</li>
                <li><strong>极致体积:</strong> Bootloader通常存放在一个容量很小的专用Flash区域，代码必须极度精简。汇编指令与机器码一一对应，能让开发者对每一个字节都了如指掌。</li>
                <li><strong>学习价值:</strong> 理解汇编的重要性，不在于用它写整个项目，而在于拥有在关键时刻深入底层、榨干硬件性能的"杀手锏"能力。</li>
            </ul>
        </EnrichmentCard>
         <div className="mt-6 flex justify-end">
            <Button asChild variant="outline" size="sm">
                <Link href="/knowledge-graph?chapter=ch4">
                    <Share2 className="mr-2 h-4 w-4" />
                    在知识图谱中探索
                </Link>
            </Button>
        </div>
      </>
    ),
    highlights: {
      keyPoints: [
        <>掌握五种核心<KeywordLink nodeId="addressing_modes">寻址方式</KeywordLink>：立即、直接、寄存器、寄存器间接、变址。</>,
        <>熟悉常用指令：数据传送(`MOV`, `MOVC`, `PUSH`, `POP`)、算术运算(`ADD`, `ADDC`, `INC`, `DEC`)、逻辑运算(`ANL`, `ORL`, `XRL`, `CPL`, `RR`)、控制转移(`SJMP`, `LJMP`, `ACALL`, `LCALL`, `RET`, `RETI`, `DJNZ`, `CJNE`)。</>,
      ],
      difficultPoints: [
        <>理解<KeywordLink nodeId="indirect_addr">寄存器间接寻址</KeywordLink>（`@R0`）和变址寻址（`@A+DPTR`）的区别和应用场景，后者常用于查表。</>,
        <>`MOVC` vs `MOV`：`MOVC`的'C'代表'Code'，专门用于从程序存储器（ROM）中读取数据，如查七段码表。 `MOV` 则用于RAM和SFR之间的数据转移。</>,
      ],
      commonMistakes: [
        <>直接寻址和立即寻址混淆，特别是`#`号的使用。</>,
        <>在需要从ROM查表（如七段码）时，错误地使用`MOV`指令代替`MOVC`。</>,
      ],
      examPoints: [
        <>根据给定的指令，判断其采用的寻址方式。</>,
        <>`DJNZ`指令的功能和应用（常用于构建延时循环）。</>,
        <>伪指令`ORG`, `END`, `DB`的作用。</>,
      ],
    },
  },

  // Add remaining chapters following the same pattern...
  {
    id: "item-5",
    title: "第 5 章：定时器/计数器",
    estimatedTime: "约 25 分钟",
    goals: {
      knowledge: ['理解定时器/计数器的基本工作原理', '掌握TMOD和TCON寄存器的配置方法', '熟悉定时器四种工作模式，重点是模式1和模式2'],
      skills: ['能够计算不同晶振频率下的定时初值', '能够编写代码使用定时器产生精确的延时', '能够使用定时器生成指定频率的方波'],
      ideology: '精确的定时是许多"大国重器"如高铁、电网、北斗导航系统的基石。学习定时器，感悟"分秒不差"的严谨作风对国家重大工程的决定性作用。'
    },
    content: (
      <>
        <p>
          <KeywordLink nodeId="timers">定时器/计数器</KeywordLink>是微控制器的"节拍器"和"计数器"。它既可以用来产生精确到微秒的时间延迟（定时器模式），也可以用来对外部发生的脉冲事件进行计数（计数器模式）。标准的8051内置了两个16位的定时器/计数器：T0和T1。
        </p>
        <p>
          它们的工作模式由<strong><KeywordLink nodeId="tmod">TMOD</KeywordLink></strong>寄存器这个"模式选择旋钮"来设定。TMOD是一个8位寄存器，高4位控制T1，低4位控制T0。其中的C/T位决定了它是作为定时器（C/T=0，对内部机器周期计数）还是计数器（C/T=1，对外部T0/T1引脚的脉冲计数）。
        </p>
        <ul className="list-disc list-inside ml-4 my-2">
          <li><strong>模式0:</strong> 13位定时器/计数器模式，较少使用。</li>
          <li><strong><KeywordLink nodeId="timer_mode1">模式1</KeywordLink>:</strong> 16位定时器/计数器模式。这是最灵活、最常用的模式，计数范围可达65536。</li>
          <li><strong><KeywordLink nodeId="timer_mode2">模式2</KeywordLink>:</strong> 8位自动重装载模式。当计数溢出后，能自动从THx寄存器中重新加载初值，非常适合用于生成周期性的信号，比如串口通信的波特率。</li>
          <li><strong>模式3:</strong> T0可拆分为两个独立的8位定时器，而T1在此模式下停止工作。</li>
        </ul>
        <p>
          定时器的启动、停止（TRx位）以及溢出状态的查询（TFx位）则由<strong><KeywordLink nodeId="tcon">TCON</KeywordLink></strong>这个"启停开关和状态指示灯"来管理。
        </p>
        <EnrichmentCard icon={<FlaskConical className="w-5 h-5" />} title="Mini-Project 构想：呼吸灯">
            <p>挑战自己，将本章所学的定时器中断与I/O操作结合，利用PWM（脉冲宽度调制）技术，创造一个让LED亮度平滑变化的"呼吸灯"效果。</p>
            <ul className="list-disc list-inside mt-2 space-y-1 pl-4">
                <li><strong>核心思路:</strong> 在一个固定的短周期内（如10ms），通过改变高电平持续的时间（占空比）来控制LED的平均亮度。</li>
                <li><strong>实现方法:</strong> 使用一个高速的定时器中断。在中断服务程序中，用一个变量来控制引脚电平的翻转时刻，从而动态调整占空比。</li>
                <li><strong>学习价值:</strong> 这是电机速度控制、模拟信号输出等高级应用的基础，能极大加深对定时器精确控制能力的理解。</li>
            </ul>
        </EnrichmentCard>
         <div className="mt-6 flex justify-end">
            <Button asChild variant="outline" size="sm">
                <Link href="/knowledge-graph?chapter=ch5">
                    <Share2 className="mr-2 h-4 w-4" />
                    在知识图谱中探索
                </Link>
            </Button>
        </div>
      </>
    ),
    highlights: {
      keyPoints: [
        <>定时器/计数器的本质是加1计数器，其核心工作方式是"计数溢出"。</>,
        <>通过配置 <KeywordLink nodeId="tmod">TMOD</KeywordLink> 寄存器来选择工作模式，通过 <KeywordLink nodeId="tcon">TCON</KeywordLink> 寄存器来控制启停和查询溢出标志。</>,
        <>模式1是16位定时器，模式2是8位自动重装载定时器，后者常用于生成波特率。</>,
      ],
      difficultPoints: [
        <>定时初值的精确计算：`定时时间 = (2^位数 - 初值) × 机器周期`。对于12MHz晶振，机器周期为1μs。若要定时1ms（1000μs），16位模式(65536)下的初值 = 65536 - 1000 = 64536 (FC18H)。</>,
        <>晶振频率、机器周期和定时时间三者之间的换算关系。</>,
      ],
      commonMistakes: [
        <>忘记在启动定时器（`SETB TRx`）之前加载初值到`THx`和`TLx`。</>,
        <>在查询法中使用溢出标志`TFx`后，忘记用软件将其清零（`CLR TFx`）。</>,
        <>在中断法中使用模式1时，忘记在<KeywordLink nodeId="isr">中断服务程序</KeywordLink>里为THx和TLx重装初值，导致后续定时周期不准确。</>,
      ],
      examPoints: [
        <>`TMOD`寄存器各位的定义和功能。</>,
        <>定时器模式1和模式2的区别及各自的应用场景。</>,
        <>给定晶振频率和定时时间，计算16位模式下的定时初值`THx`和`TLx`。</>,
      ],
    },
  }
];