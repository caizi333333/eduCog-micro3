/**
 * 用户行为追踪服务
 * 负责收集、处理和存储用户学习行为数据
 */

import {
  UserInteractionEvent,
  LearningActivity,
  LearningSession,
  BehaviorTrackingRecord,
  TrackBehaviorRequest,
  TrackBehaviorResponse,
  DeviceInfo,
  NetworkEvent
} from './types';

export class BehaviorTrackingService {
  private eventQueue: UserInteractionEvent[] = [];
  private currentSession: Partial<LearningSession> | null = null;
  private flushInterval: number = 5000; // 5秒批量提交
  private maxQueueSize: number = 50;
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(options: {
    flushInterval?: number;
    maxQueueSize?: number;
  } = {}) {
    this.flushInterval = options.flushInterval || 5000;
    this.maxQueueSize = options.maxQueueSize || 50;
    
    // 监听页面关闭事件，确保数据不丢失
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.forceFlush();
      });
      
      // 监听页面可见性变化
      document.addEventListener('visibilitychange', () => {
        this.handleVisibilityChange();
      });
    }
  }

  /**
   * 开始新的学习会话
   */
  startSession(sessionData: {
    userId: string;
    chapterId: string;
    moduleId: string;
    deviceInfo?: DeviceInfo;
  }): string {
    const sessionId = this.generateSessionId();
    
    this.currentSession = {
      sessionId,
      userId: sessionData.userId,
      chapterId: sessionData.chapterId,
      moduleId: sessionData.moduleId,
      startTime: Date.now(),
      totalActiveTime: 0,
      totalIdleTime: 0,
      interactions: [],
      learningActivities: [],
      deviceInfo: sessionData.deviceInfo
    };

    // 记录会话开始事件
    this.trackInteraction({
      type: 'focus',
      timestamp: Date.now(),
      elementId: 'session_start',
      metadata: { 
        action: 'session_start',
        chapterId: sessionData.chapterId,
        moduleId: sessionData.moduleId
      }
    });

    return sessionId;
  }

  /**
   * 结束当前学习会话
   */
  endSession(): Promise<void> {
    if (!this.currentSession) {
      throw new Error('No active session to end');
    }

    this.currentSession.endTime = Date.now();
    
    // 记录会话结束事件
    this.trackInteraction({
      type: 'blur',
      timestamp: Date.now(),
      elementId: 'session_end',
      metadata: { 
        action: 'session_end',
        sessionDuration: this.currentSession.endTime - this.currentSession.startTime!
      }
    });

    return this.forceFlush();
  }

  /**
   * 追踪用户交互事件
   */
  trackInteraction(event: Omit<UserInteractionEvent, 'timestamp'>): void {
    const fullEvent: UserInteractionEvent = {
      ...event,
      timestamp: event.timestamp || Date.now()
    };

    this.eventQueue.push(fullEvent);
    
    // 更新当前会话
    if (this.currentSession) {
      this.currentSession.interactions = this.currentSession.interactions || [];
      this.currentSession.interactions.push(fullEvent);
      
      // 更新活跃时间统计
      this.updateActiveTime(fullEvent);
    }

    // 检查是否需要刷新队列
    if (this.eventQueue.length >= this.maxQueueSize) {
      this.flush();
    } else if (!this.flushTimer) {
      this.scheduleFlush();
    }
  }

  /**
   * 追踪学习活动
   */
  trackLearningActivity(activity: Omit<LearningActivity, 'startTime'>): void {
    const fullActivity: LearningActivity = {
      ...activity,
      startTime: Date.now()
    };

    if (this.currentSession) {
      this.currentSession.learningActivities = this.currentSession.learningActivities || [];
      this.currentSession.learningActivities.push(fullActivity);
    }

    // 将学习活动作为特殊交互事件记录
    this.trackInteraction({
      type: 'click', // 使用点击类型作为通用标识
      elementId: `activity_${activity.type}`,
      metadata: {
        activityType: activity.type,
        activityData: activity
      }
    });
  }

  /**
   * 完成学习活动
   */
  completeActivity(activityType: LearningActivity['type'], result?: any, quality?: number): void {
    if (!this.currentSession?.learningActivities) return;

    // 找到最近的未完成活动
    const activity = this.currentSession.learningActivities
      .filter(a => a.type === activityType && !a.endTime)
      .pop();

    if (activity) {
      activity.endTime = Date.now();
      activity.result = result;
      activity.quality = quality;

      // 记录活动完成事件
      this.trackInteraction({
        type: 'click',
        elementId: `activity_complete_${activityType}`,
        metadata: {
          activityType,
          result,
          quality,
          duration: activity.endTime - activity.startTime
        }
      });
    }
  }

  /**
   * 追踪网络状态变化
   */
  trackNetworkEvent(event: NetworkEvent): void {
    if (this.currentSession) {
      this.currentSession.networkEvents = this.currentSession.networkEvents || [];
      this.currentSession.networkEvents.push(event);
    }

    this.trackInteraction({
      type: 'blur', // 网络问题可能影响专注度
      elementId: 'network_status',
      metadata: {
        networkEvent: event
      }
    });
  }

  /**
   * 获取当前会话状态
   */
  getCurrentSession(): Partial<LearningSession> | null {
    return this.currentSession;
  }

  /**
   * 获取会话统计信息
   */
  getSessionStats(): {
    totalInteractions: number;
    activeTime: number;
    idleTime: number;
    activitiesCount: number;
  } | null {
    if (!this.currentSession) return null;

    return {
      totalInteractions: this.currentSession.interactions?.length || 0,
      activeTime: this.currentSession.totalActiveTime || 0,
      idleTime: this.currentSession.totalIdleTime || 0,
      activitiesCount: this.currentSession.learningActivities?.length || 0
    };
  }

  // ================ 私有方法 ================

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private updateActiveTime(event: UserInteractionEvent): void {
    if (!this.currentSession) return;

    const now = event.timestamp;
    const lastInteractionTime = this.getLastInteractionTime();
    
    if (lastInteractionTime) {
      const timeDiff = now - lastInteractionTime;
      
      // 如果时间差小于30秒，认为是活跃时间
      if (timeDiff < 30000) {
        this.currentSession.totalActiveTime = (this.currentSession.totalActiveTime || 0) + timeDiff;
      } else {
        // 超过30秒认为是空闲时间
        this.currentSession.totalIdleTime = (this.currentSession.totalIdleTime || 0) + timeDiff;
      }
    }
  }

  private getLastInteractionTime(): number | null {
    if (!this.currentSession?.interactions || this.currentSession.interactions.length < 2) {
      return this.currentSession?.startTime || null;
    }
    
    const interactions = this.currentSession.interactions;
    return interactions[interactions.length - 2].timestamp;
  }

  private handleVisibilityChange(): void {
    if (!this.currentSession) return;

    if (document.hidden) {
      // 页面隐藏，记录失焦事件
      this.trackInteraction({
        type: 'blur',
        elementId: 'page_visibility',
        metadata: { reason: 'page_hidden' }
      });
    } else {
      // 页面显示，记录聚焦事件
      this.trackInteraction({
        type: 'focus',
        elementId: 'page_visibility',
        metadata: { reason: 'page_visible' }
      });
    }
  }

  private scheduleFlush(): void {
    if (this.flushTimer) return;
    
    this.flushTimer = setTimeout(() => {
      this.flush();
    }, this.flushInterval);
  }

  private async flush(): Promise<void> {
    if (this.eventQueue.length === 0) return;

    const events = [...this.eventQueue];
    this.eventQueue = [];

    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    try {
      await this.submitBehaviorData(events);
    } catch (error) {
      console.error('Failed to submit behavior data:', error);
      // 重新加入队列进行重试
      this.eventQueue.unshift(...events);
    }
  }

  private async forceFlush(): Promise<void> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    
    await this.flush();
  }

  private async submitBehaviorData(events: UserInteractionEvent[]): Promise<void> {
    if (!this.currentSession) return;

    const request: TrackBehaviorRequest = {
      sessionId: this.currentSession.sessionId!,
      events,
      sessionMetadata: {
        deviceInfo: this.currentSession.deviceInfo,
        networkStatus: this.getNetworkStatus()
      }
    };

    const response = await fetch('/api/learning-progress/track-behavior', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getAuthToken()}`
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to submit behavior data: ${error}`);
    }

    const result: TrackBehaviorResponse = await response.json();
    
    if (!result.success) {
      throw new Error(`Behavior tracking failed: ${result.message}`);
    }
  }

  private getNetworkStatus(): 'online' | 'offline' | 'slow' {
    if (typeof navigator !== 'undefined') {
      if (!navigator.onLine) return 'offline';
      
      // 检查连接速度（如果支持）
      const connection = (navigator as any).connection;
      if (connection && connection.effectiveType) {
        if (connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g') {
          return 'slow';
        }
      }
    }
    
    return 'online';
  }

  private getAuthToken(): string {
    // 从localStorage或其他地方获取认证令牌
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token') || '';
    }
    return '';
  }

  // ================ 高级追踪方法 ================

  /**
   * 追踪代码运行事件
   */
  trackCodeExecution(code: string, result: any, executionTime: number): void {
    this.trackInteraction({
      type: 'code_run',
      elementId: 'code_editor',
      duration: executionTime,
      metadata: {
        codeLength: code.length,
        hasError: !!result.error,
        executionTime,
        result: result.success ? 'success' : 'error'
      }
    });

    this.trackLearningActivity({
      type: 'coding',
      result: {
        success: !result.error,
        error: result.error,
        executionTime
      },
      quality: result.error ? 30 : 90
    });
  }

  /**
   * 追踪测验提交
   */
  trackQuizSubmission(answers: any[], score: number, timeSpent: number): void {
    this.trackInteraction({
      type: 'quiz_submit',
      elementId: 'quiz_form',
      duration: timeSpent,
      metadata: {
        questionsCount: answers.length,
        score,
        timeSpent
      }
    });

    this.trackLearningActivity({
      type: 'quiz',
      result: {
        score,
        answers: answers.length,
        timeSpent
      },
      quality: score
    });

    // 完成测验活动
    this.completeActivity('quiz', { score, timeSpent }, score);
  }

  /**
   * 追踪笔记创建
   */
  trackNoteCreation(content: string, wordCount: number): void {
    this.trackInteraction({
      type: 'note_create',
      elementId: 'note_editor',
      metadata: {
        contentLength: content.length,
        wordCount,
        hasFormatting: content.includes('**') || content.includes('*')
      }
    });

    this.trackLearningActivity({
      type: 'note_taking',
      result: {
        wordCount,
        contentLength: content.length
      },
      quality: Math.min(100, wordCount * 5) // 简单的质量评估
    });
  }

  /**
   * 追踪页面滚动
   */
  trackScrollBehavior(scrollPercentage: number, direction: 'up' | 'down'): void {
    this.trackInteraction({
      type: 'scroll',
      position: { x: 0, y: scrollPercentage },
      metadata: {
        scrollPercentage,
        direction,
        timestamp: Date.now()
      }
    });
  }

  /**
   * 追踪专注度变化
   */
  trackFocusChange(focused: boolean, element?: string): void {
    this.trackInteraction({
      type: focused ? 'focus' : 'blur',
      elementId: element || 'page',
      metadata: {
        focusState: focused,
        element
      }
    });
  }

  /**
   * 批量追踪鼠标点击模式
   */
  trackClickPattern(clicks: Array<{x: number, y: number, timestamp: number, elementId?: string}>): void {
    clicks.forEach(click => {
      this.trackInteraction({
        type: 'click',
        position: { x: click.x, y: click.y },
        timestamp: click.timestamp,
        elementId: click.elementId,
        metadata: {
          clickPattern: true
        }
      });
    });
  }

  /**
   * 追踪键盘输入模式
   */
  trackTypingPattern(keystrokes: number, wpm: number, accuracy: number): void {
    this.trackInteraction({
      type: 'keypress',
      elementId: 'keyboard_input',
      metadata: {
        keystrokes,
        wordsPerMinute: wpm,
        accuracy,
        inputType: 'typing_pattern'
      }
    });
  }
}