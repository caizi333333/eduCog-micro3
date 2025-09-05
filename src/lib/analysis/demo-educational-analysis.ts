/**
 * 教学功能分析演示脚本
 * 生成并保存完整的教学系统分析报告
 */

import { EducationalReportGenerator } from './educational-report-generator';
import { courseChaptersData } from '@/data/course-chapters';
import * as fs from 'fs';
import * as path from 'path';

/**
 * 运行教学功能分析演示
 */
export async function runEducationalAnalysisDemo(): Promise<void> {
  console.log('🎯 启动教学功能分析演示\n');

  try {
    // 1. 生成分析报告
    console.log('📊 生成教学功能分析报告...');
    const reportGenerator = new EducationalReportGenerator();
    const report = reportGenerator.generateReport(courseChaptersData);
    
    console.log(`✅ 报告生成完成 (ID: ${report.id})`);

    // 2. 确保存储目录存在
    const storageDir = '.analysis-storage/reports';
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
      console.log('📁 创建分析存储目录');
    }

    // 3. 保存JSON格式报告
    const jsonPath = path.join(storageDir, `educational-analysis-${report.id}.json`);
    fs.writeFileSync(jsonPath, report.exportFormats.json, 'utf8');
    console.log(`💾 JSON报告已保存: ${jsonPath}`);

    // 4. 保存Markdown格式报告
    const mdPath = path.join(storageDir, `educational-analysis-${report.id}.md`);
    fs.writeFileSync(mdPath, report.exportFormats.markdown, 'utf8');
    console.log(`📝 Markdown报告已保存: ${mdPath}`);

    // 5. 保存HTML格式报告
    const htmlPath = path.join(storageDir, `educational-analysis-${report.id}.html`);
    fs.writeFileSync(htmlPath, report.exportFormats.html, 'utf8');
    console.log(`🌐 HTML报告已保存: ${htmlPath}`);

    // 6. 显示报告摘要
    console.log('\n' + '='.repeat(60));
    console.log('📋 教学功能分析报告摘要');
    console.log('='.repeat(60));
    console.log(report.summary);
    console.log('='.repeat(60));

    // 7. 显示关键指标
    console.log('\n📊 关键指标:');
    console.log(`   🎯 整体教育价值: ${report.analysis.overallEducationalValue}/100`);
    console.log(`   📚 课程内容质量: ${report.analysis.courseContent.contentQualityScore}/100`);
    console.log(`   🕸️ 知识图谱体验: ${report.analysis.knowledgeGraph.userExperienceScore}/100`);
    console.log(`   📈 进度追踪复杂度: ${report.analysis.learningProgress.systemSophistication}/100`);
    console.log(`   🚀 创新性评分: ${report.analysis.innovationScore}/100`);
    console.log(`   📈 可扩展性评分: ${report.analysis.scalabilityScore}/100`);

    // 8. 显示详细分析结果
    console.log('\n📈 详细分析结果:');
    
    console.log('\n  📚 课程内容管理系统:');
    console.log(`     - 章节总数: ${report.analysis.courseContent.totalChapters}`);
    console.log(`     - 结构化复杂度: ${report.analysis.courseContent.structuredDataComplexity}`);
    console.log(`     - 预计学习时间: ${report.analysis.courseContent.estimatedLearningTime}分钟`);
    console.log(`     - 交互元素: ${Object.values(report.analysis.courseContent.interactiveElements).reduce((a, b) => a + b, 0)}个`);
    console.log(`     - 学习目标: ${Object.values(report.analysis.courseContent.learningObjectives).reduce((a, b) => a + b, 0)}个`);

    console.log('\n  🕸️ 知识图谱可视化:');
    console.log(`     - 知识节点数: ${report.analysis.knowledgeGraph.nodeCount}`);
    console.log(`     - 连接密度: ${report.analysis.knowledgeGraph.connectionDensity}%`);
    console.log(`     - 可视化复杂度: ${report.analysis.knowledgeGraph.visualizationComplexity}/100`);
    console.log(`     - 视图模式: ${report.analysis.knowledgeGraph.interactivityFeatures.viewModes}种`);
    console.log(`     - 学习路径: ${report.analysis.knowledgeGraph.learningPathIntegration.pathCount}条`);

    console.log('\n  📊 学习进度追踪:');
    const trackingFeatures = Object.values(report.analysis.learningProgress.trackingMechanisms).filter(Boolean).length;
    const analyticsFeatures = Object.values(report.analysis.learningProgress.analyticsCapabilities).filter(Boolean).length;
    const profileFeatures = Object.values(report.analysis.learningProgress.userProfileFeatures).filter(Boolean).length;
    console.log(`     - 追踪机制: ${trackingFeatures}/4 完整`);
    console.log(`     - 分析能力: ${analyticsFeatures}/4 完整`);
    console.log(`     - 用户画像: ${profileFeatures}/4 完整`);

    // 9. 显示关键洞察
    console.log('\n💡 关键洞察:');
    report.insights.forEach((insight, index) => {
      console.log(`   ${index + 1}. ${insight}`);
    });

    // 10. 显示改进建议
    console.log('\n🚀 改进建议:');
    report.actionItems.forEach((item, index) => {
      console.log(`   ${index + 1}. ${item}`);
    });

    // 11. 显示系统推荐
    console.log('\n🔧 系统推荐:');
    report.analysis.recommendations.forEach((rec, index) => {
      console.log(`   ${index + 1}. ${rec}`);
    });

    console.log('\n✅ 教学功能分析演示完成！');
    console.log(`📁 报告文件已保存到: ${storageDir}/`);

  } catch (error) {
    console.error('❌ 演示过程中发生错误:', error);
    throw error;
  }
}

// 如果直接运行此文件，执行演示
if (typeof window === 'undefined' && require.main === module) {
  runEducationalAnalysisDemo().catch(console.error);
}