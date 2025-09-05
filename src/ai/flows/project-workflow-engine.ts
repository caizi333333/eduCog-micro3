'use server';
/**
 * @fileOverview 项目管理工作流引擎
 * 
 * 核心功能:
 * - 4阶段标准项目管理流程
 * - 任务依赖管理和调度
 * - 与TodoWrite深度集成
 * - 自动化质量检查点
 * - 进度监控和报告
 */

import { 
  ProjectPhase, 
  TaskStatus, 
  TaskPriority,
  Project, 
  Task, 
  Feature, 
  Epic,
  QualityGate,
  QualityCheckItem 
} from './project-management-flow';

// =============================================================================
// 工作流引擎核心类型
// =============================================================================

/**
 * 工作流状态接口
 */
export interface WorkflowState {
  projectId: string;
  currentPhase: ProjectPhase;
  phaseStartDate: Date;
  completedTasks: number;
  totalTasks: number;
  blockedTasks: string[];
  criticalPath: string[];
  nextMilestones: string[];
  qualityGatesPassed: number;
  totalQualityGates: number;
}

/**
 * 阶段转换条件接口
 */
export interface PhaseTransitionCriteria {
  phase: ProjectPhase;
  requiredCompletionPercentage: number;
  mandatoryTasks: string[];
  qualityGatesRequired: string[];
  approvalRequired: boolean;
  exitCriteria: string[];
}

/**
 * 工作流事件接口
 */
export interface WorkflowEvent {
  id: string;
  projectId: string;
  eventType: 'task_completed' | 'task_blocked' | 'phase_transition' | 'quality_gate_failed' | 'milestone_reached';
  timestamp: Date;
  details: any;
  triggeredActions: string[];
}

/**
 * TodoWrite任务映射接口
 */
export interface TodoWriteTask {
  content: string;
  status: 'pending' | 'in_progress' | 'completed';
  activeForm: string;
  projectTaskId?: string;
  priority?: TaskPriority;
  dependencies?: string[];
  estimatedHours?: number;
}

// =============================================================================
// 工作流引擎实现
// =============================================================================

export class ProjectWorkflowEngine {
  private workflowStates: Map<string, WorkflowState> = new Map();
  private phaseTemplates: Map<ProjectPhase, PhaseTransitionCriteria> = new Map();
  private eventLog: WorkflowEvent[] = [];

  constructor() {
    this.initializePhaseTemplates();
  }

  /**
   * 初始化阶段转换模板
   */
  private initializePhaseTemplates(): void {
    // 项目启动阶段
    this.phaseTemplates.set(ProjectPhase.INITIATION, {
      phase: ProjectPhase.INITIATION,
      requiredCompletionPercentage: 100,
      mandatoryTasks: [
        'project_charter_approved',
        'stakeholder_analysis_completed',
        'initial_requirements_gathered'
      ],
      qualityGatesRequired: ['initiation_review'],
      approvalRequired: true,
      exitCriteria: [
        '项目章程获得批准',
        '项目团队组建完成',
        '初步需求收集完成',
        '项目范围明确定义'
      ]
    });

    // 详细规划阶段
    this.phaseTemplates.set(ProjectPhase.PLANNING, {
      phase: ProjectPhase.PLANNING,
      requiredCompletionPercentage: 90,
      mandatoryTasks: [
        'detailed_requirements_analysis',
        'work_breakdown_structure',
        'resource_planning',
        'risk_assessment',
        'project_schedule'
      ],
      qualityGatesRequired: ['planning_review', 'design_review'],
      approvalRequired: true,
      exitCriteria: [
        '详细项目计划制定完成',
        '资源分配计划确定',
        '风险管理计划制定',
        '质量保证计划制定'
      ]
    });

    // 执行监控阶段
    this.phaseTemplates.set(ProjectPhase.EXECUTION, {
      phase: ProjectPhase.EXECUTION,
      requiredCompletionPercentage: 95,
      mandatoryTasks: [
        'core_development_completed',
        'unit_tests_passed',
        'integration_tests_passed',
        'code_review_completed'
      ],
      qualityGatesRequired: ['code_quality_gate', 'security_review'],
      approvalRequired: false,
      exitCriteria: [
        '所有功能开发完成',
        '代码质量标准达标',
        '测试覆盖率达到要求',
        '文档更新完成'
      ]
    });

    // 交付验收阶段
    this.phaseTemplates.set(ProjectPhase.DELIVERY, {
      phase: ProjectPhase.DELIVERY,
      requiredCompletionPercentage: 100,
      mandatoryTasks: [
        'user_acceptance_testing',
        'deployment_preparation',
        'production_deployment',
        'post_deployment_verification'
      ],
      qualityGatesRequired: ['delivery_review', 'production_readiness'],
      approvalRequired: true,
      exitCriteria: [
        '用户验收测试通过',
        '生产环境部署成功',
        '项目交付物移交完成',
        '项目总结和经验教训整理'
      ]
    });
  }

