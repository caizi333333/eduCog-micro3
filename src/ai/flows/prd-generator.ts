'use server';
/**
 * @fileOverview PRD文档自动生成器
 * 
 * 核心功能:
 * - 基于项目需求自动生成标准化PRD文档
 * - 支持多种项目类型的模板化生成
 * - 智能内容分析和结构化输出
 * - 集成质量检查和版本管理
 * - 支持导出多种格式
 */

import { z } from 'zod';
import { SimpleAiClient } from '@/ai/simple-ai-client';
import { 
  Project, 
  ProjectType, 
  TaskPriority, 
  Risk, 
  QualityGate,
  PRDDocument 
} from './project-management-flow';

// =============================================================================
// PRD生成器类型定义
// =============================================================================

/**
 * PRD生成配置接口
 */
export interface PRDGenerationConfig {
  includeDetailedRequirements: boolean;
  includeUserStories: boolean;
  includeTechnicalSpecs: boolean;
  includeTestPlan: boolean;
  includeRiskAssessment: boolean;
  includeTimeline: boolean;
  includeAcceptanceCriteria: boolean;
  customSections?: string[];
  outputFormat: 'markdown' | 'html' | 'json';
  language: 'zh-CN' | 'en-US';
}

/**
 * 用户故事接口
 */
export interface UserStory {
  id: string;
  title: string;
  description: string;
  asA: string;      // 作为...
  iWant: string;    // 我想要...
  soThat: string;   // 以便于...
  priority: TaskPriority;
  acceptanceCriteria: string[];
  estimationPoints: number;
  dependencies: string[];
}

/**
 * 技术规格接口
 */
export interface TechnicalSpecification {
  architecture: {
    style: string;
    patterns: string[];
    components: string[];
  };
  technologies: {
    frontend: string[];
    backend: string[];
    database: string[];
    devOps: string[];
    testing: string[];
  };
  integrations: {
    external: string[];
    internal: string[];
  };
  performance: {
    responseTime: string;
    throughput: string;
    availability: string;
    scalability: string;
  };
  security: {
    authentication: string;
    authorization: string;
    dataEncryption: string;
    compliance: string[];
  };
}

/**
 * 测试策略接口
 */
export interface TestStrategy {
  testLevels: {
    unit: {
      coverage: number;
      tools: string[];
      approach: string;
    };
    integration: {
      approach: string;
      tools: string[];
      scope: string;
    };
    system: {
      approach: string;
      tools: string[];
      scope: string;
    };
    acceptance: {
      approach: string;
      criteria: string[];
      participants: string[];
    };
  };
  automationStrategy: {
    percentage: number;
    tools: string[];
    pipeline: string;
  };
  performanceTesting: {
    approach: string;
    tools: string[];
    criteria: string[];
  };
}

// =============================================================================
// PRD生成器输入输出类型
// =============================================================================

export const PRDGeneratorInput = z.object({
  project: z.any(), // Project类型
  config: z.object({
    includeDetailedRequirements: z.boolean().default(true),
    includeUserStories: z.boolean().default(true),
    includeTechnicalSpecs: z.boolean().default(true),
    includeTestPlan: z.boolean().default(true),
    includeRiskAssessment: z.boolean().default(true),
    includeTimeline: z.boolean().default(true),
    includeAcceptanceCriteria: z.boolean().default(true),
    customSections: z.array(z.string()).optional(),
    outputFormat: z.enum(['markdown', 'html', 'json']).default('markdown'),
    language: z.enum(['zh-CN', 'en-US']).default('zh-CN')
  }),
  additionalContext: z.string().optional()
});

export const PRDGeneratorOutput = z.object({
  success: z.boolean(),
  document: z.any(), // PRDDocument类型
  content: z.string(),
  metadata: z.object({
    version: z.string(),
    generatedAt: z.string(),
    wordCount: z.number(),
    sections: z.array(z.string()),
    quality: z.object({
      completeness: z.number(),
      clarity: z.number(),
      consistency: z.number(),
      overall: z.number()
    })
  }),
  warnings: z.array(z.string()),
  suggestions: z.array(z.string()),
  message: z.string()
});

export type PRDGeneratorInputType = z.infer<typeof PRDGeneratorInput>;
export type PRDGeneratorOutputType = z.infer<typeof PRDGeneratorOutput>;

