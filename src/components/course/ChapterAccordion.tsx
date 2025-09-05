'use client';

import React, { useMemo } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';
import { LightweightChapterContent } from './LightweightChapterContent';
import { cn } from '@/lib/utils';
import type { ChapterAccordionProps } from '@/types/components';

/**
 * ChapterAccordion component for main accordion display
 * Task 002: Main Page Component Refactoring
 * Optimized with React.memo and useMemo for better performance
 */
export const ChapterAccordion = React.memo(function ChapterAccordion({ 
  chapters, 
  defaultValue = "item-1", 
  className,
  onChapterClick 
}: ChapterAccordionProps) {
  if (chapters.length === 0) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        暂无章节内容
      </div>
    );
  }

  // Memoize chapter items to prevent unnecessary re-renders
  const chapterItems = useMemo(() => 
    chapters.map((chapter) => (
      <AccordionItem 
        value={chapter.id} 
        id={chapter.id} 
        key={chapter.id}
      >
        <AccordionTrigger 
          className="text-base hover:no-underline"
          onClick={() => onChapterClick?.(chapter.id)}
        >
          <div className="flex justify-between items-center w-full">
            <span>{chapter.title}</span>
            {chapter.estimatedTime && (
              <Badge variant="secondary" className="mr-4 font-normal">
                <Clock className="w-3 h-3 mr-1.5" />
                {chapter.estimatedTime}
              </Badge>
            )}
          </div>
        </AccordionTrigger>
        <AccordionContent>
          <LightweightChapterContent 
            chapter={chapter}
            className="w-full"
          />
        </AccordionContent>
      </AccordionItem>
    )), [chapters, onChapterClick]
  );

  return (
    <Accordion 
      type="single"
      defaultValue={defaultValue}
      collapsible
      className={cn("w-full", className)}
    >
      {chapterItems}
    </Accordion>
  );
});