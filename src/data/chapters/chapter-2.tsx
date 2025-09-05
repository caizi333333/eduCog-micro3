/**
 * Chapter 2: 8051 内部结构
 * Separated content for lazy loading
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Share2, Database, Zap } from 'lucide-react';
import Link from 'next/link';
import { KeywordLink } from '@/components/course/KeywordLink';
import { EnrichmentCard } from '@/components/course/EnrichmentCard';
import { handleCopy } from '@/lib/utils';

export const chapter2Content = {
  content: (
    <>
      <p>
        8051的内部结构可以比作一座精密的"数字城堡"，每个功能模块都有其专属的"领地"和明确的"职责"。理解这个内部世界，是掌握8051编程的关键。
      </p>
      <p>
        <strong><KeywordLink nodeId="memory_structure">存储器结构</KeywordLink></strong>是8051的核心。它采用哈佛架构，将存储空间分为三个独立的区域：
      </p>
      <ul className="list-disc list-inside ml-4 my-2">
        <li><strong><KeywordLink nodeId="program_memory">程序存储器</KeywordLink>（ROM/EPROM）:</strong> 存储用户编写的程序代码，地址范围0000H-FFFFH（64KB）。内部ROM只有4KB（0000H-0FFFH），超出部分需要外扩。</li>
        <li><strong><KeywordLink nodeId="data_memory">数据存储器</KeywordLink>（RAM）:</strong> 分为内部RAM（128字节，00H-7FH）和外部RAM（最大64KB）。内部RAM又细分为工作寄存器区、位寻址区和通用RAM区。</li>
        <li><strong><KeywordLink nodeId="sfr">特殊功能寄存器</KeywordLink>（SFR）:</strong> 地址80H-FFH，用于控制CPU的各种功能，如累加器A、寄存器B、程序状态字PSW、堆栈指针SP等。</li>
      </ul>
      <div className="rounded-lg bg-background/50 my-6">
        <div className="flex items-center justify-between px-4 py-2 border-b">
          <h3 className="text-sm font-semibold text-primary">内部RAM分布详解</h3>
        </div>
        <div className="p-4 font-mono text-sm">
          <div className="grid grid-cols-1 gap-2">
            <div><strong>00H-1FH (32字节):</strong> 4组工作寄存器（R0-R7），每组8个</div>
            <div><strong>20H-2FH (16字节):</strong> 位寻址区，128个可寻址位（20H.0-2FH.7）</div>
            <div><strong>30H-7FH (80字节):</strong> 通用RAM区，用户自由使用</div>
          </div>
        </div>
      </div>
      <p>
        <strong><KeywordLink nodeId="register_banks">寄存器组</KeywordLink></strong>是8051的"快速通道"。4组寄存器（每组R0-R7）通过PSW中的RS1和RS0位进行切换，这在中断处理和子程序调用时极为有用，可以快速保存和恢复现场。
      </p>
      <p>
        <strong><KeywordLink nodeId="bit_addressable">位寻址区</KeywordLink></strong>是8051的独特设计。20H-2FH这16个字节的每一位都可以单独寻址，总共128个位地址（00H-7FH）。这让位操作变得极其方便，一条<code>SETB 20H.0</code>指令就能设置特定的位。
      </p>
      <EnrichmentCard icon={<Database className="w-5 h-5" />} title="深度解析：为什么8051要设计位寻址区？">
        <p>位寻址区的设计体现了8051针对控制应用的深度优化，这在现代处理器中已不多见。</p>
        <ul className="list-disc list-inside mt-2 space-y-1 pl-4">
          <li><strong>控制应用的特点:</strong> 在工业控制中，经常需要对单个开关、LED、继电器等进行独立控制，这些都是"位级"操作。</li>
          <li><strong>效率考量:</strong> 如果没有位寻址，要改变一个字节中的某一位，需要"读-修改-写"三步操作。位寻址让这变成一条指令。</li>
          <li><strong>代码简洁:</strong> <code>SETB P1.0</code>比<code>ORL P1, #01H</code>更直观易懂。</li>
          <li><strong>现代启示:</strong> 这种"专用优化"的设计思路，在今天的RISC-V、ARM Cortex-M等现代架构中仍有体现。</li>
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
      <>8051采用哈佛架构，<KeywordLink nodeId="program_memory">程序存储器</KeywordLink>和<KeywordLink nodeId="data_memory">数据存储器</KeywordLink>分离，提高访问效率。</>,
      <>内部RAM分为工作寄存器区（00H-1FH）、<KeywordLink nodeId="bit_addressable">位寻址区</KeywordLink>（20H-2FH）和通用RAM区（30H-7FH）。</>,
      <><KeywordLink nodeId="sfr">特殊功能寄存器</KeywordLink>（80H-FFH）用于控制CPU各种功能，如累加器A、寄存器B、PSW等。</>,
    ],
    difficultPoints: [
      <>理解<KeywordLink nodeId="bit_addressable">位寻址</KeywordLink>的概念：20H-2FH区域的每一位都可以用位地址（00H-7FH）单独访问。</>,
      <>区分直接寻址和位寻址：<code>MOV A, 20H</code>是字节操作，<code>MOV C, 20H.0</code>是位操作。</>,
      <>理解<KeywordLink nodeId="register_banks">寄存器组切换</KeywordLink>：通过PSW的RS1、RS0位选择当前使用的寄存器组（R0-R7）。</>,
    ],
    commonMistakes: [
      <>混淆内部RAM地址和外部RAM地址的访问方式。</>,
      <>不理解位寻址区的特殊性，错误地将其当作普通RAM使用。</>,
      <>忘记SFR区域（80H-FFH）不能用作通用数据存储。</>,
    ],
    examPoints: [
      <>8051内部存储器的分布和各区域的功能。</>,
      <>位寻址区的地址范围和位地址的计算方法。</>,
      <>常用SFR寄存器的地址和功能（如A=E0H, B=F0H, PSW=D0H）。</>,
    ],
  },
};