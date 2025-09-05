import { z } from 'zod';

// Experiment difficulty levels
export type ExperimentDifficulty = 'basic' | 'intermediate' | 'advanced';

// Troubleshooting entry structure
export interface TroubleshootingEntry {
  issue: string;
  solution: string;
}

// Main experiment configuration interface (extending existing from lib/experiment-config.ts)
export interface ExperimentConfig {
  id: string;
  title: string;
  category: string;
  difficulty: ExperimentDifficulty;
  duration: number; // estimated completion time in minutes
  objectives: string[];
  prerequisites: string[];
  knowledgePoints: string[];
  hardwareRequirements: string[];
  code: string;
  expectedResults: string[];
  troubleshooting: TroubleshootingEntry[];
  extensions: string[];
}

// Collection of all experiment configurations
export type ExperimentData = ExperimentConfig[];

// Code snippet structure for reusable code examples
export interface CodeSnippet {
  id: string;
  title: string;
  description: string;
  language: 'assembly' | 'c' | 'pseudocode';
  category: string;
  difficulty: ExperimentDifficulty;
  code: string;
  explanation: string[];
  relatedExperiments: string[];
  tags: string[];
}

// Collection of code snippets
export type CodeSnippetData = CodeSnippet[];

// Experiment template for quick creation
export interface ExperimentTemplate {
  id: string;
  name: string;
  description: string;
  baseExperiment: string; // ID of experiment to base on
  modifications: {
    objectives?: string[];
    code?: string;
    expectedResults?: string[];
    extensions?: string[];
  };
}

// Collection of experiment templates
export type ExperimentTemplateData = ExperimentTemplate[];

// Zod validation schemas
export const TroubleshootingEntrySchema = z.object({
  issue: z.string().min(1, 'Issue description is required'),
  solution: z.string().min(1, 'Solution description is required'),
});

export const ExperimentConfigSchema = z.object({
  id: z.string().min(1, 'Experiment ID is required'),
  title: z.string().min(1, 'Title is required'),
  category: z.string().min(1, 'Category is required'),
  difficulty: z.enum(['basic', 'intermediate', 'advanced']),
  duration: z.number().positive('Duration must be positive'),
  objectives: z.array(z.string()).min(1, 'At least one objective required'),
  prerequisites: z.array(z.string()),
  knowledgePoints: z.array(z.string()).min(1, 'At least one knowledge point required'),
  hardwareRequirements: z.array(z.string()).min(1, 'Hardware requirements needed'),
  code: z.string().min(1, 'Code is required'),
  expectedResults: z.array(z.string()).min(1, 'Expected results required'),
  troubleshooting: z.array(TroubleshootingEntrySchema),
  extensions: z.array(z.string()),
});

export const CodeSnippetSchema = z.object({
  id: z.string().min(1, 'Snippet ID is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  language: z.enum(['assembly', 'c', 'pseudocode']),
  category: z.string().min(1, 'Category is required'),
  difficulty: z.enum(['basic', 'intermediate', 'advanced']),
  code: z.string().min(1, 'Code is required'),
  explanation: z.array(z.string()).min(1, 'Explanation required'),
  relatedExperiments: z.array(z.string()),
  tags: z.array(z.string()),
});

export const ExperimentTemplateSchema = z.object({
  id: z.string().min(1, 'Template ID is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  baseExperiment: z.string().min(1, 'Base experiment ID required'),
  modifications: z.object({
    objectives: z.array(z.string()).optional(),
    code: z.string().optional(),
    expectedResults: z.array(z.string()).optional(),
    extensions: z.array(z.string()).optional(),
  }),
});

// Type guards for runtime validation
export const isExperimentConfig = (obj: unknown): obj is ExperimentConfig => {
  return ExperimentConfigSchema.safeParse(obj).success;
};

export const isCodeSnippet = (obj: unknown): obj is CodeSnippet => {
  return CodeSnippetSchema.safeParse(obj).success;
};

export const isExperimentTemplate = (obj: unknown): obj is ExperimentTemplate => {
  return ExperimentTemplateSchema.safeParse(obj).success;
};

// Validation functions
export const validateExperimentData = (data: unknown): ExperimentData => {
  if (!Array.isArray(data)) {
    throw new Error('Experiment data must be an array');
  }
  
  const results: ExperimentConfig[] = [];
  for (let i = 0; i < data.length; i++) {
    const result = ExperimentConfigSchema.safeParse(data[i]);
    if (!result.success) {
      throw new Error(`Invalid experiment at index ${i}: ${result.error.message}`);
    }
    results.push(result.data);
  }
  
  return results;
};