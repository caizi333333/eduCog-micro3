/**
 * 智能学习进度系统 - 核心类型定义
 * 基于多维度评估的新一代学习进度管理系统
 */

// ================ 基础数据类型 ================

export interface UserInteractionEvent {
  type: 'click' | 'scroll' | 'keypress' | 'focus' | 'blur' | 'code_run' | 'quiz_submit' | 'note_create';
  timestamp: number;
  elementId?: string;
  position?: { x: number; y: number };
  duration?: number;
  metadata?: Record<string, any>;
}

export interface LearningActivity {
  type: 'reading' | 'coding' | 'quiz' | 'experiment' | 'note_taking';
  startTime: number;
  endTime?: number;
  result?: any;
  quality?: number; // 0-100 质量评分
}

export interface LearningSession {
  sessionId: string;
  userId: string;
  chapterId: string;
  moduleId: string;
  startTime: number;
  endTime?: number;
  totalActiveTime: number; // 总活跃时间（秒）
  totalIdleTime: number;   // 总空闲时间（秒）
  interactions: UserInteractionEvent[];
  learningActivities: LearningActivity[];
  networkEvents?: NetworkEvent[]; // 网络状态变化
  deviceInfo?: DeviceInfo;
}

export interface NetworkEvent {
  type: 'online' | 'offline' | 'slow';
  timestamp: number;
  duration?: number;
}

export interface DeviceInfo {
  userAgent: string;
  screenSize: { width: number; height: number };
  timezone: string;
  language: string;
}

// ================ 用户画像类型 ================

export interface UserLearningProfile {
  userId: string;
  learningSpeed: 'slow' | 'medium' | 'fast';
  preferredLearningTime: 'morning' | 'afternoon' | 'evening' | 'night';
  interactionStyle: 'visual' | 'hands-on' | 'theoretical';
  attentionSpan: number; // 平均专注时长（分钟）
  strengthAreas: string[]; // 擅长领域
  weaknessAreas: string[]; // 薄弱环节
  learningConsistency: number; // 学习连续性评分 0-100
  profileMetadata: {
    lastProfileUpdate: number;
    dataPoints: number; // 用于生成画像的数据点数量
    confidenceLevel: number; // 画像置信度 0-100
  };
}

export interface LearningBehaviorPattern {
  userId: string;
  patterns: {
    dailyActiveHours: number[]; // 24小时活跃度分布
    weeklyConsistency: number; // 周学习一致性
    sessionLengthPreference: number; // 偏好会话时长（分钟）
    breakFrequency: number; // 休息频率（每小时休息次数）
    difficultyAdaptation: number; // 难度适应性评分
    errorRecoveryRate: number; // 错误恢复率
  };
  lastAnalyzed: number;
}

// ================ 进度评估类型 ================

export interface ProgressWeights {
  timeWeight: number;        // 时间维度权重 (35%)
  interactionWeight: number; // 交互维度权重 (30%)
  masteryWeight: number;     // 掌握维度权重 (25%)
  qualityWeight: number;     // 质量维度权重 (10%)
}

export interface DimensionScores {
  time: number;        // 时间维度得分 0-100
  interaction: number; // 交互维度得分 0-100
  mastery: number;     // 掌握维度得分 0-100
  quality: number;     // 质量维度得分 0-100
}

export interface ProgressResult {
  overallProgress: number; // 综合进度 0-100
  dimensionScores: DimensionScores;
  confidence: number; // 评估置信度 0-100
  calculatedAt: number;
  sessionId: string;
  recommendations: RecommendationItem[];
  insights: LearningInsight[];
}

// ================ 推荐系统类型 ================

export interface RecommendationItem {
  id: string;
  type: 'time_management' | 'content_path' | 'learning_method' | 'difficulty_adjustment';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  actionable: boolean;
  estimatedImpact: number; // 预期影响度 0-100
  implementation: {
    steps: string[];
    estimatedTime: number; // 分钟
    difficulty: 'easy' | 'medium' | 'hard';
  };
  expiresAt?: number; // 推荐过期时间
}

export interface LearningInsight {
  type: 'strength' | 'weakness' | 'trend' | 'milestone' | 'warning';
  category: 'time' | 'interaction' | 'mastery' | 'quality' | 'overall';
  title: string;
  description: string;
  evidence: any; // 支撑数据
  severity?: 'low' | 'medium' | 'high'; // 对于warning类型
  celebratory?: boolean; // 对于milestone类型
}

// ================ 算法配置类型 ================

export interface ProgressCalculationConfig {
  weights: ProgressWeights;
  personalizationEnabled: boolean;
  adaptiveWeighting: boolean; // 是否启用自适应权重调整
  qualityThresholds: {
    excellent: number; // >= 90
    good: number;      // >= 75
    fair: number;      // >= 60
    poor: number;      // < 60
  };
  timeFactors: {
    minimumActiveTime: number; // 最低活跃时间（秒）
    idealSessionLength: number; // 理想会话时长（分钟）
    idleTimeThreshold: number; // 空闲时间阈值（秒）
  };
}

// ================ 数据存储类型 ================

