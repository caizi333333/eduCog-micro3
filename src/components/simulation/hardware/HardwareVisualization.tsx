/**
 * 硬件可视化主容器组件
 * 
 * 集成所有硬件外设可视化组件，提供统一的状态管理和同步机制
 * 支持动态配置、实时更新和教学模式
 * 
 * @version 1.0
 * @date 2025-09-03
 */

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { 
  Monitor, 
  Settings, 
  Zap, 
  Eye, 
  EyeOff, 
  RotateCcw, 
  Maximize2,
  Grid3X3
} from 'lucide-react';

// 导入硬件组件
import SevenSegmentDisplay from './SevenSegmentDisplay';
import LEDArray from './LEDArray';

// 导入类型定义
import type { 
  HardwareVisualizationConfig,
  HardwareStateSync,
  SevenSegmentDisplay as SevenSegmentDisplayType,
  LEDState,
  PortState
} from './types';

interface HardwareVisualizationProps {
  /** 仿真器状态 */
  simulatorState: any;
  /** 配置选项 */
  config?: Partial<HardwareVisualizationConfig>;
  /** 是否启用 */
  enabled?: boolean;
  /** 自定义样式 */
  className?: string;
  /** 状态更新回调 */
  onStateUpdate?: (state: any) => void;
}

// 默认配置
const DEFAULT_CONFIG: HardwareVisualizationConfig = {
  enabledComponents: ['seven-segment', 'led-array', 'ports'],
  layout: {
    columns: 2,
    gap: 16,
    draggable: false
  },
  globalUpdateFrequency: 100,
  theme: {
    background: 'transparent',
    foreground: 'inherit',
    accent: '#3b82f6',
    border: '#e5e7eb'
  },
  performance: {
    virtualization: true,
    maxFPS: 60,
    lowPowerMode: false
  }
};

