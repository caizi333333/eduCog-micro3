/**
 * Data Architecture Index
 * Centralized exports for all data files and utilities
 */

// Export optimized course chapters
export { 
  chaptersMetadata,
  loadChapterContent,
  createFullChapter,
  getEssentialChaptersMetadata,
  getAllChaptersMetadata 
} from './course-chapters-optimized';

// Legacy export for backward compatibility
export const courseChapters = async () => {
  const { getAllChaptersMetadata, createFullChapter } = await import('./course-chapters-optimized');
  const metadata = getAllChaptersMetadata();
  return Promise.all(metadata.map(meta => createFullChapter(meta)));
};

// Code snippets data
export { 
  codeSnippets, 
  structuredCodeSnippets,
  getCodeSnippetByChapter,
  getStructuredCodeSnippet,
  getCodeSnippetsByCategory,
  getCodeSnippetsByDifficulty
} from './code-snippets';

// Experiment templates
export { 
  experimentTemplates,
  getExperimentTemplate,
  getExperimentTemplateNames,
  applyTemplate
} from './experiment-templates';

// Validation utilities
export {
  validateCourseChapters,
  validateExperimentConfigs,
  validateCodeSnippets,
  validateExperimentTemplates,
  validateAllData,
  safeLoadData,
  validateInDevelopment
} from './validation';

// Re-export experiment configs from lib (existing)
export { 
  experimentConfigs as experiments,
  getExperimentConfig,
  getExperimentsByCategory,
  getExperimentsByDifficulty,
  getAllCategories,
  checkPrerequisites
} from '@/lib/experiment-config';

/**
 * Unified data loader for development and production use
 */
export const loadAllData = async () => {
  const { courseChaptersData } = await import('./course-chapters');
  const { structuredCodeSnippets } = await import('./code-snippets');
  const { experimentTemplates } = await import('./experiment-templates');
  
  return {
    courseChapters: courseChaptersData,
    codeSnippets: structuredCodeSnippets,
    experimentTemplates: experimentTemplates,
    // experiments are loaded from lib/experiment-config.ts
  };
};

/**
 * Data architecture utilities
 */
export const dataUtils = {
  // Performance helpers
  loadDataLazily: async (dataType: 'chapters' | 'experiments' | 'snippets' | 'templates') => {
    switch (dataType) {
      case 'chapters':
        return import('./course-chapters').then(m => m.courseChaptersData);
      case 'experiments':
        return import('@/lib/experiment-config').then(m => m.experimentConfigs);
      case 'snippets':
        return import('./code-snippets').then(m => m.structuredCodeSnippets);
      case 'templates':
        return import('./experiment-templates').then(m => m.experimentTemplates);
      default:
        throw new Error(`Unknown data type: ${dataType}`);
    }
  },
  
  // Search utilities
  searchAcrossData: (query: string, options?: { 
    includeChapters?: boolean;
    includeExperiments?: boolean; 
    includeSnippets?: boolean;
    includeTemplates?: boolean;
  }) => {
    const results: any[] = [];
    const lowerQuery = query.toLowerCase();
    const opts = { 
      includeChapters: true, 
      includeExperiments: true, 
      includeSnippets: true,
      includeTemplates: true,
      ...options 
    };
    
    // Search logic would be implemented here
    // This is a placeholder for future enhancement
    
    return results;
  }
};

export default {
  loadAllData,
  dataUtils
};