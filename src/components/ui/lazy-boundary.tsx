'use client';

import React, { Component, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';

/**
 * Task 005: Code Splitting - Error Boundary for Lazy Loading
 * Specialized error boundary for handling lazy loading failures
 */

interface LazyErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onRetry?: () => void;
  chunkName?: string;
}

interface LazyErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
  retryCount: number;
}

export class LazyErrorBoundary extends Component<LazyErrorBoundaryProps, LazyErrorBoundaryState> {
  private maxRetries = 3;
  
  constructor(props: LazyErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      retryCount: 0,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<LazyErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo });
    
    // Log lazy loading errors specifically
    console.error('Lazy loading error:', error);
    console.error('Error details:', errorInfo);
    
    // Report to error tracking service if available
    if (process.env.NODE_ENV === 'production') {
      // TODO: Integrate with error tracking service
      // errorTracker.captureException(error, { extra: errorInfo });
    }
  }

  handleRetry = () => {
    if (this.state.retryCount >= this.maxRetries) {
      return;
    }

    this.setState(prevState => ({
      hasError: false,
      error: undefined,
      errorInfo: undefined,
      retryCount: prevState.retryCount + 1,
    }));

    if (this.props.onRetry) {
      this.props.onRetry();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Card className="mx-auto max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-2">
              <AlertCircle className="h-12 w-12 text-destructive" />
            </div>
            <CardTitle className="text-destructive">组件加载失败</CardTitle>
            <CardDescription>
              {this.props.chunkName ? `${this.props.chunkName} 组件` : '组件'}加载时出现错误
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              这可能是由于网络问题或资源加载失败造成的
            </p>
            
            {this.state.retryCount < this.maxRetries && (
              <Button onClick={this.handleRetry} variant="outline" size="sm">
                <RefreshCw className="mr-2 h-4 w-4" />
                重试加载 ({this.state.retryCount + 1}/{this.maxRetries})
              </Button>
            )}
            
            {this.state.retryCount >= this.maxRetries && (
              <div className="space-y-2">
                <p className="text-sm text-destructive">已达到最大重试次数</p>
                <Button 
                  onClick={() => window.location.reload()} 
                  variant="destructive" 
                  size="sm"
                >
                  刷新页面
                </Button>
              </div>
            )}
            
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="text-left text-xs text-muted-foreground">
                <summary className="cursor-pointer">错误详情 (开发模式)</summary>
                <pre className="mt-2 p-2 bg-muted rounded overflow-x-auto">
                  {this.state.error.toString()}
                </pre>
              </details>
            )}
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

/**
 * Enhanced Suspense wrapper for lazy components
 */
interface LazySuspenseProps {
  children: ReactNode;
  fallback?: ReactNode;
  chunkName?: string;
  minLoadingTime?: number;
}

export function LazySuspense({ 
  children, 
  fallback, 
  chunkName, 
  minLoadingTime = 0 
}: LazySuspenseProps) {
  const [showFallback, setShowFallback] = React.useState(minLoadingTime > 0);

  React.useEffect(() => {
    if (minLoadingTime > 0) {
      const timer = setTimeout(() => {
        setShowFallback(false);
      }, minLoadingTime);
      
      return () => clearTimeout(timer);
    }
  }, [minLoadingTime]);

  const defaultFallback = (
    <Card className="animate-pulse">
      <CardHeader>
        <div className="h-6 bg-muted rounded w-3/4"></div>
        <div className="h-4 bg-muted rounded w-1/2"></div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="h-4 bg-muted rounded"></div>
          <div className="h-4 bg-muted rounded w-5/6"></div>
          <div className="h-4 bg-muted rounded w-4/6"></div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <LazyErrorBoundary chunkName={chunkName}>
      <React.Suspense fallback={fallback || defaultFallback}>
        {showFallback ? (fallback || defaultFallback) : children}
      </React.Suspense>
    </LazyErrorBoundary>
  );
}

/**
 * Higher-order component for wrapping lazy components
 */
export function withLazyBoundary<P extends object>(
  Component: React.ComponentType<P>,
  options: {
    chunkName?: string;
    fallback?: ReactNode;
    minLoadingTime?: number;
  } = {}
) {
  const WrappedComponent = React.forwardRef<any, P>((props, ref) => (
    <LazySuspense 
      chunkName={options.chunkName}
      fallback={options.fallback}
      minLoadingTime={options.minLoadingTime}
    >
      <Component {...props} ref={ref} />
    </LazySuspense>
  ));

  WrappedComponent.displayName = `withLazyBoundary(${Component.displayName || Component.name})`;
  
  return WrappedComponent;
}