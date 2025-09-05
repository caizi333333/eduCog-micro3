import { ReactNode } from 'react';

import { LearningGoals, ChapterHighlights } from './course';

/**
 * Component interface definitions for main page refactoring
 * Task 002: Main Page Component Refactoring
 */

// CourseHeader component props
export interface CourseHeaderProps {
  title: string;
  description?: string;
  className?: string;
  children?: ReactNode;
}

// CourseSearch component props
export interface CourseSearchProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  placeholder?: string;
  className?: string;
  debounceMs?: number;
}

// ChapterAccordion component props
export interface ChapterAccordionProps {
  chapters: Array<{
    id: string;
    title: string;
    estimatedTime: string;
    goals: LearningGoals;
    content: ReactNode;
    highlights: ChapterHighlights;
  }>;
  defaultValue?: string;
  className?: string;
  onChapterClick?: (chapterId: string) => void;
}

// ChapterGoals component props (existing component, now with proper interface)
export interface ChapterGoalsProps {
  goals: LearningGoals;
  className?: string;
}

// ChapterHighlights component props (existing component, now with proper interface)
export interface ChapterHighlightsProps {
  highlights: ChapterHighlights;
  className?: string;
}

// CodeSnippet component props
export interface CodeSnippetProps {
  code: string;
  language?: string;
  title?: string;
  showCopyButton?: boolean;
  className?: string;
  onCopy?: (code: string) => void;
}

// KeywordLink component props (helper component)
export interface KeywordLinkProps {
  nodeId: string;
  children: ReactNode;
  className?: string;
}

// EnrichmentCard component props (helper component)
export interface EnrichmentCardProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
}

// Shared component types
export interface BaseComponentProps {
  className?: string;
  children?: ReactNode;
}

// Hook return types for custom hooks (for future use)
export interface UseSearchResult {
  query: string;
  setQuery: (value: string) => void;
  debouncedQuery: string;
}

export interface UseCopyToClipboardResult {
  copyToClipboard: (content: string) => Promise<boolean>;
  copied: boolean;
}