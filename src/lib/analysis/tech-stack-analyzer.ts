/**
 * 技术栈分析组件
 * 分析Next.js 15 + React 18架构实现、TypeScript类型安全覆盖率、ShadCN/UI + Tailwind CSS设计系统使用
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

export interface TechStackAnalysis {
  framework: FrameworkAnalysis;
  typescript: TypeScriptAnalysis;
  designSystem: DesignSystemAnalysis;
  dependencies: DependencyAnalysis;
  summary: AnalysisSummary;
}

export interface FrameworkAnalysis {
  nextjs: {
    version: string;
    features: string[];
    configuration: NextConfigAnalysis;
  };
  react: {
    version: string;
    features: string[];
  };
}

export interface TypeScriptAnalysis {
  version: string;
  strictMode: boolean;
  coverage: {
    percentage: number;
    strictChecks: string[];
    pathAliases: Record<string, string>;
  };
  configuration: TSConfigAnalysis;
}

export interface DesignSystemAnalysis {
  shadcn: {
    configured: boolean;
    components: string[];
    style: string;
    features: string[];
  };
  tailwind: {
    version: string;
    configuration: TailwindConfigAnalysis;
    customizations: string[];
  };
}

export interface DependencyAnalysis {
  production: {
    count: number;
    categories: Record<string, string[]>;
  };
  development: {
    count: number;
    categories: Record<string, string[]>;
  };
  security: {
    vulnerabilities: number;
    recommendations: string[];
  };
}

export interface AnalysisSummary {
  score: number;
  strengths: string[];
  improvements: string[];
  modernityIndex: number;
}

interface NextConfigAnalysis {
  typescript: boolean;
  eslint: boolean;
  experimental: string[];
  optimization: string[];
  security: string[];
}

interface TSConfigAnalysis {
  strict: boolean;
  target: string;
  module: string;
  lib: string[];
  strictChecks: string[];
}

interface TailwindConfigAnalysis {
  darkMode: string;
  customColors: number;
  customAnimations: number;
  plugins: string[];
}

export class TechStackAnalyzer {
  private projectRoot: string;

  constructor(projectRoot: string = process.cwd()) {
    this.projectRoot = projectRoot;
  }

  /**
   * 执行完整的技术栈分析
   */
  public async analyze(): Promise<TechStackAnalysis> {
    const framework = await this.analyzeFramework();
    const typescript = await this.analyzeTypeScript();
    const designSystem = await this.analyzeDesignSystem();
    const dependencies = await this.analyzeDependencies();
    const summary = this.generateSummary(framework, typescript, designSystem, dependencies);

    return {
      framework,
      typescript,
      designSystem,
      dependencies,
      summary
    };
  }

  /**
   * 分析Next.js和React框架配置
   */
  private async analyzeFramework(): Promise<FrameworkAnalysis> {
    const packageJson = this.readPackageJson();
    const nextConfig = this.readNextConfig();

    const nextjsFeatures = this.extractNextJSFeatures(nextConfig);
    const reactFeatures = this.extractReactFeatures(packageJson);

    return {
      nextjs: {
        version: packageJson.dependencies?.next || 'unknown',
        features: nextjsFeatures,
        configuration: this.analyzeNextConfig(nextConfig)
      },
      react: {
        version: packageJson.dependencies?.react || 'unknown',
        features: reactFeatures
      }
    };
  }

  /**
   * 分析TypeScript配置和类型安全覆盖率
   */
  private async analyzeTypeScript(): Promise<TypeScriptAnalysis> {
    const tsConfig = this.readTSConfig();
    const packageJson = this.readPackageJson();

    const strictChecks = this.extractStrictChecks(tsConfig);
    const pathAliases = tsConfig.compilerOptions?.paths || {};

    return {
      version: packageJson.devDependencies?.typescript || 'unknown',
      strictMode: tsConfig.compilerOptions?.strict || false,
      coverage: {
        percentage: this.calculateTypeScriptCoverage(tsConfig),
        strictChecks,
        pathAliases
      },
      configuration: this.analyzeTSConfig(tsConfig)
    };
  }

  /**
   * 分析ShadCN/UI和Tailwind CSS设计系统
   */
  private async analyzeDesignSystem(): Promise<DesignSystemAnalysis> {
    const componentsConfig = this.readComponentsConfig();
    const tailwindConfig = this.readTailwindConfig();
    const packageJson = this.readPackageJson();

    const shadcnComponents = this.extractShadCNComponents();
    const tailwindCustomizations = this.extractTailwindCustomizations(tailwindConfig);

    return {
      shadcn: {
        configured: !!componentsConfig,
        components: shadcnComponents,
        style: componentsConfig?.style || 'default',
        features: this.extractShadCNFeatures(componentsConfig)
      },
      tailwind: {
        version: packageJson.devDependencies?.tailwindcss || 'unknown',
        configuration: this.analyzeTailwindConfig(tailwindConfig),
        customizations: tailwindCustomizations
      }
    };
  }

  /**
   * 分析项目依赖结构
   */
  private async analyzeDependencies(): Promise<DependencyAnalysis> {
    const packageJson = this.readPackageJson();

    const prodDeps = packageJson.dependencies || {};
    const devDeps = packageJson.devDependencies || {};

    return {
      production: {
        count: Object.keys(prodDeps).length,
        categories: this.categorizeDependencies(prodDeps)
      },
      development: {
        count: Object.keys(devDeps).length,
        categories: this.categorizeDependencies(devDeps)
      },
      security: {
        vulnerabilities: 0, // 需要集成安全扫描工具
        recommendations: this.generateSecurityRecommendations(prodDeps, devDeps)
      }
    };
  }

  /**
   * 生成分析总结
   */
  private generateSummary(
    framework: FrameworkAnalysis,
    typescript: TypeScriptAnalysis,
    designSystem: DesignSystemAnalysis,
    dependencies: DependencyAnalysis
  ): AnalysisSummary {
    const scores = {
      framework: this.scoreFramework(framework),
      typescript: this.scoreTypeScript(typescript),
      designSystem: this.scoreDesignSystem(designSystem),
      dependencies: this.scoreDependencies(dependencies)
    };

    const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0) / 4;

    return {
      score: Math.round(totalScore * 100) / 100,
      strengths: this.identifyStrengths(framework, typescript, designSystem, dependencies),
      improvements: this.identifyImprovements(framework, typescript, designSystem, dependencies),
      modernityIndex: this.calculateModernityIndex(framework, typescript, designSystem)
    };
  }

  // 辅助方法

  private readPackageJson(): any {
    const path = join(this.projectRoot, 'package.json');
    if (!existsSync(path)) return {};
    return JSON.parse(readFileSync(path, 'utf-8'));
  }

  private readNextConfig(): any {
    const tsPath = join(this.projectRoot, 'next.config.ts');
    const jsPath = join(this.projectRoot, 'next.config.js');
    
    if (existsSync(tsPath)) {
      // 简化处理，实际应该解析TypeScript
      const content = readFileSync(tsPath, 'utf-8');
      return this.parseNextConfigContent(content);
    }
    
    if (existsSync(jsPath)) {
      // 简化处理，实际应该解析JavaScript
      const content = readFileSync(jsPath, 'utf-8');
      return this.parseNextConfigContent(content);
    }
    
    return {};
  }

  private readTSConfig(): any {
    const path = join(this.projectRoot, 'tsconfig.json');
    if (!existsSync(path)) return {};
    return JSON.parse(readFileSync(path, 'utf-8'));
  }

  private readComponentsConfig(): any {
    const path = join(this.projectRoot, 'components.json');
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, 'utf-8'));
  }

  private readTailwindConfig(): any {
    const tsPath = join(this.projectRoot, 'tailwind.config.ts');
    const jsPath = join(this.projectRoot, 'tailwind.config.js');
    
    if (existsSync(tsPath)) {
      const content = readFileSync(tsPath, 'utf-8');
      return this.parseTailwindConfigContent(content);
    }
    
    if (existsSync(jsPath)) {
      const content = readFileSync(jsPath, 'utf-8');
      return this.parseTailwindConfigContent(content);
    }
    
    return {};
  }

  private parseNextConfigContent(content: string): any {
    // 简化解析，提取关键配置
    const config: any = {};
    
    if (content.includes('experimental:')) {
      config.experimental = this.extractExperimentalFeatures(content);
    }
    
    if (content.includes('typescript:')) {
      config.typescript = !content.includes('ignoreBuildErrors: true');
    }
    
    if (content.includes('eslint:')) {
      config.eslint = !content.includes('ignoreDuringBuilds: true');
    }
    
    if (content.includes('headers')) {
      config.headers = true;
    }
    
    return config;
  }

  private parseTailwindConfigContent(content: string): any {
    // 简化解析，提取关键配置
    const config: any = {};
    
    if (content.includes('darkMode:')) {
      const match = content.match(/darkMode:\s*\[?['"]([^'"]+)['"]/);
      config.darkMode = match ? match[1] : 'media';
    }
    
    return config;
  }

  private extractNextJSFeatures(config: any): string[] {
    const features: string[] = [];
    
    if (config.experimental) {
      features.push('实验性功能');
      if (config.experimental.optimizePackageImports) features.push('包导入优化');
      if (config.experimental.webpackBuildWorker) features.push('Webpack构建工作线程');
    }
    
    if (config.images) features.push('图片优化');
    if (config.headers) features.push('安全头配置');
    if (config.webpack) features.push('自定义Webpack配置');
    
    return features;
  }

  private extractReactFeatures(packageJson: any): string[] {
    const features: string[] = [];
    const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
    
    if (deps['react']) features.push('React 18');
    if (deps['react-dom']) features.push('React DOM');
    if (deps['@types/react']) features.push('TypeScript支持');
    
    return features;
  }

  private extractStrictChecks(tsConfig: any): string[] {
    const checks: string[] = [];
    const options = tsConfig.compilerOptions || {};
    
    if (options.strict) checks.push('strict');
    if (options.noImplicitAny) checks.push('noImplicitAny');
    if (options.noImplicitReturns) checks.push('noImplicitReturns');
    if (options.noImplicitThis) checks.push('noImplicitThis');
    
    return checks;
  }

  private calculateTypeScriptCoverage(tsConfig: any): number {
    const options = tsConfig.compilerOptions || {};
    let score = 0;
    
    if (options.strict) score += 30;
    if (options.noImplicitAny) score += 20;
    if (options.noImplicitReturns !== false) score += 15;
    if (options.noImplicitThis) score += 15;
    if (options.exactOptionalPropertyTypes !== false) score += 10;
    if (options.noUncheckedIndexedAccess !== false) score += 10;
    
    return Math.min(score, 100);
  }

  private extractShadCNComponents(): string[] {
    // 扫描components/ui目录
    const uiPath = join(this.projectRoot, 'src/components/ui');
    if (!existsSync(uiPath)) return [];
    
    // 简化实现，实际应该扫描目录
    return ['button', 'card', 'dialog', 'input', 'label']; // 示例组件
  }

  private extractShadCNFeatures(config: any): string[] {
    if (!config) return [];
    
    const features: string[] = [];
    if (config.rsc) features.push('React Server Components');
    if (config.tsx) features.push('TypeScript支持');
    if (config.tailwind?.cssVariables) features.push('CSS变量');
    
    return features;
  }

  private extractTailwindCustomizations(config: any): string[] {
    const customizations: string[] = [];
    
    if (config.theme?.extend) {
      if (config.theme.extend.colors) customizations.push('自定义颜色');
      if (config.theme.extend.fontFamily) customizations.push('自定义字体');
      if (config.theme.extend.keyframes) customizations.push('自定义动画');
    }
    
    return customizations;
  }

  private categorizeDependencies(deps: Record<string, string>): Record<string, string[]> {
    const categories: Record<string, string[]> = {
      framework: [],
      ui: [],
      database: [],
      auth: [],
      testing: [],
      build: [],
      other: []
    };

    Object.keys(deps).forEach(dep => {
      if (['next', 'react', 'react-dom'].includes(dep)) {
        categories.framework.push(dep);
      } else if (dep.includes('@radix-ui') || dep.includes('lucide') || dep === 'tailwindcss') {
        categories.ui.push(dep);
      } else if (dep.includes('prisma') || dep.includes('database')) {
        categories.database.push(dep);
      } else if (dep.includes('auth') || dep === 'jsonwebtoken' || dep === 'bcryptjs') {
        categories.auth.push(dep);
      } else if (dep.includes('test') || dep.includes('jest')) {
        categories.testing.push(dep);
      } else if (dep.includes('webpack') || dep.includes('babel') || dep.includes('eslint')) {
        categories.build.push(dep);
      } else {
        categories.other.push(dep);
      }
    });

    return categories;
  }

  private generateSecurityRecommendations(prodDeps: any, devDeps: any): string[] {
    const recommendations: string[] = [];
    
    // 检查常见安全问题
    if (!prodDeps['helmet'] && !prodDeps['@next/headers']) {
      recommendations.push('考虑添加安全头配置');
    }
    
    if (prodDeps['jsonwebtoken'] && !prodDeps['bcryptjs']) {
      recommendations.push('建议使用bcryptjs进行密码哈希');
    }
    
    return recommendations;
  }

  private scoreFramework(framework: FrameworkAnalysis): number {
    let score = 0;
    
    // Next.js版本评分
    const nextVersion = parseFloat(framework.nextjs.version.replace(/[^\d.]/g, ''));
    if (nextVersion >= 15) score += 25;
    else if (nextVersion >= 14) score += 20;
    else if (nextVersion >= 13) score += 15;
    
    // React版本评分
    const reactVersion = parseFloat(framework.react.version.replace(/[^\d.]/g, ''));
    if (reactVersion >= 18) score += 25;
    else if (reactVersion >= 17) score += 20;
    
    // 功能特性评分
    score += Math.min(framework.nextjs.features.length * 5, 25);
    score += Math.min(framework.react.features.length * 5, 25);
    
    return Math.min(score, 100);
  }

  private scoreTypeScript(typescript: TypeScriptAnalysis): number {
    let score = 0;
    
    if (typescript.strictMode) score += 40;
    score += typescript.coverage.percentage * 0.6;
    
    return Math.min(score, 100);
  }

  private scoreDesignSystem(designSystem: DesignSystemAnalysis): number {
    let score = 0;
    
    if (designSystem.shadcn.configured) score += 30;
    score += Math.min(designSystem.shadcn.components.length * 2, 30);
    score += Math.min(designSystem.tailwind.customizations.length * 5, 20);
    score += Math.min(designSystem.shadcn.features.length * 5, 20);
    
    return Math.min(score, 100);
  }

  private scoreDependencies(dependencies: DependencyAnalysis): number {
    let score = 100;
    
    // 依赖数量过多扣分
    if (dependencies.production.count > 50) score -= 20;
    if (dependencies.development.count > 30) score -= 10;
    
    // 安全漏洞扣分
    score -= dependencies.security.vulnerabilities * 10;
    
    return Math.max(score, 0);
  }

  private identifyStrengths(
    framework: FrameworkAnalysis,
    typescript: TypeScriptAnalysis,
    designSystem: DesignSystemAnalysis,
    dependencies: DependencyAnalysis
  ): string[] {
    const strengths: string[] = [];
    
    if (framework.nextjs.version.includes('15')) {
      strengths.push('使用最新的Next.js 15版本');
    }
    
    if (typescript.strictMode) {
      strengths.push('启用TypeScript严格模式');
    }
    
    if (designSystem.shadcn.configured) {
      strengths.push('集成ShadCN/UI设计系统');
    }
    
    if (dependencies.production.count < 30) {
      strengths.push('依赖管理良好，包体积控制合理');
    }
    
    return strengths;
  }

  private identifyImprovements(
    framework: FrameworkAnalysis,
    typescript: TypeScriptAnalysis,
    designSystem: DesignSystemAnalysis,
    dependencies: DependencyAnalysis
  ): string[] {
    const improvements: string[] = [];
    
    if (typescript.coverage.percentage < 80) {
      improvements.push('提高TypeScript类型覆盖率');
    }
    
    if (!designSystem.shadcn.configured) {
      improvements.push('考虑集成设计系统');
    }
    
    if (dependencies.security.vulnerabilities > 0) {
      improvements.push('修复安全漏洞');
    }
    
    return improvements;
  }

  private calculateModernityIndex(
    framework: FrameworkAnalysis,
    typescript: TypeScriptAnalysis,
    designSystem: DesignSystemAnalysis
  ): number {
    let index = 0;
    
    // 框架现代性
    if (framework.nextjs.version.includes('15')) index += 30;
    if (framework.react.version.includes('18')) index += 25;
    
    // TypeScript现代性
    if (typescript.strictMode) index += 20;
    
    // 设计系统现代性
    if (designSystem.shadcn.configured) index += 15;
    if (designSystem.tailwind.customizations.length > 0) index += 10;
    
    return Math.min(index, 100);
  }

  private analyzeNextConfig(config: any): NextConfigAnalysis {
    return {
      typescript: config.typescript !== false,
      eslint: config.eslint !== false,
      experimental: this.extractExperimentalFeatures(JSON.stringify(config)),
      optimization: this.extractOptimizationFeatures(config),
      security: this.extractSecurityFeatures(config)
    };
  }

  private analyzeTSConfig(config: any): TSConfigAnalysis {
    const options = config.compilerOptions || {};
    
    return {
      strict: options.strict || false,
      target: options.target || 'ES5',
      module: options.module || 'commonjs',
      lib: options.lib || [],
      strictChecks: this.extractStrictChecks(config)
    };
  }

  private analyzeTailwindConfig(config: any): TailwindConfigAnalysis {
    const theme = config.theme || {};
    const extend = theme.extend || {};
    
    return {
      darkMode: config.darkMode || 'media',
      customColors: Object.keys(extend.colors || {}).length,
      customAnimations: Object.keys(extend.keyframes || {}).length,
      plugins: config.plugins ? config.plugins.length : 0
    };
  }

  private extractExperimentalFeatures(content: string): string[] {
    const features: string[] = [];
    
    if (content.includes('optimizePackageImports')) features.push('包导入优化');
    if (content.includes('webpackBuildWorker')) features.push('Webpack构建工作线程');
    if (content.includes('turbopack')) features.push('Turbopack支持');
    
    return features;
  }

  private extractOptimizationFeatures(config: any): string[] {
    const features: string[] = [];
    
    if (config.compress) features.push('Gzip压缩');
    if (config.webpack) features.push('Webpack优化');
    if (config.experimental?.optimizePackageImports) features.push('包导入优化');
    
    return features;
  }

  private extractSecurityFeatures(config: any): string[] {
    const features: string[] = [];
    
    if (config.headers) features.push('安全头配置');
    if (config.poweredByHeader === false) features.push('隐藏X-Powered-By头');
    
    return features;
  }
}