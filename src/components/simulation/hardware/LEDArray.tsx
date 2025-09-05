/**
 * LED阵列显示组件
 * 
 * 模拟各种LED阵列配置：线性、矩阵、圆形排列
 * 支持多种颜色、亮度调节和动画效果
 * 
 * @version 1.0
 * @date 2025-09-03
 */

'use client';

import React, { useMemo, useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Lightbulb, Grid, RotateCcw, Play, Pause } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { LEDArrayProps, LEDState } from './types';

// 单个LED组件
interface SingleLEDProps {
  led: LEDState;
  size: number;
  onClick?: (index: number) => void;
  onHover?: (index: number, isHovered: boolean) => void;
}

const SingleLED: React.FC<SingleLEDProps> = ({
  led,
  size,
  onClick,
  onHover
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const colorMap = {
    red: { on: '#ff4444', off: '#331111' },
    green: { on: '#44ff44', off: '#113311' },
    blue: { on: '#4444ff', off: '#111133' },
    amber: { on: '#ffaa00', off: '#332200' },
    white: { on: '#ffffff', off: '#333333' }
  };

  const colors = colorMap[led.color || 'red'];
  const brightness = led.brightness || 1;
  const isOn = led.on;

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
    onHover?.(led.index, true);
  }, [led.index, onHover]);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
    onHover?.(led.index, false);
  }, [led.index, onHover]);

  const handleClick = useCallback(() => {
    onClick?.(led.index);
  }, [led.index, onClick]);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              "relative cursor-pointer transition-all duration-200",
              isHovered && "scale-110"
            )}
            style={{ width: size, height: size }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onClick={handleClick}
          >
            {/* LED外壳 */}
            <div
              className="w-full h-full rounded-full border-2 border-gray-600 shadow-inner"
              style={{
                background: `radial-gradient(circle at 30% 30%, ${isOn ? colors.on : colors.off}, ${isOn ? colors.on + '88' : colors.off})`
              }}
            >
              {/* 高光效果 */}
              {isOn && (
                <div
                  className="absolute top-1 left-1 w-1/3 h-1/3 rounded-full"
                  style={{
                    background: 'rgba(255, 255, 255, 0.4)',
                    opacity: brightness
                  }}
                />
              )}

              {/* 光晕效果 */}
              {isOn && (
                <div
                  className="absolute -inset-1 rounded-full blur-sm -z-10"
                  style={{
                    background: colors.on,
                    opacity: brightness * 0.3
                  }}
                />
              )}
            </div>

            {/* LED索引标签 */}
            <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 text-xs text-muted-foreground font-mono">
              {led.index}
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-sm">
            <div>LED {led.index}</div>
            <div>状态: {isOn ? '开' : '关'}</div>
            <div>颜色: {led.color || 'red'}</div>
            <div>亮度: {Math.round(brightness * 100)}%</div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// LED阵列布局组件
interface LEDLayoutProps {
  leds: LEDState[];
  layout: 'linear' | 'matrix' | 'circular';
  matrixSize?: { rows: number; cols: number };
  ledSize: number;
  animation: string;
  onLEDClick?: (index: number) => void;
  onLEDHover?: (index: number, isHovered: boolean) => void;
}

const LEDLayout: React.FC<LEDLayoutProps> = ({
  leds,
  layout,
  matrixSize,
  ledSize,
  animation,
  onLEDClick,
  onLEDHover
}) => {
  // 线性排列
  if (layout === 'linear') {
    return (
      <div className="flex flex-wrap justify-center gap-2 p-4">
        {leds.map((led) => (
          <SingleLED
            key={led.index}
            led={led}
            size={ledSize}
            onClick={onLEDClick}
            onHover={onLEDHover}
          />
        ))}
      </div>
    );
  }

  // 矩阵排列
  if (layout === 'matrix' && matrixSize) {
    const { rows, cols } = matrixSize;
    const matrix: LEDState[][] = [];
    
    // 构建矩阵
    for (let row = 0; row < rows; row++) {
      matrix[row] = [];
      for (let col = 0; col < cols; col++) {
        const index = row * cols + col;
        matrix[row][col] = leds[index] || { index, on: false };
      }
    }

    return (
      <div className="flex flex-col items-center gap-1 p-4">
        {matrix.map((row, rowIndex) => (
          <div key={rowIndex} className="flex gap-1">
            {row.map((led, colIndex) => (
              <SingleLED
                key={`${rowIndex}-${colIndex}`}
                led={led}
                size={ledSize}
                onClick={onLEDClick}
                onHover={onLEDHover}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  // 圆形排列
  if (layout === 'circular') {
    const radius = Math.max(80, leds.length * 8);
    const centerX = radius + ledSize;
    const centerY = radius + ledSize;

    return (
      <div 
        className="relative mx-auto"
        style={{ 
          width: (radius + ledSize) * 2, 
          height: (radius + ledSize) * 2 
        }}
      >
        {leds.map((led, index) => {
          const angle = (index * 2 * Math.PI) / leds.length;
          const x = centerX + radius * Math.cos(angle - Math.PI / 2) - ledSize / 2;
          const y = centerY + radius * Math.sin(angle - Math.PI / 2) - ledSize / 2;

          return (
            <div
              key={led.index}
              className="absolute"
              style={{ left: x, top: y }}
            >
              <SingleLED
                led={led}
                size={ledSize}
                onClick={onLEDClick}
                onHover={onLEDHover}
              />
            </div>
          );
        })}
      </div>
    );
  }

  return null;
};

// 主要的LED阵列组件
const LEDArray: React.FC<LEDArrayProps> = ({
  id,
  title,
  leds,
  layout = 'linear',
  matrixSize,
  ledSize: sizeProp = 'medium',
  animation = 'none',
  enabled = true,
  className
}) => {
  const [globalBrightness, setGlobalBrightness] = useState([100]);
  const [animationSpeed, setAnimationSpeed] = useState([500]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [hoveredLED, setHoveredLED] = useState<number | null>(null);

  // LED尺寸映射
  const ledSizeMap = {
    small: 16,
    medium: 24,
    large: 32
  };
  const ledSize = ledSizeMap[sizeProp];

  // 处理LED点击
  const handleLEDClick = useCallback((index: number) => {
    console.log(`LED ${index} 被点击`);
    // 这里可以触发实际的硬件控制逻辑
  }, []);

  // 处理LED悬停
  const handleLEDHover = useCallback((index: number, isHovered: boolean) => {
    setHoveredLED(isHovered ? index : null);
  }, []);

  // 动画控制
  const toggleAnimation = useCallback(() => {
    setIsAnimating(prev => !prev);
  }, []);

  // 重置所有LED
  const resetLEDs = useCallback(() => {
    console.log('重置所有LED');
    setIsAnimating(false);
  }, []);

  // 统计信息
  const stats = useMemo(() => {
    const onCount = leds.filter(led => led.on).length;
    const totalCount = leds.length;
    return {
      onCount,
      totalCount,
      onPercentage: Math.round((onCount / totalCount) * 100)
    };
  }, [leds]);

  if (!enabled) {
    return null;
  }

  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Badge variant="outline" className="text-xs">
              {stats.totalCount} LEDs
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={toggleAnimation}
              className="text-xs"
            >
              {isAnimating ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {isAnimating ? '暂停' : '动画'}
            </Button>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={resetLEDs}
              className="text-xs"
            >
              <RotateCcw className="w-3 h-3" />
              重置
            </Button>
          </div>
        </div>

        {/* 控制面板 */}
        <div className="space-y-3 pt-2">
          {/* 布局信息 */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Grid className="w-3 h-3" />
              <span className="text-xs text-muted-foreground">
                {layout === 'linear' && '线性排列'}
                {layout === 'matrix' && `矩阵 ${matrixSize?.rows}×${matrixSize?.cols}`}
                {layout === 'circular' && '圆形排列'}
              </span>
            </div>
            
            <Badge variant="secondary" className="text-xs">
              {stats.onCount}/{stats.totalCount} 点亮 ({stats.onPercentage}%)
            </Badge>
          </div>

          {/* 亮度控制 */}
          <div className="space-y-2">
            <Label className="text-xs">全局亮度: {globalBrightness[0]}%</Label>
            <Slider
              value={globalBrightness}
              onValueChange={setGlobalBrightness}
              max={100}
              step={10}
              className="w-full"
            />
          </div>

          {/* 动画控制 */}
          {animation !== 'none' && (
            <div className="space-y-2">
              <Label className="text-xs">动画速度: {animationSpeed[0]}ms</Label>
              <Slider
                value={animationSpeed}
                onValueChange={setAnimationSpeed}
                min={100}
                max={2000}
                step={100}
                className="w-full"
              />
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* LED阵列显示 */}
        <div className="mb-4">
          <LEDLayout
            leds={leds.map(led => ({
              ...led,
              brightness: (led.brightness || 1) * (globalBrightness[0] / 100)
            }))}
            layout={layout}
            matrixSize={matrixSize}
            ledSize={ledSize}
            animation={animation}
            onLEDClick={handleLEDClick}
            onLEDHover={handleLEDHover}
          />
        </div>

        {/* 状态信息 */}
        <div className="space-y-2 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>当前状态:</span>
            <span>{stats.onCount} / {stats.totalCount} 点亮</span>
          </div>
          
          {hoveredLED !== null && (
            <div className="flex justify-between">
              <span>悬停LED:</span>
              <span>#{hoveredLED}</span>
            </div>
          )}
          
          <div className="flex justify-between">
            <span>功耗估算:</span>
            <span>{(stats.onCount * 20).toFixed(0)}mA</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default LEDArray;