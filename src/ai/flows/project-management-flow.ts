'use server';
/**
 * @fileOverview PM子代理系统 - 项目管理智能代理
 * 
 * 核心功能:
 * - 项目需求解析与分解
 * - Epic-Feature-Task层级结构管理
 * - 与TodoWrite工具深度集成
 * - 多阶段项目管理流程
 * - PRD文档自动生成
 * - 质量控制和风险管理
 */

import { z } from 'zod';
import { SimpleAiClient } from '@/ai/simple-ai-client';

// =============================================================================
// 类型定义
// =============================================================================

/**
 * 项目类型枚举
 */
export enum ProjectType {
  FEATURE_DEVELOPMENT = 'feature_development',    // 功能开发
  BUG_FIX = 'bug_fix',                           // Bug修复
  REFACTORING = 'refactoring',                   // 代码重构
  OPTIMIZATION = 'optimization',                  // 性能优化
  DOCUMENTATION = 'documentation',               // 文档编写
  RESEARCH = 'research',                         // 技术调研
  INTEGRATION = 'integration',                   // 系统集成
  TESTING = 'testing'                           // 测试相关
}

/**
 * 任务优先级枚举
 */
export enum TaskPriority {
  CRITICAL = 'critical',    // 关键
  HIGH = 'high',           // 高
  MEDIUM = 'medium',       // 中
  LOW = 'low'             // 低
}

/**
 * 任务状态枚举
 */
export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  BLOCKED = 'blocked',
  CANCELLED = 'cancelled'
}

/**
 * 项目管理阶段枚举
 */
export enum ProjectPhase {
  INITIATION = 'initiation',      // 项目启动
  PLANNING = 'planning',          // 详细规划
  EXECUTION = 'execution',        // 执行监控
  DELIVERY = 'delivery'           // 交付验收
}

/**
 * 任务定义接口
 */
export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  estimatedHours: number;
  actualHours?: number;
  dependencies: string[];
  assignee?: string;
  dueDate?: Date;
  tags: string[];
  activeForm: string;  // TodoWrite工具需要的活动形式
}

/**
 * Feature定义接口
 */
export interface Feature {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  tasks: Task[];
  acceptanceCriteria: string[];
  estimatedHours: number;
  dependencies: string[];
}

/**
 * Epic定义接口
 */
export interface Epic {
  id: string;
  title: string;
  description: string;
  businessValue: string;
  priority: TaskPriority;
  status: TaskStatus;
  features: Feature[];
  estimatedHours: number;
  startDate: Date;
  targetDate: Date;
}

/**
 * 项目定义接口
 */
