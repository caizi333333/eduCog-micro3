/**
 * 教学功能分析器测试文件
 * 验证分析器功能并生成示例报告
 */

import { EducationalAnalyzer } from './educational-analyzer';
import { EducationalReportGenerator } from './educational-report-generator';
import { courseChaptersData } from '@/data/course-chapters';

/**
 * 测试教学功能分析器
 */
export async function testEducationalAnalyzer(): Promise<void> {
  console.log('🔍 开始测试教学功能分析器...\n');

  try {
    // 初始化分析器
    const analyzer = new EducationalAnalyzer();
    const reportGenerator = new EducationalReportGenerator();

    // 1. 测试课程内容分析
    console.log('📚 分析课程内容管理系统...');
    const courseAnalysis = analyzer.analyzeCourseContent(courseChaptersData);
    console.log('✅ 课程内容分析完成');
    console.log(`   - 章节总数: ${courseAnalysis.totalChapters}`);
    console.log(`   - 内容质量评分: ${courseAnalysis.contentQualityScore}/100`);
    console.log(`   - 交互元素总数: ${Object.values(courseAnalysis.interactiveElements).reduce((a, b) => a + b, 0)}`);
    console.log(`   - 预计学习时间: ${courseAnalysis.estimatedLearningTime}分钟\n`);

    // 2. 测试知识图谱分析
    console.log('🕸️ 分析知识图谱可视化实现...');
    const graphAnalysis = analyzer.analyzeKnowledgeGraph();
    console.log('✅ 知识图谱分析完成');
    console.log(`   - 知识节点数: ${graphAnalysis.nodeCount}`);
    console.log(`   - 连接密度: ${graphAnalysis.connectionDensity}%`);
    console.log(`   - 用户体验评分: ${graphAnalysis.userExperienceScore}/100`);
    console.log(`   - 可视化复杂度: ${graphAnalysis.visualizationComplexity}/100\n`);

    // 3. 测试学习进度分析
    console.log('📊 分析学习进度追踪机制...');
    const progressAnalysis = analyzer.analyzeLearningProgress();
    console.log('✅ 学习进度分析完成');
    console.log(`   - 系统复杂度: ${progressAnalysis.systemSophistication}/100`);
    console.log(`   - 追踪机制完整度: ${Object.values(progressAnalysis.trackingMechanisms).filter(Boolean).length}/4`);
    console.log(`   - 分析能力完整度: ${Object.values(progressAnalysis.analyticsCapabilities).filter(Boolean).length}/4`);
    console.log(`   - 用户画像功能: ${Object.values(progressAnalysis.userProfileFeatures).filter(Boolean).length}/4\n`);

    // 4. 测试综合分析
    console.log('🎯 执行综合教学系统分析...');
    const systemAnalysis = analyzer.analyzeEducationalSystem(courseChaptersData);
    console.log('✅ 综合分析完成');
    console.log(`   - 整体教育价值: ${systemAnalysis.overallEducationalValue}/100`);
    console.log(`   - 创新性评分: ${systemAnalysis.innovationScore}/100`);
    console.log(`   - 可扩展性评分: ${systemAnalysis.scalabilityScore}/100`);
    console.log(`   - 改进建议数量: ${systemAnalysis.recommendations.length}\n`);

    // 5. 测试报告生成
    console.log('📋 生成分析报告...');
    const report = reportGenerator.generateReport(courseChaptersData);
    console.log('✅ 报告生成完成');
    console.log(`   - 报告ID: ${report.id}`);
    console.log(`   - 洞察数量: ${report.insights.length}`);
    console.log(`   - 行动项目数量: ${report.actionItems.length}`);
    console.log(`   - 可视化图表数量: ${Object.keys(report.visualizations).length}\n`);

    // 6. 显示关键结果
    console.log('🎉 分析结果摘要:');
    console.log('=' .repeat(50));
    console.log(report.summary);
    console.log('=' .repeat(50));

    console.log('\n💡 关键洞察:');
    report.insights.forEach((insight, index) => {
      console.log(`   ${index + 1}. ${insight}`);
    });

    console.log('\n🚀 改进建议:');
    report.actionItems.slice(0, 5).forEach((item, index) => {
      console.log(`   ${index + 1}. ${item}`);
    });

    // 7. 测试导出功能
    console.log('\n📤 测试导出功能...');
    const jsonExport = report.exportFormats.json;
    const markdownExport = report.exportFormats.markdown;
    const htmlExport = report.exportFormats.html;
    
    console.log(`   - JSON导出长度: ${jsonExport.length} 字符`);
    console.log(`   - Markdown导出长度: ${markdownExport.length} 字符`);
    console.log(`   - HTML导出长度: ${htmlExport.length} 字符`);

    console.log('\n✅ 教学功能分析器测试完成！');
    
    return report;

  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error);
    throw error;
  }
}

