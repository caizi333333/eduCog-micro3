
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useAchievementNotifications } from '@/hooks/use-achievement-notifications';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { 
  User, 
  Settings, 
  LogOut, 
  ShieldCheck, 
  BookOpen, 
  Share2, 
  Bot, 
  Cpu, 
  ClipboardCheck, 
  BarChart4, 
  GitBranch, 
  Trophy, 
  Rocket, 
  Users, 
  Shield 
} from 'lucide-react';
import { NavLink } from './nav-link';
import { AchievementNotification } from '@/components/achievements/achievement-notification';

// 根据用户角色显示不同的菜单项
function getMenuItems(role?: string) {
  const baseItems = [
    { href: '/', label: '课程内容', title: '课程内容', icon: BookOpen },
    { href: '/knowledge-graph', label: '知识图谱', title: '知识图谱', icon: Share2 },
    { href: '/ai-assistant', label: 'AI 助教', title: 'AI 智能助教', icon: Bot },
    { href: '/simulation', label: '实验仿真', title: '实验仿真', icon: Cpu },
    { href: '/quiz', label: '在线测评', title: '在线测评', icon: ClipboardCheck },
    { href: '/analytics', label: '学情分析', title: '学情分析', icon: BarChart4 },
    { href: '/learning-path', label: '个性教学', title: '个性教学', icon: GitBranch },
    { href: '/achievements', label: '成就徽章', title: '成就徽章', icon: Trophy },
    { href: '/innovation-showcase', label: '创新展示', title: '创新展示', icon: Rocket },
  ];

  // 教师和管理员可以看到的额外菜单
  if (role === 'TEACHER' || role === 'ADMIN') {
    baseItems.push(
      { href: '/admin/users', label: '用户管理', title: '用户管理', icon: Users }
    );
  }

  // 管理员专属菜单
  if (role === 'ADMIN') {
    baseItems.push(
      { href: '/admin', label: '系统管理', title: '系统管理', icon: Shield }
    );
  }

  return baseItems;
}

