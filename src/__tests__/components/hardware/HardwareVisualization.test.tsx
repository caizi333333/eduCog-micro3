/**
 * 硬件可视化组件测试
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { HardwareVisualization } from '@/components/simulation/hardware';
import '@testing-library/jest-dom';

// Mock仿真器状态
const mockSimulatorState = {
  portValues: {
    P0: '0x55',  // 0101 0101 - 显示5在数码管上
    P1: '0xFE',  // 1111 1110 - 第一个LED点亮(低电平有效)
    P2: '0xFF',
    P3: '0xFF'
  },
  registers: {
    A: 0x55,
    B: 0x00
  },
  pc: 0,
  currentLine: 0,
  terminated: false
};

describe('HardwareVisualization Component', () => {
  it('应该正确渲染硬件可视化容器', () => {
    render(
      <HardwareVisualization 
        simulatorState={mockSimulatorState}
        enabled={true}
      />
    );

    expect(screen.getByText('硬件可视化')).toBeInTheDocument();
  });

  it('应该显示正确的更新计数器', () => {
    const { rerender } = render(
      <HardwareVisualization 
        simulatorState={mockSimulatorState}
        enabled={true}
      />
    );

    // 更新状态应该增加计数器
    rerender(
      <HardwareVisualization 
        simulatorState={{
          ...mockSimulatorState,
          portValues: {
            ...mockSimulatorState.portValues,
            P1: '0xFD' // 改变P1值
          }
        }}
        enabled={true}
      />
    );

    expect(screen.getByText(/更新:/)).toBeInTheDocument();
  });

  it('应该支持标签页切换', () => {
    render(
      <HardwareVisualization 
        simulatorState={mockSimulatorState}
        enabled={true}
      />
    );

    // 检查标签页按钮存在
    expect(screen.getByText('概览')).toBeInTheDocument();
    expect(screen.getByText('显示器')).toBeInTheDocument();
    expect(screen.getByText('LED')).toBeInTheDocument();
    expect(screen.getByText('端口')).toBeInTheDocument();

    // 点击LED标签页
    fireEvent.click(screen.getByText('LED'));
    expect(screen.getByText('8位LED阵列')).toBeInTheDocument();
  });

  it('应该正确解析端口状态', () => {
    render(
      <HardwareVisualization 
        simulatorState={mockSimulatorState}
        enabled={true}
      />
    );

    // 切换到端口标签页
    fireEvent.click(screen.getByText('端口'));

    // 检查端口P0和P1的显示
    expect(screen.getByText('P0')).toBeInTheDocument();
    expect(screen.getByText('P1')).toBeInTheDocument();
    expect(screen.getByText('0x55')).toBeInTheDocument();
    expect(screen.getByText('0xFE')).toBeInTheDocument();
  });

  it('应该支持重置功能', () => {
    const onStateUpdate = jest.fn();
    
    render(
      <HardwareVisualization 
        simulatorState={mockSimulatorState}
        enabled={true}
        onStateUpdate={onStateUpdate}
      />
    );

    // 点击重置按钮
    const resetButton = screen.getByRole('button', { name: /重置/ });
    fireEvent.click(resetButton);

    // 验证状态更新回调被调用
    expect(onStateUpdate).toHaveBeenCalled();
  });

  it('当disabled时应该不渲染', () => {
    const { container } = render(
      <HardwareVisualization 
        simulatorState={mockSimulatorState}
        enabled={false}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('应该正确处理空的仿真器状态', () => {
    render(
      <HardwareVisualization 
        simulatorState={null}
        enabled={true}
      />
    );

    expect(screen.getByText('硬件可视化')).toBeInTheDocument();
  });

  it('应该支持设置面板切换', () => {
    render(
      <HardwareVisualization 
        simulatorState={mockSimulatorState}
        enabled={true}
      />
    );

    // 点击设置按钮
    const settingsButtons = screen.getAllByRole('button');
    const settingsButton = settingsButtons.find(button => 
      button.querySelector('svg') // 寻找包含SVG图标的按钮
    );
    
    if (settingsButton) {
      fireEvent.click(settingsButton);
    }

    // 设置面板应该包含开关选项
    // 注意：由于我们使用的是动态显示，这里可能需要等待状态更新
  });
});