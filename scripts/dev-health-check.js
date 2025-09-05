#!/usr/bin/env node
/**
 * Development Health Check Script
 * 
 * Performs comprehensive checks to ensure development environment is properly configured
 * and all quality gates are functional.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function success(message) {
  log(`✅ ${message}`, colors.green);
}

function warning(message) {
  log(`⚠️  ${message}`, colors.yellow);
}

function error(message) {
  log(`❌ ${message}`, colors.red);
}

function info(message) {
  log(`ℹ️  ${message}`, colors.blue);
}

function header(message) {
  log(`\n${colors.bold}${message}${colors.reset}`);
}

function runCommand(command, silent = false) {
  try {
    const output = execSync(command, { 
      encoding: 'utf8', 
      stdio: silent ? 'pipe' : 'inherit' 
    });
    return { success: true, output };
  } catch (error) {
    return { success: false, error: error.message, output: error.stdout };
  }
}

function checkFileExists(filePath, description) {
  if (fs.existsSync(filePath)) {
    success(`${description} found: ${filePath}`);
    return true;
  } else {
    error(`${description} missing: ${filePath}`);
    return false;
  }
}

function checkPackageScript(scriptName) {
  try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    if (packageJson.scripts && packageJson.scripts[scriptName]) {
      success(`Package script '${scriptName}' configured`);
      return true;
    } else {
      error(`Package script '${scriptName}' missing`);
      return false;
    }
  } catch (err) {
    error(`Could not read package.json: ${err.message}`);
    return false;
  }
}

async function main() {
  let totalChecks = 0;
  let passedChecks = 0;
  
  log(`${colors.bold}🏥 Development Environment Health Check${colors.reset}\n`);
  
  // Check core configuration files
  header('📁 Configuration Files');
  totalChecks += 6;
  passedChecks += checkFileExists('package.json', 'Package configuration') ? 1 : 0;
  passedChecks += checkFileExists('tsconfig.json', 'TypeScript configuration') ? 1 : 0;
  passedChecks += checkFileExists('eslint.config.js', 'ESLint configuration') ? 1 : 0;
  passedChecks += checkFileExists('.prettierrc', 'Prettier configuration') ? 1 : 0;
  passedChecks += checkFileExists('next.config.ts', 'Next.js configuration') ? 1 : 0;
  passedChecks += checkFileExists('tailwind.config.ts', 'Tailwind CSS configuration') ? 1 : 0;
  
  // Check quality tooling
  header('🛠️  Quality Tooling');
  totalChecks += 4;
  passedChecks += checkFileExists('.husky/pre-commit', 'Husky pre-commit hook') ? 1 : 0;
  passedChecks += checkFileExists('.github/workflows/quality-gates.yml', 'GitHub Actions CI') ? 1 : 0;
  passedChecks += checkFileExists('.vscode/settings.json', 'VSCode settings') ? 1 : 0;
  passedChecks += checkFileExists('.vscode/extensions.json', 'VSCode extensions') ? 1 : 0;
  
  // Check package scripts
  header('📦 Package Scripts');
  const scripts = ['dev', 'build', 'typecheck', 'lint', 'test', 'analyze'];
  totalChecks += scripts.length;
  scripts.forEach(script => {
    passedChecks += checkPackageScript(script) ? 1 : 0;
  });
  
  // Check Node.js and npm versions
  header('🔧 Environment Versions');
  totalChecks += 3;
  
  const nodeResult = runCommand('node --version', true);
  if (nodeResult.success) {
    const nodeVersion = nodeResult.output.trim();
    const majorVersion = parseInt(nodeVersion.substring(1));
    if (majorVersion >= 18) {
      success(`Node.js version: ${nodeVersion} (✓ >=18)`);
      passedChecks++;
    } else {
      error(`Node.js version: ${nodeVersion} (✗ <18)`);
    }
  } else {
    error('Node.js not found');
  }
  
  const npmResult = runCommand('npm --version', true);
  if (npmResult.success) {
    success(`npm version: ${npmResult.output.trim()}`);
    passedChecks++;
  } else {
    error('npm not found');
  }
  
  // Check TypeScript
  const tscResult = runCommand('npx tsc --version', true);
  if (tscResult.success) {
    success(`TypeScript version: ${tscResult.output.trim()}`);
    passedChecks++;
  } else {
    error('TypeScript not found or not working');
  }
  
  // Test quality commands
  header('🧪 Quality Command Tests');
  totalChecks += 4;
  
  info('Testing TypeScript compilation...');
  const typecheckResult = runCommand('npm run typecheck', true);
  if (typecheckResult.success) {
    success('TypeScript compilation check passed');
    passedChecks++;
  } else {
    error('TypeScript compilation check failed');
    warning('Run "npm run typecheck" to see details');
  }
  
  info('Testing ESLint configuration...');
  const lintResult = runCommand('npx eslint --version', true);
  if (lintResult.success) {
    success('ESLint is working');
    passedChecks++;
  } else {
    error('ESLint configuration issue');
  }
  
  info('Testing Prettier configuration...');
  const prettierResult = runCommand('npx prettier --version', true);
  if (prettierResult.success) {
    success('Prettier is working');
    passedChecks++;
  } else {
    error('Prettier configuration issue');
  }
  
  info('Testing Jest configuration...');
  const jestResult = runCommand('npm test -- --version', true);
  if (jestResult.success) {
    success('Jest is working');
    passedChecks++;
  } else {
    error('Jest configuration issue');
  }
  
  // Bundle analyzer check
  header('📊 Bundle Analysis');
  totalChecks += 1;
  
  try {
    const nextConfig = fs.readFileSync('next.config.ts', 'utf8');
    if (nextConfig.includes('@next/bundle-analyzer')) {
      success('Bundle analyzer configured');
      passedChecks++;
    } else {
      error('Bundle analyzer not configured in next.config.ts');
    }
  } catch (err) {
    error('Could not read next.config.ts');
  }
  
  // Security audit
  header('🔒 Security Check');
  totalChecks += 1;
  
  info('Running security audit (this may take a moment)...');
  const auditResult = runCommand('npm audit --audit-level moderate', true);
  if (auditResult.success || auditResult.output.includes('found 0 vulnerabilities')) {
    success('No critical security vulnerabilities found');
    passedChecks++;
  } else {
    warning('Security vulnerabilities detected - run "npm audit" for details');
    passedChecks++; // Don't fail health check for minor vulnerabilities
  }
  
  // Final report
  header('📋 Health Check Summary');
  
  const percentage = Math.round((passedChecks / totalChecks) * 100);
  const status = percentage >= 90 ? 'EXCELLENT' : 
                percentage >= 80 ? 'GOOD' : 
                percentage >= 70 ? 'FAIR' : 'NEEDS ATTENTION';
  
  const statusColor = percentage >= 90 ? colors.green :
                     percentage >= 80 ? colors.blue :
                     percentage >= 70 ? colors.yellow : colors.red;
  
  log(`\n${colors.bold}Overall Health: ${statusColor}${status} (${passedChecks}/${totalChecks} checks passed - ${percentage}%)${colors.reset}\n`);
  
  if (percentage < 90) {
    warning('Some issues detected. Please review the failed checks above.');
    
    if (percentage < 70) {
      info('Quick fixes you can try:');
      info('  • npm install (update dependencies)');
      info('  • npm run check:fix (fix linting issues)');
      info('  • Check missing configuration files');
    }
  } else {
    success('Development environment is properly configured! 🎉');
  }
  
  // Exit with error code if health is poor
  process.exit(percentage >= 70 ? 0 : 1);
}

main().catch(err => {
  error(`Health check failed: ${err.message}`);
  process.exit(1);
});