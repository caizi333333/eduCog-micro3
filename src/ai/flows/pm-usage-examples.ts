'use server';
/**
 * @fileOverview PM子代理系统使用示例和最佳实践
 * 
 * 本文件包含：
 * - 完整的使用示例
 * - 最佳实践指南
 * - 常见问题解决方案
 * - 集成使用案例
 * - 性能优化建议
 */

import { 
  createProject,
  projectManagement,
  ProjectType,
  TaskPriority
} from './project-management-flow';
import { 
  createWorkflowEngine,
  ProjectWorkflowEngine
} from './project-workflow-engine';
import { 
  generatePRD,
  createPRDGenerator
} from './prd-generator';
import { 
  syncProjectTasks,
  assignTasksToTeam,
  generateSprintPlan,
  TeamMember
} from './task-management-integration';
import { 
  runQuickQualityCheck,
  reviewProjectCode,
  createQualityImprovementPlan
} from './quality-control-framework';

// =============================================================================
// 使用示例 1: 创建新的功能开发项目
// =============================================================================

/**
 * 示例：创建一个新的用户管理系统项目
 */
export async function exampleCreateUserManagementProject() {
  console.log('=== 示例：创建用户管理系统项目 ===');
  
  try {
    // 1. 创建项目
    const projectResult = await createProject(
      '开发一个完整的用户管理系统，包括用户注册、登录、权限管理、个人资料管理等核心功能。系统需要支持多角色权限控制，具备安全性和可扩展性。',
      ProjectType.FEATURE_DEVELOPMENT,
      {
        priority: TaskPriority.HIGH,
        constraints: [
          '必须在3个月内完成',
          '需要支持1000+并发用户',
          '必须通过安全审计'
        ],
        stakeholders: [
          '产品经理',
          '技术总监', 
          'UI/UX设计师',
          '前端开发团队',
          '后端开发团队',
          'QA团队'
        ],
        targetDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        budget: 500000
      }
    );

    console.log('项目创建结果:', projectResult);
    
    if (!projectResult.success || !projectResult.projectId) {
      throw new Error('项目创建失败');
    }

    // 2. 生成工作分解结构
    const wbsResult = await projectManagement({
      action: 'generate_breakdown',
      projectId: projectResult.projectId
    });

    console.log('工作分解结构:', wbsResult);

    // 3. 生成PRD文档
    if (projectResult.project) {
      const prdResult = await generatePRD(projectResult.project, {
        includeDetailedRequirements: true,
        includeUserStories: true,
        includeTechnicalSpecs: true,
        includeTestPlan: true,
        includeRiskAssessment: true,
        includeTimeline: true,
        includeAcceptanceCriteria: true,
        outputFormat: 'markdown',
        language: 'zh-CN'
      });

      console.log('PRD文档生成结果:', prdResult.success);
      if (prdResult.success) {
        console.log('文档质量评分:', prdResult.metadata?.quality);
      }
    }

    // 4. 同步任务到TodoWrite
    const syncResult = await syncProjectTasks(projectResult.projectId);
    console.log('任务同步结果:', syncResult);

    return {
      projectId: projectResult.projectId,
      todoTasks: syncResult.todoTasks,
      message: '用户管理系统项目创建成功！'
    };

  } catch (error) {
    console.error('项目创建过程中出错:', error);
    throw error;
  }
}

// =============================================================================
// 使用示例 2: 处理Bug修复项目
// =============================================================================

/**
 * 示例：处理生产环境的紧急Bug修复
 */