function Header() {
    const pathname = usePathname();
    const { isMobile } = useSidebar();
    const { user } = useAuth();
    
    const staticPageTitles: Record<string, string> = {
        '/profile': '个人资料',
        '/settings': '设置',
        '/privacy': '隐私政策',
        '/learning-path': '个性教学',
        '/certificate': '学习证明',
        '/innovation-showcase': '创新展示',
    };

    const menuItems = getMenuItems(user?.role);
    let currentPageTitle = '';
    const currentPage = menuItems.find((item) => item.href === pathname);

    if (currentPage) {
        currentPageTitle = currentPage.title;
    } else {
        for (const path in staticPageTitles) {
            if (pathname?.startsWith(path)) {
                currentPageTitle = staticPageTitles[path];
                break;
            }
        }
    }
    
    return (
        <header className="flex h-16 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-6 sticky top-0 z-30">
          <SidebarTrigger />
          <div className="flex-1">
             <h1 className="text-xl font-semibold text-foreground font-headline">
                {currentPageTitle || '芯智育才'}
             </h1>
          </div>
        </header>
    );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentAchievement, clearCurrent } = useAchievementNotifications();
  
  // 始终获取AuthContext
  const { user, loading, logout, isInitialized } = useAuth();
  
  // 添加调试信息
  console.log('[AppLayout] 状态调试:', {
    user: !!user,
    loading,
    isInitialized
  });
  
  // 添加AuthContext状态变化的调试信息
  useEffect(() => {
    console.log('[AppLayout] AuthContext状态变化:', {
      user: !!user,
      loading,
      isInitialized
    });
  }, [user, loading, isInitialized]);
  
  // 公开页面不显示侧边栏
  const publicPaths = ['/login', '/register', '/welcome', '/privacy', '/terms', '/clear-auth'];
  const isPublicPath = publicPaths.some(path => pathname === path || pathname?.startsWith(path));
  
  const lastRedirectRef = useRef<string | null>(null);
  
  // 处理用户认证和重定向
  useEffect(() => {
    if (!isInitialized) return; // 等待认证初始化完成
    
    const currentPath = pathname;
    console.log('[AppLayout] 认证状态检查:', {
      user: !!user,
      currentPath,
      isPublicPath,
      publicPaths
    });

    // 如果用户未认证且不在公共路径，重定向到登录页
    if (!user && !isPublicPath) {
      console.log('[AppLayout] 用户未登录，重定向到登录页');
      router.push('/login');
    }

    // 如果用户已认证且在登录页，重定向到首页
    if (user && currentPath === '/login') {
      console.log('[AppLayout] 用户已登录，从登录页重定向到首页');
      router.push('/');
    }
  }, [user, isInitialized, router, pathname, isPublicPath]);
  
  // 如果是公开页面，只显示内容（不显示侧边栏）
  if (isPublicPath) {
    return <>{children}</>;
  }
  
  // 使用状态来跟踪客户端挂载状态
  const [isMounted, setIsMounted] = useState(false);
  
  useEffect(() => {
    setIsMounted(true);
  }, []);
  
  // 在服务器端和客户端都显示一致的状态
  // 服务器端或未挂载时：显示加载状态，避免水合不匹配
  // 客户端挂载后：只在认证未初始化或正在加载时显示加载状态
  const shouldShowLoading = !isMounted || !isInitialized || loading;
  
  console.log('[AppLayout] 渲染检查:', {
    isMounted,
    isInitialized,
    loading,
    user: !!user,
    shouldShowLoading
  });
  
  if (shouldShowLoading) {
    console.log('[AppLayout] 显示加载状态');
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }
  

  
  // 获取角色对应的中文名称
  const getRoleName = (role?: string) => {
    switch (role) {
      case 'ADMIN': return '管理员';
      case 'TEACHER': return '教师';
      case 'STUDENT': return '学生';
      case 'GUEST': return '访客';
      default: return '用户';
    }
  };

  // 获取用户名首字母或默认值
  const getInitial = (name?: string) => {
    if (!name) return 'U';
    return name.charAt(0).toUpperCase();
  };

  const menuItems = getMenuItems(user?.role);

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent-foreground"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
            </div>
            <h1 className="text-lg font-semibold text-primary group-data-[collapsible=icon]:hidden">芯智育才</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {menuItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.href}
                  tooltip={item.label}
                >
                  <NavLink 
                    href={item.href}
                    prefetch={item.href === '/innovation-showcase' ? false : undefined}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <div className="mt-auto p-2">
          {loading ? (
            <div className="flex items-center gap-2 p-2">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex flex-col gap-1 group-data-[collapsible=icon]:hidden">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-3 w-12" />
              </div>
            </div>
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start gap-2 p-2 h-auto">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback>{getInitial(user.name)}</AvatarFallback>
                  </Avatar>
                  <div className="text-left group-data-[collapsible=icon]:hidden">
                    <p className="font-semibold text-sm">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{getRoleName(user.role)}</p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="start" className="w-56">
                <DropdownMenuLabel>
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <User className="mr-2 h-4 w-4" />
                    <span>个人资料</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>设置</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/privacy">
                    <ShieldCheck className="mr-2 h-4 w-4" />
                    <span>隐私政策</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>退出登录</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="ghost" className="w-full justify-start gap-2 p-2 h-auto">
              <Link href="/login">
                <User className="h-9 w-9" />
                <div className="text-left group-data-[collapsible=icon]:hidden">
                  <p className="font-semibold text-sm">未登录</p>
                  <p className="text-xs text-muted-foreground">点击登录</p>
                </div>
              </Link>
            </Button>
          )}
        </div>
      </Sidebar>
      <SidebarInset>
        <Header />
        <main className="flex-1 p-6">{children}</main>
      </SidebarInset>
      
      {/* Achievement Notifications */}
      <AchievementNotification
        achievement={currentAchievement}
        onClose={clearCurrent}
      />
    </SidebarProvider>
  );
}
