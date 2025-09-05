/**
 * 详细学习进度查询API接口
 * 提供用户的详细学习进度、推荐和洞察信息
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  DetailedProgressRequest,
  DetailedProgressResponse,
  ProgressResult,
  UserLearningProfile,
  LearningSessionSummary,
  RecommendationItem,
  LearningInsight
} from '@/lib/learning-progress-v2/types';

export const maxDuration = 25;

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // 验证用户身份
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '未授权访问' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyToken(token);
    
    if (!payload?.userId) {
      return NextResponse.json(
        { error: '无效的令牌' },
        { status: 401 }
      );
    }

    // 解析查询参数
    const { searchParams } = new URL(request.url);
    const chapterId = searchParams.get('chapterId');
    const moduleId = searchParams.get('moduleId');
    const timeRangeStart = searchParams.get('timeRangeStart');
    const timeRangeEnd = searchParams.get('timeRangeEnd');
    const includeRecommendations = searchParams.get('includeRecommendations') === 'true';
    const includeInsights = searchParams.get('includeInsights') === 'true';

    // 构建时间范围过滤条件
    let timeRange: { start: number; end: number } | undefined;
    if (timeRangeStart && timeRangeEnd) {
      timeRange = {
        start: parseInt(timeRangeStart),
        end: parseInt(timeRangeEnd)
      };
    }

    // 并行获取各种数据
    const [
      userProfile,
      recentSessions,
      latestProgress,
      userStats,
      behaviorPatterns
    ] = await Promise.all([
      getUserProfile(payload.userId),
      getRecentSessions(payload.userId, { chapterId, moduleId, timeRange }),
      getLatestProgress(payload.userId, { chapterId, moduleId }),
      getUserStatistics(payload.userId),
      getUserBehaviorPatterns(payload.userId)
    ]);

    // 计算趋势分析
    const trendAnalysis = calculateProgressTrend(recentSessions, userStats);

    // 生成推荐和洞察
    let recommendations: RecommendationItem[] = [];
    let insights: LearningInsight[] = [];

    if (includeRecommendations && latestProgress) {
      recommendations = await generateRecommendations(payload.userId, latestProgress, userProfile, behaviorPatterns);
    }

    if (includeInsights && latestProgress) {
      insights = await generateInsights(payload.userId, latestProgress, recentSessions, trendAnalysis);
    }

    // 构建响应
    const response: DetailedProgressResponse = {
      overallProgress: latestProgress?.overallProgress || 0,
      dimensionScores: latestProgress?.dimensionScores || {
        time: 0,
        interaction: 0,
        mastery: 0,
        quality: 0
      },
      recentSessions: recentSessions.map(session => ({
        sessionId: session.sessionId,
        chapterId: session.chapterId,
        moduleId: session.moduleId,
        startTime: session.startTime,
        duration: session.endTime ? (session.endTime - session.startTime) / 60000 : 0,
        progress: session.progress || 0,
        quality: session.quality || 0,
        keyActivities: session.keyActivities || []
      })),
      recommendations,
      insights,
      userProfile: userProfile || createDefaultProfile(payload.userId),
      trendAnalysis
    };

    const executionTime = Date.now() - startTime;

    return NextResponse.json(response, {
      status: 200,
      headers: {
        'X-Processing-Time': executionTime.toString(),
        'X-Data-Sources': '5',
        'Cache-Control': 'private, max-age=60' // 缓存1分钟
      }
    });

  } catch (error) {
    console.error('详细进度查询API错误:', error);
    
    const executionTime = Date.now() - startTime;
    
    return NextResponse.json(
      {
        error: '获取详细进度失败',
        message: error instanceof Error ? error.message : '未知错误'
      },
      { 
        status: 500,
        headers: {
          'X-Processing-Time': executionTime.toString()
        }
      }
    );
  }
}

/**
 * 获取用户学习画像
 */
async function getUserProfile(userId: string): Promise<UserLearningProfile | null> {
  try {
    const profile = await prisma.userLearningProfile.findUnique({
      where: { userId }
    });

    if (!profile) return null;

    return {
      userId: profile.userId,
      learningSpeed: profile.learningSpeed as any,
      preferredLearningTime: profile.preferredLearningTime as any,
      interactionStyle: profile.interactionStyle as any,
      attentionSpan: profile.averageAttentionSpan || 30,
      strengthAreas: JSON.parse(profile.strengthAreas || '[]'),
      weaknessAreas: JSON.parse(profile.weaknessAreas || '[]'),
      learningConsistency: profile.learningConsistencyScore || 50,
      profileMetadata: {
        lastProfileUpdate: profile.lastUpdated.getTime(),
        dataPoints: profile.profileData ? Object.keys(JSON.parse(profile.profileData)).length : 0,
        confidenceLevel: 85 // 简化实现
      }
    };
  } catch (error) {
    console.error('获取用户画像失败:', error);
    return null;
  }
}