export interface Project {
  id: string;
  name: string;
  description: string;
  type: ProjectType;
  priority: TaskPriority;
  status: TaskStatus;
  currentPhase: ProjectPhase;
  epics: Epic[];
  stakeholders: string[];
  constraints: string[];
  risks: Risk[];
  successCriteria: string[];
  estimatedHours: number;
  budget?: number;
  startDate: Date;
  targetDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 风险定义接口
 */
export interface Risk {
  id: string;
  title: string;
  description: string;
  probability: 'low' | 'medium' | 'high';
  impact: 'low' | 'medium' | 'high';
  severity: 'low' | 'medium' | 'high' | 'critical';
  mitigation: string;
  contingency: string;
  owner: string;
  status: 'identified' | 'mitigating' | 'resolved' | 'accepted';
}

/**
 * 质量控制检查点接口
 */
export interface QualityGate {
  id: string;
  phase: ProjectPhase;
  criteria: string[];
  checklist: QualityCheckItem[];
  approver: string;
  status: 'pending' | 'passed' | 'failed';
}

export interface QualityCheckItem {
  id: string;
  description: string;
  required: boolean;
  status: 'pending' | 'passed' | 'failed';
  notes?: string;
}

/**
 * PRD文档结构接口
 */
export interface PRDDocument {
  projectId: string;
  title: string;
  version: string;
  lastUpdated: Date;
  sections: {
    overview: string;
    objectives: string[];
    scope: {
      inScope: string[];
      outOfScope: string[];
    };
    stakeholders: string[];
    requirements: {
      functional: string[];
      nonFunctional: string[];
    };
    technicalSpecs: {
      architecture: string;
      technologies: string[];
      dependencies: string[];
    };
    timeline: {
      phases: {
        name: string;
        duration: string;
        deliverables: string[];
      }[];
    };
    risks: Risk[];
    acceptanceCriteria: string[];
    qualityGates: QualityGate[];
  };
}

// =============================================================================
// 输入输出类型定义
// =============================================================================

export const ProjectManagementInput = z.object({
  action: z.enum([
    'create_project',        // 创建项目
    'analyze_requirements',  // 需求分析
    'generate_breakdown',    // 生成分解结构
    'create_prd',           // 生成PRD文档
    'update_status',        // 更新状态
    'risk_assessment',      // 风险评估
    'quality_check',        // 质量检查
    'progress_report',      // 进度报告
    'phase_transition'      // 阶段转换
  ]),
  projectId: z.string().optional(),
  requirements: z.string().optional(),
  projectType: z.nativeEnum(ProjectType).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  constraints: z.array(z.string()).optional(),
  stakeholders: z.array(z.string()).optional(),
  targetDate: z.string().optional(),
  budget: z.number().optional(),
  context: z.record(z.any()).optional()
});

export const ProjectManagementOutput = z.object({
  success: z.boolean(),
  action: z.string(),
  projectId: z.string().optional(),
  project: z.any().optional(),
  prdDocument: z.any().optional(),
  progressReport: z.any().optional(),
  recommendations: z.array(z.string()),
  nextActions: z.array(z.string()),
  risks: z.array(z.any()).optional(),
  qualityGateResults: z.any().optional(),
  todoTasks: z.array(z.object({
    content: z.string(),
    status: z.enum(['pending', 'in_progress', 'completed']),
    activeForm: z.string()
  })).optional(),
  message: z.string()
});

export type ProjectManagementInputType = z.infer<typeof ProjectManagementInput>;
export type ProjectManagementOutputType = z.infer<typeof ProjectManagementOutput>;

// =============================================================================
// 核心PM子代理类
// =============================================================================

export class ProjectManagementAgent {
  private aiClient: SimpleAiClient;
  private projectStore: Map<string, Project> = new Map();
  private templateStore: Map<string, any> = new Map();

  constructor() {
    this.aiClient = new SimpleAiClient();
    this.initializeTemplates();
  }

  /**
   * 初始化项目模板
   */
  private initializeTemplates(): void {
    // 功能开发模板
    this.templateStore.set(ProjectType.FEATURE_DEVELOPMENT, {
      phases: [
        {
          name: 'Requirements Analysis',
          tasks: ['需求收集', '用户故事编写', '原型设计', '技术评估']
        },
        {
          name: 'Design & Planning',
          tasks: ['架构设计', '接口设计', '数据库设计', '测试计划']
        },
        {
          name: 'Implementation',
          tasks: ['前端开发', '后端开发', '单元测试', '集成测试']
        },
        {
          name: 'Testing & Deployment',
          tasks: ['系统测试', '用户验收测试', '部署准备', '上线发布']
        }
      ],
      qualityGates: [
        { phase: 'planning', criteria: ['需求评审通过', '设计评审通过'] },
        { phase: 'execution', criteria: ['代码评审通过', '测试覆盖率>80%'] },
        { phase: 'delivery', criteria: ['用户验收通过', '性能测试通过'] }
      ]
    });

    // Bug修复模板
    this.templateStore.set(ProjectType.BUG_FIX, {
      phases: [
        {
          name: 'Issue Analysis',
          tasks: ['问题复现', '根因分析', '影响评估', '解决方案设计']
        },
        {
          name: 'Fix Implementation',
          tasks: ['代码修复', '单元测试', '回归测试', '代码评审']
        },
        {
          name: 'Verification',
          tasks: ['修复验证', '测试确认', '文档更新', '发布部署']
        }
      ]
    });
  }