export async function exampleHandleProductionBugFix() {
  console.log('=== 示例：处理生产环境Bug修复 ===');

  try {
    // 1. 创建Bug修复项目
    const bugFixResult = await createProject(
      '生产环境中用户登录功能出现间歇性失败，影响用户体验。需要紧急定位问题、修复Bug并部署上线。',
      ProjectType.BUG_FIX,
      {
        priority: TaskPriority.CRITICAL,
        constraints: [
          '必须在24小时内修复',
          '不能影响现有用户数据',
          '需要详细的回归测试'
        ],
        stakeholders: [
          '技术总监',
          '运维团队',
          '开发团队',
          '客服团队'
        ],
        targetDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      }
    );

    if (!bugFixResult.success || !bugFixResult.projectId) {
      throw new Error('Bug修复项目创建失败');
    }

    // 2. 立即进行任务分解和分配
    const teamMembers: TeamMember[] = [
      {
        id: 'dev1',
        name: '张三',
        role: '后端开发工程师',
        skills: ['Node.js', 'Database', 'Debug'],
        availability: 100,
        currentWorkload: 0,
        maxCapacity: 8
      },
      {
        id: 'qa1', 
        name: '李四',
        role: 'QA工程师',
        skills: ['Testing', 'Automation'],
        availability: 100,
        currentWorkload: 2,
        maxCapacity: 8
      }
    ];

    const assignmentResult = await assignTasksToTeam(bugFixResult.projectId, teamMembers);
    console.log('紧急任务分配:', assignmentResult);

    // 3. 执行质量检查确保修复质量
    const qualityResult = await runQuickQualityCheck(bugFixResult.projectId);
    console.log('质量检查结果:', qualityResult);

    return {
      projectId: bugFixResult.projectId,
      urgentTasks: assignmentResult.todoTasks,
      qualityGate: qualityResult.qualityReport,
      message: 'Bug修复项目已启动，任务已分配给团队！'
    };

  } catch (error) {
    console.error('Bug修复处理失败:', error);
    throw error;
  }
}

// =============================================================================
// 使用示例 3: 敏捷开发Sprint管理
// =============================================================================

/**
 * 示例：管理一个2周的敏捷开发Sprint
 */
export async function exampleManageAgileSprint() {
  console.log('=== 示例：敏捷开发Sprint管理 ===');

  try {
    // 假设项目已存在
    const projectId = 'existing_project_123';
    
    // 1. 定义团队成员
    const sprintTeam: TeamMember[] = [
      {
        id: 'dev1',
        name: '王五',
        role: '全栈开发工程师',
        skills: ['React', 'Node.js', 'TypeScript'],
        availability: 90,
        currentWorkload: 10,
        maxCapacity: 40
      },
      {
        id: 'dev2',
        name: '赵六',
        role: '前端开发工程师',
        skills: ['React', 'CSS', 'UI/UX'],
        availability: 85,
        currentWorkload: 5,
        maxCapacity: 40
      },
      {
        id: 'qa1',
        name: '孙七',
        role: 'QA工程师',
        skills: ['Testing', 'Automation', 'Performance'],
        availability: 100,
        currentWorkload: 8,
        maxCapacity: 40
      }
    ];

    // 2. 生成2周Sprint计划
    const sprintResult = await generateSprintPlan(projectId, 2, sprintTeam);
    console.log('Sprint计划:', sprintResult);

    // 3. 每日跟踪进度(模拟)
    console.log('=== 模拟每日站会跟踪 ===');
    
    // 模拟第3天的进度更新
    const progressUpdate = await projectManagement({
      action: 'progress_report',
      projectId
    });
    
    console.log('Sprint第3天进度:', progressUpdate.progressReport);

    // 4. 识别可能的瓶颈
    const bottleneckAnalysis = await projectManagement({
      action: 'risk_assessment',
      projectId
    });
    
    console.log('瓶颈分析:', bottleneckAnalysis);

    // 5. Sprint结束后的质量检查
    const sprintQualityReport = await runQuickQualityCheck(projectId);
    console.log('Sprint质量评估:', sprintQualityReport);

    return {
      sprintPlan: sprintResult.sprintPlan,
      progressTracking: progressUpdate.progressReport,
      riskAssessment: bottleneckAnalysis.risks,
      qualityAssessment: sprintQualityReport.qualityReport,
      message: '2周Sprint管理完成！'
    };

  } catch (error) {
    console.error('Sprint管理失败:', error);
    throw error;
  }
}

// =============================================================================
// 使用示例 4: 代码重构项目管理
// =============================================================================