  /**
   * 初始化项目工作流
   */
  public initializeProjectWorkflow(project: Project): WorkflowState {
    const workflowState: WorkflowState = {
      projectId: project.id,
      currentPhase: ProjectPhase.INITIATION,
      phaseStartDate: new Date(),
      completedTasks: 0,
      totalTasks: this.calculateTotalTasks(project),
      blockedTasks: [],
      criticalPath: this.calculateCriticalPath(project),
      nextMilestones: this.getNextMilestones(project, ProjectPhase.INITIATION),
      qualityGatesPassed: 0,
      totalQualityGates: this.calculateTotalQualityGates(project)
    };

    this.workflowStates.set(project.id, workflowState);
    return workflowState;
  }

  /**
   * 获取项目的TodoWrite任务列表
   */
  public getProjectTodoTasks(projectId: string, phase?: ProjectPhase): TodoWriteTask[] {
    const state = this.workflowStates.get(projectId);
    if (!state) {
      throw new Error('项目工作流状态未找到');
    }

    const currentPhase = phase || state.currentPhase;
    return this.generatePhaseSpecificTasks(projectId, currentPhase);
  }

  /**
   * 根据阶段生成特定的TodoWrite任务
   */
  private generatePhaseSpecificTasks(projectId: string, phase: ProjectPhase): TodoWriteTask[] {
    const tasks: TodoWriteTask[] = [];

    switch (phase) {
      case ProjectPhase.INITIATION:
        tasks.push(
          {
            content: '召开项目启动会议，确认项目目标和范围',
            status: 'pending',
            activeForm: '召开项目启动会议',
            projectTaskId: 'init_kickoff_meeting',
            priority: TaskPriority.HIGH,
            estimatedHours: 2
          },
          {
            content: '进行利益相关者分析和沟通计划制定',
            status: 'pending',
            activeForm: '进行利益相关者分析',
            projectTaskId: 'stakeholder_analysis',
            priority: TaskPriority.HIGH,
            estimatedHours: 4
          },
          {
            content: '制定项目章程并获得批准',
            status: 'pending',
            activeForm: '制定项目章程',
            projectTaskId: 'project_charter',
            priority: TaskPriority.CRITICAL,
            estimatedHours: 8
          },
          {
            content: '组建项目团队并分配角色',
            status: 'pending',
            activeForm: '组建项目团队',
            projectTaskId: 'team_formation',
            priority: TaskPriority.HIGH,
            estimatedHours: 4
          }
        );
        break;

      case ProjectPhase.PLANNING:
        tasks.push(
          {
            content: '进行详细需求分析和用户故事编写',
            status: 'pending',
            activeForm: '进行详细需求分析',
            projectTaskId: 'requirements_analysis',
            priority: TaskPriority.CRITICAL,
            estimatedHours: 16
          },
          {
            content: '创建工作分解结构(WBS)和任务列表',
            status: 'pending',
            activeForm: '创建工作分解结构',
            projectTaskId: 'create_wbs',
            priority: TaskPriority.HIGH,
            estimatedHours: 12
          },
          {
            content: '制定详细项目计划和时间表',
            status: 'pending',
            activeForm: '制定项目计划',
            projectTaskId: 'project_schedule',
            priority: TaskPriority.HIGH,
            estimatedHours: 8
          },
          {
            content: '进行风险识别和评估',
            status: 'pending',
            activeForm: '进行风险评估',
            projectTaskId: 'risk_assessment',
            priority: TaskPriority.MEDIUM,
            dependencies: ['requirements_analysis'],
            estimatedHours: 6
          },
          {
            content: '设计系统架构和技术方案',
            status: 'pending',
            activeForm: '设计系统架构',
            projectTaskId: 'architecture_design',
            priority: TaskPriority.CRITICAL,
            dependencies: ['requirements_analysis'],
            estimatedHours: 20
          }
        );
        break;

      case ProjectPhase.EXECUTION:
        tasks.push(
          {
            content: '设置开发环境和CI/CD流水线',
            status: 'pending',
            activeForm: '设置开发环境',
            projectTaskId: 'setup_dev_env',
            priority: TaskPriority.HIGH,
            estimatedHours: 8
          },
          {
            content: '实现核心功能模块',
            status: 'pending',
            activeForm: '实现核心功能',
            projectTaskId: 'core_development',
            priority: TaskPriority.CRITICAL,
            dependencies: ['setup_dev_env'],
            estimatedHours: 80
          },
          {
            content: '编写和执行单元测试',
            status: 'pending',
            activeForm: '编写单元测试',
            projectTaskId: 'unit_testing',
            priority: TaskPriority.HIGH,
            dependencies: ['core_development'],
            estimatedHours: 24
          },
          {
            content: '进行代码评审和质量检查',
            status: 'pending',
            activeForm: '进行代码评审',
            projectTaskId: 'code_review',
            priority: TaskPriority.HIGH,
            dependencies: ['unit_testing'],
            estimatedHours: 16
          },
          {
            content: '执行集成测试和系统测试',
            status: 'pending',
            activeForm: '执行集成测试',
            projectTaskId: 'integration_testing',
            priority: TaskPriority.HIGH,
            dependencies: ['code_review'],
            estimatedHours: 32
          }
        );
        break;

      case ProjectPhase.DELIVERY:
        tasks.push(
          {
            content: '准备生产环境和部署脚本',
            status: 'pending',
            activeForm: '准备生产环境',
            projectTaskId: 'prod_env_setup',
            priority: TaskPriority.HIGH,
            estimatedHours: 12
          },
          {
            content: '执行用户验收测试(UAT)',
            status: 'pending',
            activeForm: '执行用户验收测试',
            projectTaskId: 'user_acceptance_testing',
            priority: TaskPriority.CRITICAL,
            estimatedHours: 24
          },
          {
            content: '进行生产环境部署',
            status: 'pending',
            activeForm: '进行生产部署',
            projectTaskId: 'production_deployment',
            priority: TaskPriority.CRITICAL,
            dependencies: ['prod_env_setup', 'user_acceptance_testing'],
            estimatedHours: 8
          },
          {
            content: '执行部署后验证和监控',
            status: 'pending',
            activeForm: '执行部署验证',
            projectTaskId: 'post_deploy_verification',
            priority: TaskPriority.HIGH,
            dependencies: ['production_deployment'],
            estimatedHours: 4
          },
          {
            content: '完成项目交付物移交和文档归档',
            status: 'pending',
            activeForm: '完成项目移交',
            projectTaskId: 'project_handover',
            priority: TaskPriority.MEDIUM,
            dependencies: ['post_deploy_verification'],
            estimatedHours: 8
          }
        );
        break;
    }

    return tasks;
  }

