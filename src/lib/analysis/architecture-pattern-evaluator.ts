/**
 * 架构模式评估器
 * 分析组件化架构设计、数据流和状态管理模式、设计模式使用情况
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

export interface ArchitecturePatternAnalysis {
  componentArchitecture: ComponentArchitectureAnalysis;
  dataFlow: DataFlowAnalysis;
  stateManagement: StateManagementAnalysis;
  designPatterns: DesignPatternAnalysis;
  codeOrganization: CodeOrganizationAnalysis;
  summary: ArchitectureSummary;
}

export interface ComponentArchitectureAnalysis {
  componentCount: number;
  componentTypes: ComponentTypeBreakdown;
  reusability: ReusabilityMetrics;
  complexity: ComplexityMetrics;
  patterns: ComponentPatterns;
}

export interface ComponentTypeBreakdown {
  pages: number;
  components: number;
  layouts: number;
  hooks: number;
  utilities: number;
}

export interface ReusabilityMetrics {
  reusableComponents: number;
  singleUseComponents: number;
  reusabilityRatio: number;
  sharedUtilities: number;
}

export interface ComplexityMetrics {
  averageLinesPerComponent: number;
  maxComponentSize: number;
  complexComponents: string[];
  simplicityScore: number;
}

export interface ComponentPatterns {
  composition: number;
  renderProps: number;
  hoc: number;
  customHooks: number;
  contextProviders: number;
}

export interface DataFlowAnalysis {
  patterns: DataFlowPatterns;
  apiIntegration: APIIntegrationAnalysis;
  dataFetching: DataFetchingAnalysis;
  caching: CachingAnalysis;
}

export interface DataFlowPatterns {
  unidirectional: boolean;
  propsDown: number;
  callbacksUp: number;
  contextUsage: number;
  stateLifting: number;
}

export interface APIIntegrationAnalysis {
  restEndpoints: number;
  apiRoutes: number;
  errorHandling: boolean;
  typeDefinitions: boolean;
  middleware: string[];
}

export interface DataFetchingAnalysis {
  clientSide: number;
  serverSide: number;
  staticGeneration: number;
  incrementalRegeneration: number;
  patterns: string[];
}

export interface CachingAnalysis {
  strategies: string[];
  implementation: string[];
  coverage: number;
}

export interface StateManagementAnalysis {
  patterns: StateManagementPatterns;
  stores: StoreAnalysis;
  localState: LocalStateAnalysis;
  globalState: GlobalStateAnalysis;
}

export interface StateManagementPatterns {
  useState: number;
  useReducer: number;
  contextAPI: number;
  externalStores: string[];
  stateColocation: boolean;
}

export interface StoreAnalysis {
  zustandStores: number;
  reduxStores: number;
  customStores: number;
  storeComplexity: number;
}

export interface LocalStateAnalysis {
  componentState: number;
  formState: number;
  temporaryState: number;
  derivedState: number;
}

export interface GlobalStateAnalysis {
  sharedState: number;
  userState: number;
  applicationState: number;
  cacheState: number;
}

export interface DesignPatternAnalysis {
  creational: CreationalPatterns;
  structural: StructuralPatterns;
  behavioral: BehavioralPatterns;
  reactSpecific: ReactSpecificPatterns;
}

export interface CreationalPatterns {
  factory: number;
  builder: number;
  singleton: number;
  prototype: number;
}

export interface StructuralPatterns {
  adapter: number;
  decorator: number;
  facade: number;
  composite: number;
  proxy: number;
}

export interface BehavioralPatterns {
  observer: number;
  strategy: number;
  command: number;
  mediator: number;
  iterator: number;
}

export interface ReactSpecificPatterns {
  hoc: number;
  renderProps: number;
  compoundComponents: number;
  controlledComponents: number;
  uncontrolledComponents: number;
}

export interface CodeOrganizationAnalysis {
  structure: ProjectStructure;
  modularity: ModularityMetrics;
  coupling: CouplingAnalysis;
  cohesion: CohesionAnalysis;
}

export interface ProjectStructure {
  directories: number;
  maxDepth: number;
  organizationPattern: string;
  separationOfConcerns: boolean;
}

export interface ModularityMetrics {
  modules: number;
  averageModuleSize: number;
  moduleComplexity: number;
  interfaceQuality: number;
}

export interface CouplingAnalysis {
  tightCoupling: number;
  looseCoupling: number;
  couplingScore: number;
  dependencies: DependencyMetrics;
}

export interface CohesionAnalysis {
  functionalCohesion: number;
  sequentialCohesion: number;
  communicationalCohesion: number;
  cohesionScore: number;
}

export interface DependencyMetrics {
  internal: number;
  external: number;
  circular: number;
  depth: number;
}

export interface ArchitectureSummary {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  maintainabilityIndex: number;
  scalabilityScore: number;
}

export class ArchitecturePatternEvaluator {
  private projectRoot: string;
  private sourceRoot: string;

  constructor(projectRoot: string = process.cwd()) {
    this.projectRoot = projectRoot;
    this.sourceRoot = join(projectRoot, 'src');
  }

  /**
   * 执行完整的架构模式分析
   */
  public async analyze(): Promise<ArchitecturePatternAnalysis> {
    const componentArchitecture = await this.analyzeComponentArchitecture();
    const dataFlow = await this.analyzeDataFlow();
    const stateManagement = await this.analyzeStateManagement();
    const designPatterns = await this.analyzeDesignPatterns();
    const codeOrganization = await this.analyzeCodeOrganization();
    const summary = this.generateSummary(
      componentArchitecture,
      dataFlow,
      stateManagement,
      designPatterns,
      codeOrganization
    );

    return {
      componentArchitecture,
      dataFlow,
      stateManagement,
      designPatterns,
      codeOrganization,
      summary
    };
  }

  /**
   * 分析组件化架构设计
   */
  private async analyzeComponentArchitecture(): Promise<ComponentArchitectureAnalysis> {
    const files = this.getAllSourceFiles();
    const componentFiles = files.filter(f => this.isComponentFile(f));
    
    const componentTypes = this.analyzeComponentTypes(files);
    const reusability = this.analyzeReusability(componentFiles);
    const complexity = this.analyzeComplexity(componentFiles);
    const patterns = this.analyzeComponentPatterns(componentFiles);

    return {
      componentCount: componentFiles.length,
      componentTypes,
      reusability,
      complexity,
      patterns
    };
  }

  /**
   * 分析数据流模式
   */
  private async analyzeDataFlow(): Promise<DataFlowAnalysis> {
    const files = this.getAllSourceFiles();
    
    const patterns = this.analyzeDataFlowPatterns(files);
    const apiIntegration = this.analyzeAPIIntegration();
    const dataFetching = this.analyzeDataFetching(files);
    const caching = this.analyzeCaching(files);

    return {
      patterns,
      apiIntegration,
      dataFetching,
      caching
    };
  }

  /**
   * 分析状态管理模式
   */
  private async analyzeStateManagement(): Promise<StateManagementAnalysis> {
    const files = this.getAllSourceFiles();
    
    const patterns = this.analyzeStateManagementPatterns(files);
    const stores = this.analyzeStores();
    const localState = this.analyzeLocalState(files);
    const globalState = this.analyzeGlobalState(files);

    return {
      patterns,
      stores,
      localState,
      globalState
    };
  }

  /**
   * 分析设计模式使用情况
   */
  private async analyzeDesignPatterns(): Promise<DesignPatternAnalysis> {
    const files = this.getAllSourceFiles();
    
    const creational = this.analyzeCreationalPatterns(files);
    const structural = this.analyzeStructuralPatterns(files);
    const behavioral = this.analyzeBehavioralPatterns(files);
    const reactSpecific = this.analyzeReactSpecificPatterns(files);

    return {
      creational,
      structural,
      behavioral,
      reactSpecific
    };
  }

  /**
   * 分析代码组织结构
   */
  private async analyzeCodeOrganization(): Promise<CodeOrganizationAnalysis> {
    const structure = this.analyzeProjectStructure();
    const modularity = this.analyzeModularity();
    const coupling = this.analyzeCoupling();
    const cohesion = this.analyzeCohesion();

    return {
      structure,
      modularity,
      coupling,
      cohesion
    };
  }

  // 辅助方法

  private getAllSourceFiles(): string[] {
    const files: string[] = [];
    const visited = new Set<string>();
    
    const scanDirectory = (dir: string, depth = 0) => {
      if (!existsSync(dir) || visited.has(dir) || depth > 10) return;
      visited.add(dir);
      
      try {
        const items = readdirSync(dir);
        for (const item of items) {
          const fullPath = join(dir, item);
          
          try {
            const stat = statSync(fullPath);
            
            if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
              scanDirectory(fullPath, depth + 1);
            } else if (stat.isFile() && this.isSourceFile(fullPath)) {
              files.push(fullPath);
            }
          } catch (error) {
            // Skip files that can't be accessed
            continue;
          }
        }
      } catch (error) {
        // Skip directories that can't be read
        return;
      }
    };

    scanDirectory(this.sourceRoot);
    return files;
  }

  private isSourceFile(filePath: string): boolean {
    const ext = extname(filePath);
    return ['.ts', '.tsx', '.js', '.jsx'].includes(ext);
  }

  private isComponentFile(filePath: string): boolean {
    const content = this.readFileContent(filePath);
    return content.includes('export') && 
           (content.includes('function') || content.includes('const')) &&
           (content.includes('jsx') || content.includes('tsx') || content.includes('React'));
  }

  private readFileContent(filePath: string): string {
    try {
      return readFileSync(filePath, 'utf-8');
    } catch {
      return '';
    }
  }

  private analyzeComponentTypes(files: string[]): ComponentTypeBreakdown {
    let pages = 0;
    let components = 0;
    let layouts = 0;
    let hooks = 0;
    let utilities = 0;

    files.forEach(file => {
      if (file.includes('/app/') && file.includes('page.')) pages++;
      else if (file.includes('/components/')) components++;
      else if (file.includes('/layout')) layouts++;
      else if (file.includes('/hooks/') || file.includes('use')) hooks++;
      else if (file.includes('/lib/') || file.includes('/utils/')) utilities++;
    });

    return { pages, components, layouts, hooks, utilities };
  }

  private analyzeReusability(componentFiles: string[]): ReusabilityMetrics {
    // 简化实现：基于文件名和导入分析
    const reusableComponents = componentFiles.filter(f => 
      f.includes('/ui/') || f.includes('/shared/') || f.includes('/common/')
    ).length;
    
    const singleUseComponents = componentFiles.length - reusableComponents;
    const reusabilityRatio = componentFiles.length > 0 ? 
      reusableComponents / componentFiles.length : 0;

    return {
      reusableComponents,
      singleUseComponents,
      reusabilityRatio,
      sharedUtilities: this.countSharedUtilities()
    };
  }

  private analyzeComplexity(componentFiles: string[]): ComplexityMetrics {
    let totalLines = 0;
    let maxSize = 0;
    const complexComponents: string[] = [];

    componentFiles.forEach(file => {
      const content = this.readFileContent(file);
      const lines = content.split('\n').length;
      totalLines += lines;
      
      if (lines > maxSize) maxSize = lines;
      if (lines > 200) complexComponents.push(file);
    });

    const averageLinesPerComponent = componentFiles.length > 0 ? 
      totalLines / componentFiles.length : 0;
    
    const simplicityScore = Math.max(0, 100 - (averageLinesPerComponent / 5));

    return {
      averageLinesPerComponent,
      maxComponentSize: maxSize,
      complexComponents,
      simplicityScore
    };
  }

  private analyzeComponentPatterns(componentFiles: string[]): ComponentPatterns {
    let composition = 0;
    let renderProps = 0;
    let hoc = 0;
    let customHooks = 0;
    let contextProviders = 0;

    componentFiles.forEach(file => {
      const content = this.readFileContent(file);
      
      if (content.includes('children') && content.includes('React.ReactNode')) composition++;
      if (content.includes('render=') || content.includes('children=')) renderProps++;
      if (content.includes('withComponent') || content.includes('HOC')) hoc++;
      if (content.includes('use') && content.includes('function use')) customHooks++;
      if (content.includes('Provider') && content.includes('Context')) contextProviders++;
    });

    return { composition, renderProps, hoc, customHooks, contextProviders };
  }

  private analyzeDataFlowPatterns(files: string[]): DataFlowPatterns {
    let propsDown = 0;
    let callbacksUp = 0;
    let contextUsage = 0;
    let stateLifting = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      propsDown += (content.match(/props\./g) || []).length;
      callbacksUp += (content.match(/on[A-Z]\w+/g) || []).length;
      contextUsage += (content.match(/useContext|Context\./g) || []).length;
      if (content.includes('useState') && content.includes('props')) stateLifting++;
    });

    return {
      unidirectional: true, // React默认单向数据流
      propsDown,
      callbacksUp,
      contextUsage,
      stateLifting
    };
  }

  private analyzeAPIIntegration(): APIIntegrationAnalysis {
    const apiDir = join(this.sourceRoot, 'app/api');
    let apiRoutes = 0;
    
    if (existsSync(apiDir)) {
      apiRoutes = this.countFilesInDirectory(apiDir, 'route.');
    }

    return {
      restEndpoints: apiRoutes,
      apiRoutes,
      errorHandling: this.hasErrorHandling(),
      typeDefinitions: this.hasAPITypeDefinitions(),
      middleware: this.getMiddleware()
    };
  }

  private analyzeDataFetching(files: string[]): DataFetchingAnalysis {
    let clientSide = 0;
    let serverSide = 0;
    let staticGeneration = 0;
    let incrementalRegeneration = 0;
    const patterns: string[] = [];

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      if (content.includes('useEffect') && content.includes('fetch')) clientSide++;
      if (content.includes('getServerSideProps') || content.includes('async function')) serverSide++;
      if (content.includes('getStaticProps')) staticGeneration++;
      if (content.includes('revalidate')) incrementalRegeneration++;
      
      if (content.includes('useSWR')) patterns.push('SWR');
      if (content.includes('useQuery')) patterns.push('React Query');
      if (content.includes('fetch')) patterns.push('Fetch API');
    });

    return {
      clientSide,
      serverSide,
      staticGeneration,
      incrementalRegeneration,
      patterns: [...new Set(patterns)]
    };
  }

  private analyzeCaching(files: string[]): CachingAnalysis {
    const strategies: string[] = [];
    const implementation: string[] = [];
    let coverage = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      if (content.includes('cache')) {
        coverage++;
        if (content.includes('localStorage')) implementation.push('localStorage');
        if (content.includes('sessionStorage')) implementation.push('sessionStorage');
        if (content.includes('Redis')) implementation.push('Redis');
        if (content.includes('memory')) strategies.push('内存缓存');
      }
    });

    return {
      strategies: [...new Set(strategies)],
      implementation: [...new Set(implementation)],
      coverage: files.length > 0 ? coverage / files.length * 100 : 0
    };
  }

  private analyzeStateManagementPatterns(files: string[]): StateManagementPatterns {
    let useState = 0;
    let useReducer = 0;
    let contextAPI = 0;
    const externalStores: string[] = [];
    let stateColocation = false;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      useState += (content.match(/useState/g) || []).length;
      useReducer += (content.match(/useReducer/g) || []).length;
      contextAPI += (content.match(/useContext/g) || []).length;
      
      if (content.includes('zustand')) externalStores.push('Zustand');
      if (content.includes('redux')) externalStores.push('Redux');
      if (content.includes('jotai')) externalStores.push('Jotai');
      
      if (content.includes('useState') && !content.includes('global')) stateColocation = true;
    });

    return {
      useState,
      useReducer,
      contextAPI,
      externalStores: [...new Set(externalStores)],
      stateColocation
    };
  }

  private analyzeStores(): StoreAnalysis {
    const storesDir = join(this.sourceRoot, 'stores');
    let zustandStores = 0;
    let reduxStores = 0;
    let customStores = 0;

    if (existsSync(storesDir)) {
      const storeFiles = readdirSync(storesDir);
      storeFiles.forEach(file => {
        const content = this.readFileContent(join(storesDir, file));
        if (content.includes('zustand')) zustandStores++;
        else if (content.includes('redux')) reduxStores++;
        else customStores++;
      });
    }

    return {
      zustandStores,
      reduxStores,
      customStores,
      storeComplexity: zustandStores + reduxStores + customStores
    };
  }

  private analyzeLocalState(files: string[]): LocalStateAnalysis {
    let componentState = 0;
    let formState = 0;
    let temporaryState = 0;
    let derivedState = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      componentState += (content.match(/useState/g) || []).length;
      if (content.includes('form') || content.includes('input')) formState++;
      if (content.includes('loading') || content.includes('error')) temporaryState++;
      if (content.includes('useMemo') || content.includes('computed')) derivedState++;
    });

    return { componentState, formState, temporaryState, derivedState };
  }

  private analyzeGlobalState(files: string[]): GlobalStateAnalysis {
    let sharedState = 0;
    let userState = 0;
    let applicationState = 0;
    let cacheState = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      if (content.includes('shared') || content.includes('global')) sharedState++;
      if (content.includes('user') || content.includes('auth')) userState++;
      if (content.includes('app') || content.includes('config')) applicationState++;
      if (content.includes('cache') || content.includes('query')) cacheState++;
    });

    return { sharedState, userState, applicationState, cacheState };
  }

  private analyzeCreationalPatterns(files: string[]): CreationalPatterns {
    let factory = 0;
    let builder = 0;
    let singleton = 0;
    let prototype = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      if (content.includes('Factory') || content.includes('create')) factory++;
      if (content.includes('Builder') || content.includes('build')) builder++;
      if (content.includes('getInstance') || content.includes('singleton')) singleton++;
      if (content.includes('clone') || content.includes('prototype')) prototype++;
    });

    return { factory, builder, singleton, prototype };
  }

  private analyzeStructuralPatterns(files: string[]): StructuralPatterns {
    let adapter = 0;
    let decorator = 0;
    let facade = 0;
    let composite = 0;
    let proxy = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      if (content.includes('Adapter') || content.includes('adapt')) adapter++;
      if (content.includes('Decorator') || content.includes('with')) decorator++;
      if (content.includes('Facade') || content.includes('interface')) facade++;
      if (content.includes('Composite') || content.includes('children')) composite++;
      if (content.includes('Proxy') || content.includes('proxy')) proxy++;
    });

    return { adapter, decorator, facade, composite, proxy };
  }

  private analyzeBehavioralPatterns(files: string[]): BehavioralPatterns {
    let observer = 0;
    let strategy = 0;
    let command = 0;
    let mediator = 0;
    let iterator = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      if (content.includes('Observer') || content.includes('subscribe')) observer++;
      if (content.includes('Strategy') || content.includes('algorithm')) strategy++;
      if (content.includes('Command') || content.includes('execute')) command++;
      if (content.includes('Mediator') || content.includes('mediate')) mediator++;
      if (content.includes('Iterator') || content.includes('next')) iterator++;
    });

    return { observer, strategy, command, mediator, iterator };
  }

  private analyzeReactSpecificPatterns(files: string[]): ReactSpecificPatterns {
    let hoc = 0;
    let renderProps = 0;
    let compoundComponents = 0;
    let controlledComponents = 0;
    let uncontrolledComponents = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      
      if (content.includes('withComponent') || content.includes('HOC')) hoc++;
      if (content.includes('render=') || content.includes('children=')) renderProps++;
      if (content.includes('compound') || content.includes('subcomponent')) compoundComponents++;
      if (content.includes('value=') && content.includes('onChange=')) controlledComponents++;
      if (content.includes('defaultValue=') || content.includes('ref=')) uncontrolledComponents++;
    });

    return { hoc, renderProps, compoundComponents, controlledComponents, uncontrolledComponents };
  }

  private analyzeProjectStructure(): ProjectStructure {
    const directories = this.countDirectories(this.sourceRoot);
    const maxDepth = this.getMaxDirectoryDepth(this.sourceRoot);
    const organizationPattern = this.detectOrganizationPattern();
    const separationOfConcerns = this.hasSeparationOfConcerns();

    return { directories, maxDepth, organizationPattern, separationOfConcerns };
  }

  private analyzeModularity(): ModularityMetrics {
    const files = this.getAllSourceFiles();
    const modules = files.length;
    const totalSize = files.reduce((sum, file) => {
      return sum + this.readFileContent(file).split('\n').length;
    }, 0);
    const averageModuleSize = modules > 0 ? totalSize / modules : 0;

    return {
      modules,
      averageModuleSize,
      moduleComplexity: this.calculateModuleComplexity(files),
      interfaceQuality: this.calculateInterfaceQuality(files)
    };
  }

  private analyzeCoupling(): CouplingAnalysis {
    const files = this.getAllSourceFiles();
    let tightCoupling = 0;
    let looseCoupling = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      const imports = (content.match(/import.*from/g) || []).length;
      
      if (imports > 10) tightCoupling++;
      else looseCoupling++;
    });

    return {
      tightCoupling,
      looseCoupling,
      couplingScore: looseCoupling / (tightCoupling + looseCoupling) * 100,
      dependencies: this.analyzeDependencies(files)
    };
  }

  private analyzeCohesion(): CohesionAnalysis {
    // 简化实现
    return {
      functionalCohesion: 80,
      sequentialCohesion: 70,
      communicationalCohesion: 75,
      cohesionScore: 75
    };
  }

  private generateSummary(
    componentArchitecture: ComponentArchitectureAnalysis,
    dataFlow: DataFlowAnalysis,
    stateManagement: StateManagementAnalysis,
    designPatterns: DesignPatternAnalysis,
    codeOrganization: CodeOrganizationAnalysis
  ): ArchitectureSummary {
    const scores = {
      component: this.scoreComponentArchitecture(componentArchitecture),
      dataFlow: this.scoreDataFlow(dataFlow),
      state: this.scoreStateManagement(stateManagement),
      patterns: this.scoreDesignPatterns(designPatterns),
      organization: this.scoreCodeOrganization(codeOrganization)
    };

    const overallScore = Object.values(scores).reduce((sum, score) => sum + score, 0) / 5;

    return {
      overallScore: Math.round(overallScore * 100) / 100,
      strengths: this.identifyArchitectureStrengths(componentArchitecture, dataFlow, stateManagement),
      weaknesses: this.identifyArchitectureWeaknesses(componentArchitecture, dataFlow, stateManagement),
      recommendations: this.generateArchitectureRecommendations(componentArchitecture, dataFlow, stateManagement),
      maintainabilityIndex: this.calculateMaintainabilityIndex(codeOrganization),
      scalabilityScore: this.calculateScalabilityScore(componentArchitecture, stateManagement)
    };
  }

  // 更多辅助方法...

  private countSharedUtilities(): number {
    const utilsDir = join(this.sourceRoot, 'lib');
    return existsSync(utilsDir) ? this.countFilesInDirectory(utilsDir) : 0;
  }

  private countFilesInDirectory(dir: string, pattern?: string): number {
    if (!existsSync(dir)) return 0;
    
    const files = readdirSync(dir);
    return pattern ? 
      files.filter(f => f.includes(pattern)).length : 
      files.filter(f => this.isSourceFile(join(dir, f))).length;
  }

  private hasErrorHandling(): boolean {
    const files = this.getAllSourceFiles();
    return files.some(file => {
      const content = this.readFileContent(file);
      return content.includes('try') || content.includes('catch') || content.includes('error');
    });
  }

  private hasAPITypeDefinitions(): boolean {
    const typesDir = join(this.sourceRoot, 'types');
    return existsSync(typesDir);
  }

  private getMiddleware(): string[] {
    const middlewareFile = join(this.sourceRoot, 'middleware.ts');
    return existsSync(middlewareFile) ? ['Next.js Middleware'] : [];
  }

  private countDirectories(dir: string, visited = new Set<string>(), depth = 0): number {
    if (!existsSync(dir) || visited.has(dir) || depth > 10) return 0;
    visited.add(dir);
    
    let count = 0;
    
    try {
      const items = readdirSync(dir);
      
      for (const item of items) {
        const fullPath = join(dir, item);
        try {
          if (statSync(fullPath).isDirectory() && !item.startsWith('.')) {
            count++;
            count += this.countDirectories(fullPath, visited, depth + 1);
          }
        } catch (error) {
          // Skip files that can't be accessed
          continue;
        }
      }
    } catch (error) {
      // Skip directories that can't be read
      return count;
    }
    
    return count;
  }

  private getMaxDirectoryDepth(dir: string, currentDepth = 0, visited = new Set<string>()): number {
    if (!existsSync(dir) || visited.has(dir) || currentDepth > 10) return currentDepth;
    visited.add(dir);
    
    let maxDepth = currentDepth;
    
    try {
      const items = readdirSync(dir);
      
      for (const item of items) {
        const fullPath = join(dir, item);
        try {
          if (statSync(fullPath).isDirectory() && !item.startsWith('.')) {
            const depth = this.getMaxDirectoryDepth(fullPath, currentDepth + 1, visited);
            maxDepth = Math.max(maxDepth, depth);
          }
        } catch (error) {
          // Skip files that can't be accessed
          continue;
        }
      }
    } catch (error) {
      // Skip directories that can't be read
      return maxDepth;
    }
    
    return maxDepth;
  }

  private detectOrganizationPattern(): string {
    const hasFeatureBasedStructure = existsSync(join(this.sourceRoot, 'features'));
    const hasLayeredStructure = existsSync(join(this.sourceRoot, 'components')) && 
                               existsSync(join(this.sourceRoot, 'lib'));
    
    if (hasFeatureBasedStructure) return 'Feature-based';
    if (hasLayeredStructure) return 'Layered';
    return 'Mixed';
  }

  private hasSeparationOfConcerns(): boolean {
    return existsSync(join(this.sourceRoot, 'components')) &&
           existsSync(join(this.sourceRoot, 'lib')) &&
           existsSync(join(this.sourceRoot, 'hooks'));
  }

  private calculateModuleComplexity(files: string[]): number {
    // 简化实现：基于平均文件大小和导入数量
    let totalComplexity = 0;
    
    files.forEach(file => {
      const content = this.readFileContent(file);
      const lines = content.split('\n').length;
      const imports = (content.match(/import/g) || []).length;
      totalComplexity += lines + imports * 2;
    });
    
    return files.length > 0 ? totalComplexity / files.length : 0;
  }

  private calculateInterfaceQuality(files: string[]): number {
    let qualityScore = 0;
    
    files.forEach(file => {
      const content = this.readFileContent(file);
      if (content.includes('interface') || content.includes('type')) qualityScore += 10;
      if (content.includes('export')) qualityScore += 5;
      if (content.includes('/**')) qualityScore += 5; // JSDoc
    });
    
    return Math.min(qualityScore / files.length, 100);
  }

  private analyzeDependencies(files: string[]): DependencyMetrics {
    let internal = 0;
    let external = 0;
    let circular = 0;
    let maxDepth = 0;

    files.forEach(file => {
      const content = this.readFileContent(file);
      const imports = content.match(/import.*from ['"]([^'"]+)['"]/g) || [];
      
      imports.forEach(imp => {
        if (imp.includes('./') || imp.includes('../')) internal++;
        else external++;
      });
    });

    return { internal, external, circular, depth: maxDepth };
  }

  private scoreComponentArchitecture(arch: ComponentArchitectureAnalysis): number {
    let score = 0;
    
    // 组件数量合理性
    if (arch.componentCount > 20 && arch.componentCount < 100) score += 25;
    
    // 可复用性
    score += arch.reusability.reusabilityRatio * 25;
    
    // 复杂度控制
    score += Math.min(arch.complexity.simplicityScore, 25);
    
    // 模式使用
    score += Math.min((arch.patterns.composition + arch.patterns.customHooks) * 5, 25);
    
    return Math.min(score, 100);
  }

  private scoreDataFlow(dataFlow: DataFlowAnalysis): number {
    let score = 0;
    
    if (dataFlow.patterns.unidirectional) score += 30;
    if (dataFlow.apiIntegration.errorHandling) score += 20;
    if (dataFlow.apiIntegration.typeDefinitions) score += 20;
    score += Math.min(dataFlow.caching.coverage, 30);
    
    return Math.min(score, 100);
  }

  private scoreStateManagement(state: StateManagementAnalysis): number {
    let score = 0;
    
    if (state.patterns.stateColocation) score += 30;
    score += Math.min(state.patterns.externalStores.length * 20, 40);
    score += Math.min(state.stores.zustandStores * 15, 30);
    
    return Math.min(score, 100);
  }

  private scoreDesignPatterns(patterns: DesignPatternAnalysis): number {
    const totalPatterns = Object.values(patterns.creational).reduce((a, b) => a + b, 0) +
                         Object.values(patterns.structural).reduce((a, b) => a + b, 0) +
                         Object.values(patterns.behavioral).reduce((a, b) => a + b, 0) +
                         Object.values(patterns.reactSpecific).reduce((a, b) => a + b, 0);
    
    return Math.min(totalPatterns * 5, 100);
  }

  private scoreCodeOrganization(org: CodeOrganizationAnalysis): number {
    let score = 0;
    
    if (org.structure.separationOfConcerns) score += 30;
    score += Math.min(org.modularity.interfaceQuality, 30);
    score += Math.min(org.coupling.couplingScore, 25);
    score += Math.min(org.cohesion.cohesionScore, 15);
    
    return Math.min(score, 100);
  }

  private identifyArchitectureStrengths(
    componentArch: ComponentArchitectureAnalysis,
    dataFlow: DataFlowAnalysis,
    stateManagement: StateManagementAnalysis
  ): string[] {
    const strengths: string[] = [];
    
    if (componentArch.reusability.reusabilityRatio > 0.6) {
      strengths.push('组件复用性良好');
    }
    
    if (dataFlow.patterns.unidirectional) {
      strengths.push('单向数据流设计');
    }
    
    if (stateManagement.patterns.stateColocation) {
      strengths.push('状态就近管理');
    }
    
    if (componentArch.complexity.simplicityScore > 80) {
      strengths.push('组件复杂度控制良好');
    }
    
    return strengths;
  }

  private identifyArchitectureWeaknesses(
    componentArch: ComponentArchitectureAnalysis,
    dataFlow: DataFlowAnalysis,
    stateManagement: StateManagementAnalysis
  ): string[] {
    const weaknesses: string[] = [];
    
    if (componentArch.complexity.complexComponents.length > 5) {
      weaknesses.push('存在过于复杂的组件');
    }
    
    if (!dataFlow.apiIntegration.errorHandling) {
      weaknesses.push('缺乏统一的错误处理');
    }
    
    if (stateManagement.patterns.externalStores.length === 0 && stateManagement.patterns.contextAPI === 0) {
      weaknesses.push('缺乏全局状态管理');
    }
    
    return weaknesses;
  }

  private generateArchitectureRecommendations(
    componentArch: ComponentArchitectureAnalysis,
    dataFlow: DataFlowAnalysis,
    stateManagement: StateManagementAnalysis
  ): string[] {
    const recommendations: string[] = [];
    
    if (componentArch.reusability.reusabilityRatio < 0.4) {
      recommendations.push('提高组件复用性，抽取通用组件');
    }
    
    if (dataFlow.caching.coverage < 50) {
      recommendations.push('增加缓存策略以提高性能');
    }
    
    if (stateManagement.patterns.externalStores.length === 0) {
      recommendations.push('考虑引入状态管理库如Zustand');
    }
    
    return recommendations;
  }

  private calculateMaintainabilityIndex(org: CodeOrganizationAnalysis): number {
    return (org.modularity.interfaceQuality + org.coupling.couplingScore + org.cohesion.cohesionScore) / 3;
  }

  private calculateScalabilityScore(
    componentArch: ComponentArchitectureAnalysis,
    stateManagement: StateManagementAnalysis
  ): number {
    let score = 0;
    
    score += componentArch.reusability.reusabilityRatio * 40;
    score += Math.min(stateManagement.patterns.externalStores.length * 20, 40);
    score += Math.min(componentArch.patterns.customHooks * 5, 20);
    
    return Math.min(score, 100);
  }
}