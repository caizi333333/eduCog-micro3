/**
 * 智能学习进度管理器
 * 统一管理学习进度计算、行为追踪和用户画像分析
 */

import {
  LearningSession,
  UserLearningProfile,
  ProgressResult,
  BehaviorTrackingRecord,
  ProgressCalculationRecord,
  UserLearningStats,
  DetailedProgressResponse,
  PersonalizationSettings,
  ProgressSystemError,
  SystemStatus,
  LearningBehaviorPattern,
  DEFAULT_CALCULATION_CONFIG,
  ALGORITHM_VERSION
} from './types';

import { ProgressCalculationEngine } from './progress-calculation-engine';
import { BehaviorTrackingService } from './behavior-tracking-service';

export class ProgressManager {
  private calculationEngine: ProgressCalculationEngine;
  private trackingService: BehaviorTrackingService;
  private userProfiles: Map<string, UserLearningProfile> = new Map();
  private sessionCache: Map<string, LearningSession> = new Map();
  private systemStatus: SystemStatus;

  constructor() {
    this.calculationEngine = new ProgressCalculationEngine();
    this.trackingService = new BehaviorTrackingService();
    this.systemStatus = this.initializeSystemStatus();

    // 定期清理缓存和更新系统状态
    this.startMaintenanceTasks();
  }

  /**
   * 开始新的学习会话
   */
  async startLearningSession(sessionData: {
    userId: string;
    chapterId: string;
    moduleId: string;
    pathId?: string;
  }): Promise<string> {
    try {
      // 获取用户画像
      const userProfile = await this.getUserProfile(sessionData.userId);
      
      // 获取设备信息
      const deviceInfo = this.getDeviceInfo();
      
      // 启动行为追踪
      const sessionId = this.trackingService.startSession({
        userId: sessionData.userId,
        chapterId: sessionData.chapterId,
        moduleId: sessionData.moduleId,
        deviceInfo
      });

      // 创建会话记录
      const session: LearningSession = {
        sessionId,
        userId: sessionData.userId,
        chapterId: sessionData.chapterId,
        moduleId: sessionData.moduleId,
        startTime: Date.now(),
        totalActiveTime: 0,
        totalIdleTime: 0,
        interactions: [],
        learningActivities: [],
        deviceInfo
      };

      this.sessionCache.set(sessionId, session);

      // 记录会话开始到数据库
      await this.saveSessionStart(session);

      return sessionId;
    } catch (error) {
      throw new ProgressSystemError({
        code: 'INVALID_SESSION',
        message: `Failed to start learning session: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: Date.now(),
        recoverable: true
      });
    }
  }

  /**
   * 更新学习进度
   */
  async updateProgress(
    sessionId: string,
    updates: {
      interactions?: number;
      timeSpent?: number;
      activities?: Array<{
        type: string;
        result?: any;
        quality?: number;
      }>;
    }
  ): Promise<ProgressResult> {
    try {
      const session = this.sessionCache.get(sessionId);
      if (!session) {
        throw new Error(`Session ${sessionId} not found`);
      }

      // 更新会话数据
      if (updates.timeSpent) {
        session.totalActiveTime += updates.timeSpent;
      }

      if (updates.activities) {
        updates.activities.forEach(activity => {
          this.trackingService.trackLearningActivity({
            type: activity.type as any,
            result: activity.result,
            quality: activity.quality
          });
        });
      }

      // 获取当前会话状态
      const currentSession = this.trackingService.getCurrentSession();
      if (currentSession) {
        Object.assign(session, currentSession);
      }

      // 获取用户画像
      const userProfile = await this.getUserProfile(session.userId);

      // 计算进度
      const progressResult = await this.calculationEngine.calculateProgress(session, userProfile);

      // 保存计算结果
      await this.saveProgressCalculation(session, progressResult);

      // 更新用户统计数据
      await this.updateUserStats(session.userId, session, progressResult);

      // 检查是否需要更新用户画像
      if (this.shouldUpdateProfile(session.userId, session)) {
        await this.updateUserProfile(session.userId, session);
      }

      return progressResult;
    } catch (error) {
      throw new ProgressSystemError({
        code: 'CALCULATION_FAILED',
        message: `Failed to update progress: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: Date.now(),
        recoverable: true
      });
    }
  }

