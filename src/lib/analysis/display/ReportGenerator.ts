/**
 * 分析报告生成器
 * Analysis Report Generator
 */

import { AnalysisReport, AnalysisResult, AnalysisType } from '../types';

export interface IReportGenerator {
  generateHTML(report: AnalysisReport): string;
  generateMarkdown(report: AnalysisReport): string;
  generateJSON(report: AnalysisReport): string;
}

export class ReportGenerator implements IReportGenerator {
  
  /**
   * 生成HTML格式报告
   */
  generateHTML(report: AnalysisReport): string {
    const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${report.title}</title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8fafc;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            margin-bottom: 30px;
        }
        .summary {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            margin-bottom: 20px;
        }
        .result-card {
            background: white;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .status-completed { border-left: 4px solid #10b981; }
        .status-failed { border-left: 4px solid #ef4444; }
        .status-pending { border-left: 4px solid #f59e0b; }
        .recommendations {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .recommendation {
            padding: 15px;
            margin-bottom: 10px;
            border-radius: 6px;
        }
        .rec-high { background-color: #fef2f2; border-left: 4px solid #ef4444; }
        .rec-medium { background-color: #fffbeb; border-left: 4px solid #f59e0b; }
        .rec-low { background-color: #f0f9ff; border-left: 4px solid #3b82f6; }
        .metadata {
            font-size: 0.9em;
            color: #6b7280;
            margin-top: 10px;
        }
        pre {
            background: #f3f4f6;
            padding: 15px;
            border-radius: 6px;
            overflow-x: auto;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>${report.title}</h1>
        <p>生成时间: ${report.createdAt.toLocaleString('zh-CN')}</p>
    </div>

    <div class="summary">
        <h2>📊 分析摘要</h2>
        <p>${report.summary}</p>
        <div class="metadata">
            <strong>分析结果数量:</strong> ${report.results.length} | 
            <strong>建议数量:</strong> ${report.recommendations.length}
        </div>
    </div>

    <h2>🔍 详细分析结果</h2>
    ${report.results.map(result => this.generateResultHTML(result)).join('')}

    ${report.recommendations.length > 0 ? `
    <div class="recommendations">
        <h2>💡 改进建议</h2>
        ${report.recommendations.map(rec => `
            <div class="recommendation rec-${rec.priority}">
                <h4>${rec.title}</h4>
                <p>${rec.description}</p>
                <div class="metadata">
                    <strong>优先级:</strong> ${rec.priority} | 
                    <strong>类别:</strong> ${rec.category} |
                    <strong>可操作:</strong> ${rec.actionable ? '是' : '否'}
                </div>
            </div>
        `).join('')}
    </div>
    ` : ''}

    <div class="metadata" style="text-align: center; margin-top: 40px;">
        <p>报告ID: ${report.id} | 最后更新: ${report.updatedAt.toLocaleString('zh-CN')}</p>
    </div>
</body>
</html>`;

    return html;
  }

  /**
   * 生成单个结果的HTML
   */
  private generateResultHTML(result: AnalysisResult): string {
    const statusClass = `status-${result.status.replace('_', '-')}`;
    
    return `
    <div class="result-card ${statusClass}">
        <h3>${this.getAnalysisTypeTitle(result.type)}</h3>
        <div class="metadata">
            <strong>状态:</strong> ${this.getStatusText(result.status)} | 
            <strong>时间:</strong> ${result.timestamp.toLocaleString('zh-CN')}
            ${result.metadata?.duration ? ` | <strong>耗时:</strong> ${result.metadata.duration}ms` : ''}
        </div>
        
        ${result.metadata?.errors?.length ? `
        <div style="color: #ef4444; margin-top: 10px;">
            <strong>错误:</strong>
            <ul>
                ${result.metadata.errors.map(error => `<li>${error}</li>`).join('')}
            </ul>
        </div>
        ` : ''}

        ${result.metadata?.warnings?.length ? `
        <div style="color: #f59e0b; margin-top: 10px;">
            <strong>警告:</strong>
            <ul>
                ${result.metadata.warnings.map(warning => `<li>${warning}</li>`).join('')}
            </ul>
        </div>
        ` : ''}

        <details style="margin-top: 15px;">
            <summary style="cursor: pointer; font-weight: bold;">查看详细数据</summary>
            <pre>${JSON.stringify(result.data, null, 2)}</pre>
        </details>
    </div>`;
  }

  /**
   * 生成Markdown格式报告
   */
  generateMarkdown(report: AnalysisReport): string {
    const md = `# ${report.title}

**生成时间:** ${report.createdAt.toLocaleString('zh-CN')}  
**报告ID:** ${report.id}

## 📊 分析摘要

${report.summary}

**统计信息:**
- 分析结果数量: ${report.results.length}
- 建议数量: ${report.recommendations.length}

## 🔍 详细分析结果

${report.results.map(result => this.generateResultMarkdown(result)).join('\n\n')}

${report.recommendations.length > 0 ? `
## 💡 改进建议

${report.recommendations.map(rec => `
### ${rec.title}

**优先级:** ${rec.priority} | **类别:** ${rec.category} | **可操作:** ${rec.actionable ? '是' : '否'}

${rec.description}
`).join('\n')}
` : ''}

---
*最后更新: ${report.updatedAt.toLocaleString('zh-CN')}*
`;

    return md;
  }

  /**
   * 生成单个结果的Markdown
   */
  private generateResultMarkdown(result: AnalysisResult): string {
    return `### ${this.getAnalysisTypeTitle(result.type)}

**状态:** ${this.getStatusText(result.status)}  
**时间:** ${result.timestamp.toLocaleString('zh-CN')}  
${result.metadata?.duration ? `**耗时:** ${result.metadata.duration}ms  ` : ''}

${result.metadata?.errors?.length ? `
**错误:**
${result.metadata.errors.map(error => `- ${error}`).join('\n')}
` : ''}

${result.metadata?.warnings?.length ? `
**警告:**
${result.metadata.warnings.map(warning => `- ${warning}`).join('\n')}
` : ''}

<details>
<summary>详细数据</summary>

\`\`\`json
${JSON.stringify(result.data, null, 2)}
\`\`\`

</details>`;
  }

  /**
   * 生成JSON格式报告
   */
  generateJSON(report: AnalysisReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * 获取分析类型标题
   */
  private getAnalysisTypeTitle(type: AnalysisType): string {
    const titles: Record<AnalysisType, string> = {
      [AnalysisType.TECHNICAL_ARCHITECTURE]: '技术架构分析',
      [AnalysisType.CORE_FEATURES]: '核心功能分析',
      [AnalysisType.DATA_ARCHITECTURE]: '数据架构分析',
      [AnalysisType.INNOVATION_FEATURES]: '创新特色分析',
      [AnalysisType.SYSTEM_QUALITY]: '系统质量评估',
      [AnalysisType.DEPLOYMENT_OPERATIONS]: '部署运维分析',
      [AnalysisType.COMPREHENSIVE_REPORT]: '综合分析报告'
    };

    return titles[type] || type;
  }

  /**
   * 获取状态文本
   */
  private getStatusText(status: string): string {
    const statusTexts: Record<string, string> = {
      'pending': '等待中',
      'in_progress': '进行中',
      'completed': '已完成',
      'failed': '失败'
    };

    return statusTexts[status] || status;
  }
}