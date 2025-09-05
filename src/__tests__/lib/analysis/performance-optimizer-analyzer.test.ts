/**
 * 性能优化分析器测试
 */

import { PerformanceOptimizerAnalyzer } from '@/lib/analysis/performance-optimizer-analyzer';

// Mock fs module
jest.mock('fs', () => ({
  readFileSync: jest.fn(),
  existsSync: jest.fn(),
}));

const mockFs = require('fs');

describe('PerformanceOptimizerAnalyzer', () => {
  let analyzer: PerformanceOptimizerAnalyzer;
  const mockProjectRoot = '/mock/project';

  beforeEach(() => {
    analyzer = new PerformanceOptimizerAnalyzer(mockProjectRoot);
    jest.clearAllMocks();
  });

  describe('analyze', () => {
    beforeEach(() => {
      // Mock package.json
      mockFs.existsSync.mockImplementation((path: string) => {
        return path.includes('package.json') || 
               path.includes('next.config.ts') ||
               path.includes('src/app') ||
               path.includes('src');
      });

      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            dependencies: {
              'next': '^15.5.2',
              'react': '^18.3.1',
              'web-vitals': '^5.1.0'
            },
            devDependencies: {
              '@next/bundle-analyzer': '^15.5.2'
            },
            scripts: {
              'analyze': 'ANALYZE=true npm run build'
            },
            sideEffects: false
          });
        }
        
        if (path.includes('next.config.ts')) {
          return `
            const nextConfig = {
              compress: true,
              experimental: {
                optimizePackageImports: ['lucide-react']
              },
              webpack: (config) => {
                config.optimization = {
                  splitChunks: {
                    chunks: 'all',
                    cacheGroups: {
                      vendor: {
                        test: /node_modules/,
                        name: 'vendors',
                        chunks: 'all'
                      }
                    }
                  }
                };
                return config;
              },
              headers: async () => [
                {
                  source: '/(.*)',
                  headers: [
                    { key: 'Cache-Control', value: 'public, max-age=31536000' }
                  ]
                }
              ]
            };
            export default nextConfig;
          `;
        }
        
        // Mock source files with performance patterns
        return `
          import React, { lazy, Suspense, useMemo, useCallback } from 'react';
          import dynamic from 'next/dynamic';
          import Image from 'next/image';
          import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';
          
          const LazyComponent = lazy(() => import('./LazyComponent'));
          const DynamicComponent = dynamic(() => import('./DynamicComponent'));
          
          export function Component() {
            const memoizedValue = useMemo(() => computeExpensiveValue(), []);
            const handleClick = useCallback(() => {}, []);
            
            return (
              <Suspense fallback={<div>Loading...</div>}>
                <Image src="/image.jpg" alt="Optimized" loading="lazy" />
                <LazyComponent />
                <DynamicComponent />
              </Suspense>
            );
          }
          
          // Web Vitals monitoring
          getCLS(console.log);
          getFID(console.log);
          getLCP(console.log);
        `;
      });
    });

    it('should analyze code splitting correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.codeSplitting.strategy.routeBased).toBe(true);
      expect(result.codeSplitting.strategy.componentBased).toBe(true);
      expect(result.codeSplitting.strategy.dynamicImports).toBeGreaterThan(0);
      expect(result.codeSplitting.implementation.nextjsBuiltIn).toBe(true);
      expect(result.codeSplitting.implementation.webpackConfig).toBe(true);
    });

    it('should analyze lazy loading correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.lazyLoading.components.lazyComponents).toBeGreaterThan(0);
      expect(result.lazyLoading.components.suspenseBoundaries).toBeGreaterThan(0);
      expect(result.lazyLoading.implementation.reactLazy).toBe(true);
      expect(result.lazyLoading.implementation.nextjsDynamic).toBe(true);
    });

    it('should analyze Web Vitals monitoring correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.webVitals.monitoring.implemented).toBe(true);
      expect(result.webVitals.monitoring.library).toBe('web-vitals');
      expect(result.webVitals.metrics.lcp.tracked).toBe(true);
      expect(result.webVitals.metrics.fid.tracked).toBe(true);
      expect(result.webVitals.metrics.cls.tracked).toBe(true);
      expect(result.webVitals.optimization.imageOptimization).toBe(true);
    });

    it('should analyze caching strategies correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.caching.strategies.staticAssets).toBe(true);
      expect(result.caching.strategies.computedResults).toBe(true);
      expect(result.caching.implementation.httpHeaders).toBe(true);
      expect(result.caching.browserCaching.cacheControl).toBe(true);
    });

    it('should analyze bundle optimization correctly', async () => {
      const result = await analyzer.analyze();
      
      expect(result.bundleOptimization.minification.javascript).toBe(true);
      expect(result.bundleOptimization.minification.css).toBe(true);
      expect(result.bundleOptimization.compression.gzip).toBe(true);
      expect(result.bundleOptimization.treeShaking.enabled).toBe(true);
      expect(result.bundleOptimization.moduleOptimization.bundleAnalysis).toBe(true);
    });

    it('should generate meaningful summary', async () => {
      const result = await analyzer.analyze();
      
      expect(result.summary.overallScore).toBeGreaterThan(0);
      expect(result.summary.overallScore).toBeLessThanOrEqual(100);
      expect(result.summary.performanceIndex).toBeGreaterThan(0);
      expect(result.summary.optimizationPotential).toBeGreaterThanOrEqual(0);
      expect(Array.isArray(result.summary.strengths)).toBe(true);
      expect(Array.isArray(result.summary.weaknesses)).toBe(true);
      expect(Array.isArray(result.summary.recommendations)).toBe(true);
    });

    it('should identify performance strengths', async () => {
      const result = await analyzer.analyze();
      
      // Should identify strengths based on good configuration
      expect(result.summary.strengths.length).toBeGreaterThan(0);
    });

    it('should provide performance recommendations', async () => {
      // Mock a less optimized setup
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            dependencies: {
              'next': '^15.5.2',
              'react': '^18.3.1'
              // No web-vitals
            }
          });
        }
        
        if (path.includes('next.config.ts')) {
          return `const nextConfig = {}; export default nextConfig;`;
        }
        
        return `
          import React from 'react';
          export function Component() {
            return <div>Simple component</div>;
          }
        `;
      });

      const result = await analyzer.analyze();
      
      expect(result.summary.recommendations.length).toBeGreaterThan(0);
      expect(result.summary.weaknesses.length).toBeGreaterThan(0);
    });
  });

  describe('code splitting analysis', () => {
    it('should detect dynamic imports', async () => {
      mockFs.readFileSync.mockImplementation(() => `
        const LazyComponent = import('./Component');
        const DynamicModule = import('./Module');
      `);

      const result = await analyzer.analyze();
      
      expect(result.codeSplitting.strategy.dynamicImports).toBeGreaterThanOrEqual(2);
    });

    it('should detect component-based splitting', async () => {
      mockFs.readFileSync.mockImplementation(() => `
        import { lazy } from 'react';
        const LazyComponent = lazy(() => import('./Component'));
      `);

      const result = await analyzer.analyze();
      
      expect(result.codeSplitting.strategy.componentBased).toBe(true);
    });
  });

  describe('lazy loading analysis', () => {
    it('should count lazy components correctly', async () => {
      mockFs.readFileSync.mockImplementation(() => `
        import React, { lazy } from 'react';
        import dynamic from 'next/dynamic';
        
        const LazyComp1 = lazy(() => import('./Comp1'));
        const LazyComp2 = dynamic(() => import('./Comp2'));
      `);

      const result = await analyzer.analyze();
      
      expect(result.lazyLoading.components.lazyComponents).toBeGreaterThanOrEqual(2);
    });

    it('should detect Suspense boundaries', async () => {
      mockFs.readFileSync.mockImplementation(() => `
        import React, { Suspense } from 'react';
        
        function App() {
          return (
            <Suspense fallback={<div>Loading...</div>}>
              <Component />
            </Suspense>
          );
        }
      `);

      const result = await analyzer.analyze();
      
      expect(result.lazyLoading.components.suspenseBoundaries).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Web Vitals analysis', () => {
    it('should detect Web Vitals library usage', async () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            dependencies: { 'web-vitals': '^5.1.0' }
          });
        }
        return `
          import { getCLS, getFID, getLCP } from 'web-vitals';
          getCLS(console.log);
          getFID(console.log);
          getLCP(console.log);
        `;
      });

      const result = await analyzer.analyze();
      
      expect(result.webVitals.monitoring.implemented).toBe(true);
      expect(result.webVitals.metrics.cls.tracked).toBe(true);
      expect(result.webVitals.metrics.fid.tracked).toBe(true);
      expect(result.webVitals.metrics.lcp.tracked).toBe(true);
    });

    it('should detect image optimization', async () => {
      mockFs.readFileSync.mockImplementation(() => `
        import Image from 'next/image';
        
        function Component() {
          return <Image src="/image.jpg" alt="Optimized" />;
        }
      `);

      const result = await analyzer.analyze();
      
      expect(result.webVitals.optimization.imageOptimization).toBe(true);
    });
  });

  describe('caching analysis', () => {
    it('should detect HTTP header caching', async () => {
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('next.config')) {
          return `
            const nextConfig = {
              headers: async () => [
                {
                  source: '/(.*)',
                  headers: [{ key: 'Cache-Control', value: 'max-age=3600' }]
                }
              ]
            };
          `;
        }
        return '';
      });

      const result = await analyzer.analyze();
      
      expect(result.caching.implementation.httpHeaders).toBe(true);
      expect(result.caching.browserCaching.cacheControl).toBe(true);
    });

    it('should detect memory caching patterns', async () => {
      mockFs.readFileSync.mockImplementation(() => `
        import { useMemo, useCallback } from 'react';
        
        function Component() {
          const memoizedValue = useMemo(() => expensiveCalculation(), []);
          const memoizedCallback = useCallback(() => {}, []);
          return null;
        }
      `);

      const result = await analyzer.analyze();
      
      expect(result.caching.strategies.computedResults).toBe(true);
    });
  });

  describe('bundle optimization analysis', () => {
    it('should detect compression configuration', async () => {
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('next.config')) {
          return `
            const nextConfig = {
              compress: true
            };
          `;
        }
        return '';
      });

      const result = await analyzer.analyze();
      
      expect(result.bundleOptimization.compression.gzip).toBe(true);
    });

    it('should detect bundle analysis tools', async () => {
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            devDependencies: {
              '@next/bundle-analyzer': '^15.0.0'
            },
            scripts: {
              'analyze': 'ANALYZE=true npm run build'
            }
          });
        }
        return '';
      });

      const result = await analyzer.analyze();
      
      expect(result.bundleOptimization.moduleOptimization.bundleAnalysis).toBe(true);
    });
  });

  describe('scoring system', () => {
    it('should score well-optimized projects highly', async () => {
      // Mock comprehensive optimization
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('package.json')) {
          return JSON.stringify({
            dependencies: { 'web-vitals': '^5.1.0' },
            devDependencies: { '@next/bundle-analyzer': '^15.0.0' },
            sideEffects: false
          });
        }
        
        if (path.includes('next.config')) {
          return `
            const nextConfig = {
              compress: true,
              webpack: (config) => {
                config.optimization.splitChunks = { chunks: 'all' };
                return config;
              }
            };
          `;
        }
        
        return `
          import { lazy, Suspense, useMemo } from 'react';
          import dynamic from 'next/dynamic';
          import { getCLS, getFID, getLCP } from 'web-vitals';
          
          const LazyComponent = lazy(() => import('./Component'));
          const DynamicComponent = dynamic(() => import('./Dynamic'));
        `;
      });

      const result = await analyzer.analyze();
      
      expect(result.summary.overallScore).toBeGreaterThan(40);
      expect(result.summary.performanceIndex).toBeGreaterThan(40);
    });

    it('should score poorly optimized projects lower', async () => {
      // Mock minimal optimization
      mockFs.existsSync.mockReturnValue(false);
      mockFs.readFileSync.mockImplementation(() => `
        import React from 'react';
        export function Component() {
          return <div>Basic component</div>;
        }
      `);

      const result = await analyzer.analyze();
      
      expect(result.summary.overallScore).toBeLessThan(50);
    });
  });
});