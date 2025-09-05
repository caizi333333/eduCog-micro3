/**
 * 新版学习进度管理Hook
 * 基于智能学习进度系统的统一Hook，替换原有的useTrackProgress
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { ProgressManager } from '@/lib/learning-progress-v2/progress-manager';
import { BehaviorTrackingService } from '@/lib/learning-progress-v2/behavior-tracking-service';
import {
  ProgressResult,
  UserLearningProfile,
  DetailedProgressResponse,
  LearningActivity,
  UserInteractionEvent
} from '@/lib/learning-progress-v2/types';

interface UseProgressManagerOptions {
  userId: string;
  chapterId: string;
  moduleId: string;
  autoStart?: boolean; // 是否自动开始会话
  trackInteractions?: boolean; // 是否追踪交互
  updateInterval?: number; // 进度更新间隔（毫秒）
}

interface ProgressManagerState {
  isSessionActive: boolean;
  currentProgress: ProgressResult | null;
  userProfile: UserLearningProfile | null;
  detailedProgress: DetailedProgressResponse | null;
  loading: boolean;
  error: string | null;
  sessionId: string | null;
  sessionStats: {
    totalInteractions: number;
    activeTime: number;
    idleTime: number;
    activitiesCount: number;
  } | null;
}

export const useProgressManagerV2 = (options: UseProgressManagerOptions) => {
  const {
    userId,
    chapterId,
    moduleId,
    autoStart = true,
    trackInteractions = true,
    updateInterval = 30000 // 30秒更新一次
  } = options;

  // 状态管理
  const [state, setState] = useState<ProgressManagerState>({
    isSessionActive: false,
    currentProgress: null,
    userProfile: null,
    detailedProgress: null,
    loading: false,
    error: null,
    sessionId: null,
    sessionStats: null
  });

  // 服务实例
  const progressManagerRef = useRef<ProgressManager | null>(null);
  const behaviorTrackerRef = useRef<BehaviorTrackingService | null>(null);
  const updateTimerRef = useRef<NodeJS.Timeout | null>(null);
  const interactionListenersRef = useRef<Array<() => void>>([]);

  // 初始化服务
  useEffect(() => {
    if (!progressManagerRef.current) {
      progressManagerRef.current = new ProgressManager();
    }

    if (!behaviorTrackerRef.current) {
      behaviorTrackerRef.current = new BehaviorTrackingService({
        flushInterval: 5000,
        maxQueueSize: 30
      });
    }

    return () => {
      // 清理资源
      if (updateTimerRef.current) {
        clearInterval(updateTimerRef.current);
      }
      
      // 移除事件监听器
      interactionListenersRef.current.forEach(cleanup => cleanup());
      interactionListenersRef.current = [];
    };
  }, []);

  // 开始学习会话
  const startSession = useCallback(async () => {
    if (!progressManagerRef.current || state.isSessionActive) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const sessionId = await progressManagerRef.current.startLearningSession({
        userId,
        chapterId,
        moduleId
      });

      setState(prev => ({
        ...prev,
        sessionId,
        isSessionActive: true,
        loading: false
      }));

      // 开始追踪交互
      if (trackInteractions) {
        setupInteractionTracking();
      }

      // 开始定期更新进度
      startProgressUpdates();

      return sessionId;
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to start session'
      }));
    }
  }, [userId, chapterId, moduleId, trackInteractions, state.isSessionActive]);

  // 结束学习会话
  const endSession = useCallback(async () => {
    if (!progressManagerRef.current || !state.sessionId) return;

    setState(prev => ({ ...prev, loading: true }));

    try {
      const finalProgress = await progressManagerRef.current.endLearningSession(state.sessionId);

      setState(prev => ({
        ...prev,
        currentProgress: finalProgress,
        isSessionActive: false,
        sessionId: null,
        loading: false
      }));

      // 停止定期更新
      if (updateTimerRef.current) {
        clearInterval(updateTimerRef.current);
      }

      // 清理交互监听
      interactionListenersRef.current.forEach(cleanup => cleanup());
      interactionListenersRef.current = [];

      return finalProgress;
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to end session'
      }));
    }
  }, [state.sessionId]);

  // 手动更新进度
  const updateProgress = useCallback(async (updates: {
    timeSpent?: number;
    activities?: Array<{
      type: string;
      result?: any;
      quality?: number;
    }>;
  }) => {
    if (!progressManagerRef.current || !state.sessionId) return;

    try {
      const progress = await progressManagerRef.current.updateProgress(state.sessionId, updates);
      
      setState(prev => ({
        ...prev,
        currentProgress: progress
      }));

      return progress;
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to update progress'
      }));
    }
  }, [state.sessionId]);

  // 获取详细进度信息
  const getDetailedProgress = useCallback(async (options: {
    includeRecommendations?: boolean;
    includeInsights?: boolean;
  } = {}) => {
    if (!progressManagerRef.current) return;

    setState(prev => ({ ...prev, loading: true }));

    try {
      const detailedProgress = await progressManagerRef.current.getDetailedProgress(userId, {
        chapterId,
        moduleId,
        includeRecommendations: options.includeRecommendations,
        includeInsights: options.includeInsights
      });

      setState(prev => ({
        ...prev,
        detailedProgress,
        userProfile: detailedProgress.userProfile,
        loading: false
      }));

      return detailedProgress;
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to get detailed progress'
      }));
    }
  }, [userId, chapterId, moduleId]);

  // 追踪学习活动
  const trackActivity = useCallback((activity: Omit<LearningActivity, 'startTime'>) => {
    if (!behaviorTrackerRef.current) return;

    behaviorTrackerRef.current.trackLearningActivity(activity);
  }, []);

  // 追踪交互事件
  const trackInteraction = useCallback((event: Omit<UserInteractionEvent, 'timestamp'>) => {
    if (!behaviorTrackerRef.current) return;

    behaviorTrackerRef.current.trackInteraction(event);
  }, []);

  // 追踪代码执行
  const trackCodeExecution = useCallback((code: string, result: any, executionTime: number) => {
    if (!behaviorTrackerRef.current) return;

    behaviorTrackerRef.current.trackCodeExecution(code, result, executionTime);
  }, []);

  // 追踪测验提交
  const trackQuizSubmission = useCallback((answers: any[], score: number, timeSpent: number) => {
    if (!behaviorTrackerRef.current) return;

    behaviorTrackerRef.current.trackQuizSubmission(answers, score, timeSpent);
  }, []);

  // 追踪笔记创建
  const trackNoteCreation = useCallback((content: string, wordCount: number) => {
    if (!behaviorTrackerRef.current) return;

    behaviorTrackerRef.current.trackNoteCreation(content, wordCount);
  }, []);

  // 获取会话统计
  const getSessionStats = useCallback(() => {
    if (!behaviorTrackerRef.current) return null;

    return behaviorTrackerRef.current.getSessionStats();
  }, []);

  // 设置交互追踪
  const setupInteractionTracking = useCallback(() => {
    if (typeof window === 'undefined') return;

    // 鼠标点击
    const handleClick = (event: MouseEvent) => {
      trackInteraction({
        type: 'click',
        position: { x: event.clientX, y: event.clientY },
        elementId: (event.target as HTMLElement)?.id || undefined
      });
    };

    // 页面滚动
    let lastScrollTime = Date.now();
    const handleScroll = () => {
      const now = Date.now();
      if (now - lastScrollTime > 500) { // 防抖，500ms内只记录一次
        const scrollPercentage = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100;
        behaviorTrackerRef.current?.trackScrollBehavior(scrollPercentage, 'down');
        lastScrollTime = now;
      }
    };

    // 页面焦点变化
    const handleFocus = () => {
      behaviorTrackerRef.current?.trackFocusChange(true);
    };

    const handleBlur = () => {
      behaviorTrackerRef.current?.trackFocusChange(false);
    };

    // 键盘输入
    let keypressCount = 0;
    let keypressStartTime = Date.now();
    const handleKeypress = () => {
      keypressCount++;
      
      // 每100次按键或每10秒记录一次
      if (keypressCount >= 100 || Date.now() - keypressStartTime > 10000) {
        const timeSpent = (Date.now() - keypressStartTime) / 1000;
        const wpm = (keypressCount / 5) / (timeSpent / 60); // 假设平均5个字符一个单词
        
        behaviorTrackerRef.current?.trackTypingPattern(keypressCount, wpm, 95); // 假设95%准确率
        
        keypressCount = 0;
        keypressStartTime = Date.now();
      }
    };

    // 添加事件监听器
    window.addEventListener('click', handleClick);
    window.addEventListener('scroll', handleScroll);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('keypress', handleKeypress);

    // 保存清理函数
    const cleanup = () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('keypress', handleKeypress);
    };

    interactionListenersRef.current.push(cleanup);
  }, [trackInteraction]);

  // 开始定期进度更新
  const startProgressUpdates = useCallback(() => {
    if (updateTimerRef.current) {
      clearInterval(updateTimerRef.current);
    }

    updateTimerRef.current = setInterval(async () => {
      if (!state.isSessionActive || !state.sessionId) return;

      // 获取当前会话统计
      const stats = getSessionStats();
      if (stats) {
        setState(prev => ({
          ...prev,
          sessionStats: stats
        }));

        // 如果有活动，更新进度
        if (stats.totalInteractions > 0) {
          await updateProgress({
            timeSpent: 30 // 30秒间隔
          });
        }
      }
    }, updateInterval);
  }, [state.isSessionActive, state.sessionId, updateInterval, getSessionStats, updateProgress]);

  // 自动开始会话
  useEffect(() => {
    if (autoStart && userId && chapterId && moduleId && !state.isSessionActive) {
      startSession();
    }
  }, [autoStart, userId, chapterId, moduleId, state.isSessionActive, startSession]);

  // 页面卸载时自动结束会话
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (state.isSessionActive) {
        endSession();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
      };
    }
  }, [state.isSessionActive, endSession]);

  return {
    // 状态
    ...state,

    // 会话控制
    startSession,
    endSession,

    // 进度管理
    updateProgress,
    getDetailedProgress,

    // 活动追踪
    trackActivity,
    trackInteraction,
    trackCodeExecution,
    trackQuizSubmission,
    trackNoteCreation,

    // 统计信息
    getSessionStats,

    // 便捷方法
    isLoading: state.loading,
    hasError: !!state.error,
    isActive: state.isSessionActive,
    
    // 进度数据
    overallProgress: state.currentProgress?.overallProgress || 0,
    dimensionScores: state.currentProgress?.dimensionScores || { time: 0, interaction: 0, mastery: 0, quality: 0 },
    recommendations: state.currentProgress?.recommendations || [],
    insights: state.currentProgress?.insights || [],

    // 用户画像
    profile: state.userProfile,
    learningSpeed: state.userProfile?.learningSpeed || 'medium',
    preferredTime: state.userProfile?.preferredLearningTime || 'afternoon',
    attentionSpan: state.userProfile?.attentionSpan || 30
  };
};