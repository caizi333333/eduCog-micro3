/**
 * 增强型AI教学助手测试
 * 
 * 验证修复重复标签、个性化辅导、错误诊断等功能
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AIAssistant from '@/components/AIAssistant';
import '@testing-library/jest-dom';

// Mock AI assistant hook
jest.mock('@/hooks/useAiAssistant', () => ({
  useAiAssistant: () => ({
    messages: [],
    input: '',
    setInput: jest.fn(),
    sendMessage: jest.fn(),
    isLoading: false
  })
}));

// Mock toast
jest.mock('sonner', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn()
  }
}));

describe('Enhanced AI Assistant', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('应该显示正确的标签页标题（修复重复问题）', () => {
    render(<AIAssistant />);

    // 验证修复后的标签页标题
    expect(screen.getByText('智能问答')).toBeInTheDocument();
    expect(screen.getByText('代码生成')).toBeInTheDocument();
    expect(screen.getByText('错误诊断')).toBeInTheDocument();
    expect(screen.getByText('学习路径')).toBeInTheDocument();
    expect(screen.getByText('个性化辅导')).toBeInTheDocument();

    // 确保不再有重复的"智能问答"标签
    const qaButtons = screen.getAllByText('智能问答');
    expect(qaButtons).toHaveLength(1);
  });

  it('应该能够切换到个性化辅导标签页', async () => {
    render(<AIAssistant />);

    // 点击个性化辅导标签
    const personalizedTab = screen.getByText('个性化辅导');
    fireEvent.click(personalizedTab);

    // 等待组件加载
    await waitFor(() => {
      expect(screen.getByText('个性化AI辅导')).toBeInTheDocument();
    });

    // 验证个性化辅导界面的子标签页
    expect(screen.getByText('学习画像')).toBeInTheDocument();
    expect(screen.getByText('学习分析')).toBeInTheDocument();
    expect(screen.getByText('个性推荐')).toBeInTheDocument();
  });

  it('应该显示用户学习画像信息', async () => {
    render(<AIAssistant />);

    // 切换到个性化辅导标签页
    fireEvent.click(screen.getByText('个性化辅导'));

    await waitFor(() => {
      expect(screen.getByText('学习者画像')).toBeInTheDocument();
    });

    // 验证学习者画像的基本信息
    expect(screen.getByText('基本信息')).toBeInTheDocument();
    expect(screen.getByText('学习统计')).toBeInTheDocument();
    expect(screen.getByText('优势领域')).toBeInTheDocument();
    expect(screen.getByText('待提升领域')).toBeInTheDocument();
  });

  it('应该显示个性化推荐', async () => {
    render(<AIAssistant />);

    // 切换到个性化辅导并等待加载
    fireEvent.click(screen.getByText('个性化辅导'));

    await waitFor(() => {
      expect(screen.getByText('个性推荐')).toBeInTheDocument();
    });

    // 切换到推荐标签页
    fireEvent.click(screen.getByText('个性推荐'));

    await waitFor(() => {
      // 验证推荐内容加载
      expect(screen.getByText('中断系统深度理解')).toBeInTheDocument();
      expect(screen.getByText('定时器配置实战练习')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('应该能够访问错误诊断功能', async () => {
    render(<AIAssistant />);

    // 切换到错误诊断标签
    fireEvent.click(screen.getByText('错误诊断'));

    await waitFor(() => {
      expect(screen.getByText('智能代码诊断')).toBeInTheDocument();
    });

    // 验证错误诊断界面的子功能
    expect(screen.getByText('代码诊断')).toBeInTheDocument();
    expect(screen.getByText('仿真验证')).toBeInTheDocument();
  });

  it('应该能够输入代码进行诊断', async () => {
    render(<AIAssistant />);

    // 切换到错误诊断标签
    fireEvent.click(screen.getByText('错误诊断'));

    await waitFor(() => {
      const textarea = screen.getByPlaceholderText(/输入要诊断的8051汇编代码/);
      expect(textarea).toBeInTheDocument();
    });

    // 输入测试代码
    const textarea = screen.getByPlaceholderText(/输入要诊断的8051汇编代码/);
    fireEvent.change(textarea, { target: { value: 'MOV A, #55H\nEND' } });

    expect(textarea).toHaveValue('MOV A, #55H\nEND');
  });

  it('应该能够触发代码诊断分析', async () => {
    render(<AIAssistant />);

    // 切换到错误诊断并输入代码
    fireEvent.click(screen.getByText('错误诊断'));

    await waitFor(() => {
      const textarea = screen.getByPlaceholderText(/输入要诊断的8051汇编代码/);
      fireEvent.change(textarea, { target: { value: 'INVALID_INSTRUCTION' } });
    });

    // 点击诊断按钮
    const analyzeButton = screen.getByRole('button', { name: /开始诊断/ });
    fireEvent.click(analyzeButton);

    // 验证分析状态
    expect(screen.getByText(/正在分析代码/)).toBeInTheDocument();
  });

  it('应该正确处理空代码输入', async () => {
    const mockToast = require('sonner').toast;
    
    render(<AIAssistant />);

    // 切换到错误诊断
    fireEvent.click(screen.getByText('错误诊断'));

    await waitFor(() => {
      const analyzeButton = screen.getByRole('button', { name: /开始诊断/ });
      fireEvent.click(analyzeButton);
    });

    // 验证错误提示
    expect(mockToast.error).toHaveBeenCalledWith('请输入要诊断的代码');
  });

  it('应该显示学习分析图表', async () => {
    render(<AIAssistant />);

    // 切换到个性化辅导
    fireEvent.click(screen.getByText('个性化辅导'));

    await waitFor(() => {
      // 切换到学习分析标签页
      fireEvent.click(screen.getByText('学习分析'));
    });

    await waitFor(() => {
      expect(screen.getByText('知识掌握度分析')).toBeInTheDocument();
      expect(screen.getByText('常见错误模式')).toBeInTheDocument();
    });

    // 验证知识点分析
    expect(screen.getByText('基础指令')).toBeInTheDocument();
    expect(screen.getByText('中断系统')).toBeInTheDocument();
    expect(screen.getByText('定时器')).toBeInTheDocument();
  });

  it('应该支持重新生成个性化推荐', async () => {
    render(<AIAssistant />);

    // 导航到个性推荐
    fireEvent.click(screen.getByText('个性化辅导'));
    
    await waitFor(() => {
      fireEvent.click(screen.getByText('个性推荐'));
    });

    await waitFor(() => {
      const reanalizeButton = screen.getByRole('button', { name: /重新分析推荐/ });
      expect(reanalizeButton).toBeInTheDocument();
      
      // 点击重新分析
      fireEvent.click(reanalizeButton);
      
      // 验证分析状态
      expect(screen.getByText('AI正在分析您的学习情况...')).toBeInTheDocument();
    }, { timeout: 3000 });
  });
});