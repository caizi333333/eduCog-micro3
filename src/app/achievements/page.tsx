'use client';

import dynamic from 'next/dynamic';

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

export default function AchievementsPage() {
  return <AchievementsEnhancedPage />;
}