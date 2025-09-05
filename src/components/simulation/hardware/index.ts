/**
 * 硬件可视化组件统一导出
 * 
 * 提供所有硬件可视化组件的统一访问接口
 * 
 * @version 1.0
 * @date 2025-09-03
 */

// 导出主要组件
export { default as HardwareVisualization } from './HardwareVisualization';
export { default as SevenSegmentDisplay } from './SevenSegmentDisplay';
export { default as LEDArray } from './LEDArray';

// 导出类型定义
export type * from './types';

// 导出默认配置
export const DEFAULT_HARDWARE_CONFIG = {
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