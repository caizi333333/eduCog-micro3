// Legacy compatibility layer - redirects to new unified store
// This file is maintained for backward compatibility
// New code should use the unified store from './index.ts'

import { useUser, useUserActions } from './index';

// Re-export types for backward compatibility
export interface UserStats {
  modules_completed: number;
  code_runs: number;
  debug_success: number;
  experiments_completed: number;
  daily_streak: number;
  perfect_quiz: number;
  speed_completion: number;
  night_study: number;
  morning_study: number;
  questions_answered: number;
  discussions_started: number;
  easter_egg_found: number;
  bugs_reported: number;
  continuous_hours: number;
}

export interface UserAchievement {
  achievementId: string;
  unlockedAt: Date;
  progress: number;
}

// Legacy hook that maps to the new unified store
export const useUserStore = () => {
  const { user, userStats, achievements } = useUser();
  const { 
    setUserStats, 
    setAchievements, 
    clearUserData,
    shouldRefetch 
  } = useUserActions();

  return {
    // Legacy data format
    userStats,
    userAchievements: achievements,
    lastFetchTime: userStats ? Date.now() : null,
    
    // Legacy actions
    setUserStats,
    setUserAchievements: setAchievements,
    clearUserData,
    shouldRefetch,
  };
};