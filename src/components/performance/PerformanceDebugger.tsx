'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  usePerformanceState, 
  usePerformanceActions,
} from '@/stores';
import { 
  performanceTiming,
  measure,
  memoryPerformanceMonitor,
  bundlePerformanceMonitor
} from '@/lib/performance/customMetrics';
import { webVitalsMonitor } from '@/lib/performance/webVitalsMonitor';
import { regressionDetector } from '@/lib/performance/regressionDetection';
import { usePerformanceDB } from '@/lib/performance/performancePersistence';
import {
  Bug,
  Play,
  Square,
  RefreshCw,
  Download,
  Upload,
  Settings,
  Activity,
  Clock,
  MemoryStick,
  Zap,
  AlertCircle,
  CheckCircle,
  Info,
  Trash2
} from 'lucide-react';

interface PerformanceDebuggerProps {
  className?: string;
}

export default function PerformanceDebugger({ className }: PerformanceDebuggerProps) {
  const performance = usePerformanceState();
  const { 
    recordCustomMetric,
    updatePerformanceScore,
    detectRegressions,
    clearOldMetrics,
    resetPerformanceData
  } = usePerformanceActions();
  const { exportData, clearOldData } = usePerformanceDB();

  // Debug state
  const [isRecording, setIsRecording] = useState(false);
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [customTestName, setCustomTestName] = useState('');
  const [customTestCode, setCustomTestCode] = useState('');
  const [memoryMonitoring, setMemoryMonitoring] = useState(false);
  const [realTimeMetrics, setRealTimeMetrics] = useState<any>({});

  // Add debug log
  const addDebugLog = useCallback((message: string, type: 'info' | 'warning' | 'error' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] ${type.toUpperCase()}: ${message}`;
    setDebugLogs(prev => [...prev.slice(-99), logEntry]); // Keep last 100 logs
  }, []);

  // Start/stop performance recording
  const toggleRecording = useCallback(() => {
    if (isRecording) {
      setIsRecording(false);
      addDebugLog('Performance recording stopped', 'info');
    } else {
      setIsRecording(true);
      addDebugLog('Performance recording started', 'info');
      
      // Clear old metrics when starting new recording
      clearOldMetrics(1); // Clear metrics older than 1 hour
    }
  }, [isRecording, addDebugLog, clearOldMetrics]);

  // Real-time metrics updates
  useEffect(() => {
    if (!isRecording) return;

    const interval = setInterval(() => {
      const metrics = {
        timestamp: Date.now(),
        memory: (performance as any).memory ? {
          used: (performance as any).memory.usedJSHeapSize,
          total: (performance as any).memory.totalJSHeapSize,
          limit: (performance as any).memory.jsHeapSizeLimit,
        } : null,
        timing: performance.getEntriesByType ? 
          performance.getEntriesByType('navigation')[0] : null,
        resources: performance.getEntriesByType ? 
          performance.getEntriesByType('resource').length : 0,
      };

      setRealTimeMetrics(metrics);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording]);

  // Memory monitoring toggle
  useEffect(() => {
    if (memoryMonitoring) {
      const stopMemoryMonitoring = memoryPerformanceMonitor.startPeriodicMonitoring(5000);
      addDebugLog('Memory monitoring enabled (5s intervals)', 'info');
      
      return () => {
        stopMemoryMonitoring();
        addDebugLog('Memory monitoring disabled', 'info');
      };
    }
  }, [memoryMonitoring, addDebugLog]);

  // Run custom performance test
  const runCustomTest = useCallback(async () => {
    if (!customTestName || !customTestCode) {
      addDebugLog('Custom test name and code are required', 'error');
      return;
    }

    try {
      addDebugLog(`Running custom test: ${customTestName}`, 'info');
      
      const { result, metric } = await measure.asyncFunction(
        customTestName,
        async () => {
          // Safely execute custom code
          return new Promise((resolve) => {
            try {
              const fn = new Function('resolve', 'performance', 'console', customTestCode);
              fn(resolve, performance, console);
            } catch (error) {
              addDebugLog(`Custom test error: ${error}`, 'error');
              resolve(null);
            }
          });
        },
        { type: 'custom_test', code: customTestCode }
      );

      recordCustomMetric(metric);
      addDebugLog(`Custom test completed: ${metric.value.toFixed(2)}ms`, 'info');
    } catch (error) {
      addDebugLog(`Custom test failed: ${error}`, 'error');
    }
  }, [customTestName, customTestCode, addDebugLog, recordCustomMetric]);

  // Performance profiling utilities
  const performanceTests = {
    // Test component render performance
    testComponentRender: () => {
      const timer = measure.time('component-render-test');
      
      // Simulate heavy rendering
      const start = performance.now();
      const elements = [];
      for (let i = 0; i < 1000; i++) {
        elements.push(`<div key="${i}">Item ${i}</div>`);
      }
      const end = performance.now();
      
      const metric = timer.end({ 
        type: 'render_test',
        elements: elements.length,
        actualTime: end - start
      });
      
      recordCustomMetric(metric);
      addDebugLog(`Component render test: ${metric.value.toFixed(2)}ms`, 'info');
    },

    // Test API response simulation
    testAPIPerformance: async () => {
      const timer = measure.time('api-performance-test');
      
      try {
        const response = await fetch('/api/health');
        const data = await response.json();
        
        const metric = timer.end({
          type: 'api_test',
          endpoint: '/api/health',
          status: response.status,
          success: response.ok
        });
        
        recordCustomMetric(metric);
        addDebugLog(`API test: ${metric.value.toFixed(2)}ms (${response.status})`, 'info');
      } catch (error) {
        const metric = timer.end({
          type: 'api_test_error',
          error: error.message
        });
        
        recordCustomMetric(metric);
        addDebugLog(`API test failed: ${error}`, 'error');
      }
    },

    // Test memory allocation
    testMemoryAllocation: () => {
      const timer = measure.time('memory-allocation-test');
      
      // Simulate memory-intensive operation
      const largeArray = new Array(100000).fill(0).map((_, i) => ({
        id: i,
        data: `Item ${i}`,
        timestamp: Date.now(),
      }));
      
      const metric = timer.end({
        type: 'memory_test',
        allocatedItems: largeArray.length,
        memoryUsed: (performance as any).memory?.usedJSHeapSize || 0
      });
      
      recordCustomMetric(metric);
      addDebugLog(`Memory allocation test: ${largeArray.length} items`, 'info');
      
      // Clean up
      largeArray.length = 0;
    },

    // Test bundle loading simulation
    testBundleLoading: () => {
      bundlePerformanceMonitor.collectBundleMetrics();
      addDebugLog('Bundle metrics collected', 'info');
    },
  };

  // Export debug data
  const exportDebugData = useCallback(async () => {
    try {
      const debugData = {
        performance: performance,
        debugLogs: debugLogs,
        realTimeMetrics: realTimeMetrics,
        webVitals: webVitalsMonitor.getLatestMetrics(),
        timestamp: Date.now(),
      };

      const dbData = await exportData();
      const combinedData = {
        ...debugData,
        persistedData: JSON.parse(dbData)
      };

      const blob = new Blob([JSON.stringify(combinedData, null, 2)], { 
        type: 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `performance-debug-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);

      addDebugLog('Debug data exported successfully', 'info');
    } catch (error) {
      addDebugLog(`Export failed: ${error}`, 'error');
    }
  }, [performance, debugLogs, realTimeMetrics, exportData, addDebugLog]);

  // Clear debug logs
  const clearDebugLogs = useCallback(() => {
    setDebugLogs([]);
    addDebugLog('Debug logs cleared', 'info');
  }, [addDebugLog]);

  // Force regression detection
  const forceRegressionDetection = useCallback(() => {
    detectRegressions();
    addDebugLog('Regression detection triggered manually', 'info');
  }, [detectRegressions, addDebugLog]);

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  return (
    <div className={`space-y-6 p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bug className="h-6 w-6" />
            Performance Debugger
          </h1>
          <p className="text-muted-foreground">Debug and analyze application performance</p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant={isRecording ? "destructive" : "default"}
            size="sm"
            onClick={toggleRecording}
          >
            {isRecording ? (
              <>
                <Square className="h-4 w-4 mr-2" />
                Stop Recording
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Start Recording
              </>
            )}
          </Button>
          
          <Button variant="outline" size="sm" onClick={exportDebugData}>
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Recording Status */}
      {isRecording && (
        <Alert>
          <Activity className="h-4 w-4" />
          <AlertDescription>
            Performance recording is active. All metrics are being captured in real-time.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="real-time" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="real-time">Real-time</TabsTrigger>
          <TabsTrigger value="tests">Performance Tests</TabsTrigger>
          <TabsTrigger value="custom">Custom Tests</TabsTrigger>
          <TabsTrigger value="logs">Debug Logs</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Real-time Metrics */}
        <TabsContent value="real-time" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Performance Score</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{performance.performanceScore}</div>
                <p className="text-xs text-muted-foreground">Current overall score</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
                <MemoryStick className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {realTimeMetrics.memory ? 
                    formatBytes(realTimeMetrics.memory.used) : 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {realTimeMetrics.memory ? 
                    `of ${formatBytes(realTimeMetrics.memory.total)}` : 'Memory API unavailable'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Resources Loaded</CardTitle>
                <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{realTimeMetrics.resources || 0}</div>
                <p className="text-xs text-muted-foreground">Total network resources</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Regressions</CardTitle>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {performance.regressions.filter(r => !r.resolved).length}
                </div>
                <p className="text-xs text-muted-foreground">Unresolved issues</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Real-time Monitoring Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="memory-monitoring"
                  checked={memoryMonitoring}
                  onCheckedChange={setMemoryMonitoring}
                />
                <Label htmlFor="memory-monitoring">Enable Memory Monitoring</Label>
              </div>
              
              <div className="flex space-x-2">
                <Button size="sm" onClick={updatePerformanceScore}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Update Score
                </Button>
                <Button size="sm" onClick={forceRegressionDetection}>
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Detect Regressions
                </Button>
                <Button size="sm" variant="destructive" onClick={() => clearOldMetrics(0)}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Clear Metrics
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Performance Tests */}
        <TabsContent value="tests" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Component Render Test</CardTitle>
                <CardDescription>Test React component rendering performance</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={performanceTests.testComponentRender}>
                  <Play className="h-4 w-4 mr-2" />
                  Run Render Test
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>API Performance Test</CardTitle>
                <CardDescription>Test API response times</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={performanceTests.testAPIPerformance}>
                  <Play className="h-4 w-4 mr-2" />
                  Run API Test
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Memory Allocation Test</CardTitle>
                <CardDescription>Test memory usage patterns</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={performanceTests.testMemoryAllocation}>
                  <Play className="h-4 w-4 mr-2" />
                  Run Memory Test
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bundle Analysis Test</CardTitle>
                <CardDescription>Collect current bundle metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={performanceTests.testBundleLoading}>
                  <Play className="h-4 w-4 mr-2" />
                  Analyze Bundle
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Custom Tests */}
        <TabsContent value="custom" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Custom Performance Test</CardTitle>
              <CardDescription>Create and run custom performance tests</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="test-name">Test Name</Label>
                <Input
                  id="test-name"
                  value={customTestName}
                  onChange={(e) => setCustomTestName(e.target.value)}
                  placeholder="My Custom Test"
                />
              </div>
              
              <div>
                <Label htmlFor="test-code">Test Code</Label>
                <Textarea
                  id="test-code"
                  value={customTestCode}
                  onChange={(e) => setCustomTestCode(e.target.value)}
                  placeholder="// Write your performance test code here
// Available: resolve, performance, console
setTimeout(() => {
  console.log('Test running...');
  resolve('Test completed');
}, 1000);"
                  rows={10}
                />
              </div>
              
              <Button onClick={runCustomTest} disabled={!customTestName || !customTestCode}>
                <Play className="h-4 w-4 mr-2" />
                Run Custom Test
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Debug Logs */}
        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Debug Logs</CardTitle>
                <CardDescription>Real-time performance debugging information</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={clearDebugLogs}>
                <Trash2 className="h-4 w-4 mr-2" />
                Clear Logs
              </Button>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] w-full border rounded-md p-4">
                {debugLogs.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No debug logs yet. Start recording to see performance data.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {debugLogs.map((log, index) => {
                      const isError = log.includes('ERROR');
                      const isWarning = log.includes('WARNING');
                      
                      return (
                        <div
                          key={index}
                          className={`text-sm font-mono ${
                            isError ? 'text-red-600' :
                            isWarning ? 'text-yellow-600' :
                            'text-foreground'
                          }`}
                        >
                          {log}
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings */}
        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Monitoring Settings</CardTitle>
              <CardDescription>Configure performance monitoring behavior</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="monitoring-active"
                  checked={performance.isMonitoringActive}
                  onCheckedChange={(checked) => {
                    // This would be connected to the action
                    addDebugLog(`Monitoring ${checked ? 'enabled' : 'disabled'}`, 'info');
                  }}
                />
                <Label htmlFor="monitoring-active">Global Performance Monitoring</Label>
              </div>

              <div className="space-y-2">
                <Label>Data Cleanup</Label>
                <div className="flex space-x-2">
                  <Button size="sm" onClick={() => clearOldMetrics(24)}>
                    Clear 24h+ Data
                  </Button>
                  <Button size="sm" onClick={() => clearOldMetrics(168)}>
                    Clear 7d+ Data
                  </Button>
                  <Button size="sm" variant="destructive" onClick={resetPerformanceData}>
                    Reset All Data
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Database Operations</Label>
                <div className="flex space-x-2">
                  <Button size="sm" onClick={() => clearOldData(7)}>
                    Clear DB (7d+)
                  </Button>
                  <Button size="sm" onClick={() => clearOldData(30)}>
                    Clear DB (30d+)
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}