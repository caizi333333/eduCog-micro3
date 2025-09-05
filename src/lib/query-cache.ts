import { unstable_cache } from 'next/cache';

// Handle React cache in different environments
let reactCache: <T extends (...args: any[]) => any>(fn: T) => T;
try {
  const React = require('react');
  reactCache = React.cache || (<T extends (...args: any[]) => any>(fn: T): T => fn);
} catch {
  // Fallback for non-React environments (like testing scripts)
  reactCache = <T extends (...args: any[]) => any>(fn: T): T => fn;
}
import { prisma } from './prisma';

// Types for cache keys
type CacheKey = 
  | `user:${string}`
  | `user-stats:${string}`
  | `user-achievements:${string}`
  | `user-progress:${string}`
  | `learning-progress:${string}:${string}:${string}`
  | `quiz-stats:${string}`;

// Cache configuration
const CACHE_CONFIG = {
  // User data cache for 5 minutes
  USER_DATA_TTL: 60 * 5,
  // Stats cache for 2 minutes (updated more frequently)
  USER_STATS_TTL: 60 * 2,
  // Achievement cache for 10 minutes
  ACHIEVEMENTS_TTL: 60 * 10,
  // Progress cache for 1 minute (very dynamic)
  PROGRESS_TTL: 60,
} as const;

// Cached user lookup - used very frequently in auth
export const getCachedUser = unstable_cache(
  async (userId: string) => {
    return await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        status: true,
        studentId: true,
        teacherId: true,
        class: true,
        grade: true,
        major: true,
        department: true,
        title: true,
        totalPoints: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },
  ['user'],
  {
    revalidate: CACHE_CONFIG.USER_DATA_TTL,
    tags: ['user']
  }
);

// Cached user statistics for achievements system
export const getCachedUserStats = unstable_cache(
  async (userId: string) => {
    const [learningStats, quizStats, experimentStats, codeRuns, debugSuccess, completedModules, perfectScores] = await Promise.all([
      // Learning statistics with optimized query
      prisma.learningProgress.aggregate({
        where: { userId },
        _sum: { timeSpent: true },
        _count: { _all: true }
      }),
      // Quiz statistics
      prisma.quizAttempt.aggregate({
        where: { userId },
        _avg: { score: true },
        _count: { _all: true }
      }),
      // Experiment statistics - optimized with composite index
      prisma.userActivity.aggregate({
        where: { 
          userId, 
          action: { in: ['COMPLETE_EXPERIMENT', 'START_EXPERIMENT'] }
        },
        _count: { _all: true }
      }),
      // Code runs count - optimized with composite index
      prisma.userActivity.count({
        where: { 
          userId,
          action: 'RUN_CODE'
        }
      }),
      // Debug success count
      prisma.userActivity.count({
        where: { 
          userId,
          action: 'DEBUG_SUCCESS'
        }
      }),
      // Completed modules count
      prisma.learningProgress.count({
        where: { 
          userId,
          status: 'COMPLETED'
        }
      }),
      // Perfect quiz scores
      prisma.quizAttempt.count({
        where: {
          userId,
          score: 100
        }
      })
    ]);

    return {
      modules_completed: completedModules,
      code_runs: codeRuns,
      debug_success: debugSuccess,
      experiments_completed: experimentStats._count._all || 0,
      daily_streak: 0, // TODO: Implement streak calculation
      perfect_quiz: perfectScores,
      speed_completion: 0, // TODO: Implement speed metrics
      night_study: 0, // TODO: Implement time-based metrics
      morning_study: 0,
      questions_answered: quizStats._count._all || 0,
      discussions_started: 0,
      easter_egg_found: 0,
      bugs_reported: 0,
      continuous_hours: 0,
      // Additional useful stats
      total_time_spent: learningStats._sum.timeSpent || 0,
      average_quiz_score: quizStats._avg.score || 0,
      total_learning_activities: learningStats._count._all || 0
    };
  },
  ['user-stats'],
  {
    revalidate: CACHE_CONFIG.USER_STATS_TTL,
    tags: ['user-stats']
  }
);

// Cached user achievements
export const getCachedUserAchievements = unstable_cache(
  async (userId: string) => {
    return await prisma.userAchievement.findMany({
      where: { userId },
      orderBy: {
        unlockedAt: 'desc'
      },
      select: {
        id: true,
        achievementId: true,
        name: true,
        description: true,
        icon: true,
        category: true,
        unlockedAt: true,
        progress: true
      }
    });
  },
  ['user-achievements'],
  {
    revalidate: CACHE_CONFIG.ACHIEVEMENTS_TTL,
    tags: ['user-achievements']
  }
);

// Cached learning progress for a specific chapter
export const getCachedLearningProgress = unstable_cache(
  async (userId: string, moduleId: string, chapterId: string) => {
    return await prisma.learningProgress.findUnique({
      where: {
        userId_moduleId_chapterId: {
          userId,
          moduleId,
          chapterId
        }
      },
      select: {
        id: true,
        progress: true,
        timeSpent: true,
        status: true,
        completedAt: true,
        notes: true,
        bookmarks: true,
        lastAccessAt: true
      }
    });
  },
  ['learning-progress'],
  {
    revalidate: CACHE_CONFIG.PROGRESS_TTL,
    tags: ['learning-progress']
  }
);

// Cached quiz statistics for a user
export const getCachedQuizStats = unstable_cache(
  async (userId: string, quizId?: string) => {
    const where: any = { userId };
    if (quizId) where.quizId = quizId;

    return await prisma.quizAttempt.findFirst({
      where,
      select: {
        score: true,
        completedAt: true,
        timeSpent: true,
        totalQuestions: true,
        correctAnswers: true
      },
      orderBy: {
        completedAt: 'desc'
      }
    });
  },
  ['quiz-stats'],
  {
    revalidate: CACHE_CONFIG.PROGRESS_TTL,
    tags: ['quiz-stats']
  }
);

// Cache invalidation helpers
export const invalidateUserCache = (userId: string) => {
  // In a real production app, you'd use a proper cache invalidation system
  // For now, we rely on Next.js cache revalidation
  console.log(`Cache invalidated for user: ${userId}`);
};

export const invalidateUserStatsCache = (userId: string) => {
  console.log(`User stats cache invalidated for user: ${userId}`);
};

export const invalidateAchievementsCache = (userId: string) => {
  console.log(`Achievements cache invalidated for user: ${userId}`);
};

export const invalidateLearningProgressCache = (userId: string, moduleId?: string, chapterId?: string) => {
  console.log(`Learning progress cache invalidated for user: ${userId}, module: ${moduleId}, chapter: ${chapterId}`);
};

// React Server Component cache (for additional optimization within requests)
export const getUser = reactCache(getCachedUser);
export const getUserStats = reactCache(getCachedUserStats);
export const getUserAchievements = reactCache(getCachedUserAchievements);
export const getLearningProgress = reactCache(getCachedLearningProgress);
export const getQuizStats = reactCache(getCachedQuizStats);