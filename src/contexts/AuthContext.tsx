'use client';

import React, { createContext, useContext, useCallback, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { jwtDecode } from 'jwt-decode';

interface User {
  id: string;
  email: string;
  username: string;
  name: string;
  role: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isInitialized: boolean;
  login: (emailOrUsername: string, password: string) => Promise<any>;
  register: (email: string, username: string, password: string, name: string, role?: string) => Promise<any>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  
  // 完全独立的本地状态，不依赖任何store
  const [user, setUser] = useState<User | null>(null);
  // 初始状态设为false，避免水合不匹配
  const [loading, setLoading] = useState(false);
  // 统一初始化为false，避免SSR/客户端不一致
  const [isInitialized, setIsInitialized] = useState(false);

  // 从存储加载用户信息
  const loadUserFromStorage = useCallback(async () => {
    try {
      const accessToken = localStorage.getItem('accessToken');
      const userStr = localStorage.getItem('user');
      
      if (accessToken && userStr) {
        const decoded: any = jwtDecode(accessToken);
        const now = Date.now() / 1000;
        
        // 检查 token 是否过期
        if (decoded.exp && decoded.exp > now) {
          const userData = JSON.parse(userStr);
          setUser(userData);
          return true;
        } else {
          // Token 过期，清理存储
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          setUser(null);
        }
      }
    } catch (error) {
      console.error('Failed to load user from storage:', error);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      setUser(null);
    }
    return false;
  }, []);

  // 刷新用户信息
  const refreshUser = useCallback(async () => {
    const accessToken = localStorage.getItem('accessToken');
    if (!accessToken) return;

    setLoading(true);
    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
      } else {
        // Token 可能无效，清理存储
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 登录
  const login = useCallback(async (emailOrUsername: string, password: string) => {
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ emailOrUsername, password }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '登录失败');
      }

      const data = await response.json();
      
      // 保存到 localStorage
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      // 立即设置用户状态
      setUser(data.user);
      
      // 返回登录数据，让调用方处理重定向
      return data;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '登录失败';
      console.error('Login error:', errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // 注册
  const register = useCallback(async (email: string, username: string, password: string, name: string, role: string = 'STUDENT') => {
    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, username, password, name, role }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '注册失败');
      }

      const data = await response.json();
      
      // 保存到 localStorage
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      // 立即设置用户状态
      setUser(data.user);
      
      // 返回注册数据，让调用方处理重定向
      return data;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '注册失败';
      console.error('Register error:', errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // 登出
  const logout = useCallback(async () => {
    setLoading(true);
    
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
    } catch (error) {
      console.error('Logout error:', error);
    }

    // 清理本地存储
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    
    // 清理用户数据
    setUser(null);
    
    setLoading(false);
    
    // 不在这里处理重定向，让调用方或AppLayout处理
    // 这样可以避免直接的页面刷新导致的循环
  }, []); // 移除router和pathname依赖

  // 初始化认证状态 - 只在客户端运行
  useEffect(() => {
    // 确保只在客户端运行
    if (typeof window === 'undefined') return;
    
    console.log('[AuthContext] 开始初始化认证状态');
    
    const initializeAuth = async () => {
      try {
        const accessToken = localStorage.getItem('accessToken');
        const storedUser = localStorage.getItem('user');
        
        console.log('[AuthContext] 从localStorage加载:', { hasToken: !!accessToken, hasUser: !!storedUser });
        
        if (accessToken && storedUser) {
          // 验证 token 是否过期
          const decodedToken = jwtDecode<{ exp: number }>(accessToken);
          const currentTime = Date.now() / 1000;
          
          if (decodedToken.exp > currentTime) {
            // Token 有效，设置用户信息
            const userData = JSON.parse(storedUser);
            console.log('[AuthContext] Token有效，设置用户:', userData.name);
            setUser(userData);
          } else {
            // Token 过期，清除存储
            console.log('[AuthContext] Token过期，清除存储');
            localStorage.removeItem('accessToken');
            localStorage.removeItem('user');
            setUser(null);
          }
        } else {
          console.log('[AuthContext] 没有认证信息，设置用户为null');
          setUser(null);
        }
      } catch (error) {
        console.error('[AuthContext] 加载用户信息失败:', error);
        // 清除可能损坏的数据
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        setUser(null);
      } finally {
        console.log('[AuthContext] 认证初始化完成，设置isInitialized为true');
        setLoading(false);
        setIsInitialized(true);
      }
    };

    // 立即执行初始化
    initializeAuth();

    // 监听 storage 事件，实现多标签页同步
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'accessToken' || e.key === 'user') {
        console.log('[AuthContext] Storage变化，重新初始化');
        initializeAuth();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []); // 空依赖数组，只在挂载时运行一次

  // 监听存储变化（用于多标签页同步和token清理）
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      // 只处理相关的存储变化
      if (e.key === 'accessToken' && e.newValue === null) {
        // Token被清理，同步清理用户状态
        console.log('[AuthContext] Token被清理，同步清理用户状态');
        setUser(null);
      } else if (e.key === 'user' && e.newValue && e.oldValue !== e.newValue) {
        // 用户信息更新，但避免不必要的状态更新
        try {
          const accessToken = localStorage.getItem('accessToken');
          if (accessToken) {
            const decoded: any = jwtDecode(accessToken);
            const now = Date.now() / 1000;
            
            if (decoded.exp && decoded.exp > now) {
              const userData = JSON.parse(e.newValue);
              // 只有当用户数据真正不同时才更新
              setUser(prevUser => {
                if (!prevUser || JSON.stringify(prevUser) !== JSON.stringify(userData)) {
                  return userData;
                }
                return prevUser;
              });
            }
          }
        } catch (error) {
          console.error('Failed to parse user data from storage:', error);
        }
      }
    };

    // 只在客户端添加监听器
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageChange);
      return () => window.removeEventListener('storage', handleStorageChange);
    }
  }, []); // 空依赖数组，只在挂载时添加监听器

  const value = {
    user,
    loading,
    isInitialized,
    login,
    register,
    logout,
    refreshUser,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    console.warn('useAuth must be used within an AuthProvider');
    return {
      user: null,
      loading: false,
      isInitialized: false,
      login: async () => ({ success: false, error: 'AuthProvider not found' }),
      register: async () => ({ success: false, error: 'AuthProvider not found' }),
      logout: () => {},
      refreshUser: async () => {},
      isAuthenticated: false,
    };
  }
  
  // Add debug logging to track isInitialized value
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    console.debug('useAuth called, isInitialized:', context.isInitialized);
  }
  
  return context;
}