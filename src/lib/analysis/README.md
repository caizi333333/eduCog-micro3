# 项目核心功能分析框架

这是一个用于分析项目核心功能的可扩展框架，支持多种分析器和报告格式。

## 🏗️ 架构概览

```
src/lib/analysis/
├── types.ts                    # 核心类型定义
├── core/
│   └── AnalysisEngine.ts      # 分析引擎核心
├── collectors/
│   ├── FileSystemCollector.ts # 文件系统数据收集器
│   └── DependencyCollector.ts # 依赖分析收集器
├── storage/
│   └── AnalysisStorage.ts     # 分析结果存储管理
├── display/
│   └── ReportGenerator.ts     # 报告生成器
└── index.ts                   # 主入口文件
```

## 🚀 快速开始

### 基础使用

```typescript
import { quickAnalyze } from './lib/analysis';

// 快速分析当前项目
const result = await quickAnalyze(process.cwd(), {
  includeTests: false,
  includeNodeModules: false,
  outputFormat: 'json'
});

if (result.success) {
  console.log('文件数量:', result.data.files.length);
  console.log('代码行数:', result.data.metrics.codeLines);
  console.log('依赖数量:', result.data.dependencies.length);
}
```

### 创建完整分析系统

```typescript
import { createAnalysisSystem, createAnalysisContext } from './lib/analysis';

const system = createAnalysisSystem();
const context = createAnalysisContext('/path/to/project');

// 收集数据
const fileData = await system.collectors.fileSystem.collect(context);
const depData = await system.collectors.dependency.collect(context);

// 生成报告
const report = {
  id: `report_${Date.now()}`,
  title: '项目分析报告',
  summary: '项目分析摘要',
  results: [],
  recommendations: [],
  createdAt: new Date(),
  updatedAt: new Date()
};

// 保存报告
await system.storage.saveReport(report);

// 生成不同格式的报告
const htmlReport = system.reportGenerator.generateHTML(report);
const markdownReport = system.reportGenerator.generateMarkdown(report);
```

## 🔧 自定义分析器

### 实现分析器接口

```typescript
import { IAnalyzer, AnalysisResult, AnalysisContext, AnalysisType, AnalysisStatus } from './types';

class CustomAnalyzer implements IAnalyzer {
  readonly type = AnalysisType.TECHNICAL_ARCHITECTURE;
  readonly name = 'CustomAnalyzer';

  async analyze(context: AnalysisContext): Promise<AnalysisResult> {
    // 实现分析逻辑
    const analysisData = await this.performAnalysis(context);
    
    return {
      id: `custom_${Date.now()}`,
      timestamp: new Date(),
      type: this.type,
      status: AnalysisStatus.COMPLETED,
      data: analysisData,
      metadata: {
        version: '1.0.0',
        analyzer: this.name,
        duration: 1000
      }
    };
  }

  validate(result: AnalysisResult): boolean {
    return result.type === this.type && result.data !== null;
  }

  private async performAnalysis(context: AnalysisContext) {
    // 自定义分析逻辑
    return {
      customMetric: 'value',
      analysisResults: []
    };
  }
}
```

### 注册和使用分析器

```typescript
import { AnalysisEngine } from './core/AnalysisEngine';

const engine = new AnalysisEngine();
const customAnalyzer = new CustomAnalyzer();

// 注册分析器
engine.registerAnalyzer(customAnalyzer);

// 运行分析
const context = createAnalysisContext('/path/to/project');
const result = await engine.runAnalyzer(AnalysisType.TECHNICAL_ARCHITECTURE, context);

// 生成报告
const report = engine.generateReport('自定义分析报告');
```

## 📊 数据收集器

### 文件系统收集器

收集项目文件信息，包括：
- 文件路径、类型、大小
- 代码行数和复杂度
- 项目结构树
- 入口点和配置文件

### 依赖收集器

分析项目依赖，包括：
- 生产和开发依赖
- 依赖版本信息
- 依赖大小估算

### 自定义收集器

