'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/contexts/AuthContext';
import { isFeatureEnabled, trackFeatureFlagUsage } from '@/lib/feature-flags';

// Dynamically import the enhanced achievements page with unified components
const AchievementsEnhancedPage = dynamic(
  () => import('./achievements-enhanced'),
  { 
    ssr: false,
    loading: () => (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading achievements...</p>
          </div>
        </div>
      </div>
    )
  }
);

// Legacy achievements page as fallback
const AchievementsV2Page = dynamic(
  () => import('./achievements-v2'),
  { 
    ssr: false,
    loading: () => (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading achievements...</p>
          </div>
        </div>
      </div>
    )
  }
);

export default function AchievementsPage() {
  const { user } = useAuth();
  const [useEnhanced, setUseEnhanced] = useState<boolean | null>(null);

  useEffect(() => {
    const userId = user?.id;
    const enhancedEnabled = isFeatureEnabled('ACHIEVEMENT_UI_IMPROVEMENT', userId);
    
    // Track feature flag usage for analytics
    trackFeatureFlagUsage('ACHIEVEMENT_UI_IMPROVEMENT', userId, enhancedEnabled);
    
    setUseEnhanced(enhancedEnabled);
  }, [user]);

  // Loading state while determining which version to show
  if (useEnhanced === null) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading achievements...</p>
          </div>
        </div>
      </div>
    );
  }

  // Return enhanced version if feature flag is enabled
  return useEnhanced ? <AchievementsEnhancedPage /> : <AchievementsV2Page />;
}