/**
 * 7段数码管显示组件
 * 
 * 仿真真实的7段数码管显示器，支持十六进制显示、小数点、BCD解码等功能
 * 提供教学友好的可视化效果和交互式学习功能
 * 
 * @version 1.0
 * @date 2025-09-03
 */

'use client';

import React, { useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Monitor, Zap, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { SevenSegmentDisplayProps, SevenSegmentDisplay } from './types';

// 7段数码管段位映射 (标准共阴极配置)
const SEGMENT_MAP = {
  //   a
  //  f b
  //   g
  //  e c
  //   d  dp
  0: 0b00111111, // 0
  1: 0b00000110, // 1
  2: 0b01011011, // 2
  3: 0b01001111, // 3
  4: 0b01100110, // 4
  5: 0b01101101, // 5
  6: 0b01111101, // 6
  7: 0b00000111, // 7
  8: 0b01111111, // 8
  9: 0b01101111, // 9
  A: 0b01110111, // A
  B: 0b01111100, // b
  C: 0b00111001, // C
  D: 0b01011110, // d
  E: 0b01111001, // E
  F: 0b01110001, // F
  '-': 0b01000000, // -
  '_': 0b00001000, // _
  ' ': 0b00000000, // 空白
} as const;

// 单个数码管组件
interface SingleSegmentProps {
  display: SevenSegmentDisplay;
  size?: 'small' | 'medium' | 'large';
  commonType?: 'anode' | 'cathode';
  showLabels?: boolean;
  onClick?: () => void;
}

const SingleSegment: React.FC<SingleSegmentProps> = ({
  display,
  size = 'medium',
  commonType = 'cathode',
  showLabels = false,
  onClick
}) => {
  const segmentPattern = useMemo(() => {
    const value = display.value;
    if (typeof value === 'number') {
      const hexValue = value.toString(16).toUpperCase();
      return SEGMENT_MAP[hexValue as keyof typeof SEGMENT_MAP] || 0;
    }
    return SEGMENT_MAP[value as keyof typeof SEGMENT_MAP] || 0;
  }, [display.value]);

  const brightness = display.brightness || 1;
  const color = display.color || 'red';

  // 根据尺寸计算样式
  const sizeStyles = {
    small: { width: '60px', height: '90px', stroke: '3px' },
    medium: { width: '80px', height: '120px', stroke: '4px' },
    large: { width: '100px', height: '150px', stroke: '5px' }
  }[size];

  // 颜色映射
  const colorMap = {
    red: { on: '#ff4444', off: '#330000' },
    green: { on: '#44ff44', off: '#003300' },
    blue: { on: '#4444ff', off: '#000033' },
    amber: { on: '#ffaa00', off: '#332200' },
    white: { on: '#ffffff', off: '#333333' }
  };

  const colors = colorMap[color];

  // 判断段是否点亮
  const isSegmentOn = (bit: number) => {
    const isOn = (segmentPattern & (1 << bit)) !== 0;
    return commonType === 'cathode' ? isOn : !isOn;
  };

  // 获取段的颜色和透明度
  const getSegmentStyle = (bit: number) => {
    const isOn = isSegmentOn(bit);
    return {
      fill: isOn ? colors.on : colors.off,
      opacity: isOn ? brightness : 0.1,
      transition: 'all 0.1s ease-in-out'
    };
  };

  return (
    <TooltipProvider>
      <div 
        className={cn(
          "relative flex flex-col items-center p-2 rounded-lg border-2 transition-all cursor-pointer",
          "bg-black border-gray-600 hover:border-gray-400",
          onClick && "hover:scale-105"
        )}
        style={{ width: sizeStyles.width, height: sizeStyles.height }}
        onClick={onClick}
      >
        {/* 数码管SVG */}
        <svg 
          width="100%" 
          height="85%" 
          viewBox="0 0 100 140" 
          className="drop-shadow-lg"
        >
          {/* 段 a (顶部) */}
          <polygon 
            points="20,10 80,10 75,15 25,15" 
            style={getSegmentStyle(0)}
            strokeWidth={sizeStyles.stroke}
          />
          
          {/* 段 b (右上) */}
          <polygon 
            points="85,15 85,65 80,70 75,65 75,15" 
            style={getSegmentStyle(1)}
          />
          
          {/* 段 c (右下) */}
          <polygon 
            points="80,75 80,125 75,130 70,125 75,75" 
            style={getSegmentStyle(2)}
          />
          
          {/* 段 d (底部) */}
          <polygon 
            points="75,135 25,135 20,130 75,130" 
            style={getSegmentStyle(3)}
          />
          
          {/* 段 e (左下) */}
          <polygon 
            points="20,125 20,75 25,70 30,75 25,125" 
            style={getSegmentStyle(4)}
          />
          
          {/* 段 f (左上) */}
          <polygon 
            points="25,65 25,15 30,10 25,15 25,65" 
            style={getSegmentStyle(5)}
          />
          
          {/* 段 g (中间) */}
          <polygon 
            points="25,70 75,70 70,75 30,75" 
            style={getSegmentStyle(6)}
          />
          
          {/* 小数点 */}
          {display.decimalPoint && (
            <circle 
              cx="90" 
              cy="130" 
              r="4" 
              style={{
                fill: colors.on,
                opacity: brightness
              }}
            />
          )}
        </svg>

        {/* 显示值标签 */}
        <div className="text-xs text-gray-400 mt-1 font-mono">
          {display.hexMode ? 
            `0x${typeof display.value === 'number' ? display.value.toString(16).toUpperCase() : display.value}` :
            display.value
          }
        </div>

        {/* 段标签 (教学模式) */}
        {showLabels && (
          <div className="absolute inset-0 pointer-events-none text-xs text-gray-300">
            <span className="absolute top-1 left-1/2 transform -translate-x-1/2">a</span>
            <span className="absolute top-1/4 right-1">b</span>
            <span className="absolute bottom-1/3 right-1">c</span>
            <span className="absolute bottom-1 left-1/2 transform -translate-x-1/2">d</span>
            <span className="absolute bottom-1/3 left-1">e</span>
            <span className="absolute top-1/4 left-1">f</span>
            <span className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">g</span>
          </div>
        )}

        {/* 工具提示 */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="absolute top-0 right-0 w-full h-full" />
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-sm">
              <div>值: {display.value}</div>
              <div>段码: 0b{segmentPattern.toString(2).padStart(8, '0')}</div>
              <div>亮度: {Math.round(brightness * 100)}%</div>
              {display.decimalPoint && <div>小数点: 开</div>}
            </div>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
};

// 主要的7段数码管显示组件
const SevenSegmentDisplay: React.FC<SevenSegmentDisplayProps> = ({
  id,
  title,
  displays,
  count = displays.length,
  commonType = 'cathode',
  multiplexed = false,
  bcdDecoder = false,
  enabled = true,
  className
}) => {
  const [showLabels, setShowLabels] = React.useState(false);
  const [showSpecs, setShowSpecs] = React.useState(false);

  // 处理单个数码管点击
  const handleDigitClick = useCallback((index: number) => {
    console.log(`数码管 ${index} 被点击`);
  }, []);

  if (!enabled) {
    return null;
  }

  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Monitor className="w-4 h-4 text-blue-500" />
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Badge variant="outline" className="text-xs">
              {count}位
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-muted-foreground cursor-help" 
                       onClick={() => setShowSpecs(!showSpecs)} />
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-sm max-w-48">
                    <div>类型: {commonType === 'cathode' ? '共阴极' : '共阳极'}</div>
                    <div>解码: {bcdDecoder ? 'BCD' : '直接驱动'}</div>
                    <div>复用: {multiplexed ? '是' : '否'}</div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            
            <Zap className={cn(
              "w-4 h-4 transition-colors",
              enabled ? "text-green-500" : "text-gray-400"
            )} />
          </div>
        </div>

        {/* 控制面板 */}
        <div className="flex items-center gap-4 pt-2">
          <div className="flex items-center space-x-2">
            <Switch 
              id={`${id}-labels`} 
              checked={showLabels}
              onCheckedChange={setShowLabels}
              size="sm"
            />
            <Label htmlFor={`${id}-labels`} className="text-xs">段标签</Label>
          </div>
          
          {bcdDecoder && (
            <Badge variant="secondary" className="text-xs">
              BCD解码器
            </Badge>
          )}
          
          {multiplexed && (
            <Badge variant="secondary" className="text-xs">
              时分复用
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* 技术规格 */}
        {showSpecs && (
          <div className="mb-4 p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground">
            <div className="grid grid-cols-2 gap-2">
              <div>工作电压: 5V</div>
              <div>正向电流: 20mA</div>
              <div>段数: 7 + DP</div>
              <div>刷新频率: 100Hz</div>
            </div>
          </div>
        )}

        {/* 数码管阵列 */}
        <div className="flex justify-center items-center gap-2 flex-wrap">
          {displays.slice(0, count).map((display, index) => (
            <SingleSegment
              key={index}
              display={display}
              size="medium"
              commonType={commonType}
              showLabels={showLabels}
              onClick={() => handleDigitClick(index)}
            />
          ))}
        </div>

        {/* 状态信息 */}
        <div className="mt-4 flex justify-between text-xs text-muted-foreground">
          <span>共{count}位显示</span>
          <span>
            {multiplexed ? `复用扫描 ${Math.round(100 / count)}Hz` : '静态驱动'}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

export default SevenSegmentDisplay;