  /**
   * 结束学习会话
   */
  async endLearningSession(sessionId: string): Promise<ProgressResult> {
    try {
      const session = this.sessionCache.get(sessionId);
      if (!session) {
        throw new Error(`Session ${sessionId} not found`);
      }

      // 结束行为追踪
      await this.trackingService.endSession();

      // 更新会话结束时间
      session.endTime = Date.now();

      // 最终进度计算
      const userProfile = await this.getUserProfile(session.userId);
      const finalProgress = await this.calculationEngine.calculateProgress(session, userProfile);

      // 保存最终结果
      await this.saveSessionEnd(session, finalProgress);

      // 清理缓存
      this.sessionCache.delete(sessionId);

      return finalProgress;
    } catch (error) {
      throw new ProgressSystemError({
        code: 'INVALID_SESSION',
        message: `Failed to end learning session: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: Date.now(),
        recoverable: true
      });
    }
  }

  /**
   * 获取详细学习进度
   */
  async getDetailedProgress(
    userId: string,
    options: {
      chapterId?: string;
      moduleId?: string;
      timeRange?: { start: number; end: number };
      includeRecommendations?: boolean;
      includeInsights?: boolean;
    } = {}
  ): Promise<DetailedProgressResponse> {
    try {
      const userProfile = await this.getUserProfile(userId);
      const userStats = await this.getUserStats(userId);
      const behaviorPattern = await this.getUserBehaviorPattern(userId);

      // 获取最近的学习会话
      const recentSessions = await this.getRecentSessions(userId, options);

      // 计算整体进度趋势
      const trendAnalysis = await this.calculateProgressTrend(userId, recentSessions);

      // 获取最新的进度结果
      let latestProgress: ProgressResult | null = null;
      if (recentSessions.length > 0) {
        const latestSession = recentSessions[0];
        latestProgress = await this.calculationEngine.calculateProgress(latestSession, userProfile);
      }

      const response: DetailedProgressResponse = {
        overallProgress: latestProgress?.overallProgress || 0,
        dimensionScores: latestProgress?.dimensionScores || { time: 0, interaction: 0, mastery: 0, quality: 0 },
        recentSessions: recentSessions.map(session => ({
          sessionId: session.sessionId,
          chapterId: session.chapterId,
          moduleId: session.moduleId,
          startTime: session.startTime,
          duration: session.endTime ? (session.endTime - session.startTime) / 60000 : 0,
          progress: 0, // 需要从数据库获取
          quality: 0,  // 需要从数据库获取
          keyActivities: session.learningActivities.map(a => a.type)
        })),
        recommendations: options.includeRecommendations ? (latestProgress?.recommendations || []) : [],
        insights: options.includeInsights ? (latestProgress?.insights || []) : [],
        userProfile,
        trendAnalysis
      };

      return response;
    } catch (error) {
      throw new ProgressSystemError({
        code: 'CALCULATION_FAILED',
        message: `Failed to get detailed progress: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: Date.now(),
        recoverable: true
      });
    }
  }

