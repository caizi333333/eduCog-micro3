/**
 * Course components index - Task 002: Main Page Component Refactoring
 * Centralized exports for all course-related components
 */

export { CourseHeader } from './CourseHeader';
export { CourseSearch } from './CourseSearch';
export { ChapterAccordion } from './ChapterAccordion';
export { ChapterGoals } from './ChapterGoals';
export { ChapterHighlights } from './ChapterHighlights';
export { CodeSnippet } from './CodeSnippet';
export { KeywordLink } from './KeywordLink';
export { EnrichmentCard } from './EnrichmentCard';
export { LightweightChapterContent } from './LightweightChapterContent';

// Export all types as well
export type {
  CourseHeaderProps,
  CourseSearchProps,
  ChapterAccordionProps,
  ChapterGoalsProps,
  ChapterHighlightsProps,
  CodeSnippetProps,
  KeywordLinkProps,
  EnrichmentCardProps
} from '@/types/components';