export interface BehaviorTrackingRecord {
  id: string;
  userId: string;
  sessionId: string;
  chapterId?: string;
  eventType: string;
  eventData: any;
  timestamp: number;
  processingStatus: 'pending' | 'processed' | 'error';
  createdAt: number;
}

export interface ProgressCalculationRecord {
  id: string;
  userId: string;
  sessionId: string;
  chapterId: string;
  moduleId: string;
  calculationVersion: string; // 算法版本
  progressData: ProgressResult;
  rawMetrics: any; // 原始计算指标
  calculatedAt: number;
  isLatest: boolean;
}

export interface UserLearningStats {
  userId: string;
  totalSessions: number;
  totalActiveTime: number; // 总活跃时间（秒）
  averageSessionLength: number; // 平均会话时长（分钟）
  totalInteractions: number;
  averageProgress: number;
  consistencyScore: number;
  lastActiveAt: number;
  streakDays: number;
  updatedAt: number;
}

// ================ API 接口类型 ================

export interface TrackBehaviorRequest {
  sessionId: string;
  events: UserInteractionEvent[];
  sessionMetadata?: {
    deviceInfo?: DeviceInfo;
    networkStatus?: 'online' | 'offline' | 'slow';
  };
}

export interface TrackBehaviorResponse {
  success: boolean;
  message: string;
  processedCount: number;
  sessionStatus: 'active' | 'completed';
}

export interface DetailedProgressRequest {
  userId: string;
  chapterId?: string;
  moduleId?: string;
  timeRange?: {
    start: number;
    end: number;
  };
  includeRecommendations?: boolean;
  includeInsights?: boolean;
}

export interface DetailedProgressResponse {
  overallProgress: number;
  dimensionScores: DimensionScores;
  recentSessions: LearningSessionSummary[];
  recommendations: RecommendationItem[];
  insights: LearningInsight[];
  userProfile: UserLearningProfile;
  trendAnalysis: ProgressTrendAnalysis;
}

export interface LearningSessionSummary {
  sessionId: string;
  chapterId: string;
  moduleId: string;
  startTime: number;
  duration: number; // 分钟
  progress: number;
  quality: number;
  keyActivities: string[];
}

export interface ProgressTrendAnalysis {
  trend: 'improving' | 'stable' | 'declining';
  trendStrength: number; // 0-100
  recentChange: number; // 最近变化百分比
  projectedCompletion?: {
    estimatedDate: number;
    confidence: number;
  };
}

// ================ 个性化配置类型 ================

export interface PersonalizationSettings {
  userId: string;
  customWeights?: Partial<ProgressWeights>;
  difficultyPreference: 'adaptive' | 'challenging' | 'comfortable';
  feedbackFrequency: 'immediate' | 'periodic' | 'milestone';
  recommendationTypes: RecommendationItem['type'][];
  privacySettings: {
    shareAnalytics: boolean;
    detailedTracking: boolean;
    behaviorAnalysis: boolean;
  };
  notificationPreferences: {
    progressUpdates: boolean;
    achievements: boolean;
    recommendations: boolean;
    insights: boolean;
  };
}

// ================ 错误和状态类型 ================

export interface ProgressSystemErrorData {
  code: 'INVALID_SESSION' | 'CALCULATION_FAILED' | 'PROFILE_NOT_FOUND' | 'INSUFFICIENT_DATA';
  message: string;
  details?: any;
  timestamp: number;
  recoverable: boolean;
}

export class ProgressSystemError extends Error {
  public code: ProgressSystemErrorData['code'];
  public details?: any;
  public timestamp: number;
  public recoverable: boolean;

  constructor(data: ProgressSystemErrorData) {
    super(data.message);
    this.name = 'ProgressSystemError';
    this.code = data.code;
    this.details = data.details;
    this.timestamp = data.timestamp;
    this.recoverable = data.recoverable;
  }
}

export interface SystemStatus {
  isHealthy: boolean;
  lastHealthCheck: number;
  components: {
    dataCollection: 'healthy' | 'degraded' | 'offline';
    progressCalculation: 'healthy' | 'degraded' | 'offline';
    recommendations: 'healthy' | 'degraded' | 'offline';
    profileAnalysis: 'healthy' | 'degraded' | 'offline';
  };
  metrics: {
    averageCalculationTime: number; // ms
    successRate: number; // 0-100
    errorRate: number; // 0-100
  };
}

// ================ 常量类型 ================

export const DEFAULT_PROGRESS_WEIGHTS: ProgressWeights = {
  timeWeight: 35,
  interactionWeight: 30,
  masteryWeight: 25,
  qualityWeight: 10,
};

export const DEFAULT_CALCULATION_CONFIG: ProgressCalculationConfig = {
  weights: DEFAULT_PROGRESS_WEIGHTS,
  personalizationEnabled: true,
  adaptiveWeighting: true,
  qualityThresholds: {
    excellent: 90,
    good: 75,
    fair: 60,
    poor: 0,
  },
  timeFactors: {
    minimumActiveTime: 300, // 5分钟
    idealSessionLength: 45, // 45分钟
    idleTimeThreshold: 30,  // 30秒
  },
};

export const ALGORITHM_VERSION = '2.0.0';