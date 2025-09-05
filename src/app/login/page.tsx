'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, LogIn, UserPlus } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { login, register, loading } = useAuth();

  // 登录表单
  const [loginForm, setLoginForm] = useState({
    emailOrUsername: '',
    password: ''
  });

  // 注册表单
  const [registerForm, setRegisterForm] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    name: '',
    role: 'STUDENT',
    studentId: ''
  });

  // 处理登录
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.emailOrUsername || !loginForm.password) {
      toast({
        title: '错误',
        description: '请填写所有必填字段',
        variant: 'destructive'
      });
      return;
    }

    try {
      const data = await login(loginForm.emailOrUsername, loginForm.password);

      // 显示登录成功提示
      toast({
        title: '成功',
        description: '登录成功！'
      });

      // 如果解锁了首次登录成就，显示成就提示
      if (data.firstLoginAchievement) {
        setTimeout(() => {
          toast({
            title: '🎉 恭喜！解锁新成就',
            description: `您已解锁成就："${data.firstLoginAchievement.name}" - ${data.firstLoginAchievement.description}`,
            duration: 5000
          });
        }, 1000);
      }

      // 根据角色跳转到不同页面，如果有来源页面则跳转回去
      setTimeout(() => {
        const searchParams = new URLSearchParams(window.location.search);
        const from = searchParams.get('from');
        
        // 使用 window.location.href 确保页面完全刷新
        if (from && from !== '/login' && from !== '/register') {
          window.location.href = from;
        } else if (data.user.role === 'ADMIN') {
          window.location.href = '/admin/users';
        } else {
          window.location.href = '/';
        }
      }, data.firstLoginAchievement ? 1500 : 500);
    } catch (error: any) {
      toast({
        title: '登录失败',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  // 处理注册
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // 验证表单
    if (!registerForm.email || !registerForm.username || !registerForm.password) {
      toast({
        title: '错误',
        description: '请填写所有必填字段',
        variant: 'destructive'
      });
      return;
    }

    if (registerForm.password !== registerForm.confirmPassword) {
      toast({
        title: '错误',
        description: '两次输入的密码不一致',
        variant: 'destructive'
      });
      return;
    }

    if (registerForm.password.length < 6) {
      toast({
        title: '错误',
        description: '密码长度至少6位',
        variant: 'destructive'
      });
      return;
    }

    try {
      const data = await register(
        registerForm.email,
        registerForm.username,
        registerForm.password,
        registerForm.name,
        registerForm.role
      );

      // 显示注册成功提示
      toast({
        title: '成功',
        description: '注册成功！'
      });

      // 如果解锁了首次登录成就，显示成就提示
      if (data.firstLoginAchievement) {
        setTimeout(() => {
          toast({
            title: '🎉 恭喜！解锁新成就',
            description: `您已解锁成就："${data.firstLoginAchievement.name}" - ${data.firstLoginAchievement.description}`,
            duration: 5000
          });
        }, 1000);
      }

      // 跳转到主页面
      setTimeout(() => {
        router.push('/simulation');
      }, data.firstLoginAchievement ? 1500 : 500);
    } catch (error: any) {
      toast({
        title: '注册失败',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">芯智育才</CardTitle>
          <CardDescription className="text-center">
            8051微控制器仿真教育平台
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">登录</TabsTrigger>
              <TabsTrigger value="register">注册</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">邮箱或用户名</Label>
                  <Input
                    id="login-email"
                    type="text"
                    placeholder="请输入邮箱或用户名"
                    value={loginForm.emailOrUsername}
                    onChange={(e) => setLoginForm({ ...loginForm, emailOrUsername: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">密码</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="请输入密码"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="mr-2 h-4 w-4" />
                  )}
                  登录
                </Button>
                <div className="text-sm text-center text-muted-foreground">
                  测试账号：admin / 123456
                </div>
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="register-email">邮箱 *</Label>
                  <Input
                    id="register-email"
                    type="email"
                    placeholder="请输入邮箱"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-username">用户名 *</Label>
                  <Input
                    id="register-username"
                    type="text"
                    placeholder="请输入用户名"
                    value={registerForm.username}
                    onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-password">密码 *</Label>
                  <Input
                    id="register-password"
                    type="password"
                    placeholder="请输入密码（至少6位）"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-confirm-password">确认密码 *</Label>
                  <Input
                    id="register-confirm-password"
                    type="password"
                    placeholder="请再次输入密码"
                    value={registerForm.confirmPassword}
                    onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-name">姓名</Label>
                  <Input
                    id="register-name"
                    type="text"
                    placeholder="请输入真实姓名"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-studentId">学号</Label>
                  <Input
                    id="register-studentId"
                    type="text"
                    placeholder="请输入学号"
                    value={registerForm.studentId}
                    onChange={(e) => setRegisterForm({ ...registerForm, studentId: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="mr-2 h-4 w-4" />
                  )}
                  注册
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}