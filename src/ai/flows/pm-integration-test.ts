/**
 * @fileOverview PM子代理系统集成测试
 * 
 * 这个文件包含完整的集成测试用例，验证：
 * - 系统各组件的正常工作
 * - 组件之间的集成
 * - TodoWrite工具的深度集成
 * - 错误处理和边界情况
 * - 性能和可靠性
 */

import { 
  createPMAgentSystem,
  executePMCommand,
  PMSystemInputType
} from './pm-agent-system';
import { ProjectType, TaskPriority } from './project-management-flow';

// =============================================================================
// 测试工具函数
// =============================================================================

/**
 * 测试结果记录
 */
interface TestResult {
  testName: string;
  success: boolean;
  duration: number;
  details: any;
  error?: string;
}

/**
 * 测试套件
 */
class PMIntegrationTestSuite {
  private results: TestResult[] = [];
  private pmSystem = createPMAgentSystem();

  /**
   * 执行单个测试
   */
  async runTest(testName: string, testFunction: () => Promise<any>): Promise<TestResult> {
    const startTime = Date.now();
    console.log(`\n🧪 执行测试: ${testName}`);
    
    try {
      const result = await testFunction();
      const duration = Date.now() - startTime;
      
      const testResult: TestResult = {
        testName,
        success: true,
        duration,
        details: result
      };
      
      this.results.push(testResult);
      console.log(`✅ 测试通过: ${testName} (${duration}ms)`);
      return testResult;
      
    } catch (error) {
      const duration = Date.now() - startTime;
      const testResult: TestResult = {
        testName,
        success: false,
        duration,
        details: null,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
      
      this.results.push(testResult);
      console.log(`❌ 测试失败: ${testName} - ${testResult.error}`);
      return testResult;
    }
  }

  /**
   * 生成测试报告
   */
  generateReport(): any {
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    const totalDuration = this.results.reduce((sum, r) => sum + r.duration, 0);
    const averageDuration = totalTests > 0 ? totalDuration / totalTests : 0;

    return {
      summary: {
        totalTests,
        passedTests,
        failedTests,
        passRate: totalTests > 0 ? (passedTests / totalTests * 100).toFixed(1) + '%' : '0%',
        totalDuration: `${totalDuration}ms`,
        averageDuration: `${Math.round(averageDuration)}ms`
      },
      details: this.results,
      failedTests: this.results.filter(r => !r.success)
    };
  }
}

// =============================================================================
// 具体测试用例
// =============================================================================

/**
 * 测试1: 基本项目创建功能
 */
async function testProjectCreation(): Promise<any> {
  const input: PMSystemInputType = {
    command: 'create_project',
    requirements: '开发一个简单的任务管理应用，支持任务的增删改查功能',
    projectType: ProjectType.FEATURE_DEVELOPMENT,
    options: {
      priority: TaskPriority.HIGH,
      constraints: ['必须在2周内完成', '需要移动端支持'],
      stakeholders: ['产品经理', '开发团队', 'UI设计师'],
      targetDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      budget: 100000
    }
  };

  const result = await executePMCommand(input.command, input);
  
  // 验证结果
  if (!result.success) {
    throw new Error('项目创建失败');
  }
  
  if (!result.projectId) {
    throw new Error('未返回项目ID');
  }
  
  if (!result.todoTasks || result.todoTasks.length === 0) {
    throw new Error('未生成TodoWrite任务');
  }

  return {
    projectId: result.projectId,
    taskCount: result.todoTasks.length,
    recommendations: result.recommendations.length
  };
}

/**
 * 测试2: 工作流初始化和任务同步
 */
async function testWorkflowAndTaskSync(): Promise<any> {
  const projectId = 'test_project_' + Date.now();
  
  // 1. 初始化工作流
  const workflowResult = await executePMCommand('init_workflow', { projectId });
  
  if (!workflowResult.success) {
    throw new Error('工作流初始化失败');
  }

  // 2. 同步任务
  const syncResult = await executePMCommand('sync_tasks', { projectId });
  
  if (!syncResult.success) {
    throw new Error('任务同步失败');
  }

  // 3. 验证TodoWrite任务格式
  const todoTasks = syncResult.todoTasks || [];
  for (const task of todoTasks) {
    if (!task.content || !task.status || !task.activeForm) {
      throw new Error('TodoWrite任务格式不正确');
    }
  }

  return {
    workflowInitialized: true,
    tasksSynced: todoTasks.length,
    taskFormats: todoTasks.map(t => ({
      content: t.content.substring(0, 30) + '...',
      status: t.status,
      hasActiveForm: !!t.activeForm
    }))
  };
}

/**
 * 测试3: PRD文档生成
 */
async function testPRDGeneration(): Promise<any> {
  const projectId = 'test_prd_' + Date.now();
  
  const prdResult = await executePMCommand('generate_prd', {
    projectId,
    requirements: '开发电商平台的用户管理模块',
    projectType: ProjectType.FEATURE_DEVELOPMENT,
    options: {
      prdConfig: {
        includeDetailedRequirements: true,
        includeUserStories: true,
        includeTechnicalSpecs: true,
        includeTestPlan: true,
        outputFormat: 'markdown',
        language: 'zh-CN'
      }
    }
  });

  if (!prdResult.success) {
    throw new Error('PRD生成失败');
  }

  const document = prdResult.result?.content;
  if (!document || document.length < 100) {
    throw new Error('PRD文档内容不足');
  }

  // 验证文档包含必要章节
  const requiredSections = ['项目概述', '功能需求', '技术规格', '验收标准'];
  const missingSections = requiredSections.filter(section => !document.includes(section));
  
  if (missingSections.length > 0) {
    throw new Error(`PRD缺少必要章节: ${missingSections.join(', ')}`);
  }

  return {
    documentGenerated: true,
    contentLength: document.length,
    qualityScore: prdResult.result?.metadata?.quality?.overall || 0,
    sectionsIncluded: requiredSections.filter(section => document.includes(section))
  };
}

/**
 * 测试4: 团队任务分配
 */
async function testTaskAssignment(): Promise<any> {
  const projectId = 'test_assignment_' + Date.now();
  
  const teamMembers = [
    {
      id: 'dev1',
      name: '张三',
      role: '全栈开发工程师',
      skills: ['React', 'Node.js', 'MongoDB'],
      availability: 90,
      currentWorkload: 20,
      maxCapacity: 40
    },
    {
      id: 'designer1',
      name: '李四',
      role: 'UI/UX设计师',
      skills: ['Figma', 'Sketch', 'Prototyping'],
      availability: 100,
      currentWorkload: 10,
      maxCapacity: 40
    }
  ];

  const assignmentResult = await executePMCommand('assign_tasks', {
    projectId,
    teamMembers
  });

  if (!assignmentResult.success) {
    throw new Error('任务分配失败');
  }

  const assignedTasks = assignmentResult.todoTasks || [];
  const tasksWithAssignee = assignedTasks.filter(task => task.assignee);

  return {
    tasksAssigned: assignedTasks.length,
    tasksWithAssignee: tasksWithAssignee.length,
    assignmentRate: assignedTasks.length > 0 ? 
      (tasksWithAssignee.length / assignedTasks.length * 100).toFixed(1) + '%' : '0%',
    assigneeList: [...new Set(tasksWithAssignee.map(t => t.assignee))]
  };
}

/**
 * 测试5: 质量检查系统
 */
async function testQualityControl(): Promise<any> {
  const projectId = 'test_quality_' + Date.now();
  
  const qualityResult = await executePMCommand('run_quality_check', { projectId });

  if (!qualityResult.success) {
    throw new Error('质量检查失败');
  }

  const qualityReport = qualityResult.result;
  if (!qualityReport) {
    throw new Error('未生成质量报告');
  }

  // 验证质量检查生成的TodoWrite任务
  const qualityTasks = qualityResult.todoTasks || [];
  const qualityTasksValid = qualityTasks.every(task => 
    task.content.includes('修复') || task.content.includes('改进') || task.content.includes('优化')
  );

  if (!qualityTasksValid) {
    throw new Error('质量检查生成的任务不符合预期');
  }

  return {
    qualityCheckPassed: true,
    overallScore: qualityReport.overallScore || 0,
    qualityTasksGenerated: qualityTasks.length,
    hasRecommendations: (qualityResult.recommendations || []).length > 0
  };
}

/**
 * 测试6: Sprint生成
 */
async function testSprintGeneration(): Promise<any> {
  const projectId = 'test_sprint_' + Date.now();
  
  const sprintResult = await executePMCommand('generate_sprint', {
    projectId,
    options: {
      sprintDuration: 2
    },
    teamMembers: [
      {
        id: 'dev1',
        name: '王五',
        role: '开发工程师',
        skills: ['JavaScript', 'React'],
        availability: 100,
        currentWorkload: 0,
        maxCapacity: 40
      }
    ]
  });

  if (!sprintResult.success) {
    throw new Error('Sprint生成失败');
  }

  const sprintPlan = sprintResult.result;
  const sprintTasks = sprintResult.todoTasks || [];

  if (!sprintPlan) {
    throw new Error('未生成Sprint计划');
  }

  return {
    sprintGenerated: true,
    sprintDuration: sprintPlan.duration,
    tasksInSprint: sprintTasks.length,
    capacity: sprintPlan.capacity
  };
}

/**
 * 测试7: 智能建议系统
 */
async function testIntelligentRecommendations(): Promise<any> {
  const recommendationResult = await executePMCommand('get_recommendations', {
    projectType: ProjectType.FEATURE_DEVELOPMENT,
    options: {
      context: 'startup_project'
    }
  });

  if (!recommendationResult.success) {
    throw new Error('智能建议获取失败');
  }

  const recommendations = recommendationResult.recommendations || [];
  const insights = recommendationResult.insights || [];

  if (recommendations.length === 0) {
    throw new Error('未生成任何建议');
  }

  return {
    recommendationsGenerated: recommendations.length,
    insightsProvided: insights.length,
    hasSpecificAdvice: recommendations.some(rec => rec.includes('建议') || rec.includes('应该'))
  };
}

/**
 * 测试8: 问题解决系统
 */
async function testProblemSolving(): Promise<any> {
  const problemResult = await executePMCommand('solve_problem', {
    options: {
      problemType: 'delay'
    }
  });

  if (!problemResult.success) {
    throw new Error('问题解决方案获取失败');
  }

  const solutions = problemResult.result?.solutions || [];
  
  if (solutions.length === 0) {
    throw new Error('未提供解决方案');
  }

  return {
    solutionsProvided: solutions.length,
    problemType: 'delay',
    hasActionableSteps: solutions.some((sol: string) => sol.includes('分析') || sol.includes('评估'))
  };
}

/**
 * 测试9: 系统状态监控
 */
async function testSystemStatus(): Promise<any> {
  const statusResult = await executePMCommand('system_status', {});

  if (!statusResult.success) {
    throw new Error('系统状态检查失败');
  }

  const status = statusResult.result;
  if (!status) {
    throw new Error('未返回状态信息');
  }

  // 验证状态信息完整性
  const requiredFields = ['version', 'components', 'performance'];
  const missingFields = requiredFields.filter(field => !status[field]);
  
  if (missingFields.length > 0) {
    throw new Error(`状态信息缺少字段: ${missingFields.join(', ')}`);
  }

  return {
    systemHealthy: true,
    version: status.version,
    activeComponents: Object.keys(status.components).length,
    performanceMetrics: Object.keys(status.performance).length
  };
}

/**
 * 测试10: 示例执行
 */
async function testExampleExecution(): Promise<any> {
  const exampleResult = await executePMCommand('run_example', {
    exampleType: 'user_management'
  });

  if (!exampleResult.success) {
    throw new Error('示例执行失败');
  }

  const result = exampleResult.result;
  if (!result || !result.projectId) {
    throw new Error('示例未正确执行');
  }

  return {
    exampleExecuted: true,
    exampleType: 'user_management',
    projectCreated: !!result.projectId,
    tasksGenerated: (result.todoTasks || []).length
  };
}

// =============================================================================
// 性能和压力测试
// =============================================================================

/**
 * 测试11: 并发处理能力
 */
async function testConcurrentOperations(): Promise<any> {
  const concurrentOperations = [
    executePMCommand('get_recommendations', { projectType: ProjectType.FEATURE_DEVELOPMENT }),
    executePMCommand('solve_problem', { options: { problemType: 'quality' } }),
    executePMCommand('best_practices', { options: { category: 'task_management' } }),
    executePMCommand('system_status', {})
  ];

  const startTime = Date.now();
  const results = await Promise.all(concurrentOperations);
  const duration = Date.now() - startTime;

  const successCount = results.filter(r => r.success).length;
  if (successCount !== results.length) {
    throw new Error(`并发操作失败: ${results.length - successCount}/${results.length}`);
  }

  return {
    concurrentOperations: results.length,
    allSucceeded: true,
    totalDuration: duration,
    averageDuration: Math.round(duration / results.length)
  };
}

/**
 * 测试12: 错误处理和恢复
 */
async function testErrorHandling(): Promise<any> {
  const errorTests = [
    // 测试缺少必需参数
    { command: 'create_project', expectedError: true },
    // 测试无效的命令
    { command: 'invalid_command', expectedError: true },
    // 测试无效的项目ID
    { command: 'sync_tasks', projectId: '', expectedError: true }
  ];

  const results = [];
  
  for (const test of errorTests) {
    try {
      const result = await executePMCommand(test.command, test);
      if (test.expectedError && result.success) {
        throw new Error(`期望失败但成功了: ${test.command}`);
      }
      results.push({ test: test.command, handled: !result.success });
    } catch (error) {
      results.push({ test: test.command, handled: true, error: error instanceof Error ? error.message : String(error) });
    }
  }

  const handledErrors = results.filter(r => r.handled).length;
  
  return {
    errorTestsRun: results.length,
    errorsHandledCorrectly: handledErrors,
    errorHandlingRate: (handledErrors / results.length * 100).toFixed(1) + '%'
  };
}

// =============================================================================
// 主测试执行器
// =============================================================================

/**
 * 执行完整的集成测试套件
 */
export async function runPMIntegrationTests(): Promise<any> {
  console.log('🚀 开始执行PM子代理系统集成测试套件');
  console.log('=' .repeat(60));

  const testSuite = new PMIntegrationTestSuite();

  // 基本功能测试
  await testSuite.runTest('项目创建功能', testProjectCreation);
  await testSuite.runTest('工作流和任务同步', testWorkflowAndTaskSync);
  await testSuite.runTest('PRD文档生成', testPRDGeneration);
  await testSuite.runTest('团队任务分配', testTaskAssignment);
  await testSuite.runTest('质量检查系统', testQualityControl);
  await testSuite.runTest('Sprint生成', testSprintGeneration);
  await testSuite.runTest('智能建议系统', testIntelligentRecommendations);
  await testSuite.runTest('问题解决系统', testProblemSolving);
  await testSuite.runTest('系统状态监控', testSystemStatus);
  await testSuite.runTest('示例执行', testExampleExecution);
  
  // 性能和可靠性测试
  await testSuite.runTest('并发处理能力', testConcurrentOperations);
  await testSuite.runTest('错误处理和恢复', testErrorHandling);

  const report = testSuite.generateReport();
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 测试报告汇总');
  console.log('='.repeat(60));
  console.log(`总测试数量: ${report.summary.totalTests}`);
  console.log(`通过测试: ${report.summary.passedTests}`);
  console.log(`失败测试: ${report.summary.failedTests}`);
  console.log(`通过率: ${report.summary.passRate}`);
  console.log(`总执行时间: ${report.summary.totalDuration}`);
  console.log(`平均执行时间: ${report.summary.averageDuration}`);

  if (report.failedTests.length > 0) {
    console.log('\n❌ 失败的测试:');
    report.failedTests.forEach((test: any) => {
      console.log(`  - ${test.testName}: ${test.error}`);
    });
  }

  console.log('\n🎉 PM子代理系统集成测试完成!');
  
  return report;
}

/**
 * 快速验证系统基本功能
 */
export async function quickHealthCheck(): Promise<boolean> {
  try {
    console.log('🏥 执行系统健康检查...');
    
    // 1. 系统状态检查
    const statusResult = await executePMCommand('system_status', {});
    if (!statusResult.success) {
      console.log('❌ 系统状态检查失败');
      return false;
    }
    
    // 2. 基本功能检查
    const recommendationResult = await executePMCommand('get_recommendations', {
      projectType: ProjectType.FEATURE_DEVELOPMENT
    });
    if (!recommendationResult.success) {
      console.log('❌ 基本功能检查失败');
      return false;
    }
    
    console.log('✅ 系统健康检查通过');
    return true;
    
  } catch (error) {
    console.log(`❌ 健康检查异常: ${error}`);
    return false;
  }
}

// 如果直接运行此文件，执行测试
if (require.main === module) {
  runPMIntegrationTests().catch(console.error);
}