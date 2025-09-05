/**
 * 架构模式评估器测试
 */

import { ArchitecturePatternEvaluator } from '@/lib/analysis/architecture-pattern-evaluator';
import { join } from 'path';

// Mock fs module
jest.mock('fs', () => ({
  readFileSync: jest.fn(),
  existsSync: jest.fn(),
  readdirSync: jest.fn(),
  statSync: jest.fn(),
}));

const mockFs = require('fs');

describe('ArchitecturePatternEvaluator', () => {
  let evaluator: ArchitecturePatternEvaluator;
  const mockProjectRoot = '/mock/project';

  beforeEach(() => {
    evaluator = new ArchitecturePatternEvaluator(mockProjectRoot);
    jest.clearAllMocks();
  });

  describe('analyze', () => {
    beforeEach(() => {
      // Mock directory structure
      mockFs.existsSync.mockImplementation((path: string) => {
        return path.includes('/src') || 
               path.includes('/components') || 
               path.includes('/lib') ||
               path.includes('/hooks') ||
               path.includes('/stores') ||
               path.includes('/app/api');
      });

      mockFs.readdirSync.mockImplementation((path: string) => {
        if (path.includes('/mock/project/src') && !path.includes('/components') && !path.includes('/lib')) {
          return ['components', 'lib', 'hooks', 'stores', 'app'];
        }
        if (path.includes('/components') && !path.includes('/ui')) {
          return ['ui', 'layout', 'forms'];
        }
        if (path.includes('/ui')) {
          return ['button.tsx', 'card.tsx', 'dialog.tsx'];
        }
        if (path.includes('/stores')) {
          return ['userStore.ts', 'appStore.ts'];
        }
        if (path.includes('/app/api')) {
          return ['users', 'auth'];
        }
        if (path.includes('/lib')) {
          return ['utils.ts', 'helpers.ts'];
        }
        if (path.includes('/hooks')) {
          return ['useAuth.ts', 'useData.ts'];
        }
        return [];
      });

      mockFs.statSync.mockImplementation((path: string) => ({
        isDirectory: () => !path.includes('.') && (
          path.includes('/components') || 
          path.includes('/lib') || 
          path.includes('/hooks') || 
          path.includes('/stores') || 
          path.includes('/app') ||
          path.includes('/ui') ||
          path.includes('/layout') ||
          path.includes('/forms') ||
          path.includes('/users') ||
          path.includes('/auth')
        ),
        isFile: () => path.includes('.')
      }));

      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('button.tsx')) {
          return `
            import React from 'react';
            export function Button({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
              return <button onClick={onClick}>{children}</button>;
            }
          `;
        }
        
        if (path.includes('userStore.ts')) {
          return `
            import { create } from 'zustand';
            
            interface UserState {
              user: User | null;
              setUser: (user: User) => void;
            }
            
            export const useUserStore = create<UserState>((set) => ({
              user: null,
              setUser: (user) => set({ user }),
            }));
          `;
        }
        
        if (path.includes('card.tsx')) {
          return `
            import React from 'react';
            
            export function Card({ children }: { children: React.ReactNode }) {
              return <div className="card">{children}</div>;
            }
            
            Card.Header = function CardHeader({ children }: { children: React.ReactNode }) {
              return <div className="card-header">{children}</div>;
            };
            
            Card.Body = function CardBody({ children }: { children: React.ReactNode }) {
              return <div className="card-body">{children}</div>;
            };
          `;
        }
        
        if (path.includes('dialog.tsx')) {
          return `
            import React, { useState, useEffect } from 'react';
            
            interface DialogProps {
              isOpen: boolean;
              onClose: () => void;
              children: React.ReactNode;
            }
            
            export function Dialog({ isOpen, onClose, children }: DialogProps) {
              const [mounted, setMounted] = useState(false);
              
              useEffect(() => {
                setMounted(true);
              }, []);
              
              if (!mounted || !isOpen) return null;
              
              return (
                <div className="dialog-overlay" onClick={onClose}>
                  <div className="dialog-content" onClick={(e) => e.stopPropagation()}>
                    {children}
                  </div>
                </div>
              );
            }
          `;
        }
        
        return `
          import React from 'react';
          export default function Component() {
            return <div>Mock component</div>;
          }
        `;
      });
    });

    it('should analyze component architecture correctly', async () => {
      const result = await evaluator.analyze();
      
      expect(result.componentArchitecture.componentCount).toBeGreaterThan(0);
      expect(result.componentArchitecture.componentTypes.components).toBeGreaterThan(0);
      expect(result.componentArchitecture.reusability.reusabilityRatio).toBeGreaterThanOrEqual(0);
      expect(result.componentArchitecture.complexity.simplicityScore).toBeGreaterThan(0);
    });

    it('should detect component patterns', async () => {
      const result = await evaluator.analyze();
      
      expect(result.componentArchitecture.patterns.composition).toBeGreaterThan(0);
      expect(result.componentArchitecture.patterns.customHooks).toBeGreaterThanOrEqual(0);
    });

    it('should analyze data flow patterns', async () => {
      const result = await evaluator.analyze();
      
      expect(result.dataFlow.patterns.unidirectional).toBe(true);
      expect(result.dataFlow.patterns.propsDown).toBeGreaterThanOrEqual(0);
      expect(result.dataFlow.apiIntegration.apiRoutes).toBeGreaterThanOrEqual(0);
    });

    it('should analyze state management patterns', async () => {
      const result = await evaluator.analyze();
      
      expect(result.stateManagement.patterns.useState).toBeGreaterThan(0);
      expect(result.stateManagement.patterns.externalStores).toContain('Zustand');
      expect(result.stateManagement.stores.zustandStores).toBeGreaterThan(0);
    });

    it('should detect design patterns', async () => {
      const result = await evaluator.analyze();
      
      expect(result.designPatterns.structural.composite).toBeGreaterThan(0); // Card compound component
      expect(result.designPatterns.reactSpecific.compoundComponents).toBeGreaterThan(0);
    });

    it('should analyze code organization', async () => {
      const result = await evaluator.analyze();
      
      expect(result.codeOrganization.structure.separationOfConcerns).toBe(true);
      expect(result.codeOrganization.structure.organizationPattern).toBe('Layered');
      expect(result.codeOrganization.modularity.modules).toBeGreaterThan(0);
    });

    it('should generate meaningful summary', async () => {
      const result = await evaluator.analyze();
      
      expect(result.summary.overallScore).toBeGreaterThan(0);
      expect(result.summary.overallScore).toBeLessThanOrEqual(100);
      expect(result.summary.maintainabilityIndex).toBeGreaterThan(0);
      expect(result.summary.scalabilityScore).toBeGreaterThan(0);
      expect(Array.isArray(result.summary.strengths)).toBe(true);
      expect(Array.isArray(result.summary.weaknesses)).toBe(true);
      expect(Array.isArray(result.summary.recommendations)).toBe(true);
    });

    it('should identify architecture strengths', async () => {
      const result = await evaluator.analyze();
      
      expect(result.summary.strengths).toContain('单向数据流设计');
    });

    it('should provide recommendations for improvement', async () => {
      // Mock a scenario with low reusability
      mockFs.readFileSync.mockImplementation(() => `
        import React from 'react';
        export default function SpecificComponent() {
          return <div>Very specific component</div>;
        }
      `);

      const result = await evaluator.analyze();
      
      expect(result.summary.recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('component analysis', () => {
    it('should categorize component types correctly', async () => {
      mockFs.readdirSync.mockImplementation((path: string) => {
        if (path.includes('/app')) return ['page.tsx', 'layout.tsx'];
        if (path.includes('/components')) return ['Button.tsx', 'Card.tsx'];
        if (path.includes('/hooks')) return ['useAuth.ts', 'useData.ts'];
        return [];
      });

      const result = await evaluator.analyze();
      
      expect(result.componentArchitecture.componentTypes.pages).toBeGreaterThan(0);
      expect(result.componentArchitecture.componentTypes.components).toBeGreaterThan(0);
      expect(result.componentArchitecture.componentTypes.hooks).toBeGreaterThan(0);
    });

    it('should calculate complexity metrics', async () => {
      // Mock a complex component
      mockFs.readFileSync.mockImplementation(() => {
        const longComponent = 'import React from "react";\n'.repeat(250) + 
                             'export default function ComplexComponent() { return <div>Complex</div>; }';
        return longComponent;
      });

      const result = await evaluator.analyze();
      
      expect(result.componentArchitecture.complexity.maxComponentSize).toBeGreaterThan(200);
      expect(result.componentArchitecture.complexity.complexComponents.length).toBeGreaterThan(0);
    });
  });

  describe('state management analysis', () => {
    it('should detect different state management patterns', async () => {
      mockFs.readFileSync.mockImplementation((path: string) => {
        if (path.includes('useState')) {
          return `
            import React, { useState, useReducer, useContext } from 'react';
            const [state, setState] = useState();
            const [reducerState, dispatch] = useReducer(reducer, initialState);
            const contextValue = useContext(MyContext);
          `;
        }
        return 'export default function Component() { return <div />; }';
      });

      const result = await evaluator.analyze();
      
      expect(result.stateManagement.patterns.useState).toBeGreaterThan(0);
    });

    it('should analyze store complexity', async () => {
      mockFs.readdirSync.mockImplementation((path: string) => {
        if (path.includes('/stores')) {
          return ['userStore.ts', 'appStore.ts', 'cartStore.ts'];
        }
        return [];
      });

      const result = await evaluator.analyze();
      
      expect(result.stateManagement.stores.storeComplexity).toBeGreaterThan(0);
    });
  });

  describe('scoring system', () => {
    it('should score well-architected projects highly', async () => {
      // Mock ideal architecture
      mockFs.readFileSync.mockImplementation(() => `
        import React from 'react';
        import { create } from 'zustand';
        
        export function ReusableComponent({ children }: { children: React.ReactNode }) {
          return <div>{children}</div>;
        }
      `);

      const result = await evaluator.analyze();
      
      expect(result.summary.overallScore).toBeGreaterThan(50);
    });

    it('should provide lower scores for poorly organized code', async () => {
      // Mock poor architecture
      mockFs.existsSync.mockImplementation(() => false);
      mockFs.readdirSync.mockImplementation(() => []);

      const result = await evaluator.analyze();
      
      expect(result.summary.overallScore).toBeLessThan(50);
    });
  });
});