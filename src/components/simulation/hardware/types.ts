/**
 * 硬件可视化组件类型定义
 * 
 * 为8051微控制器硬件外设提供类型安全的可视化接口
 * 
 * @version 1.0
 * @date 2025-09-03
 */

// 硬件组件基础接口
export interface HardwareComponentProps {
  /** 组件唯一标识 */
  id: string;
  /** 组件标题 */
  title: string;
  /** 是否启用组件 */
  enabled?: boolean;
  /** 更新频率(ms) */
  updateFrequency?: number;
  /** 自定义样式类 */
  className?: string;
}

// 7段数码管相关类型
export interface SevenSegmentDisplay {
  /** 显示值 (0-F 或自定义模式) */
  value: number | string;
  /** 小数点状态 */
  decimalPoint?: boolean;
  /** 段亮度 (0-1) */
  brightness?: number;
  /** 颜色主题 */
  color?: 'red' | 'green' | 'blue' | 'amber' | 'white';
  /** 是否显示为十六进制 */
  hexMode?: boolean;
}

export interface SevenSegmentDisplayProps extends HardwareComponentProps {
  /** 显示数据 */
  displays: SevenSegmentDisplay[];
  /** 显示器数量 */
  count?: number;
  /** 公共阳极/阴极模式 */
  commonType?: 'anode' | 'cathode';
  /** 多路复用启用 */
  multiplexed?: boolean;
  /** BCD解码器启用 */
  bcdDecoder?: boolean;
}

// LED阵列相关类型
export interface LEDState {
  /** LED位置索引 */
  index: number;
  /** 是否点亮 */
  on: boolean;
  /** LED颜色 */
  color?: 'red' | 'green' | 'blue' | 'amber' | 'white';
  /** 亮度 (0-1) */
  brightness?: number;
}

export interface LEDArrayProps extends HardwareComponentProps {
  /** LED状态数组 */
  leds: LEDState[];
  /** 阵列布局 */
  layout: 'linear' | 'matrix' | 'circular';
  /** 矩阵尺寸 (仅matrix模式) */
  matrixSize?: { rows: number; cols: number };
  /** LED尺寸 */
  ledSize?: 'small' | 'medium' | 'large';
  /** 动画效果 */
  animation?: 'none' | 'fade' | 'blink' | 'pulse';
}

// 波形显示相关类型
export interface WaveformData {
  /** 时间戳 */
  timestamp: number;
  /** 信号值 */
  value: number;
  /** 通道标识 */
  channel?: string;
}

export interface WaveformDisplayProps extends HardwareComponentProps {
  /** 波形数据 */
  data: WaveformData[];
  /** 显示通道 */
  channels: string[];
  /** 时间窗口(ms) */
  timeWindow?: number;
  /** 垂直缩放 */
  verticalScale?: number;
  /** 触发模式 */
  triggerMode?: 'auto' | 'normal' | 'single';
  /** 触发电平 */
  triggerLevel?: number;
}

// 端口状态可视化
export interface PortState {
  /** 端口名称 (P0, P1, P2, P3) */
  name: string;
  /** 8位端口值 */
  value: number;
  /** 各位状态 */
  bits: boolean[];
  /** 端口方向 (输入/输出) */
  direction?: ('input' | 'output' | 'bidirectional')[];
}

export interface PortDisplayProps extends HardwareComponentProps {
  /** 端口状态 */
  ports: PortState[];
  /** 显示模式 */
  displayMode?: 'binary' | 'hex' | 'decimal';
  /** 是否显示位索引 */
  showBitIndex?: boolean;
}

// 存储器可视化
export interface MemoryVisualizationProps extends HardwareComponentProps {
  /** 内存数据 */
  memory: Uint8Array;
  /** 起始地址 */
  startAddress: number;
  /** 显示长度 */
  length: number;
  /** 当前PC地址 */
  currentPC?: number;
  /** 高亮地址 */
  highlightAddresses?: number[];
  /** 显示格式 */
  format?: 'hex' | 'decimal' | 'binary' | 'ascii';
}

// 硬件可视化容器配置
export interface HardwareVisualizationConfig {
  /** 启用的组件列表 */
  enabledComponents: string[];
  /** 组件布局配置 */
  layout: {
    /** 网格列数 */
    columns: number;
    /** 组件间距 */
    gap: number;
    /** 是否可拖拽调整 */
    draggable?: boolean;
  };
  /** 全局更新频率 */
  globalUpdateFrequency: number;
  /** 主题配置 */
  theme: {
    /** 背景色 */
    background: string;
    /** 前景色 */
    foreground: string;
    /** 强调色 */
    accent: string;
    /** 边框颜色 */
    border: string;
  };
  /** 性能配置 */
  performance: {
    /** 启用虚拟化 */
    virtualization?: boolean;
    /** 最大渲染FPS */
    maxFPS?: number;
    /** 低功耗模式 */
    lowPowerMode?: boolean;
  };
}

// 状态同步接口
export interface HardwareStateSync {
  /** 从仿真器状态更新硬件显示 */
  updateFromSimulator: (simulatorState: any) => void;
  /** 获取当前硬件状态 */
  getCurrentState: () => Record<string, any>;
  /** 重置硬件状态 */
  reset: () => void;
  /** 订阅状态变化 */
  subscribe: (callback: (state: any) => void) => () => void;
}

// 事件类型
export interface HardwareEvent {
  /** 事件类型 */
  type: 'click' | 'hover' | 'drag' | 'value-change';
  /** 事件源组件 */
  source: string;
  /** 事件数据 */
  data: any;
  /** 时间戳 */
  timestamp: number;
}

// 教学模式配置
export interface EducationalMode {
  /** 启用教学提示 */
  enableHints?: boolean;
  /** 显示技术规格 */
  showSpecs?: boolean;
  /** 启用交互式学习 */
  interactiveLearning?: boolean;
  /** 显示实际硬件图片 */
  showRealHardware?: boolean;
  /** 启用测量工具 */
  measurementTools?: boolean;
}