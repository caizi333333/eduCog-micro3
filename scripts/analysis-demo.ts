#!/usr/bin/env tsx
/**
 * 分析框架演示脚本
 * Analysis Framework Demo Script
 */

import { quickAnalyze, createAnalysisSystem } from '../src/lib/analysis';
import * as path from 'path';

async function main() {
  console.log('🔍 项目核心功能分析系统演示');
  console.log('=====================================\n');

  const projectPath = process.cwd();
  console.log(`📁 分析项目路径: ${projectPath}\n`);

  try {
    // 快速分析
    console.log('⏳ 开始分析...');
    const result = await quickAnalyze(projectPath, {
      includeTests: false,
      includeNodeModules: false,
      outputFormat: 'json'
    });

    if (!result.success) {
      console.error('❌ 分析失败:', result.error);
      return;
    }

    const { data } = result;
    
    // 显示分析结果
    console.log('✅ 分析完成!\n');
    
    console.log('📊 项目统计:');
    console.log(`  - 总文件数: ${data.files.length}`);
    console.log(`  - 代码行数: ${data.metrics.codeLines}`);
    console.log(`  - 总行数: ${data.metrics.totalLines}`);
    console.log(`  - 平均复杂度: ${data.metrics.complexity}`);
    console.log(`  - 依赖数量: ${data.dependencies.length}\n`);

    // 显示文件类型分布
    const fileTypes = data.files.reduce((acc, file) => {
      acc[file.type] = (acc[file.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('📁 文件类型分布:');
    Object.entries(fileTypes)
      .sort(([,a], [,b]) => b - a)
      .forEach(([type, count]) => {
        console.log(`  - ${type}: ${count} 个文件`);
      });

    // 显示主要依赖
    const prodDeps = data.dependencies.filter(dep => dep.type === 'production');
    if (prodDeps.length > 0) {
      console.log('\n📦 主要生产依赖:');
      prodDeps.slice(0, 10).forEach(dep => {
        const sizeText = dep.size ? ` (${(dep.size / 1024).toFixed(1)}KB)` : '';
        console.log(`  - ${dep.name}@${dep.version}${sizeText}`);
      });
    }

    // 显示项目结构概览
    console.log('\n🏗️ 项目结构概览:');
    console.log(`  - 入口点: ${data.structure.entryPoints.length} 个`);
    console.log(`  - 配置文件: ${data.structure.configFiles.length} 个`);
    
    if (data.structure.entryPoints.length > 0) {
      console.log('  主要入口点:');
      data.structure.entryPoints.forEach(entry => {
        console.log(`    - ${entry}`);
      });
    }

    // 生成简单报告
    console.log('\n📋 生成分析报告...');
    const system = createAnalysisSystem();
    
    // 创建一个简单的分析结果用于演示
    const analysisResult = {
      id: `demo_${Date.now()}`,
      timestamp: new Date(),
      type: 'technical_architecture' as any,
      status: 'completed' as any,
      data: {
        summary: data,
        fileCount: data.files.length,
        dependencyCount: data.dependencies.length,
        metrics: data.metrics
      },
      metadata: {
        version: '1.0.0',
        analyzer: 'DemoAnalyzer',
        duration: 1000
      }
    };

    const report = {
      id: `report_${Date.now()}`,
      title: '项目核心功能分析报告',
      summary: `分析了 ${data.files.length} 个文件，发现 ${data.dependencies.length} 个依赖项。代码总行数: ${data.metrics.totalLines}，平均复杂度: ${data.metrics.complexity}。`,
      results: [analysisResult],
      recommendations: [
        {
          id: 'demo_rec_1',
          type: 'info' as any,
          title: '项目结构良好',
          description: '项目采用了现代化的技术栈，文件组织结构清晰。',
          priority: 'low' as any,
          category: 'architecture',
          actionable: false
        }
      ],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // 保存报告
    await system.storage.saveReport(report);
    console.log(`✅ 报告已保存，ID: ${report.id}`);

    // 生成 Markdown 报告
    const markdownReport = system.reportGenerator.generateMarkdown(report);
    console.log('\n📄 Markdown 报告预览:');
    console.log('---');
    console.log(markdownReport.substring(0, 500) + '...');
    console.log('---');

    console.log('\n🎉 演示完成！');
    console.log('\n💡 提示: 这只是基础框架的演示，实际的分析器需要根据具体需求实现。');

  } catch (error) {
    console.error('❌ 演示过程中发生错误:', error);
  }
}

// 运行演示
if (require.main === module) {
  main().catch(console.error);
}