/**
 * 示例：管理一个大型代码重构项目
 */
export async function exampleCodeRefactoringProject() {
  console.log('=== 示例：代码重构项目管理 ===');

  try {
    // 1. 创建重构项目
    const refactorResult = await createProject(
      '对现有的用户服务模块进行重构，提升代码质量、性能和可维护性。重构包括：数据库查询优化、代码结构调整、设计模式应用、单元测试补充。',
      ProjectType.REFACTORING,
      {
        priority: TaskPriority.MEDIUM,
        constraints: [
          '不能影响现有功能',
          '必须保持API兼容性',
          '重构期间需要持续集成'
        ],
        stakeholders: [
          '技术负责人',
          '架构师',
          '开发团队',
          'DevOps工程师'
        ],
        targetDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString()
      }
    );

    if (!refactorResult.success || !refactorResult.projectId) {
      throw new Error('重构项目创建失败');
    }

    // 2. 进行代码质量评估
    const initialQualityCheck = await reviewProjectCode(
      refactorResult.projectId,
      ['src/services/user-service.ts', 'src/models/user.ts', 'src/controllers/user-controller.ts']
    );

    console.log('重构前代码质量评估:', initialQualityCheck);

    // 3. 制定质量改进计划
    const improvementPlan = await createQualityImprovementPlan(refactorResult.projectId);
    console.log('质量改进计划:', improvementPlan);

    // 4. 同步改进任务到TodoWrite
    const refactorTasks = await syncProjectTasks(refactorResult.projectId, {
      prioritizeQuality: true,
      enableContinuousIntegration: true
    });

    console.log('重构任务列表:', refactorTasks);

    // 5. 设置质量监控
    const workflowEngine = createWorkflowEngine();
    const projectWorkflow = workflowEngine.initializeProjectWorkflow(refactorResult.project!);
    
    console.log('工作流状态:', projectWorkflow);

    return {
      projectId: refactorResult.projectId,
      initialQuality: initialQualityCheck.codeReviewResults,
      improvementPlan: improvementPlan.improvementPlan,
      refactorTasks: refactorTasks.todoTasks,
      workflowState: projectWorkflow,
      message: '代码重构项目启动，质量改进计划制定完成！'
    };

  } catch (error) {
    console.error('重构项目管理失败:', error);
    throw error;
  }
}

// =============================================================================
// 最佳实践指南
// =============================================================================

// =============================================================================
// 最佳实践指南
// =============================================================================

/**
 * PM子代理系统最佳实践指南
 */
class PMBestPractices {
  
  /**
   * 项目启动最佳实践
   */
  static getProjectInitiationBestPractices(): string[] {
    return [
      '1. 明确定义项目目标和成功标准',
      '2. 识别所有关键利益相关者',
      '3. 评估项目约束条件和风险',
      '4. 建立清晰的沟通机制',
      '5. 确保团队成员对项目理解一致',
      '6. 建立项目基准和度量标准',
      '7. 制定详细的项目章程',
      '8. 获得管理层正式批准'
    ];
  }

  /**
   * 任务管理最佳实践
   */
  static getTaskManagementBestPractices(): string[] {
    return [
      '1. 将大任务分解为可管理的小任务(2-8小时)',
      '2. 明确定义每个任务的验收标准',
      '3. 建立合理的任务依赖关系',
      '4. 根据团队能力和技能分配任务',
      '5. 定期更新任务状态和进度',
      '6. 及时识别和解决任务阻塞问题',
      '7. 使用优先级管理处理紧急任务',
      '8. 建立任务完成的质量检查机制'
    ];
  }

  /**
   * TodoWrite集成最佳实践
   */
  static getTodoWriteIntegrationBestPractices(): string[] {
    return [
      '1. 确保TodoWrite任务与项目任务保持同步',
      '2. 使用清晰、具体的任务描述',
      '3. 合理设置任务的activeForm字段',
      '4. 定期清理已完成的任务',
      '5. 使用任务状态有效跟踪进度',
      '6. 保持任务列表的简洁和重点突出',
      '7. 利用任务依赖关系优化执行顺序',
      '8. 建立任务完成后的自动更新机制'
    ];
  }

