'use client';

import React, { useEffect, useState } from 'react';
import { usePerformanceMonitoring } from '@/lib/performance/usePerformanceMonitoring';
import { usePerformanceState, useRegressions } from '@/stores';
import { toast } from 'sonner';

interface PerformanceProviderProps {
  children: React.ReactNode;
  enableNotifications?: boolean;
  enableDebugMode?: boolean;
}

/**
 * Provider component that initializes performance monitoring
 * and provides performance notifications
 */
export default function PerformanceProvider({ 
  children, 
  enableNotifications = true,
  enableDebugMode = false
}: PerformanceProviderProps) {
  // Initialize performance monitoring
  const { measureAsync, measureSync, startTiming } = usePerformanceMonitoring();
  
  // Get performance state for notifications
  const performance = usePerformanceState();
  const regressions = useRegressions();
  
  // Track previous regression count for notifications
  const [previousRegressionCount, setPreviousRegressionCount] = useState(0);

  // Handle regression notifications
  useEffect(() => {
    if (!enableNotifications) return;

    const newRegressionCount = regressions.length;
    
    if (newRegressionCount > previousRegressionCount) {
      const newRegressions = regressions.slice(previousRegressionCount);
      
      newRegressions.forEach((regression) => {
        const severity = regression.severity;
        const message = `${regression.metric} has regressed by ${regression.regression.toFixed(1)}%`;
        
        if (severity === 'high') {
          toast.error('High Performance Regression', {
            description: message,
            duration: 10000,
          });
        } else if (severity === 'medium') {
          toast.warning('Performance Regression', {
            description: message,
            duration: 7000,
          });
        } else {
          toast.info('Performance Notice', {
            description: message,
            duration: 5000,
          });
        }
      });
    }

    setPreviousRegressionCount(newRegressionCount);
  }, [regressions.length, previousRegressionCount, enableNotifications]);

  // Handle performance score notifications
  useEffect(() => {
    if (!enableNotifications) return;

    const score = performance.performanceScore;
    
    // Only notify on significant score changes
    if (score < 50) {
      toast.error('Poor Performance Score', {
        description: `Performance score is ${score}. Consider optimizing your application.`,
        duration: 10000,
      });
    }
  }, [performance.performanceScore, enableNotifications]);

  // Debug mode logging
  useEffect(() => {
    if (!enableDebugMode) return;

    console.group('[PerformanceProvider] Debug Mode');
    console.log('Performance Score:', performance.performanceScore);
    console.log('Active Regressions:', regressions.length);
    console.log('Monitoring Active:', performance.isMonitoringActive);
    console.log('Web Vitals Count:', performance.webVitals.length);
    console.log('API Metrics Count:', performance.apiMetrics.length);
    console.log('Bundle Metrics Count:', performance.bundleMetrics.length);
    console.groupEnd();
  }, [performance, regressions, enableDebugMode]);

  // Provide performance utilities to child components
  const contextValue = {
    measureAsync,
    measureSync,
    startTiming,
    performanceScore: performance.performanceScore,
    isMonitoringActive: performance.isMonitoringActive,
    hasRegressions: regressions.length > 0,
  };

  return (
    <PerformanceContext.Provider value={contextValue}>
      {children}
    </PerformanceContext.Provider>
  );
}

// Context for accessing performance utilities
const PerformanceContext = React.createContext<{
  measureAsync: <T>(label: string, fn: () => Promise<T>, metadata?: Record<string, any>) => Promise<T>;
  measureSync: <T>(label: string, fn: () => T, metadata?: Record<string, any>) => T;
  startTiming: (label: string) => { end: (metadata?: Record<string, any>) => any };
  performanceScore: number;
  isMonitoringActive: boolean;
  hasRegressions: boolean;
} | null>(null);

/**
 * Hook to access performance utilities from the context
 */
export function usePerformanceContext() {
  const context = React.useContext(PerformanceContext);
  if (!context) {
    throw new Error('usePerformanceContext must be used within a PerformanceProvider');
  }
  return context;
}

/**
 * HOC to wrap components with performance monitoring
 */
export function withPerformanceMonitoring<T extends object>(
  Component: React.ComponentType<T>,
  componentName?: string
) {
  const displayName = componentName || Component.displayName || Component.name || 'Component';
  
  const WrappedComponent = (props: T) => {
    const [renderTime, setRenderTime] = useState(0);
    const [mountTime, setMountTime] = useState(0);
    
    // Track mount time
    useEffect(() => {
      const startTime = performance.now();
      
      return () => {
        const duration = performance.now() - startTime;
        setMountTime(duration);
        
        if (process.env.NODE_ENV === 'development') {
          console.log(`[Performance] ${displayName} mount time: ${duration.toFixed(2)}ms`);
        }
      };
    }, []);
    
    // Track render time
    useEffect(() => {
      const startTime = performance.now();
      const duration = performance.now() - startTime;
      setRenderTime(duration);
    });

    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withPerformanceMonitoring(${displayName})`;
  return WrappedComponent;
}

/**
 * Hook for manual performance tracking in components
 */
export function useComponentPerformanceTracking(componentName: string) {
  const context = usePerformanceContext();
  
  return {
    measureRender: (operation: () => any) => {
      return context.measureSync(`${componentName}.render`, operation);
    },
    
    measureAsync: (operation: () => Promise<any>, operationName: string = 'async') => {
      return context.measureAsync(`${componentName}.${operationName}`, operation);
    },
    
    startTiming: (operationName: string) => {
      return context.startTiming(`${componentName}.${operationName}`);
    },
  };
}