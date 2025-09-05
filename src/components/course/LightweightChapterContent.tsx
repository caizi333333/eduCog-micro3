'use client';

import React, { useState, useCallback } from 'react';
import { ChapterGoals } from './ChapterGoals';
import { ChapterHighlights } from './ChapterHighlights';
import { Button } from '@/components/ui/button';
import { Play, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CourseChapter } from '@/types/course';

// Lazy load the heavy progress tracking component
const LearningModuleWithProgress = React.lazy(() => 
  import('@/components/LearningModuleWithProgress').then(module => ({
    default: module.LearningModuleWithProgress
  }))
);

interface LightweightChapterContentProps {
  chapter: CourseChapter;
  className?: string;
}

/**
 * Lightweight chapter content component that only loads progress tracking when needed
 * This significantly improves initial page load performance
 */
export const LightweightChapterContent = React.memo(function LightweightChapterContent({ 
  chapter, 
  className 
}: LightweightChapterContentProps) {
  const [isLearningMode, setIsLearningMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleStartLearning = useCallback(async () => {
    setIsLoading(true);
    // Small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 100));
    setIsLearningMode(true);
    setIsLoading(false);
  }, []);

  // If learning mode is active, render with progress tracking
  if (isLearningMode) {
    return (
      <React.Suspense 
        fallback={
          <div className="p-4 text-center">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
            </div>
            <p className="mt-4 text-muted-foreground">启动学习模式中...</p>
          </div>
        }
      >
        <LearningModuleWithProgress
          moduleId="microprocessor-course"
          chapterId={chapter.id}
          className={className}
        >
          <div className="space-y-4 text-foreground/90 prose prose-p:leading-relaxed max-w-none">
            <ChapterGoals goals={chapter.goals} />
            {chapter.content}
            {chapter.highlights && (
              <ChapterHighlights highlights={chapter.highlights} />
            )}
          </div>
        </LearningModuleWithProgress>
      </React.Suspense>
    );
  }

  // Default lightweight view without progress tracking
  return (
    <div className={cn("space-y-6", className)}>
      {/* Start Learning Button */}
      <div className="flex justify-center py-4">
        <Button 
          onClick={handleStartLearning}
          disabled={isLoading}
          className="gap-2"
          size="lg"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              启动中...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              开始学习
            </>
          )}
        </Button>
      </div>

      {/* Chapter Content Preview */}
      <div className="space-y-4 text-foreground/90 prose prose-p:leading-relaxed max-w-none">
        <ChapterGoals goals={chapter.goals} />
        
        {/* Content Preview */}
        <div className="relative">
          <div className="space-y-4">
            {chapter.content}
          </div>
          
          {/* Overlay to encourage starting learning mode */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/90 pointer-events-none" />
          
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 pointer-events-auto">
            <Button 
              onClick={handleStartLearning}
              disabled={isLoading}
              variant="outline"
              className="gap-2 bg-background/95 backdrop-blur"
            >
              <BookOpen className="w-4 h-4" />
              启用学习跟踪
            </Button>
          </div>
        </div>
        
        {chapter.highlights && (
          <ChapterHighlights highlights={chapter.highlights} />
        )}
      </div>
    </div>
  );
});