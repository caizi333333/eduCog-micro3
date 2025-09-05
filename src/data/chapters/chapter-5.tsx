/**
 * Chapter 5: 定时器/计数器
 * Separated content for lazy loading
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Share2, Clock, BarChart3 } from 'lucide-react';
import Link from 'next/link';
import { KeywordLink } from '@/components/course/KeywordLink';
import { EnrichmentCard } from '@/components/course/EnrichmentCard';
import { handleCopy } from '@/lib/utils';

export const chapter5Content = {
  content: (
    <>
      <p>
        定时器/计数器是8051的"时间管家"，它们不仅能精确计时，还能统计外部事件。这两个16位的多功能模块是实现精确控制和测量的核心工具。
      </p>
      <p>
        8051内置<strong>两个16位定时器/计数器</strong>：<KeywordLink nodeId="timer0">T0</KeywordLink>和<KeywordLink nodeId="timer1">T1</KeywordLink>，每个都可以工作在4种不同的模式下，适应各种应用需求。
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2">定时器模式</h4>
          <div className="space-y-2 text-sm">
            <div>• <strong>时钟源：</strong>内部时钟（fosc/12）</div>
            <div>• <strong>功能：</strong>精确延时、PWM生成</div>
            <div>• <strong>应用：</strong>LED闪烁、蜂鸣器控制</div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2">计数器模式</h4>
          <div className="space-y-2 text-sm">
            <div>• <strong>时钟源：</strong>外部脉冲（T0/T1引脚）</div>
            <div>• <strong>功能：</strong>事件计数、频率测量</div>
            <div>• <strong>应用：</strong>转速测量、产品计数</div>
          </div>
        </div>
      </div>
      <p>
        <strong><KeywordLink nodeId="timer_control">定时器控制</KeywordLink></strong>通过两个关键寄存器实现：
      </p>
      <div className="rounded-lg bg-background/50 my-6">
        <div className="flex items-center justify-between px-4 py-2 border-b">
          <h3 className="text-sm font-semibold text-primary">定时器控制寄存器</h3>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <h4 className="font-semibold mb-2"><KeywordLink nodeId="tmod_register">TMOD寄存器</KeywordLink> (89H) - 工作方式控制</h4>
            <div className="font-mono text-xs grid grid-cols-8 gap-1 mb-2">
              <div className="text-center border p-1">GATE</div>
              <div className="text-center border p-1">C/T</div>
              <div className="text-center border p-1">M1</div>
              <div className="text-center border p-1">M0</div>
              <div className="text-center border p-1">GATE</div>
              <div className="text-center border p-1">C/T</div>
              <div className="text-center border p-1">M1</div>
              <div className="text-center border p-1">M0</div>
            </div>
            <div className="text-xs text-muted-foreground grid grid-cols-2 gap-4">
              <div>高4位控制T1</div>
              <div>低4位控制T0</div>
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-2"><KeywordLink nodeId="tcon_register">TCON寄存器</KeywordLink> (88H) - 运行控制</h4>
            <div className="text-xs space-y-1">
              <div><strong>TR1, TR0:</strong> 定时器启动控制位</div>
              <div><strong>TF1, TF0:</strong> 定时器溢出标志位</div>
            </div>
          </div>
        </div>
      </div>
      <p>
        <strong><KeywordLink nodeId="timer_modes">四种工作模式</KeywordLink></strong>各有特色：
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2">模式0 - 13位定时器</h4>
          <div className="text-sm space-y-1">
            <div>• TL低5位 + TH8位 = 13位计数</div>
            <div>• 兼容8048，现在很少使用</div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2">模式1 - 16位定时器</h4>
          <div className="text-sm space-y-1">
            <div>• TL + TH = 16位计数器</div>
            <div>• 最常用模式，精度高</div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2">模式2 - 8位自动重装</h4>
          <div className="text-sm space-y-1">
            <div>• TL计数，TH存初值</div>
            <div>• 溢出后自动重装，适合波特率</div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold text-primary mb-2">模式3 - 双8位定时器</h4>
          <div className="text-sm space-y-1">
            <div>• 仅T0可用，分成两个独立定时器</div>
            <div>• TL0和TH0独立工作</div>
          </div>
        </div>
      </div>
      <EnrichmentCard icon={<Clock className="w-5 h-5" />} title="实战案例：精确1秒定时器设计">
        <p>设计一个精确的1秒定时器，用于数字时钟显示：</p>
        <div className="mt-3 p-3 bg-muted rounded font-mono text-sm">
          <div>; 假设晶振频率12MHz，机器周期1μs</div>
          <div>; 1秒需要1,000,000个机器周期</div>
          <div>; 使用50ms × 20次 = 1秒</div>
          <div className="mt-2">MOV TMOD, #01H     ; T0工作在模式1</div>
          <div>MOV R0, #20        ; 设置计数次数</div>
          <div className="mt-2">LOOP:</div>
          <div className="ml-4">MOV TH0, #3CH      ; 50ms定时初值</div>
          <div className="ml-4">MOV TL0, #0B0H     ; 65536-50000=15536=3CB0H</div>
          <div className="ml-4">SETB TR0           ; 启动定时器</div>
          <div className="ml-4">JNB TF0, $         ; 等待溢出</div>
          <div className="ml-4">CLR TF0            ; 清除溢出标志</div>
          <div className="ml-4">CLR TR0            ; 停止定时器</div>
          <div className="ml-4">DJNZ R0, LOOP      ; 重复20次</div>
          <div className="mt-2">; 1秒时间到，执行相应操作</div>
        </div>
        <p className="mt-3 text-sm">这种分段定时的方法既保证了精度，又避免了16位计数器的溢出问题。</p>
      </EnrichmentCard>
      <p>
        <strong><KeywordLink nodeId="timer_applications">定时器应用技巧</KeywordLink></strong>：
      </p>
      <ul className="list-disc list-inside ml-4 my-4 space-y-2">
        <li><strong>PWM波形生成：</strong>利用定时器中断改变输出电平，产生可调占空比的PWM信号</li>
        <li><strong>精确延时：</strong>比软件延时更准确，不受程序执行速度影响</li>
        <li><strong>事件计数：</strong>统计外部脉冲数量，如转速测量、产品计数</li>
        <li><strong>波特率生成：</strong>T1的模式2特别适合为串行通信提供波特率时钟</li>
      </ul>
      <div className="mt-6 flex justify-end">
        <Button asChild variant="outline" size="sm">
          <Link href="/simulation?example=timer_demo">
            <BarChart3 className="mr-2 h-4 w-4" />
            定时器仿真
          </Link>
        </Button>
      </div>
    </>
  ),
  highlights: {
    keyPoints: [
      <>8051有两个16位定时器/计数器<KeywordLink nodeId="timer0">T0</KeywordLink>和<KeywordLink nodeId="timer1">T1</KeywordLink>，可工作在定时器或计数器模式。</>,
      <><KeywordLink nodeId="tmod_register">TMOD寄存器</KeywordLink>设置工作方式，<KeywordLink nodeId="tcon_register">TCON寄存器</KeywordLink>控制启停和标志。</>,
      <>四种工作模式：13位(模式0)、16位(模式1)、8位自动重装(模式2)、双8位(模式3)。</>,
    ],
    difficultPoints: [
      <>理解<KeywordLink nodeId="timer_modes">模式2的自动重装</KeywordLink>机制：TL计数，溢出后自动从TH重装。</>,
      <>掌握定时初值的计算：初值 = 最大计数值 - 所需计数值。</>,
      <>区分定时器模式和计数器模式：C/T位控制时钟源选择。</>,
    ],
    commonMistakes: [
      <>忘记清除溢出标志TF，导致程序逻辑错误。</>,
      <>定时初值计算错误，特别是16位数的高低字节设置。</>,
      <>在中断服务程序中忘记重新设置定时初值。</>,
    ],
    examPoints: [
      <>TMOD和TCON寄存器各位的功能和设置方法。</>,
      <>四种工作模式的特点和适用场合。</>,
      <>定时初值的计算方法和定时精度分析。</>,
    ],
  },
};