/**
 * 获取最近的学习会话
 */
async function getRecentSessions(
  userId: string,
  filters: {
    chapterId?: string | null;
    moduleId?: string | null;
    timeRange?: { start: number; end: number };
  }
): Promise<Array<{
  sessionId: string;
  chapterId: string;
  moduleId: string;
  startTime: number;
  endTime?: number;
  progress?: number;
  quality?: number;
  keyActivities?: string[];
}>> {
  try {
    const whereConditions: any = { userId };
    
    if (filters.chapterId) {
      whereConditions.chapterId = filters.chapterId;
    }
    
    if (filters.moduleId) {
      whereConditions.moduleId = filters.moduleId;
    }

    if (filters.timeRange) {
      whereConditions.startTime = {
        gte: new Date(filters.timeRange.start),
        lte: new Date(filters.timeRange.end)
      };
    }

    const sessions = await prisma.learningSession.findMany({
      where: whereConditions,
      orderBy: {
        startTime: 'desc'
      },
      take: 20, // 最多返回20个会话
      select: {
        sessionId: true,
        chapterId: true,
        moduleId: true,
        startTime: true,
        endTime: true,
        progressScore: true,
        qualityScore: true,
        sessionData: true
      }
    });

    return sessions.map(session => ({
      sessionId: session.sessionId,
      chapterId: session.chapterId || '',
      moduleId: session.moduleId,
      startTime: session.startTime.getTime(),
      endTime: session.endTime?.getTime(),
      progress: session.progressScore || 0,
      quality: session.qualityScore || 0,
      keyActivities: session.sessionData ? 
        JSON.parse(session.sessionData).keyActivities || [] : []
    }));
  } catch (error) {
    console.error('获取最近会话失败:', error);
    return [];
  }
}

/**
 * 获取最新进度计算结果
 */
async function getLatestProgress(
  userId: string,
  filters: { chapterId?: string | null; moduleId?: string | null }
): Promise<ProgressResult | null> {
  try {
    const whereConditions: any = { userId, isLatest: true };
    
    if (filters.chapterId) {
      whereConditions.chapterId = filters.chapterId;
    }
    
    if (filters.moduleId) {
      whereConditions.moduleId = filters.moduleId;
    }

    const progressRecord = await prisma.progressCalculationRecord.findFirst({
      where: whereConditions,
      orderBy: {
        calculatedAt: 'desc'
      }
    });

    if (!progressRecord) return null;

    const progressData = JSON.parse(progressRecord.progressData);
    return {
      overallProgress: progressData.overallProgress,
      dimensionScores: progressData.dimensionScores,
      confidence: progressData.confidence,
      calculatedAt: progressRecord.calculatedAt.getTime(),
      sessionId: progressRecord.sessionId,
      recommendations: progressData.recommendations || [],
      insights: progressData.insights || []
    };
  } catch (error) {
    console.error('获取最新进度失败:', error);
    return null;
  }
}

/**
 * 获取用户统计数据
 */
async function getUserStatistics(userId: string): Promise<any> {
  try {
    const [sessionStats, behaviorStats, progressStats] = await Promise.all([
      // 会话统计
      prisma.learningSession.aggregate({
        where: { userId },
        _count: { _all: true },
        _avg: { progressScore: true, qualityScore: true, totalActiveTime: true }
      }),
      
      // 行为统计
      prisma.userBehaviorTracking.aggregate({
        where: { userId },
        _count: { _all: true }
      }),

      // 进度统计
      prisma.progressCalculationRecord.aggregate({
        where: { userId },
        _count: { _all: true }
      })
    ]);

    return {
      totalSessions: sessionStats._count._all,
      averageProgress: sessionStats._avg.progressScore || 0,
      averageQuality: sessionStats._avg.qualityScore || 0,
      averageActiveTime: sessionStats._avg.totalActiveTime || 0,
      totalInteractions: behaviorStats._count._all,
      totalCalculations: progressStats._count._all
    };
  } catch (error) {
    console.error('获取用户统计失败:', error);
    return {};
  }
}

/**
 * 获取用户行为模式
 */
async function getUserBehaviorPatterns(userId: string): Promise<any> {
  try {
    // 获取最近30天的行为数据
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const behaviorData = await prisma.userBehaviorTracking.findMany({
      where: {
        userId,
        createdAt: {
          gte: thirtyDaysAgo
        }
      },
      orderBy: {
        timestamp: 'asc'
      }
    });

    // 分析行为模式
    const patterns = {
      dailyActiveHours: new Array(24).fill(0),
      weeklyConsistency: 0,
      sessionLengthPreference: 45,
      breakFrequency: 2,
      difficultyAdaptation: 50,
      errorRecoveryRate: 70
    };

    // 分析每小时活跃度
    behaviorData.forEach(record => {
      const hour = new Date(Number(record.timestamp)).getHours();
      patterns.dailyActiveHours[hour]++;
    });

    // 计算周学习一致性
    const dailyActivities = new Map<string, number>();
    behaviorData.forEach(record => {
      const day = new Date(Number(record.timestamp)).toDateString();
      dailyActivities.set(day, (dailyActivities.get(day) || 0) + 1);
    });

    const activeDays = dailyActivities.size;
    const totalDays = 30;
    patterns.weeklyConsistency = (activeDays / totalDays) * 100;

    return {
      userId,
      patterns,
      lastAnalyzed: Date.now()
    };
  } catch (error) {
    console.error('获取行为模式失败:', error);
    return null;
  }
}

