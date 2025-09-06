/**
 * Feature Flag System for Achievement UI Improvements
 * Enables gradual rollout and A/B testing capabilities
 */

export interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number;
  targetUsers?: string[];
  environment?: 'development' | 'staging' | 'production' | 'all';
}

export const FEATURE_FLAGS: Record<string, FeatureFlag> = {
  ACHIEVEMENT_UI_IMPROVEMENT: {
    key: 'achievement_ui_improvement',
    name: 'Achievement UI Improvement',
    description: 'Epic achievement UI improvements including unified cards, performance optimizations, mobile responsiveness, and accessibility enhancements',
    enabled: process.env.NODE_ENV === 'development', // Default to enabled in dev
    rolloutPercentage: parseInt(process.env.NEXT_PUBLIC_ACHIEVEMENT_UI_ROLLOUT || '0'),
    environment: 'all'
  },
  UNIFIED_ACHIEVEMENT_CARDS: {
    key: 'unified_achievement_cards',
    name: 'Unified Achievement Cards',
    description: 'Use the new consolidated AchievementCardUnified component instead of legacy card components',
    enabled: process.env.NODE_ENV === 'development',
    rolloutPercentage: parseInt(process.env.NEXT_PUBLIC_UNIFIED_CARDS_ROLLOUT || '0'),
    environment: 'all'
  },
  CSS_ANIMATION_SYSTEM: {
    key: 'css_animation_system',
    name: 'CSS Animation System',
    description: 'Use extracted CSS animations instead of CSS-in-JS for better performance',
    enabled: process.env.NODE_ENV === 'development',
    rolloutPercentage: parseInt(process.env.NEXT_PUBLIC_CSS_ANIMATIONS_ROLLOUT || '0'),
    environment: 'all'
  },
  ENHANCED_ACCESSIBILITY: {
    key: 'enhanced_accessibility',
    name: 'Enhanced Accessibility',
    description: 'WCAG 2.1 AA compliant accessibility features including ARIA live regions, skip links, and improved focus indicators',
    enabled: process.env.NODE_ENV === 'development',
    rolloutPercentage: parseInt(process.env.NEXT_PUBLIC_ACCESSIBILITY_ROLLOUT || '0'),
    environment: 'all'
  }
};

/**
 * Simple hash function to generate consistent user buckets
 */
function hashUserId(userId: string): number {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    const char = userId.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash) % 100;
}

/**
 * Check if a feature flag is enabled for a specific user
 */
export function isFeatureEnabled(flagKey: string, userId?: string): boolean {
  const flag = FEATURE_FLAGS[flagKey];
  
  if (!flag) {
    console.warn(`Feature flag '${flagKey}' not found`);
    return false;
  }

  // If explicitly disabled, return false
  if (!flag.enabled) {
    return false;
  }

  // If 100% rollout, return true
  if (flag.rolloutPercentage >= 100) {
    return true;
  }

  // If 0% rollout, return false
  if (flag.rolloutPercentage <= 0) {
    return false;
  }

  // If no userId provided and partial rollout, default to false for safety
  if (!userId) {
    return false;
  }

  // Check if user is in target users list
  if (flag.targetUsers && flag.targetUsers.includes(userId)) {
    return true;
  }

  // Use consistent hashing to determine if user is in rollout percentage
  const userBucket = hashUserId(userId);
  return userBucket < flag.rolloutPercentage;
}

/**
 * Get all feature flags with their current status
 */
export function getAllFeatureFlags(): Record<string, FeatureFlag> {
  return FEATURE_FLAGS;
}

/**
 * Hook for using feature flags in React components
 */
export function useFeatureFlag(flagKey: string, userId?: string): boolean {
  return isFeatureEnabled(flagKey, userId);
}

/**
 * Analytics helper to track feature flag usage
 */
export function trackFeatureFlagUsage(flagKey: string, userId?: string, enabled?: boolean): void {
  if (typeof window !== 'undefined' && window.console) {
    console.log(`Feature Flag: ${flagKey}`, {
      enabled: enabled ?? isFeatureEnabled(flagKey, userId),
      userId: userId || 'anonymous',
      timestamp: new Date().toISOString()
    });
    
    // In production, you would send this to your analytics service
    // Example: analytics.track('feature_flag_used', { flagKey, enabled, userId });
  }
}

/**
 * Emergency disable function for quick rollback
 */
export function emergencyDisableFlag(flagKey: string): void {
  if (FEATURE_FLAGS[flagKey]) {
    FEATURE_FLAGS[flagKey].enabled = false;
    FEATURE_FLAGS[flagKey].rolloutPercentage = 0;
    console.warn(`Emergency disable triggered for feature flag: ${flagKey}`);
  }
}

/**
 * Helper to check environment compatibility
 */
function isEnvironmentCompatible(flag: FeatureFlag): boolean {
  if (flag.environment === 'all') return true;
  
  const currentEnv = process.env.NODE_ENV as 'development' | 'staging' | 'production';
  return flag.environment === currentEnv;
}