```typescript
import { IDataCollector, CollectedData, AnalysisContext } from './types';

class CustomCollector implements IDataCollector {
  readonly name = 'CustomCollector';

  async collect(context: AnalysisContext): Promise<CollectedData> {
    // 实现数据收集逻辑
    return {
      files: [],
      dependencies: [],
      metrics: {
        totalFiles: 0,
        totalLines: 0,
        codeLines: 0,
        complexity: 0
      },
      structure: {
        directories: [],
        entryPoints: [],
        configFiles: []
      }
    };
  }
}
```

## 💾 存储管理

### 文件系统存储

```typescript
import { FileSystemAnalysisStorage } from './storage/AnalysisStorage';

const storage = new FileSystemAnalysisStorage('./.analysis-storage');

// 保存结果
await storage.saveResult(analysisResult);
await storage.saveReport(report);

// 加载结果
const result = await storage.loadResult('result_id');
const report = await storage.loadReport('report_id');

// 清理旧数据
await storage.cleanup(30); // 删除30天前的数据
```

### 内存存储

```typescript
import { MemoryAnalysisStorage } from './storage/AnalysisStorage';

const storage = new MemoryAnalysisStorage();
// 使用方式与文件系统存储相同
```

## 📄 报告生成

### 支持的格式

- **HTML**: 完整的可视化报告，包含样式和交互
- **Markdown**: 适合文档和版本控制
- **JSON**: 结构化数据，便于程序处理

### 自定义报告模板

```typescript
import { ReportGenerator } from './display/ReportGenerator';

class CustomReportGenerator extends ReportGenerator {
  generateCustomFormat(report: AnalysisReport): string {
    // 实现自定义格式
    return 'custom report content';
  }
}
```

## 🎯 分析类型

框架支持以下分析类型：

- `TECHNICAL_ARCHITECTURE`: 技术架构分析
- `CORE_FEATURES`: 核心功能分析
- `DATA_ARCHITECTURE`: 数据架构分析
- `INNOVATION_FEATURES`: 创新特色分析
- `SYSTEM_QUALITY`: 系统质量评估
- `DEPLOYMENT_OPERATIONS`: 部署运维分析
- `COMPREHENSIVE_REPORT`: 综合分析报告

## 🔍 事件监听

分析引擎支持事件监听：

```typescript
engine.on('analysisStarted', (data) => {
  console.log(`开始分析: ${data.type}`);
});

engine.on('analysisCompleted', (result) => {
  console.log(`分析完成: ${result.id}`);
});

engine.on('analysisError', (error) => {
  console.error('分析错误:', error);
});

engine.on('reportGenerated', (report) => {
  console.log(`报告生成: ${report.id}`);
});
```

## 🧪 测试

运行分析框架测试：

```bash
npm test -- --testPathPatterns="AnalysisEngine.test.ts"
```

运行演示脚本：

```bash
npx tsx scripts/analysis-demo.ts
```

## 📈 扩展性

框架设计为高度可扩展：

1. **分析器**: 实现 `IAnalyzer` 接口添加新的分析功能
2. **收集器**: 实现 `IDataCollector` 接口添加新的数据源
3. **存储**: 实现 `IAnalysisStorage` 接口支持不同存储后端
4. **报告**: 扩展 `ReportGenerator` 支持新的输出格式

## 🛠️ 配置选项

```typescript
interface AnalysisConfig {
  includeTests: boolean;        // 是否包含测试文件
  includeNodeModules: boolean;  // 是否包含 node_modules
  maxFileSize: number;          // 最大文件大小限制
  outputFormat: 'json' | 'html' | 'markdown';
  customRules?: Record<string, any>;  // 自定义规则
}
```

## 📝 最佳实践

1. **模块化设计**: 每个分析器专注于特定领域
2. **错误处理**: 分析器应该优雅地处理错误，不影响其他分析器
3. **性能考虑**: 对大型项目进行分析时注意内存和时间消耗
4. **缓存机制**: 利用上下文缓存避免重复计算
5. **增量分析**: 考虑实现增量分析以提高效率

## 🤝 贡献

欢迎贡献新的分析器、收集器或改进现有功能。请确保：

1. 遵循现有的接口设计
2. 添加适当的测试
3. 更新相关文档
4. 考虑向后兼容性