
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Led from './Led';
import { SevenSegmentDisplay } from './SevenSegmentDisplay';
import { WaveformChart } from './WaveformChart';

interface PortValues {
  P0?: string;
  P1?: string;
  P2?: string;
  P3?: string;
  [key: string]: string | undefined;
}

interface PeripheralsPanelProps {
  portValues: PortValues;
  isAnimating: boolean;
}

export const PeripheralsPanel = ({ portValues, isAnimating }: PeripheralsPanelProps) => {
  const p1Value = portValues.P1 ? parseInt(portValues.P1, 16) : 0xFF;
  const p0Value = portValues.P0 ? parseInt(portValues.P0, 16) : 0xFF;
  
  // 7段码到数字的映射（共阴数码管）
  const segmentToDigit = (value: number): string => {
    const segmentMap: { [key: number]: string } = {
      0x3F: '0', 0x06: '1', 0x5B: '2', 0x4F: '3',
      0x66: '4', 0x6D: '5', 0x7D: '6', 0x07: '7',
      0x7F: '8', 0x6F: '9', 0x77: 'A', 0x7C: 'B',
      0x39: 'C', 0x5E: 'D', 0x79: 'E', 0x71: 'F',
      0x00: ' ', 0xFF: ' '
    };
    return segmentMap[value] || ' ';
  };

  const leds = Array.from({ length: 8 }, (_, i) => ((p1Value >> (7 - i)) & 1) === 0);

  // const show7Segment = p0Value !== 0xFF;

  const waveformData = [
    { time: 0, value: (p1Value >> 0) & 1 },
    { time: 10, value: (p1Value >> 0) & 1 },
    { time: 20, value: 1 },
    { time: 30, value: 0 },
    { time: 40, value: 1 },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>外设面板</CardTitle>
        <CardDescription>动态显示连接到端口的硬件</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="leds">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="leds">LEDs (P1)</TabsTrigger>
            <TabsTrigger value="display">数码管 (P0)</TabsTrigger>
            <TabsTrigger value="analyzer">逻辑分析仪</TabsTrigger>
          </TabsList>
          <TabsContent value="leds">
            <div className="flex justify-around items-center p-4">
              {leds.map((on, i) => (
                <Led key={i} on={on} index={7 - i} isAnimating={isAnimating} />
              ))}
            </div>
          </TabsContent>
          <TabsContent value="display">
            <div className="flex justify-center p-4">
              {p0Value !== 0xFF ? (
                <SevenSegmentDisplay digit={segmentToDigit(p0Value)} isActive={true} />
              ) : (
                <p className="text-muted-foreground">P0端口无输出</p>
              )}
            </div>
          </TabsContent>
          <TabsContent value="analyzer" className="h-64">
            <WaveformChart data={waveformData} isAnimating={isAnimating} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
