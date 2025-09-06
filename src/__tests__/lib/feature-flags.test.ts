import { 
  isFeatureEnabled, 
  getAllFeatureFlags, 
  useFeatureFlag, 
  trackFeatureFlagUsage, 
  emergencyDisableFlag,
  FEATURE_FLAGS 
} from '@/lib/feature-flags';

// Mock console methods
const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

describe('Feature Flags', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset feature flags to original state
    FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
    FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 0;
  });

  afterEach(() => {
    consoleSpy.mockClear();
    consoleWarnSpy.mockClear();
  });

  describe('isFeatureEnabled', () => {
    it('returns false for non-existent feature flag', () => {
      const result = isFeatureEnabled('NON_EXISTENT_FLAG');
      expect(result).toBe(false);
      expect(consoleWarnSpy).toHaveBeenCalledWith("Feature flag 'NON_EXISTENT_FLAG' not found");
    });

    it('returns false when feature is explicitly disabled', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = false;
      const result = isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', 'user123');
      expect(result).toBe(false);
    });

    it('returns true when rollout is 100%', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 100;
      const result = isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', 'user123');
      expect(result).toBe(true);
    });

    it('returns false when rollout is 0%', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 0;
      const result = isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', 'user123');
      expect(result).toBe(false);
    });

    it('returns false when no userId provided for partial rollout', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 50;
      const result = isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT');
      expect(result).toBe(false);
    });

    it('uses consistent hashing for user bucketing', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 50;
      
      const user1Result1 = isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', 'user123');
      const user1Result2 = isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', 'user123');
      
      // Same user should get same result
      expect(user1Result1).toBe(user1Result2);
    });

    it('returns true for users in target users list', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 0;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.targetUsers = ['vip_user'];
      
      const result = isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', 'vip_user');
      expect(result).toBe(true);
    });

    it('handles different rollout percentages correctly', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      
      // Test with multiple users to verify percentage distribution
      const testUsers = ['user1', 'user2', 'user3', 'user4', 'user5', 'user6', 'user7', 'user8', 'user9', 'user10'];
      
      // 0% rollout - no users should be enabled
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 0;
      const zeroResults = testUsers.map(user => isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', user));
      expect(zeroResults.every(result => result === false)).toBe(true);
      
      // 100% rollout - all users should be enabled
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 100;
      const fullResults = testUsers.map(user => isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', user));
      expect(fullResults.every(result => result === true)).toBe(true);
    });
  });

  describe('getAllFeatureFlags', () => {
    it('returns all feature flags', () => {
      const flags = getAllFeatureFlags();
      expect(flags).toHaveProperty('ACHIEVEMENT_UI_IMPROVEMENT');
      expect(flags).toHaveProperty('UNIFIED_ACHIEVEMENT_CARDS');
      expect(flags).toHaveProperty('CSS_ANIMATION_SYSTEM');
      expect(flags).toHaveProperty('ENHANCED_ACCESSIBILITY');
    });

    it('returns flags with correct structure', () => {
      const flags = getAllFeatureFlags();
      const achievementFlag = flags.ACHIEVEMENT_UI_IMPROVEMENT;
      
      expect(achievementFlag).toHaveProperty('key');
      expect(achievementFlag).toHaveProperty('name');
      expect(achievementFlag).toHaveProperty('description');
      expect(achievementFlag).toHaveProperty('enabled');
      expect(achievementFlag).toHaveProperty('rolloutPercentage');
      expect(achievementFlag).toHaveProperty('environment');
    });
  });

  describe('trackFeatureFlagUsage', () => {
    it('logs feature flag usage with correct parameters', () => {
      trackFeatureFlagUsage('ACHIEVEMENT_UI_IMPROVEMENT', 'user123', true);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Feature Flag: ACHIEVEMENT_UI_IMPROVEMENT',
        expect.objectContaining({
          enabled: true,
          userId: 'user123',
          timestamp: expect.any(String)
        })
      );
    });

    it('handles anonymous users', () => {
      trackFeatureFlagUsage('ACHIEVEMENT_UI_IMPROVEMENT', undefined, false);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Feature Flag: ACHIEVEMENT_UI_IMPROVEMENT',
        expect.objectContaining({
          enabled: false,
          userId: 'anonymous'
        })
      );
    });

    it('calculates enabled state when not provided', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 100;
      
      trackFeatureFlagUsage('ACHIEVEMENT_UI_IMPROVEMENT', 'user123');
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Feature Flag: ACHIEVEMENT_UI_IMPROVEMENT',
        expect.objectContaining({
          enabled: true,
          userId: 'user123'
        })
      );
    });
  });

  describe('emergencyDisableFlag', () => {
    it('disables existing feature flag', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 100;
      
      emergencyDisableFlag('ACHIEVEMENT_UI_IMPROVEMENT');
      
      expect(FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled).toBe(false);
      expect(FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage).toBe(0);
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Emergency disable triggered for feature flag: ACHIEVEMENT_UI_IMPROVEMENT'
      );
    });

    it('handles non-existent feature flag gracefully', () => {
      emergencyDisableFlag('NON_EXISTENT_FLAG');
      // Should not throw error
      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });
  });

  describe('Hash Function Consistency', () => {
    it('generates consistent hashes for same user ID', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 50;
      
      // Test multiple calls with same user
      const results = [];
      for (let i = 0; i < 10; i++) {
        results.push(isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', 'consistent_user'));
      }
      
      // All results should be the same
      const firstResult = results[0];
      expect(results.every(result => result === firstResult)).toBe(true);
    });

    it('generates different results for different users with partial rollout', () => {
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.enabled = true;
      FEATURE_FLAGS.ACHIEVEMENT_UI_IMPROVEMENT.rolloutPercentage = 50;
      
      // Test with many different users
      const users = Array.from({ length: 100 }, (_, i) => `user_${i}`);
      const results = users.map(user => isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', user));
      
      const enabledCount = results.filter(Boolean).length;
      const disabledCount = results.length - enabledCount;
      
      // With 50% rollout, we should have both enabled and disabled users
      // (though the exact split might vary due to hash distribution)
      expect(enabledCount).toBeGreaterThan(0);
      expect(disabledCount).toBeGreaterThan(0);
    });
  });
});