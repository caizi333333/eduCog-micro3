import { StateCreator } from 'zustand';
import { AppStore, User, UserStats, Achievement, UserSlice } from '../types';

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const createUserSlice: StateCreator<AppStore, [], [], UserSlice> = (set, get) => ({
  user: null,
  userStats: null,
  achievements: [],
  isAuthenticated: false,
  loading: false,
  lastFetchTime: null,

  setUser: (user: User | null) => set((state) => ({
    user,
    isAuthenticated: !!user,
    lastFetchTime: user ? Date.now() : null,
  })),

  setUserStats: (stats: UserStats) => set((state) => ({
    userStats: stats,
    lastFetchTime: Date.now(),
  })),

  setAchievements: (achievements: Achievement[]) => set((state) => ({
    achievements: achievements.map(a => ({
      ...a,
      unlockedAt: typeof a.unlockedAt === 'string' ? new Date(a.unlockedAt) : a.unlockedAt,
    })),
  })),

  clearUserData: () => set((state) => ({
    user: null,
    userStats: null,
    achievements: [],
    isAuthenticated: false,
    loading: false,
    lastFetchTime: null,
  })),

  updateUserStats: (updates: Partial<UserStats>) => set((state) => ({
    userStats: state.userStats ? { ...state.userStats, ...updates } : null,
    lastFetchTime: Date.now(),
  })),

  addAchievement: (achievement: Achievement) => set((state) => {
    // Check if achievement already exists
    const exists = state.achievements.some(a => a.achievementId === achievement.achievementId);
    if (exists) return state;

    return {
      achievements: [...state.achievements, {
        ...achievement,
        unlockedAt: typeof achievement.unlockedAt === 'string' 
          ? new Date(achievement.unlockedAt) 
          : achievement.unlockedAt,
      }],
    };
  }),

  shouldRefetch: () => {
    const { lastFetchTime } = get();
    if (!lastFetchTime) return true;
    return Date.now() - lastFetchTime > CACHE_DURATION;
  },
});