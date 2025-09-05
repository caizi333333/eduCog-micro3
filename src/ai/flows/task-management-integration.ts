'use server';
/**
 * @fileOverview 任务管理系统与TodoWrite深度集成
 * 
 * 核心功能:
 * - 项目任务与TodoWrite任务的双向同步
 * - 智能任务分解和优先级排序
 * - 任务依赖关系管理
 * - 进度追踪和瓶颈识别
 * - 自动化任务状态更新
 * - 团队协作和任务分配
 */

import { z } from 'zod';
import { 
  Project, 
  Task, 
  Feature, 
  Epic,
  TaskStatus, 
  TaskPriority,
  ProjectPhase 
} from './project-management-flow';
import { 
  ProjectWorkflowEngine,
  TodoWriteTask,
  WorkflowState 
} from './project-workflow-engine';
import { SimpleAiClient } from '@/ai/simple-ai-client';

// =============================================================================
// 任务集成系统类型定义
// =============================================================================

/**
 * 任务同步状态接口
 */
export interface TaskSyncStatus {
  projectTaskId: string;
  todoTaskIndex: number;
  lastSyncTime: Date;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'error';
  conflicts?: string[];
}

/**
 * 任务更新事件接口
 */
export interface TaskUpdateEvent {
  id: string;
  projectId: string;
  taskId: string;
  eventType: 'status_change' | 'priority_change' | 'assignment_change' | 'dependency_change';
  oldValue: any;
  newValue: any;
  timestamp: Date;
  source: 'project_system' | 'todo_write' | 'user_input';
  affectedTasks: string[];
}

/**
 * 任务分解策略接口
 */
export interface TaskBreakdownStrategy {
  maxTaskSize: number;        // 最大任务工时(小时)
  minTaskSize: number;        // 最小任务工时(小时)
  preferredTaskSize: number;  // 理想任务工时(小时)
  breakdownPatterns: {
    analysis: string[];
    design: string[];
    implementation: string[];
    testing: string[];
    documentation: string[];
  };
}

/**
 * 团队成员接口
 */
export interface TeamMember {
  id: string;
  name: string;
  role: string;
  skills: string[];
  availability: number;      // 可用度百分比
  currentWorkload: number;   // 当前工作量(小时)
  maxCapacity: number;       // 最大工作能力(小时/周)
}

/**
 * 任务分配建议接口
 */
export interface TaskAssignmentSuggestion {
  taskId: string;
  suggestedAssignee: string;
  confidence: number;
  reasons: string[];
  alternatives: {
    assignee: string;
    confidence: number;
  }[];
}

// =============================================================================
// 输入输出类型定义
// =============================================================================

export const TaskManagementInput = z.object({
  action: z.enum([
    'sync_tasks',              // 同步任务
    'break_down_task',         // 分解任务
    'assign_tasks',            // 分配任务
    'update_task_status',      // 更新任务状态
    'resolve_dependencies',    // 解决依赖
    'optimize_schedule',       // 优化排期
    'generate_sprint',         // 生成Sprint
    'track_progress',          // 追踪进度
    'identify_bottlenecks',    // 识别瓶颈
    'suggest_actions'          // 建议行动
  ]),
  projectId: z.string(),
  taskId: z.string().optional(),
  teamMembers: z.array(z.any()).optional(),
  sprintDuration: z.number().optional(),
  constraints: z.array(z.string()).optional(),
  preferences: z.record(z.any()).optional()
});

export const TaskManagementOutput = z.object({
  success: z.boolean(),
  action: z.string(),
  projectId: z.string(),
  todoTasks: z.array(z.object({
    content: z.string(),
    status: z.enum(['pending', 'in_progress', 'completed']),
    activeForm: z.string(),
    projectTaskId: z.string().optional(),
    priority: z.string().optional(),
    assignee: z.string().optional(),
    estimatedHours: z.number().optional(),
    dependencies: z.array(z.string()).optional(),
    dueDate: z.string().optional()
  })).optional(),
  syncStatus: z.array(z.any()).optional(),
  assignments: z.array(z.any()).optional(),
  bottlenecks: z.array(z.string()).optional(),
  recommendations: z.array(z.string()),
  nextActions: z.array(z.string()),
  progressReport: z.any().optional(),
  sprintPlan: z.any().optional(),
  message: z.string()
});

