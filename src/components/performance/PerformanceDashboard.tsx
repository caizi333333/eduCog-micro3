'use client';

import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { 
  usePerformanceState, 
  usePerformanceActions,
  useLatestWebVitals 
} from '@/stores';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Zap,
  Activity,
  Download,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react';
import { WebVital, PerformanceRegression } from '@/stores/types';

interface PerformanceDashboardProps {
  className?: string;
}

export default function PerformanceDashboard({ className }: PerformanceDashboardProps) {
  const performance = usePerformanceState();
  const { 
    updatePerformanceScore, 
    detectRegressions, 
    exportPerformanceData,
    resetPerformanceData,
    setMonitoringActive 
  } = usePerformanceActions();
  const latestWebVitals = useLatestWebVitals();

  // Calculate performance insights
  const performanceInsights = useMemo(() => {
    const score = performance.performanceScore;
    const rating = score >= 90 ? 'excellent' : score >= 70 ? 'good' : score >= 50 ? 'needs-improvement' : 'poor';
    
    return {
      score,
      rating,
      color: rating === 'excellent' ? 'text-green-600' : 
             rating === 'good' ? 'text-blue-600' : 
             rating === 'needs-improvement' ? 'text-yellow-600' : 'text-red-600',
      bgColor: rating === 'excellent' ? 'bg-green-100' : 
               rating === 'good' ? 'bg-blue-100' : 
               rating === 'needs-improvement' ? 'bg-yellow-100' : 'bg-red-100',
    };
  }, [performance.performanceScore]);

  // Prepare Web Vitals chart data
  const webVitalsChartData = useMemo(() => {
    const last24Hours = Date.now() - (24 * 60 * 60 * 1000);
    const vitalsData = performance.webVitals
      .filter(vital => vital.timestamp > last24Hours)
      .sort((a, b) => a.timestamp - b.timestamp);

    const timeSlots: Record<string, any> = {};
    
    vitalsData.forEach(vital => {
      const hourSlot = new Date(vital.timestamp).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      
      if (!timeSlots[hourSlot]) {
        timeSlots[hourSlot] = { time: hourSlot };
      }
      
      timeSlots[hourSlot][vital.name] = vital.value;
    });

    return Object.values(timeSlots);
  }, [performance.webVitals]);

  // Prepare API performance data
  const apiPerformanceData = useMemo(() => {
    const last2Hours = Date.now() - (2 * 60 * 60 * 1000);
    return performance.apiMetrics
      .filter(metric => metric.timestamp > last2Hours)
      .sort((a, b) => a.timestamp - b.timestamp)
      .map(metric => ({
        time: new Date(metric.timestamp).toLocaleTimeString(),
        responseTime: metric.responseTime,
        status: metric.status,
        success: metric.success,
        endpoint: metric.endpoint,
      }));
  }, [performance.apiMetrics]);

  // Prepare bundle size data
  const bundleSizeData = useMemo(() => {
    return performance.bundleMetrics.map(bundle => ({
      timestamp: new Date(bundle.timestamp).toLocaleDateString(),
      total: Math.round(bundle.totalSize / 1024), // Convert to KB
      js: Math.round(bundle.jsSize / 1024),
      css: Math.round(bundle.cssSize / 1024),
      images: Math.round(bundle.imageSize / 1024),
    }));
  }, [performance.bundleMetrics]);

  // Active regressions
  const activeRegressions = performance.regressions.filter(r => !r.resolved);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatMs = (ms: number) => {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getWebVitalRating = (vitalName: string, value: number) => {
    const thresholds = performance.thresholds;
    const threshold = thresholds[vitalName.toLowerCase() as keyof typeof thresholds] as { good: number; poor: number };
    
    if (!threshold) return 'unknown';
    
    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
  };

  const WebVitalCard = ({ vital, name }: { vital: WebVital | undefined; name: string }) => {
    if (!vital) return null;

    const rating = getWebVitalRating(name, vital.value);
    const isGood = rating === 'good';
    const needsImprovement = rating === 'needs-improvement';

    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{name}</CardTitle>
          <Badge variant={isGood ? 'default' : needsImprovement ? 'secondary' : 'destructive'}>
            {rating}
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {name === 'CLS' ? vital.value.toFixed(3) : formatMs(vital.value)}
          </div>
          <p className="text-xs text-muted-foreground">
            {isGood ? '✓ Good' : needsImprovement ? '⚠ Needs Improvement' : '✗ Poor'}
          </p>
        </CardContent>
      </Card>
    );
  };

  const RegressionAlert = ({ regression, index }: { regression: PerformanceRegression; index: number }) => (
    <Alert className={
      regression.severity === 'high' ? 'border-red-500 bg-red-50' :
      regression.severity === 'medium' ? 'border-yellow-500 bg-yellow-50' :
      'border-blue-500 bg-blue-50'
    }>
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Performance Regression Detected</AlertTitle>
      <AlertDescription className="mt-2">
        <div className="space-y-1">
          <p><strong>{regression.metric}</strong> has regressed by {regression.regression.toFixed(1)}%</p>
          <p>Previous: {regression.previousValue.toFixed(2)}ms → Current: {regression.currentValue.toFixed(2)}ms</p>
          <p className="text-xs text-muted-foreground">
            Detected {new Date(regression.timestamp).toLocaleString()}
          </p>
        </div>
      </AlertDescription>
    </Alert>
  );

  return (
    <div className={`space-y-6 p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Performance Dashboard</h1>
          <p className="text-muted-foreground">Monitor and analyze application performance</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMonitoringActive(!performance.isMonitoringActive)}
          >
            {performance.isMonitoringActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            {performance.isMonitoringActive ? 'Monitoring Active' : 'Monitoring Inactive'}
          </Button>
          <Button variant="outline" size="sm" onClick={updatePerformanceScore}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => {
            const data = exportPerformanceData();
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `performance-data-${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Performance Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Activity className="h-5 w-5" />
            <span>Overall Performance Score</span>
          </CardTitle>
          <CardDescription>
            Calculated from Web Vitals, API response times, and bundle metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className={`text-4xl font-bold ${performanceInsights.color}`}>
              {performanceInsights.score}
            </div>
            <div className="flex-1">
              <Progress value={performanceInsights.score} className="w-full" />
              <p className="text-sm text-muted-foreground mt-1">
                Rating: <span className={performanceInsights.color}>{performanceInsights.rating}</span>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Regressions */}
      {activeRegressions.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Active Regressions</h2>
          {activeRegressions.map((regression, index) => (
            <RegressionAlert key={index} regression={regression} index={index} />
          ))}
        </div>
      )}

      {/* Performance Tabs */}
      <Tabs defaultValue="web-vitals" className="w-full">
        <TabsList>
          <TabsTrigger value="web-vitals">Web Vitals</TabsTrigger>
          <TabsTrigger value="api-performance">API Performance</TabsTrigger>
          <TabsTrigger value="bundle-analysis">Bundle Analysis</TabsTrigger>
          <TabsTrigger value="custom-metrics">Custom Metrics</TabsTrigger>
        </TabsList>

        {/* Web Vitals Tab */}
        <TabsContent value="web-vitals" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <WebVitalCard vital={latestWebVitals.LCP} name="LCP" />
            <WebVitalCard vital={latestWebVitals.FID} name="FID" />
            <WebVitalCard vital={latestWebVitals.CLS} name="CLS" />
            <WebVitalCard vital={latestWebVitals.FCP} name="FCP" />
            <WebVitalCard vital={latestWebVitals.TTFB} name="TTFB" />
            <WebVitalCard vital={latestWebVitals.INP} name="INP" />
          </div>

          {webVitalsChartData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Web Vitals Trends (Last 24 Hours)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={webVitalsChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="LCP" stroke="#8884d8" strokeWidth={2} />
                    <Line type="monotone" dataKey="FCP" stroke="#82ca9d" strokeWidth={2} />
                    <Line type="monotone" dataKey="TTFB" stroke="#ffc658" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* API Performance Tab */}
        <TabsContent value="api-performance" className="space-y-6">
          {apiPerformanceData.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>API Response Times (Last 2 Hours)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={apiPerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Area 
                      type="monotone" 
                      dataKey="responseTime" 
                      stroke="#8884d8" 
                      fill="#8884d8" 
                      fillOpacity={0.6} 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">No API performance data available</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Bundle Analysis Tab */}
        <TabsContent value="bundle-analysis" className="space-y-6">
          {bundleSizeData.length > 0 ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Bundle Size Trends</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={bundleSizeData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="timestamp" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="js" stackId="a" fill="#8884d8" name="JavaScript (KB)" />
                      <Bar dataKey="css" stackId="a" fill="#82ca9d" name="CSS (KB)" />
                      <Bar dataKey="images" stackId="a" fill="#ffc658" name="Images (KB)" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {bundleSizeData.length > 0 && (
                  <>
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">JavaScript Bundle</CardTitle>
                        <Zap className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {bundleSizeData[bundleSizeData.length - 1]?.js || 0} KB
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Latest measurement
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">CSS Bundle</CardTitle>
                        <Zap className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {bundleSizeData[bundleSizeData.length - 1]?.css || 0} KB
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Latest measurement
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Bundle</CardTitle>
                        <Zap className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {bundleSizeData[bundleSizeData.length - 1]?.total || 0} KB
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Latest measurement
                        </p>
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">No bundle data available</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Custom Metrics Tab */}
        <TabsContent value="custom-metrics" className="space-y-6">
          {performance.customMetrics.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {performance.customMetrics.slice(-10).map((metric, index) => (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="text-sm">{metric.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {typeof metric.value === 'number' ? metric.value.toFixed(2) : metric.value}
                      {metric.metadata?.unit && ` ${metric.metadata.unit}`}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(metric.timestamp).toLocaleString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">No custom metrics available</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}