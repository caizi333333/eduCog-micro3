import { create } from 'zustand';
import { persist, createJSONStorage, subscribeWithSelector } from 'zustand/middleware';
import { devtools } from 'zustand/middleware';
import { AppStore } from './types';
import { createUserSlice } from './slices/userSlice';
import { createUISlice } from './slices/uiSlice';
import { createLearningSlice } from './slices/learningSlice';
import { createQuizSlice } from './slices/quizSlice';
import { createSimulationSlice } from './slices/simulationSlice';
import { createPerformanceSlice } from './slices/performanceSlice';

// Create the combined store with all slices
const useAppStore = create<AppStore>()(
  devtools(
    subscribeWithSelector(
      persist(
        (...args) => ({
          ...createUserSlice(...args),
          ...createUISlice(...args),
          ...createLearningSlice(...args),
          ...createQuizSlice(...args),
          ...createSimulationSlice(...args),
          ...createPerformanceSlice(...args),
        }),
        {
          name: 'educog-app-store',
          storage: createJSONStorage(() => localStorage),
          skipHydration: true,
          partialize: (state) => ({
            // User data
            user: state.user,
            userStats: state.userStats,
            achievements: state.achievements,
            
            // UI preferences
            ui: {
              theme: state.ui.theme,
              sidebarCollapsed: state.ui.sidebarCollapsed,
              loading: {},
              errors: {},
              // Don't persist notifications
            },
            
            // Learning progress
            progress: state.progress,
            
            // Quiz state
            quiz: {
              savedProgress: state.quiz.savedProgress,
              performance: state.quiz.performance,
              // Don't persist current quiz session data
            },
            
            // Simulation state
            simulation: {
              experimentStatus: state.simulation.experimentStatus,
              history: state.simulation.history.slice(0, 10), // Only keep 10 recent entries
              // Don't persist runtime state
            },

            // Performance state (selective persistence)
            performance: {
              performanceScore: state.performance.performanceScore,
              thresholds: state.performance.thresholds,
              isMonitoringActive: state.performance.isMonitoringActive,
              // Don't persist metrics arrays to avoid localStorage bloat
              // They will be regenerated on app restart
            },
          }),
          version: 1,
          migrate: (persistedState: any, version: number) => {
            // Handle version migrations here if needed
            if (version === 0) {
              // Migration from version 0 to 1
              return {
                ...persistedState,
                ui: {
                  theme: 'system',
                  sidebarCollapsed: false,
                  activeTab: '',
                  notifications: [],
                  loading: {},
                  errors: {},
                  ...persistedState.ui,
                },
              };
            }
            return persistedState;
          },
          onRehydrateStorage: (state) => {
            console.log('Hydrating store...');
            return (state, error) => {
              if (error) {
                console.error('Store hydration failed:', error);
              } else {
                console.log('Store hydrated successfully');
              }
            };
          },
        }
      )
    ),
    {
      name: 'EduCog-Store',
      enabled: process.env.NODE_ENV === 'development',
    }
  )
);

export default useAppStore;

// Cached server snapshots for SSR compatibility
const cachedUserSnapshot = {
  user: null,
  userStats: null,
  achievements: [],
  isAuthenticated: false,
  loading: {},
};

const cachedUISnapshot = {
  theme: 'light',
  sidebarCollapsed: false,
  activeTab: 'dashboard',
  notifications: [],
  loading: {},
  errors: {},
};

const cachedNotificationsSnapshot: any[] = [];
const cachedThemeSnapshot = 'light';

// Selector hooks for optimized subscriptions
export const useUser = () => useAppStore(
  (state) => ({
    user: state.user,
    userStats: state.userStats,
    achievements: state.achievements,
    isAuthenticated: state.isAuthenticated,
  }),
  // getServerSnapshot for SSR compatibility
  () => cachedUserSnapshot
);

export const useUserActions = () => useAppStore((state) => ({
  setUser: state.setUser,
  setUserStats: state.setUserStats,
  setAchievements: state.setAchievements,
  clearUserData: state.clearUserData,
  updateUserStats: state.updateUserStats,
  addAchievement: state.addAchievement,
  shouldRefetch: state.shouldRefetch,
}));

export const useUI = () => useAppStore(
  (state) => state.ui,
  // getServerSnapshot for SSR compatibility
  () => cachedUISnapshot
);

export const useUIActions = () => useAppStore((state) => ({
  setTheme: state.setTheme,
  toggleSidebar: state.toggleSidebar,
  setSidebarCollapsed: state.setSidebarCollapsed,
  setActiveTab: state.setActiveTab,
  addNotification: state.addNotification,
  removeNotification: state.removeNotification,
  markNotificationRead: state.markNotificationRead,
  clearAllNotifications: state.clearAllNotifications,
  setLoading: state.setLoading,
  setError: state.setError,
  clearErrors: state.clearErrors,
}));

export const useNotifications = () => useAppStore(
  (state) => state.ui.notifications,
  // getServerSnapshot for SSR compatibility
  () => cachedNotificationsSnapshot
);

// Alias for useNotifications - for backward compatibility
export const useNotify = () => useAppStore((state) => state.ui.notifications);

export const useTheme = () => useAppStore(
  (state) => state.ui.theme,
  // getServerSnapshot for SSR compatibility
  () => cachedThemeSnapshot
);