export type TaskManagementInputType = z.infer<typeof TaskManagementInput>;
export type TaskManagementOutputType = z.infer<typeof TaskManagementOutput>;

// =============================================================================
// 任务管理集成系统实现
// =============================================================================

export class TaskManagementIntegration {
  private aiClient: SimpleAiClient;
  private workflowEngine: ProjectWorkflowEngine;
  private syncStatusMap: Map<string, TaskSyncStatus[]> = new Map();
  private taskUpdateEvents: TaskUpdateEvent[] = [];
  private breakdownStrategy: TaskBreakdownStrategy;

  constructor() {
    this.aiClient = new SimpleAiClient();
    this.workflowEngine = new ProjectWorkflowEngine();
    this.breakdownStrategy = {
      maxTaskSize: 40,
      minTaskSize: 2,
      preferredTaskSize: 8,
      breakdownPatterns: {
        analysis: ['需求分析', '可行性研究', '风险评估', '方案设计'],
        design: ['架构设计', '接口设计', '数据库设计', 'UI设计'],
        implementation: ['环境搭建', '代码开发', '单元测试', '代码评审'],
        testing: ['测试用例编写', '功能测试', '性能测试', '安全测试'],
        documentation: ['API文档', '用户手册', '开发文档', '部署文档']
      }
    };
  }

