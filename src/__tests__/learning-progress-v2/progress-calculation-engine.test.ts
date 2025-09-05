/**
 * 智能学习进度计算引擎测试
 */

import { ProgressCalculationEngine } from '@/lib/learning-progress-v2/progress-calculation-engine';
import { LearningSession, UserLearningProfile } from '@/lib/learning-progress-v2/types';

describe('ProgressCalculationEngine', () => {
  let engine: ProgressCalculationEngine;

  beforeEach(() => {
    engine = new ProgressCalculationEngine();
  });

  describe('calculateProgress', () => {
    it('should calculate basic progress for a simple session', async () => {
      const session: LearningSession = {
        sessionId: 'test-session-1',
        userId: 'test-user-1',
        chapterId: 'chapter-01',
        moduleId: 'module-01',
        startTime: Date.now() - 30 * 60 * 1000, // 30分钟前
        endTime: Date.now(),
        totalActiveTime: 25 * 60, // 25分钟活跃时间
        totalIdleTime: 5 * 60,    // 5分钟空闲时间
        interactions: [
          {
            type: 'click',
            timestamp: Date.now() - 29 * 60 * 1000,
            elementId: 'test-element'
          },
          {
            type: 'code_run',
            timestamp: Date.now() - 20 * 60 * 1000,
            elementId: 'code-editor'
          },
          {
            type: 'quiz_submit',
            timestamp: Date.now() - 10 * 60 * 1000,
            elementId: 'quiz-form'
          }
        ],
        learningActivities: [
          {
            type: 'reading',
            startTime: Date.now() - 29 * 60 * 1000,
            endTime: Date.now() - 20 * 60 * 1000,
            quality: 80
          },
          {
            type: 'coding',
            startTime: Date.now() - 20 * 60 * 1000,
            endTime: Date.now() - 15 * 60 * 1000,
            result: { success: true },
            quality: 90
          },
          {
            type: 'quiz',
            startTime: Date.now() - 10 * 60 * 1000,
            endTime: Date.now() - 5 * 60 * 1000,
            result: { score: 85 },
            quality: 85
          }
        ]
      };

      const result = await engine.calculateProgress(session);

      expect(result).toBeDefined();
      expect(result.overallProgress).toBeGreaterThan(0);
      expect(result.overallProgress).toBeLessThanOrEqual(100);
      expect(result.dimensionScores).toBeDefined();
      expect(result.dimensionScores.time).toBeGreaterThan(0);
      expect(result.dimensionScores.interaction).toBeGreaterThan(0);
      expect(result.dimensionScores.mastery).toBeGreaterThan(0);
      expect(result.dimensionScores.quality).toBeGreaterThan(0);
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(100);
      expect(result.recommendations).toBeDefined();
      expect(result.insights).toBeDefined();
    });

    it('should apply personalized weights based on user profile', async () => {
      const session: LearningSession = {
        sessionId: 'test-session-2',
        userId: 'test-user-2',
        chapterId: 'chapter-01',
        moduleId: 'module-01',
        startTime: Date.now() - 60 * 60 * 1000,
        endTime: Date.now(),
        totalActiveTime: 50 * 60,
        totalIdleTime: 10 * 60,
        interactions: [],
        learningActivities: []
      };

      const userProfile: UserLearningProfile = {
        userId: 'test-user-2',
        learningSpeed: 'fast',
        preferredLearningTime: 'morning',
        interactionStyle: 'hands-on',
        attentionSpan: 45,
        strengthAreas: ['coding'],
        weaknessAreas: ['theory'],
        learningConsistency: 85,
        profileMetadata: {
          lastProfileUpdate: Date.now(),
          dataPoints: 10,
          confidenceLevel: 90
        }
      };

      const result = await engine.calculateProgress(session, userProfile);

      expect(result).toBeDefined();
      expect(result.overallProgress).toBeGreaterThan(0);
      // 快速学习者应该有不同的权重分配
      expect(result.dimensionScores).toBeDefined();
    });

    it('should handle empty session gracefully', async () => {
      const session: LearningSession = {
        sessionId: 'empty-session',
        userId: 'test-user-3',
        chapterId: 'chapter-01',
        moduleId: 'module-01',
        startTime: Date.now() - 5 * 60 * 1000,
        totalActiveTime: 0,
        totalIdleTime: 0,
        interactions: [],
        learningActivities: []
      };

      const result = await engine.calculateProgress(session);

      expect(result).toBeDefined();
      expect(result.overallProgress).toBe(0);
      expect(result.dimensionScores.time).toBe(0);
      expect(result.dimensionScores.interaction).toBe(0);
    });

    it('should generate appropriate recommendations for low scores', async () => {
      const session: LearningSession = {
        sessionId: 'low-score-session',
        userId: 'test-user-4',
        chapterId: 'chapter-01',
        moduleId: 'module-01',
        startTime: Date.now() - 10 * 60 * 1000,
        endTime: Date.now(),
        totalActiveTime: 2 * 60, // 很少的活跃时间
        totalIdleTime: 8 * 60,   // 大量空闲时间
        interactions: [
          {
            type: 'click',
            timestamp: Date.now() - 9 * 60 * 1000,
            elementId: 'test'
          }
        ],
        learningActivities: [
          {
            type: 'reading',
            startTime: Date.now() - 9 * 60 * 1000,
            endTime: Date.now() - 8 * 60 * 1000,
            quality: 30 // 低质量
          }
        ]
      };

      const result = await engine.calculateProgress(session);

      expect(result).toBeDefined();
      expect(result.overallProgress).toBeLessThan(50);
      expect(result.recommendations.length).toBeGreaterThan(0);
      
      // 应该有时间管理相关的推荐
      const timeRecommendation = result.recommendations.find(r => r.type === 'time_management');
      expect(timeRecommendation).toBeDefined();
    });

    it('should generate insights for high performance', async () => {
      const session: LearningSession = {
        sessionId: 'high-performance-session',
        userId: 'test-user-5',
        chapterId: 'chapter-01',
        moduleId: 'module-01',
        startTime: Date.now() - 60 * 60 * 1000,
        endTime: Date.now(),
        totalActiveTime: 55 * 60, // 高活跃时间
        totalIdleTime: 5 * 60,    // 少量空闲时间
        interactions: [
          // 多样化的高质量交互
          { type: 'click', timestamp: Date.now() - 55 * 60 * 1000, elementId: 'content' },
          { type: 'code_run', timestamp: Date.now() - 50 * 60 * 1000, elementId: 'editor' },
          { type: 'quiz_submit', timestamp: Date.now() - 30 * 60 * 1000, elementId: 'quiz' },
          { type: 'note_create', timestamp: Date.now() - 20 * 60 * 1000, elementId: 'notes' },
          { type: 'code_run', timestamp: Date.now() - 15 * 60 * 1000, elementId: 'editor' },
          { type: 'quiz_submit', timestamp: Date.now() - 10 * 60 * 1000, elementId: 'quiz2' }
        ],
        learningActivities: [
          {
            type: 'reading',
            startTime: Date.now() - 55 * 60 * 1000,
            endTime: Date.now() - 45 * 60 * 1000,
            quality: 95
          },
          {
            type: 'coding',
            startTime: Date.now() - 45 * 60 * 1000,
            endTime: Date.now() - 35 * 60 * 1000,
            result: { success: true, attempts: 1 },
            quality: 90
          },
          {
            type: 'quiz',
            startTime: Date.now() - 30 * 60 * 1000,
            endTime: Date.now() - 25 * 60 * 1000,
            result: { score: 95 },
            quality: 95
          }
        ]
      };

      const result = await engine.calculateProgress(session);

      expect(result).toBeDefined();
      expect(result.overallProgress).toBeGreaterThan(80);
      expect(result.insights.length).toBeGreaterThan(0);
      
      // 应该有里程碑洞察
      const milestoneInsight = result.insights.find(i => i.type === 'milestone');
      expect(milestoneInsight).toBeDefined();
    });

    it('should calculate dimension scores correctly', async () => {
      const session: LearningSession = {
        sessionId: 'dimension-test-session',
        userId: 'test-user-6',
        chapterId: 'chapter-01',
        moduleId: 'module-01',
        startTime: Date.now() - 45 * 60 * 1000,
        endTime: Date.now(),
        totalActiveTime: 40 * 60, // 良好的活跃时间
        totalIdleTime: 5 * 60,    // 少量空闲时间
        interactions: [
          // 测试不同类型的交互权重
          { type: 'click', timestamp: Date.now() - 40 * 60 * 1000, elementId: 'content' },
          { type: 'scroll', timestamp: Date.now() - 39 * 60 * 1000, elementId: 'page' },
          { type: 'keypress', timestamp: Date.now() - 35 * 60 * 1000, elementId: 'input' },
          { type: 'code_run', timestamp: Date.now() - 30 * 60 * 1000, elementId: 'editor' },
          { type: 'quiz_submit', timestamp: Date.now() - 15 * 60 * 1000, elementId: 'quiz' },
          { type: 'note_create', timestamp: Date.now() - 10 * 60 * 1000, elementId: 'notes' }
        ],
        learningActivities: [
          {
            type: 'reading',
            startTime: Date.now() - 40 * 60 * 1000,
            endTime: Date.now() - 30 * 60 * 1000,
            quality: 85
          },
          {
            type: 'coding',
            startTime: Date.now() - 30 * 60 * 1000,
            endTime: Date.now() - 20 * 60 * 1000,
            result: { success: true, executionTime: 2000 },
            quality: 90
          },
          {
            type: 'quiz',
            startTime: Date.now() - 15 * 60 * 1000,
            endTime: Date.now() - 10 * 60 * 1000,
            result: { score: 88, timeSpent: 300 },
            quality: 88
          }
        ]
      };

      const result = await engine.calculateProgress(session);

      expect(result).toBeDefined();
      
      // 验证各维度得分范围
      expect(result.dimensionScores.time).toBeGreaterThanOrEqual(0);
      expect(result.dimensionScores.time).toBeLessThanOrEqual(100);
      
      expect(result.dimensionScores.interaction).toBeGreaterThanOrEqual(0);
      expect(result.dimensionScores.interaction).toBeLessThanOrEqual(100);
      
      expect(result.dimensionScores.mastery).toBeGreaterThanOrEqual(0);
      expect(result.dimensionScores.mastery).toBeLessThanOrEqual(100);
      
      expect(result.dimensionScores.quality).toBeGreaterThanOrEqual(0);
      expect(result.dimensionScores.quality).toBeLessThanOrEqual(100);

      // 由于有高价值交互，交互得分应该较高
      expect(result.dimensionScores.interaction).toBeGreaterThan(50);
      
      // 由于学习时间合理，时间得分应该不错
      expect(result.dimensionScores.time).toBeGreaterThan(60);
    });
  });
});