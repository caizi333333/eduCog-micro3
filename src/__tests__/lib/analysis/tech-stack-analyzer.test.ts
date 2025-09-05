/**
 * 技术栈分析组件测试
 */

import { TechStackAnalyzer } from '@/lib/analysis/tech-stack-analyzer';
import { join } from 'path';

// Mock fs module
jest.mock('fs', () => ({
  readFileSync: jest.fn(),
  existsSync: jest.fn(),
}));

const mockFs = require('fs');

describe('TechStackAnalyzer', () => {
  let analyzer: TechStackAnalyzer;
  const mockProjectRoot = '/mock/project';

  beforeEach(() => {
    analyzer = new TechStackAnalyzer(mockProjectRoot);
    jest.clearAllMocks();
  });

  describe('analyze', () => {
    beforeEach(() => {
      // Mock package.json
      mockFs.existsSync.mockImplementation((path: string) => {
        return path.includes('package.json') || 
               path.includes('tsconfig.json') || 
               path.includes('components.json') ||
               path.includes('next.config.ts') ||
               path.includes('tailwind.config.ts');
      });

      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            dependencies: {
              'next': '^15.5.2',
              'react': '^18.3.1',
              'react-dom': '^18.3.1',
              '@radix-ui/react-accordion': '^1.2.3',
              'tailwindcss': '^3.4.1'
            },
            devDependencies: {
              'typescript': '^5',
              '@types/react': '^18',
              'eslint': '^8'
            }
          });
        }
        
        if (path.includes('tsconfig.json')) {
          return JSON.stringify({
            compilerOptions: {
              strict: true,
              noImplicitAny: true,
              target: 'ES2017',
              module: 'esnext',
              lib: ['dom', 'dom.iterable', 'es6'],
              paths: {
                '@/*': ['./src/*']
              }
            }
          });
        }
        
        if (path.includes('components.json')) {
          return JSON.stringify({
            style: 'default',
            rsc: true,
            tsx: true,
            tailwind: {
              cssVariables: true
            }
          });
        }
        
        if (path.includes('next.config.ts')) {
          return `
            const nextConfig = {
              experimental: {
                optimizePackageImports: ['lucide-react'],
                webpackBuildWorker: true
              },
              typescript: {
                ignoreBuildErrors: false
              },
              headers: async () => [
                {
                  source: '/(.*)',
                  headers: [
                    { key: 'X-Frame-Options', value: 'DENY' }
                  ]
                }
              ]
            };
            export default nextConfig;
          `;
        }
        
        if (path.includes('tailwind.config.ts')) {
          return `
            export default {
              darkMode: ['class'],
              theme: {
                extend: {
                  colors: {
                    primary: 'hsl(var(--primary))'
                  },
                  keyframes: {
                    'accordion-down': {
                      from: { height: '0' },
                      to: { height: 'var(--radix-accordion-content-height)' }
                    }
                  }
                }
              }
            };
          `;
        }
        
        return '{}';
      });
    });

    it('should analyze framework configuration correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.framework.nextjs.version).toBe('^15.5.2');
      expect(result.framework.react.version).toBe('^18.3.1');
      expect(result.framework.nextjs.features).toContain('实验性功能');
      expect(result.framework.nextjs.features).toContain('安全头配置');
    });

    it('should analyze TypeScript configuration correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.typescript.strictMode).toBe(true);
      expect(result.typescript.coverage.strictChecks).toContain('strict');
      expect(result.typescript.coverage.strictChecks).toContain('noImplicitAny');
      expect(result.typescript.coverage.percentage).toBeGreaterThan(80);
    });

    it('should analyze design system correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.designSystem.shadcn.configured).toBe(true);
      expect(result.designSystem.shadcn.style).toBe('default');
      expect(result.designSystem.shadcn.features).toContain('React Server Components');
      expect(result.designSystem.shadcn.features).toContain('TypeScript支持');
      expect(result.designSystem.shadcn.features).toContain('CSS变量');
    });

    it('should categorize dependencies correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.dependencies.production.categories.framework).toContain('next');
      expect(result.dependencies.production.categories.framework).toContain('react');
      expect(result.dependencies.production.categories.ui).toContain('tailwindcss');
      expect(result.dependencies.development.categories.build).toContain('eslint');
    });

    it('should generate meaningful summary', async () => {
      const result = await analyzer.analyze();
      
      expect(result.summary.score).toBeGreaterThan(0);
      expect(result.summary.score).toBeLessThanOrEqual(100);
      expect(result.summary.strengths).toContain('使用最新的Next.js 15版本');
      expect(result.summary.strengths).toContain('启用TypeScript严格模式');
      expect(result.summary.strengths).toContain('集成ShadCN/UI设计系统');
      expect(result.summary.modernityIndex).toBeGreaterThan(80);
    });

    it('should handle missing configuration files gracefully', async () => {
      mockFs.existsSync.mockReturnValue(false);
      
      const result = await analyzer.analyze();
      
      expect(result.framework.nextjs.version).toBe('unknown');
      expect(result.typescript.strictMode).toBe(false);
      expect(result.designSystem.shadcn.configured).toBe(false);
    });
  });

  describe('scoring system', () => {
    it('should score modern tech stack highly', async () => {
      // Setup modern configuration
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            dependencies: {
              'next': '^15.5.2',
              'react': '^18.3.1'
            }
          });
        }
        if (path.includes('tsconfig.json')) {
          return JSON.stringify({
            compilerOptions: {
              strict: true,
              noImplicitAny: true,
              noImplicitReturns: true,
              noImplicitThis: true
            }
          });
        }
        return '{}';
      });

      const result = await analyzer.analyze();
      expect(result.summary.score).toBeGreaterThan(70);
    });

    it('should score legacy tech stack lower', async () => {
      // Setup legacy configuration
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            dependencies: {
              'next': '^12.0.0',
              'react': '^17.0.0'
            }
          });
        }
        if (path.includes('tsconfig.json')) {
          return JSON.stringify({
            compilerOptions: {
              strict: false
            }
          });
        }
        return '{}';
      });

      const result = await analyzer.analyze();
      expect(result.summary.score).toBeLessThan(70);
    });
  });

  describe('security recommendations', () => {
    it('should recommend security improvements', async () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            dependencies: {
              'jsonwebtoken': '^9.0.0'
              // Missing bcryptjs
            }
          });
        }
        return '{}';
      });

      const result = await analyzer.analyze();
      expect(result.dependencies.security.recommendations).toContain('建议使用bcryptjs进行密码哈希');
    });
  });
});