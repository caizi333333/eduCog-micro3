import { z } from 'zod';
import { 
  CourseDataSchema, 
  LearningGoalsSchema, 
  ChapterHighlightsSchema,
  CourseChapterSchema
} from '@/types/course';
import { 
  ExperimentConfigSchema, 
  CodeSnippetSchema, 
  ExperimentTemplateSchema 
} from '@/types/experiment';

/**
 * Validation schemas and utilities for data architecture
 * Provides runtime type checking and data validation
 */

// Re-export schemas for easy access
export {
  CourseDataSchema,
  LearningGoalsSchema,
  ChapterHighlightsSchema,
  CourseChapterSchema,
  ExperimentConfigSchema,
  CodeSnippetSchema,
  ExperimentTemplateSchema
};

/**
 * Validate course chapters data
 */
export const validateCourseChapters = (data: unknown) => {
  try {
    const result = CourseDataSchema.parse(data);
    return {
      success: true,
      data: result,
      errors: []
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        data: null,
        errors: error.errors.map(err => ({
          path: err.path.join('.'),
          message: err.message,
          code: err.code
        }))
      };
    }
    return {
      success: false,
      data: null,
      errors: [{ path: 'unknown', message: 'Unknown validation error', code: 'unknown' }]
    };
  }
};

/**
 * Validate experiment configurations
 */
export const validateExperimentConfigs = (data: unknown) => {
  if (!Array.isArray(data)) {
    return {
      success: false,
      data: null,
      errors: [{ path: 'root', message: 'Expected array of experiments', code: 'invalid_type' }]
    };
  }

  const results = [];
  const errors = [];

  for (let i = 0; i < data.length; i++) {
    try {
      const result = ExperimentConfigSchema.parse(data[i]);
      results.push(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        errors.push(...error.errors.map(err => ({
          path: `[${i}].${err.path.join('.')}`,
          message: err.message,
          code: err.code
        })));
      }
    }
  }

  return {
    success: errors.length === 0,
    data: results,
    errors
  };
};

/**
 * Validate code snippets
 */
export const validateCodeSnippets = (data: unknown) => {
  if (!Array.isArray(data)) {
    return {
      success: false,
      data: null,
      errors: [{ path: 'root', message: 'Expected array of code snippets', code: 'invalid_type' }]
    };
  }

  const results = [];
  const errors = [];

  for (let i = 0; i < data.length; i++) {
    try {
      const result = CodeSnippetSchema.parse(data[i]);
      results.push(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        errors.push(...error.errors.map(err => ({
          path: `[${i}].${err.path.join('.')}`,
          message: err.message,
          code: err.code
        })));
      }
    }
  }

  return {
    success: errors.length === 0,
    data: results,
    errors
  };
};

/**
 * Validate experiment templates
 */
export const validateExperimentTemplates = (data: unknown) => {
  if (!Array.isArray(data)) {
    return {
      success: false,
      data: null,
      errors: [{ path: 'root', message: 'Expected array of experiment templates', code: 'invalid_type' }]
    };
  }

  const results = [];
  const errors = [];

  for (let i = 0; i < data.length; i++) {
    try {
      const result = ExperimentTemplateSchema.parse(data[i]);
      results.push(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        errors.push(...error.errors.map(err => ({
          path: `[${i}].${err.path.join('.')}`,
          message: err.message,
          code: err.code
        })));
      }
    }
  }

  return {
    success: errors.length === 0,
    data: results,
    errors
  };
};

/**
 * Comprehensive data validation for the entire data architecture
 */
export const validateAllData = (data: {
  courseChapters?: unknown;
  experiments?: unknown;
  codeSnippets?: unknown;
  experimentTemplates?: unknown;
}) => {
  const results = {
    courseChapters: data.courseChapters ? validateCourseChapters(data.courseChapters) : null,
    experiments: data.experiments ? validateExperimentConfigs(data.experiments) : null,
    codeSnippets: data.codeSnippets ? validateCodeSnippets(data.codeSnippets) : null,
    experimentTemplates: data.experimentTemplates ? validateExperimentTemplates(data.experimentTemplates) : null
  };

  const hasErrors = Object.values(results)
    .filter(Boolean)
    .some(result => !result.success);

  const allErrors = Object.entries(results)
    .filter(([_, result]) => result && !result.success)
    .flatMap(([key, result]) => 
      result!.errors.map(error => ({
        section: key,
        ...error
      }))
    );

  return {
    success: !hasErrors,
    results,
    errors: allErrors,
    summary: {
      totalSections: Object.keys(data).length,
      validSections: Object.values(results).filter(r => r?.success).length,
      totalErrors: allErrors.length
    }
  };
};

/**
 * Safe data loader with validation
 */
export const safeLoadData = <T>(
  data: unknown, 
  validator: (data: unknown) => { success: boolean; data: T | null; errors: any[] }
): T | null => {
  const result = validator(data);
  
  if (!result.success) {
    console.error('Data validation failed:', result.errors);
    return null;
  }
  
  return result.data;
};

/**
 * Development mode data validation helper
 */
export const validateInDevelopment = (data: any, name: string) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`🔍 Validating ${name}...`);
    
    const startTime = Date.now();
    let result;
    
    switch (name) {
      case 'courseChapters':
        result = validateCourseChapters(data);
        break;
      case 'experiments':
        result = validateExperimentConfigs(data);
        break;
      case 'codeSnippets':
        result = validateCodeSnippets(data);
        break;
      case 'experimentTemplates':
        result = validateExperimentTemplates(data);
        break;
      default:
        console.warn(`Unknown data type: ${name}`);
        return;
    }
    
    const duration = Date.now() - startTime;
    
    if (result && result.success) {
      console.log(`✅ ${name} validation passed (${duration}ms)`);
    } else if (result) {
      console.error(`❌ ${name} validation failed (${duration}ms):`, result.errors);
    }
  }
};

export default {
  validateCourseChapters,
  validateExperimentConfigs,
  validateCodeSnippets,
  validateExperimentTemplates,
  validateAllData,
  safeLoadData,
  validateInDevelopment
};