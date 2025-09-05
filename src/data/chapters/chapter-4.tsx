/**
 * Chapter 4: 中断系统
 * Separated content for lazy loading
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Share2, Zap, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { KeywordLink } from '@/components/course/KeywordLink';
import { EnrichmentCard } from '@/components/course/EnrichmentCard';
import { handleCopy } from '@/lib/utils';

export const chapter4Content = {
  content: (
    <>
      <p>
        中断系统是8051的"神经系统"，让微控制器能够及时响应外部事件，实现真正的实时控制。想象一下，如果没有中断，CPU就像一个只会按部就班工作的机器人，无法应对突发情况。
      </p>
      <p>
        8051有<strong>5个中断源</strong>，按优先级从高到低排列：
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2">外部中断</h4>
          <div className="space-y-2 text-sm">
            <div><strong><KeywordLink nodeId="int0">INT0</KeywordLink></strong> (P3.2) - 优先级最高</div>
            <div><strong><KeywordLink nodeId="int1">INT1</KeywordLink></strong> (P3.3) - 优先级第三</div>
            <div className="text-xs text-muted-foreground">可设置为电平触发或边沿触发</div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2">内部中断</h4>
          <div className="space-y-2 text-sm">
            <div><strong><KeywordLink nodeId="timer0">定时器T0</KeywordLink></strong> - 优先级第二</div>
            <div><strong><KeywordLink nodeId="timer1">定时器T1</KeywordLink></strong> - 优先级第四</div>
            <div><strong><KeywordLink nodeId="serial">串行口</KeywordLink></strong> - 优先级最低</div>
          </div>
        </div>
      </div>
      <p>
        <strong><KeywordLink nodeId="interrupt_control">中断控制</KeywordLink></strong>通过几个关键寄存器实现：
      </p>
      <div className="rounded-lg bg-background/50 my-6">
        <div className="flex items-center justify-between px-4 py-2 border-b">
          <h3 className="text-sm font-semibold text-primary">中断控制寄存器</h3>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <h4 className="font-semibold mb-2"><KeywordLink nodeId="ie_register">IE寄存器</KeywordLink> (A8H) - 中断允许控制</h4>
            <div className="font-mono text-xs grid grid-cols-8 gap-1 mb-2">
              <div className="text-center border p-1">EA</div>
              <div className="text-center border p-1">-</div>
              <div className="text-center border p-1">ET2</div>
              <div className="text-center border p-1">ES</div>
              <div className="text-center border p-1">ET1</div>
              <div className="text-center border p-1">EX1</div>
              <div className="text-center border p-1">ET0</div>
              <div className="text-center border p-1">EX0</div>
            </div>
            <div className="text-xs text-muted-foreground">
              EA=1时总中断开放，各位分别控制对应中断源的开放
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-2"><KeywordLink nodeId="ip_register">IP寄存器</KeywordLink> (B8H) - 中断优先级控制</h4>
            <div className="text-xs text-muted-foreground">
              设置各中断源的优先级：0=低优先级，1=高优先级
            </div>
          </div>
        </div>
      </div>
      <p>
        <strong><KeywordLink nodeId="interrupt_process">中断处理过程</KeywordLink></strong>遵循严格的时序：
      </p>
      <ol className="list-decimal list-inside ml-4 my-4 space-y-2">
        <li><strong>中断请求：</strong>中断源向CPU发出中断请求信号</li>
        <li><strong>中断响应：</strong>CPU检查中断条件，保存断点地址到堆栈</li>
        <li><strong>中断服务：</strong>跳转到中断服务程序执行</li>
        <li><strong>中断返回：</strong>执行RETI指令，恢复断点继续执行</li>
      </ol>
      <EnrichmentCard icon={<Zap className="w-5 h-5" />} title="实战案例：基于中断的按键检测系统">
        <p>传统的按键检测需要CPU不断查询，效率低下。使用外部中断可以实现高效的按键响应：</p>
        <div className="mt-3 p-3 bg-muted rounded font-mono text-sm">
          <div>; 主程序初始化</div>
          <div>SETB EX0           ; 开放外部中断0</div>
          <div>SETB IT0           ; 设置为边沿触发</div>
          <div>SETB EA            ; 开放总中断</div>
          <div className="mt-2">; 外部中断0服务程序 (地址0003H)</div>
          <div>ORG 0003H</div>
          <div>PUSH ACC           ; 保护现场</div>
          <div>PUSH PSW</div>
          <div>; 按键处理代码</div>
          <div>CPL P1.0           ; 翻转LED状态</div>
          <div>POP PSW            ; 恢复现场</div>
          <div>POP ACC</div>
          <div>RETI               ; 中断返回</div>
        </div>
        <p className="mt-3 text-sm">这种方式让CPU可以专心处理主任务，只在按键按下时才响应，大大提高了系统效率。</p>
      </EnrichmentCard>
      <p>
        <strong><KeywordLink nodeId="interrupt_nesting">中断嵌套</KeywordLink></strong>是8051中断系统的高级特性。高优先级中断可以打断低优先级中断的执行，但同级中断不能相互打断。这需要程序员合理设计中断优先级，避免<KeywordLink nodeId="interrupt_conflict">中断冲突</KeywordLink>。
      </p>
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 my-6">
        <div className="flex items-start">
          <AlertTriangle className="w-5 h-5 text-yellow-400 mr-2 mt-0.5" />
          <div>
            <h4 className="font-semibold text-yellow-800">中断编程注意事项</h4>
            <ul className="mt-2 text-sm text-yellow-700 space-y-1">
              <li>• 中断服务程序要尽可能短小精悍</li>
              <li>• 必须保护和恢复使用的寄存器</li>
              <li>• 使用RETI而不是RET指令返回</li>
              <li>• 避免在中断中进行复杂的浮点运算</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <Button asChild variant="outline" size="sm">
          <Link href="/simulation?example=interrupt_demo">
            <Zap className="mr-2 h-4 w-4" />
            中断仿真演示
          </Link>
        </Button>
      </div>
    </>
  ),
  highlights: {
    keyPoints: [
      <>8051有5个中断源：<KeywordLink nodeId="int0">INT0</KeywordLink>、<KeywordLink nodeId="timer0">T0</KeywordLink>、<KeywordLink nodeId="int1">INT1</KeywordLink>、<KeywordLink nodeId="timer1">T1</KeywordLink>、<KeywordLink nodeId="serial">串行口</KeywordLink>，优先级依次降低。</>,
      <><KeywordLink nodeId="ie_register">IE寄存器</KeywordLink>控制中断开放，<KeywordLink nodeId="ip_register">IP寄存器</KeywordLink>设置中断优先级。</>,
      <>中断处理过程：请求→响应→服务→返回，必须使用<code>RETI</code>指令返回。</>,
    ],
    difficultPoints: [
      <>理解<KeywordLink nodeId="interrupt_nesting">中断嵌套</KeywordLink>：高优先级可打断低优先级，同级不能相互打断。</>,
      <>掌握中断向量地址：INT0(0003H)、T0(000BH)、INT1(0013H)、T1(001BH)、串行口(0023H)。</>,
      <>区分<code>RETI</code>和<code>RET</code>：RETI会清除中断优先级锁存器。</>,
    ],
    commonMistakes: [
      <>忘记设置EA位，导致所有中断都无法响应。</>,
      <>中断服务程序中没有保护和恢复使用的寄存器。</>,
      <>使用RET而不是RETI从中断服务程序返回。</>,
    ],
    examPoints: [
      <>5个中断源的优先级顺序和中断向量地址。</>,
      <>IE和IP寄存器各位的功能和设置方法。</>,
      <>中断处理的完整流程和编程要点。</>,
    ],
  },
};