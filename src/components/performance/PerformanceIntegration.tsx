'use client';

import React, { useEffect } from 'react';
import { usePerformanceMonitoring } from '@/lib/performance/usePerformanceMonitoring';
import { usePerformanceActions } from '@/stores';
import { performanceDB } from '@/lib/performance/performancePersistence';
import { regressionDetector } from '@/lib/performance/regressionDetection';

interface PerformanceIntegrationProps {
  children: React.ReactNode;
  enableInDevelopment?: boolean;
  enableInProduction?: boolean;
  enableNotifications?: boolean;
  enableRegression?: boolean;
}

/**
 * Performance monitoring integration component
 * Initializes all performance monitoring systems when mounted
 */
export default function PerformanceIntegration({
  children,
  enableInDevelopment = true,
  enableInProduction = true,
  enableNotifications = true,
  enableRegression = true,
}: PerformanceIntegrationProps) {
  // Initialize performance monitoring hooks
  const { measureAsync, measureSync, startTiming } = usePerformanceMonitoring();
  const { setMonitoringActive, detectRegressions } = usePerformanceActions();

  // Determine if monitoring should be enabled
  const shouldEnableMonitoring = 
    (process.env.NODE_ENV === 'development' && enableInDevelopment) ||
    (process.env.NODE_ENV === 'production' && enableInProduction);

  useEffect(() => {
    if (!shouldEnableMonitoring) {
      console.log('[Performance] Monitoring disabled for current environment');
      setMonitoringActive(false);
      return;
    }

    console.log('[Performance] Initializing performance monitoring system...');

    // Enable monitoring
    setMonitoringActive(true);

    // Initialize performance database
    performanceDB.init().catch((error) => {
      console.error('[Performance] Failed to initialize performance database:', error);
    });

    // Set up periodic regression detection
    if (enableRegression) {
      const regressionInterval = setInterval(() => {
        detectRegressions();
      }, 5 * 60 * 1000); // Every 5 minutes

      // Cleanup interval on unmount
      return () => {
        clearInterval(regressionInterval);
      };
    }
  }, [shouldEnableMonitoring, enableRegression, setMonitoringActive, detectRegressions]);

  // Log performance utilities availability in development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && shouldEnableMonitoring) {
      // Make performance utilities globally available for debugging
      (window as any).__performance_utils = {
        measureAsync,
        measureSync,
        startTiming,
        detectRegressions,
        exportData: () => performanceDB.exportData(),
        clearOldData: (days: number = 7) => performanceDB.clearOldData(days),
      };

      console.log('[Performance] Debug utilities available at window.__performance_utils');
      console.log('[Performance] Available methods:');
      console.log('  - measureAsync(label, fn, metadata?)');
      console.log('  - measureSync(label, fn, metadata?)');
      console.log('  - startTiming(label)');
      console.log('  - detectRegressions()');
      console.log('  - exportData()');
      console.log('  - clearOldData(days?)');
    }
  }, [shouldEnableMonitoring, measureAsync, measureSync, startTiming, detectRegressions]);

  // Render children without additional wrapper
  return <>{children}</>;
}

/**
 * Hook for accessing performance utilities in components
 */
export function usePerformanceIntegration() {
  const { measureAsync, measureSync, startTiming } = usePerformanceMonitoring();
  const { detectRegressions } = usePerformanceActions();

  return {
    measureAsync,
    measureSync,
    startTiming,
    detectRegressions,
  };
}

/**
 * Performance monitoring context for manual integration
 */
export const PerformanceContext = React.createContext<{
  measureAsync: <T>(label: string, fn: () => Promise<T>, metadata?: Record<string, any>) => Promise<T>;
  measureSync: <T>(label: string, fn: () => T, metadata?: Record<string, any>) => T;
  startTiming: (label: string) => { end: (metadata?: Record<string, any>) => any };
  detectRegressions: () => void;
} | null>(null);

/**
 * Provider component for manual performance monitoring integration
 */
export function PerformanceProvider({ children }: { children: React.ReactNode }) {
  const utilities = usePerformanceIntegration();

  return (
    <PerformanceContext.Provider value={utilities}>
      {children}
    </PerformanceContext.Provider>
  );
}

/**
 * Hook to use performance context
 */
export function usePerformanceUtilities() {
  const context = React.useContext(PerformanceContext);
  
  if (!context) {
    throw new Error('usePerformanceUtilities must be used within a PerformanceProvider');
  }
  
  return context;
}