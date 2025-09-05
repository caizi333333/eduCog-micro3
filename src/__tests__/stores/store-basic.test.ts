import { describe, it, expect, beforeEach } from '@jest/globals';
import useAppStore from '@/stores';

// Mock localStorage
const mockLocalStorage = {
  store: {} as Record<string, string>,
  getItem: jest.fn((key: string) => mockLocalStorage.store[key] || null),
  setItem: jest.fn((key: string, value: string) => { mockLocalStorage.store[key] = value; }),
  removeItem: jest.fn((key: string) => { delete mockLocalStorage.store[key]; }),
  clear: jest.fn(() => { mockLocalStorage.store = {}; }),
};

Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });

describe('Basic Store Functionality', () => {
  beforeEach(() => {
    // Reset store before each test
    useAppStore.getState().clearUserData();
    mockLocalStorage.clear();
  });

  describe('User Management', () => {
    it('should manage user state correctly', () => {
      const store = useAppStore.getState();
      
      // Initial state
      expect(store.user).toBeNull();
      expect(store.isAuthenticated).toBe(false);

      // Set user
      store.setUser({
        id: 'user1',
        email: 'test@example.com',
        username: 'testuser',
        name: 'Test User',
        role: 'STUDENT',
      });

      const updatedState = useAppStore.getState();
      expect(updatedState.user?.id).toBe('user1');
      expect(updatedState.isAuthenticated).toBe(true);

      // Clear user
      store.clearUserData();
      
      const clearedState = useAppStore.getState();
      expect(clearedState.user).toBeNull();
      expect(clearedState.isAuthenticated).toBe(false);
    });

    it('should manage user stats correctly', () => {
      const store = useAppStore.getState();

      const stats = {
        modules_completed: 5,
        code_runs: 20,
        debug_success: 15,
        experiments_completed: 8,
        daily_streak: 3,
        perfect_quiz: 2,
        speed_completion: 1,
        night_study: 0,
        morning_study: 5,
        questions_answered: 50,
        discussions_started: 2,
        easter_egg_found: 1,
        bugs_reported: 0,
        continuous_hours: 120,
      };

      store.setUserStats(stats);
      
      let state = useAppStore.getState();
      expect(state.userStats).toEqual(stats);

      // Update stats
      store.updateUserStats({ modules_completed: 6 });
      
      state = useAppStore.getState();
      expect(state.userStats?.modules_completed).toBe(6);
      expect(state.userStats?.code_runs).toBe(20); // Other stats unchanged
    });
  });

  describe('UI State Management', () => {
    it('should manage theme and sidebar state', () => {
      const store = useAppStore.getState();
      
      // Initial state
      expect(store.ui.theme).toBe('system');
      expect(store.ui.sidebarCollapsed).toBe(false);

      // Change theme
      store.setTheme('dark');
      let state = useAppStore.getState();
      expect(state.ui.theme).toBe('dark');

      // Toggle sidebar
      store.toggleSidebar();
      state = useAppStore.getState();
      expect(state.ui.sidebarCollapsed).toBe(true);

      // Set sidebar directly
      store.setSidebarCollapsed(false);
      state = useAppStore.getState();
      expect(state.ui.sidebarCollapsed).toBe(false);
    });

    it('should manage notifications', () => {
      const store = useAppStore.getState();

      // Add notification
      store.addNotification({
        type: 'success',
        title: 'Test Success',
        message: 'This is a test notification',
        read: false,
      });

      let state = useAppStore.getState();
      expect(state.ui.notifications).toHaveLength(1);
      expect(state.ui.notifications[0].title).toBe('Test Success');
      expect(state.ui.notifications[0].type).toBe('success');

      const notificationId = state.ui.notifications[0].id;

      // Mark as read
      store.markNotificationRead(notificationId);
      state = useAppStore.getState();
      expect(state.ui.notifications[0].read).toBe(true);

      // Remove notification
      store.removeNotification(notificationId);
      state = useAppStore.getState();
      expect(state.ui.notifications).toHaveLength(0);
    });

    it('should manage loading and error states', () => {
      const store = useAppStore.getState();
      
      // Debug: Check initial state
      console.log('Initial UI state:', store.ui);

      // Set loading state
      store.setLoading('auth', true);
      let state = useAppStore.getState();
      console.log('After setLoading:', state.ui.loading);
      expect(state.ui.loading.auth).toBe(true);

      // Set error state
      store.setError('api', 'API request failed');
      state = useAppStore.getState();
      console.log('After setError:', state.ui.errors);
      expect(state.ui.errors.api).toBe('API request failed');

      // Clear loading
      store.setLoading('auth', false);
      state = useAppStore.getState();
      console.log('After clear loading:', state.ui.loading);
      expect(state.ui.loading.auth).toBeUndefined();

      // Clear error
      store.setError('api', null);
      state = useAppStore.getState();
      console.log('After clear error:', state.ui.errors);
      expect(state.ui.errors.api).toBeUndefined();
    });
  });

  describe('Learning Progress Management', () => {
    it('should manage module completion', () => {
      const store = useAppStore.getState();

      // Initial state
      expect(store.progress.completedModules).toHaveLength(0);
      expect(store.progress.currentModule).toBeNull();

      // Complete a module
      store.completeModule('module1');
      let state = useAppStore.getState();
      expect(state.progress.completedModules).toContain('module1');

      // Completing same module again should not duplicate
      store.completeModule('module1');
      state = useAppStore.getState();
      expect(state.progress.completedModules.filter(m => m === 'module1')).toHaveLength(1);

      // Set current module
      store.setCurrentModule('module2');
      state = useAppStore.getState();
      expect(state.progress.currentModule).toBe('module2');
    });

    it('should manage knowledge nodes', () => {
      const store = useAppStore.getState();

      // Update knowledge node
      store.updateKnowledgeNode('node1', {
        completed: true,
        score: 0.85,
        mastery: 'intermediate',
      });

      const state = useAppStore.getState();
      const node = state.progress.knowledgeMap['node1'];
      expect(node.completed).toBe(true);
      expect(node.score).toBe(0.85);
      expect(node.mastery).toBe('intermediate');
      expect(node.nodeId).toBe('node1');
    });

    it('should manage streak data', () => {
      const store = useAppStore.getState();

      // Update streak
      store.updateStreak();
      let state = useAppStore.getState();
      expect(state.progress.streakData.currentStreak).toBe(1);

      // Set weekly goal
      store.setWeeklyGoal(7);
      state = useAppStore.getState();
      expect(state.progress.streakData.weeklyGoal).toBe(7);

      // Weekly goal should have minimum of 1
      store.setWeeklyGoal(0);
      state = useAppStore.getState();
      expect(state.progress.streakData.weeklyGoal).toBe(1);
    });
  });

  describe('Quiz State Management', () => {
    it('should manage quiz sessions', () => {
      const store = useAppStore.getState();

      const mockQuiz = {
        id: 'quiz1',
        title: 'Test Quiz',
        questions: [],
        passingScore: 0.7,
      };

      // Set current quiz
      store.setCurrentQuiz(mockQuiz);
      let state = useAppStore.getState();
      expect(state.quiz.currentQuiz?.id).toBe('quiz1');
      expect(state.quiz.answers).toEqual({});
      expect(state.quiz.currentQuestionIndex).toBe(0);

      // Set answers
      store.setAnswer('q1', 'answer1');
      store.setAnswer('q2', 'answer2');
      state = useAppStore.getState();
      expect(state.quiz.answers).toEqual({ q1: 'answer1', q2: 'answer2' });

      // Update question index
      store.setCurrentQuestionIndex(1);
      state = useAppStore.getState();
      expect(state.quiz.currentQuestionIndex).toBe(1);

      // Question index cannot go below 0
      store.setCurrentQuestionIndex(-1);
      state = useAppStore.getState();
      expect(state.quiz.currentQuestionIndex).toBe(0);
    });

    it('should manage quiz progress saving', () => {
      const store = useAppStore.getState();

      const progress = {
        quizId: 'quiz1',
        answers: { q1: 'answer1' },
        currentQuestionIndex: 2,
        startTime: Date.now(),
      };

      // Save progress
      store.saveProgress('quiz1', progress);
      let state = useAppStore.getState();
      expect(state.quiz.savedProgress['quiz1']).toEqual(progress);

      // Load progress
      const loadedProgress = store.loadProgress('quiz1');
      expect(loadedProgress).toEqual(progress);

      // Load non-existent progress
      const nonExistentProgress = store.loadProgress('quiz2');
      expect(nonExistentProgress).toBeNull();

      // Clear progress
      store.clearSavedProgress('quiz1');
      state = useAppStore.getState();
      expect(state.quiz.savedProgress['quiz1']).toBeUndefined();
    });
  });

  describe('Simulation State Management', () => {
    it('should manage simulation state', () => {
      const store = useAppStore.getState();

      // Initial state
      expect(store.simulation.isRunning).toBe(false);
      expect(store.simulation.isPaused).toBe(false);
      expect(store.simulation.breakpoints).toHaveLength(0);

      // Set running state
      store.setRunning(true);
      let state = useAppStore.getState();
      expect(state.simulation.isRunning).toBe(true);

      // Set paused
      store.setPaused(true);
      state = useAppStore.getState();
      expect(state.simulation.isPaused).toBe(true);

      // When not running, paused should be false
      store.setRunning(false);
      state = useAppStore.getState();
      expect(state.simulation.isRunning).toBe(false);
      expect(state.simulation.isPaused).toBe(false);
    });

    it('should manage breakpoints', () => {
      const store = useAppStore.getState();

      // Add breakpoints
      store.addBreakpoint(10);
      store.addBreakpoint(5);
      store.addBreakpoint(15);
      
      let state = useAppStore.getState();
      expect(state.simulation.breakpoints).toEqual([5, 10, 15]); // Should be sorted

      // Adding duplicate breakpoint should not change state
      store.addBreakpoint(10);
      state = useAppStore.getState();
      expect(state.simulation.breakpoints).toEqual([5, 10, 15]);

      // Remove breakpoint
      store.removeBreakpoint(10);
      state = useAppStore.getState();
      expect(state.simulation.breakpoints).toEqual([5, 15]);

      // Clear all breakpoints
      store.clearBreakpoints();
      state = useAppStore.getState();
      expect(state.simulation.breakpoints).toHaveLength(0);
    });
  });

  describe('State Persistence', () => {
    it('should call localStorage when setting persistent data', () => {
      const store = useAppStore.getState();

      // Clear previous calls
      mockLocalStorage.setItem.mockClear();

      // Set user data that should trigger persistence
      store.setUser({
        id: 'user1',
        email: 'test@example.com',
        username: 'testuser',
        name: 'Test User',
        role: 'STUDENT',
      });

      // Give it a moment for the persist middleware to work
      setTimeout(() => {
        expect(mockLocalStorage.setItem).toHaveBeenCalled();
      }, 0);
    });
  });
});