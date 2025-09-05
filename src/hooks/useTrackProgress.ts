import { useEffect, useRef, useState, useCallback } from 'react';
import { useToast } from './use-toast';
import { calculateLearningCompletion, type LearningMetrics } from '@/lib/learning-completion';
import { processAchievementResponse } from '@/hooks/use-achievement-notifications';

// 扩展Error类型以支持自定义属性
interface ExtendedError extends Error {
  code?: string;
  retryable?: boolean;
}

// Throttle utility function
function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  let lastCallArgs: Parameters<T> | null = null;
  
  return function (this: any, ...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
        if (lastCallArgs) {
          func.apply(this, lastCallArgs);
          lastCallArgs = null;
        }
      }, limit);
    } else {
      lastCallArgs = args;
    }
  };
}

interface TrackProgressOptions {
  moduleId: string;
  chapterId: string;
  pathId?: string;
  metadata?: Record<string, any>;
  autoSaveInterval?: number; // in milliseconds, default 30 seconds
  minReadingTime?: number; // minimum time to consider as reading, default 5 seconds
  totalExercises?: number; // total exercises in the chapter
  contentType?: 'theory' | 'practice' | 'mixed'; // content type for completion calculation
}

interface ProgressState {
  isSaving: boolean;
  lastSaved: Date | null;
  error: Error | null;
  totalTimeSpent: number;
  pageViews: number;
  isTracking: boolean;
  responseData: any | null;
  interactions: {
    notes: number;
    highlights: number;
    codeExecutions: number;
    questions: number;
    clicks?: number;
    scrolls?: number;
    keystrokes?: number;
  };
  completionDetails?: {
    completionPercentage: number;
    isCompleted: boolean;
    details: {
      readingScore: number;
      timeScore: number;
      interactionScore: number;
      quizScore: number;
    };
    suggestions: string[];
  };
}