  /**
   * 获取用户学习画像
   */
  async getUserProfile(userId: string): Promise<UserLearningProfile> {
    // 先检查缓存
    if (this.userProfiles.has(userId)) {
      const cachedProfile = this.userProfiles.get(userId)!;
      
      // 检查缓存是否过期（24小时）
      const cacheAge = Date.now() - cachedProfile.profileMetadata.lastProfileUpdate;
      if (cacheAge < 24 * 60 * 60 * 1000) {
        return cachedProfile;
      }
    }

    try {
      // 从数据库获取用户画像
      const profile = await this.loadUserProfileFromDatabase(userId);
      
      if (profile) {
        this.userProfiles.set(userId, profile);
        return profile;
      }

      // 创建默认画像
      const defaultProfile = await this.createDefaultUserProfile(userId);
      this.userProfiles.set(userId, defaultProfile);
      
      return defaultProfile;
    } catch (error) {
      throw new ProgressSystemError({
        code: 'PROFILE_NOT_FOUND',
        message: `Failed to get user profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: Date.now(),
        recoverable: true
      });
    }
  }

  /**
   * 更新用户个性化设置
   */
  async updatePersonalizationSettings(
    userId: string,
    settings: Partial<PersonalizationSettings>
  ): Promise<void> {
    try {
      await this.savePersonalizationSettings(userId, settings);
      
      // 重新配置计算引擎
      if (settings.customWeights) {
        const config = {
          ...DEFAULT_CALCULATION_CONFIG,
          weights: { ...DEFAULT_CALCULATION_CONFIG.weights, ...settings.customWeights }
        };
        this.calculationEngine = new ProgressCalculationEngine(config);
      }

      // 清除用户画像缓存，强制重新加载
      this.userProfiles.delete(userId);
    } catch (error) {
      throw new ProgressSystemError({
        code: 'CALCULATION_FAILED',
        message: `Failed to update personalization settings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: Date.now(),
        recoverable: true
      });
    }
  }

  /**
   * 获取系统健康状态
   */
  getSystemStatus(): SystemStatus {
    this.updateSystemStatus();
    return this.systemStatus;
  }

  // ================ 私有方法 ================

  private initializeSystemStatus(): SystemStatus {
    return {
      isHealthy: true,
      lastHealthCheck: Date.now(),
      components: {
        dataCollection: 'healthy',
        progressCalculation: 'healthy',
        recommendations: 'healthy',
        profileAnalysis: 'healthy'
      },
      metrics: {
        averageCalculationTime: 0,
        successRate: 100,
        errorRate: 0
      }
    };
  }

  private startMaintenanceTasks(): void {
    // 每小时清理过期缓存
    setInterval(() => {
      this.cleanupExpiredCache();
    }, 60 * 60 * 1000);

    // 每10分钟更新系统状态
    setInterval(() => {
      this.updateSystemStatus();
    }, 10 * 60 * 1000);

    // 每天更新用户画像
    setInterval(() => {
      this.batchUpdateUserProfiles();
    }, 24 * 60 * 60 * 1000);
  }

  private cleanupExpiredCache(): void {
    const now = Date.now();
    const maxAge = 2 * 60 * 60 * 1000; // 2小时

    // 清理会话缓存
    for (const [sessionId, session] of this.sessionCache.entries()) {
      if (now - session.startTime > maxAge) {
        this.sessionCache.delete(sessionId);
      }
    }

    // 清理用户画像缓存
    for (const [userId, profile] of this.userProfiles.entries()) {
      if (now - profile.profileMetadata.lastProfileUpdate > 24 * 60 * 60 * 1000) {
        this.userProfiles.delete(userId);
      }
    }
  }

  private updateSystemStatus(): void {
    const now = Date.now();
    
    // 检查各组件状态
    this.systemStatus.components.dataCollection = this.checkDataCollectionHealth();
    this.systemStatus.components.progressCalculation = this.checkProgressCalculationHealth();
    this.systemStatus.components.recommendations = this.checkRecommendationsHealth();
    this.systemStatus.components.profileAnalysis = this.checkProfileAnalysisHealth();

    // 更新整体健康状态
    const unhealthyComponents = Object.values(this.systemStatus.components)
      .filter(status => status !== 'healthy').length;
    
    this.systemStatus.isHealthy = unhealthyComponents === 0;
    this.systemStatus.lastHealthCheck = now;

    // 更新指标（这里应该从实际监控数据获取）
    this.systemStatus.metrics = {
      averageCalculationTime: 150, // ms
      successRate: 98.5,
      errorRate: 1.5
    };
  }

