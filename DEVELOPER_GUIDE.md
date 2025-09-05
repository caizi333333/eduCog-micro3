# EduCog-Micro Developer Guide

## Quick Start

This guide helps developers get productive quickly with the new architecture established in the September 2025 refactoring epic.

### Development Setup

```bash
# Install dependencies
npm install

# Start development server (with clean restart)
npm run dev

# Verify setup
npm run check           # TypeScript + ESLint check
npm run test:unit       # Run unit tests
```

### Development Server Features
- **Auto-restart**: Kills port 3000, removes .next cache, starts fresh
- **Hot Reload**: Instant component updates  
- **Error Overlay**: Clear TypeScript and runtime errors
- **Performance Monitoring**: Built-in Web Vitals tracking

## Daily Development Workflow

### 1. Pre-Development Checks

```bash
# Essential checks before starting work
npm run check           # TypeScript compilation + ESLint
npm run test:validate   # Test architecture validation
```

**Health Dashboard**: Visit `http://localhost:3000/dev` for real-time metrics:
- Bundle analysis
- TypeScript error count  
- Test coverage
- Performance baseline

### 2. Component Development

#### Creating New Components

**Location Strategy**:
```
src/components/
├── ui/           # Base UI components (reusable)
├── course/       # Course-specific functionality
├── simulation/   # 8051 simulation features
├── ai-assistant/ # AI tutoring functionality
└── [feature]/    # Feature-specific components
```

**Component Template**:
```typescript
// src/components/feature/MyComponent.tsx
'use client';

import { ComponentProps } from '@/types';
import { useMyFeature } from '@/hooks/useMyFeature';

interface MyComponentProps {
  title: string;
  onAction?: (data: string) => void;
}

export const MyComponent = ({ title, onAction }: MyComponentProps) => {
  const { data, loading, error } = useMyFeature();
  
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  
  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {/* Component content */}
    </div>
  );
};
```

**Best Practices**:
- ✅ **Use TypeScript**: Full type safety
- ✅ **Follow naming**: PascalCase for components
- ✅ **Include loading states**: Better UX
- ✅ **Handle errors gracefully**: User-friendly messages
- ✅ **Export from index**: `export { MyComponent } from './MyComponent';`

### 3. Working with Structured Data

#### Data Location
All structured data is in `/src/data/`:

```typescript
// Import validated data
import { courseChapters } from '@/data/course-chapters';
import { codeSnippets } from '@/data/code-snippets';
import { experimentTemplates } from '@/data/experiment-templates';
```

#### Adding New Data

1. **Define TypeScript Schema** in `src/data/validation.ts`:
```typescript
export const NewDataSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.array(z.string())
});

export type NewData = z.infer<typeof NewDataSchema>;
```

2. **Create Data File** in `src/data/new-data.ts`:
```typescript
import { NewData, NewDataSchema } from './validation';

export const newData: NewData[] = [
  {
    id: "item-1",
    title: "Example Item",
    content: ["Content item 1", "Content item 2"]
  }
];

// Validate at build time
NewDataSchema.array().parse(newData);
```

3. **Export from Index** in `src/data/index.ts`:
```typescript
export { newData } from './new-data';
export type { NewData } from './validation';
```

### 4. Custom Hooks Development

#### Hook Structure
Place custom hooks in `/src/hooks/`:

```typescript
// src/hooks/useMyFeature.ts
import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api-client';

export const useMyFeature = (id?: string) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    if (!id) return;
    
    const fetchData = async () => {
      setLoading(true);
      try {
        const result = await apiClient.get(`/api/feature/${id}`);
        setData(result);
        setError(null);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [id]);
  
  return { data, loading, error };
};
```

**Hook Best Practices**:
- ✅ **Return consistent interface**: `{ data, loading, error }`
- ✅ **Handle cleanup**: Use cleanup functions in useEffect
- ✅ **Include dependencies**: Proper dependency arrays
- ✅ **Type return values**: TypeScript interfaces