// =============================================================================
// PRD生成器核心类
// =============================================================================

export class PRDGenerator {
  private aiClient: SimpleAiClient;
  private templates: Map<ProjectType, any> = new Map();
  private sectionGenerators: Map<string, Function> = new Map();

  constructor() {
    this.aiClient = new SimpleAiClient();
    this.initializeTemplates();
    this.initializeSectionGenerators();
  }

  /**
   * 初始化PRD模板
   */
  private initializeTemplates(): void {
    // 功能开发PRD模板
    this.templates.set(ProjectType.FEATURE_DEVELOPMENT, {
      sections: [
        'executive_summary',
        'project_overview',
        'user_analysis',
        'functional_requirements',
        'non_functional_requirements',
        'user_stories',
        'technical_specifications',
        'ui_ux_requirements',
        'integration_requirements',
        'data_requirements',
        'security_requirements',
        'performance_requirements',
        'testing_strategy',
        'deployment_strategy',
        'risk_assessment',
        'timeline',
        'acceptance_criteria',
        'quality_assurance',
        'maintenance_plan'
      ],
      focus: ['用户体验', '功能完整性', '性能优化', '可扩展性']
    });

    // Bug修复PRD模板
    this.templates.set(ProjectType.BUG_FIX, {
      sections: [
        'issue_summary',
        'problem_analysis',
        'root_cause_analysis',
        'solution_approach',
        'technical_solution',
        'testing_strategy',
        'rollback_plan',
        'risk_assessment',
        'timeline',
        'acceptance_criteria'
      ],
      focus: ['问题根因', '解决方案', '风险控制', '验证策略']
    });

    // 重构PRD模板
    this.templates.set(ProjectType.REFACTORING, {
      sections: [
        'refactoring_overview',
        'current_state_analysis',
        'target_architecture',
        'migration_strategy',
        'technical_approach',
        'testing_strategy',
        'rollback_plan',
        'risk_assessment',
        'timeline',
        'success_criteria'
      ],
      focus: ['架构改进', '代码质量', '性能提升', '可维护性']
    });
  }

  /**
   * 初始化章节生成器
   */
  private initializeSectionGenerators(): void {
    this.sectionGenerators.set('executive_summary', this.generateExecutiveSummary.bind(this));
    this.sectionGenerators.set('project_overview', this.generateProjectOverview.bind(this));
    this.sectionGenerators.set('user_analysis', this.generateUserAnalysis.bind(this));
    this.sectionGenerators.set('functional_requirements', this.generateFunctionalRequirements.bind(this));
    this.sectionGenerators.set('user_stories', this.generateUserStories.bind(this));
    this.sectionGenerators.set('technical_specifications', this.generateTechnicalSpecs.bind(this));
    this.sectionGenerators.set('testing_strategy', this.generateTestingStrategy.bind(this));
    this.sectionGenerators.set('risk_assessment', this.generateRiskAssessment.bind(this));
    this.sectionGenerators.set('timeline', this.generateTimeline.bind(this));
    this.sectionGenerators.set('acceptance_criteria', this.generateAcceptanceCriteria.bind(this));
  }

