#!/usr/bin/env node

/**
 * Bundle Size Monitoring Script
 * Integrates with existing bundle analysis tools to monitor bundle size changes
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const CONFIG = {
  // Size thresholds in bytes
  thresholds: {
    warning: 1 * 1024 * 1024,    // 1MB
    error: 2 * 1024 * 1024,      // 2MB
    regression: 0.1,             // 10% increase triggers regression alert
  },
  
  // Paths
  buildDir: '.next',
  outputFile: 'bundle-analysis.json',
  historicalDataFile: 'bundle-history.json',
  
  // Analysis options
  trackChunks: true,
  trackPages: true,
  trackAssets: true,
};

class BundleMonitor {
  constructor() {
    this.buildDir = path.join(process.cwd(), CONFIG.buildDir);
    this.outputPath = path.join(process.cwd(), CONFIG.outputFile);
    this.historyPath = path.join(process.cwd(), CONFIG.historicalDataFile);
  }

  /**
   * Analyze the current build and generate bundle metrics
   */
  async analyzeBuild() {
    console.log('🔍 Analyzing bundle...');
    
    try {
      // Check if build exists
      if (!fs.existsSync(this.buildDir)) {
        throw new Error(`Build directory not found: ${this.buildDir}`);
      }

      // Get bundle information from Next.js build
      const buildManifest = this.readBuildManifest();
      const pagesManifest = this.readPagesManifest();
      const staticAssets = this.analyzeStaticAssets();

      // Calculate bundle sizes
      const bundleMetrics = {
        timestamp: Date.now(),
        date: new Date().toISOString(),
        total: {
          size: 0,
          gzipSize: 0,
          chunks: 0,
        },
        javascript: {
          size: 0,
          gzipSize: 0,
          files: [],
        },
        css: {
          size: 0,
          files: [],
        },
        pages: [],
        chunks: [],
        assets: staticAssets,
        warnings: [],
        errors: [],
      };

      // Analyze JavaScript files
      this.analyzeJavaScript(bundleMetrics);
      
      // Analyze CSS files
      this.analyzeCSS(bundleMetrics);
      
      // Analyze pages
      this.analyzePages(bundleMetrics, pagesManifest);
      
      // Check thresholds
      this.checkThresholds(bundleMetrics);
      
      // Calculate totals
      this.calculateTotals(bundleMetrics);

      return bundleMetrics;
    } catch (error) {
      console.error('❌ Bundle analysis failed:', error.message);
      throw error;
    }
  }

  /**
   * Read Next.js build manifest
   */
  readBuildManifest() {
    const manifestPath = path.join(this.buildDir, 'static', 'chunks', 'webpack-runtime.js');
    
    if (!fs.existsSync(manifestPath)) {
      console.warn('⚠️ Build manifest not found, using alternative method');
      return null;
    }

    return null; // Simplified for now
  }

  /**
   * Read Next.js pages manifest
   */
  readPagesManifest() {
    const pagesManifestPath = path.join(this.buildDir, 'server', 'pages-manifest.json');
    
    if (!fs.existsSync(pagesManifestPath)) {
      console.warn('⚠️ Pages manifest not found');
      return {};
    }

    try {
      const content = fs.readFileSync(pagesManifestPath, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      console.warn('⚠️ Failed to parse pages manifest:', error.message);
      return {};
    }
  }

  /**
   * Analyze static assets
   */
  analyzeStaticAssets() {
    const staticDir = path.join(this.buildDir, 'static');
    const assets = {
      total: 0,
      images: { count: 0, size: 0 },
      fonts: { count: 0, size: 0 },
      other: { count: 0, size: 0 },
    };

    if (!fs.existsSync(staticDir)) {
      return assets;
    }

    const walkDir = (dir) => {
      const files = fs.readdirSync(dir);
      
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory()) {
          walkDir(filePath);
        } else {
          const size = stat.size;
          assets.total += size;
          
          const ext = path.extname(file).toLowerCase();
          
          if (['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.ico'].includes(ext)) {
            assets.images.count++;
            assets.images.size += size;
          } else if (['.woff', '.woff2', '.ttf', '.eot'].includes(ext)) {
            assets.fonts.count++;
            assets.fonts.size += size;
          } else {
            assets.other.count++;
            assets.other.size += size;
          }
        }
      }
    };

    try {
      walkDir(staticDir);
    } catch (error) {
      console.warn('⚠️ Failed to analyze static assets:', error.message);
    }

    return assets;
  }

  /**
   * Analyze JavaScript files
   */
  analyzeJavaScript(bundleMetrics) {
    const jsDir = path.join(this.buildDir, 'static', 'chunks');
    
    if (!fs.existsSync(jsDir)) {
      return;
    }

    const walkJSDir = (dir) => {
      const files = fs.readdirSync(dir);
      
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory()) {
          walkJSDir(filePath);
        } else if (file.endsWith('.js')) {
          const size = stat.size;
          bundleMetrics.javascript.size += size;
          
          bundleMetrics.javascript.files.push({
            name: file,
            size,
            path: path.relative(this.buildDir, filePath),
          });

          // Categorize chunks
          if (file.includes('framework') || file.includes('webpack')) {
            bundleMetrics.chunks.push({
              name: file,
              type: 'framework',
              size,
            });
          } else if (file.includes('pages') || file.startsWith('pages-')) {
            bundleMetrics.chunks.push({
              name: file,
              type: 'page',
              size,
            });
          } else {
            bundleMetrics.chunks.push({
              name: file,
              type: 'chunk',
              size,
            });
          }
        }
      }
    };

    try {
      walkJSDir(jsDir);
    } catch (error) {
      console.warn('⚠️ Failed to analyze JavaScript files:', error.message);
    }
  }

  /**
   * Analyze CSS files
   */
  analyzeCSS(bundleMetrics) {
    const cssDir = path.join(this.buildDir, 'static', 'css');
    
    if (!fs.existsSync(cssDir)) {
      return;
    }

    try {
      const files = fs.readdirSync(cssDir);
      
      for (const file of files) {
        if (file.endsWith('.css')) {
          const filePath = path.join(cssDir, file);
          const stat = fs.statSync(filePath);
          const size = stat.size;
          
          bundleMetrics.css.size += size;
          bundleMetrics.css.files.push({
            name: file,
            size,
            path: path.relative(this.buildDir, filePath),
          });
        }
      }
    } catch (error) {
      console.warn('⚠️ Failed to analyze CSS files:', error.message);
    }
  }

  /**
   * Analyze individual pages
   */
  analyzePages(bundleMetrics, pagesManifest) {
    if (!CONFIG.trackPages || !pagesManifest) {
      return;
    }

    // This would require more detailed Next.js build analysis
    // For now, we'll create placeholder page analysis
    const commonPages = ['/', '/api/health', '/_app', '/_document'];
    
    commonPages.forEach(pageName => {
      bundleMetrics.pages.push({
        name: pageName,
        size: 0, // Would be calculated from actual page chunks
        chunks: [],
      });
    });
  }

  /**
   * Check size thresholds and generate warnings/errors
   */
  checkThresholds(bundleMetrics) {
    const totalSize = bundleMetrics.javascript.size + bundleMetrics.css.size;
    
    if (totalSize > CONFIG.thresholds.error) {
      bundleMetrics.errors.push({
        type: 'bundle_size_error',
        message: `Total bundle size (${this.formatSize(totalSize)}) exceeds error threshold (${this.formatSize(CONFIG.thresholds.error)})`,
        value: totalSize,
        threshold: CONFIG.thresholds.error,
      });
    } else if (totalSize > CONFIG.thresholds.warning) {
      bundleMetrics.warnings.push({
        type: 'bundle_size_warning',
        message: `Total bundle size (${this.formatSize(totalSize)}) exceeds warning threshold (${this.formatSize(CONFIG.thresholds.warning)})`,
        value: totalSize,
        threshold: CONFIG.thresholds.warning,
      });
    }

    // Check for large individual files
    bundleMetrics.javascript.files.forEach(file => {
      if (file.size > 500 * 1024) { // 500KB
        bundleMetrics.warnings.push({
          type: 'large_javascript_file',
          message: `Large JavaScript file: ${file.name} (${this.formatSize(file.size)})`,
          file: file.name,
          size: file.size,
        });
      }
    });
  }

  /**
   * Calculate total metrics
   */
  calculateTotals(bundleMetrics) {
    bundleMetrics.total.size = 
      bundleMetrics.javascript.size + 
      bundleMetrics.css.size + 
      bundleMetrics.assets.total;
    
    bundleMetrics.total.chunks = bundleMetrics.chunks.length;
  }

  /**
   * Compare with historical data to detect regressions
   */
  async detectRegressions(currentMetrics) {
    try {
      let historicalData = [];
      
      if (fs.existsSync(this.historyPath)) {
        const content = fs.readFileSync(this.historyPath, 'utf-8');
        historicalData = JSON.parse(content);
      }

      if (historicalData.length > 0) {
        const lastBuild = historicalData[historicalData.length - 1];
        const regression = this.calculateRegression(lastBuild, currentMetrics);
        
        if (regression > CONFIG.thresholds.regression) {
          currentMetrics.errors.push({
            type: 'bundle_size_regression',
            message: `Bundle size regression detected: ${(regression * 100).toFixed(1)}% increase`,
            previousSize: lastBuild.total.size,
            currentSize: currentMetrics.total.size,
            regression,
          });
          
          console.error(`❌ Bundle size regression: ${(regression * 100).toFixed(1)}% increase`);
          console.error(`   Previous: ${this.formatSize(lastBuild.total.size)}`);
          console.error(`   Current:  ${this.formatSize(currentMetrics.total.size)}`);
        }
      }

      // Add current metrics to history
      historicalData.push(currentMetrics);
      
      // Keep only last 50 builds
      if (historicalData.length > 50) {
        historicalData = historicalData.slice(-50);
      }

      // Save updated history
      fs.writeFileSync(this.historyPath, JSON.stringify(historicalData, null, 2));
      
      return currentMetrics;
    } catch (error) {
      console.warn('⚠️ Failed to detect regressions:', error.message);
      return currentMetrics;
    }
  }

  /**
   * Calculate regression percentage
   */
  calculateRegression(previous, current) {
    if (!previous || !current || previous.total.size === 0) {
      return 0;
    }
    
    return (current.total.size - previous.total.size) / previous.total.size;
  }

  /**
   * Format byte size for display
   */
  formatSize(bytes) {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Generate summary report
   */
  generateSummary(bundleMetrics) {
    console.log('\n📊 Bundle Analysis Summary');
    console.log('=' .repeat(40));
    console.log(`Total Size:      ${this.formatSize(bundleMetrics.total.size)}`);
    console.log(`JavaScript:      ${this.formatSize(bundleMetrics.javascript.size)}`);
    console.log(`CSS:             ${this.formatSize(bundleMetrics.css.size)}`);
    console.log(`Static Assets:   ${this.formatSize(bundleMetrics.assets.total)}`);
    console.log(`Chunks:          ${bundleMetrics.total.chunks}`);
    
    if (bundleMetrics.warnings.length > 0) {
      console.log('\n⚠️  Warnings:');
      bundleMetrics.warnings.forEach(warning => {
        console.log(`   ${warning.message}`);
      });
    }
    
    if (bundleMetrics.errors.length > 0) {
      console.log('\n❌ Errors:');
      bundleMetrics.errors.forEach(error => {
        console.log(`   ${error.message}`);
      });
    }
    
    if (bundleMetrics.warnings.length === 0 && bundleMetrics.errors.length === 0) {
      console.log('\n✅ No issues detected');
    }
    
    console.log('=' .repeat(40));
  }

  /**
   * Save analysis results to file
   */
  saveResults(bundleMetrics) {
    try {
      fs.writeFileSync(this.outputPath, JSON.stringify(bundleMetrics, null, 2));
      console.log(`💾 Results saved to: ${this.outputPath}`);
    } catch (error) {
      console.error('❌ Failed to save results:', error.message);
    }
  }

  /**
   * Run complete bundle analysis
   */
  async run() {
    try {
      console.log('🚀 Starting bundle analysis...\n');
      
      const bundleMetrics = await this.analyzeBuild();
      const finalMetrics = await this.detectRegressions(bundleMetrics);
      
      this.generateSummary(finalMetrics);
      this.saveResults(finalMetrics);
      
      // Exit with error code if there are errors
      if (finalMetrics.errors.length > 0) {
        console.log('\n❌ Bundle analysis completed with errors');
        process.exit(1);
      }
      
      // Exit with warning code if there are warnings
      if (finalMetrics.warnings.length > 0) {
        console.log('\n⚠️  Bundle analysis completed with warnings');
        process.exit(0); // Don't fail CI on warnings
      }
      
      console.log('\n✅ Bundle analysis completed successfully');
      process.exit(0);
    } catch (error) {
      console.error('❌ Bundle analysis failed:', error.message);
      process.exit(1);
    }
  }
}

// CLI execution
if (require.main === module) {
  const monitor = new BundleMonitor();
  monitor.run();
}

module.exports = BundleMonitor;