export function useTrackProgress(options: TrackProgressOptions) {
  const {
    moduleId,
    chapterId,
    pathId,
    metadata = {},
    autoSaveInterval = 600000, // 10 minutes (进一步减慢自动保存频率)
    minReadingTime = 10000, // 10 seconds (增加最小阅读时间)
    totalExercises = 0,
    contentType = 'mixed',
  } = options;

  const { toast } = useToast();

  const [state, setState] = useState<ProgressState>({
    isSaving: false,
    lastSaved: null,
    error: null,
    totalTimeSpent: 0,
    pageViews: 0,
    isTracking: true,
    responseData: null,
    interactions: {
      notes: 0,
      highlights: 0,
      codeExecutions: 0,
      questions: 0,
      clicks: 0,
      scrolls: 0,
      keystrokes: 0,
    },
  });
  const [currentProgress, setCurrentProgress] = useState(0);

  // Refs to track time and prevent multiple saves
  const startTimeRef = useRef<number>(Date.now());
  const lastActiveTimeRef = useRef<number>(Date.now());
  const lastSaveTimeRef = useRef<number>(0);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isActiveRef = useRef<boolean>(true);
  const hasUnsavedChangesRef = useRef<boolean>(false);
  const progressRef = useRef<number>(0);
  const completionDetailsRef = useRef<Record<string, unknown> | null>(null);
  const saveRetryCountRef = useRef(0);
  const maxRetries = 3;

  // Calculate progress based on comprehensive learning metrics
  const calculateProgress = useCallback(() => {
    if (typeof window === 'undefined') return progressRef.current;
    
    // Get current time spent in minutes (减慢时间计算)
    const currentTimeSpent = (Date.now() - startTimeRef.current) / 1000 / 60;
    const totalTimeSpentMinutes = (state.totalTimeSpent / 1000 / 60) + (currentTimeSpent * 0.5); // 时间计算减半
    
    // Calculate scroll-based reading progress (0-100)
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPosition = window.scrollY;
    const readingProgress = scrollHeight > 0 ? Math.min((scrollPosition / scrollHeight) * 100, 100) : 0;
    
    // Create learning metrics
    const metrics: LearningMetrics = {
      readingProgress: Math.max(progressRef.current, readingProgress), // Never go backward
      timeSpentMinutes: totalTimeSpentMinutes,
      interactions: state.interactions,
      requiredTimeMinutes: 10, // Default 10 minutes (增加所需时间)
    };
    
    // Calculate comprehensive completion
    const completion = calculateLearningCompletion(metrics, contentType);
    
    // Don't update state here to avoid circular dependency
    // Store completion details in a ref instead
    completionDetailsRef.current = completion;
    
    // Use the comprehensive completion percentage, but never go backward
    const newProgress = Math.max(progressRef.current, completion.completionPercentage);
    
    progressRef.current = newProgress;
    setCurrentProgress(newProgress);
    return newProgress;
  }, [state.totalTimeSpent, state.interactions, contentType]);

  // Refs for AbortController management
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef<boolean>(true);
  
  // Concurrent request management
  const isRequestInProgressRef = useRef<boolean>(false);
  const requestQueueRef = useRef<Array<{ timeSpent: number; progress?: number; resolve: () => void; reject: (error: Error) => void }>>([]);
  
  // Circuit breaker for error handling
  const circuitBreakerRef = useRef({
    failureCount: 0,
    lastFailureTime: 0,
    state: 'CLOSED' as 'CLOSED' | 'OPEN' | 'HALF_OPEN'
  });

  // Circuit breaker check
  const checkCircuitBreaker = useCallback(() => {
    const breaker = circuitBreakerRef.current;
    const now = Date.now();
    
    if (breaker.state === 'OPEN') {
      // Check if we should try half-open
      if (now - breaker.lastFailureTime > 60000) { // 1 minute cooldown
        breaker.state = 'HALF_OPEN';
        return true;
      }
      return false;
    }
    
    return true;
  }, []);
  
  // Process request queue
  const processRequestQueue = useCallback(async () => {
    if (isRequestInProgressRef.current || requestQueueRef.current.length === 0) {
      return;
    }
    
    const request = requestQueueRef.current.shift();
    if (!request) return;
    
    try {
      await saveProgressInternal(request.timeSpent, request.progress);
      request.resolve();
    } catch (error) {
      request.reject(error instanceof Error ? error : new Error('Unknown error'));
    }
    
    // Process next request in queue
    if (requestQueueRef.current.length > 0) {
      setTimeout(processRequestQueue, 100); // Small delay between requests
    }
  }, []);
  
  // Save progress to the API with queue management
  const saveProgress = useCallback(async (timeSpent: number, progress?: number) => {
    // Don't save if tracking is disabled or if time spent is too short
    if (!state.isTracking || (timeSpent < minReadingTime && !progress)) {
      return;
    }

    // If a request is already in progress, add to queue
    if (isRequestInProgressRef.current) {
      return new Promise<void>((resolve, reject) => {
        // Limit queue size to prevent memory issues
        if (requestQueueRef.current.length >= 5) {
          console.log('Request queue full, dropping oldest request');
          const dropped = requestQueueRef.current.shift();
          dropped?.reject(new Error('Request dropped due to queue overflow'));
        }
        
        requestQueueRef.current.push({ timeSpent, progress, resolve, reject });
      });
    }
    
    return saveProgressInternal(timeSpent, progress);
  }, [state.isTracking, minReadingTime]);
  
  // Internal save function with actual implementation
  const saveProgressInternal = useCallback(async (timeSpent: number, progress?: number) => {
    // Check circuit breaker
    if (!checkCircuitBreaker()) {
      const error = new Error('服务暂时不可用，请稍后重试');
      error.stack = new Error().stack;
      throw error;
    }
    
    // Set request in progress flag
    isRequestInProgressRef.current = true;

    // Prevent concurrent saves (legacy check)
    if (state.isSaving) {
      console.log('Skipping save - already saving');
      hasUnsavedChangesRef.current = true;
      isRequestInProgressRef.current = false;
      return;
    }
    
    // Add rate limiting - don't save more than once every 15 seconds
    const now = Date.now();
    if (lastSaveTimeRef.current && (now - lastSaveTimeRef.current) < 15000) {
      console.log('Skipping save - rate limited');
      hasUnsavedChangesRef.current = true;
      return;
    }

    // Check if there are actual changes to save
    const currentProgress = progress ?? calculateProgress();
    const timeDelta = Math.abs(currentProgress - progressRef.current);
    if (timeDelta < 2 && timeSpent < 60000) { // Less than 2% change and less than 60 seconds
      console.log('Skipping save - minimal changes');
      return;
    }

    // Check if component is still mounted
    if (!isMountedRef.current) {
      console.log('Component unmounted, skipping save');
      return;
    }

    setState(prev => ({ ...prev, isSaving: true }));

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!token || token.trim() === '') {
        console.warn('用户未登录或token无效，跳过进度保存');
        if (isMountedRef.current) {
          setState(prev => ({ ...prev, isSaving: false }));
        }
        return;
      }
      
      console.log('Saving progress with token:', token ? 'Token exists' : 'No token');

      const currentProgress = progress ?? calculateProgress();
      
      console.log('Making request to /api/learning-progress with data:', {
        pathId,
        moduleId,
        chapterId,
        progress: currentProgress,
        timeSpent: Math.round(timeSpent / 1000)
      });
      
      // Properly manage AbortController lifecycle
      // Cancel previous request if it exists and is still pending
      if (abortControllerRef.current && !abortControllerRef.current.signal.aborted) {
        console.log('Cancelling previous request to avoid conflicts');
        abortControllerRef.current.abort('New request initiated');
      }
      
      // Create new AbortController for this request
      const controller = new AbortController();
      abortControllerRef.current = controller;
      
      // Set a reasonable timeout for better UX
      const timeoutId = setTimeout(() => {
        if (!controller.signal.aborted) {
          controller.abort('Request timeout after 15 seconds');
        }
      }, 15000); // 15 second timeout

      const response = await fetch('/api/learning-progress', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          pathId,
          moduleId,
          chapterId,
          progress: currentProgress,
          timeSpent: Math.round(timeSpent / 1000), // Convert to seconds
          action: 'TRACK_PROGRESS',
          metadata: {
            ...metadata,
            // Limit interactions to prevent large payloads
            interactions: {
              clicks: Math.min(state.interactions.clicks || 0, 100),
              scrolls: Math.min(state.interactions.scrolls || 0, 50),
              keystrokes: Math.min(state.interactions.keystrokes || 0, 200),
              notes: Math.min(state.interactions.notes, 10),
              highlights: Math.min(state.interactions.highlights, 20),
              codeExecutions: Math.min(state.interactions.codeExecutions, 10),
              questions: Math.min(state.interactions.questions, 5),
            },
            completionDetails: completionDetailsRef.current,
            contentType,
          },
          totalExercises,
          notes: localStorage.getItem(`notes-${moduleId}-${chapterId}`) || null,
          bookmarks: localStorage.getItem(`bookmarks-${moduleId}-${chapterId}`) || null,
        }),
      });
      
      clearTimeout(timeoutId);
      
      // Clear AbortController reference on successful completion
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      
      console.log('Response status:', response.status, 'Response ok:', response.ok);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: '服务器响应格式错误' }));
        
        // 根据错误代码提供更具体的错误信息
        let errorMessage = errorData.error || '保存进度失败';
        
        if (response.status === 401) {
          errorMessage = '认证失效，请重新登录';
        } else if (response.status === 503) {
          errorMessage = '服务器暂时不可用，请稍后重试';
        } else if (response.status === 409) {
          errorMessage = '数据冲突，正在重新同步';
        }
        
        const error = new Error(errorMessage);
        (error as ExtendedError).code = errorData.code;
        (error as ExtendedError).retryable = errorData.retryable;
        throw error;
      }

      const responseData = await response.json();
      
      // Process achievement notifications
      processAchievementResponse(responseData);
      
      // Reset circuit breaker on success
      const breaker = circuitBreakerRef.current;
      breaker.failureCount = 0;
      breaker.state = 'CLOSED';
      
      // Clear request in progress flag
      isRequestInProgressRef.current = false;
      
      setState(prev => ({
        ...prev,
        isSaving: false,
        lastSaved: new Date(),
        error: null,
        totalTimeSpent: prev.totalTimeSpent + timeSpent,
        responseData: responseData,
      }));

      // Update last save time for rate limiting
      lastSaveTimeRef.current = Date.now();

      // 更新进度状态和引用
      if (progress !== undefined) {
        progressRef.current = progress;
        setCurrentProgress(progress);
      }

      hasUnsavedChangesRef.current = false;
      saveRetryCountRef.current = 0; // Reset retry count on successful save
      
      // Process next request in queue
      setTimeout(processRequestQueue, 100);

      // Show subtle success feedback
      const finalProgress = progress !== undefined ? progress : currentProgress;
      if (finalProgress >= 100) {
        toast({
          title: "章节已完成",
          description: "您已完成本章节的学习",
          duration: 3000,
        });
      }
    } catch (error) {
      // Standardize error object
      let standardError: Error;
      if (error instanceof Error) {
        standardError = error;
        // Ensure error has stack trace
        if (!standardError.stack) {
          standardError.stack = new Error().stack;
        }
      } else {
        standardError = new Error(String(error));
        standardError.stack = new Error().stack;
      }
      
      console.error('保存进度失败:', standardError);
      console.error('Error type:', typeof standardError);
      console.error('Error name:', standardError.name);
      console.error('Error message:', standardError.message);
      console.error('Error stack:', standardError.stack);
      
      // Update circuit breaker on failure
      const breaker = circuitBreakerRef.current;
      breaker.failureCount += 1;
      breaker.lastFailureTime = Date.now();
      
      // Open circuit breaker if too many failures
      if (breaker.failureCount >= 5) {
        breaker.state = 'OPEN';
        console.log('Circuit breaker opened due to repeated failures');
      }
      
      // Clear request in progress flag
       isRequestInProgressRef.current = false;
       
       // Clear AbortController reference on error
       if (abortControllerRef.current) {
         abortControllerRef.current = null;
       }
       
       // Process next request in queue
       setTimeout(processRequestQueue, 1000);
      
      // Only update state if component is still mounted
      if (isMountedRef.current) {
        setState(prev => ({
          ...prev,
          isSaving: false,
          error: standardError,
        }));
      }

      // Handle AbortError specifically - 改进中断处理
      if (standardError.name === 'AbortError') {
        console.log('Request was aborted:', standardError.message);
        
        // Check if abort was due to timeout vs manual cancellation
        if (standardError.message.includes('timeout')) {
          console.log('Request timed out, will retry with exponential backoff');
          saveRetryCountRef.current += 1;
          if (saveRetryCountRef.current < maxRetries) {
            // 使用指数退避重试，增加随机抖动
            const baseDelay = 1000 * Math.pow(2, saveRetryCountRef.current);
            const jitter = Math.random() * 1000; // 添加随机抖动
            const retryDelay = Math.min(baseDelay + jitter, 15000);
            console.log(`Retrying in ${retryDelay}ms (attempt ${saveRetryCountRef.current}/${maxRetries})`);
            setTimeout(() => {
              if (isMountedRef.current) {
                const timeSpent = Date.now() - startTimeRef.current;
                saveProgressInternal(timeSpent);
              }
            }, retryDelay);
            hasUnsavedChangesRef.current = true;
            return;
          } else {
            // 达到最大重试次数，显示错误提示
            if (isMountedRef.current) {
              toast({
                title: "保存超时",
                description: "学习进度保存超时，请检查网络连接后手动刷新页面。",
                variant: "destructive",
                duration: 8000,
              });
            }
          }
        } else if (standardError.message.includes('New request initiated')) {
          // Request was cancelled due to new request - don't retry
          console.log('Request cancelled for new request, not retrying');
          hasUnsavedChangesRef.current = true;
          return;
        } else {
          // Other abort reasons - don't retry to avoid conflicts
          console.log('Request aborted for other reasons, not retrying');
          hasUnsavedChangesRef.current = true;
          return;
        }
        // Mark as having unsaved changes for retry
        hasUnsavedChangesRef.current = true;
        return;
      }

      // 增强的错误处理，基于错误类型智能处理
      if (error instanceof Error) {
        const errorCode = (error as ExtendedError).code;
        const isRetryable = (error as ExtendedError).retryable;
        
        if (error.message === '未登录' || error.message.includes('认证失效')) {
          // 认证相关错误
          console.warn('用户认证失效，跳过进度保存');
          if (isMountedRef.current) {
            toast({
              title: "认证失效",
              description: "请重新登录以继续保存学习进度",
              variant: "destructive",
              duration: 5000,
            });
          }
          // 清除本地token
          if (typeof window !== 'undefined') {
            localStorage.removeItem('accessToken');
          }
          return;
        } else if (errorCode === 'DATABASE_CONNECTION' || errorCode === 'DATABASE_UNAVAILABLE') {
          // 数据库连接问题 - 可重试
          saveRetryCountRef.current += 1;
          if (saveRetryCountRef.current >= maxRetries) {
            if (isMountedRef.current) {
              toast({
                title: "数据库连接问题",
                description: "服务器暂时无法连接，您的学习进度将在连接恢复后自动同步。",
                variant: "destructive",
                duration: 8000,
              });
            }
            saveRetryCountRef.current = 0;
          } else {
            // 自动重试，使用指数退避
            const baseDelay = 2000 * Math.pow(2, saveRetryCountRef.current);
            const jitter = Math.random() * 1000;
            const retryDelay = Math.min(baseDelay + jitter, 30000);
            console.log(`数据库连接失败，将在${retryDelay}ms后重试 (${saveRetryCountRef.current}/${maxRetries})`);
            setTimeout(() => {
              if (isMountedRef.current) {
                const timeSpent = Date.now() - startTimeRef.current;
                saveProgressInternal(timeSpent);
              }
            }, retryDelay);
          }
          hasUnsavedChangesRef.current = true;
        } else if (errorCode === 'DUPLICATE_RECORD') {
          // 重复记录 - 静默处理
          console.log('检测到重复记录，正在更新现有进度');
          hasUnsavedChangesRef.current = false; // 不需要重试
        } else if (isRetryable && saveRetryCountRef.current < maxRetries) {
          // 其他可重试错误，使用指数退避
          saveRetryCountRef.current += 1;
          const baseDelay = 1500 * Math.pow(2, saveRetryCountRef.current);
          const jitter = Math.random() * 500;
          const retryDelay = Math.min(baseDelay + jitter, 20000);
          console.log(`保存失败，将在${retryDelay}ms后重试 (${saveRetryCountRef.current}/${maxRetries})`);
          setTimeout(() => {
            if (isMountedRef.current) {
              const timeSpent = Date.now() - startTimeRef.current;
              saveProgressInternal(timeSpent);
            }
          }, retryDelay);
          hasUnsavedChangesRef.current = true;
        } else if (error.message.includes('网络') || error.message.includes('连接') || error.message.includes('timeout') || error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
          // 网络相关错误 - 使用智能重试策略
          saveRetryCountRef.current += 1;
          if (saveRetryCountRef.current < maxRetries) {
            // 网络错误使用指数退避，较长的重试间隔
            const baseDelay = 3000 * Math.pow(2, saveRetryCountRef.current);
            const jitter = Math.random() * 1500;
            const retryDelay = Math.min(baseDelay + jitter, 60000); // 最长1分钟
            console.log(`网络错误，将在${retryDelay}ms后重试 (${saveRetryCountRef.current}/${maxRetries})`);
            setTimeout(() => {
              if (isMountedRef.current) {
                const timeSpent = Date.now() - startTimeRef.current;
                saveProgressInternal(timeSpent);
              }
            }, retryDelay);
            hasUnsavedChangesRef.current = true;
          } else {
            if (isMountedRef.current) {
              toast({
                title: "网络连接问题",
                description: "学习进度暂时无法保存，您的进度将在网络恢复后自动同步。",
                variant: "destructive",
                duration: 10000,
              });
            }
            saveRetryCountRef.current = 0;
            hasUnsavedChangesRef.current = true;
          }
        } else {
          // 不可重试的错误
          if (isMountedRef.current) {
            toast({
              title: "保存失败",
              description: error.message || "学习进度保存失败，请稍后重试。",
              variant: "destructive",
              duration: 6000,
            });
          }
          hasUnsavedChangesRef.current = true;
        }
      }
    }
  }, [state.isSaving, state.isTracking, state.interactions, minReadingTime, calculateProgress, pathId, moduleId, chapterId, metadata, contentType, toast, totalExercises, checkCircuitBreaker, processRequestQueue]);

  // Debounced save function
  const debouncedSave = useCallback((timeSpent: number) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        saveProgress(timeSpent);
      }
    }, 30000); // 30 second debounce to reduce API calls
  }, [saveProgress]);

  // Track user activity
  const trackActivity = useCallback(() => {
    const now = Date.now();
    const timeSinceLastActive = now - lastActiveTimeRef.current;

    // If user was inactive for more than 2 minutes, reset the timer
    if (timeSinceLastActive > 120000) {
      startTimeRef.current = now;
    }

    lastActiveTimeRef.current = now;
    isActiveRef.current = true;
    hasUnsavedChangesRef.current = true;

    // Only trigger save if enough time has passed since last save
    const timeSinceLastSave = now - lastSaveTimeRef.current;
    if (timeSinceLastSave > 30000) { // Only save if 30 seconds have passed
      const timeSpent = now - startTimeRef.current;
      debouncedSave(timeSpent);
    }
  }, [debouncedSave]);

  // Handle visibility change
  const handleVisibilityChange = useCallback(() => {
    if (document.hidden) {
      // Page is hidden, save progress immediately
      const timeSpent = Date.now() - startTimeRef.current;
      if (timeSpent >= minReadingTime) {
        saveProgress(timeSpent);
      }
      isActiveRef.current = false;
    } else {
      // Page is visible again, reset timer
      startTimeRef.current = Date.now();
      isActiveRef.current = true;
    }
  }, [minReadingTime, saveProgress]);

  // Handle page unload
  const handleBeforeUnload = useCallback((_e: BeforeUnloadEvent) => {
    const timeSpent = Date.now() - startTimeRef.current;
    if (timeSpent >= minReadingTime || hasUnsavedChangesRef.current) {
      // Try to save synchronously (not guaranteed to work)
      const token = localStorage.getItem('accessToken');
      if (token) {
        const data = {
          pathId,
          moduleId,
          chapterId,
          progress: calculateProgress(),
          timeSpent: Math.round(timeSpent / 1000),
          action: 'TRACK_PROGRESS',
          metadata,
        };

        // Use sendBeacon for reliable unload tracking
        if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
          const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
          const headers = new Headers();
          headers.append('Authorization', `Bearer ${token}`);
          headers.append('Content-Type', 'application/json');
          
          // Note: sendBeacon doesn't support custom headers, so we'll use fetch with keepalive
          fetch('/api/learning-progress', {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(data),
            keepalive: true
          }).catch(() => {
            // Fallback to sendBeacon without auth (better than nothing)
            navigator.sendBeacon('/api/learning-progress', blob);
          });
        }
      }
    }
  }, [pathId, moduleId, chapterId, metadata, calculateProgress, minReadingTime]);

  // Create throttled scroll handler outside of useEffect
  const throttledScrollHandler = useRef(
    throttle(() => {
      const newProgress = calculateProgress();
      // Only track activity if progress actually changed significantly
      if (Math.abs(newProgress - progressRef.current) > 1) {
        trackActivity();
      }
    }, 500) // Increased throttle to 500ms to reduce frequency
  ).current;

  // Set up event listeners and intervals
  useEffect(() => {
    // Only run in browser environment
    if (typeof window === 'undefined') return;
    
    // Set mounted status
    isMountedRef.current = true;
    
    // Track initial page view
    setState(prev => ({ ...prev, pageViews: prev.pageViews + 1 }));
    
    // 添加网络状态监听，自动重试失败的保存
    const handleOnline = () => {
      console.log('Network connection restored');
      if (hasUnsavedChangesRef.current && isMountedRef.current) {
        console.log('Attempting to save unsaved progress after network recovery');
        // 重置重试计数器
        saveRetryCountRef.current = 0;
        const timeSpent = Date.now() - startTimeRef.current;
        // 延迟一秒后尝试保存，确保网络稳定
        setTimeout(() => {
          if (isMountedRef.current) {
            saveProgressInternal(timeSpent);
          }
        }, 1000);
      }
    };
    
    const handleOffline = () => {
      console.log('Network connection lost');
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Set up activity tracking
    const activityEvents = ['mousedown', 'keydown', 'touchstart'];
    activityEvents.forEach(event => {
      document.addEventListener(event, trackActivity);
    });
    
    // Set up scroll tracking for progress calculation with throttling
    window.addEventListener('scroll', throttledScrollHandler);

    // Set up visibility tracking
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Set up unload tracking
    window.addEventListener('beforeunload', handleBeforeUnload);

    // Set up periodic auto-save
    const autoSaveIntervalId = setInterval(() => {
      if (isActiveRef.current && hasUnsavedChangesRef.current && isMountedRef.current) {
        const timeSpent = Date.now() - startTimeRef.current;
        saveProgress(timeSpent); // Use public API to handle queuing
      }
    }, autoSaveInterval);

    // Cleanup function
    return () => {
      // Mark component as unmounted
      isMountedRef.current = false;
      
      // Don't cancel pending requests on unmount to avoid AbortError
      // Let them complete naturally
      
      // Save any remaining progress (but don't wait for it)
      const timeSpent = Date.now() - startTimeRef.current;
      if (timeSpent >= minReadingTime) {
        // Use a synchronous approach for cleanup save
        try {
          const token = localStorage.getItem('accessToken');
          if (token) {
            const data = {
              pathId,
              moduleId,
              chapterId,
              progress: calculateProgress(),
              timeSpent: Math.round(timeSpent / 1000),
              action: 'TRACK_PROGRESS',
              metadata,
            };
            
            // Use sendBeacon for reliable cleanup
            if (navigator.sendBeacon) {
              const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
              navigator.sendBeacon('/api/learning-progress', blob);
            }
          }
        } catch (error) {
          console.warn('Failed to save progress during cleanup:', error);
        }
      }

      // Clear all event listeners
      activityEvents.forEach(event => {
        document.removeEventListener(event, trackActivity);
      });
      window.removeEventListener('scroll', throttledScrollHandler);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);

      // Clear intervals and timeouts
      clearInterval(autoSaveIntervalId);
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Public methods
  const pauseTracking = useCallback(() => {
    setState(prev => ({ ...prev, isTracking: false }));
  }, []);

  const resumeTracking = useCallback(() => {
    setState(prev => ({ ...prev, isTracking: true }));
    startTimeRef.current = Date.now();
  }, []);

  const forceSync = useCallback(async (forceComplete: boolean = true) => {
    // Don't sync if component is unmounted
    if (!isMountedRef.current) {
      console.log('Component unmounted, skipping force sync');
      return;
    }
    
    try {
      const timeSpent = Date.now() - startTimeRef.current;
      if (forceComplete) {
        // Set progress to 100% and save
        progressRef.current = 100;
        if (isMountedRef.current) {
          setCurrentProgress(100);
        }
        await saveProgress(timeSpent, 100); // Force 100% completion
      } else {
        // Just sync current progress
        await saveProgress(timeSpent, progressRef.current);
      }
    } catch (error) {
      console.error('强制同步失败:', error);
      // Error handling is already done in saveProgress, so we just log here
    }
  }, [saveProgress]);

  // Track interactions
  const trackInteraction = useCallback((type: 'notes' | 'highlights' | 'codeExecutions' | 'questions') => {
    setState(prev => ({
      ...prev,
      interactions: {
        ...prev.interactions,
        [type]: prev.interactions[type] + 1,
      },
    }));
    hasUnsavedChangesRef.current = true;
    trackActivity(); // Trigger activity tracking
  }, [trackActivity]);

  return {
    ...state,
    pauseTracking,
    resumeTracking,
    forceSync,
    trackInteraction,
    progress: currentProgress,
    responseData: state.responseData,
    completionDetails: completionDetailsRef.current,
  };
}