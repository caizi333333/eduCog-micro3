'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Activity, Cpu, Database, Zap } from 'lucide-react';
import useAppStore, { 
  useUser, 
  useUI, 
  useLearningProgress, 
  useQuizState, 
  useSimulationState 
} from '@/stores';

interface PerformanceMetrics {
  renderCount: number;
  lastRenderTime: number;
  subscriptionCount: number;
  storeSize: number;
}

export function StorePerformanceMonitor() {
  const [metrics, setMetrics] = useState<Record<string, PerformanceMetrics>>({});
  const [isVisible, setIsVisible] = useState(process.env.NODE_ENV === 'development');

  // Track different store slices
  const user = useUser();
  const ui = useUI();
  const learning = useLearningProgress();
  const quiz = useQuizState();
  const simulation = useSimulationState();

  useEffect(() => {
    if (!isVisible) return;

    const trackSelector = (name: string, data: any) => {
      const size = JSON.stringify(data).length;
      const now = Date.now();
      
      setMetrics(prev => ({
        ...prev,
        [name]: {
          renderCount: (prev[name]?.renderCount || 0) + 1,
          lastRenderTime: now,
          subscriptionCount: prev[name]?.subscriptionCount || 0,
          storeSize: size,
        }
      }));
    };

    trackSelector('user', user);
    trackSelector('ui', ui);
    trackSelector('learning', learning);
    trackSelector('quiz', quiz);
    trackSelector('simulation', simulation);
  }, [user, ui, learning, quiz, simulation, isVisible]);

  // Monitor store subscription count
  useEffect(() => {
    if (!isVisible) return;

    const unsubscribe = useAppStore.subscribe(
      (state) => state,
      () => {
        setMetrics(prev => ({
          ...Object.fromEntries(
            Object.entries(prev).map(([key, value]) => [
              key, 
              { ...value, subscriptionCount: value.subscriptionCount + 1 }
            ])
          )
        }));
      }
    );

    return unsubscribe;
  }, [isVisible]);

  const clearMetrics = () => {
    setMetrics({});
  };

  const getTotalRenders = () => {
    return Object.values(metrics).reduce((sum, metric) => sum + metric.renderCount, 0);
  };

  const getTotalSize = () => {
    return Object.values(metrics).reduce((sum, metric) => sum + metric.storeSize, 0);
  };

  const getPerformanceStatus = (renderCount: number): 'good' | 'warning' | 'critical' => {
    if (renderCount < 10) return 'good';
    if (renderCount < 50) return 'warning';
    return 'critical';
  };

  if (!isVisible) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsVisible(true)}
        className="fixed bottom-4 right-4 z-50"
      >
        <Activity className="h-4 w-4" />
        Performance
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-4 right-4 z-50 w-80 max-h-96 overflow-auto">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Store Performance</CardTitle>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={clearMetrics}>
              Clear
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setIsVisible(false)}>
              ×
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Overview Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-blue-500" />
            <div>
              <p className="text-xs text-muted-foreground">Total Renders</p>
              <p className="text-sm font-mono">{getTotalRenders()}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-green-500" />
            <div>
              <p className="text-xs text-muted-foreground">Store Size</p>
              <p className="text-sm font-mono">{(getTotalSize() / 1024).toFixed(1)}KB</p>
            </div>
          </div>
        </div>

        {/* Per-slice metrics */}
        <div className="space-y-2">
          <h4 className="text-xs font-medium">Slice Performance</h4>
          {Object.entries(metrics).map(([name, metric]) => {
            const status = getPerformanceStatus(metric.renderCount);
            const statusColors = {
              good: 'bg-green-100 text-green-800',
              warning: 'bg-yellow-100 text-yellow-800',
              critical: 'bg-red-100 text-red-800',
            };

            return (
              <div key={name} className="flex items-center justify-between text-xs">
                <span className="font-medium capitalize">{name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{metric.renderCount}</span>
                  <Badge 
                    variant="secondary" 
                    className={`px-1 py-0 text-xs ${statusColors[status]}`}
                  >
                    {status}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>

        {/* Performance Tips */}
        <div className="mt-4 p-2 bg-muted rounded text-xs">
          <div className="flex items-center gap-1 mb-1">
            <Zap className="h-3 w-3" />
            <span className="font-medium">Tips</span>
          </div>
          <ul className="space-y-1 text-muted-foreground">
            <li>• Use specific selectors to avoid unnecessary re-renders</li>
            <li>• Consider memoization for complex derived state</li>
            <li>• Keep store slices focused and minimal</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

// Hook to track component performance
export function usePerformanceTracker(componentName: string) {
  const [renderCount, setRenderCount] = useState(0);

  useEffect(() => {
    setRenderCount(prev => prev + 1);
  });

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`${componentName} rendered ${renderCount} times`);
    }
  }, [componentName, renderCount]);

  return { renderCount };
}