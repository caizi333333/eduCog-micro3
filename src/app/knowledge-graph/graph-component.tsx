
'use client';
import React, { useState, useMemo, forwardRef, useImperativeHandle, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { BookOpen } from 'lucide-react';

type Node = {
  id: string;
  label: string;
  description: string;
  x: number;
  y: number;
};

type Edge = {
  source: string;
  target: string;
  label: string;
};

const nodes: Node[] = [
  // Level 0: Core Concept
  { id: 'mcu', label: '微控制器 (MCU)', description: '一种单片微型计算机，将CPU、存储器和外设集成在单一芯片上。', x: 600, y: 50 },
  
  // Level 1: Main Components
  { id: 'cpu', label: '中央处理器 (CPU)', description: '执行指令和处理数据的中央处理单元，是微控制器的大脑。', x: 250, y: 150 },
  { id: 'memory', label: '存储器', description: '用于存储程序代码和数据，经典的8051采用哈佛结构。', x: 600, y: 150 },
  { id: 'io', label: 'I/O 端口', description: '微控制器与外部世界（传感器、执行器等）进行交互的接口。', x: 950, y: 150 },

  // Level 2: CPU Details
  { id: 'pc', label: '程序计数器 (PC)', description: '存放下一条要执行指令的地址，控制程序的执行流程。', x: 100, y: 250 },
  { id: 'alu', label: '运算器 (ALU)', description: '执行算术（加、减）和逻辑（与、或、非）运算的CPU核心组件。', x: 250, y: 250 },
  { id: 'assembly', label: '汇编语言', description: '一种低级编程语言，直接对应于CPU的机器指令。', x: 400, y: 250 },
  
  // Level 2: Memory Details
  { id: 'program_mem', label: '程序存储器 (ROM)', description: '通常为ROM或Flash，用于永久存储程序代码。', x: 525, y: 250 },
  { id: 'data_mem', label: '数据存储器 (RAM)', description: '用于存放运行时的数据，分为内部RAM和外部RAM。', x: 675, y: 250 },
  
  // Level 2: I/O Details & Peripherals
  { id: 'p0', label: 'P0 端口', description: '8位漏极开路双向I/O口，可作地址/数据复用总线。', x: 800, y: 250 },
  { id: 'p1', label: 'P1 端口', description: '纯粹的8位准双向I/O口，无第二功能。', x: 900, y: 250 },
  { id: 'p2', label: 'P2 端口', description: '8位准双向I/O口，可作高8位地址线。', x: 1000, y: 250 },
  { id: 'p3', label: 'P3 端口', description: '8位准双向I/O口，各引脚有特殊第二功能。', x: 1100, y: 250 },
  
  // Level 3: Deeper Concepts
  { id: 'addressing_modes', label: '寻址方式', description: '指令如何找到其操作数的方式。', x: 400, y: 350 },
  { id: 'harvard', label: '哈佛结构', description: '程序存储器和数据存储器地址空间独立的结构，允许同时存取。', x: 600, y: 350 },
  { id: 'internal_ram', label: '内部 RAM', description: '标准8051有128字节，分为三个区域。', x: 750, y: 350 },

  // Level 4: Addressing Modes details
  { id: 'immediate_addr', label: '立即寻址', description: '操作数直接包含在指令中。', x: 250, y: 430 },
  { id: 'direct_addr', label: '直接寻址', description: '指令直接给出操作数所在的内部RAM或SFR地址。', x: 350, y: 430 },
  { id: 'register_addr', label: '寄存器寻址', description: '操作数在指定的寄存器中。', x: 450, y: 430 },
  { id: 'indirect_addr', label: '寄存器间接寻址', description: '操作数地址存储在R0或R1寄存器中。', x: 550, y: 430 },

  // Level 4: Internal RAM Details
  { id: 'register_banks', label: '工作寄存器区', description: '分为4个寄存器组（Bank 0-3），每组8个寄存器（R0-R7）。', x: 650, y: 430 },
  { id: 'bit_addr_ram', label: '可位寻址区', description: '16个字节（共128位）中的每一位都可以被单独操作。', x: 750, y: 430 },
  { id: 'general_ram', label: '通用 RAM 区', description: '可用作普通的数据存储和堆栈空间。', x: 850, y: 430 },
  
  // SFRs as a major group now
  { id: 'sfr', label: '特殊功能寄存器 (SFR)', description: '控制微控制器各种外设状态和行为的寄存器，映射到内部RAM的高地址区。', x: 600, y: 510 },
  
  // Key SFRs under SFR
  { id: 'acc', label: '累加器 (A)', description: '最常用的8位寄存器，许多算术和逻辑运算的中心。', x: 250, y: 590 },
  { id: 'b_reg', label: 'B 寄存器', description: '主要用于辅助乘法和除法运算的8位寄存器。', x: 350, y: 590 },
  { id: 'psw', label: '程序状态字 (PSW)', description: '包含进位标志(CY)、零标志(Z)等，反映CPU当前状态。', x: 450, y: 590 },
  { id: 'dptr', label: '数据指针 (DPTR)', description: '一个16位的寄存器，用于寻址外部数据存储器或作为查表的基址。', x: 550, y: 590 },
  { id: 'tmod', label: 'TMOD 寄存器', description: '定时器模式控制寄存器，用于配置定时器的工作模式。', x: 650, y: 590 },
  { id: 'tcon', label: 'TCON 寄存器', description: '定时器控制寄存器，用于启动/停止定时器和检测溢出。', x: 750, y: 590 },
  { id: 'scon', label: 'SCON 寄存器', description: '串行口控制寄存器，用于设置串行通信模式和控制位。', x: 850, y: 590 },
  { id: 'sbuf', label: 'SBUF 寄存器', description: '串行口数据缓冲寄存器，包含独立的发送和接收缓冲。', x: 950, y: 590 },

  // Peripherals as a major group now
  { id: 'timers', label: '定时器/计数器', description: '用于产生精确时间延迟、生成波形或对事件计数。', x: 400, y: 670 },
  { id: 'uart', label: '串行通信 (UART)', description: '用于与其他设备进行异步串行数据交换。', x: 600, y: 670 },
  { id: 'interrupts', label: '中断系统', description: '允许MCU响应紧急事件，暂停当前任务来处理特定请求。', x: 800, y: 670 },
  
  // Timer Modes
  { id: 'timer_mode1', label: '模式1 (16位)', description: '16位定时器/计数器模式，最常用的模式。', x: 350, y: 750 },
  { id: 'timer_mode2', label: '模式2 (8位自动重装)', description: '8位自动重装载模式，常用于生成串口波特率。', x: 450, y: 750 },

  // Interrupts Details
  { id: 'ie', label: 'IE 寄存器', description: '中断使能寄存器，用于独立地允许或禁止各个中断源。', x: 700, y: 750 },
  { id: 'ip', label: 'IP 寄存器', description: '中断优先级寄存器，用于设置不同中断源的相对优先级。', x: 800, y: 750 },
  { id: 'isr', label: '中断服务程序 (ISR)', description: '为响应特定中断而执行的专用代码段。', x: 900, y: 750 },
  
  // Interrupt Sources below
  { id: 'int_sources', label: '中断源', description: '可以触发中断的特定事件，如外部信号或内部外设。', x: 800, y: 830 },
  { id: 'ext_int0', label: '外部中断 0 (IE0)', description: '由 INT0 引脚的电平变化触发。', x: 550, y: 910 },
  { id: 'timer0_int', label: '定时器0中断 (TF0)', description: '由定时器0计数溢出触发。', x: 650, y: 910 },
  { id: 'ext_int1', label: '外部中断 1 (IE1)', description: '由 INT1 引脚的电平变化触发。', x: 750, y: 910 },
  { id: 'timer1_int', label: '定时器1中断 (TF1)', description: '由定时器1计数溢出触发。', x: 850, y: 910 },
  { id: 'serial_int', label: '串行口中断 (TI/RI)', description: '当数据发送完成(TI)或接收完成(RI)时触发。', x: 950, y: 910 },
  
  // Applications
  { id: 'led_scan', label: 'LED 动态扫描', description: '利用人眼视觉暂留特性，分时复用I/O口驱动多个LED。', x: 950, y: 350 },
  { id: 'adc_app', label: 'ADC 应用', description: '外接ADC芯片（如ADC0804）将模拟信号转换为数字信号。', x: 1050, y: 350 },
  { id: 'key_scan', label: '矩阵键盘扫描', description: '通过行列扫描法，用少量I/O口检测多个按键的状态。', x: 1150, y: 350 },
];


const edges: Edge[] = [
  // MCU to Main Components
  { source: 'mcu', target: 'cpu', label: '包含' },
  { source: 'mcu', target: 'memory', label: '包含' },
  { source: 'mcu', target: 'io', label: '包含' },
  { source: 'mcu', target: 'interrupts', label: '包含' },
  
  // CPU details
  { source: 'cpu', target: 'pc', label: '包含' },
  { source: 'cpu', target: 'assembly', label: '执行' },
  { source: 'cpu', target: 'alu', label: '包含' },
  { source: 'assembly', target: 'addressing_modes', label: '使用' },
  { source: 'addressing_modes', target: 'immediate_addr', label: '包含' },
  { source: 'addressing_modes', target: 'direct_addr', label: '包含' },
  { source: 'addressing_modes', target: 'register_addr', label: '包含' },
  { source: 'addressing_modes', target: 'indirect_addr', label: '包含' },
  { source: 'alu', target: 'acc', label: '操作' },
  
  // Memory details
  { source: 'memory', target: 'harvard', label: '采用' },
  { source: 'memory', target: 'program_mem', label: '包含' },
  { source: 'memory', target: 'data_mem', label: '包含' },
  { source: 'data_mem', target: 'internal_ram', label: '包含' },
  { source: 'data_mem', target: 'sfr', label: '映射' },
  { source: 'internal_ram', target: 'register_banks', label: '划分' },
  { source: 'internal_ram', target: 'bit_addr_ram', label: '划分' },
  { source: 'internal_ram', target: 'general_ram', label: '划分' },
  
  // SFRs
  { source: 'sfr', target: 'acc', label: '包含' },
  { source: 'sfr', target: 'b_reg', label: '包含' },
  { source: 'sfr', target: 'psw', label: '包含' },
  { source: 'sfr', target: 'dptr', label: '包含' },
  { source: 'sfr', target: 'tmod', label: '包含' },
  { source: 'sfr', target: 'tcon', label: '包含' },
  { source: 'sfr', target: 'scon', label: '包含' },
  { source: 'sfr', target: 'sbuf', label: '包含' },
  { source: 'sfr', target: 'ie', label: '包含' },
  { source: 'sfr', target: 'ip', label: '包含' },
  { source: 'cpu', target: 'psw', label: '影响' },

  // I/O details
  { source: 'io', target: 'p0', label: '包含' },
  { source: 'io', target: 'p1', label: '包含' },
  { source: 'io', target: 'p2', label: '包含' },
  { source: 'io', target: 'p3', label: '包含' },
  
  // Peripherals
  { source: 'io', target: 'timers', label: '关联' },
  { source: 'io', target: 'uart', label: '关联' },
  { source: 'io', target: 'interrupts', label: '关联' },
  
  // Timer details
  { source: 'timers', target: 'tmod', label: '控制' },
  { source: 'timers', target: 'tcon', label: '控制' },
  { source: 'timers', target: 'timer0_int', label: '触发' },
  { source: 'timers', target: 'timer1_int', label: '触发' },
  { source: 'tmod', target: 'timer_mode1', label: '配置' },
  { source: 'tmod', target: 'timer_mode2', label: '配置' },

  // UART details
  { source: 'uart', target: 'scon', label: '控制' },
  { source: 'uart', target: 'sbuf', label: '使用' },
  { source: 'uart', target: 'serial_int', label: '触发' },
  
  // Interrupt details
  { source: 'interrupts', target: 'ie', label: '控制' },
  { source: 'interrupts', target: 'ip', label: '控制' },
  { source: 'interrupts', target: 'isr', label: '执行' },
  { source: 'interrupts', target: 'int_sources', label: '包含' },
  { source: 'int_sources', target: 'ext_int0', label: '来源' },
  { source: 'int_sources', target: 'timer0_int', label: '来源' },
  { source: 'int_sources', target: 'ext_int1', label: '来源' },
  { source: 'int_sources', target: 'timer1_int', label: '来源' },
  { source: 'int_sources', target: 'serial_int', label: '来源' },
  { source: 'p3', target: 'ext_int0', label: '引脚' },
  { source: 'p3', target: 'ext_int1', label: '引脚' },

  // Application concepts
  { source: 'io', target: 'led_scan', label: '实现' },
  { source: 'timers', target: 'led_scan', label: '实现' },
  { source: 'io', target: 'adc_app', label: '实现' },
  { source: 'io', target: 'key_scan', label: '实现' },
];

const nodeCategories: Record<string, 'core' | 'memory' | 'io' | 'interrupt' | 'application'> = {
  // Core CPU
  mcu: 'core', cpu: 'core', pc: 'core', assembly: 'core', addressing_modes: 'core', alu: 'core',
  immediate_addr: 'core', direct_addr: 'core', register_addr: 'core', indirect_addr: 'core',

  // Memory
  memory: 'memory', harvard: 'memory', program_mem: 'memory', data_mem: 'memory',
  internal_ram: 'memory', sfr: 'memory', register_banks: 'memory', bit_addr_ram: 'memory',
  general_ram: 'memory', acc: 'memory', b_reg: 'memory', psw: 'memory', dptr: 'memory',

  // I/O & Peripherals
  io: 'io', p0: 'io', p1: 'io', p2: 'io', p3: 'io', timers: 'io', uart: 'io',
  tmod: 'io', tcon: 'io', timer_mode1: 'io', timer_mode2: 'io', scon: 'io', sbuf: 'io',

  // Interrupts
  interrupts: 'interrupt', ie: 'interrupt', ip: 'interrupt', isr: 'interrupt',
  int_sources: 'interrupt', ext_int0: 'interrupt', timer0_int: 'interrupt',
  ext_int1: 'interrupt', timer1_int: 'interrupt', serial_int: 'interrupt',

  // Applications
  led_scan: 'application', adc_app: 'application', key_scan: 'application',
};

const categoryInfo: Record<string, { styles: string; title: string }> = {
  core: { styles: 'bg-chart-1/10 border border-chart-1 text-chart-1 hover:bg-chart-1/20', title: 'text-chart-1' },
  memory: { styles: 'bg-chart-2/10 border border-chart-2 text-chart-2 hover:bg-chart-2/20', title: 'text-chart-2' },
  io: { styles: 'bg-chart-3/10 border border-chart-3 text-chart-3 hover:bg-chart-3/20', title: 'text-chart-3' },
  interrupt: { styles: 'bg-chart-5/10 border border-chart-5 text-chart-5 hover:bg-chart-5/20', title: 'text-chart-5' },
  application: { styles: 'bg-chart-4/10 border border-chart-4 text-chart-4 hover:bg-chart-4/20', title: 'text-chart-4' },
};


const getNodeById = (id: string) => nodes.find(n => n.id === id);

export type KnowledgeGraphRef = {
  reset: () => void;
};

type KnowledgeGraphProps = {
  filterHighlightIds?: Set<string> | null;
  initialSelectedNodeId?: string | null;
  nodeToChapterMap: Record<string, string>;
};

export const KnowledgeGraphComponent = forwardRef<KnowledgeGraphRef, KnowledgeGraphProps>(({ filterHighlightIds = null, initialSelectedNodeId = null, nodeToChapterMap }, ref) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(initialSelectedNodeId);

  useEffect(() => {
    // Sync internal state if the prop changes (e.g. from URL param)
    setSelectedNodeId(initialSelectedNodeId);
  }, [initialSelectedNodeId]);

  useImperativeHandle(ref, () => ({
    reset() {
      setSelectedNodeId(null);
    }
  }));

  const handleNodeClick = (nodeId: string) => {
    setSelectedNodeId(prevId => (prevId === nodeId ? null : nodeId));
  };

  const { activeNodeIds, activeEdgeIds } = useMemo(() => {
    // If a node is clicked, highlight it and its neighbors
    if (selectedNodeId) {
      const nodeIds = new Set<string>([selectedNodeId]);
      const edgeIds = new Set<string>();
      edges.forEach((edge) => {
        if (edge.source === selectedNodeId) {
          nodeIds.add(edge.target);
          edgeIds.add(`${edge.source}-${edge.target}`);
        }
        if (edge.target === selectedNodeId) {
          nodeIds.add(edge.source);
          edgeIds.add(`${edge.source}-${edge.target}`);
        }
      });
      return { activeNodeIds: nodeIds, activeEdgeIds: edgeIds };
    }

    // If a chapter filter is active, highlight nodes in that chapter
    if (filterHighlightIds) {
      const edgeIds = new Set<string>();
      edges.forEach(edge => {
          if (filterHighlightIds.has(edge.source) && filterHighlightIds.has(edge.target)) {
              edgeIds.add(`${edge.source}-${edge.target}`);
          }
      });
      return { activeNodeIds: filterHighlightIds, activeEdgeIds: edgeIds };
    }

    // Otherwise, nothing is active
    return { activeNodeIds: null, activeEdgeIds: null };
  }, [selectedNodeId, filterHighlightIds]);


  return (
    <div className="relative w-full h-full">
      <svg className="absolute top-0 left-0 w-full h-full" style={{ pointerEvents: 'none' }}>
        <defs>
            <pattern id="smallGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" className="stroke-border/20" strokeWidth="0.5"/>
            </pattern>
            <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill="url(#smallGrid)"/>
              <path d="M 100 0 L 0 0 0 100" fill="none" className="stroke-border/50" strokeWidth="1"/>
            </pattern>
            <marker 
                id="arrowhead" 
                markerWidth="10" 
                markerHeight="7" 
                refX="8" 
                refY="3.5" 
                orient="auto"
            >
                <polygon points="0 0, 10 3.5, 0 7" className="fill-border" />
            </marker>
             <marker 
                id="arrowhead-active" 
                markerWidth="10" 
                markerHeight="7" 
                refX="8" 
                refY="3.5" 
                orient="auto"
            >
                <polygon points="0 0, 10 3.5, 0 7" className="fill-primary" />
            </marker>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        {edges.map((edge) => {
          const sourceNode = getNodeById(edge.source);
          const targetNode = getNodeById(edge.target);
          if (!sourceNode || !targetNode) return null;

          const isConnected = activeEdgeIds ? activeEdgeIds.has(`${edge.source}-${edge.target}`) : false;
          const isDimmed = activeNodeIds && !isConnected;

          const x1 = sourceNode.x;
          const y1 = sourceNode.y + 20; // Bottom of source node
          const x2 = targetNode.x;
          const y2 = targetNode.y - 20; // Top of target node

          // Control points for the cubic Bezier curve to make S-shape
          const c1x = x1;
          const c1y = y1 + 50;
          const c2x = x2;
          const c2y = y2 - 50;

          const pathData = `M${x1},${y1} C${c1x},${c1y} ${c2x},${c2y} ${x2},${y2}`;
          const pathId = `path-${edge.source}-${edge.target}`;

          return (
             <g key={pathId}>
                <path
                    id={pathId}
                    d={pathData}
                    fill="none"
                    className={cn(
                        'stroke-border transition-all duration-300',
                        { 'opacity-20': isDimmed },
                        { 'stroke-primary stroke-[1.5px]': isConnected }
                    )}
                    markerEnd={isConnected ? 'url(#arrowhead-active)' : 'url(#arrowhead)'}
                />
                <text dy="-5" className={cn(
                        "text-[10px] font-semibold transition-all duration-300 pointer-events-none",
                        { 'opacity-20': isDimmed },
                        { 'fill-primary': isConnected },
                        { 'fill-muted-foreground': !isConnected }
                    )}>
                    <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
                        {edge.label}
                    </textPath>
                </text>
            </g>
          );
        })}
      </svg>
      {nodes.map(node => {
        const isSelected = selectedNodeId === node.id;
        const isHighlighted = activeNodeIds ? activeNodeIds.has(node.id) : false;
        const isDimmed = activeNodeIds && !isHighlighted;
        
        const category = nodeCategories[node.id];
        const nodeStyle = category && categoryInfo[category] ? categoryInfo[category].styles : 'bg-secondary text-secondary-foreground';
        const titleStyle = category && categoryInfo[category] ? categoryInfo[category].title : 'text-primary';

        return (
          <Popover key={node.id}>
            <PopoverTrigger asChild>
              <div
                onClick={() => handleNodeClick(node.id)}
                className={cn(
                  'absolute flex items-center justify-center p-2 rounded-lg shadow-md cursor-pointer transition-all duration-300',
                  nodeStyle,
                  {
                    'opacity-30 hover:opacity-100': isDimmed,
                    '!border-primary shadow-lg scale-105 z-10': isSelected,
                    'border-primary/50 z-10': !isSelected && isHighlighted,
                  }
                )}
                style={{
                  left: `${node.x - 60}px`,
                  top: `${node.y - 20}px`,
                  width: '120px',
                  height: '40px',
                }}
              >
                <span className="text-xs font-medium text-center">{node.label}</span>
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-64" side="bottom">
                <h4 className={cn("font-bold text-base mb-1", titleStyle)}>{node.label}</h4>
                <p className="text-sm text-muted-foreground">{node.description}</p>
                 {nodeToChapterMap[node.id] && (
                    <Button asChild variant="link" size="sm" className="p-0 h-auto mt-2">
                        <Link href={`/#item-${nodeToChapterMap[node.id]}`}>
                            <BookOpen className="mr-2 h-4 w-4" />
                            查看相关章节
                        </Link>
                    </Button>
                )}
            </PopoverContent>
          </Popover>
        );
      })}
    </div>
  );
});

KnowledgeGraphComponent.displayName = 'KnowledgeGraphComponent';

    

    
