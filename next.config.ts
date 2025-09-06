import type {NextConfig} from 'next';

// Bundle analyzer configuration
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const nextConfig: NextConfig = {
  // Enable TypeScript checking during builds now that critical errors are fixed
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
  // eslint: {
  //   ignoreDuringBuilds: true,
  // },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
    // 优化webpack热更新
    webpackBuildWorker: true,
    // 优化并发处理
    workerThreads: false,
    // 启用更快的刷新
    esmExternals: 'loose',
    // 优化服务器组件
    serverComponentsExternalPackages: ['@genkit-ai/firebase', '@prisma/client'],
  },
  // 优化路由预取行为
  serverExternalPackages: ['@genkit-ai/firebase', '@prisma/client'],
  // Turbopack 配置
  turbopack: {
    rules: {
      '*.ts': {
        loaders: ['swc-loader'],
        as: '*.js',
      },
    },
  },
  // 添加路由预取配置
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          // 添加缓存控制，减少预取请求频率
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
         // 为路由预取请求添加特殊处理
         source: '/:path*',
         has: [
           {
             type: 'query',
             key: '_rsc',
           },
         ],
         headers: [
           {
             key: 'Cache-Control',
             value: 'public, max-age=0, must-revalidate',
           },
           {
             key: 'X-Content-Type-Options',
             value: 'nosniff',
           },
         ],
       },
    ];
  },
  output: 'standalone',
  outputFileTracingRoot: '/Users/alex/EduCog-Micro',
  compress: true,
  poweredByHeader: false,
  generateEtags: true,
  webpack: (config, { isServer, dev }) => {
    // Fix for handlebars and other Node.js modules
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      os: false,
      crypto: false,
      stream: false,
      util: false,
      buffer: false,
    };
    
    // Ignore problematic modules
    config.externals = config.externals || [];
    if (!isServer) {
      config.externals.push({
        'handlebars': 'commonjs handlebars',
        '@genkit-ai/firebase': 'commonjs @genkit-ai/firebase',
      });
    }
    
    // 优化开发环境的热更新配置
    if (dev && !isServer) {
      // 优化热更新模块解析
      config.resolve.alias = {
        ...config.resolve.alias,
        'webpack/hot/poll': require.resolve('webpack/hot/poll'),
      };
      
      // 添加热更新错误处理和超时配置
      config.plugins = config.plugins || [];
      config.plugins.push(
        new (require('webpack')).DefinePlugin({
          'process.env.WEBPACK_HMR_TIMEOUT': JSON.stringify('30000'),
          'process.env.WEBPACK_HMR_RETRY_COUNT': JSON.stringify('3'),
        })
      );
      
      // 优化模块热替换配置
      if (config.entry && typeof config.entry === 'object') {
        Object.keys(config.entry).forEach(key => {
          if (Array.isArray(config.entry[key])) {
            config.entry[key].unshift('webpack/hot/dev-server');
          }
        });
      }
    }
    
    // Task 005: Enhanced code splitting optimization
    if (!dev) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          minSize: 20000,
          minRemainingSize: 0,
          minChunks: 1,
          maxAsyncRequests: 30,
          maxInitialRequests: 30,
          enforceSizeThreshold: 50000,
          cacheGroups: {
            // Separate vendor libraries
            defaultVendors: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendors',
              priority: 10,
              reuseExistingChunk: true,
            },
            // React and React-related packages
            react: {
              test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
              name: 'react',
              priority: 20,
              reuseExistingChunk: true,
            },
            // UI library (Radix, Lucide icons)
            ui: {
              test: /[\\/]node_modules[\\/](@radix-ui|lucide-react|class-variance-authority)[\\/]/,
              name: 'ui',
              priority: 15,
              reuseExistingChunk: true,
            },
            // Chart libraries (heavy components)
            charts: {
              test: /[\\/]node_modules[\\/](recharts|d3|victory)[\\/]/,
              name: 'charts',
              priority: 25,
              reuseExistingChunk: true,
            },
            // Simulation and heavy computation libraries
            simulation: {
              test: /[\\/]src[\\/](lib[\\/]simulator|components[\\/]simulation)[\\/]/,
              name: 'simulation',
              priority: 30,
              minChunks: 1,
              reuseExistingChunk: true,
            },
            // AI and analytics components
            ai: {
              test: /[\\/]src[\\/](ai|components[\\/](ai-assistant|analytics))[\\/]/,
              name: 'ai',
              priority: 25,
              minChunks: 1,
              reuseExistingChunk: true,
            },
            // Common utilities
            common: {
              name: 'common',
              minChunks: 2,
              priority: 5,
              reuseExistingChunk: true,
            },
          },
        },
        // Improve module concatenation
        concatenateModules: true,
      };
    }
    
    return config;
  },
};

export default withBundleAnalyzer(nextConfig);
