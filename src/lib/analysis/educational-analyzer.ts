/**
 * 教学功能分析器 - 核心功能模块分析系统
 * 分析课程内容管理系统、知识图谱可视化实现、学习路径和进度追踪机制
 */

import { CourseData } from '@/types/course';
import { ChapterMetadata } from '@/data/course-chapters-optimized';

export interface CourseContentAnalysis {
  totalChapters: number;
  structuredDataComplexity: number;
  contentTypes: {
    concepts: number;
    skills: number;
    projects: number;
    theory: number;
    practice: number;
  };
  interactiveElements: {
    keywordLinks: number;
    enrichmentCards: number;
    codeSnippets: number;
    miniProjects: number;
  };
  learningObjectives: {
    knowledge: number;
    skills: number;
    ideology: number;
  };
  estimatedLearningTime: number;
  contentQualityScore: number;
}

export interface KnowledgeGraphAnalysis {
  nodeCount: number;
  connectionDensity: number;
  visualizationComplexity: number;
  interactivityFeatures: {
    searchCapability: boolean;
    filteringOptions: number;
    viewModes: number;
    personalizedRecommendations: boolean;
  };
  learningPathIntegration: {
    pathCount: number;
    adaptiveRouting: boolean;
    progressTracking: boolean;
  };
  userExperienceScore: number;
}

export interface LearningProgressAnalysis {
  trackingMechanisms: {
    sessionManagement: boolean;
    behaviorTracking: boolean;
    interactionLogging: boolean;
    progressPersistence: boolean;
  };
  analyticsCapabilities: {
    realTimeUpdates: boolean;
    detailedInsights: boolean;
    performanceMetrics: boolean;
    adaptiveRecommendations: boolean;
  };
  userProfileFeatures: {
    learningStyleAdaptation: boolean;
    personalizedPaths: boolean;
    weaknessIdentification: boolean;
    strengthReinforcement: boolean;
  };
  systemSophistication: number;
}

export interface EducationalSystemAnalysis {
  courseContent: CourseContentAnalysis;
  knowledgeGraph: KnowledgeGraphAnalysis;
  learningProgress: LearningProgressAnalysis;
  overallEducationalValue: number;
  innovationScore: number;
  scalabilityScore: number;
  recommendations: string[];
}