  /**
   * 更新任务状态
   */
  public updateTaskStatus(projectId: string, taskId: string, status: TaskStatus): void {
    const state = this.workflowStates.get(projectId);
    if (!state) {
      throw new Error('项目工作流状态未找到');
    }

    // 记录工作流事件
    const event: WorkflowEvent = {
      id: this.generateEventId(),
      projectId,
      eventType: status === TaskStatus.COMPLETED ? 'task_completed' : 
                 status === TaskStatus.BLOCKED ? 'task_blocked' : 'task_completed',
      timestamp: new Date(),
      details: { taskId, newStatus: status },
      triggeredActions: []
    };

    // 更新状态统计
    if (status === TaskStatus.COMPLETED) {
      state.completedTasks++;
      event.triggeredActions.push('increment_completed_tasks');
    } else if (status === TaskStatus.BLOCKED) {
      state.blockedTasks.push(taskId);
      event.triggeredActions.push('add_to_blocked_tasks');
    }

    this.eventLog.push(event);
    this.workflowStates.set(projectId, state);

    // 检查是否满足阶段转换条件
    this.checkPhaseTransition(projectId);
  }

  /**
   * 检查阶段转换条件
   */
  private checkPhaseTransition(projectId: string): void {
    const state = this.workflowStates.get(projectId);
    if (!state) return;

    const criteria = this.phaseTemplates.get(state.currentPhase);
    if (!criteria) return;

    const completionPercentage = (state.completedTasks / state.totalTasks) * 100;
    
    if (completionPercentage >= criteria.requiredCompletionPercentage &&
        state.qualityGatesPassed >= criteria.qualityGatesRequired.length) {
      
      this.triggerPhaseTransition(projectId);
    }
  }