const HardwareVisualization: React.FC<HardwareVisualizationProps> = ({
  simulatorState,
  config: configProp,
  enabled = true,
  className,
  onStateUpdate
}) => {
  // 合并配置
  const config = useMemo(() => ({
    ...DEFAULT_CONFIG,
    ...configProp,
    layout: { ...DEFAULT_CONFIG.layout, ...configProp?.layout },
    theme: { ...DEFAULT_CONFIG.theme, ...configProp?.theme },
    performance: { ...DEFAULT_CONFIG.performance, ...configProp?.performance }
  }), [configProp]);

  // 组件状态
  const [activeTab, setActiveTab] = useState('overview');
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [updateCounter, setUpdateCounter] = useState(0);

  // 硬件状态
  const [hardwareState, setHardwareState] = useState({
    sevenSegment: [] as SevenSegmentDisplayType[],
    leds: [] as LEDState[],
    ports: [] as PortState[]
  });

  // 从仿真器状态更新硬件显示
  const updateFromSimulator = useCallback((simState: any) => {
    if (!simState) return;

    const newHardwareState = {
      // 更新7段数码管 - 从端口P0获取数据
      sevenSegment: [
        {
          value: simState.portValues?.P0 ? parseInt(simState.portValues.P0, 16) : 0,
          decimalPoint: false,
          brightness: 1,
          color: 'red' as const,
          hexMode: true
        },
        {
          value: simState.portValues?.P1 ? parseInt(simState.portValues.P1, 16) : 0,
          decimalPoint: false,
          brightness: 1,
          color: 'green' as const,
          hexMode: true
        }
      ],

      // 更新LED阵列 - 从端口P1获取8位LED状态
      leds: Array.from({ length: 8 }, (_, index) => {
        const p1Value = simState.portValues?.P1 ? parseInt(simState.portValues.P1, 16) : 0xFF;
        const isOn = (p1Value & (1 << index)) === 0; // 8051低电平点亮LED
        
        return {
          index,
          on: isOn,
          color: 'red' as const,
          brightness: isOn ? 1 : 0.1
        };
      }),

      // 更新端口状态
      ports: [
        {
          name: 'P0',
          value: simState.portValues?.P0 ? parseInt(simState.portValues.P0, 16) : 0xFF,
          bits: Array.from({ length: 8 }, (_, i) => {
            const value = simState.portValues?.P0 ? parseInt(simState.portValues.P0, 16) : 0xFF;
            return (value & (1 << i)) !== 0;
          })
        },
        {
          name: 'P1',
          value: simState.portValues?.P1 ? parseInt(simState.portValues.P1, 16) : 0xFF,
          bits: Array.from({ length: 8 }, (_, i) => {
            const value = simState.portValues?.P1 ? parseInt(simState.portValues.P1, 16) : 0xFF;
            return (value & (1 << i)) !== 0;
          })
        },
        {
          name: 'P2',
          value: simState.portValues?.P2 ? parseInt(simState.portValues.P2, 16) : 0xFF,
          bits: Array.from({ length: 8 }, (_, i) => {
            const value = simState.portValues?.P2 ? parseInt(simState.portValues.P2, 16) : 0xFF;
            return (value & (1 << i)) !== 0;
          })
        },
        {
          name: 'P3',
          value: simState.portValues?.P3 ? parseInt(simState.portValues.P3, 16) : 0xFF,
          bits: Array.from({ length: 8 }, (_, i) => {
            const value = simState.portValues?.P3 ? parseInt(simState.portValues.P3, 16) : 0xFF;
            return (value & (1 << i)) !== 0;
          })
        }
      ]
    };

    setHardwareState(newHardwareState);
    setUpdateCounter(prev => prev + 1);
    onStateUpdate?.(newHardwareState);
  }, [onStateUpdate]);

  // 监听仿真器状态变化
  useEffect(() => {
    updateFromSimulator(simulatorState);
  }, [simulatorState, updateFromSimulator]);

  // 重置硬件状态
  const resetHardware = useCallback(() => {
    const resetState = {
      sevenSegment: [
        { value: 0, decimalPoint: false, brightness: 1, color: 'red' as const, hexMode: true },
        { value: 0, decimalPoint: false, brightness: 1, color: 'green' as const, hexMode: true }
      ],
      leds: Array.from({ length: 8 }, (_, index) => ({
        index,
        on: false,
        color: 'red' as const,
        brightness: 0.1
      })),
      ports: ['P0', 'P1', 'P2', 'P3'].map(name => ({
        name,
        value: 0xFF,
        bits: Array(8).fill(true)
      }))
    };

    setHardwareState(resetState);
    onStateUpdate?.(resetState);
  }, [onStateUpdate]);

  // 端口状态显示组件
  const PortDisplay: React.FC<{ port: PortState }> = ({ port }) => (
    <div className="p-3 border rounded-lg space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">{port.name}</h4>
        <Badge variant="outline" className="text-xs">
          0x{port.value.toString(16).toUpperCase().padStart(2, '0')}
        </Badge>
      </div>
      
      <div className="grid grid-cols-8 gap-1">
        {port.bits.map((bit, index) => (
          <div
            key={index}
            className={cn(
              "w-6 h-6 rounded border text-xs flex items-center justify-center font-mono",
              bit 
                ? "bg-green-100 border-green-300 text-green-800" 
                : "bg-red-100 border-red-300 text-red-800"
            )}
            title={`${port.name}.${index}: ${bit ? '1' : '0'}`}
          >
            {bit ? '1' : '0'}
          </div>
        ))}
      </div>
      
      <div className="text-xs text-muted-foreground text-center">
        位7 ← → 位0
      </div>
    </div>
  );

  if (!enabled) {
    return null;
  }

  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Monitor className="w-4 h-4 text-blue-500" />
            <CardTitle className="text-sm font-medium">硬件可视化</CardTitle>
            <Badge variant="secondary" className="text-xs">
              更新: {updateCounter}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              className="text-xs"
            >
              <Settings className="w-3 h-3" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={resetHardware}
              className="text-xs"
            >
              <RotateCcw className="w-3 h-3" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs"
            >
              {isExpanded ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            </Button>
          </div>
        </div>

        {/* 设置面板 */}
        {showSettings && (
          <div className="pt-3 space-y-3 border-t">
            <div className="flex items-center space-x-2">
              <Switch 
                id="auto-update"
                defaultChecked={true}
              />
              <Label htmlFor="auto-update" className="text-xs">自动更新</Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch 
                id="educational-mode"
                defaultChecked={false}
              />
              <Label htmlFor="educational-mode" className="text-xs">教学模式</Label>
            </div>

            <div className="text-xs text-muted-foreground">
              更新频率: {config.globalUpdateFrequency}ms
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-0">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4 text-xs">
            <TabsTrigger value="overview" className="text-xs">概览</TabsTrigger>
            <TabsTrigger value="display" className="text-xs">显示器</TabsTrigger>
            <TabsTrigger value="leds" className="text-xs">LED</TabsTrigger>
            <TabsTrigger value="ports" className="text-xs">端口</TabsTrigger>
          </TabsList>

          {/* 概览标签页 */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 gap-4">
              {/* 快速状态 */}
              <div className="p-3 bg-muted/50 rounded-lg">
                <h4 className="text-sm font-medium mb-2">系统状态</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>7段显示器: {hardwareState.sevenSegment.length}个</div>
                  <div>LED阵列: {hardwareState.leds.filter(led => led.on).length}/8 点亮</div>
                  <div>端口状态: 正常</div>
                  <div>更新率: {config.globalUpdateFrequency}ms</div>
                </div>
              </div>

              {/* 迷你端口显示 */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium">端口快览</h4>
                <div className="grid grid-cols-2 gap-2">
                  {hardwareState.ports.slice(0, 2).map(port => (
                    <div key={port.name} className="text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span>{port.name}</span>
                        <code>0x{port.value.toString(16).toUpperCase().padStart(2, '0')}</code>
                      </div>
                      <div className="flex gap-0.5">
                        {port.bits.map((bit, i) => (
                          <div 
                            key={i}
                            className={cn(
                              "w-3 h-3 rounded-sm",
                              bit ? "bg-green-400" : "bg-red-400"
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* 7段数码管标签页 */}
          <TabsContent value="display" className="mt-4">
            <SevenSegmentDisplay
              id="main-display"
              title="双位数码管"
              displays={hardwareState.sevenSegment}
              count={2}
              commonType="cathode"
              bcdDecoder={false}
            />
          </TabsContent>

          {/* LED阵列标签页 */}
          <TabsContent value="leds" className="mt-4">
            <LEDArray
              id="main-leds"
              title="8位LED阵列"
              leds={hardwareState.leds}
              layout="linear"
              ledSize="medium"
              animation="none"
            />
          </TabsContent>

          {/* 端口状态标签页 */}
          <TabsContent value="ports" className="space-y-3 mt-4">
            {hardwareState.ports.map(port => (
              <PortDisplay key={port.name} port={port} />
            ))}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default HardwareVisualization;