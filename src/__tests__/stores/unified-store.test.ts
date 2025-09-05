import { describe, it, expect, beforeEach } from '@jest/globals';
import useAppStore, { 
  useUser, 
  useUserActions, 
  useUI, 
  useUIActions,
  useLearningProgress,
  useLearningActions 
} from '@/stores';
import { renderHook, act } from '@testing-library/react';

// Mock localStorage
const mockLocalStorage = {
  store: {} as Record<string, string>,
  getItem: jest.fn((key: string) => mockLocalStorage.store[key] || null),
  setItem: jest.fn((key: string, value: string) => { mockLocalStorage.store[key] = value; }),
  removeItem: jest.fn((key: string) => { delete mockLocalStorage.store[key]; }),
  clear: jest.fn(() => { mockLocalStorage.store = {}; }),
};

Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });

describe('Unified Store', () => {
  beforeEach(() => {
    // Reset store before each test
    useAppStore.getState().clearUserData();
    mockLocalStorage.clear();
  });

  describe('User Store', () => {
    it('should manage user state correctly', () => {
      const { result } = renderHook(() => ({
        user: useUser(),
        actions: useUserActions(),
      }));

      // Initial state
      expect(result.current.user.user).toBeNull();
      expect(result.current.user.isAuthenticated).toBe(false);

      // Set user
      act(() => {
        result.current.actions.setUser({
          id: 'user1',
          email: 'test@example.com',
          username: 'testuser',
          name: 'Test User',
          role: 'STUDENT',
        });
      });

      expect(result.current.user.user?.id).toBe('user1');
      expect(result.current.user.isAuthenticated).toBe(true);

      // Clear user
      act(() => {
        result.current.actions.clearUserData();
      });

      expect(result.current.user.user).toBeNull();
      expect(result.current.user.isAuthenticated).toBe(false);
    });

    it('should manage user stats correctly', () => {
      const { result } = renderHook(() => useUserActions());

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

      act(() => {
        result.current.setUserStats(stats);
      });

      const userState = useAppStore.getState();
      expect(userState.userStats).toEqual(stats);

      // Update stats
      act(() => {
        result.current.updateUserStats({ modules_completed: 6 });
      });

      const updatedState = useAppStore.getState();
      expect(updatedState.userStats?.modules_completed).toBe(6);
      expect(updatedState.userStats?.code_runs).toBe(20); // Other stats unchanged
    });
  });

  describe('UI Store', () => {
    it('should manage UI state correctly', () => {
      const { result } = renderHook(() => ({
        ui: useUI(),
        actions: useUIActions(),
      }));

      // Initial state
      expect(result.current.ui.theme).toBe('system');
      expect(result.current.ui.sidebarCollapsed).toBe(false);

      // Change theme
      act(() => {
        result.current.actions.setTheme('dark');
      });

      expect(result.current.ui.theme).toBe('dark');

      // Toggle sidebar
      act(() => {
        result.current.actions.toggleSidebar();
      });

      expect(result.current.ui.sidebarCollapsed).toBe(true);
    });

    it('should manage notifications correctly', () => {
      const { result } = renderHook(() => useUIActions());

      act(() => {
        result.current.addNotification({
          type: 'success',
          title: 'Test Success',
          message: 'This is a test notification',
          read: false,
        });
      });

      const state = useAppStore.getState();
      expect(state.ui.notifications).toHaveLength(1);
      expect(state.ui.notifications[0].title).toBe('Test Success');
      expect(state.ui.notifications[0].type).toBe('success');

      // Mark as read
      const notificationId = state.ui.notifications[0].id;
      act(() => {
        result.current.markNotificationRead(notificationId);
      });

      const updatedState = useAppStore.getState();
      expect(updatedState.ui.notifications[0].read).toBe(true);

      // Remove notification
      act(() => {
        result.current.removeNotification(notificationId);
      });

      const finalState = useAppStore.getState();
      expect(finalState.ui.notifications).toHaveLength(0);
    });

    it('should manage loading and error states', () => {
      const { result } = renderHook(() => useUIActions());

      // Set loading state
      act(() => {
        result.current.setLoading('auth', true);
      });

      let state = useAppStore.getState();
      expect(state.ui.loading.auth).toBe(true);

      // Set error state
      act(() => {
        result.current.setError('auth', 'Authentication failed');
      });

      state = useAppStore.getState();
      expect(state.ui.errors.auth).toBe('Authentication failed');

      // Clear loading
      act(() => {
        result.current.setLoading('auth', false);
      });

      state = useAppStore.getState();
      expect(state.ui.loading.auth).toBeUndefined();

      // Clear error
      act(() => {
        result.current.setError('auth', null);
      });

      state = useAppStore.getState();
      expect(state.ui.errors.auth).toBeUndefined();
    });
  });

  describe('Learning Progress Store', () => {
    it('should manage learning progress correctly', () => {
      const { result } = renderHook(() => ({
        progress: useLearningProgress(),
        actions: useLearningActions(),
      }));

      // Initial state
      expect(result.current.progress.completedModules).toHaveLength(0);
      expect(result.current.progress.currentModule).toBeNull();

      // Complete a module
      act(() => {
        result.current.actions.completeModule('module1');
      });

      expect(result.current.progress.completedModules).toContain('module1');

      // Set current module
      act(() => {
        result.current.actions.setCurrentModule('module2');
      });

      expect(result.current.progress.currentModule).toBe('module2');

      // Update knowledge node
      act(() => {
        result.current.actions.updateKnowledgeNode('node1', {
          completed: true,
          score: 0.85,
          mastery: 'intermediate',
        });
      });

      const node = result.current.progress.knowledgeMap['node1'];
      expect(node.completed).toBe(true);
      expect(node.score).toBe(0.85);
      expect(node.mastery).toBe('intermediate');
    });

    it('should manage streak data correctly', () => {
      const { result } = renderHook(() => useLearningActions());

      // Update streak
      act(() => {
        result.current.updateStreak();
      });

      const state = useAppStore.getState();
      expect(state.progress.streakData.currentStreak).toBe(1);

      // Set weekly goal
      act(() => {
        result.current.setWeeklyGoal(7);
      });

      const updatedState = useAppStore.getState();
      expect(updatedState.progress.streakData.weeklyGoal).toBe(7);
    });
  });

  describe('Store Persistence', () => {
    it('should persist important state to localStorage', () => {
      const { result } = renderHook(() => useUserActions());

      // Set user data that should be persisted
      act(() => {
        result.current.setUser({
          id: 'user1',
          email: 'test@example.com',
          username: 'testuser',
          name: 'Test User',
          role: 'STUDENT',
        });
      });

      // Check that localStorage was called
      expect(mockLocalStorage.setItem).toHaveBeenCalled();
      
      // The exact storage key and format depends on Zustand's persist middleware
      const storageKey = 'educog-app-store';
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        storageKey,
        expect.any(String)
      );
    });
  });

  describe('Store Performance', () => {
    it('should not cause unnecessary re-renders with selectors', () => {
      let renderCount = 0;
      
      const { result, rerender } = renderHook(() => {
        renderCount++;
        return useUser();
      });

      const initialRenderCount = renderCount;

      // Update unrelated UI state - should not trigger user selector re-render
      act(() => {
        useAppStore.getState().setTheme('dark');
      });

      rerender();

      // User selector should not re-render for UI changes
      expect(renderCount).toBe(initialRenderCount + 1); // Only the rerender() call

      // Update user state - should trigger user selector re-render
      act(() => {
        useAppStore.getState().setUser({
          id: 'user1',
          email: 'test@example.com',
          username: 'testuser',
          name: 'Test User',
          role: 'STUDENT',
        });
      });

      rerender();
      expect(renderCount).toBe(initialRenderCount + 2);
    });
  });
});