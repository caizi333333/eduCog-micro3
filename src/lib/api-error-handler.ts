/**
 * API错误处理工具
 * 统一处理API调用中的认证错误和其他常见错误
 */

export interface ApiErrorHandlerOptions {
  /** 是否在401错误时自动清理token */
  clearTokenOn401?: boolean;
  /** 是否在错误时显示toast通知 */
  showToast?: boolean;
  /** 自定义错误消息 */
  customErrorMessage?: string;
  /** 组件名称（用于日志记录） */
  componentName?: string;
}

export interface ApiError extends Error {
  status: number;
  response?: Response;
}

/**
 * 处理API响应错误
 * @param response - fetch API响应对象
 * @param options - 处理选项
 * @returns Promise<never> - 总是抛出错误
 */
export async function handleApiError(
  response: Response, 
  options: ApiErrorHandlerOptions = {}
): Promise<never> {
  const { 
    clearTokenOn401 = true, 
    showToast = false, 
    customErrorMessage, 
    componentName = 'API'
  } = options;

  const status = response.status;
  
  // 尝试获取错误详情
  let errorData: any = null;
  try {
    errorData = await response.json();
  } catch {
    // JSON解析失败，使用默认错误信息
  }

  let errorMessage = customErrorMessage;

  // 根据状态码处理不同类型的错误
  switch (status) {
    case 401:
      // 未授权错误 - token无效或过期
      console.warn(`[${componentName}] 401未授权错误，token无效`);
      
      if (clearTokenOn401) {
        console.log(`[${componentName}] 自动清理无效token`);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        
        // 触发storage事件，让其他组件知道token被清理了
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'accessToken',
          newValue: null,
          oldValue: localStorage.getItem('accessToken'),
          storageArea: localStorage
        }));
      }
      
      errorMessage = errorMessage || errorData?.message || '登录已过期，请重新登录';
      break;

    case 403:
      // 禁止访问
      errorMessage = errorMessage || errorData?.message || '没有权限访问此资源';
      break;

    case 404:
      // 资源不存在
      errorMessage = errorMessage || errorData?.message || '请求的资源不存在';
      break;

    case 429:
      // 请求过多
      errorMessage = errorMessage || errorData?.message || '请求过于频繁，请稍后再试';
      break;

    case 500:
      // 服务器内部错误
      errorMessage = errorMessage || errorData?.message || '服务器内部错误，请稍后再试';
      break;

    default:
      // 其他错误
      errorMessage = errorMessage || errorData?.message || `请求失败 (${status})`;
  }

  // 创建增强的错误对象
  const apiError = new Error(errorMessage) as ApiError;
  apiError.status = status;
  apiError.response = response;
  
  // 记录错误日志
  console.error(`[${componentName}] API错误:`, {
    status,
    message: errorMessage,
    url: response.url,
    errorData
  });

  // 如果需要，显示toast通知
  if (showToast && typeof window !== 'undefined') {
    // 这里可以集成toast系统
    console.log(`Toast: ${errorMessage}`);
  }

  throw apiError;
}

/**
 * 创建带有认证头的fetch选项
 * @param options - 额外的fetch选项
 * @returns 包含Authorization头的fetch选项
 */
export function createAuthenticatedFetchOptions(options: RequestInit = {}): RequestInit {
  const token = localStorage.getItem('accessToken');
  
  return {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
  };
}

/**
 * 带有错误处理的fetch封装
 * @param url - 请求URL
 * @param options - fetch选项
 * @param errorHandlerOptions - 错误处理选项
 * @returns Promise<Response> - 成功的响应
 */
export async function fetchWithErrorHandling(
  url: string,
  options: RequestInit = {},
  errorHandlerOptions: ApiErrorHandlerOptions = {}
): Promise<Response> {
  const response = await fetch(url, createAuthenticatedFetchOptions(options));
  
  if (!response.ok) {
    await handleApiError(response, errorHandlerOptions);
  }
  
  return response;
}

/**
 * 专门用于成就系统API调用的封装函数
 */
export const achievementApi = {
  /**
   * 获取成就列表
   */
  async getAchievements(): Promise<any> {
    const response = await fetchWithErrorHandling('/api/achievements', {}, {
      componentName: 'achievementApi.getAchievements',
      customErrorMessage: '获取成就失败'
    });
    return response.json();
  },

  /**
   * 检查新成就
   */
  async checkAchievements(): Promise<any> {
    const response = await fetchWithErrorHandling('/api/achievements/check', {
      method: 'POST'
    }, {
      componentName: 'achievementApi.checkAchievements',
      customErrorMessage: '检查成就失败'
    });
    return response.json();
  },

  /**
   * 获取用户统计数据
   */
  async getUserStats(): Promise<any> {
    const response = await fetchWithErrorHandling('/api/user/stats', {}, {
      componentName: 'achievementApi.getUserStats',
      customErrorMessage: '获取用户统计失败'
    });
    return response.json();
  }
};