export class EducationalAnalyzer {
  /**
   * 分析课程内容管理系统
   */
  public analyzeCourseContent(courseData: CourseData): CourseContentAnalysis {
    const totalChapters = courseData.length;
    
    // 分析内容类型分布
    const contentTypes = {
      concepts: 0,
      skills: 0,
      projects: 0,
      theory: 0,
      practice: 0
    };

    // 分析交互元素
    const interactiveElements = {
      keywordLinks: 0,
      enrichmentCards: 0,
      codeSnippets: 0,
      miniProjects: 0
    };

    // 分析学习目标
    const learningObjectives = {
      knowledge: 0,
      skills: 0,
      ideology: 0
    };

    let totalEstimatedTime = 0;

    courseData.forEach(chapter => {
      // 分析学习目标
      if (chapter.goals) {
        learningObjectives.knowledge += chapter.goals.knowledge?.length || 0;
        learningObjectives.skills += chapter.goals.skills?.length || 0;
        learningObjectives.ideology += chapter.goals.ideology ? 1 : 0;
      }

      // 估算学习时间（从estimatedTime字符串中提取数字）
      const timeMatch = chapter.estimatedTime?.match(/(\d+)/);
      if (timeMatch) {
        totalEstimatedTime += parseInt(timeMatch[1]);
      }

      // 分析内容中的交互元素（通过内容字符串分析）
      const contentStr = chapter.content?.toString() || '';
      
      // 统计KeywordLink组件
      const keywordLinkMatches = contentStr.match(/<KeywordLink/g);
      interactiveElements.keywordLinks += keywordLinkMatches?.length || 0;

      // 统计EnrichmentCard组件
      const enrichmentCardMatches = contentStr.match(/<EnrichmentCard/g);
      interactiveElements.enrichmentCards += enrichmentCardMatches?.length || 0;

      // 统计代码片段
      const codeSnippetMatches = contentStr.match(/<code|```/g);
      interactiveElements.codeSnippets += codeSnippetMatches?.length || 0;

      // 统计Mini-Project
      const miniProjectMatches = contentStr.match(/Mini-Project|项目构想/g);
      interactiveElements.miniProjects += miniProjectMatches?.length || 0;

      // 根据内容特征分类
      if (contentStr.includes('概念') || contentStr.includes('定义') || contentStr.includes('理解')) {
        contentTypes.concepts++;
      }
      if (contentStr.includes('编程') || contentStr.includes('代码') || contentStr.includes('实现')) {
        contentTypes.skills++;
      }
      if (contentStr.includes('项目') || contentStr.includes('应用') || contentStr.includes('实践')) {
        contentTypes.projects++;
      }
      if (contentStr.includes('原理') || contentStr.includes('架构') || contentStr.includes('结构')) {
        contentTypes.theory++;
      }
      if (contentStr.includes('操作') || contentStr.includes('控制') || contentStr.includes('配置')) {
        contentTypes.practice++;
      }
    });

    // 计算结构化数据复杂度
    const structuredDataComplexity = this.calculateStructuredComplexity(courseData);

    // 计算内容质量分数
    const contentQualityScore = this.calculateContentQuality(
      interactiveElements,
      learningObjectives,
      totalChapters
    );

    return {
      totalChapters,
      structuredDataComplexity,
      contentTypes,
      interactiveElements,
      learningObjectives,
      estimatedLearningTime: totalEstimatedTime,
      contentQualityScore
    };
  }

  /**
   * 分析知识图谱可视化实现
   */
  public analyzeKnowledgeGraph(): KnowledgeGraphAnalysis {
    // 基于EnhancedKnowledgeGraph组件的分析
    const nodeCount = 8; // 从代码中观察到的知识节点数量
    const connectionDensity = this.calculateConnectionDensity(nodeCount);
    
    const interactivityFeatures = {
      searchCapability: true, // 有搜索功能
      filteringOptions: 3, // 类型、难度、全部
      viewModes: 3, // graph, list, path
      personalizedRecommendations: true // 有AI推荐功能
    };

    const learningPathIntegration = {
      pathCount: 3, // 从代码中看到3条学习路径
      adaptiveRouting: true, // 有自适应路径
      progressTracking: true // 有进度追踪
    };

    const visualizationComplexity = this.calculateVisualizationComplexity(
      interactivityFeatures,
      learningPathIntegration
    );

    const userExperienceScore = this.calculateUXScore(
      interactivityFeatures,
      visualizationComplexity
    );

    return {
      nodeCount,
      connectionDensity,
      visualizationComplexity,
      interactivityFeatures,
      learningPathIntegration,
      userExperienceScore
    };
  }

  /**
   * 分析学习路径和进度追踪机制
   */
  public analyzeLearningProgress(): LearningProgressAnalysis {
    const trackingMechanisms = {
      sessionManagement: true, // useProgressManagerV2有会话管理
      behaviorTracking: true, // 有行为追踪服务
      interactionLogging: true, // 有交互日志
      progressPersistence: true // 有进度持久化
    };

    const analyticsCapabilities = {
      realTimeUpdates: true, // 有实时更新
      detailedInsights: true, // 有详细洞察
      performanceMetrics: true, // 有性能指标
      adaptiveRecommendations: true // 有自适应推荐
    };

    const userProfileFeatures = {
      learningStyleAdaptation: true, // 有学习风格适应
      personalizedPaths: true, // 有个性化路径
      weaknessIdentification: true, // 有弱点识别
      strengthReinforcement: true // 有优势强化
    };

    const systemSophistication = this.calculateSystemSophistication(
      trackingMechanisms,
      analyticsCapabilities,
      userProfileFeatures
    );

    return {
      trackingMechanisms,
      analyticsCapabilities,
      userProfileFeatures,
      systemSophistication
    };
  }

  /**
   * 综合分析教学功能系统
   */
  public analyzeEducationalSystem(courseData: CourseData): EducationalSystemAnalysis {
    const courseContent = this.analyzeCourseContent(courseData);
    const knowledgeGraph = this.analyzeKnowledgeGraph();
    const learningProgress = this.analyzeLearningProgress();

    const overallEducationalValue = this.calculateOverallValue(
      courseContent,
      knowledgeGraph,
      learningProgress
    );

    const innovationScore = this.calculateInnovationScore(
      knowledgeGraph,
      learningProgress
    );

    const scalabilityScore = this.calculateScalabilityScore(
      courseContent,
      knowledgeGraph
    );

    const recommendations = this.generateRecommendations(
      courseContent,
      knowledgeGraph,
      learningProgress
    );

    return {
      courseContent,
      knowledgeGraph,
      learningProgress,
      overallEducationalValue,
      innovationScore,
      scalabilityScore,
      recommendations
    };
  }

  /**
   * 计算结构化数据复杂度
   */
  private calculateStructuredComplexity(courseData: CourseData): number {
    let complexity = 0;
    
    courseData.forEach(chapter => {
      // 基础结构分数
      complexity += 10;
      
      // 学习目标复杂度
      if (chapter.goals) {
        complexity += (chapter.goals.knowledge?.length || 0) * 2;
        complexity += (chapter.goals.skills?.length || 0) * 3;
        complexity += chapter.goals.ideology ? 5 : 0;
      }
      
      // 内容复杂度
      const contentStr = chapter.content?.toString() || '';
      complexity += Math.min(contentStr.length / 1000, 20); // 内容长度影响
      
      // 高亮和重点复杂度
      if (chapter.highlights) {
        complexity += (chapter.highlights.keyPoints?.length || 0) * 2;
        complexity += (chapter.highlights.difficultPoints?.length || 0) * 3;
        complexity += (chapter.highlights.commonMistakes?.length || 0) * 2;
        complexity += (chapter.highlights.examPoints?.length || 0) * 2;
      }
    });

    return Math.round(complexity);
  }

  /**
   * 计算内容质量分数
   */
  private calculateContentQuality(
    interactiveElements: any,
    learningObjectives: any,
    totalChapters: number
  ): number {
    let score = 0;
    
    // 交互元素分数 (40%)
    const interactiveScore = (
      interactiveElements.keywordLinks * 2 +
      interactiveElements.enrichmentCards * 5 +
      interactiveElements.codeSnippets * 3 +
      interactiveElements.miniProjects * 8
    ) / totalChapters;
    
    score += Math.min(interactiveScore, 40);
    
    // 学习目标完整性 (30%)
    const objectiveScore = (
      learningObjectives.knowledge * 2 +
      learningObjectives.skills * 3 +
      learningObjectives.ideology * 5
    ) / totalChapters;
    
    score += Math.min(objectiveScore, 30);
    
    // 结构化程度 (30%)
    const structureScore = totalChapters >= 5 ? 30 : (totalChapters / 5) * 30;
    score += structureScore;
    
    return Math.round(Math.min(score, 100));
  }

  /**
   * 计算连接密度
   */
  private calculateConnectionDensity(nodeCount: number): number {
    // 假设每个节点平均连接2-3个其他节点
    const averageConnections = 2.5;
    const maxPossibleConnections = nodeCount * (nodeCount - 1) / 2;
    const actualConnections = nodeCount * averageConnections / 2;
    
    return Math.round((actualConnections / maxPossibleConnections) * 100);
  }

  /**
   * 计算可视化复杂度
   */
  private calculateVisualizationComplexity(
    interactivityFeatures: any,
    learningPathIntegration: any
  ): number {
    let complexity = 0;
    
    // 交互功能复杂度
    complexity += interactivityFeatures.searchCapability ? 15 : 0;
    complexity += interactivityFeatures.filteringOptions * 5;
    complexity += interactivityFeatures.viewModes * 10;
    complexity += interactivityFeatures.personalizedRecommendations ? 20 : 0;
    
    // 学习路径集成复杂度
    complexity += learningPathIntegration.pathCount * 5;
    complexity += learningPathIntegration.adaptiveRouting ? 15 : 0;
    complexity += learningPathIntegration.progressTracking ? 10 : 0;
    
    return Math.min(complexity, 100);
  }

  /**
   * 计算用户体验分数
   */
  private calculateUXScore(interactivityFeatures: any, visualizationComplexity: number): number {
    let score = 0;
    
    // 功能丰富度 (50%)
    score += interactivityFeatures.searchCapability ? 15 : 0;
    score += Math.min(interactivityFeatures.filteringOptions * 5, 15);
    score += Math.min(interactivityFeatures.viewModes * 7, 20);
    
    // 个性化程度 (30%)
    score += interactivityFeatures.personalizedRecommendations ? 30 : 0;
    
    // 复杂度平衡 (20%) - 复杂度适中得分更高
    const complexityBalance = visualizationComplexity > 50 && visualizationComplexity < 80 ? 20 : 10;
    score += complexityBalance;
    
    return Math.min(score, 100);
  }

  /**
   * 计算系统复杂度
   */
  private calculateSystemSophistication(
    trackingMechanisms: any,
    analyticsCapabilities: any,
    userProfileFeatures: any
  ): number {
    let score = 0;
    
    // 追踪机制复杂度
    Object.values(trackingMechanisms).forEach(feature => {
      score += feature ? 8 : 0;
    });
    
    // 分析能力复杂度
    Object.values(analyticsCapabilities).forEach(feature => {
      score += feature ? 10 : 0;
    });
    
    // 用户画像功能复杂度
    Object.values(userProfileFeatures).forEach(feature => {
      score += feature ? 12 : 0;
    });
    
    return Math.min(score, 100);
  }

  /**
   * 计算整体教育价值
   */
  private calculateOverallValue(
    courseContent: CourseContentAnalysis,
    knowledgeGraph: KnowledgeGraphAnalysis,
    learningProgress: LearningProgressAnalysis
  ): number {
    const contentWeight = 0.4;
    const graphWeight = 0.3;
    const progressWeight = 0.3;
    
    const weightedScore = 
      courseContent.contentQualityScore * contentWeight +
      knowledgeGraph.userExperienceScore * graphWeight +
      learningProgress.systemSophistication * progressWeight;
    
    return Math.round(weightedScore);
  }

  /**
   * 计算创新分数
   */
  private calculateInnovationScore(
    knowledgeGraph: KnowledgeGraphAnalysis,
    learningProgress: LearningProgressAnalysis
  ): number {
    let score = 0;
    
    // 知识图谱创新性
    score += knowledgeGraph.interactivityFeatures.personalizedRecommendations ? 25 : 0;
    score += knowledgeGraph.learningPathIntegration.adaptiveRouting ? 20 : 0;
    score += knowledgeGraph.visualizationComplexity > 70 ? 15 : 10;
    
    // 进度追踪创新性
    score += learningProgress.analyticsCapabilities.adaptiveRecommendations ? 20 : 0;
    score += learningProgress.userProfileFeatures.learningStyleAdaptation ? 15 : 0;
    score += learningProgress.systemSophistication > 80 ? 5 : 0;
    
    return Math.min(score, 100);
  }

  /**
   * 计算可扩展性分数
   */
  private calculateScalabilityScore(
    courseContent: CourseContentAnalysis,
    knowledgeGraph: KnowledgeGraphAnalysis
  ): number {
    let score = 0;
    
    // 内容结构可扩展性
    score += courseContent.structuredDataComplexity > 100 ? 30 : 20;
    score += courseContent.totalChapters >= 5 ? 20 : 15;
    
    // 知识图谱可扩展性
    score += knowledgeGraph.nodeCount >= 8 ? 25 : 20;
    score += knowledgeGraph.connectionDensity > 20 ? 15 : 10;
    score += knowledgeGraph.interactivityFeatures.viewModes >= 3 ? 10 : 5;
    
    return Math.min(score, 100);
  }

  /**
   * 生成改进建议
   */
  private generateRecommendations(
    courseContent: CourseContentAnalysis,
    knowledgeGraph: KnowledgeGraphAnalysis,
    learningProgress: LearningProgressAnalysis
  ): string[] {
    const recommendations: string[] = [];
    
    // 课程内容建议
    if (courseContent.contentQualityScore < 70) {
      recommendations.push('增加更多交互式元素，如代码示例和实践项目');
    }
    
    if (courseContent.interactiveElements.miniProjects < courseContent.totalChapters * 0.5) {
      recommendations.push('为每个章节添加至少一个Mini-Project以增强实践性');
    }
    
    // 知识图谱建议
    if (knowledgeGraph.nodeCount < 10) {
      recommendations.push('扩展知识图谱节点数量，增加更细粒度的知识点');
    }
    
    if (knowledgeGraph.connectionDensity < 30) {
      recommendations.push('增强知识点之间的关联性，构建更密集的知识网络');
    }
    
    // 学习进度建议
    if (learningProgress.systemSophistication < 80) {
      recommendations.push('完善学习分析功能，增加更多个性化推荐算法');
    }
    
    // 通用建议
    if (courseContent.totalChapters < 8) {
      recommendations.push('考虑增加更多章节内容以形成完整的学习体系');
    }
    
    return recommendations;
  }
}