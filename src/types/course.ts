import { ReactNode } from 'react';
import { z } from 'zod';

// Core learning goals structure
export interface LearningGoals {
  knowledge: string[];
  skills: string[];
  ideology: string;
}

// Chapter highlights with key learning points
export interface ChapterHighlights {
  keyPoints: ReactNode[];
  difficultPoints: ReactNode[];
  commonMistakes: ReactNode[];
  examPoints: ReactNode[];
}

// Main chapter data structure
export interface CourseChapter {
  id: string;
  title: string;
  estimatedTime: string;
  goals: LearningGoals;
  content: ReactNode;
  highlights: ChapterHighlights;
}

// Collection of all course chapters
export type CourseData = CourseChapter[];

// Zod validation schemas for runtime type checking
export const LearningGoalsSchema = z.object({
  knowledge: z.array(z.string()),
  skills: z.array(z.string()),
  ideology: z.string(),
});

export const ChapterHighlightsSchema = z.object({
  keyPoints: z.array(z.any()), // ReactNode is hard to validate at runtime
  difficultPoints: z.array(z.any()),
  commonMistakes: z.array(z.any()),
  examPoints: z.array(z.any()),
});

export const CourseChapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  estimatedTime: z.string(),
  goals: LearningGoalsSchema,
  content: z.any(), // ReactNode is hard to validate at runtime
  highlights: ChapterHighlightsSchema,
});

export const CourseDataSchema = z.array(CourseChapterSchema);

// Type guards for runtime type checking
export const isLearningGoals = (obj: unknown): obj is LearningGoals => {
  return LearningGoalsSchema.safeParse(obj).success;
};

export const isCourseChapter = (obj: unknown): obj is CourseChapter => {
  return CourseChapterSchema.safeParse(obj).success;
};

export const isCourseData = (obj: unknown): obj is CourseData => {
  return CourseDataSchema.safeParse(obj).success;
};