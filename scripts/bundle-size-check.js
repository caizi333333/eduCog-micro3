#!/usr/bin/env node
/**
 * Bundle Size Check Script
 * 
 * Monitors bundle size and alerts if it exceeds thresholds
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

// Bundle size thresholds (in KB)
const THRESHOLDS = {
  'pages/_app.js': 250,        // Main app bundle
  'pages/_error.js': 50,       // Error page
  'pages/index.js': 100,       // Home page
  'chunks/main.js': 200,       // Main chunk
  'chunks/webpack.js': 50,     // Webpack runtime
  'chunks/framework.js': 300,  // React/Next.js framework
};

const MAX_TOTAL_SIZE = 1000; // Total first-load JS (KB)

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

function formatSize(bytes) {
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)}KB`;
  }
  return `${(kb / 1024).toFixed(1)}MB`;
}

function findBuildFiles() {
  const buildDir = '.next';
  const staticDir = path.join(buildDir, 'static');
  
  if (!fs.existsSync(buildDir)) {
    throw new Error('Build directory not found. Run "npm run build" first.');
  }
  
  const files = [];
  
  function scanDirectory(dir, relativePath = '') {
    if (!fs.existsSync(dir)) return;
    
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const itemPath = path.join(dir, item);
      const relativeItemPath = path.join(relativePath, item);
      
      if (fs.statSync(itemPath).isDirectory()) {
        scanDirectory(itemPath, relativeItemPath);
      } else if (item.endsWith('.js') && !item.endsWith('.js.map')) {
        const stats = fs.statSync(itemPath);
        files.push({
          name: relativeItemPath,
          path: itemPath,
          size: stats.size,
          sizeKB: stats.size / 1024
        });
      }
    }
  }
  
  scanDirectory(staticDir, 'static');
  
  return files.sort((a, b) => b.size - a.size);
}

function analyzeBundleSize() {
  log(`${colors.bold}📦 Bundle Size Analysis${colors.reset}\n`);
  
  try {
    const files = findBuildFiles();
    let totalSize = 0;
    let issues = [];
    
    log(`${colors.bold}JavaScript Bundles:${colors.reset}`);
    log('─'.repeat(60));
    
    // Analyze each file
    files.forEach(file => {
      totalSize += file.size;
      
      const threshold = Object.keys(THRESHOLDS).find(pattern => 
        file.name.includes(pattern.replace('pages/', '').replace('chunks/', ''))
      );
      
      const maxSize = threshold ? THRESHOLDS[threshold] : null;
      
      let status = '  ';
      let color = colors.reset;
      
      if (maxSize && file.sizeKB > maxSize) {
        status = '⚠️ ';
        color = colors.yellow;
        issues.push(`${file.name} exceeds threshold (${file.sizeKB.toFixed(1)}KB > ${maxSize}KB)`);
      } else if (file.sizeKB > 500) {
        status = '❗ ';
        color = colors.red;
        issues.push(`${file.name} is very large (${file.sizeKB.toFixed(1)}KB)`);
      }
      
      log(`${status}${color}${file.name.padEnd(35)} ${formatSize(file.size).padStart(10)}${colors.reset}`);
    });
    
    log('─'.repeat(60));
    log(`Total JavaScript: ${formatSize(totalSize)}`);
    
    // Check total size
    const totalKB = totalSize / 1024;
    if (totalKB > MAX_TOTAL_SIZE) {
      error(`Total bundle size exceeds threshold (${totalKB.toFixed(1)}KB > ${MAX_TOTAL_SIZE}KB)`);
      issues.push(`Total bundle size too large: ${totalKB.toFixed(1)}KB`);
    } else if (totalKB > MAX_TOTAL_SIZE * 0.8) {
      warning(`Total bundle size approaching threshold (${totalKB.toFixed(1)}KB)`);
    } else {
      success(`Total bundle size within limits (${totalKB.toFixed(1)}KB)`);
    }
    
    // First-load JS analysis
    log(`\n${colors.bold}First-load JavaScript Analysis:${colors.reset}`);
    const firstLoadFiles = files.filter(f => 
      f.name.includes('pages/') || 
      f.name.includes('chunks/main') || 
      f.name.includes('chunks/webpack') ||
      f.name.includes('chunks/framework')
    );
    
    const firstLoadSize = firstLoadFiles.reduce((sum, f) => sum + f.size, 0);
    const firstLoadKB = firstLoadSize / 1024;
    
    if (firstLoadKB > MAX_TOTAL_SIZE) {
      error(`First-load JS exceeds limit (${firstLoadKB.toFixed(1)}KB > ${MAX_TOTAL_SIZE}KB)`);
    } else {
      success(`First-load JS: ${formatSize(firstLoadSize)} (within limit)`);
    }
    
    // Performance recommendations
    if (issues.length > 0) {
      log(`\n${colors.bold}${colors.yellow}⚠️  Issues Found:${colors.reset}`);
      issues.forEach(issue => warning(issue));
      
      log(`\n${colors.bold}💡 Optimization Suggestions:${colors.reset}`);
      info('• Use dynamic imports for large libraries');
      info('• Enable gzip/brotli compression');
      info('• Analyze with "npm run analyze" for detailed breakdown');
      info('• Consider code splitting at route level');
      info('• Remove unused dependencies');
      info('• Use Next.js built-in optimizations');
    } else {
      log(`\n${colors.green}✅ All bundle sizes are within acceptable limits!${colors.reset}`);
    }
    
    // Recent changes detection
    try {
      const manifestPath = '.next/build-manifest.json';
      if (fs.existsSync(manifestPath)) {
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        log(`\n${colors.bold}📊 Build Info:${colors.reset}`);
        info(`Pages: ${Object.keys(manifest.pages).length}`);
        info(`Total chunks: ${files.length}`);
      }
    } catch (err) {
      // Ignore manifest errors
    }
    
    return issues.length === 0;
    
  } catch (error) {
    error(`Bundle analysis failed: ${error.message}`);
    return false;
  }
}

// Generate size report for CI
function generateReport() {
  try {
    const files = findBuildFiles();
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    
    const report = {
      timestamp: new Date().toISOString(),
      totalSize: totalSize,
      totalSizeKB: (totalSize / 1024).toFixed(1),
      fileCount: files.length,
      files: files.map(f => ({
        name: f.name,
        size: f.size,
        sizeKB: f.sizeKB.toFixed(1)
      })),
      thresholds: THRESHOLDS,
      status: totalSize / 1024 > MAX_TOTAL_SIZE ? 'FAILED' : 'PASSED'
    };
    
    fs.writeFileSync('.next/bundle-analysis.json', JSON.stringify(report, null, 2));
    info('Bundle analysis report saved to .next/bundle-analysis.json');
    
  } catch (error) {
    warning(`Could not generate report: ${error.message}`);
  }
}

function main() {
  const args = process.argv.slice(2);
  const shouldGenerateReport = args.includes('--report');
  
  const success = analyzeBundleSize();
  
  if (shouldGenerateReport) {
    generateReport();
  }
  
  process.exit(success ? 0 : 1);
}

if (require.main === module) {
  main();
}