  /**
   * 触发阶段转换
   */
  private triggerPhaseTransition(projectId: string): void {
    const state = this.workflowStates.get(projectId);
    if (!state) return;

    const nextPhase = this.getNextPhase(state.currentPhase);
    if (!nextPhase) return;

    // 更新状态
    state.currentPhase = nextPhase;
    state.phaseStartDate = new Date();
    
    // 记录事件
    const event: WorkflowEvent = {
      id: this.generateEventId(),
      projectId,
      eventType: 'phase_transition',
      timestamp: new Date(),
      details: { 
        fromPhase: this.getPreviousPhase(nextPhase),
        toPhase: nextPhase 
      },
      triggeredActions: ['phase_transition', 'update_milestones', 'generate_new_tasks']
    };

    this.eventLog.push(event);
    this.workflowStates.set(projectId, state);
  }

  /**
   * 获取下一个项目阶段
   */
  private getNextPhase(currentPhase: ProjectPhase): ProjectPhase | null {
    const phases = [
      ProjectPhase.INITIATION,
      ProjectPhase.PLANNING,
      ProjectPhase.EXECUTION,
      ProjectPhase.DELIVERY
    ];
    
    const currentIndex = phases.indexOf(currentPhase);
    return currentIndex < phases.length - 1 ? phases[currentIndex + 1] : null;
  }

  /**
   * 获取上一个项目阶段
   */
  private getPreviousPhase(currentPhase: ProjectPhase): ProjectPhase | null {
    const phases = [
      ProjectPhase.INITIATION,
      ProjectPhase.PLANNING,
      ProjectPhase.EXECUTION,
      ProjectPhase.DELIVERY
    ];
    
    const currentIndex = phases.indexOf(currentPhase);
    return currentIndex > 0 ? phases[currentIndex - 1] : null;
  }

  /**
   * 获取项目进度报告
   */
  public getProgressReport(projectId: string): any {
    const state = this.workflowStates.get(projectId);
    if (!state) {
      throw new Error('项目工作流状态未找到');
    }

    const recentEvents = this.eventLog
      .filter(e => e.projectId === projectId)
      .slice(-10)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    return {
      projectId,
      currentPhase: state.currentPhase,
      overallProgress: {
        completedTasks: state.completedTasks,
        totalTasks: state.totalTasks,
        completionPercentage: Math.round((state.completedTasks / state.totalTasks) * 100)
      },
      qualityProgress: {
        passedGates: state.qualityGatesPassed,
        totalGates: state.totalQualityGates,
        qualityScore: Math.round((state.qualityGatesPassed / state.totalQualityGates) * 100)
      },
      blockedTasks: state.blockedTasks,
      criticalPath: state.criticalPath,
      nextMilestones: state.nextMilestones,
      recentActivity: recentEvents,
      phaseStartDate: state.phaseStartDate,
      recommendations: this.generateRecommendations(state)
    };
  }