  /**
   * 生成PRD文档
   */
  public async generatePRD(input: PRDGeneratorInputType): Promise<PRDGeneratorOutputType> {
    try {
      const project = input.project as Project;
      const config = input.config;
      
      // 获取项目类型对应的模板
      const template = this.templates.get(project.type) || this.templates.get(ProjectType.FEATURE_DEVELOPMENT);
      
      // 生成PRD文档结构
      const prdDocument: PRDDocument = {
        projectId: project.id,
        title: `${project.name} - 产品需求文档`,
        version: '1.0',
        lastUpdated: new Date(),
        sections: {
          overview: '',
          objectives: [],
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

      // 生成各个章节内容
      const content = await this.generateFullDocument(project, template, config);
      
      // 评估文档质量
      const quality = await this.assessDocumentQuality(content);
      
      // 生成建议和警告
      const { warnings, suggestions } = this.generateFeedback(project, content, quality);

      return {
        success: true,
        document: prdDocument,
        content,
        metadata: {
          version: '1.0',
          generatedAt: new Date().toISOString(),
          wordCount: content.split(/\s+/).length,
          sections: template.sections,
          quality
        },
        warnings,
        suggestions,
        message: 'PRD文档生成成功'
      };
      
    } catch (error) {
      return {
        success: false,
        document: null,
        content: '',
        metadata: {
          version: '0.0',
          generatedAt: new Date().toISOString(),
          wordCount: 0,
          sections: [],
          quality: {
            completeness: 0,
            clarity: 0,
            consistency: 0,
            overall: 0
          }
        },
        warnings: [`生成失败: ${error instanceof Error ? error.message : 'Unknown error'}`],
        suggestions: ['检查输入参数', '重新尝试生成'],
        message: '文档生成失败'
      };
    }
  }

  /**
   * 生成完整文档内容
   */
  private async generateFullDocument(
    project: Project,
    template: any,
    config: PRDGenerationConfig
  ): Promise<string> {
    let content = '';
    
    // 添加文档头部
    content += this.generateDocumentHeader(project);
    
    // 生成各个章节
    for (const section of template.sections) {
      if (this.shouldIncludeSection(section, config)) {
        const sectionContent = await this.generateSection(section, project, config);
        content += sectionContent + '\n\n';
      }
    }
    
    // 添加自定义章节
    if (config.customSections) {
      for (const customSection of config.customSections) {
        const sectionContent = await this.generateCustomSection(customSection, project);
        content += sectionContent + '\n\n';
      }
    }
    
    return content;
  }

  /**
   * 生成文档头部
   */
  private generateDocumentHeader(project: Project): string {
    return `# ${project.name} - 产品需求文档 (PRD)

**项目编号**: ${project.id}  
**文档版本**: 1.0  
**创建日期**: ${new Date().toLocaleDateString('zh-CN')}  
**项目类型**: ${this.getProjectTypeLabel(project.type)}  
**优先级**: ${this.getPriorityLabel(project.priority)}  

---

`;
  }

  /**
   * 生成指定章节
   */
  private async generateSection(
    section: string,
    project: Project,
    config: PRDGenerationConfig
  ): Promise<string> {
    const generator = this.sectionGenerators.get(section);
    if (generator) {
      return await generator(project, config);
    } else {
      return await this.generateGenericSection(section, project);
    }
  }

  /**
   * 生成执行摘要
   */
  private async generateExecutiveSummary(project: Project, config: PRDGenerationConfig): Promise<string> {
    const prompt = `
作为产品经理，请为以下项目生成专业的执行摘要：

项目名称: ${project.name}
项目描述: ${project.description}
项目类型: ${project.type}
业务价值: ${project.epics.map(e => e.businessValue).join('; ')}

请生成包含以下要点的执行摘要：
1. 项目背景和问题陈述
2. 解决方案概述
3. 关键业务价值
4. 项目范围和目标
5. 预期成果和影响

语言要求: 专业、简洁、有说服力
`;

    const aiResponse = await this.aiClient.chat(prompt);
    const responseText = aiResponse.answer;

    return `## 执行摘要

${responseText}

### 关键指标
- **项目周期**: ${this.calculateProjectDuration(project)}
- **预估投入**: ${project.estimatedHours} 小时
- **涉及团队**: ${project.stakeholders.length} 个利益相关方
- **风险等级**: ${this.calculateRiskLevel(project.risks)}

`;
  }

  /**
   * 生成项目概述
   */
  private async generateProjectOverview(project: Project, config: PRDGenerationConfig): Promise<string> {
    return `## 项目概述

### 项目背景
${project.description}

### 项目目标
${project.successCriteria.map(criteria => `- ${criteria}`).join('\n')}

### 项目范围
#### 包含范围
${project.epics.map(epic => `- ${epic.title}: ${epic.description}`).join('\n')}

#### 不包含范围
- 第三方系统的修改或升级
- 数据迁移服务
- 用户培训和支持服务
- 硬件采购和部署

### 利益相关者
${project.stakeholders.map(stakeholder => `- ${stakeholder}`).join('\n')}

`;
  }

  /**
   * 生成用户分析
   */
  private async generateUserAnalysis(project: Project, config: PRDGenerationConfig): Promise<string> {
    const prompt = `
作为用户研究专家，请为以下项目生成用户分析：

项目: ${project.name}
描述: ${project.description}

请提供：
1. 目标用户群体画像
2. 用户需求分析
3. 使用场景描述
4. 用户痛点识别
5. 解决方案价值主张
`;

    const aiResponse = await this.aiClient.chat(prompt);
    const responseText = aiResponse.answer;

    return `## 用户分析

${responseText}

`;
  }

  /**
   * 生成功能需求
   */
  private async generateFunctionalRequirements(project: Project, config: PRDGenerationConfig): Promise<string> {
    let content = `## 功能需求

### 核心功能
`;

    let requirementId = 1;
    for (const epic of project.epics) {
      content += `\n### ${epic.title}\n`;
      content += `**描述**: ${epic.description}\n`;
      content += `**业务价值**: ${epic.businessValue}\n\n`;

      for (const feature of epic.features) {
        content += `#### FR-${requirementId.toString().padStart(3, '0')}: ${feature.title}\n`;
        content += `**描述**: ${feature.description}\n`;
        content += `**优先级**: ${this.getPriorityLabel(feature.priority)}\n`;
        
        if (feature.acceptanceCriteria.length > 0) {
          content += `**验收标准**:\n`;
          content += feature.acceptanceCriteria.map(criteria => `- ${criteria}`).join('\n') + '\n';
        }
        
        content += '\n';
        requirementId++;
      }
    }

    return content;
  }

  /**
   * 生成用户故事
   */
  private async generateUserStories(project: Project, config: PRDGenerationConfig): Promise<string> {
    const prompt = `
作为敏捷开发专家，请为以下项目生成用户故事：

项目: ${project.name}
功能列表: ${project.epics.map(e => e.features.map(f => f.title).join(', ')).join('; ')}

请为每个功能生成标准的用户故事，格式为：
"作为[用户角色]，我想要[功能描述]，以便于[业务价值]"

并为每个用户故事提供详细的验收标准。
`;

    const aiResponse = await this.aiClient.chat(prompt);
    const responseText = aiResponse.answer;

    return `## 用户故事

${responseText}

`;
  }

  /**
   * 生成技术规格
   */
  private async generateTechnicalSpecs(project: Project, config: PRDGenerationConfig): Promise<string> {
    const prompt = `
作为技术架构师，请为以下项目生成技术规格说明：

项目: ${project.name}
类型: ${project.type}
约束条件: ${project.constraints.join(', ')}

请提供：
1. 系统架构设计
2. 技术栈选择和理由
3. 数据库设计要点
4. API设计原则
5. 安全考虑
6. 性能要求
7. 部署策略
`;

    const aiResponse = await this.aiClient.chat(prompt);
    const responseText = aiResponse.answer;

    return `## 技术规格

${responseText}

### 技术约束
${project.constraints.map(constraint => `- ${constraint}`).join('\n')}

`;
  }

  /**
   * 生成测试策略
   */
  private async generateTestingStrategy(project: Project, config: PRDGenerationConfig): Promise<string> {
    return `## 测试策略

### 测试层级

#### 单元测试
- **覆盖率要求**: 80%以上
- **工具**: Jest, React Testing Library
- **责任人**: 开发团队

#### 集成测试
- **范围**: API接口、数据库集成、第三方服务
- **工具**: Postman, Jest
- **责任人**: QA团队

#### 系统测试
- **范围**: 端到端功能测试
- **工具**: Cypress, Selenium
- **责任人**: QA团队

#### 用户验收测试
- **范围**: 业务流程验证
- **参与者**: 产品经理、业务用户
- **验收标准**: 基于用户故事的验收条件

### 测试环境
- **开发环境**: 开发人员本地测试
- **测试环境**: QA团队功能测试
- **预生产环境**: 性能测试和用户验收
- **生产环境**: 监控和问题响应

### 测试数据管理
- 测试数据的准备和维护策略
- 敏感数据的脱敏处理
- 测试数据的版本控制

`;
  }

  /**
   * 生成风险评估
   */
  private async generateRiskAssessment(project: Project, config: PRDGenerationConfig): Promise<string> {
    let content = `## 风险评估

### 已识别风险

`;

    if (project.risks.length > 0) {
      for (const risk of project.risks) {
        content += `#### ${risk.title}\n`;
        content += `- **描述**: ${risk.description}\n`;
        content += `- **发生概率**: ${risk.probability}\n`;
        content += `- **影响程度**: ${risk.impact}\n`;
        content += `- **风险等级**: ${risk.severity}\n`;
        content += `- **缓解措施**: ${risk.mitigation}\n`;
        content += `- **应急预案**: ${risk.contingency}\n`;
        content += `- **责任人**: ${risk.owner}\n\n`;
      }
    } else {
      content += `暂未识别到特定风险，建议在项目执行过程中持续进行风险识别和评估。

### 通用风险类别
- **技术风险**: 新技术学习曲线、技术方案可行性
- **资源风险**: 人员可用性、技能匹配度
- **时间风险**: 需求变更、外部依赖延迟
- **质量风险**: 测试不充分、性能不达标

`;
    }

    content += `### 风险监控
- 每周风险评估会议
- 风险状态跟踪表
- 风险升级机制

`;

    return content;
  }

  /**
   * 生成时间计划
   */
  private async generateTimeline(project: Project, config: PRDGenerationConfig): Promise<string> {
    const startDate = project.startDate;
    const endDate = project.targetDate;
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    return `## 项目时间计划

### 项目周期
- **开始日期**: ${startDate.toLocaleDateString('zh-CN')}
- **目标完成日期**: ${endDate.toLocaleDateString('zh-CN')}
- **总工期**: ${totalDays} 天

### 里程碑计划

#### 阶段1: 项目启动 (第1-2周)
- 项目启动会议
- 需求确认
- 团队组建
- 项目计划制定

#### 阶段2: 详细规划 (第3-4周)
- 详细需求分析
- 系统设计
- 技术方案评审
- 开发环境搭建

#### 阶段3: 开发实施 (第5-10周)
- 核心功能开发
- 单元测试
- 集成测试
- 代码评审

#### 阶段4: 测试验收 (第11-12周)
- 系统测试
- 用户验收测试
- 部署准备
- 上线发布

### 关键路径
${this.generateCriticalPath(project)}

`;
  }

  /**
   * 生成验收标准
   */
  private async generateAcceptanceCriteria(project: Project, config: PRDGenerationConfig): Promise<string> {
    let content = `## 验收标准

### 整体验收标准
${project.successCriteria.map(criteria => `- ${criteria}`).join('\n')}

### 功能验收标准

`;

    for (const epic of project.epics) {
      content += `#### ${epic.title}\n`;
      for (const feature of epic.features) {
        content += `**${feature.title}**\n`;
        if (feature.acceptanceCriteria.length > 0) {
          content += feature.acceptanceCriteria.map(criteria => `- ${criteria}`).join('\n') + '\n';
        } else {
          content += '- 功能正常运行，满足业务需求\n- 通过所有相关测试用例\n- 代码质量符合规范\n';
        }
        content += '\n';
      }
    }

    content += `### 非功能性验收标准
- **性能**: 响应时间 < 2秒，并发用户 > 100
- **可用性**: 系统可用性 > 99.5%
- **安全性**: 通过安全测试，无高危漏洞
- **兼容性**: 支持主流浏览器和设备
- **可维护性**: 代码覆盖率 > 80%，文档完整

`;

    return content;
  }

  /**
   * 生成通用章节
   */
  private async generateGenericSection(section: string, project: Project): Promise<string> {
    const prompt = `
请为项目"${project.name}"生成"${section}"章节的内容。
项目描述: ${project.description}
项目类型: ${project.type}

请生成专业、结构化的内容。
`;

    const aiResponse = await this.aiClient.chat(prompt);
    const responseText = aiResponse.answer;
    
    return `## ${section.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}

${responseText}

`;
  }

  /**
   * 生成自定义章节
   */
  private async generateCustomSection(sectionName: string, project: Project): Promise<string> {
    return await this.generateGenericSection(sectionName, project);
  }

  /**
   * 评估文档质量
   */
  private async assessDocumentQuality(content: string): Promise<any> {
    const wordCount = content.split(/\s+/).length;
    const sectionCount = (content.match(/^##/gm) || []).length;
    
    // 简化的质量评估
    const completeness = Math.min(100, (wordCount / 1000) * 100);
    const clarity = sectionCount > 5 ? 85 : 60;
    const consistency = 80; // 基于模板生成，一致性较高
    const overall = (completeness + clarity + consistency) / 3;

    return {
      completeness: Math.round(completeness),
      clarity: Math.round(clarity),
      consistency: Math.round(consistency),
      overall: Math.round(overall)
    };
  }

  /**
   * 生成反馈建议
   */
  private generateFeedback(project: Project, content: string, quality: any): { warnings: string[], suggestions: string[] } {
    const warnings: string[] = [];
    const suggestions: string[] = [];

    if (quality.overall < 60) {
      warnings.push('文档质量评分较低，建议进一步完善');
    }

    if (project.risks.length === 0) {
      warnings.push('未识别到项目风险，建议进行风险分析');
    }

    if (project.successCriteria.length === 0) {
      warnings.push('缺少明确的成功标准定义');
    }

    suggestions.push('建议与利益相关者评审PRD内容');
    suggestions.push('建议定期更新PRD文档版本');
    suggestions.push('建议建立需求变更管理流程');

    return { warnings, suggestions };
  }

  /**
   * 辅助方法
   */
  private shouldIncludeSection(section: string, config: PRDGenerationConfig): boolean {
    const sectionConfigMap: { [key: string]: keyof PRDGenerationConfig } = {
      'functional_requirements': 'includeDetailedRequirements',
      'user_stories': 'includeUserStories',
      'technical_specifications': 'includeTechnicalSpecs',
      'testing_strategy': 'includeTestPlan',
      'risk_assessment': 'includeRiskAssessment',
      'timeline': 'includeTimeline',
      'acceptance_criteria': 'includeAcceptanceCriteria'
    };

    const configKey = sectionConfigMap[section];
    if (configKey) {
      return config[configKey] as boolean;
    }
    
    return true; // 默认包含所有章节
  }

  private getProjectTypeLabel(type: ProjectType): string {
    const labels = {
      [ProjectType.FEATURE_DEVELOPMENT]: '功能开发',
      [ProjectType.BUG_FIX]: 'Bug修复',
      [ProjectType.REFACTORING]: '代码重构',
      [ProjectType.OPTIMIZATION]: '性能优化',
      [ProjectType.DOCUMENTATION]: '文档编写',
      [ProjectType.RESEARCH]: '技术调研',
      [ProjectType.INTEGRATION]: '系统集成',
      [ProjectType.TESTING]: '测试相关'
    };
    return labels[type] || type;
  }

  private getPriorityLabel(priority: TaskPriority): string {
    const labels = {
      [TaskPriority.CRITICAL]: '关键',
      [TaskPriority.HIGH]: '高',
      [TaskPriority.MEDIUM]: '中',
      [TaskPriority.LOW]: '低'
    };
    return labels[priority] || priority;
  }

  private calculateProjectDuration(project: Project): string {
    const startDate = project.startDate;
    const endDate = project.targetDate;
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const weeks = Math.ceil(days / 7);
    return `${weeks} 周 (${days} 天)`;
  }

  private calculateRiskLevel(risks: Risk[]): string {
    if (risks.length === 0) return '低';
    
    const criticalRisks = risks.filter(r => r.severity === 'critical').length;
    const highRisks = risks.filter(r => r.severity === 'high').length;
    
    if (criticalRisks > 0) return '高';
    if (highRisks > 1) return '中高';
    if (highRisks > 0) return '中';
    return '低';
  }

  private generateCriticalPath(project: Project): string {
    // 简化实现
    const criticalTasks = project.epics.flatMap(epic => 
      epic.features.filter(f => f.priority === TaskPriority.CRITICAL).map(f => f.title)
    );
    
    if (criticalTasks.length === 0) {
      return '- 待识别关键路径任务';
    }
    
    return criticalTasks.map(task => `- ${task}`).join('\n');
  }
}

// =============================================================================
// 导出函数
// =============================================================================

/**
 * 快速生成PRD文档
 */
export async function generatePRD(
  project: Project,
  config?: Partial<PRDGenerationConfig>
): Promise<PRDGeneratorOutputType> {
  const generator = new PRDGenerator();
  
  const fullConfig: PRDGenerationConfig = {
    includeDetailedRequirements: true,
    includeUserStories: true,
    includeTechnicalSpecs: true,
    includeTestPlan: true,
    includeRiskAssessment: true,
    includeTimeline: true,
    includeAcceptanceCriteria: true,
    outputFormat: 'markdown',
    language: 'zh-CN',
    ...config
  };

  return await generator.generatePRD({
    project,
    config: fullConfig
  });
}

/**
 * 创建PRD生成器实例
 */
export function createPRDGenerator(): PRDGenerator {
  return new PRDGenerator();
}