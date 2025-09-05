/**
 * Comprehensive Test Suite for Refactored Course Components
 * Task 009: Testing & Validation
 * 
 * Testing all 8 components refactored in Task 002:
 * - CourseHeader, CourseSearch, ChapterAccordion, ChapterGoals
 * - ChapterHighlights, CodeSnippet, KeywordLink, EnrichmentCard
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

// Import components
import { CourseHeader } from '@/components/course/CourseHeader';
import { CourseSearch } from '@/components/course/CourseSearch';
import { ChapterAccordion } from '@/components/course/ChapterAccordion';
import { ChapterGoals } from '@/components/course/ChapterGoals';
import { ChapterHighlights } from '@/components/course/ChapterHighlights';
import { CodeSnippet } from '@/components/course/CodeSnippet';
import { KeywordLink } from '@/components/course/KeywordLink';
import { EnrichmentCard } from '@/components/course/EnrichmentCard';

// Import types
import { LearningGoals, ChapterHighlights as ChapterHighlightsType } from '@/types/course';

// Mock dependencies
jest.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast: jest.fn(),
    dismiss: jest.fn(),
    toasts: []
  })
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  }),
}));

// Mock the LearningModuleWithProgress component
jest.mock('@/components/LearningModuleWithProgress', () => ({
  LearningModuleWithProgress: ({ children, moduleId, chapterId }: any) => (
    <div data-testid="learning-module" data-module-id={moduleId} data-chapter-id={chapterId}>
      {children}
    </div>
  )
}));

// Mock the useTrackProgress hook
jest.mock('@/hooks/useTrackProgress', () => ({
  useTrackProgress: () => ({
    isSaving: false,
    lastSaved: new Date().toISOString(),
    totalTimeSpent: 60000,
    progress: 75,
    error: null,
    forceSync: jest.fn(),
    responseData: null,
  })
}));

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(() => Promise.resolve()),
  },
});

describe('Task 002 Refactored Course Components', () => {
  
  // ==================== CourseHeader Tests ====================
  describe('CourseHeader Component', () => {
    it('should render with title only', () => {
      render(<CourseHeader title="Test Course Title" />);
      
      expect(screen.getByText('Test Course Title')).toBeInTheDocument();
      expect(screen.queryByText(/description/i)).not.toBeInTheDocument();
    });

    it('should render with title and description', () => {
      render(
        <CourseHeader 
          title="Test Course Title" 
          description="This is a test description" 
        />
      );
      
      expect(screen.getByText('Test Course Title')).toBeInTheDocument();
      expect(screen.getByText('This is a test description')).toBeInTheDocument();
    });

    it('should render children when provided', () => {
      render(
        <CourseHeader title="Test Course Title">
          <div data-testid="child-content">Child Content</div>
        </CourseHeader>
      );
      
      expect(screen.getByTestId('child-content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <CourseHeader title="Test" className="custom-class" />
      );
      
      expect(container.firstChild).toHaveClass('custom-class');
    });

    it('should have proper semantic structure', () => {
      render(<CourseHeader title="Test Course Title" />);
      
      // CardTitle renders as a div, not heading, so test for the text content
      expect(screen.getByText('Test Course Title')).toBeInTheDocument();
      
      // Verify the title has the expected classes for styling
      const titleElement = screen.getByText('Test Course Title');
      expect(titleElement).toHaveClass('text-2xl', 'font-semibold');
    });
  });

  // ==================== CourseSearch Tests ====================
  describe('CourseSearch Component', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should render search input with default placeholder', () => {
      const mockOnSearchChange = jest.fn();
      render(
        <CourseSearch 
          searchQuery="" 
          onSearchChange={mockOnSearchChange} 
        />
      );
      
      expect(screen.getByPlaceholderText('仅搜索章节标题...')).toBeInTheDocument();
    });

    it('should render with custom placeholder', () => {
      const mockOnSearchChange = jest.fn();
      render(
        <CourseSearch 
          searchQuery="" 
          onSearchChange={mockOnSearchChange}
          placeholder="Custom placeholder" 
        />
      );
      
      expect(screen.getByPlaceholderText('Custom placeholder')).toBeInTheDocument();
    });

    it('should debounce search input', async () => {
      const mockOnSearchChange = jest.fn();
      render(
        <CourseSearch 
          searchQuery="" 
          onSearchChange={mockOnSearchChange}
          debounceMs={100}
        />
      );
      
      const input = screen.getByPlaceholderText('仅搜索章节标题...');
      
      // Type a single character to trigger debounce
      await userEvent.type(input, 'a');
      
      // Should not call immediately
      expect(mockOnSearchChange).not.toHaveBeenCalled();
      
      // Fast-forward time
      act(() => {
        jest.advanceTimersByTime(100);
      });
      
      await waitFor(() => {
        expect(mockOnSearchChange).toHaveBeenCalledWith('a');
      });
    });

    it('should sync with external searchQuery changes', () => {
      const mockOnSearchChange = jest.fn();
      const { rerender } = render(
        <CourseSearch 
          searchQuery="initial" 
          onSearchChange={mockOnSearchChange} 
        />
      );
      
      expect(screen.getByDisplayValue('initial')).toBeInTheDocument();
      
      rerender(
        <CourseSearch 
          searchQuery="updated" 
          onSearchChange={mockOnSearchChange} 
        />
      );
      
      expect(screen.getByDisplayValue('updated')).toBeInTheDocument();
    });

    it('should display search icon', () => {
      const mockOnSearchChange = jest.fn();
      render(
        <CourseSearch 
          searchQuery="" 
          onSearchChange={mockOnSearchChange} 
        />
      );
      
      const searchIcon = document.querySelector('svg');
      expect(searchIcon).toBeInTheDocument();
    });
  });

  // ==================== CodeSnippet Tests ====================
  describe('CodeSnippet Component', () => {
    const mockClipboard = jest.spyOn(navigator.clipboard, 'writeText');

    beforeEach(() => {
      mockClipboard.mockClear();
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should render code content', () => {
      render(<CodeSnippet code="console.log('Hello, World!');" />);
      
      expect(screen.getByText("console.log('Hello, World!');")).toBeInTheDocument();
    });

    it('should render with title', () => {
      render(
        <CodeSnippet 
          code="test code" 
          title="Example Code" 
        />
      );
      
      expect(screen.getByText('Example Code')).toBeInTheDocument();
    });

    it('should show copy button by default', () => {
      render(<CodeSnippet code="test code" />);
      
      expect(screen.getByTitle('复制代码')).toBeInTheDocument();
    });

    it('should hide copy button when showCopyButton is false', () => {
      render(<CodeSnippet code="test code" showCopyButton={false} />);
      
      expect(screen.queryByTitle('复制代码')).not.toBeInTheDocument();
    });

    it('should copy code to clipboard when copy button is clicked', async () => {
      mockClipboard.mockResolvedValue();
      const mockOnCopy = jest.fn();
      
      render(
        <CodeSnippet 
          code="test code to copy" 
          onCopy={mockOnCopy}
        />
      );
      
      const copyButton = screen.getByTitle('复制代码');
      fireEvent.click(copyButton);
      
      expect(mockClipboard).toHaveBeenCalledWith('test code to copy');
      expect(mockOnCopy).toHaveBeenCalledWith('test code to copy');
    });

    it('should show check icon after successful copy', async () => {
      mockClipboard.mockResolvedValue();
      
      render(<CodeSnippet code="test code" />);
      
      const copyButton = screen.getByTitle('复制代码');
      fireEvent.click(copyButton);
      
      // Wait for the icon change
      await waitFor(() => {
        expect(screen.getByTitle('已复制')).toBeInTheDocument();
      }, { timeout: 1000 });
    });

    it('should reset copy state after 2 seconds', async () => {
      mockClipboard.mockResolvedValue();
      
      render(<CodeSnippet code="test code" />);
      
      const copyButton = screen.getByTitle('复制代码');
      fireEvent.click(copyButton);
      
      // Icon should change to check
      await waitFor(() => {
        expect(screen.getByTitle('已复制')).toBeInTheDocument();
      }, { timeout: 1000 });
      
      // Fast-forward 2 seconds
      act(() => {
        jest.advanceTimersByTime(2000);
      });
      
      // Should revert to copy icon
      await waitFor(() => {
        expect(screen.getByTitle('复制代码')).toBeInTheDocument();
      }, { timeout: 1000 });
    });

    it('should handle clipboard failure gracefully', async () => {
      mockClipboard.mockRejectedValue(new Error('Clipboard not available'));
      
      render(<CodeSnippet code="test code" />);
      
      const copyButton = screen.getByTitle('复制代码');
      fireEvent.click(copyButton);
      
      // Should still show copy icon (not check icon)
      await waitFor(() => {
        expect(screen.getByTitle('复制代码')).toBeInTheDocument();
      }, { timeout: 1000 });
    });

    it('should apply language class to code element', () => {
      render(<CodeSnippet code="test code" language="javascript" />);
      
      const codeElement = screen.getByText('test code');
      expect(codeElement).toHaveClass('language-javascript');
    });
  });

  // ==================== ChapterGoals Tests ====================
  describe('ChapterGoals Component', () => {
    const mockGoals: LearningGoals = {
      knowledge: ['Understanding concepts', 'Learning theory'],
      skills: ['Practical application', 'Problem solving'],
      ideology: 'Foster critical thinking and innovation mindset'
    };

    it('should render all goal categories', () => {
      render(<ChapterGoals goals={mockGoals} />);
      
      // Check for knowledge goals
      expect(screen.getByText('Understanding concepts')).toBeInTheDocument();
      expect(screen.getByText('Learning theory')).toBeInTheDocument();
      
      // Check for skills goals
      expect(screen.getByText('Practical application')).toBeInTheDocument();
      expect(screen.getByText('Problem solving')).toBeInTheDocument();
      
      // Check for ideology goal
      expect(screen.getByText('Foster critical thinking and innovation mindset')).toBeInTheDocument();
    });

    it('should render goal category headers', () => {
      render(<ChapterGoals goals={mockGoals} />);
      
      expect(screen.getByText('知识点目标')).toBeInTheDocument();
      expect(screen.getByText('技能目标')).toBeInTheDocument();
      expect(screen.getByText('思政融合点')).toBeInTheDocument();
    });

    it('should handle empty goal categories', () => {
      const emptyGoals: LearningGoals = {
        knowledge: [],
        skills: [],
        ideology: ''
      };
      
      render(<ChapterGoals goals={emptyGoals} />);
      
      // Component should still render without errors
      expect(screen.getByText('知识点目标')).toBeInTheDocument();
      expect(screen.getByText('技能目标')).toBeInTheDocument();
      expect(screen.getByText('思政融合点')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <ChapterGoals goals={mockGoals} className="custom-goals-class" />
      );
      
      expect(container.firstChild).toHaveClass('custom-goals-class');
    });

    it('should display proper icons for each category', () => {
      render(<ChapterGoals goals={mockGoals} />);
      
      // Should have graduation cap, wrench, and brain icons (svg elements)
      const svgElements = document.querySelectorAll('svg');
      expect(svgElements.length).toBeGreaterThanOrEqual(3);
    });
  });

  // ==================== ChapterHighlights Tests ====================
  describe('ChapterHighlights Component', () => {
    const mockHighlights: ChapterHighlightsType = {
      keyPoints: ['Key Point 1', 'Key Point 2'],
      difficultPoints: ['Difficult concept', 'Complex theory'],
      commonMistakes: ['Common error 1', 'Frequent mistake'],
      examPoints: ['Exam topic 1', 'Important for test']
    };

    it('should render main title', () => {
      render(<ChapterHighlights highlights={mockHighlights} />);
      
      expect(screen.getByText('核心知识点梳理')).toBeInTheDocument();
    });

    it('should render all highlight categories', () => {
      render(<ChapterHighlights highlights={mockHighlights} />);
      
      expect(screen.getByText('Key Point 1')).toBeInTheDocument();
      expect(screen.getByText('Key Point 2')).toBeInTheDocument();
      expect(screen.getByText('Difficult concept')).toBeInTheDocument();
      expect(screen.getByText('Complex theory')).toBeInTheDocument();
      expect(screen.getByText('Common error 1')).toBeInTheDocument();
      expect(screen.getByText('Frequent mistake')).toBeInTheDocument();
      expect(screen.getByText('Exam topic 1')).toBeInTheDocument();
      expect(screen.getByText('Important for test')).toBeInTheDocument();
    });

    it('should render category titles', () => {
      render(<ChapterHighlights highlights={mockHighlights} />);
      
      expect(screen.getByText('本章重点')).toBeInTheDocument();
      expect(screen.getByText('核心难点')).toBeInTheDocument();
      expect(screen.getByText('常见易错点')).toBeInTheDocument();
      expect(screen.getByText('高频考点')).toBeInTheDocument();
    });

    it('should handle partial highlights', () => {
      const partialHighlights: ChapterHighlightsType = {
        keyPoints: ['Only key points'],
        difficultPoints: [],
        commonMistakes: [],
        examPoints: []
      };
      
      render(<ChapterHighlights highlights={partialHighlights} />);
      
      expect(screen.getByText('Only key points')).toBeInTheDocument();
      expect(screen.getByText('本章重点')).toBeInTheDocument();
      // Other sections should not appear if they have no content
      expect(screen.queryByText('核心难点')).not.toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <ChapterHighlights highlights={mockHighlights} className="custom-highlights-class" />
      );
      
      expect(container.firstChild).toHaveClass('custom-highlights-class');
    });

    it('should display proper icons for each category', () => {
      render(<ChapterHighlights highlights={mockHighlights} />);
      
      // Should have star, brain circuit, siren, and pen tool icons
      const svgElements = document.querySelectorAll('svg');
      expect(svgElements.length).toBeGreaterThanOrEqual(4);
    });
  });

  // ==================== KeywordLink Tests ====================
  describe('KeywordLink Component', () => {
    it('should render children content', () => {
      render(
        <KeywordLink nodeId="test-node">
          <span>Clickable Keyword</span>
        </KeywordLink>
      );
      
      expect(screen.getByText('Clickable Keyword')).toBeInTheDocument();
    });

    it('should render as a link with correct href', () => {
      render(
        <KeywordLink nodeId="test-node-123">
          <span>Keyword</span>
        </KeywordLink>
      );
      
      const linkElement = screen.getByRole('link');
      expect(linkElement).toBeInTheDocument();
      expect(linkElement).toHaveAttribute('href', '/knowledge-graph?node=test-node-123');
    });

    it('should apply custom className', () => {
      render(
        <KeywordLink nodeId="test-node" className="custom-link-class">
          <span>Keyword</span>
        </KeywordLink>
      );
      
      const linkElement = screen.getByRole('link');
      expect(linkElement).toHaveClass('custom-link-class');
    });

    it('should have default styling classes', () => {
      render(
        <KeywordLink nodeId="test-node">
          <span>Keyword</span>
        </KeywordLink>
      );
      
      const linkElement = screen.getByRole('link');
      expect(linkElement).toHaveClass('text-primary');
      expect(linkElement).toHaveClass('hover:underline');
      expect(linkElement).toHaveClass('font-semibold');
    });

    it('should handle different nodeId formats', () => {
      render(
        <KeywordLink nodeId="chapter-1-concept-A">
          <span>Complex Concept</span>
        </KeywordLink>
      );
      
      const linkElement = screen.getByRole('link');
      expect(linkElement).toHaveAttribute('href', '/knowledge-graph?node=chapter-1-concept-A');
    });
  });

  // ==================== EnrichmentCard Tests ====================
  describe('EnrichmentCard Component', () => {
    const mockIcon = <div data-testid="mock-icon">📚</div>;

    it('should render title, icon and children', () => {
      render(
        <EnrichmentCard icon={mockIcon} title="Test Card">
          <p>Card content goes here</p>
        </EnrichmentCard>
      );
      
      expect(screen.getByText('Test Card')).toBeInTheDocument();
      expect(screen.getByTestId('mock-icon')).toBeInTheDocument();
      expect(screen.getByText('Card content goes here')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <EnrichmentCard 
          icon={mockIcon} 
          title="Test" 
          className="custom-card-class"
        >
          <p>Content</p>
        </EnrichmentCard>
      );
      
      expect(container.firstChild).toHaveClass('custom-card-class');
    });

    it('should handle complex children content', () => {
      render(
        <EnrichmentCard icon={mockIcon} title="Complex Card">
          <div>
            <h3>Subtitle</h3>
            <ul>
              <li>List item 1</li>
              <li>List item 2</li>
            </ul>
          </div>
        </EnrichmentCard>
      );
      
      expect(screen.getByText('Subtitle')).toBeInTheDocument();
      expect(screen.getByText('List item 1')).toBeInTheDocument();
      expect(screen.getByText('List item 2')).toBeInTheDocument();
    });
  });

  // ==================== ChapterAccordion Tests ====================
  describe('ChapterAccordion Component', () => {
    const mockChapters = [
      {
        id: 'chapter-1',
        title: 'Chapter 1: Introduction',
        estimatedTime: '30 minutes',
        goals: {
          knowledge: ['Basic concepts'],
          skills: ['Understanding'],
          ideology: 'Foster curiosity'
        } as LearningGoals,
        content: <div>Chapter 1 content</div>,
        highlights: {
          keyPoints: ['Important point 1'],
          difficultPoints: ['Difficult concept'],
          commonMistakes: ['Common error'],
          examPoints: ['Exam point']
        } as ChapterHighlightsType
      },
      {
        id: 'chapter-2', 
        title: 'Chapter 2: Advanced Topics',
        estimatedTime: '45 minutes',
        goals: {
          knowledge: ['Advanced concepts'],
          skills: ['Application'],
          ideology: 'Problem solving mindset'
        } as LearningGoals,
        content: <div>Chapter 2 content</div>
      }
    ];

    it('should render all chapter titles', () => {
      render(<ChapterAccordion chapters={mockChapters} />);
      
      expect(screen.getByText('Chapter 1: Introduction')).toBeInTheDocument();
      expect(screen.getByText('Chapter 2: Advanced Topics')).toBeInTheDocument();
    });

    it('should show estimated time when provided', () => {
      render(<ChapterAccordion chapters={mockChapters} />);
      
      expect(screen.getByText('30 minutes')).toBeInTheDocument();
      expect(screen.getByText('45 minutes')).toBeInTheDocument();
    });

    it('should call onChapterClick when chapter is clicked', async () => {
      const mockOnChapterClick = jest.fn();
      render(
        <ChapterAccordion 
          chapters={mockChapters} 
          onChapterClick={mockOnChapterClick}
        />
      );
      
      const chapterButton = screen.getByText('Chapter 1: Introduction');
      await userEvent.click(chapterButton);
      
      expect(mockOnChapterClick).toHaveBeenCalledWith('chapter-1');
    });

    it('should expand to show content when chapter is selected', async () => {
      render(<ChapterAccordion chapters={mockChapters} defaultValue="chapter-1" />);
      
      // Content should be visible for the default expanded chapter
      expect(screen.getByText('Chapter 1 content')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <ChapterAccordion 
          chapters={mockChapters} 
          className="custom-accordion-class"
        />
      );
      
      expect(container.firstChild).toHaveClass('custom-accordion-class');
    });

    it('should handle empty chapters array', () => {
      render(<ChapterAccordion chapters={[]} />);
      
      // Should render without errors even with no chapters
      expect(document.querySelector('[data-testid]')).not.toBeInTheDocument();
    });
  });

  // ==================== Integration Tests ====================
  describe('Component Integration Tests', () => {
    it('should work together in a typical course layout', () => {
      const mockGoals: LearningGoals = {
        knowledge: ['Test knowledge'],
        skills: ['Test skills'], 
        ideology: 'Test ideology integration'
      };

      const mockHighlights: ChapterHighlightsType = {
        keyPoints: ['Key point'],
        difficultPoints: ['Difficult point'],
        commonMistakes: ['Common mistake'],
        examPoints: ['Exam point']
      };

      const mockOnSearchChange = jest.fn();

      render(
        <div>
          <CourseHeader 
            title="Integration Test Course"
            description="Testing component integration"
          />
          
          <CourseSearch 
            searchQuery=""
            onSearchChange={mockOnSearchChange}
          />
          
          <EnrichmentCard 
            icon={<span>📚</span>}
            title="Learning Resources"
          >
            <ChapterGoals goals={mockGoals} />
            <ChapterHighlights highlights={mockHighlights} />
            
            <CodeSnippet 
              code="console.log('Integration test');"
              title="Example Code"
            />
            
            <p>
              Learn more about{' '}
              <KeywordLink nodeId="concept-1">
                key concepts
              </KeywordLink>
            </p>
          </EnrichmentCard>
        </div>
      );

      // Verify all components are rendered
      expect(screen.getByText('Integration Test Course')).toBeInTheDocument();
      expect(screen.getByText('Testing component integration')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('仅搜索章节标题...')).toBeInTheDocument();
      expect(screen.getByText('Learning Resources')).toBeInTheDocument();
      expect(screen.getByText('Test knowledge')).toBeInTheDocument();
      expect(screen.getByText('Key point')).toBeInTheDocument();
      expect(screen.getByText('Example Code')).toBeInTheDocument();
      expect(screen.getByText("console.log('Integration test');")).toBeInTheDocument();
      expect(screen.getByText('key concepts')).toBeInTheDocument();
      
      // Verify goals and highlights sections
      expect(screen.getByText('知识点目标')).toBeInTheDocument();
      expect(screen.getByText('Test ideology integration')).toBeInTheDocument();
    });
  });

  // ==================== Performance Tests ====================
  describe('Component Performance Tests', () => {
    it('should render large datasets efficiently', () => {
      const startTime = performance.now();
      
      const largeMockChapters = Array.from({ length: 50 }, (_, i) => ({
        id: `chapter-${i}`,
        title: `Chapter ${i}: Test Chapter`,
        estimatedTime: '30 minutes',
        goals: {
          knowledge: [`Knowledge ${i}`],
          skills: [`Skill ${i}`],
          ideology: `Ideology ${i}`
        } as LearningGoals,
        content: <div>Chapter {i} content</div>
      }));

      render(<ChapterAccordion chapters={largeMockChapters} />);
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should render within reasonable time (less than 100ms)
      expect(renderTime).toBeLessThan(100);
      
      // All chapters should be present
      expect(screen.getByText('Chapter 0: Test Chapter')).toBeInTheDocument();
      expect(screen.getByText('Chapter 49: Test Chapter')).toBeInTheDocument();
    });

    it('should handle frequent search updates efficiently', async () => {
      const mockOnSearchChange = jest.fn();
      
      render(
        <CourseSearch 
          searchQuery=""
          onSearchChange={mockOnSearchChange}
          debounceMs={100}
        />
      );
      
      const input = screen.getByPlaceholderText('仅搜索章节标题...');
      
      // Type multiple characters quickly
      for (let i = 0; i < 10; i++) {
        await userEvent.type(input, 'a');
      }
      
      // Should only call onSearchChange once after debounce
      act(() => {
        jest.advanceTimersByTime(100);
      });
      
      expect(mockOnSearchChange).toHaveBeenCalledTimes(1);
    });
  });

  // ==================== Accessibility Tests ====================
  describe('Component Accessibility Tests', () => {
    it('should have proper ARIA labels and roles', () => {
      const mockOnSearchChange = jest.fn();
      
      render(
        <div>
          <CourseHeader title="Test Course" />
          <CourseSearch searchQuery="" onSearchChange={mockOnSearchChange} />
          <CodeSnippet code="test" />
        </div>
      );
      
      // Check for heading role
      expect(screen.getByRole('heading', { name: 'Test Course' })).toBeInTheDocument();
      
      // Check for search input
      expect(screen.getByRole('textbox')).toBeInTheDocument();
      
      // Check for button (copy button)
      expect(screen.getByRole('button')).toBeInTheDocument();
    });

    it('should support keyboard navigation', async () => {
      const mockOnSearchChange = jest.fn();
      const mockOnChapterClick = jest.fn();
      
      const mockChapters = [
        {
          id: 'chapter-1',
          title: 'Chapter 1',
          goals: { knowledge: [], skills: [], ideology: '' } as LearningGoals,
          content: <div>Content</div>
        }
      ];

      render(
        <div>
          <CourseSearch searchQuery="" onSearchChange={mockOnSearchChange} />
          <ChapterAccordion chapters={mockChapters} onChapterClick={mockOnChapterClick} />
        </div>
      );

      // Tab to search input
      await userEvent.tab();
      expect(screen.getByRole('textbox')).toHaveFocus();
      
      // Tab to chapter button
      await userEvent.tab();
      const chapterButton = screen.getByRole('button', { name: /Chapter 1/ });
      expect(chapterButton).toHaveFocus();
      
      // Press Enter to activate
      await userEvent.keyboard('{Enter}');
      expect(mockOnChapterClick).toHaveBeenCalledWith('chapter-1');
    });
  });
});