  private checkDataCollectionHealth(): 'healthy' | 'degraded' | 'offline' {
    // 检查行为追踪服务状态
    try {
      const stats = this.trackingService.getSessionStats();
      return stats ? 'healthy' : 'degraded';
    } catch {
      return 'offline';
    }
  }

  private checkProgressCalculationHealth(): 'healthy' | 'degraded' | 'offline' {
    // 检查进度计算引擎状态
    return this.calculationEngine ? 'healthy' : 'offline';
  }

  private checkRecommendationsHealth(): 'healthy' | 'degraded' | 'offline' {
    // 检查推荐系统状态
    return 'healthy'; // 简化实现
  }

  private checkProfileAnalysisHealth(): 'healthy' | 'degraded' | 'offline' {
    // 检查用户画像分析状态
    return this.userProfiles.size > 0 ? 'healthy' : 'degraded';
  }

  private async batchUpdateUserProfiles(): Promise<void> {
    // 批量更新用户画像（后台任务）
    const userIds = Array.from(this.userProfiles.keys());
    
    for (const userId of userIds) {
      try {
        await this.refreshUserProfile(userId);
      } catch (error) {
        console.error(`Failed to update profile for user ${userId}:`, error);
      }
    }
  }

  private getDeviceInfo(): any {
    if (typeof window !== 'undefined') {
      return {
        userAgent: navigator.userAgent,
        screenSize: {
          width: window.screen.width,
          height: window.screen.height
        },
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: navigator.language
      };
    }
    return null;
  }

  private shouldUpdateProfile(userId: string, session: LearningSession): boolean {
    const profile = this.userProfiles.get(userId);
    if (!profile) return true;

    // 如果会话时间超过30分钟，或者交互超过100次，考虑更新画像
    const significantSession = (
      session.totalActiveTime > 30 * 60 || // 30分钟
      session.interactions.length > 100
    );

    // 如果画像超过7天没更新，也考虑更新
    const profileAge = Date.now() - profile.profileMetadata.lastProfileUpdate;
    const profileOld = profileAge > 7 * 24 * 60 * 60 * 1000; // 7天

    return significantSession || profileOld;
  }

  // ================ 数据库操作方法 ================
  
  private async saveSessionStart(session: LearningSession): Promise<void> {
    // 保存会话开始到数据库
    // 实际实现需要连接到数据库
  }

  private async saveProgressCalculation(
    session: LearningSession,
    result: ProgressResult
  ): Promise<void> {
    // 保存进度计算结果到数据库
  }

  private async saveSessionEnd(
    session: LearningSession,
    finalProgress: ProgressResult
  ): Promise<void> {
    // 保存会话结束和最终结果到数据库
  }

  private async updateUserStats(
    userId: string,
    session: LearningSession,
    progress: ProgressResult
  ): Promise<void> {
    // 更新用户统计数据
  }

  private async updateUserProfile(userId: string, session: LearningSession): Promise<void> {
    // 基于最新会话数据更新用户画像
    const newProfile = await this.analyzeUserBehavior(userId, session);
    this.userProfiles.set(userId, newProfile);
    await this.saveUserProfileToDatabase(newProfile);
  }

  private async loadUserProfileFromDatabase(userId: string): Promise<UserLearningProfile | null> {
    // 从数据库加载用户画像
    return null; // 简化实现
  }

  private async saveUserProfileToDatabase(profile: UserLearningProfile): Promise<void> {
    // 保存用户画像到数据库
  }

  private async savePersonalizationSettings(
    userId: string,
    settings: Partial<PersonalizationSettings>
  ): Promise<void> {
    // 保存个性化设置到数据库
  }

  private async createDefaultUserProfile(userId: string): Promise<UserLearningProfile> {
    return {
      userId,
      learningSpeed: 'medium',
      preferredLearningTime: 'afternoon',
      interactionStyle: 'hands-on',
      attentionSpan: 30,
      strengthAreas: [],
      weaknessAreas: [],
      learningConsistency: 50,
      profileMetadata: {
        lastProfileUpdate: Date.now(),
        dataPoints: 0,
        confidenceLevel: 0
      }
    };
  }