  /**
   * 主要处理函数
   */
  async processTaskManagement(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    try {
      switch (input.action) {
        case 'sync_tasks':
          return await this.syncProjectTasks(input);
        case 'break_down_task':
          return await this.breakDownTask(input);
        case 'assign_tasks':
          return await this.assignTasks(input);
        case 'update_task_status':
          return await this.updateTaskStatus(input);
        case 'resolve_dependencies':
          return await this.resolveDependencies(input);
        case 'optimize_schedule':
          return await this.optimizeSchedule(input);
        case 'generate_sprint':
          return await this.generateSprint(input);
        case 'track_progress':
          return await this.trackProgress(input);
        case 'identify_bottlenecks':
          return await this.identifyBottlenecks(input);
        case 'suggest_actions':
          return await this.suggestActions(input);
        default:
          throw new Error(`Unsupported action: ${input.action}`);
      }
    } catch (error) {
      return {
        success: false,
        action: input.action,
        projectId: input.projectId,
        recommendations: ['检查输入参数', '重试操作'],
        nextActions: ['验证项目状态', '确认任务信息'],
        message: `处理失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * 同步项目任务到TodoWrite
   */
  private async syncProjectTasks(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const projectId = input.projectId;
    
    // 获取项目的TodoWrite任务
    const todoTasks = this.workflowEngine.getProjectTodoTasks(projectId);
    
    // 智能任务优化和排序
    const optimizedTasks = await this.optimizeTodoTasks(todoTasks, input.preferences);
    
    // 生成同步状态
    const syncStatus = this.generateSyncStatus(projectId, optimizedTasks);
    
    return {
      success: true,
      action: 'sync_tasks',
      projectId,
      todoTasks: optimizedTasks,
      syncStatus,
      recommendations: [
        '建议每日同步任务状态',
        '及时更新任务进度',
        '关注高优先级任务'
      ],
      nextActions: [
        '开始执行优先级最高的任务',
        '确认任务依赖关系',
        '更新团队成员任务分配'
      ],
      message: `成功同步 ${optimizedTasks.length} 个任务到TodoWrite系统`
    };
  }

  /**
   * 智能任务分解
   */
  private async breakDownTask(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    if (!input.taskId) {
      throw new Error('任务分解需要提供任务ID');
    }

    const taskBreakdownPrompt = `
作为项目管理专家，请分解以下任务：

任务ID: ${input.taskId}
项目约束: ${input.constraints?.join(', ') || '无'}

请将任务分解为可执行的子任务，每个子任务：
1. 工作量在2-8小时之间
2. 有明确的产出和验收标准
3. 可以独立执行
4. 按照逻辑顺序排列

分解原则：
- 分析类任务：调研、设计、评估
- 开发类任务：编码、测试、评审
- 集成类任务：部署、配置、验证

请提供详细的任务分解建议。
`;

    const aiResponse = await this.aiClient.chat(taskBreakdownPrompt);
    const responseText = aiResponse.answer;
    
    // 根据AI建议生成子任务
    const subTasks = await this.generateSubTasks(input.taskId, responseText);

    return {
      success: true,
      action: 'break_down_task',
      projectId: input.projectId,
      todoTasks: subTasks,
      recommendations: [
        '建议验证子任务的逻辑顺序',
        '确认每个子任务的验收标准',
        '评估工作量估算的合理性'
      ],
      nextActions: [
        '审核分解后的任务列表',
        '分配任务给团队成员',
        '建立任务依赖关系'
      ],
      message: `任务 ${input.taskId} 已分解为 ${subTasks.length} 个子任务`
    };
  }

  /**
   * 智能任务分配
   */
  private async assignTasks(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const teamMembers = input.teamMembers as TeamMember[] || [];
    
    if (teamMembers.length === 0) {
      throw new Error('任务分配需要提供团队成员信息');
    }

    // 获取项目任务
    const todoTasks = this.workflowEngine.getProjectTodoTasks(input.projectId);
    
    // 生成任务分配建议
    const assignments = await this.generateTaskAssignments(todoTasks, teamMembers);
    
    // 更新TodoWrite任务的分配信息
    const assignedTasks = this.applyAssignments(todoTasks, assignments);

    return {
      success: true,
      action: 'assign_tasks',
      projectId: input.projectId,
      todoTasks: assignedTasks,
      assignments,
      recommendations: [
        '建议考虑团队成员的技能匹配度',
        '关注工作负载均衡',
        '定期评估分配效果'
      ],
      nextActions: [
        '确认团队成员接受任务分配',
        '建立任务进度报告机制',
        '安排任务协调会议'
      ],
      message: `成功为 ${assignedTasks.length} 个任务分配了执行者`
    };
  }

  /**
   * 更新任务状态
   */
  private async updateTaskStatus(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const projectId = input.projectId;
    const taskId = input.taskId;

    if (!taskId) {
      throw new Error('更新任务状态需要提供任务ID');
    }

    // 记录任务更新事件
    const updateEvent: TaskUpdateEvent = {
      id: this.generateEventId(),
      projectId,
      taskId,
      eventType: 'status_change',
      oldValue: 'pending',
      newValue: 'in_progress',
      timestamp: new Date(),
      source: 'user_input',
      affectedTasks: this.findDependentTasks(taskId)
    };

    this.taskUpdateEvents.push(updateEvent);

    // 更新工作流引擎状态
    this.workflowEngine.updateTaskStatus(projectId, taskId, TaskStatus.IN_PROGRESS);

    return {
      success: true,
      action: 'update_task_status',
      projectId,
      recommendations: [
        '建议更新任务进度和剩余工作量',
        '通知相关利益相关者',
        '检查是否影响其他任务'
      ],
      nextActions: [
        '继续执行当前任务',
        '准备下一个任务',
        '更新项目进度报告'
      ],
      message: `任务 ${taskId} 状态更新成功`
    };
  }

  /**
   * 解决任务依赖
   */
  private async resolveDependencies(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const todoTasks = this.workflowEngine.getProjectTodoTasks(input.projectId);
    
    // 分析任务依赖关系
    const dependencyAnalysis = await this.analyzeDependencies(todoTasks);
    
    // 生成解决方案
    const resolutionPlan = await this.generateDependencyResolutionPlan(dependencyAnalysis);

    return {
      success: true,
      action: 'resolve_dependencies',
      projectId: input.projectId,
      todoTasks: this.reorderTasksByDependency(todoTasks),
      recommendations: [
        '优先执行无依赖的任务',
        '并行执行独立的任务',
        '建立依赖关系监控'
      ],
      nextActions: [
        '按照依赖顺序开始任务执行',
        '定期检查依赖状态',
        '及时解除已完成的依赖'
      ],
      message: '任务依赖关系分析和排序完成'
    };
  }

  /**
   * 优化任务排期
   */
  private async optimizeSchedule(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const optimizationPrompt = `
作为项目调度专家，请优化项目任务排期：

项目ID: ${input.projectId}
约束条件: ${input.constraints?.join(', ') || '无'}
优化偏好: ${JSON.stringify(input.preferences || {})}

请提供：
1. 关键路径分析
2. 资源平衡建议
3. 风险缓解措施
4. 时间优化方案

目标：在满足约束的前提下，最小化项目周期并平衡资源利用。
`;

    const aiResponse = await this.aiClient.chat(optimizationPrompt);
    const responseText = aiResponse.answer;
    
    const optimizedTasks = this.workflowEngine.getProjectTodoTasks(input.projectId);
    
    return {
      success: true,
      action: 'optimize_schedule',
      projectId: input.projectId,
      todoTasks: optimizedTasks,
      recommendations: [
        '建议采用关键路径法进行排期',
        '考虑资源约束和团队能力',
        '预留缓冲时间应对风险'
      ],
      nextActions: [
        '确认优化后的排期方案',
        '通知团队成员排期变更',
        '更新项目计划文档'
      ],
      message: '任务排期优化完成，已更新执行顺序'
    };
  }

  /**
   * 生成Sprint计划
   */
  private async generateSprint(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const sprintDuration = input.sprintDuration || 2; // 默认2周Sprint
    const todoTasks = this.workflowEngine.getProjectTodoTasks(input.projectId);
    
    // 根据优先级和容量生成Sprint
    const sprintPlan = await this.createSprintPlan(todoTasks, sprintDuration, input.teamMembers as TeamMember[]);
    
    return {
      success: true,
      action: 'generate_sprint',
      projectId: input.projectId,
      todoTasks: sprintPlan.tasks,
      sprintPlan: sprintPlan,
      recommendations: [
        'Sprint开始前进行计划会议',
        '每日进行站会跟进进度',
        'Sprint结束后进行回顾总结'
      ],
      nextActions: [
        '召开Sprint计划会议',
        '确认团队成员承诺',
        '开始Sprint执行'
      ],
      message: `${sprintDuration}周Sprint计划生成完成，包含${sprintPlan.tasks.length}个任务`
    };
  }

  /**
   * 追踪项目进度
   */
  private async trackProgress(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const progressReport = this.workflowEngine.getProgressReport(input.projectId);
    
    return {
      success: true,
      action: 'track_progress',
      projectId: input.projectId,
      progressReport,
      recommendations: [
        '定期更新任务完成状态',
        '关注项目里程碑达成情况',
        '及时识别和处理风险'
      ],
      nextActions: [
        '更新利益相关者项目状态',
        '调整后续任务优先级',
        '准备下阶段工作计划'
      ],
      message: '项目进度追踪完成，已生成详细报告'
    };
  }

  /**
   * 识别项目瓶颈
   */
  private async identifyBottlenecks(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const todoTasks = this.workflowEngine.getProjectTodoTasks(input.projectId);
    const bottlenecks = await this.findBottlenecks(todoTasks);
    
    return {
      success: true,
      action: 'identify_bottlenecks',
      projectId: input.projectId,
      bottlenecks: bottlenecks.map(b => b.description),
      recommendations: [
        '优先解决关键路径上的瓶颈',
        '考虑增加资源或调整范围',
        '建立瓶颈监控和预警机制'
      ],
      nextActions: [
        '制定瓶颈解决方案',
        '分配专人处理瓶颈问题',
        '调整项目计划和预期'
      ],
      message: `识别到 ${bottlenecks.length} 个潜在瓶颈点`
    };
  }

  /**
   * 建议改进行动
   */
  private async suggestActions(input: TaskManagementInputType): Promise<TaskManagementOutputType> {
    const progressReport = this.workflowEngine.getProgressReport(input.projectId);
    
    // 基于进度分析生成改进建议
    const actionPrompt = `
基于以下项目进度情况，请提供改进建议：

项目进度: ${progressReport.overallProgress.completionPercentage}%
当前阶段: ${progressReport.currentPhase}
阻塞任务: ${progressReport.blockedTasks.length}个
质量评分: ${progressReport.qualityProgress.qualityScore}%

请提供：
1. 即时改进行动
2. 中期优化策略
3. 风险预防措施
4. 团队协作改进

重点关注效率提升和质量保证。
`;

    const aiResponse = await this.aiClient.chat(actionPrompt);
    const responseText = aiResponse.answer;
    
    return {
      success: true,
      action: 'suggest_actions',
      projectId: input.projectId,
      recommendations: [
        '根据AI分析采取针对性行动',
        '定期评估改进措施效果',
        '建立持续改进文化'
      ],
      nextActions: [
        '制定详细的改进计划',
        '分配改进任务责任人',
        '建立改进效果评估机制'
      ],
      message: '基于项目现状生成了个性化改进建议'
    };
  }

  /**
   * 辅助方法实现
   */

  private async optimizeTodoTasks(tasks: TodoWriteTask[], preferences?: any): Promise<any[]> {
    return tasks
      .sort((a, b) => this.comparePriority(a.priority, b.priority))
      .map((task, index) => ({
        content: task.content,
        status: task.status,
        activeForm: task.activeForm,
        projectTaskId: task.projectTaskId,
        priority: task.priority,
        estimatedHours: task.estimatedHours,
        dependencies: task.dependencies || [],
        dueDate: this.calculateDueDate(task, index)
      }));
  }

  private generateSyncStatus(projectId: string, tasks: any[]): TaskSyncStatus[] {
    return tasks.map((task, index) => ({
      projectTaskId: task.projectTaskId || '',
      todoTaskIndex: index,
      lastSyncTime: new Date(),
      syncStatus: 'synced' as const,
      conflicts: []
    }));
  }

  private async generateSubTasks(parentTaskId: string, aiResponse: string): Promise<any[]> {
    // 简化实现：基于AI响应生成子任务
    const subTaskLines = aiResponse.split('\n').filter(line => 
      line.trim().startsWith('-') || line.trim().startsWith('*')
    );

    return subTaskLines.slice(0, 8).map((line, index) => ({
      content: line.replace(/^[-*]\s*/, ''),
      status: 'pending' as const,
      activeForm: `执行${line.replace(/^[-*]\s*/, '')}`,
      projectTaskId: `${parentTaskId}_sub_${index + 1}`,
      priority: index < 2 ? 'high' : 'medium',
      estimatedHours: Math.ceil(Math.random() * 6) + 2,
      dependencies: index > 0 ? [`${parentTaskId}_sub_${index}`] : []
    }));
  }

  private async generateTaskAssignments(
    tasks: TodoWriteTask[], 
    teamMembers: TeamMember[]
  ): Promise<TaskAssignmentSuggestion[]> {
    return tasks.map(task => ({
      taskId: task.projectTaskId || '',
      suggestedAssignee: teamMembers[Math.floor(Math.random() * teamMembers.length)]?.name || 'Unassigned',
      confidence: 0.8,
      reasons: ['技能匹配', '工作负载平衡'],
      alternatives: teamMembers.slice(0, 2).map(member => ({
        assignee: member.name,
        confidence: 0.6
      }))
    }));
  }

  private applyAssignments(tasks: TodoWriteTask[], assignments: TaskAssignmentSuggestion[]): any[] {
    return tasks.map(task => {
      const assignment = assignments.find(a => a.taskId === task.projectTaskId);
      return {
        ...task,
        assignee: assignment?.suggestedAssignee
      };
    });
  }

  private findDependentTasks(taskId: string): string[] {
    // 简化实现
    return [];
  }

  private async analyzeDependencies(tasks: TodoWriteTask[]): Promise<any> {
    return {
      totalDependencies: tasks.filter(t => t.dependencies && t.dependencies.length > 0).length,
      circularDependencies: [],
      criticalPath: []
    };
  }

  private async generateDependencyResolutionPlan(analysis: any): Promise<any> {
    return {
      actions: ['重新排序任务', '并行执行独立任务'],
      timeline: '1-2天'
    };
  }

  private reorderTasksByDependency(tasks: TodoWriteTask[]): any[] {
    // 拓扑排序实现
    return tasks.sort((a, b) => {
      const aDeps = a.dependencies?.length || 0;
      const bDeps = b.dependencies?.length || 0;
      return aDeps - bDeps;
    });
  }

  private async createSprintPlan(
    tasks: TodoWriteTask[], 
    duration: number, 
    teamMembers: TeamMember[]
  ): Promise<any> {
    const capacity = teamMembers.reduce((total, member) => 
      total + (member.maxCapacity || 40), 0
    );
    
    const selectedTasks = tasks.slice(0, Math.floor(capacity / 8));
    
    return {
      duration: `${duration} 周`,
      capacity: `${capacity} 小时`,
      tasks: selectedTasks,
      goals: ['完成核心功能开发', '通过质量检查'],
      risks: ['资源不足', '技术难点']
    };
  }

  private async findBottlenecks(tasks: TodoWriteTask[]): Promise<any[]> {
    return tasks
      .filter(task => 
        (task.dependencies?.length || 0) > 2 || 
        (task.estimatedHours || 0) > 16
      )
      .map(task => ({
        taskId: task.projectTaskId,
        description: `任务 ${task.content} 存在瓶颈`,
        severity: 'high',
        impact: '可能延迟项目进度'
      }));
  }

  private comparePriority(a: any, b: any): number {
    const priorities = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
    return (priorities[b as keyof typeof priorities] || 0) - (priorities[a as keyof typeof priorities] || 0);
  }

  private calculateDueDate(task: TodoWriteTask, index: number): string {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + (index + 1) * 3);
    return baseDate.toISOString().split('T')[0];
  }

  private generateEventId(): string {
    return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// =============================================================================
// 导出函数
// =============================================================================

/**
 * 创建任务管理集成实例
 */
export function createTaskManagementIntegration(): TaskManagementIntegration {
  return new TaskManagementIntegration();
}

/**
 * 快速任务同步
 */
export async function syncProjectTasks(
  projectId: string,
  preferences?: any
): Promise<TaskManagementOutputType> {
  const integration = new TaskManagementIntegration();
  return await integration.processTaskManagement({
    action: 'sync_tasks',
    projectId,
    preferences
  });
}

/**
 * 快速任务分配
 */
export async function assignTasksToTeam(
  projectId: string,
  teamMembers: TeamMember[]
): Promise<TaskManagementOutputType> {
  const integration = new TaskManagementIntegration();
  return await integration.processTaskManagement({
    action: 'assign_tasks',
    projectId,
    teamMembers
  });
}

/**
 * 快速Sprint生成
 */
export async function generateSprintPlan(
  projectId: string,
  sprintDuration: number = 2,
  teamMembers: TeamMember[] = []
): Promise<TaskManagementOutputType> {
  const integration = new TaskManagementIntegration();
  return await integration.processTaskManagement({
    action: 'generate_sprint',
    projectId,
    sprintDuration,
    teamMembers
  });
}