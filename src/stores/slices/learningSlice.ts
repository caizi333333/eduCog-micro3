import { StateCreator } from 'zustand';
import { AppStore, LearningProgress, LearningSlice, KnowledgeNodeProgress } from '../types';

const initialLearningProgress: LearningProgress = {
  completedModules: [],
  currentModule: null,
  knowledgeMap: {},
  learningPath: [],
  lastActivityTime: 0,
  sessionDuration: 0,
  streakData: {
    currentStreak: 0,
    longestStreak: 0,
    lastActivityDate: '',
    weeklyGoal: 5, // Default: 5 sessions per week
    weeklyProgress: 0,
  },
};

export const createLearningSlice: StateCreator<AppStore, [], [], LearningSlice> = (set, get) => ({
  progress: initialLearningProgress,

  completeModule: (moduleId: string) => set((state) => {
    if (state.progress.completedModules.includes(moduleId)) {
      return state; // Already completed
    }

    return {
      progress: {
        ...state.progress,
        completedModules: [...state.progress.completedModules, moduleId],
        lastActivityTime: Date.now(),
      },
    };
  }),

  setCurrentModule: (moduleId: string | null) => set((state) => ({
    progress: {
      ...state.progress,
      currentModule: moduleId,
      lastActivityTime: Date.now(),
    },
  })),

  updateKnowledgeNode: (nodeId: string, progress: Partial<KnowledgeNodeProgress>) => set((state) => {
    const existingProgress = state.progress.knowledgeMap[nodeId];
    const updatedProgress: KnowledgeNodeProgress = {
      ...existingProgress,
      nodeId,
      completed: false,
      score: 0,
      attempts: 0,
      lastAttemptTime: Date.now(),
      mastery: 'beginner',
      ...progress,
    };

    return {
      progress: {
        ...state.progress,
        knowledgeMap: {
          ...state.progress.knowledgeMap,
          [nodeId]: updatedProgress,
        },
        lastActivityTime: Date.now(),
      },
    };
  }),

  updateLearningPath: (path: string[]) => set((state) => ({
    progress: {
      ...state.progress,
      learningPath: [...path],
    },
  })),

  recordActivity: () => set((state) => {
    const now = Date.now();
    const sessionStart = state.progress.lastActivityTime;
    const sessionDuration = sessionStart > 0 ? now - sessionStart : 0;

    return {
      progress: {
        ...state.progress,
        lastActivityTime: now,
        sessionDuration: state.progress.sessionDuration + sessionDuration,
      },
    };
  }),

  updateStreak: () => set((state) => {
    const today = new Date().toDateString();
    const { streakData } = state.progress;
    const lastActivity = new Date(streakData.lastActivityDate).toDateString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();

    let newStreak = streakData.currentStreak;
    
    if (lastActivity === today) {
      // Already counted today, no change
      return state;
    } else if (lastActivity === yesterday) {
      // Consecutive day, increment streak
      newStreak = streakData.currentStreak + 1;
    } else if (lastActivity < yesterday) {
      // Streak broken, reset to 1
      newStreak = 1;
    }

    // Calculate weekly progress
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const weeklyProgress = streakData.lastActivityDate >= startOfWeek.toISOString()
      ? Math.min(streakData.weeklyProgress + 1, streakData.weeklyGoal)
      : 1;

    return {
      progress: {
        ...state.progress,
        streakData: {
          ...streakData,
          currentStreak: newStreak,
          longestStreak: Math.max(streakData.longestStreak, newStreak),
          lastActivityDate: today,
          weeklyProgress,
        },
      },
    };
  }),

  setWeeklyGoal: (goal: number) => set((state) => ({
    progress: {
      ...state.progress,
      streakData: {
        ...state.progress.streakData,
        weeklyGoal: Math.max(1, goal), // Minimum goal of 1
      },
    },
  })),

  resetProgress: () => set((state) => ({
    progress: { ...initialLearningProgress },
  })),
});