/**
 * 计算进度趋势
 */
function calculateProgressTrend(sessions: any[], stats: any): any {
  if (sessions.length < 2) {
    return {
      trend: 'stable' as const,
      trendStrength: 0,
      recentChange: 0,
      projectedCompletion: null
    };
  }

  // 计算最近5个会话的进度变化
  const recentSessions = sessions.slice(0, 5);
  const progressValues = recentSessions
    .map(s => s.progress || 0)
    .filter(p => p > 0);

  if (progressValues.length < 2) {
    return {
      trend: 'stable' as const,
      trendStrength: 0,
      recentChange: 0,
      projectedCompletion: null
    };
  }

  // 简单的线性趋势分析
  const firstProgress = progressValues[progressValues.length - 1];
  const lastProgress = progressValues[0];
  const change = lastProgress - firstProgress;
  const changePercentage = (change / firstProgress) * 100;

  let trend: 'improving' | 'stable' | 'declining';
  if (Math.abs(changePercentage) < 5) {
    trend = 'stable';
  } else if (changePercentage > 0) {
    trend = 'improving';
  } else {
    trend = 'declining';
  }

  return {
    trend,
    trendStrength: Math.min(100, Math.abs(changePercentage)),
    recentChange: changePercentage,
    projectedCompletion: null // 复杂的预测逻辑可以后续添加
  };
}

/**
 * 生成推荐
 */
async function generateRecommendations(
  userId: string,
  progress: ProgressResult,
  profile: UserLearningProfile | null,
  patterns: any
): Promise<RecommendationItem[]> {
  const recommendations: RecommendationItem[] = [];

  // 基于维度得分生成推荐
  const { dimensionScores } = progress;

  if (dimensionScores.time < 70) {
    recommendations.push({
      id: `time-${userId}-${Date.now()}`,
      type: 'time_management',
      priority: 'high',
      title: '优化时间管理',
      description: '您的学习时间效率有提升空间，建议调整学习节奏',
      actionable: true,
      estimatedImpact: 85,
      implementation: {
        steps: [
          '制定每日学习计划',
          '使用番茄工作法',
          '减少学习中断',
          '设定明确的学习目标'
        ],
        estimatedTime: 15,
        difficulty: 'easy'
      }
    });
  }

  if (dimensionScores.interaction < 70) {
    recommendations.push({
      id: `interaction-${userId}-${Date.now()}`,
      type: 'learning_method',
      priority: 'medium',
      title: '增加学习互动',
      description: '建议多进行实践操作和主动学习',
      actionable: true,
      estimatedImpact: 78,
      implementation: {
        steps: [
          '多做练习题',
          '主动做笔记',
          '尝试代码修改',
          '参与讨论交流'
        ],
        estimatedTime: 20,
        difficulty: 'medium'
      }
    });
  }

  return recommendations.slice(0, 3); // 最多返回3个推荐
}

/**
 * 生成洞察
 */
async function generateInsights(
  userId: string,
  progress: ProgressResult,
  sessions: any[],
  trend: any
): Promise<LearningInsight[]> {
  const insights: LearningInsight[] = [];

  // 进度里程碑洞察
  if (progress.overallProgress > 80) {
    insights.push({
      type: 'milestone',
      category: 'overall',
      title: '学习里程碑',
      description: `恭喜！您的学习进度已达到${progress.overallProgress}%`,
      evidence: { progress: progress.overallProgress },
      celebratory: true
    });
  }

  // 趋势洞察
  if (trend.trend === 'improving' && trend.trendStrength > 10) {
    insights.push({
      type: 'trend',
      category: 'overall',
      title: '进步明显',
      description: `您的学习进度呈上升趋势，提升了${trend.recentChange.toFixed(1)}%`,
      evidence: { trend: trend.trend, change: trend.recentChange }
    });
  }

  // 学习习惯洞察
  if (sessions.length > 5) {
    const averageSessionLength = sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / sessions.length;
    if (averageSessionLength > 60) {
      insights.push({
        type: 'strength',
        category: 'time',
        title: '学习持久力强',
        description: `您的平均学习时长为${averageSessionLength.toFixed(0)}分钟，专注力很好`,
        evidence: { averageSessionLength }
      });
    }
  }

  return insights;
}

/**
 * 创建默认用户画像
 */
function createDefaultProfile(userId: string): UserLearningProfile {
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