/**
 * Chapter 3: 8051 指令系统
 * Separated content for lazy loading
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Share2, Code, Cpu } from 'lucide-react';
import Link from 'next/link';
import { KeywordLink } from '@/components/course/KeywordLink';
import { EnrichmentCard } from '@/components/course/EnrichmentCard';
import { handleCopy } from '@/lib/utils';

export const chapter3Content = {
  content: (
    <>
      <p>
        8051的指令系统就像一套精心设计的"工具箱"，每条指令都是解决特定问题的"专用工具"。掌握这套工具箱，就能让8051按照你的意愿精确执行各种任务。
      </p>
      <p>
        8051共有111条指令，按功能可分为五大类：
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2"><KeywordLink nodeId="data_transfer">数据传送指令</KeywordLink></h4>
          <p className="text-sm text-muted-foreground mb-2">29条指令，负责数据在各存储区间的搬运</p>
          <div className="font-mono text-xs space-y-1">
            <div><code>MOV A, #50H</code> - 立即数传送</div>
            <div><code>MOV R0, A</code> - 寄存器间传送</div>
            <div><code>MOV @R0, A</code> - 间接寻址传送</div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2"><KeywordLink nodeId="arithmetic">算术运算指令</KeywordLink></h4>
          <p className="text-sm text-muted-foreground mb-2">24条指令，处理各种数学运算</p>
          <div className="font-mono text-xs space-y-1">
            <div><code>ADD A, R0</code> - 加法运算</div>
            <div><code>SUBB A, #10H</code> - 带借位减法</div>
            <div><code>MUL AB</code> - 乘法运算</div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2"><KeywordLink nodeId="logical">逻辑运算指令</KeywordLink></h4>
          <p className="text-sm text-muted-foreground mb-2">25条指令，进行位级逻辑操作</p>
          <div className="font-mono text-xs space-y-1">
            <div><code>ANL A, R0</code> - 逻辑与</div>
            <div><code>ORL A, #0FH</code> - 逻辑或</div>
            <div><code>XRL A, R1</code> - 逻辑异或</div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2"><KeywordLink nodeId="control_transfer">程序控制指令</KeywordLink></h4>
          <p className="text-sm text-muted-foreground mb-2">17条指令，控制程序执行流程</p>
          <div className="font-mono text-xs space-y-1">
            <div><code>JMP LOOP</code> - 无条件跳转</div>
            <div><code>JZ ZERO</code> - 条件跳转</div>
            <div><code>CALL SUB1</code> - 子程序调用</div>
          </div>
        </div>
      </div>
      <p>
        <strong><KeywordLink nodeId="addressing_modes">寻址方式</KeywordLink></strong>决定了指令如何找到操作数。8051支持7种寻址方式，每种都有其适用场景：
      </p>
      <div className="rounded-lg bg-background/50 my-6">
        <div className="flex items-center justify-between px-4 py-2 border-b">
          <h3 className="text-sm font-semibold text-primary">寻址方式详解</h3>
        </div>
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">1. 立即寻址</h4>
              <code className="text-sm">MOV A, #50H</code>
              <p className="text-xs text-muted-foreground mt-1">操作数直接包含在指令中</p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">2. 直接寻址</h4>
              <code className="text-sm">MOV A, 30H</code>
              <p className="text-xs text-muted-foreground mt-1">直接给出操作数的地址</p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">3. 寄存器寻址</h4>
              <code className="text-sm">MOV A, R0</code>
              <p className="text-xs text-muted-foreground mt-1">操作数在指定寄存器中</p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">4. 间接寻址</h4>
              <code className="text-sm">MOV A, @R0</code>
              <p className="text-xs text-muted-foreground mt-1">寄存器内容作为地址</p>
            </div>
          </div>
        </div>
      </div>
      <EnrichmentCard icon={<Code className="w-5 h-5" />} title="实战案例：LED流水灯程序分析">
        <p>通过一个经典的LED流水灯程序，看看8051指令的实际应用：</p>
        <div className="mt-3 p-3 bg-muted rounded font-mono text-sm">
          <div>ORG 0000H          ; 程序起始地址</div>
          <div>MOV P1, #0FEH      ; 点亮第一个LED（P1.0=0）</div>
          <div>LOOP:</div>
          <div className="ml-4">CALL DELAY        ; 调用延时子程序</div>
          <div className="ml-4">RL A              ; 累加器左循环移位</div>
          <div className="ml-4">MOV P1, A         ; 输出到P1口</div>
          <div className="ml-4">SJMP LOOP         ; 短跳转，继续循环</div>
        </div>
        <p className="mt-3 text-sm">这个程序巧妙地利用了<KeywordLink nodeId="rotate">循环移位指令</KeywordLink>RL A，让LED依次点亮，形成流水效果。</p>
      </EnrichmentCard>
      <p>
        <strong><KeywordLink nodeId="instruction_timing">指令时序</KeywordLink></strong>是性能优化的关键。8051的指令执行时间以<KeywordLink nodeId="machine_cycle">机器周期</KeywordLink>为单位，大多数指令需要1-2个机器周期，乘除法指令需要4个机器周期。
      </p>
      <div className="mt-6 flex justify-end">
        <Button asChild variant="outline" size="sm">
          <Link href="/simulation?example=instruction_demo">
            <Cpu className="mr-2 h-4 w-4" />
            指令仿真演示
          </Link>
        </Button>
      </div>
    </>
  ),
  highlights: {
    keyPoints: [
      <>8051共有111条指令，分为<KeywordLink nodeId="data_transfer">数据传送</KeywordLink>、<KeywordLink nodeId="arithmetic">算术运算</KeywordLink>、<KeywordLink nodeId="logical">逻辑运算</KeywordLink>、<KeywordLink nodeId="control_transfer">程序控制</KeywordLink>和<KeywordLink nodeId="bit_operation">位操作</KeywordLink>五大类。</>,
      <>掌握7种<KeywordLink nodeId="addressing_modes">寻址方式</KeywordLink>：立即、直接、寄存器、间接、变址、相对和位寻址。</>,
      <>理解<KeywordLink nodeId="instruction_timing">指令时序</KeywordLink>：大多数指令1-2个机器周期，MUL和DIV需要4个机器周期。</>,
    ],
    difficultPoints: [
      <>区分间接寻址<code>@R0</code>和寄存器寻址<code>R0</code>的差别。</>,
      <>理解<KeywordLink nodeId="bit_operation">位操作指令</KeywordLink>的特殊性：只能对可位寻址区域操作。</>,
      <>掌握条件跳转指令的标志位依赖关系。</>,
    ],
    commonMistakes: [
      <>混淆立即寻址的#号：<code>MOV A, 50H</code>和<code>MOV A, #50H</code>完全不同。</>,
      <>忘记SUBB指令会受到进位标志C的影响。</>,
      <>在位操作中使用了不可位寻址的地址。</>,
    ],
    examPoints: [
      <>各类指令的功能和格式，特别是数据传送和算术运算指令。</>,
      <>寻址方式的识别和应用场景。</>,
      <>指令执行时间的计算和程序性能分析。</>,
    ],
  },
};