  /**
   * 生成项目建议
   */
  private generateRecommendations(state: WorkflowState): string[] {
    const recommendations: string[] = [];

    if (state.blockedTasks.length > 0) {
      recommendations.push(`有${state.blockedTasks.length}个任务被阻塞，需要及时解决`);
    }

    const completionRate = (state.completedTasks / state.totalTasks) * 100;
    if (completionRate < 50 && state.currentPhase === ProjectPhase.EXECUTION) {
      recommendations.push('项目执行进度偏慢，建议增加资源投入或重新评估时间安排');
    }

    const qualityRate = (state.qualityGatesPassed / state.totalQualityGates) * 100;
    if (qualityRate < 80) {
      recommendations.push('质量检查点通过率偏低，建议加强质量管控措施');
    }

    return recommendations;
  }

  /**
   * 辅助方法：计算项目总任务数
   */
  private calculateTotalTasks(project: Project): number {
    return project.epics.reduce((total, epic) => {
      return total + epic.features.reduce((featureTotal, feature) => {
        return featureTotal + feature.tasks.length;
      }, 0);
    }, 0);
  }

  /**
   * 辅助方法：计算关键路径
   */
  private calculateCriticalPath(project: Project): string[] {
    // 简化实现，实际应该使用网络图算法
    const criticalTasks: string[] = [];
    
    project.epics.forEach(epic => {
      epic.features.forEach(feature => {
        feature.tasks
          .filter(task => task.priority === TaskPriority.CRITICAL)
          .forEach(task => criticalTasks.push(task.id));
      });
    });

    return criticalTasks;
  }

  /**
   * 辅助方法：获取下一个里程碑
   */
  private getNextMilestones(project: Project, phase: ProjectPhase): string[] {
    const milestones: string[] = [];
    
    switch (phase) {
      case ProjectPhase.INITIATION:
        milestones.push('项目章程批准', '团队组建完成');
        break;
      case ProjectPhase.PLANNING:
        milestones.push('详细计划完成', '设计评审通过');
        break;
      case ProjectPhase.EXECUTION:
        milestones.push('核心功能完成', '测试阶段完成');
        break;
      case ProjectPhase.DELIVERY:
        milestones.push('用户验收完成', '生产部署完成');
        break;
    }

    return milestones;
  }

  /**
   * 辅助方法：计算总质量检查点数
   */
  private calculateTotalQualityGates(project: Project): number {
    // 每个阶段至少有一个质量检查点
    return 4;
  }

  /**
   * 辅助方法：生成事件ID
   */
  private generateEventId(): string {
    return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// =============================================================================
// 导出的便捷函数
// =============================================================================

/**
 * 创建工作流引擎实例
 */
export function createWorkflowEngine(): ProjectWorkflowEngine {
  return new ProjectWorkflowEngine();
}

/**
 * 获取标准项目阶段列表
 */
export function getProjectPhases(): ProjectPhase[] {
  return [
    ProjectPhase.INITIATION,
    ProjectPhase.PLANNING,
    ProjectPhase.EXECUTION,
    ProjectPhase.DELIVERY
  ];
}

/**
 * 获取阶段描述
 */
export function getPhaseDescription(phase: ProjectPhase): string {
  const descriptions = {
    [ProjectPhase.INITIATION]: '项目启动 - 确定项目目标、范围和团队',
    [ProjectPhase.PLANNING]: '详细规划 - 制定详细计划、设计方案和风险评估',
    [ProjectPhase.EXECUTION]: '执行监控 - 实施项目计划、开发和测试',
    [ProjectPhase.DELIVERY]: '交付验收 - 部署、验收和项目收尾'
  };
  
  return descriptions[phase] || '未知阶段';
}