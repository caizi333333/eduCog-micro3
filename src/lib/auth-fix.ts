'use client';

/**
 * 认证修复工具类
 * 解决Token签名失效导致的认证问题
 */
export class AuthFix {
  /**
   * 清理所有认证相关的localStorage数据
   */
  static clearAuthStorage(): void {
    try {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('authTimestamp');
      console.log('[AuthFix] 清理了所有认证存储数据');
    } catch (error) {
      console.error('[AuthFix] 清理存储时出错:', error);
    }
  }

  /**
   * 检查Token是否有效
   */
  static isTokenValid(): boolean {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) return false;

      // 基本长度检查
      if (token.length < 100) {
        console.warn('[AuthFix] Token长度异常:', token.length);
        return false;
      }

      // 检查Token格式
      const parts = token.split('.');
      if (parts.length !== 3) {
        console.warn('[AuthFix] Token格式错误');
        return false;
      }

      return true;
    } catch (error) {
      console.error('[AuthFix] 检查Token时出错:', error);
      return false;
    }
  }

  /**
   * 获取Token信息（用于调试）
   */
  static getTokenInfo(): {
    hasToken: boolean;
    tokenLength: number;
    isValidFormat: boolean;
  } {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        return { hasToken: false, tokenLength: 0, isValidFormat: false };
      }

      const parts = token.split('.');
      return {
        hasToken: true,
        tokenLength: token.length,
        isValidFormat: parts.length === 3
      };
    } catch (error) {
      console.error('[AuthFix] 获取Token信息时出错:', error);
      return { hasToken: false, tokenLength: 0, isValidFormat: false };
    }
  }

  /**
   * 强制重新认证
   */
  static forceReauth(): void {
    this.clearAuthStorage();
    // 触发页面刷新以重新初始化认证状态
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }

  /**
   * 测试API连接
   */
  static async testApiConnection(): Promise<boolean> {
    try {
      const response = await fetch('/api/health/database');
      return response.ok;
    } catch (error) {
      console.error('[AuthFix] API连接测试失败:', error);
      return false;
    }
  }

  /**
   * 诊断认证问题
   */
  static async diagnoseAuthIssue(): Promise<{
    tokenValid: boolean;
    apiAccessible: boolean;
    userDataPresent: boolean;
    recommendations: string[];
  }> {
    const tokenInfo = this.getTokenInfo();
    const apiOk = await this.testApiConnection();
    const userData = localStorage.getItem('user');
    
    const recommendations: string[] = [];
    
    if (!tokenInfo.hasToken) {
      recommendations.push('需要重新登录');
    } else if (!tokenInfo.isValidFormat) {
      recommendations.push('Token格式错误，需要清理并重新登录');
    } else if (tokenInfo.tokenLength < 200) {
      recommendations.push('Token长度异常，可能已损坏');
    }
    
    if (!apiOk) {
      recommendations.push('API服务器连接异常');
    }
    
    if (!userData) {
      recommendations.push('用户数据缺失');
    }

    return {
      tokenValid: tokenInfo.isValidFormat && tokenInfo.tokenLength > 200,
      apiAccessible: apiOk,
      userDataPresent: !!userData,
      recommendations
    };
  }
}