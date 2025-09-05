import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import HomePage from '@/app/page';
import { clearAllMocks, mockPrisma } from '../utils/test-mocks';

// Mock useToast hook
const mockToast = jest.fn();
jest.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

// Mock LearningModuleWithProgress component
jest.mock('@/components/LearningModuleWithProgress', () => ({
  LearningModuleWithProgress: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="learning-module">{children}</div>
  ),
}));

// Mock useTrackProgress hook
jest.mock('@/hooks/useTrackProgress', () => ({
  useTrackProgress: jest.fn(() => ({
    currentProgress: 0,
    state: {
      isSaving: false,
      lastSaved: null,
      error: null,
      totalTimeSpent: 0,
      pageViews: 0,
      isTracking: true,
      responseData: null,
      interactions: {
        notes: 0,
        highlights: 0,
        codeExecutions: 0,
        questions: 0,
      },
    },
    trackInteraction: jest.fn(),
    saveProgress: jest.fn(),
    resetProgress: jest.fn(),
  })),
}));

// Mock learning completion utilities
jest.mock('@/lib/learning-completion', () => ({
  calculateLearningCompletion: jest.fn(() => ({
    completionPercentage: 0,
    isCompleted: false,
    details: {
      readingScore: 0,
      timeScore: 0,
      interactionScore: 0,
      quizScore: 0,
    },
    suggestions: [],
  })),
  getMissingRequirements: jest.fn(() => []),
}));

// Mock Next.js Link component
jest.mock('next/link', () => {
  return function MockLink({ children, href, ...props }: any) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  };
});

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(() => Promise.resolve()),
  },
});

// Mock all UI components to avoid rendering issues
jest.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props}>{children}</button>
  ),
}));

jest.mock('@/components/ui/card', () => ({
  Card: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CardContent: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CardHeader: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CardTitle: ({ children, ...props }: any) => <h3 {...props}>{children}</h3>,
}));

jest.mock('@/components/ui/input', () => ({
  Input: (props: any) => <input {...props} />,
}));

jest.mock('@/components/ui/accordion', () => ({
  Accordion: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  AccordionContent: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  AccordionItem: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  AccordionTrigger: ({ children, ...props }: any) => <button {...props}>{children}</button>,
}));

jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children, ...props }: any) => <span {...props}>{children}</span>,
}));

// Mock lucide-react icons
jest.mock('lucide-react', () => {
  const MockIcon = ({ className, ...props }: any) => (
    <span className={className} {...props}>Icon</span>
  );
  
  return {
    Copy: MockIcon,
    Search: MockIcon,
    Share2: MockIcon,
    Lightbulb: MockIcon,
    GraduationCap: MockIcon,
    Wrench: MockIcon,
    Brain: MockIcon,
    Star: MockIcon,
    BrainCircuit: MockIcon,
    Siren: MockIcon,
    PenTool: MockIcon,
    FlaskConical: MockIcon,
    Globe: MockIcon,
    Clock: MockIcon,
    Zap: MockIcon,
  };
});

describe('HomePage', () => {
  beforeEach(() => {
    clearAllMocks(mockPrisma);
  });

  it('renders without crashing', () => {
    render(<HomePage />);
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('displays the main title', () => {
    render(<HomePage />);
    expect(screen.getByText('8051微控制器原理与应用')).toBeInTheDocument();
  });

  it('displays the search input', () => {
    render(<HomePage />);
    expect(screen.getByPlaceholderText('仅搜索章节标题...')).toBeInTheDocument();
  });

  it('handles search input changes', () => {
    render(<HomePage />);
    const searchInput = screen.getByPlaceholderText('仅搜索章节标题...');
    
    fireEvent.change(searchInput, { target: { value: '寄存器' } });
    expect(searchInput).toHaveValue('寄存器');
  });

  it('displays chapter sections', () => {
    render(<HomePage />);
    expect(screen.getByText('第 1 章：绪论')).toBeInTheDocument();
    expect(screen.getByText('第 2 章：8051 存储器结构')).toBeInTheDocument();
  });

  it('shows estimated reading time', () => {
    render(<HomePage />);
    expect(screen.getByText('约 15 分钟')).toBeInTheDocument();
  });

  it('displays knowledge graph link', () => {
    render(<HomePage />);
    const knowledgeGraphLink = screen.getByText('知识图谱');
    expect(knowledgeGraphLink).toBeInTheDocument();
    expect(knowledgeGraphLink.closest('a')).toHaveAttribute('href', '/knowledge-graph');
  });

  it('contains learning module component', () => {
    render(<HomePage />);
    expect(screen.getByTestId('learning-module')).toBeInTheDocument();
  });

  it('displays chapter goals and highlights', () => {
    render(<HomePage />);
    expect(screen.getByText('知识点目标')).toBeInTheDocument();
    expect(screen.getByText('技能目标')).toBeInTheDocument();
    expect(screen.getByText('思政融合点')).toBeInTheDocument();
  });

  it('shows code snippets with copy functionality', async () => {
    render(<HomePage />);
    const copyButtons = screen.getAllByText('复制代码');
    expect(copyButtons.length).toBeGreaterThan(0);
    
    fireEvent.click(copyButtons[0]);
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalled();
      expect(mockToast).toHaveBeenCalledWith({
        title: '已复制',
        description: '代码已成功复制到剪贴板。',
      });
    });
  });

  it('displays enrichment cards', () => {
    render(<HomePage />);
    expect(screen.getByText('实践项目构想')).toBeInTheDocument();
    expect(screen.getByText('行业应用拓展')).toBeInTheDocument();
  });

  it('shows accordion components for chapters', () => {
    render(<HomePage />);
    const accordionTriggers = screen.getAllByRole('button');
    const chapterTriggers = accordionTriggers.filter(button => 
      button.textContent?.includes('第') && button.textContent?.includes('章')
    );
    expect(chapterTriggers.length).toBeGreaterThan(0);
  });

  it('displays badges and time estimates', () => {
    render(<HomePage />);
    // Use getAllByText to handle multiple occurrences
    const timeEstimates15 = screen.getAllByText('约 15 分钟');
    const timeEstimates20 = screen.getAllByText('约 20 分钟');
    expect(timeEstimates15.length).toBeGreaterThan(0);
    expect(timeEstimates20.length).toBeGreaterThan(0);
  });

  it('handles copy functionality error', async () => {
    // Mock clipboard to reject
    (navigator.clipboard.writeText as jest.Mock).mockRejectedValueOnce(new Error('Copy failed'));
    
    render(<HomePage />);
    const copyButtons = screen.getAllByText('复制代码');
    
    fireEvent.click(copyButtons[0]);
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith({
        variant: 'destructive',
        title: '复制失败',
        description: '无法将代码复制到剪贴板。',
      });
    });
  });

  it('filters chapters based on search query', () => {
    render(<HomePage />);
    const searchInput = screen.getByPlaceholderText('仅搜索章节标题...');
    
    fireEvent.change(searchInput, { target: { value: '存储器' } });
    
    // Should still show the chapter that matches
    expect(screen.getByText('第 2 章：8051 存储器结构')).toBeInTheDocument();
  });
});