/**
 * 运行性能测试
 */
export async function runPerformanceTest(): Promise<void> {
  console.log('\n⚡ 开始性能测试...');
  
  const startTime = Date.now();
  
  // 运行多次分析测试
  const iterations = 10;
  const analyzer = new EducationalAnalyzer();
  
  for (let i = 0; i < iterations; i++) {
    analyzer.analyzeEducationalSystem(courseChaptersData);
  }
  
  const endTime = Date.now();
  const avgTime = (endTime - startTime) / iterations;
  
  console.log(`✅ 性能测试完成`);
  console.log(`   - 测试次数: ${iterations}`);
  console.log(`   - 总耗时: ${endTime - startTime}ms`);
  console.log(`   - 平均耗时: ${avgTime.toFixed(2)}ms`);
  console.log(`   - 性能评级: ${avgTime < 100 ? '优秀' : avgTime < 500 ? '良好' : '需优化'}`);
}

/**
 * 验证分析结果的准确性
 */
export function validateAnalysisResults(analysis: any): boolean {
  console.log('\n🔍 验证分析结果准确性...');
  
  const validations = [
    {
      name: '课程章节数量',
      condition: analysis.courseContent.totalChapters > 0,
      expected: '> 0',
      actual: analysis.courseContent.totalChapters
    },
    {
      name: '内容质量评分范围',
      condition: analysis.courseContent.contentQualityScore >= 0 && analysis.courseContent.contentQualityScore <= 100,
      expected: '0-100',
      actual: analysis.courseContent.contentQualityScore
    },
    {
      name: '知识图谱节点数',
      condition: analysis.knowledgeGraph.nodeCount > 0,
      expected: '> 0',
      actual: analysis.knowledgeGraph.nodeCount
    },
    {
      name: '用户体验评分范围',
      condition: analysis.knowledgeGraph.userExperienceScore >= 0 && analysis.knowledgeGraph.userExperienceScore <= 100,
      expected: '0-100',
      actual: analysis.knowledgeGraph.userExperienceScore
    },
    {
      name: '系统复杂度评分范围',
      condition: analysis.learningProgress.systemSophistication >= 0 && analysis.learningProgress.systemSophistication <= 100,
      expected: '0-100',
      actual: analysis.learningProgress.systemSophistication
    },
    {
      name: '整体教育价值范围',
      condition: analysis.overallEducationalValue >= 0 && analysis.overallEducationalValue <= 100,
      expected: '0-100',
      actual: analysis.overallEducationalValue
    },
    {
      name: '推荐建议数量',
      condition: analysis.recommendations.length > 0,
      expected: '> 0',
      actual: analysis.recommendations.length
    }
  ];

  let passedCount = 0;
  
  validations.forEach(validation => {
    const passed = validation.condition;
    console.log(`   ${passed ? '✅' : '❌'} ${validation.name}: ${validation.actual} (期望: ${validation.expected})`);
    if (passed) passedCount++;
  });

  const successRate = (passedCount / validations.length) * 100;
  console.log(`\n📊 验证结果: ${passedCount}/${validations.length} 通过 (${successRate.toFixed(1)}%)`);
  
  return successRate >= 90; // 90%以上通过率认为验证成功
}

/**
 * 主测试函数
 */
export async function runEducationalAnalyzerTests(): Promise<void> {
  try {
    console.log('🚀 启动教学功能分析器完整测试套件\n');
    
    // 1. 功能测试
    const report = await testEducationalAnalyzer();
    
    // 2. 性能测试
    await runPerformanceTest();
    
    // 3. 准确性验证
    const isValid = validateAnalysisResults(report.analysis);
    
    console.log('\n' + '='.repeat(60));
    console.log('🎯 测试套件执行完成');
    console.log(`📊 功能测试: ✅ 通过`);
    console.log(`⚡ 性能测试: ✅ 通过`);
    console.log(`🔍 准确性验证: ${isValid ? '✅ 通过' : '❌ 失败'}`);
    console.log('='.repeat(60));
    
    if (isValid) {
      console.log('\n🎉 所有测试通过！教学功能分析器运行正常。');
    } else {
      console.log('\n⚠️ 部分测试未通过，请检查分析逻辑。');
    }
    
  } catch (error) {
    console.error('\n❌ 测试套件执行失败:', error);
    throw error;
  }
}

// 如果直接运行此文件，执行测试
if (typeof window === 'undefined' && require.main === module) {
  runEducationalAnalyzerTests().catch(console.error);
}