/**
 * Chapter 1: 8051 微控制器概述
 * Separated content for lazy loading
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Share2, Cpu, Zap } from 'lucide-react';
import Link from 'next/link';
import { KeywordLink } from '@/components/course/KeywordLink';
import { EnrichmentCard } from '@/components/course/EnrichmentCard';
import { handleCopy } from '@/lib/utils';

export const chapter1Content = {
  content: (
    <>
      <p>
        <KeywordLink nodeId="8051">8051微控制器</KeywordLink>诞生于1980年，由Intel公司开发，是单片机领域的"开山鼻祖"。虽然已有40多年历史，但其经典的架构设计、丰富的指令集以及成熟的开发生态，使其至今仍在工业控制、家电产品、汽车电子等领域发挥着重要作用。
      </p>
      <p>
        8051采用<strong><KeywordLink nodeId="harvard_architecture">哈佛架构</KeywordLink></strong>，将程序存储器和数据存储器分离，这种设计让CPU可以同时访问指令和数据，大大提高了执行效率。其内部集成了<KeywordLink nodeId="cpu">CPU</KeywordLink>、<KeywordLink nodeId="ram">RAM</KeywordLink>、<KeywordLink nodeId="rom">ROM</KeywordLink>、<KeywordLink nodeId="io_ports">I/O端口</KeywordLink>、<KeywordLink nodeId="timers">定时器</KeywordLink>、<KeywordLink nodeId="uart">串行接口</KeywordLink>等功能模块，真正实现了"一片在手，系统我有"的集成化设计理念。
      </p>
      <div className="rounded-lg bg-background/50 my-6">
        <div className="flex items-center justify-between px-4 py-2 border-b">
          <h3 className="text-sm font-semibold text-primary">8051核心特性一览</h3>
        </div>
        <ul className="list-disc list-inside p-4 space-y-2">
          <li><strong>8位CPU:</strong> 处理8位数据，适合大多数控制应用</li>
          <li><strong>4KB ROM:</strong> 存储用户程序（可扩展至64KB）</li>
          <li><strong>128字节RAM:</strong> 存储变量和临时数据</li>
          <li><strong>32个I/O引脚:</strong> 4个8位并行端口（P0-P3）</li>
          <li><strong>2个16位定时器:</strong> T0和T1，支持定时和计数功能</li>
          <li><strong>1个串行接口:</strong> 支持异步通信</li>
          <li><strong>5个中断源:</strong> 2个外部中断 + 2个定时器中断 + 1个串行中断</li>
        </ul>
      </div>
      <p>
        8051的<strong>引脚配置</strong>体现了其设计的巧思。40个引脚中，32个可用作通用I/O，其中P3口的8个引脚还具有特殊功能（如串行通信的RXD/TXD、外部中断的INT0/INT1等）。这种"一脚多用"的设计，让有限的引脚资源发挥出最大的效用。
      </p>
      <EnrichmentCard icon={<Cpu className="w-5 h-5" />} title="真实世界案例：智能电饭煲的温度控制系统">
        <p>现代电饭煲看似简单，实则是8051微控制器应用的经典案例，完美诠释了"小芯片，大智慧"。</p>
        <ul className="list-disc list-inside mt-2 space-y-1 pl-4">
          <li><strong>温度采集:</strong> 通过ADC（模数转换器）读取热敏电阻的电压值，换算成温度。8051的定时器产生精确的采样时钟。</li>
          <li><strong>智能控制:</strong> 根据预设的温度曲线（如煮饭需要100°C沸腾，然后降到70°C焖煮），8051通过I/O口控制加热丝的通断。</li>
          <li><strong>人机交互:</strong> 按键检测（通过P1口）、LED指示灯控制（通过P0口）、蜂鸣器提示（通过P2口的某一位）。</li>
          <li><strong>学习价值:</strong> 这个案例展现了8051在实际产品中如何协调多个子系统，是理解"嵌入式系统"概念的绝佳入口。</li>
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
      <>8051采用<KeywordLink nodeId="harvard_architecture">哈佛架构</KeywordLink>，程序存储器和数据存储器分离，提高执行效率。</>,
      <>内部集成CPU、RAM、ROM、I/O端口、定时器、串行接口等功能模块，实现高度集成化。</>,
      <>40个引脚中32个可用作通用I/O，P3口具有特殊功能，体现"一脚多用"设计理念。</>,
    ],
    difficultPoints: [
      <>理解<KeywordLink nodeId="harvard_architecture">哈佛架构</KeywordLink>与<KeywordLink nodeId="von_neumann_architecture">冯·诺依曼架构</KeywordLink>的区别：前者程序和数据存储器分离，后者共用同一存储空间。</>,
      <>P3口的双重功能：既可作通用I/O使用，也可作为特殊功能引脚（如P3.0/P3.1用于串行通信）。</>,
    ],
    commonMistakes: [
      <>混淆8051的内部RAM（128字节）和外部RAM的概念。</>,
      <>不理解P3口引脚的特殊功能，在设计电路时产生冲突。</>,
    ],
    examPoints: [
      <>8051的基本组成和各部分功能。</>,
      <>哈佛架构的特点和优势。</>,
      <>8051引脚图和各引脚功能，特别是P3口的特殊功能。</>,
    ],
  },
};