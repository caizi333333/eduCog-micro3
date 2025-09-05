'use client';

/**
 * Task 005: Code Splitting and Lazy Loading - Data Layer
 * Lazy loading utilities for course data, code snippets, and large datasets
 */

import type { CourseChapter, CodeSnippet, ExperimentTemplate } from '@/types';

// Cache for loaded data chunks
const dataCache = new Map<string, any>();

/**
 * Generic lazy data loader with caching
 */
async function lazyLoadData<T>(
  key: string,
  loader: () => Promise<T>,
  options: { maxAge?: number } = {}
): Promise<T> {
  const cached = dataCache.get(key);
  
  if (cached) {
    const { data, timestamp } = cached;
    const maxAge = options.maxAge || 5 * 60 * 1000; // 5 minutes default
    
    if (Date.now() - timestamp < maxAge) {
      return data;
    }
  }
  
  const data = await loader();
  dataCache.set(key, { data, timestamp: Date.now() });
  
  return data;
}

// ===========================================
// COURSE CHAPTER LAZY LOADING
// ===========================================

/**
 * Load course chapters in chunks for better initial performance
 */
export const lazyLoadCourseChapters = {
  // Load first 3 chapters immediately (most accessed)
  critical: () => lazyLoadData(
    'chapters-critical',
    async () => {
      const { courseChaptersData } = await import('@/data/course-chapters.tsx');
      return courseChaptersData.slice(0, 3);
    }
  ),
  
  // Load remaining chapters when needed
  additional: () => lazyLoadData(
    'chapters-additional', 
    async () => {
      const { courseChaptersData } = await import('@/data/course-chapters.tsx');
      return courseChaptersData.slice(3);
    }
  ),
  
  // Load all chapters (fallback)
  all: () => lazyLoadData(
    'chapters-all',
    async () => {
      const { courseChaptersData } = await import('@/data/course-chapters.tsx');
      return courseChaptersData;
    }
  ),
  
  // Load specific chapter by ID
  byId: (chapterId: string) => lazyLoadData(
    `chapter-${chapterId}`,
    async () => {
      const { courseChaptersData } = await import('@/data/course-chapters.tsx');
      return courseChaptersData.find(ch => ch.id === chapterId);
    }
  ),
};

// ===========================================
// CODE SNIPPETS LAZY LOADING  
// ===========================================

/**
 * Load code snippets progressively
 */
export const lazyLoadCodeSnippets = {
  // Basic code examples (small)
  basic: () => lazyLoadData(
    'snippets-basic',
    async () => {
      const { codeSnippets } = await import('@/data/code-snippets');
      return codeSnippets.filter(snippet => snippet.difficulty === 'beginner');
    }
  ),
  
  // Advanced code examples (larger)
  advanced: () => lazyLoadData(
    'snippets-advanced', 
    async () => {
      const { codeSnippets } = await import('@/data/code-snippets');
      return codeSnippets.filter(snippet => snippet.difficulty === 'advanced');
    }
  ),
  
  // Load by topic/category
  byTopic: (topic: string) => lazyLoadData(
    `snippets-${topic}`,
    async () => {
      const { codeSnippets } = await import('@/data/code-snippets');
      return codeSnippets.filter(snippet => snippet.topics.includes(topic));
    }
  ),
  
  // Load all snippets
  all: () => lazyLoadData(
    'snippets-all',
    async () => {
      const { codeSnippets } = await import('@/data/code-snippets');
      return codeSnippets;
    }
  ),
};

// ===========================================
// EXPERIMENT TEMPLATES LAZY LOADING
// ===========================================

/**
 * Load experiment templates based on difficulty/usage
 */
export const lazyLoadExperiments = {
  // Essential experiments (most used)
  essential: () => lazyLoadData(
    'experiments-essential',
    async () => {
      const { experimentTemplates } = await import('@/data/experiment-templates');
      return experimentTemplates.filter(exp => exp.priority === 'high');
    }
  ),
  
  // All experiments
  all: () => lazyLoadData(
    'experiments-all', 
    async () => {
      const { experimentTemplates } = await import('@/data/experiment-templates');
      return experimentTemplates;
    }
  ),
  
  // By difficulty level
  byDifficulty: (difficulty: 'beginner' | 'intermediate' | 'advanced') => lazyLoadData(
    `experiments-${difficulty}`,
    async () => {
      const { experimentTemplates } = await import('@/data/experiment-templates');
      return experimentTemplates.filter(exp => exp.difficulty === difficulty);
    }
  ),
};

// ===========================================
// PROGRESSIVE DATA LOADING HOOKS
// ===========================================

import { useState, useEffect, useCallback } from 'react';

/**
 * Hook for progressive course chapter loading
 */
export function useProgressiveCourseData() {
  const [criticalChapters, setCriticalChapters] = useState<CourseChapter[]>([]);
  const [allChapters, setAllChapters] = useState<CourseChapter[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    let isMounted = true;
    
    // Load critical chapters first
    lazyLoadCourseChapters.critical()
      .then(chapters => {
        if (isMounted) {
          setCriticalChapters(chapters);
          setLoading(false);
          
          // Load remaining chapters immediately after critical chapters
          return lazyLoadCourseChapters.all();
        }
      })
      .then(chapters => {
        if (isMounted && chapters) {
          setAllChapters(chapters);
        }
      })
      .catch(error => {
        console.warn('Failed to load course chapters:', error);
        if (isMounted) {
          setLoading(false);
        }
      });
    
    return () => { isMounted = false; };
  }, []);
  
  return {
    chapters: allChapters.length > 0 ? allChapters : criticalChapters,
    isLoading: loading,
    hasPartialData: criticalChapters.length > 0 && allChapters.length === 0,
  };
}

/**
 * Hook for on-demand code snippet loading
 */
export function useLazyCodeSnippets(topic?: string) {
  const [snippets, setSnippets] = useState<CodeSnippet[]>([]);
  const [loading, setLoading] = useState(false);
  
  const loadSnippets = useCallback(async (targetTopic?: string) => {
    setLoading(true);
    try {
      const data = targetTopic 
        ? await lazyLoadCodeSnippets.byTopic(targetTopic)
        : await lazyLoadCodeSnippets.basic();
      setSnippets(data);
    } finally {
      setLoading(false);
    }
  }, []);
  
  useEffect(() => {
    if (topic) {
      loadSnippets(topic);
    }
  }, [topic, loadSnippets]);
  
  return { snippets, loading, loadSnippets };
}

// ===========================================
// DATA PRELOADING UTILITIES
// ===========================================

/**
 * Preload essential data on app initialization
 */
export const preloadEssentialData = {
  async courseData() {
    // Preload critical chapters
    lazyLoadCourseChapters.critical();
    
    // Preload basic code snippets
    lazyLoadCodeSnippets.basic();
    
    // Preload essential experiments
    lazyLoadExperiments.essential();
  },
  
  async simulationData() {
    // Preload all experiments for simulation
    lazyLoadExperiments.all();
    
    // Preload advanced code snippets
    lazyLoadCodeSnippets.advanced();
  },
  
  async analyticsData() {
    // Preload all course data for analytics
    lazyLoadCourseChapters.all();
  },
};

/**
 * Clear data cache (useful for development or memory management)
 */
export function clearDataCache(pattern?: string) {
  if (pattern) {
    const keys = Array.from(dataCache.keys());
    keys.forEach(key => {
      if (key.includes(pattern)) {
        dataCache.delete(key);
      }
    });
  } else {
    dataCache.clear();
  }
}