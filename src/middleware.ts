import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyTokenEdge } from '@/lib/jwt-edge';

// 不需要认证的公开路径
const publicPaths = [
  '/login', 
  '/register', 
  '/welcome', 
  '/privacy', 
  '/terms', 
  '/clear-auth',
  '/auth-test',
  '/api/auth/login', 
  '/api/auth/register', 
  '/api/health', 
  '/api/init', 
  '/api/auth/validate',
  '/api/middleware-test'
];

// 管理员路径
const adminPaths = ['/admin'];

// 静态资源路径
const staticPaths = ['/_next', '/favicon.ico', '/public'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { searchParams } = request.nextUrl;

  // 跳过静态资源
  if (staticPaths.some(path => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // 处理 Next.js 路由预取请求
  if (searchParams.has('_rsc')) {
    const response = NextResponse.next();
    // 设置适当的缓存控制头
    response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    return response;
  }

  // 检查是否是公开路径
  const isPublicPath = publicPaths.some(path => pathname === path || pathname.startsWith(path));

  // 获取令牌
  const refreshToken = request.cookies.get('refreshToken')?.value;
  const authHeader = request.headers.get('authorization');
  const accessToken = authHeader?.replace('Bearer ', '');
  const hasToken = !!(refreshToken || accessToken);

  // 如果是公开路径，允许访问
  if (isPublicPath) {
    // 如果已登录用户访问登录页，重定向到首页
    if (hasToken && (pathname === '/login' || pathname === '/register')) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // 如果没有令牌，只对API路由返回401，页面路由交给客户端处理
  if (!hasToken) {
    // API路由返回401而不是重定向
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: '未授权' },
        { status: 401 }
      );
    }
    
    // 页面路由继续执行，让客户端组件处理重定向
    return NextResponse.next();
  }

  // 检查管理员权限
  if (adminPaths.some(path => pathname.startsWith(path))) {
    try {
      // 验证访问令牌
      const token = accessToken || '';
      const payload = verifyTokenEdge(token);
      
      if (!payload || payload.role !== 'ADMIN') {
        // API路由返回403而不是重定向
        if (pathname.startsWith('/api/')) {
          return NextResponse.json(
            { error: '权限不足，需要管理员权限' },
            { status: 403 }
          );
        }
        
        // 页面请求重定向到未授权页面
        return NextResponse.redirect(new URL('/login?error=unauthorized', request.url));
      }
    } catch (error) {
      console.error('管理员权限验证失败:', error);
      
      // API路由返回403
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: '权限验证失败' },
          { status: 403 }
        );
      }
      
      // 页面请求重定向到登录页
      return NextResponse.redirect(new URL('/login?error=auth_failed', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * 匹配所有路径除了:
     * - _next/static (静态文件)
     * - _next/image (图片优化文件)
     * - favicon.ico (网站图标)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};