# Development Guide

## 🚀 Quick Start

```bash
# Clone and setup
git clone <repo-url>
cd ccpm-demo
npm install

# Start development
npm run dev

# Run health check
npm run health-check
```

## 🛠️ Development Tools & Quality Gates

### Pre-commit Hooks (Husky + lint-staged)

Automatically runs quality checks before each commit:
- ✅ ESLint with auto-fix
- ✅ TypeScript compilation check  
- ✅ Prettier formatting
- ✅ Type checking

```bash
# Test pre-commit hooks manually
npx lint-staged
```

### Bundle Analysis

Monitor your bundle size to maintain performance:

```bash
# Basic bundle analysis
npm run analyze

# Server-side analysis
npm run analyze:server

# Client-side analysis  
npm run analyze:browser

# Check bundle sizes against thresholds
npm run bundle-check

# Generate detailed report
npm run bundle-report
```

### Code Quality Commands

```bash
# Full quality check
npm run check

# Fix linting issues automatically  
npm run check:fix

# Individual checks
npm run typecheck
npm run lint
npm run lint:fix
```

### Health Check

Comprehensive development environment validation:

```bash
npm run health-check
```

This checks:
- ✅ Configuration files presence
- ✅ Quality tooling setup
- ✅ Package scripts availability
- ✅ Environment versions
- ✅ Command functionality
- ✅ Security audit

## 📦 Bundle Size Thresholds

| Bundle | Threshold | Description |
|--------|-----------|-------------|
| Main App | 250KB | Core application bundle |
| Framework | 300KB | React/Next.js framework |
| Pages | 100KB | Individual page bundles |
| Chunks | 200KB | Code-split chunks |
| **Total First-Load** | **1MB** | **Critical threshold** |

## 🔧 VSCode Setup

Install recommended extensions:
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- TypeScript Hero
- Path Intellisense

### Automatic Setup

The project includes VSCode configuration:
- `.vscode/settings.json` - Editor settings
- `.vscode/extensions.json` - Recommended extensions
- `.vscode/tasks.json` - Build tasks
- `.vscode/launch.json` - Debug configurations

## 🧪 Testing Strategy

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# CI mode
npm run test:ci

# Specific test suites
npm run test:unit
npm run test:integration
npm run test:api
npm run test:components
```

## 🚦 GitHub Actions CI/CD

### Quality Gates Workflow

Triggered on:
- Push to `main`, `develop` branches
- Pull requests

Checks:
- ✅ TypeScript compilation
- ✅ ESLint rules
- ✅ Prettier formatting
- ✅ Test suite execution
- ✅ Build verification
- ✅ Bundle size analysis
- ✅ Security audit

### Bundle Analysis

For PRs, generates bundle analysis artifacts:
- Size comparison with baseline
- Performance impact assessment
- Optimization recommendations

## 📋 Workflow Guidelines

### Before Starting Work

1. Run health check: `npm run health-check`
2. Update dependencies: `npm install`
3. Start dev server: `npm run dev`

### During Development

1. Use VSCode for consistent formatting
2. Run type checking: `npm run typecheck`
3. Fix linting issues: `npm run lint:fix`
4. Check bundle impact: `npm run bundle-check`

### Before Committing

1. Pre-commit hooks run automatically
2. Manual check: `npm run check`
3. Test related changes: `npm test`
4. Review bundle size impact

### Code Review Checklist

- [ ] TypeScript compilation passes
- [ ] ESLint rules satisfied
- [ ] Tests added/updated for new features
- [ ] Bundle size impact acceptable
- [ ] Performance implications considered
- [ ] Documentation updated if needed

## 🔄 Git Workflow

### Branching Strategy

```
main (production)
├── develop (integration)
├── feature/task-xxx-description
├── bugfix/issue-description
└── hotfix/critical-fix
```

### Commit Message Format

```
Task XXX: Brief description

- Detailed change 1
- Detailed change 2
- Performance/bundle impact notes
```

### Pull Request Process

1. Create PR from feature branch
2. CI checks must pass
3. Bundle analysis reviewed
4. Code review completed
5. Merge to develop/main

## 🚨 Troubleshooting

### Common Issues

**TypeScript errors after dependency update:**
```bash
npm run typecheck
# Fix issues, then:
npm run build
```

**ESLint configuration conflicts:**
```bash
npx eslint --print-config src/app/page.tsx
```

**Bundle size suddenly increased:**
```bash
npm run analyze
# Check .next/analyze/ for detailed breakdown
```

**Pre-commit hooks failing:**
```bash
npx husky install
npx lint-staged
```

**Health check fails:**
```bash
npm run health-check
# Review failed checks and fix missing configurations
```

### Performance Issues

**Dev server slow:**
- Check bundle size: `npm run bundle-check`
- Review hot reload config in `next.config.ts`
- Clear cache: `rm -rf .next`

**Build time long:**
- Enable webpack build worker in `next.config.ts`
- Review bundle analysis for large dependencies
- Consider code splitting optimizations

### Quick Fixes

```bash
# Reset everything
rm -rf node_modules .next package-lock.json
npm install

# Fix formatting
npm run check:fix

# Update dependencies
npm update

# Reinstall Husky hooks
npx husky install
```

## 🎯 Performance Optimization

### Bundle Optimization

1. **Dynamic Imports**: Use for large libraries
```tsx
const HeavyComponent = dynamic(() => import('./HeavyComponent'));
```

2. **Code Splitting**: Route-level splitting
3. **Tree Shaking**: Remove unused code
4. **Compression**: Enable gzip/brotli

### Development Optimization

1. **Hot Reload**: Optimized webpack config
2. **TypeScript**: Incremental compilation
3. **ESLint**: Cached results
4. **Bundle Analysis**: Only on demand

## 📊 Monitoring & Reporting

### Bundle Reports

Generated in `.next/` directory:
- `bundle-analysis.json` - Detailed size report
- `analyze/` - Visual bundle analyzer output

### CI Artifacts

Available in GitHub Actions:
- Bundle analysis reports
- Test coverage reports
- Performance benchmarks

## 🔒 Security

### Dependency Scanning

Automated checks:
- `npm audit` - Vulnerability scanning
- GitHub Dependabot - Automated updates
- Security headers in production

### Best Practices

- Regular dependency updates
- Environment variable validation
- Secure authentication flows
- Input sanitization

---

## 📞 Support

For development environment issues:
1. Run `npm run health-check`
2. Check troubleshooting section
3. Review CI logs for details
4. Contact team for configuration help

## 🎉 Next Steps

After setup:
- [ ] Run health check
- [ ] Complete first development task
- [ ] Create initial PR to test CI
- [ ] Review bundle analysis results
- [ ] Set up local database (if needed)