  /**
   * 质量控制最佳实践
   */
  static getQualityControlBestPractices(): string[] {
    return [
      '1. 在项目早期建立质量标准和检查点',
      '2. 实施持续集成和自动化质量检查',
      '3. 定期进行代码审查和质量评估',
      '4. 建立质量度量和趋势分析',
      '5. 及时处理质量问题，避免技术债务累积',
      '6. 培养团队的质量意识和最佳实践',
      '7. 建立质量反馈循环和改进机制',
      '8. 平衡质量要求和交付时间'
    ];
  }

  /**
   * 风险管理最佳实践
   */
  static getRiskManagementBestPractices(): string[] {
    return [
      '1. 在项目启动时进行全面风险识别',
      '2. 定期评估和更新风险状态',
      '3. 为高风险项目制定应急计划',
      '4. 建立风险升级和沟通机制',
      '5. 将风险缓解措施纳入项目计划',
      '6. 跟踪风险缓解措施的有效性',
      '7. 从历史项目中学习风险管理经验',
      '8. 建立组织级风险知识库'
    ];
  }

  /**
   * 团队协作最佳实践
   */
  static getTeamCollaborationBestPractices(): string[] {
    return [
      '1. 建立清晰的角色和责任分工',
      '2. 定期举行项目状态会议',
      '3. 使用协作工具提高沟通效率',
      '4. 鼓励团队成员主动沟通和反馈',
      '5. 建立知识分享和学习机制',
      '6. 处理团队冲突和协调资源',
      '7. 识别和发展团队成员能力',
      '8. 营造积极的团队文化'
    ];
  }

  /**
   * 获取项目类型特定的最佳实践
   */
  static getProjectTypeSpecificPractices(projectType: ProjectType): string[] {
    const practices: { [key in ProjectType]: string[] } = {
      [ProjectType.FEATURE_DEVELOPMENT]: [
        '需求分析要充分，避免后期频繁变更',
        '重视用户体验设计和原型验证',
        '建立完整的测试策略',
        '考虑功能的扩展性和兼容性'
      ],
      [ProjectType.BUG_FIX]: [
        '快速定位问题根因，避免表面修复',
        '确保修复不引入新的问题',
        '建立完整的回归测试',
        '记录问题和解决方案以供学习'
      ],
      [ProjectType.REFACTORING]: [
        '保持功能不变的前提下改进代码',
        '建立完整的单元测试覆盖',
        '分步骤进行，降低风险',
        '持续集成确保重构质量'
      ],
      [ProjectType.OPTIMIZATION]: [
        '建立性能基准和度量标准',
        '识别真正的性能瓶颈点',
        '平衡优化效果和开发成本',
        '验证优化效果的持续性'
      ],
      [ProjectType.DOCUMENTATION]: [
        '了解目标读者的需求和水平',
        '保持文档的准确性和时效性',
        '使用清晰的结构和导航',
        '提供充分的示例和使用案例'
      ],
      [ProjectType.RESEARCH]: [
        '明确研究目标和成功标准',
        '制定系统性的研究计划',
        '记录研究过程和发现',
        '将研究结果转化为可行建议'
      ],
      [ProjectType.INTEGRATION]: [
        '充分理解各系统的接口和约束',
        '建立完整的集成测试环境',
        '制定数据迁移和切换计划',
        '准备回滚方案和应急预案'
      ],
      [ProjectType.TESTING]: [
        '建立全面的测试策略和计划',
        '平衡手动测试和自动化测试',
        '关注测试覆盖率和测试质量',
        '建立缺陷跟踪和修复流程'
      ]
    };

    return practices[projectType] || [];
  }
}

// =============================================================================
// 常见问题和解决方案
// =============================================================================

/**
 * 常见问题解决方案
 */
class PMTroubleshooting {
  