### 5. API Route Development

#### Route Structure
```
src/app/api/
├── auth/           # Authentication endpoints
├── achievements/   # Gamification system
├── analytics/      # Performance metrics
└── [feature]/      # Feature-specific APIs
```

#### API Route Template
```typescript
// src/app/api/feature/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { apiHandler } from '@/lib/api-handler';

const RequestSchema = z.object({
  name: z.string().min(1),
  value: z.number().positive()
});

export async function POST(request: NextRequest) {
  return apiHandler(async () => {
    const body = await request.json();
    const { name, value } = RequestSchema.parse(body);
    
    // Business logic here
    const result = await processData(name, value);
    
    return NextResponse.json({ 
      success: true, 
      data: result 
    });
  });
}
```

**API Best Practices**:
- ✅ **Validate inputs**: Use Zod schemas
- ✅ **Use apiHandler**: Consistent error handling
- ✅ **Return consistent format**: `{ success, data, error }`
- ✅ **Handle errors gracefully**: User-friendly messages

### 6. Testing Guidelines

#### Test Structure
```
src/__tests__/
├── components/     # Component tests
├── hooks/         # Hook tests  
├── lib/           # Utility tests
├── api/           # API route tests
└── utils/         # Test utilities
```

#### Component Testing
```typescript
// src/__tests__/components/MyComponent.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { MyComponent } from '@/components/feature/MyComponent';

describe('MyComponent', () => {
  it('should render title correctly', () => {
    render(<MyComponent title="Test Title" />);
    
    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });
  
  it('should handle action callback', () => {
    const mockAction = jest.fn();
    render(<MyComponent title="Test" onAction={mockAction} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(mockAction).toHaveBeenCalledWith('expected-data');
  });
});
```

#### Running Tests
```bash
# Test commands
npm test                 # All tests
npm run test:watch      # Watch mode
npm run test:unit       # Unit tests only
npm run test:coverage   # With coverage report
npm run test:ci         # CI mode (no watch)
```

### 7. Performance Optimization

#### Lazy Loading Pattern
```typescript
// Use Suspense with lazy imports
import { lazy, Suspense } from 'react';
import { LoadingSpinner } from '@/components/ui/loading';

const LazyComponent = lazy(() => import('./HeavyComponent'));

export const OptimizedPage = () => (
  <Suspense fallback={<LoadingSpinner />}>
    <LazyComponent />
  </Suspense>
);
```

#### Performance Monitoring
```typescript
// Add performance tracking to components
import { usePerformanceMonitoring } from '@/lib/performance/usePerformanceMonitoring';

export const MonitoredComponent = () => {
  usePerformanceMonitoring('component-name');
  
  // Component logic
  return <div>Content</div>;
};
```

### 8. Code Quality Maintenance

#### Pre-commit Checklist
```bash
# Before committing code
npm run check:fix       # Fix TypeScript + ESLint issues
npm run test:unit       # Verify unit tests pass
npm run build           # Ensure production build works
```

#### Code Style Guidelines

**TypeScript**:
```typescript
// ✅ Good: Clear interfaces
interface UserData {
  id: string;
  name: string;
  email?: string;
}

// ✅ Good: Descriptive function names
const calculateUserProgress = (user: UserData): number => {
  // Implementation
};

// ❌ Bad: Any types
const processData = (data: any) => { /* ... */ };
```

**React Components**:
```typescript
// ✅ Good: Props interface
interface ComponentProps {
  title: string;
  onClick: () => void;
}

// ✅ Good: Error boundaries
export const SafeComponent = ({ children }: { children: React.ReactNode }) => (
  <ErrorBoundary fallback={<ErrorMessage />}>
    {children}
  </ErrorBoundary>
);
```

### 9. Debugging Guide

#### Common Issues & Solutions

**1. TypeScript Errors**
```bash
# Check current error count
npm run typecheck

# Common fix patterns
npm run check:fix       # Auto-fix ESLint issues
```

