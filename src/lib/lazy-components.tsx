'use client';

import React, { lazy, ComponentType } from 'react';
import { LoadingState, ErrorState } from '@/components/ui/loading-states';
import { LazySuspense } from '@/components/ui/lazy-boundary';

/**
 * Task 005: Code Splitting and Lazy Loading
 * Central lazy loading utilities with proper loading states and error boundaries
 */

interface LazyComponentOptions {
  fallback?: React.ReactNode;
  chunkName?: string;
  minLoadingTime?: number;
}

/**
 * Enhanced lazy loading wrapper with loading states and error handling
 */
export function createLazyComponent<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  options: LazyComponentOptions = {}
) {
  const LazyComponent = lazy(factory);
  
  return React.forwardRef<any, React.ComponentProps<T>>((props, ref) => {
    return (
      <LazySuspense
        fallback={options.fallback || <LoadingState />}
        chunkName={options.chunkName}
        minLoadingTime={options.minLoadingTime}
      >
        <LazyComponent {...props} ref={ref} />
      </LazySuspense>
    );
  });
}

/**
 * Preload a lazy component
 */
export function preloadComponent<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  // Start loading the component without rendering it
  return factory();
}

// ===========================================
// ROUTE-LEVEL LAZY COMPONENTS
// ===========================================

export const LazySimulationPage = createLazyComponent(
  () => import('@/app/simulation/page'),
  { chunkName: 'Simulation Page', minLoadingTime: 300 }
);

export const LazyKnowledgeGraphPage = createLazyComponent(
  () => import('@/app/knowledge-graph/page'),
  { chunkName: 'Knowledge Graph', minLoadingTime: 300 }
);

export const LazyAiAssistantPage = createLazyComponent(
  () => import('@/app/ai-assistant/page'),
  { chunkName: 'AI Assistant', minLoadingTime: 300 }
);

export const LazyAnalyticsPage = createLazyComponent(
  () => import('@/app/analytics/page'),
  { chunkName: 'Analytics', minLoadingTime: 300 }
);

export const LazyAchievementsPage = createLazyComponent(
  () => import('@/app/achievements/page'),
  { chunkName: 'Achievements', minLoadingTime: 200 }
);

export const LazyQuizPage = createLazyComponent(
  () => import('@/app/quiz/page'),
  { chunkName: 'Quiz', minLoadingTime: 200 }
);

export const LazyProfilePage = createLazyComponent(
  () => import('@/app/profile/page'),
  { chunkName: 'Profile', minLoadingTime: 200 }
);

export const LazyLearningPathPage = createLazyComponent(
  () => import('@/app/learning-path/page'),
  { chunkName: 'Learning Path', minLoadingTime: 300 }
);

// Note: Innovation Showcase not lazy loaded due to metadata export complexity

export const LazyAdminUsersPage = createLazyComponent(
  () => import('@/app/admin/users/page'),
  { chunkName: 'Admin Users', minLoadingTime: 300 }
);

// ===========================================
// COMPONENT-LEVEL LAZY COMPONENTS
// ===========================================

// Heavy simulation components
export const LazyCodeEditor = createLazyComponent(
  () => import('@/components/simulation/CodeEditor'),
  { chunkName: 'Code Editor', minLoadingTime: 400 }
);

export const LazyStatusMonitor = createLazyComponent(
  () => import('@/components/simulation/StatusMonitor'),
  { chunkName: 'Status Monitor', minLoadingTime: 300 }
);

export const LazyControlPanel = createLazyComponent(
  () => import('@/components/simulation/ControlPanel'),
  { chunkName: 'Control Panel', minLoadingTime: 200 }
);

// Chart components (Recharts) - these are heavy
export const LazyAnalyticsCharts = createLazyComponent(
  () => import('@/components/analytics/AnalyticsCharts'),
  { chunkName: 'Analytics Charts', minLoadingTime: 500 }
);

export const LazyWaveformChart = createLazyComponent(
  () => import('@/app/simulation/WaveformChart'),
  { chunkName: 'Waveform Chart', minLoadingTime: 400 }
);

export const LazyChartsFromAnalytics = createLazyComponent(
  () => import('@/app/analytics/charts'),
  { chunkName: 'Analytics Charts Module', minLoadingTime: 500 }
);

// Knowledge graph component - very heavy
export const LazyKnowledgeGraphComponent = createLazyComponent(
  () => import('@/app/knowledge-graph/graph-component'),
  { chunkName: 'Knowledge Graph Component', minLoadingTime: 600 }
);

// AI components
export const LazyAIAssistant = createLazyComponent(
  () => import('@/components/AIAssistant'),
  { chunkName: 'AI Assistant', minLoadingTime: 400 }
);

export const LazyIntelligentQA = createLazyComponent(
  () => import('@/components/ai-assistant/IntelligentQA'),
  { chunkName: 'Intelligent QA', minLoadingTime: 300 }
);

export const LazyCodeGenerator = createLazyComponent(
  () => import('@/components/ai-assistant/CodeGenerator'),
  { chunkName: 'Code Generator', minLoadingTime: 300 }
);

// Development-only components
export const LazyStoreDemo = createLazyComponent(
  () => import('@/components/dev/StoreDemo'),
  { chunkName: 'Store Demo (Dev)', minLoadingTime: 200 }
);

export const LazyStorePerformanceMonitor = createLazyComponent(
  () => import('@/components/dev/StorePerformanceMonitor'),
  { chunkName: 'Store Performance Monitor (Dev)', minLoadingTime: 300 }
);

// ===========================================
// PRELOADING UTILITIES
// ===========================================

/**
 * Preload critical route components based on user navigation patterns
 */
export const preloadCriticalRoutes = {
  simulation: () => preloadComponent(() => import('@/app/simulation/page')),
  knowledgeGraph: () => preloadComponent(() => import('@/app/knowledge-graph/page')),
  aiAssistant: () => preloadComponent(() => import('@/app/ai-assistant/page')),
  analytics: () => preloadComponent(() => import('@/app/analytics/page')),
};

/**
 * Preload components based on hover or focus events
 */
export function usePreloadOnHover(componentName: keyof typeof preloadCriticalRoutes) {
  const preload = React.useCallback(() => {
    preloadCriticalRoutes[componentName]();
  }, [componentName]);

  return { onMouseEnter: preload, onFocus: preload };
}