  private async analyzeUserBehavior(
    userId: string,
    session: LearningSession
  ): Promise<UserLearningProfile> {
    // 分析用户行为并更新画像
    const existingProfile = this.userProfiles.get(userId) || await this.createDefaultUserProfile(userId);
    
    // 分析学习速度
    const sessionDuration = session.endTime ? (session.endTime - session.startTime) / 60000 : 0;
    const interactionsPerMinute = sessionDuration > 0 ? session.interactions.length / sessionDuration : 0;
    
    if (interactionsPerMinute > 5) {
      existingProfile.learningSpeed = 'fast';
    } else if (interactionsPerMinute < 2) {
      existingProfile.learningSpeed = 'slow';
    }

    // 分析专注时长
    const focusPeriods = this.analyzeFocusPeriods(session.interactions);
    existingProfile.attentionSpan = Math.round(focusPeriods.averageLength / 60); // 转换为分钟

    // 更新元数据
    existingProfile.profileMetadata.lastProfileUpdate = Date.now();
    existingProfile.profileMetadata.dataPoints += 1;
    existingProfile.profileMetadata.confidenceLevel = Math.min(100, existingProfile.profileMetadata.dataPoints * 10);

    return existingProfile;
  }

  private analyzeFocusPeriods(interactions: any[]): { averageLength: number; count: number } {
    // 分析专注时间段
    let totalFocusTime = 0;
    let focusPeriods = 0;
    let currentFocusStart: number | null = null;

    interactions.forEach(interaction => {
      if (interaction.type === 'focus') {
        currentFocusStart = interaction.timestamp;
      } else if (interaction.type === 'blur' && currentFocusStart) {
        totalFocusTime += interaction.timestamp - currentFocusStart;
        focusPeriods += 1;
        currentFocusStart = null;
      }
    });

    return {
      averageLength: focusPeriods > 0 ? totalFocusTime / focusPeriods / 1000 : 0, // 秒
      count: focusPeriods
    };
  }

  private async getUserStats(userId: string): Promise<UserLearningStats> {
    // 从数据库获取用户统计数据
    return {
      userId,
      totalSessions: 0,
      totalActiveTime: 0,
      averageSessionLength: 0,
      totalInteractions: 0,
      averageProgress: 0,
      consistencyScore: 0,
      lastActiveAt: Date.now(),
      streakDays: 0,
      updatedAt: Date.now()
    };
  }

  private async getUserBehaviorPattern(userId: string): Promise<LearningBehaviorPattern> {
    // 分析用户行为模式
    return {
      userId,
      patterns: {
        dailyActiveHours: new Array(24).fill(0),
        weeklyConsistency: 0,
        sessionLengthPreference: 45,
        breakFrequency: 2,
        difficultyAdaptation: 50,
        errorRecoveryRate: 70
      },
      lastAnalyzed: Date.now()
    };
  }

  private async getRecentSessions(
    userId: string,
    options: any
  ): Promise<LearningSession[]> {
    // 从数据库获取最近的学习会话
    return [];
  }

  private async calculateProgressTrend(
    userId: string,
    sessions: LearningSession[]
  ): Promise<any> {
    // 计算进度趋势
    return {
      trend: 'stable' as const,
      trendStrength: 50,
      recentChange: 0,
      projectedCompletion: null
    };
  }

  private async refreshUserProfile(userId: string): Promise<void> {
    // 刷新用户画像
    const recentSessions = await this.getRecentSessions(userId, {
      timeRange: {
        start: Date.now() - 7 * 24 * 60 * 60 * 1000, // 最近7天
        end: Date.now()
      }
    });

    if (recentSessions.length > 0) {
      // 基于最近会话重新分析用户画像
      const latestSession = recentSessions[0];
      await this.updateUserProfile(userId, latestSession);
    }
  }
}