'use client';

import React, { useState, useMemo } from "react";

import { CourseHeader, CourseSearch, ChapterAccordion } from "@/components/course";

// Task 005: Use progressive data loading instead of static imports
import { useProgressiveCourseData, preloadEssentialData } from "@/lib/lazy-data";
import { validateInDevelopment, CourseChapterSchema } from "@/data/validation";

/**
 * Home page component - Task 002: Main Page Component Refactoring + Task 005: Code Splitting
 * Refactored to use extracted course components and progressive data loading
 */
export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  
  // Task 005: Use progressive course data loading
  const { chapters, isLoading, hasPartialData } = useProgressiveCourseData();

  // Preload essential data on component mount
  React.useEffect(() => {
    preloadEssentialData.courseData();
  }, []);

  // Validate data in development mode (only when data is loaded)
  React.useEffect(() => {
    if (chapters.length > 0) {
      validateInDevelopment(chapters, 'courseChapters');
    }
  }, [chapters]);

  // Filter chapters based on search query
  const filteredChapters = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) {
      return chapters;
    }
    return chapters.filter(chapter => 
      chapter.title.toLowerCase().includes(query)
    );
  }, [searchQuery, chapters]);

  // Handle search query changes
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
  };

  // Handle chapter click for analytics/tracking
  const handleChapterClick = (chapterId: string) => {
    // Optional: Add analytics tracking here
    // TODO: Implement analytics tracking
    void chapterId; // Temporary to satisfy linter
  };

  return (
    <div className="flex flex-col gap-6">
      <CourseSearch 
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
      />
      
      <CourseHeader title="课程内容">
        {isLoading && chapters.length === 0 ? (
          <div className="p-8 text-center">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3 mx-auto"></div>
            </div>
            <p className="mt-4 text-muted-foreground">加载课程内容中...</p>
          </div>
        ) : (
          <>
            <ChapterAccordion
              chapters={filteredChapters}
              defaultValue="item-1"
              onChapterClick={handleChapterClick}
            />
            
            {filteredChapters.length === 0 && searchQuery && (
              <div className="p-4 text-center text-muted-foreground">
                未找到与&quot;{searchQuery}&quot;匹配的结果。
              </div>
            )}
            
            {hasPartialData && (
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  正在加载更多章节内容...
                </p>
              </div>
            )}
          </>
        )}
      </CourseHeader>
    </div>
  );
}