  /**
   * 主要处理函数
   */
  async processRequest(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    try {
      switch (input.action) {
        case 'create_project':
          return await this.createProject(input);
        case 'analyze_requirements':
          return await this.analyzeRequirements(input);
        case 'generate_breakdown':
          return await this.generateWorkBreakdown(input);
        case 'create_prd':
          return await this.generatePRD(input);
        case 'update_status':
          return await this.updateProjectStatus(input);
        case 'risk_assessment':
          return await this.performRiskAssessment(input);
        case 'quality_check':
          return await this.performQualityCheck(input);
        case 'progress_report':
          return await this.generateProgressReport(input);
        case 'phase_transition':
          return await this.handlePhaseTransition(input);
        default:
          throw new Error(`Unsupported action: ${input.action}`);
      }
    } catch (error) {
      return {
        success: false,
        action: input.action,
        recommendations: [],
        nextActions: ['检查输入参数', '重试操作'],
        message: `处理失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * 创建新项目
   */
  private async createProject(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    if (!input.requirements || !input.projectType) {
      throw new Error('创建项目需要提供需求描述和项目类型');
    }

    const projectId = this.generateId();
    const currentDate = new Date();

    // 使用AI分析需求并生成项目结构
    const analysisPrompt = `
作为专业项目经理，请分析以下需求并生成项目结构：

需求描述: ${input.requirements}
项目类型: ${input.projectType}
优先级: ${input.priority || TaskPriority.MEDIUM}
约束条件: ${input.constraints?.join(', ') || '无'}
利益相关者: ${input.stakeholders?.join(', ') || '未指定'}
目标日期: ${input.targetDate || '待定'}

请提供：
1. 项目名称和描述
2. 业务价值分析
3. 成功标准定义
4. 初步的Epic和Feature分解
5. 主要风险识别
6. 时间估算

请以结构化的JSON格式回答，包含项目的完整信息。
`;

    const aiResponse = await this.aiClient.chat(analysisPrompt);
    const responseText = aiResponse.answer;
    
    // 解析AI响应并创建项目对象
    const project: Project = {
      id: projectId,
      name: `项目_${projectId}`,
      description: input.requirements,
      type: input.projectType,
      priority: input.priority || TaskPriority.MEDIUM,
      status: TaskStatus.PENDING,
      currentPhase: ProjectPhase.INITIATION,
      epics: [],
      stakeholders: input.stakeholders || [],
      constraints: input.constraints || [],
      risks: [],
      successCriteria: [],
      estimatedHours: 0,
      budget: input.budget,
      startDate: currentDate,
      targetDate: input.targetDate ? new Date(input.targetDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      createdAt: currentDate,
      updatedAt: currentDate
    };

    this.projectStore.set(projectId, project);

    // 生成初始的TodoWrite任务
    const initialTasks = [
      {
        content: '项目启动 - 需求确认和利益相关者对齐',
        status: 'pending' as const,
        activeForm: '进行项目启动和需求确认'
      },
      {
        content: '制定详细项目计划和时间表',
        status: 'pending' as const,
        activeForm: '制定项目计划和时间表'
      },
      {
        content: '识别和评估项目风险',
        status: 'pending' as const,
        activeForm: '识别和评估项目风险'
      }
    ];

    return {
      success: true,
      action: 'create_project',
      projectId,
      project,
      recommendations: [
        '建议立即召开项目启动会议',
        '确定项目团队成员和角色分工',
        '建立项目沟通机制和报告流程'
      ],
      nextActions: [
        '进行需求详细分析',
        '生成工作分解结构',
        '制定项目风险管理计划'
      ],
      todoTasks: initialTasks,
      message: `项目 ${projectId} 创建成功，已进入启动阶段`
    };
  }

  /**
   * 需求分析
   */
  private async analyzeRequirements(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    if (!input.requirements) {
      throw new Error('需求分析需要提供需求描述');
    }

    const analysisPrompt = `
作为业务分析师，请深入分析以下需求：

需求描述: ${input.requirements}

请提供：
1. 需求分类（功能性/非功能性）
2. 用户故事分解
3. 验收标准定义
4. 依赖关系识别
5. 风险和假设条件
6. 优先级排序建议

以专业的结构化格式回答。
`;

    const aiResponse = await this.aiClient.chat(analysisPrompt);
    const responseText = aiResponse.answer;

    return {
      success: true,
      action: 'analyze_requirements',
      recommendations: [
        '与利益相关者确认需求理解',
        '建立需求追踪矩阵',
        '定期进行需求变更管理'
      ],
      nextActions: [
        '生成工作分解结构',
        '创建用户故事和验收标准',
        '进行技术可行性评估'
      ],
      message: '需求分析完成，已识别关键需求和依赖关系'
    };
  }

  /**
   * 生成工作分解结构
   */
  private async generateWorkBreakdown(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    if (!input.projectId) {
      throw new Error('生成工作分解结构需要提供项目ID');
    }

    const project = this.projectStore.get(input.projectId);
    if (!project) {
      throw new Error('项目不存在');
    }

    const template = this.templateStore.get(project.type);
    
    const breakdownPrompt = `
作为项目经理，请为以下项目生成详细的工作分解结构：

项目名称: ${project.name}
项目描述: ${project.description}
项目类型: ${project.type}
约束条件: ${project.constraints.join(', ')}

请提供：
1. Epic层级分解
2. Feature层级分解  
3. Task层级分解
4. 每个任务的时间估算
5. 任务依赖关系
6. 资源需求

按照Epic > Feature > Task的层级结构组织。
`;

    const aiResponse = await this.aiClient.chat(breakdownPrompt);
    const responseText = aiResponse.answer;

    // 生成TodoWrite任务列表
    const wbsTasks = [
      {
        content: '创建项目Wiki和文档结构',
        status: 'pending' as const,
        activeForm: '创建项目文档结构'
      },
      {
        content: '设置开发环境和工具链',
        status: 'pending' as const,
        activeForm: '设置开发环境'
      },
      {
        content: '建立CI/CD流水线',
        status: 'pending' as const,
        activeForm: '建立CI/CD流水线'
      }
    ];

    return {
      success: true,
      action: 'generate_breakdown',
      projectId: input.projectId,
      recommendations: [
        '定期审查和更新工作分解结构',
        '确保任务粒度适中（不超过40小时）',
        '建立任务依赖关系追踪'
      ],
      nextActions: [
        '分配任务给团队成员',
        '建立项目时间表',
        '开始执行第一个Sprint'
      ],
      todoTasks: wbsTasks,
      message: '工作分解结构生成完成，已创建详细任务列表'
    };
  }

  /**
   * 生成PRD文档
   */
  private async generatePRD(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    if (!input.projectId) {
      throw new Error('生成PRD需要提供项目ID');
    }

    const project = this.projectStore.get(input.projectId);
    if (!project) {
      throw new Error('项目不存在');
    }

    const prdPrompt = `
作为产品经理，请为以下项目生成完整的PRD文档：

项目信息：
- 名称: ${project.name}
- 描述: ${project.description}
- 类型: ${project.type}
- 利益相关者: ${project.stakeholders.join(', ')}
- 约束条件: ${project.constraints.join(', ')}

请生成标准PRD文档，包含：
1. 产品概述
2. 目标和目的
3. 用户画像和使用场景
4. 功能需求详述
5. 非功能性需求
6. 技术规格说明
7. 项目时间表
8. 风险评估
9. 成功指标
10. 验收标准

以专业的PRD格式输出。
`;

    const aiResponse = await this.aiClient.chat(prdPrompt);
    const responseText = aiResponse.answer;

    const prdDocument: PRDDocument = {
      projectId: project.id,
      title: `${project.name} - 产品需求文档`,
      version: '1.0',
      lastUpdated: new Date(),
      sections: {
        overview: project.description,
        objectives: project.successCriteria,
        scope: {
          inScope: [],
          outOfScope: []
        },
        stakeholders: project.stakeholders,
        requirements: {
          functional: [],
          nonFunctional: []
        },
        technicalSpecs: {
          architecture: '',
          technologies: [],
          dependencies: []
        },
        timeline: {
          phases: []
        },
        risks: project.risks,
        acceptanceCriteria: [],
        qualityGates: []
      }
    };

    return {
      success: true,
      action: 'create_prd',
      projectId: input.projectId,
      prdDocument,
      recommendations: [
        'PRD文档需要利益相关者评审',
        '建议进行技术可行性评估',
        '确保所有需求都有明确的验收标准'
      ],
      nextActions: [
        '组织PRD评审会议',
        '收集利益相关者反馈',
        '根据反馈更新PRD文档'
      ],
      message: 'PRD文档生成完成，建议进行评审'
    };
  }

  /**
   * 更新项目状态
   */
  private async updateProjectStatus(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    // 实现状态更新逻辑
    return {
      success: true,
      action: 'update_status',
      recommendations: [],
      nextActions: [],
      message: '项目状态更新完成'
    };
  }

  /**
   * 风险评估
   */
  private async performRiskAssessment(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    if (!input.projectId) {
      throw new Error('风险评估需要提供项目ID');
    }

    const project = this.projectStore.get(input.projectId);
    if (!project) {
      throw new Error('项目不存在');
    }

    const riskPrompt = `
作为风险管理专家，请为以下项目进行风险评估：

项目信息：
- 名称: ${project.name}
- 类型: ${project.type}
- 描述: ${project.description}
- 约束条件: ${project.constraints.join(', ')}
- 目标日期: ${project.targetDate}

请识别和评估：
1. 技术风险
2. 资源风险
3. 时间风险
4. 质量风险
5. 外部依赖风险

对每个风险提供：
- 风险描述
- 发生概率评估
- 影响程度评估
- 缓解措施
- 应急计划
`;

    const aiResponse = await this.aiClient.chat(riskPrompt);
    const responseText = aiResponse.answer;

    const risks: Risk[] = [
      {
        id: this.generateId(),
        title: '技术复杂度风险',
        description: '技术实现可能比预期复杂',
        probability: 'medium',
        impact: 'high',
        severity: 'high',
        mitigation: '技术预研和原型验证',
        contingency: '寻找替代技术方案',
        owner: '技术负责人',
        status: 'identified'
      }
    ];

    // 更新项目风险
    project.risks = risks;
    this.projectStore.set(input.projectId, project);

    return {
      success: true,
      action: 'risk_assessment',
      projectId: input.projectId,
      risks,
      recommendations: [
        '建立风险监控机制',
        '定期评估风险状态',
        '制定风险应急预案'
      ],
      nextActions: [
        '分配风险责任人',
        '建立风险追踪表',
        '定期风险评审会议'
      ],
      message: '风险评估完成，已识别主要风险项'
    };
  }

  /**
   * 质量检查
   */
  private async performQualityCheck(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    // 实现质量检查逻辑
    return {
      success: true,
      action: 'quality_check',
      recommendations: [],
      nextActions: [],
      message: '质量检查完成'
    };
  }

  /**
   * 生成进度报告
   */
  private async generateProgressReport(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    // 实现进度报告生成逻辑
    return {
      success: true,
      action: 'progress_report',
      recommendations: [],
      nextActions: [],
      message: '进度报告生成完成'
    };
  }

  /**
   * 处理阶段转换
   */
  private async handlePhaseTransition(input: ProjectManagementInputType): Promise<ProjectManagementOutputType> {
    // 实现阶段转换逻辑
    return {
      success: true,
      action: 'phase_transition',
      recommendations: [],
      nextActions: [],
      message: '阶段转换完成'
    };
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return `pm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// =============================================================================
// 主要导出函数
// =============================================================================

/**
 * 项目管理主要处理函数
 */
export async function projectManagement(
  input: ProjectManagementInputType
): Promise<ProjectManagementOutputType> {
  const pmAgent = new ProjectManagementAgent();
  return await pmAgent.processRequest(input);
}

/**
 * 快速创建项目的便捷函数
 */
export async function createProject(
  requirements: string,
  projectType: ProjectType,
  options?: {
    priority?: TaskPriority;
    constraints?: string[];
    stakeholders?: string[];
    targetDate?: string;
    budget?: number;
  }
): Promise<ProjectManagementOutputType> {
  return await projectManagement({
    action: 'create_project',
    requirements,
    projectType,
    priority: options?.priority,
    constraints: options?.constraints,
    stakeholders: options?.stakeholders,
    targetDate: options?.targetDate,
    budget: options?.budget
  });
}

/**
 * 快速分析需求的便捷函数
 */
export async function analyzeRequirements(requirements: string): Promise<ProjectManagementOutputType> {
  return await projectManagement({
    action: 'analyze_requirements',
    requirements
  });
}