export const useSidebarState = () => useAppStore((state) => ({
  collapsed: state.ui.sidebarCollapsed,
  toggle: state.toggleSidebar,
  setCollapsed: state.setSidebarCollapsed,
}));

export const useLearningProgress = () => useAppStore((state) => state.progress);

export const useLearningActions = () => useAppStore((state) => ({
  completeModule: state.completeModule,
  setCurrentModule: state.setCurrentModule,
  updateKnowledgeNode: state.updateKnowledgeNode,
  updateLearningPath: state.updateLearningPath,
  recordActivity: state.recordActivity,
  updateStreak: state.updateStreak,
  setWeeklyGoal: state.setWeeklyGoal,
  resetProgress: state.resetProgress,
}));

export const useQuizState = () => useAppStore((state) => state.quiz);

export const useQuizActions = () => useAppStore((state) => ({
  setCurrentQuiz: state.setCurrentQuiz,
  setAnswer: state.setAnswer,
  setCurrentQuestionIndex: state.setCurrentQuestionIndex,
  setResults: state.setResults,
  saveProgress: state.saveProgress,
  loadProgress: state.loadProgress,
  clearSavedProgress: state.clearSavedProgress,
  updatePerformance: state.updatePerformance,
  resetQuiz: state.resetQuiz,
}));

export const useSimulationState = () => useAppStore((state) => state.simulation);

export const useSimulationActions = () => useAppStore((state) => ({
  setCurrentExperiment: state.setCurrentExperiment,
  setCode: state.setCode,
  setSimulatorState: state.setSimulatorState,
  setRunning: state.setRunning,
  setPaused: state.setPaused,
  addBreakpoint: state.addBreakpoint,
  removeBreakpoint: state.removeBreakpoint,
  clearBreakpoints: state.clearBreakpoints,
  setResult: state.setResult,
  setError: state.setError,
  updateExperimentStatus: state.updateExperimentStatus,
  addToHistory: state.addToHistory,
  clearHistory: state.clearHistory,
  resetSimulation: state.resetSimulation,
}));

// Loading and error state helpers
export const useLoadingState = (key: string) => 
  useAppStore((state) => state.ui.loading[key] || false);

export const useErrorState = (key: string) => 
  useAppStore((state) => state.ui.errors[key] || null);

// Complex selectors
export const useUserProgress = () => useAppStore((state) => ({
  user: state.user,
  stats: state.userStats,
  progress: state.progress,
  achievements: state.achievements,
}));

export const usePerformanceMetrics = () => useAppStore((state) => ({
  quizPerformance: state.quiz.performance,
  learningStreak: state.progress.streakData,
  completedModules: state.progress.completedModules.length,
  experimentsCompleted: Object.keys(state.simulation.experimentStatus).filter(
    id => state.simulation.experimentStatus[id]?.completed
  ).length,
}));

// Subscribe to specific state changes
export const subscribeToUserChanges = (callback: (user: any) => void) => {
  return useAppStore.subscribe(
    (state) => state.user,
    callback,
    { fireImmediately: true }
  );
};

export const subscribeToAchievements = (callback: (achievements: any[]) => void) => {
  return useAppStore.subscribe(
    (state) => state.achievements,
    callback,
    { fireImmediately: true }
  );
};

export const subscribeToThemeChanges = (callback: (theme: string) => void) => {
  return useAppStore.subscribe(
    (state) => state.ui.theme,
    callback,
    { fireImmediately: true }
  );
};

// Performance selector hooks
export const usePerformanceState = () => useAppStore((state) => state.performance);

export const usePerformanceActions = () => useAppStore((state) => ({
  recordWebVital: state.recordWebVital,
  recordCustomMetric: state.recordCustomMetric,
  recordBundleMetrics: state.recordBundleMetrics,
  recordAPIMetric: state.recordAPIMetric,
  recordComponentMetric: state.recordComponentMetric,
  updatePerformanceScore: state.updatePerformanceScore,
  detectRegressions: state.detectRegressions,
  markRegressionResolved: state.markRegressionResolved,
  setMonitoringActive: state.setMonitoringActive,
  clearOldMetrics: state.clearOldMetrics,
  exportPerformanceData: state.exportPerformanceData,
  resetPerformanceData: state.resetPerformanceData,
}));

export const usePerformanceScore = () => useAppStore((state) => state.performance.performanceScore);

export const useRegressions = () => useAppStore((state) => 
  state.performance.regressions.filter(r => !r.resolved)
);

export const useLatestWebVitals = () => useAppStore((state) => {
  const vitals = state.performance.webVitals;
  return vitals.reduce((acc, vital) => {
    if (!acc[vital.name] || vital.timestamp > acc[vital.name].timestamp) {
      acc[vital.name] = vital;
    }
    return acc;
  }, {} as Record<string, any>);
});

// Subscribe to performance changes
export const subscribeToPerformanceScore = (callback: (score: number) => void) => {
  return useAppStore.subscribe(
    (state) => state.performance.performanceScore,
    callback,
    { fireImmediately: true }
  );
};

export const subscribeToRegressions = (callback: (regressions: any[]) => void) => {
  return useAppStore.subscribe(
    (state) => state.performance.regressions.filter(r => !r.resolved),
    callback,
    { fireImmediately: true }
  );
};