**2. Component Not Loading**
```typescript
// Check lazy loading setup
const Component = lazy(() => 
  import('./Component').catch(err => {
    console.error('Failed to load component:', err);
    return { default: () => <div>Failed to load</div> };
  })
);
```

**3. Data Loading Issues**
```typescript
// Debug data hooks
const { data, loading, error } = useMyData();

console.log('Hook state:', { data, loading, error });

if (error) {
  console.error('Data loading error:', error);
}
```

#### Development Tools

**Browser DevTools**:
- **React DevTools**: Component state inspection
- **Performance Tab**: Web Vitals monitoring  
- **Network Tab**: API request debugging
- **Console**: Error tracking and logging

**Development URLs**:
- `http://localhost:3000/dev` - Development dashboard
- `http://localhost:3000/api/health` - API health check

### 10. Contributing Guidelines

#### Pull Request Process

1. **Create Feature Branch**:
```bash
git checkout -b feature/my-new-feature
```

2. **Development**:
```bash
npm run check:fix       # Fix code issues
npm run test:unit       # Test changes
```

3. **Pre-commit Validation**:
```bash
npm run build          # Verify production build
npm run test:ci        # Full test suite
```

4. **Commit with Descriptive Messages**:
```bash
git commit -m "feat: add user progress tracking component

- Implement useTrackProgress hook
- Add progress visualization
- Include unit tests
- Update component documentation"
```

#### Code Review Checklist

**Reviewer Questions**:
- [ ] Are TypeScript types properly defined?
- [ ] Are error states handled gracefully?
- [ ] Are loading states provided for async operations?
- [ ] Are components properly tested?
- [ ] Is performance impact considered?
- [ ] Are accessibility requirements met?

### 11. Advanced Patterns

#### Compound Components
```typescript
// Advanced component composition
export const ProgressTracker = {
  Root: ProgressRoot,
  Header: ProgressHeader, 
  Content: ProgressContent,
  Footer: ProgressFooter
};

// Usage
<ProgressTracker.Root>
  <ProgressTracker.Header title="Learning Progress" />
  <ProgressTracker.Content data={progressData} />
  <ProgressTracker.Footer actions={actions} />
</ProgressTracker.Root>
```

#### Performance Optimization Patterns
```typescript
// Memory optimization
import { memo, useMemo, useCallback } from 'react';

export const OptimizedComponent = memo(({ data, onUpdate }) => {
  const processedData = useMemo(() => 
    expensiveDataProcessing(data), [data]
  );
  
  const handleUpdate = useCallback((id: string) => {
    onUpdate(id);
  }, [onUpdate]);
  
  return (
    <div>
      {processedData.map(item => (
        <Item key={item.id} data={item} onClick={handleUpdate} />
      ))}
    </div>
  );
});
```

## Quick Reference

### Essential Commands
```bash
npm run dev             # Start development
npm run check           # TypeScript + ESLint
npm run check:fix       # Fix issues automatically
npm run test:unit       # Unit tests
npm run test:watch      # Tests in watch mode
npm run build           # Production build
npm run analyze         # Bundle analysis
```

### Key Directories
- `/src/components/` - React components
- `/src/data/` - Structured data files
- `/src/hooks/` - Custom React hooks
- `/src/lib/` - Utility functions and services
- `/src/__tests__/` - Test files

### Development URLs
- `http://localhost:3000` - Main application
- `http://localhost:3000/dev` - Development dashboard
- `http://localhost:3000/api/health` - Health check

## Getting Help

1. **Check TypeScript errors**: `npm run typecheck`
2. **Review test failures**: `npm run test:unit`
3. **Analyze bundle size**: `npm run analyze`
4. **Check performance**: Visit `/dev` dashboard
5. **Review architecture**: See `ARCHITECTURE.md`

The development environment is optimized for productivity with comprehensive tooling, clear patterns, and extensive monitoring. Following these guidelines will ensure efficient development and maintain the high code quality established in the refactoring epic.