  /**
   * 项目进度延迟问题
   */
  static handleProjectDelays(): string[] {
    return [
      '1. 分析延迟的根本原因（资源、技术、需求等）',
      '2. 重新评估任务优先级和范围',
      '3. 考虑增加资源或调整时间安排',
      '4. 与利益相关者沟通调整期望',
      '5. 建立更频繁的进度检查机制',
      '6. 识别和消除项目瓶颈',
      '7. 考虑并行执行可能的任务',
      '8. 学习经验并改进估算方法'
    ];
  }

  /**
   * 任务分配不均问题
   */
  static handleUnbalancedTaskAssignment(): string[] {
    return [
      '1. 评估团队成员的技能和可用性',
      '2. 重新分析任务的复杂度和工作量',
      '3. 考虑任务的依赖关系和时序',
      '4. 提供培训提升团队成员能力',
      '5. 建立任务轮换和知识共享机制',
      '6. 使用自动化工具辅助任务分配',
      '7. 定期review和调整分配策略',
      '8. 建立团队成员反馈机制'
    ];
  }

  /**
   * 质量问题频发
   */
  static handleQualityIssues(): string[] {
    return [
      '1. 强化代码审查和质量检查点',
      '2. 提高测试覆盖率和测试质量',
      '3. 建立更严格的质量标准',
      '4. 加强团队培训和技能提升',
      '5. 引入自动化质量检查工具',
      '6. 建立质量度量和趋势分析',
      '7. 及时处理技术债务',
      '8. 从质量问题中总结经验教训'
    ];
  }

  /**
   * 沟通协作问题
   */
  static handleCommunicationIssues(): string[] {
    return [
      '1. 建立清晰的沟通渠道和流程',
      '2. 定期举行团队同步会议',
      '3. 使用协作工具提高透明度',
      '4. 明确角色职责和决策权限',
      '5. 建立冲突解决机制',
      '6. 鼓励开放和诚实的沟通',
      '7. 提供沟通技能培训',
      '8. 建立团队文化和价值观'
    ];
  }
}

// =============================================================================
// 性能优化建议
// =============================================================================

/**
 * 性能优化建议
 */
class PMPerformanceOptimization {
  
  /**
   * 系统性能优化
   */
  static getSystemPerformanceOptimizations(): string[] {
    return [
      '1. 使用缓存减少重复计算和数据库查询',
      '2. 实现任务的异步处理和批处理',
      '3. 优化数据库查询和索引',
      '4. 使用连接池管理数据库连接',
      '5. 实现适当的日志和监控',
      '6. 使用CDN加速资源访问',
      '7. 实现负载均衡和水平扩展',
      '8. 定期进行性能测试和调优'
    ];
  }

  /**
   * AI模型优化
   */
  static getAIModelOptimizations(): string[] {
    return [
      '1. 优化prompt设计减少token使用',
      '2. 使用流式处理提高响应速度',
      '3. 实现结果缓存避免重复调用',
      '4. 选择合适的模型平衡成本和效果',
      '5. 实现请求合并减少API调用',
      '6. 使用本地模型处理简单任务',
      '7. 实现智能重试和错误处理',
      '8. 监控API使用量和成本'
    ];
  }

  /**
   * 内存和存储优化
   */
  static getMemoryAndStorageOptimizations(): string[] {
    return [
      '1. 及时清理不需要的数据和对象',
      '2. 使用合适的数据结构和算法',
      '3. 实现数据压缩和归档策略',
      '4. 优化大文件和媒体资源处理',
      '5. 使用分页和懒加载技术',
      '6. 实现对象池减少内存分配',
      '7. 监控内存使用和泄漏',
      '8. 使用SSD提高I/O性能'
    ];
  }
}

// =============================================================================
// 导出所有示例和工具
// =============================================================================

export {
  PMBestPractices,
  PMTroubleshooting, 
  PMPerformanceOptimization
};

// 导出主要示例函数
export const examples = {
  createUserManagementProject: exampleCreateUserManagementProject,
  handleProductionBugFix: exampleHandleProductionBugFix,
  manageAgileSprint: exampleManageAgileSprint,
  codeRefactoringProject: exampleCodeRefactoringProject
};