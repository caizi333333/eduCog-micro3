/**
 * Optimized course chapters with lazy loading support
 * This file provides metadata and lazy loading functions for course chapters
 */

import { CourseChapter } from './validation';

// Essential metadata for each chapter (loaded immediately)
export interface ChapterMetadata {
  id: string;
  title: string;
  estimatedTime: string;
  learningGoals: string[];
  order: number;
}

// Load only essential chapters metadata (first 5 chapters)
export const chaptersMetadata: ChapterMetadata[] = [
  {
    id: 'ch1',
    title: '8051 微控制器概述',
    estimatedTime: '45分钟',
    learningGoals: [
      '了解8051微控制器的发展历史和应用领域',
      '掌握8051的基本特性和引脚功能',
      '理解微控制器在嵌入式系统中的作用',
    ],
    order: 1,
  },
  {
    id: 'ch2',
    title: '8051 内部结构',
    estimatedTime: '60分钟',
    learningGoals: [
      '理解8051的内部存储器结构',
      '掌握特殊功能寄存器的作用',
      '了解CPU的工作原理',
    ],
    order: 2,
  },
  {
    id: 'ch3',
    title: '8051 指令系统',
    estimatedTime: '90分钟',
    learningGoals: [
      '掌握8051的指令分类和寻址方式',
      '学会常用指令的使用方法',
      '理解指令的执行时序',
    ],
    order: 3,
  },
  {
    id: 'ch4',
    title: '中断系统',
    estimatedTime: '75分钟',
    learningGoals: [
      '理解中断的概念和作用',
      '掌握8051中断系统的结构',
      '学会中断程序的编写',
    ],
    order: 4,
  },
  {
    id: 'ch5',
    title: '定时器/计数器',
    estimatedTime: '80分钟',
    learningGoals: [
      '掌握定时器/计数器的工作原理',
      '学会各种工作模式的应用',
      '能够进行精确的定时设计',
    ],
    order: 5,
  },
];

// Lazy load individual chapter content
export const loadChapterContent = async (chapterId: string) => {
  switch (chapterId) {
    case 'ch1':
      const ch1 = await import('./chapters/chapter-1');
      return ch1.chapter1Content;
    case 'ch2':
      const ch2 = await import('./chapters/chapter-2');
      return ch2.chapter2Content;
    case 'ch3':
      const ch3 = await import('./chapters/chapter-3');
      return ch3.chapter3Content;
    case 'ch4':
      const ch4 = await import('./chapters/chapter-4');
      return ch4.chapter4Content;
    case 'ch5':
      const ch5 = await import('./chapters/chapter-5');
      return ch5.chapter5Content;
    default:
      throw new Error(`Chapter ${chapterId} not found`);
  }
};

// Create full chapter by combining metadata and content
export const createFullChapter = async (metadata: ChapterMetadata): Promise<CourseChapter> => {
  const content = await loadChapterContent(metadata.id);
  
  return {
    id: metadata.id,
    title: metadata.title,
    estimatedTime: metadata.estimatedTime,
    learningGoals: metadata.learningGoals,
    content: content.content,
    highlights: content.highlights,
    order: metadata.order,
  };
};

// Get essential chapters (first 3 for immediate loading)
export const getEssentialChaptersMetadata = (): ChapterMetadata[] => {
  return chaptersMetadata.slice(0, 3);
};

// Get all chapters metadata
export const getAllChaptersMetadata = (): ChapterMetadata[] => {
  return chaptersMetadata;
};