/**
 * 智能学习进度计算引擎
 * 基于多维度评估模型的核心计算逻辑
 */

import {
  LearningSession,
  UserLearningProfile,
  ProgressWeights,
  DimensionScores,
  ProgressResult,
  ProgressCalculationConfig,
  DEFAULT_CALCULATION_CONFIG,
  RecommendationItem,
  LearningInsight,
  UserInteractionEvent,
  LearningActivity,
  ALGORITHM_VERSION
} from './types';

export class ProgressCalculationEngine {
  private config: ProgressCalculationConfig;

  constructor(config: Partial<ProgressCalculationConfig> = {}) {
    this.config = { ...DEFAULT_CALCULATION_CONFIG, ...config };
  }

  /**
   * 计算学习会话的综合进度
   */
  async calculateProgress(
    session: LearningSession,
    userProfile?: UserLearningProfile
  ): Promise<ProgressResult> {
    try {
      // 1. 计算各维度得分
      const dimensionScores = this.calculateDimensionScores(session);
      
      // 2. 应用个性化权重
      const weights = this.getPersonalizedWeights(userProfile);
      
      // 3. 计算综合进度
      const overallProgress = this.calculateOverallProgress(dimensionScores, weights);
      
      // 4. 计算置信度
      const confidence = this.calculateConfidence(session, dimensionScores);
      
      // 5. 生成推荐和洞察
      const recommendations = this.generateRecommendations(session, dimensionScores, userProfile);
      const insights = this.generateInsights(session, dimensionScores, userProfile);

      return {
        overallProgress,
        dimensionScores,
        confidence,
        calculatedAt: Date.now(),
        sessionId: session.sessionId,
        recommendations,
        insights
      };
    } catch (error) {
      throw new Error(`Progress calculation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * 计算各维度得分
   */
  private calculateDimensionScores(session: LearningSession): DimensionScores {
    return {
      time: this.calculateTimeScore(session),
      interaction: this.calculateInteractionScore(session),
      mastery: this.calculateMasteryScore(session),
      quality: this.calculateQualityScore(session)
    };
  }

  /**
   * 计算时间维度得分
   */
  private calculateTimeScore(session: LearningSession): number {
    const { totalActiveTime, totalIdleTime, startTime, endTime } = session;
    const { timeFactors } = this.config;
    
    if (!endTime) {
      // 会话未结束，基于当前活跃时间计算
      const currentActiveMinutes = totalActiveTime / 60;
      return Math.min(100, (currentActiveMinutes / timeFactors.idealSessionLength) * 100);
    }

    const totalSessionTime = endTime - startTime;
    const activeTimeRatio = totalActiveTime / totalSessionTime;
    const activeMinutes = totalActiveTime / 60;
    
    // 基础时间得分
    let timeScore = Math.min(100, (activeMinutes / timeFactors.idealSessionLength) * 100);
    
    // 活跃度调整
    const activityBonus = Math.min(20, activeTimeRatio * 100 * 0.2);
    timeScore += activityBonus;
    
    // 空闲时间惩罚
    const excessiveIdleRatio = Math.max(0, (totalIdleTime - timeFactors.idleTimeThreshold) / totalSessionTime);
    const idlePenalty = excessiveIdleRatio * 30;
    timeScore -= idlePenalty;
    
    // 学习连续性奖励
    const continuityBonus = this.calculateContinuityBonus(session);
    timeScore += continuityBonus;

    return Math.max(0, Math.min(100, Math.round(timeScore)));
  }

  /**
   * 计算交互维度得分
   */
  private calculateInteractionScore(session: LearningSession): number {
    const { interactions, learningActivities } = session;
    
    if (interactions.length === 0) return 0;

    // 交互类型权重
    const interactionWeights = {
      'click': 1,
      'scroll': 0.5,
      'keypress': 2,
      'focus': 1,
      'blur': 0.5,
      'code_run': 5,
      'quiz_submit': 8,
      'note_create': 10
    };

    // 计算交互质量得分
    let interactionQuality = 0;
    const interactionCounts: Record<string, number> = {};
    
    interactions.forEach(interaction => {
      const weight = interactionWeights[interaction.type] || 1;
      interactionQuality += weight;
      interactionCounts[interaction.type] = (interactionCounts[interaction.type] || 0) + 1;
    });

    // 交互多样性奖励
    const interactionTypes = Object.keys(interactionCounts);
    const diversityBonus = Math.min(20, interactionTypes.length * 3);
    
    // 高价值交互奖励
    const highValueInteractions = (interactionCounts['code_run'] || 0) + 
                                 (interactionCounts['quiz_submit'] || 0) + 
                                 (interactionCounts['note_create'] || 0);
    const highValueBonus = Math.min(30, highValueInteractions * 5);
    
    // 学习活动质量评估
    const activityQuality = this.calculateActivityQuality(learningActivities);
    
    // 综合交互得分
    const baseScore = Math.min(60, interactionQuality * 0.5);
    const totalScore = baseScore + diversityBonus + highValueBonus + activityQuality;

    return Math.max(0, Math.min(100, Math.round(totalScore)));
  }

  /**
   * 计算掌握维度得分
   */
  private calculateMasteryScore(session: LearningSession): number {
    const { learningActivities } = session;
    
    let totalMastery = 0;
    let weightedActivities = 0;
    
    const activityWeights = {
      'reading': 1,
      'coding': 3,
      'quiz': 4,
      'experiment': 3,
      'note_taking': 2
    };

    learningActivities.forEach(activity => {
      const weight = activityWeights[activity.type] || 1;
      const activityScore = activity.result?.score || activity.quality || 50;
      
      totalMastery += activityScore * weight;
      weightedActivities += weight;
    });

    if (weightedActivities === 0) return 0;
    
    const averageMastery = totalMastery / weightedActivities;
    
    // 完成度调整
    const completionRate = this.calculateCompletionRate(session);
    const completionAdjustment = completionRate * 0.3;
    
    const finalScore = averageMastery + completionAdjustment;
    
    return Math.max(0, Math.min(100, Math.round(finalScore)));
  }

  /**
   * 计算质量维度得分
   */
  private calculateQualityScore(session: LearningSession): number {
    const { interactions, learningActivities } = session;
    
    // 学习节奏质量评估
    const paceQuality = this.calculatePaceQuality(interactions);
    
    // 错误恢复能力评估
    const errorRecovery = this.calculateErrorRecoveryRate(learningActivities);
    
    // 深度学习指标评估
    const depthIndicators = this.calculateDepthIndicators(session);
    
    // 学习策略有效性评估
    const strategyEffectiveness = this.calculateStrategyEffectiveness(session);
    
    const qualityScore = (paceQuality * 0.3 + errorRecovery * 0.3 + depthIndicators * 0.2 + strategyEffectiveness * 0.2);
    
    return Math.max(0, Math.min(100, Math.round(qualityScore)));
  }

  /**
   * 计算综合进度
   */
  private calculateOverallProgress(scores: DimensionScores, weights: ProgressWeights): number {
    const weightSum = weights.timeWeight + weights.interactionWeight + weights.masteryWeight + weights.qualityWeight;
    
    const normalizedWeights = {
      time: weights.timeWeight / weightSum,
      interaction: weights.interactionWeight / weightSum,
      mastery: weights.masteryWeight / weightSum,
      quality: weights.qualityWeight / weightSum
    };

    const overallScore = (
      scores.time * normalizedWeights.time +
      scores.interaction * normalizedWeights.interaction +
      scores.mastery * normalizedWeights.mastery +
      scores.quality * normalizedWeights.quality
    );

    return Math.max(0, Math.min(100, Math.round(overallScore)));
  }

  /**
   * 获取个性化权重
   */
  private getPersonalizedWeights(userProfile?: UserLearningProfile): ProgressWeights {
    if (!userProfile || !this.config.personalizationEnabled) {
      return this.config.weights;
    }

    const baseWeights = { ...this.config.weights };
    
    // 根据学习速度调整权重
    switch (userProfile.learningSpeed) {
      case 'slow':
        baseWeights.timeWeight += 5;
        baseWeights.interactionWeight -= 3;
        baseWeights.masteryWeight -= 2;
        break;
      case 'fast':
        baseWeights.timeWeight -= 5;
        baseWeights.masteryWeight += 3;
        baseWeights.qualityWeight += 2;
        break;
    }

    // 根据交互风格调整权重
    switch (userProfile.interactionStyle) {
      case 'hands-on':
        baseWeights.interactionWeight += 5;
        baseWeights.timeWeight -= 3;
        baseWeights.qualityWeight -= 2;
        break;
      case 'theoretical':
        baseWeights.masteryWeight += 5;
        baseWeights.interactionWeight -= 3;
        baseWeights.timeWeight -= 2;
        break;
    }

    return baseWeights;
  }

  /**
   * 计算置信度
   */
  private calculateConfidence(session: LearningSession, scores: DimensionScores): number {
    // 数据完整性评估
    const dataCompleteness = this.assessDataCompleteness(session);
    
    // 得分一致性评估
    const scoreConsistency = this.assessScoreConsistency(scores);
    
    // 会话时长对置信度的影响
    const sessionDurationFactor = Math.min(1, session.totalActiveTime / 1800); // 30分钟为满分
    
    // 交互数量对置信度的影响
    const interactionFactor = Math.min(1, session.interactions.length / 50); // 50个交互为满分
    
    const confidence = (dataCompleteness + scoreConsistency + sessionDurationFactor + interactionFactor) / 4 * 100;
    
    return Math.max(0, Math.min(100, Math.round(confidence)));
  }

  // ================ 辅助方法 ================

  private calculateContinuityBonus(session: LearningSession): number {
    // 基于交互时间间隔计算学习连续性
    const intervals = [];
    for (let i = 1; i < session.interactions.length; i++) {
      intervals.push(session.interactions[i].timestamp - session.interactions[i-1].timestamp);
    }
    
    if (intervals.length === 0) return 0;
    
    const averageInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const consistentIntervals = intervals.filter(interval => Math.abs(interval - averageInterval) < averageInterval * 0.5);
    
    const continuityRatio = consistentIntervals.length / intervals.length;
    return continuityRatio * 15; // 最多15分奖励
  }

  private calculateActivityQuality(activities: LearningActivity[]): number {
    if (activities.length === 0) return 0;
    
    const qualitySum = activities.reduce((sum, activity) => sum + (activity.quality || 50), 0);
    return (qualitySum / activities.length) * 0.4; // 最多40分贡献
  }

  private calculateCompletionRate(session: LearningSession): number {
    // 基于学习活动的完成情况评估
    const completedActivities = session.learningActivities.filter(activity => activity.endTime).length;
    const totalActivities = session.learningActivities.length;
    
    if (totalActivities === 0) return 50; // 默认完成率
    
    return (completedActivities / totalActivities) * 100;
  }

  private calculatePaceQuality(interactions: UserInteractionEvent[]): number {
    if (interactions.length < 2) return 50;
    
    // 计算交互节奏的规律性
    const intervals = [];
    for (let i = 1; i < interactions.length; i++) {
      intervals.push(interactions[i].timestamp - interactions[i-1].timestamp);
    }
    
    const averageInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, interval) => sum + Math.pow(interval - averageInterval, 2), 0) / intervals.length;
    const standardDeviation = Math.sqrt(variance);
    
    // 节奏一致性得分（标准差越小，得分越高）
    const consistencyScore = Math.max(0, 100 - (standardDeviation / averageInterval) * 100);
    
    return Math.min(100, consistencyScore);
  }

  private calculateErrorRecoveryRate(activities: LearningActivity[]): number {
    const codingActivities = activities.filter(activity => activity.type === 'coding');
    
    if (codingActivities.length === 0) return 50; // 默认恢复率
    
    let totalAttempts = 0;
    let successfulRecoveries = 0;
    
    codingActivities.forEach(activity => {
      if (activity.result && activity.result.attempts) {
        totalAttempts += activity.result.attempts;
        if (activity.result.success) {
          successfulRecoveries += 1;
        }
      }
    });
    
    if (totalAttempts === 0) return 50;
    
    return (successfulRecoveries / totalAttempts) * 100;
  }

  private calculateDepthIndicators(session: LearningSession): number {
    // 深度学习指标：笔记数量、代码运行次数、问题提出等
    const noteCreations = session.interactions.filter(i => i.type === 'note_create').length;
    const codeRuns = session.interactions.filter(i => i.type === 'code_run').length;
    const longFocusPeriods = this.countLongFocusPeriods(session.interactions);
    
    const depthScore = (noteCreations * 10 + codeRuns * 5 + longFocusPeriods * 15);
    
    return Math.min(100, depthScore);
  }

  private calculateStrategyEffectiveness(session: LearningSession): number {
    // 评估学习策略的有效性：是否在合适的时间做合适的事
    const activities = session.learningActivities;
    
    if (activities.length < 2) return 50;
    
    // 检查学习活动的逻辑顺序
    let strategyScore = 50;
    
    // 理想顺序：阅读 -> 实践 -> 测试 -> 总结
    const activitySequence = activities.map(a => a.type);
    const hasGoodProgression = this.checkLearningProgression(activitySequence);
    
    if (hasGoodProgression) {
      strategyScore += 30;
    }
    
    // 检查时间分配合理性
    const timeAllocation = this.assessTimeAllocation(activities);
    strategyScore += timeAllocation * 20;
    
    return Math.min(100, strategyScore);
  }

  private countLongFocusPeriods(interactions: UserInteractionEvent[]): number {
    let longPeriods = 0;
    let currentFocusStart: number | null = null;
    
    interactions.forEach(interaction => {
      if (interaction.type === 'focus') {
        currentFocusStart = interaction.timestamp;
      } else if (interaction.type === 'blur' && currentFocusStart) {
        const focusDuration = interaction.timestamp - currentFocusStart;
        if (focusDuration > 300000) { // 5分钟以上
          longPeriods++;
        }
        currentFocusStart = null;
      }
    });
    
    return longPeriods;
  }

  private checkLearningProgression(sequence: string[]): boolean {
    // 简化的学习进程检查
    const idealPattern = ['reading', 'coding', 'quiz'];
    let patternIndex = 0;
    
    for (const activity of sequence) {
      if (activity === idealPattern[patternIndex]) {
        patternIndex++;
        if (patternIndex >= idealPattern.length) {
          return true;
        }
      }
    }
    
    return patternIndex >= 2; // 至少完成前两个阶段
  }

  private assessTimeAllocation(activities: LearningActivity[]): number {
    // 评估时间分配的合理性
    const totalTime = activities.reduce((sum, activity) => {
      if (activity.endTime) {
        return sum + (activity.endTime - activity.startTime);
      }
      return sum;
    }, 0);
    
    if (totalTime === 0) return 0;
    
    const typeDistribution: Record<string, number> = {};
    activities.forEach(activity => {
      if (activity.endTime) {
        const duration = activity.endTime - activity.startTime;
        typeDistribution[activity.type] = (typeDistribution[activity.type] || 0) + duration;
      }
    });
    
    // 理想时间分配：阅读40%，编程35%，测验20%，其他5%
    const idealDistribution = {
      reading: 0.4,
      coding: 0.35,
      quiz: 0.2,
      others: 0.05
    };
    
    let allocationScore = 0;
    Object.entries(typeDistribution).forEach(([type, time]) => {
      const actualRatio = time / totalTime;
      const idealRatio = idealDistribution[type as keyof typeof idealDistribution] || idealDistribution.others;
      const difference = Math.abs(actualRatio - idealRatio);
      allocationScore += Math.max(0, 1 - difference * 2); // 差异越小得分越高
    });
    
    return allocationScore / Object.keys(typeDistribution).length;
  }

  private assessDataCompleteness(session: LearningSession): number {
    let completeness = 0;
    
    // 必要字段检查
    if (session.sessionId) completeness += 0.2;
    if (session.startTime) completeness += 0.2;
    if (session.interactions.length > 0) completeness += 0.3;
    if (session.learningActivities.length > 0) completeness += 0.2;
    if (session.totalActiveTime > 0) completeness += 0.1;
    
    return completeness;
  }

  private assessScoreConsistency(scores: DimensionScores): number {
    const scoreValues = Object.values(scores);
    const average = scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length;
    const variance = scoreValues.reduce((sum, score) => sum + Math.pow(score - average, 2), 0) / scoreValues.length;
    
    // 方差越小，一致性越高
    const consistencyScore = Math.max(0, 1 - variance / 2500); // 2500是50^2，对应最大可能的方差
    
    return consistencyScore;
  }

  // ================ 推荐生成 ================

  private generateRecommendations(
    session: LearningSession,
    scores: DimensionScores,
    userProfile?: UserLearningProfile
  ): RecommendationItem[] {
    const recommendations: RecommendationItem[] = [];
    
    // 时间管理建议
    if (scores.time < 70) {
      recommendations.push(this.createTimeManagementRecommendation(session, scores.time));
    }
    
    // 交互改进建议
    if (scores.interaction < 70) {
      recommendations.push(this.createInteractionRecommendation(session, scores.interaction));
    }
    
    // 掌握度提升建议
    if (scores.mastery < 70) {
      recommendations.push(this.createMasteryRecommendation(session, scores.mastery));
    }
    
    // 质量改进建议
    if (scores.quality < 70) {
      recommendations.push(this.createQualityRecommendation(session, scores.quality));
    }
    
    return recommendations.slice(0, 3); // 最多返回3个推荐
  }

  private createTimeManagementRecommendation(session: LearningSession, timeScore: number): RecommendationItem {
    return {
      id: `time-mgmt-${session.sessionId}`,
      type: 'time_management',
      priority: timeScore < 50 ? 'high' : 'medium',
      title: '优化学习时间管理',
      description: '建议调整学习时间安排和专注度，提高学习效率',
      actionable: true,
      estimatedImpact: 85,
      implementation: {
        steps: [
          '设定明确的学习时间段（建议45分钟为一个周期）',
          '减少学习过程中的干扰和中断',
          '使用番茄工作法等时间管理技巧',
          '合理安排休息时间，避免疲劳学习'
        ],
        estimatedTime: 15,
        difficulty: 'easy'
      }
    };
  }

  private createInteractionRecommendation(session: LearningSession, interactionScore: number): RecommendationItem {
    return {
      id: `interaction-${session.sessionId}`,
      type: 'learning_method',
      priority: interactionScore < 40 ? 'high' : 'medium',
      title: '增强学习互动性',
      description: '通过更多实践操作和主动学习来提高学习效果',
      actionable: true,
      estimatedImpact: 78,
      implementation: {
        steps: [
          '主动做笔记和标记重点内容',
          '多运行和修改代码示例',
          '积极参与练习和测验',
          '尝试举一反三，扩展学习内容'
        ],
        estimatedTime: 10,
        difficulty: 'medium'
      }
    };
  }

  private createMasteryRecommendation(session: LearningSession, masteryScore: number): RecommendationItem {
    return {
      id: `mastery-${session.sessionId}`,
      type: 'content_path',
      priority: masteryScore < 40 ? 'high' : 'medium',
      title: '加强知识掌握',
      description: '建议回顾基础知识，通过更多练习来巩固理解',
      actionable: true,
      estimatedImpact: 90,
      implementation: {
        steps: [
          '回顾之前学习的相关章节',
          '完成更多相关的练习题',
          '尝试用自己的话解释概念',
          '寻找实际应用场景进行练习'
        ],
        estimatedTime: 30,
        difficulty: 'medium'
      }
    };
  }

  private createQualityRecommendation(session: LearningSession, qualityScore: number): RecommendationItem {
    return {
      id: `quality-${session.sessionId}`,
      type: 'learning_method',
      priority: qualityScore < 50 ? 'medium' : 'low',
      title: '提升学习质量',
      description: '建议调整学习策略，提高学习的深度和效果',
      actionable: true,
      estimatedImpact: 72,
      implementation: {
        steps: [
          '放慢学习节奏，确保理解每个概念',
          '建立知识之间的关联',
          '定期进行自我测试和总结',
          '寻求帮助解决疑难问题'
        ],
        estimatedTime: 20,
        difficulty: 'medium'
      }
    };
  }

  // ================ 洞察生成 ================

  private generateInsights(
    session: LearningSession,
    scores: DimensionScores,
    userProfile?: UserLearningProfile
  ): LearningInsight[] {
    const insights: LearningInsight[] = [];
    
    // 识别优势领域
    const highestScore = Math.max(...Object.values(scores));
    const highestDimension = Object.entries(scores).find(([_, score]) => score === highestScore)?.[0];
    
    if (highestScore > 80 && highestDimension) {
      insights.push({
        type: 'strength',
        category: highestDimension as any,
        title: '学习优势发现',
        description: `您在${this.getDimensionDisplayName(highestDimension)}方面表现优秀，得分${highestScore}分`,
        evidence: { dimension: highestDimension, score: highestScore }
      });
    }
    
    // 识别需要改进的领域
    const lowestScore = Math.min(...Object.values(scores));
    const lowestDimension = Object.entries(scores).find(([_, score]) => score === lowestScore)?.[0];
    
    if (lowestScore < 60 && lowestDimension) {
      insights.push({
        type: 'weakness',
        category: lowestDimension as any,
        title: '改进空间识别',
        description: `建议重点关注${this.getDimensionDisplayName(lowestDimension)}，当前得分${lowestScore}分`,
        evidence: { dimension: lowestDimension, score: lowestScore },
        severity: lowestScore < 40 ? 'high' : 'medium'
      });
    }
    
    // 学习趋势分析
    const overallProgress = this.calculateOverallProgress(scores, this.config.weights);
    if (overallProgress > 85) {
      insights.push({
        type: 'milestone',
        category: 'overall',
        title: '学习里程碑',
        description: `恭喜！您的学习进度已达到${overallProgress}分，表现优秀`,
        evidence: { overallProgress, scores },
        celebratory: true
      });
    }
    
    return insights;
  }

  private getDimensionDisplayName(dimension: string): string {
    const displayNames: Record<string, string> = {
      time: '时间管理',
      interaction: '学习互动',
      mastery: '知识掌握',
      quality: '学习质量'
    };
    return displayNames[dimension] || dimension;
  }
}