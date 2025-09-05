import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Monitor, HardDrive } from 'lucide-react';
import { cn } from '@/lib/utils';
import { type SimulatorState } from '@/lib/simulator';

interface StatusMonitorProps {
  simulatorState: SimulatorState | null;
  result: any;
  currentLine: number;
  isRunning: boolean;
  className?: string;
}

interface RegisterDisplayProps {
  name: string;
  value: string;
  isUpdating?: boolean;
  description?: string;
}

const RegisterDisplay: React.FC<RegisterDisplayProps> = ({ 
  name, 
  value, 
  isUpdating = false, 
  description 
}) => (
  <div className={cn(
    "flex items-center justify-between p-2 rounded border transition-colors",
    isUpdating && "bg-blue-50 border-blue-200"
  )}>
    <div className="flex flex-col">
      <span className="text-xs font-medium">{name}</span>
      {description && (
        <span className="text-xs text-muted-foreground">{description}</span>
      )}
    </div>
    <span className="text-xs font-mono bg-muted px-2 py-1 rounded">{value}</span>
  </div>
);

interface PSWDisplayProps {
  psw?: any;
}

const PSWDisplay: React.FC<PSWDisplayProps> = ({ psw }) => {
  const flags = [
    { name: 'CY', bit: 7, desc: '进位标志' },
    { name: 'AC', bit: 6, desc: '辅助进位' },
    { name: 'F0', bit: 5, desc: '用户标志' },
    { name: 'RS1', bit: 4, desc: '寄存器组选择1' },
    { name: 'RS0', bit: 3, desc: '寄存器组选择0' },
    { name: 'OV', bit: 2, desc: '溢出标志' },
    { name: 'P', bit: 0, desc: '奇偶标志' }
  ];

  const pswValue = psw || 0;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-1 text-xs">
        {flags.map(flag => {
          const isSet = !!(pswValue & (1 << flag.bit));
          return (
            <div 
              key={flag.name}
              className={cn(
                "text-center p-1 rounded border",
                isSet 
                  ? "bg-green-100 border-green-300 text-green-700" 
                  : "bg-gray-100 border-gray-300 text-gray-600"
              )}
              title={flag.desc}
            >
              <div className="font-mono">{flag.name}</div>
              <div className="text-xs">{isSet ? '1' : '0'}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SmartPeripheralDisplayProps {
  portValues: Record<string, string>;
  leds: boolean[];
  isRunning: boolean;
  selectedExperiment?: {
    id: string;
    title: string;
    description?: string;
  };
}

const SmartPeripheralDisplay: React.FC<SmartPeripheralDisplayProps> = ({
  portValues,
  leds,
  isRunning: _isRunning,
  selectedExperiment
}) => {
  return (
    <div className="space-y-4">
      {/* LED显示 */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-muted-foreground">LED状态 (P1口)</div>
        <div className="grid grid-cols-8 gap-1">
          {leds.map((isOn, index) => (
            <div 
              key={index}
              className={cn(
                "aspect-square rounded-full border-2 transition-all duration-300",
                isOn 
                  ? "bg-red-500 border-red-600 shadow-lg shadow-red-500/50" 
                  : "bg-gray-200 border-gray-300"
              )}
              title={`LED ${7-index}: ${isOn ? 'ON' : 'OFF'}`}
            >
              <div className="w-full h-full rounded-full flex items-center justify-center">
                <span className="text-xs font-bold text-white">
                  {7-index}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 数码管显示 (如果适用) */}
      {selectedExperiment?.id.includes('display') && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">数码管显示</div>
          <div className="bg-black p-4 rounded-lg">
            <div className="text-green-400 font-mono text-2xl text-center">
              {parseInt(portValues.P0 || '0x00', 16).toString(16).toUpperCase().padStart(2, '0')}
            </div>
          </div>
        </div>
      )}

      {/* 实验状态 */}
      {selectedExperiment && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">当前实验</div>
          <div className="p-2 bg-muted/50 rounded border">
            <div className="text-xs font-medium">{selectedExperiment.title}</div>
            {selectedExperiment.description && (
              <div className="text-xs text-muted-foreground mt-1">
                {selectedExperiment.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const StatusMonitor: React.FC<StatusMonitorProps> = ({
  simulatorState,
  result,
  currentLine,
  isRunning,
  className
}) => {
  return (
    <div className={cn("flex flex-col gap-4 h-full", className)}>
      {/* 寄存器监控 */}
      <Card className="flex-1 min-h-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Monitor className="w-4 h-4" />
            寄存器状态
          </CardTitle>
        </CardHeader>
        <CardContent className="h-[calc(100%-3.5rem)] overflow-hidden">
          <ScrollArea className="h-full">
            <div className="space-y-2 pr-4">
              {simulatorState ? (
                <>
                  <RegisterDisplay 
                    name="A (累加器)" 
                    value={`0x${simulatorState.registers?.A?.toString(16).toUpperCase().padStart(2, '0') || '00'}`}
                    isUpdating={currentLine >= 0}
                    description="主运算寄存器"
                  />
                  <RegisterDisplay 
                    name="B (寄存器)" 
                    value={`0x${simulatorState.registers?.B?.toString(16).toUpperCase().padStart(2, '0') || '00'}`}
                    description="乘除运算寄存器"
                  />
                  <RegisterDisplay 
                    name="DPTR" 
                    value={`0x${((simulatorState.registers?.DPH || 0) << 8 | (simulatorState.registers?.DPL || 0)).toString(16).toUpperCase().padStart(4, '0')}`}
                    description="数据指针"
                  />
                  <RegisterDisplay 
                    name="SP (堆栈指针)" 
                    value={`0x${simulatorState.registers?.SP?.toString(16).toUpperCase().padStart(2, '0') || '07'}`}
                    description="堆栈指针"
                  />
                  
                  <Separator className="my-3" />
                  <div className="text-xs font-medium mb-2">寄存器组 (R0-R7)</div>
                  <div className="grid grid-cols-2 gap-1">
                    {[0,1,2,3,4,5,6,7].map(i => (
                      <RegisterDisplay 
                        key={i}
                        name={`R${i}`} 
                        value={`0x${(simulatorState.registers?.[`R${i}`] || 0).toString(16).toUpperCase().padStart(2, '0')}`}
                      />
                    ))}
                  </div>
                  
                  <Separator className="my-3" />
                  <div className="text-xs font-medium mb-2">程序状态字 (PSW)</div>
                  <PSWDisplay psw={simulatorState.psw} />
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Monitor className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">等待程序执行...</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* 端口和外设状态 */}
      <Card className="flex-1 min-h-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <HardDrive className="w-4 h-4" />
            I/O端口 & 外设
          </CardTitle>
        </CardHeader>
        <CardContent className="h-[calc(100%-3.5rem)] overflow-hidden">
          {result ? (
            <Tabs defaultValue="ports" className="h-full flex flex-col">
              <TabsList className="grid w-full grid-cols-2 flex-none">
                <TabsTrigger value="ports">端口状态</TabsTrigger>
                <TabsTrigger value="peripherals">外设显示</TabsTrigger>
              </TabsList>
              
              <TabsContent value="ports" className="mt-4 h-[calc(100%-4rem)]">
                <ScrollArea className="h-full">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      {['P0', 'P1', 'P2', 'P3'].map(port => {
                        // 优先从result中获取端口值，其次从simulatorState获取
                        const resultPortValues = result?.portValues as Record<string, string> | undefined;
                        const statePortValues = simulatorState?.portValues;
                        let portValue = '0xFF';
                        
                        if (resultPortValues?.[port]) {
                          portValue = resultPortValues[port];
                        } else if (statePortValues?.[port as keyof typeof statePortValues] !== undefined) {
                          portValue = '0x' + statePortValues[port as keyof typeof statePortValues].toString(16).toUpperCase().padStart(2, '0');
                        }
                        
                        return (
                          <RegisterDisplay 
                            key={port}
                            name={port} 
                            value={portValue}
                            description={`${port}口状态`}
                            isUpdating={isRunning}
                          />
                        );
                      })}
                    </div>
                    
                    {/* 端口位状态显示 */}
                    <div className="mt-4 space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">P1口位状态</div>
                      <div className="grid grid-cols-8 gap-1 text-xs">
                        {[7,6,5,4,3,2,1,0].map(bit => {
                          // 优先从result中获取P1值，其次从simulatorState获取
                          const resultPortValues = result?.portValues as Record<string, string> | undefined;
                          const statePortValues = simulatorState?.portValues;
                          let p1Value = 0xFF;
                          
                          if (resultPortValues?.P1) {
                            p1Value = parseInt(resultPortValues.P1.replace('0x', ''), 16);
                          } else if (statePortValues?.P1 !== undefined) {
                            p1Value = statePortValues.P1;
                          }
                          
                          const isLow = !((p1Value >> bit) & 1);
                          return (
                            <div 
                              key={bit}
                              className={cn(
                                "text-center p-1 rounded border transition-colors",
                                isLow 
                                  ? "bg-green-100 border-green-300 text-green-700" 
                                  : "bg-gray-100 border-gray-300 text-gray-600"
                              )}
                            >
                              <div className="font-mono">P1.{bit}</div>
                              <div className="text-xs">{isLow ? '0' : '1'}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>
              
              <TabsContent value="peripherals" className="mt-4 h-[calc(100%-4rem)]">
                <ScrollArea className="h-full">
                  <div className="pr-4">
                    {/* 智能外设显示 - 根据端口状态自动检测 */}
                    {(simulatorState?.portValues || result?.portValues) ? (
                      <SmartPeripheralDisplay 
                        portValues={{
                          P0: result?.portValues?.P0 || `0x${(simulatorState?.portValues?.P0 || 0xFF).toString(16).toUpperCase().padStart(2, '0')}`,
                          P1: result?.portValues?.P1 || `0x${(simulatorState?.portValues?.P1 || 0xFF).toString(16).toUpperCase().padStart(2, '0')}`,
                          P2: result?.portValues?.P2 || `0x${(simulatorState?.portValues?.P2 || 0xFF).toString(16).toUpperCase().padStart(2, '0')}`,
                          P3: result?.portValues?.P3 || `0x${(simulatorState?.portValues?.P3 || 0xFF).toString(16).toUpperCase().padStart(2, '0')}`,
                        }}
                        leds={result?.leds || Array.from({ length: 8 }, (_, i) => ((simulatorState?.portValues?.P1 || 0xFF) >> (7 - i) & 1) === 0)}
                        isRunning={isRunning}
                      />
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <HardDrive className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">暂无外设输出</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <HardDrive className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">等待程序执行...</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StatusMonitor;
export { RegisterDisplay, PSWDisplay, SmartPeripheralDisplay };