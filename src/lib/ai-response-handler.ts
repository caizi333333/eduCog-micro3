/**
 * AI响应处理和错误管理模块
 * 
 * 提供统一的AI服务调用、错误处理、重试机制和响应优化
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import { toast } from 'sonner';

// AI响应类型枚举
export enum AIServiceType {
  CHAT = 'chat',
  CODE_ANALYSIS = 'code_analysis',
  PERSONALIZED_RECOMMENDATION = 'personalized_recommendation',
  ERROR_DIAGNOSIS = 'error_diagnosis',
  SIMULATION = 'simulation'
}

// 错误类型枚举
export enum AIErrorType {
  NETWORK_ERROR = 'network_error',
  SERVICE_UNAVAILABLE = 'service_unavailable',
  INVALID_INPUT = 'invalid_input',
  TIMEOUT = 'timeout',
  RATE_LIMIT = 'rate_limit',
  UNKNOWN = 'unknown'
}

// AI响应配置接口
export interface AIResponseConfig {
  maxRetries?: number;
  retryDelay?: number;
  timeout?: number;
  showLoadingToast?: boolean;
  showSuccessToast?: boolean;
  showErrorToast?: boolean;
  customErrorMessage?: string;
}

// AI响应结果接口
export interface AIResponseResult<T> {
  success: boolean;
  data?: T;
  error?: {
    type: AIErrorType;
    message: string;
    details?: any;
  };
  retryCount?: number;
  responseTime?: number;
}

// 默认配置
const DEFAULT_CONFIG: Required<AIResponseConfig> = {
  maxRetries: 2,
  retryDelay: 1000,
  timeout: 30000,
  showLoadingToast: false,
  showSuccessToast: false,
  showErrorToast: true,
  customErrorMessage: ''
};

// 服务类型到错误消息的映射
const ERROR_MESSAGES: Record<AIServiceType, Record<AIErrorType, string>> = {
  [AIServiceType.CHAT]: {
    [AIErrorType.NETWORK_ERROR]: '网络连接失败，请检查网络状态',
    [AIErrorType.SERVICE_UNAVAILABLE]: 'AI聊天服务暂时不可用，请稍后再试',
    [AIErrorType.INVALID_INPUT]: '输入内容格式不正确，请重新输入',
    [AIErrorType.TIMEOUT]: '响应超时，请重新发送消息',
    [AIErrorType.RATE_LIMIT]: '请求过于频繁，请稍后再试',
    [AIErrorType.UNKNOWN]: '聊天服务出现未知错误，请重试'
  },
  [AIServiceType.CODE_ANALYSIS]: {
    [AIErrorType.NETWORK_ERROR]: '代码分析服务连接失败',
    [AIErrorType.SERVICE_UNAVAILABLE]: '代码分析服务暂时不可用',
    [AIErrorType.INVALID_INPUT]: '代码格式不正确，请检查后重新提交',
    [AIErrorType.TIMEOUT]: '代码分析超时，请稍后重试',
    [AIErrorType.RATE_LIMIT]: '分析请求过多，请稍后再试',
    [AIErrorType.UNKNOWN]: '代码分析出现错误，请重试'
  },
  [AIServiceType.PERSONALIZED_RECOMMENDATION]: {
    [AIErrorType.NETWORK_ERROR]: '个性化推荐服务连接失败',
    [AIErrorType.SERVICE_UNAVAILABLE]: '推荐服务暂时不可用',
    [AIErrorType.INVALID_INPUT]: '用户数据不完整，无法生成推荐',
    [AIErrorType.TIMEOUT]: '推荐生成超时，请重新获取',
    [AIErrorType.RATE_LIMIT]: '推荐请求过于频繁，请稍后再试',
    [AIErrorType.UNKNOWN]: '推荐服务出现错误，请重试'
  },
  [AIServiceType.ERROR_DIAGNOSIS]: {
    [AIErrorType.NETWORK_ERROR]: '错误诊断服务连接失败',
    [AIErrorType.SERVICE_UNAVAILABLE]: '诊断服务暂时不可用',
    [AIErrorType.INVALID_INPUT]: '代码内容无效，无法进行诊断',
    [AIErrorType.TIMEOUT]: '错误诊断超时，请重新诊断',
    [AIErrorType.RATE_LIMIT]: '诊断请求过多，请稍后再试',
    [AIErrorType.UNKNOWN]: '诊断过程出现错误，请重试'
  },
  [AIServiceType.SIMULATION]: {
    [AIErrorType.NETWORK_ERROR]: '仿真服务连接失败',
    [AIErrorType.SERVICE_UNAVAILABLE]: '仿真服务暂时不可用',
    [AIErrorType.INVALID_INPUT]: '代码无法执行仿真，请检查语法',
    [AIErrorType.TIMEOUT]: '仿真执行超时，请重新运行',
    [AIErrorType.RATE_LIMIT]: '仿真请求过多，请稍后再试',
    [AIErrorType.UNKNOWN]: '仿真过程出现错误，请重试'
  }
};

/**
 * 检测错误类型
 */
function detectErrorType(error: any): AIErrorType {
  if (!error) return AIErrorType.UNKNOWN;
  
  const errorMessage = error.message?.toLowerCase() || error.toString().toLowerCase();
  
  if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
    return AIErrorType.NETWORK_ERROR;
  }
  
  if (errorMessage.includes('timeout')) {
    return AIErrorType.TIMEOUT;
  }
  
  if (errorMessage.includes('rate limit') || errorMessage.includes('too many')) {
    return AIErrorType.RATE_LIMIT;
  }
  
  if (errorMessage.includes('invalid') || errorMessage.includes('bad request')) {
    return AIErrorType.INVALID_INPUT;
  }
  
  if (error.status >= 500 && error.status < 600) {
    return AIErrorType.SERVICE_UNAVAILABLE;
  }
  
  return AIErrorType.UNKNOWN;
}

/**
 * 延迟执行
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * AI响应处理器类
 */
export class AIResponseHandler {
  private serviceType: AIServiceType;
  private config: Required<AIResponseConfig>;

  constructor(serviceType: AIServiceType, config: AIResponseConfig = {}) {
    this.serviceType = serviceType;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * 执行AI服务调用
   */
  async execute<T>(
    serviceCall: () => Promise<T>,
    onStart?: () => void,
    onProgress?: (retryCount: number) => void
  ): Promise<AIResponseResult<T>> {
    const startTime = Date.now();
    let lastError: any;
    
    // 显示加载提示
    if (this.config.showLoadingToast) {
      toast.loading('AI正在处理您的请求...', { id: 'ai-loading' });
    }
    
    // 调用开始回调
    onStart?.();

    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      try {
        // 设置超时控制
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Request timeout')), this.config.timeout);
        });

        // 执行服务调用
        const result = await Promise.race([
          serviceCall(),
          timeoutPromise
        ]);

        const responseTime = Date.now() - startTime;

        // 成功响应处理
        if (this.config.showLoadingToast) {
          toast.dismiss('ai-loading');
        }
        
        if (this.config.showSuccessToast) {
          toast.success('AI处理完成！');
        }

        return {
          success: true,
          data: result,
          retryCount: attempt,
          responseTime
        };

      } catch (error) {
        lastError = error;
        const errorType = detectErrorType(error);
        
        // 如果不是最后一次尝试，进行重试
        if (attempt < this.config.maxRetries) {
          onProgress?.(attempt + 1);
          
          // 根据错误类型决定是否重试
          if (errorType === AIErrorType.INVALID_INPUT) {
            break; // 输入错误不需要重试
          }
          
          // 等待重试延迟
          await delay(this.config.retryDelay * (attempt + 1));
          continue;
        }
      }
    }

    // 所有重试失败后的错误处理
    const errorType = detectErrorType(lastError);
    const errorMessage = this.config.customErrorMessage || 
      ERROR_MESSAGES[this.serviceType][errorType];

    const responseTime = Date.now() - startTime;

    // 隐藏加载提示
    if (this.config.showLoadingToast) {
      toast.dismiss('ai-loading');
    }

    // 显示错误提示
    if (this.config.showErrorToast) {
      toast.error(errorMessage);
    }

    return {
      success: false,
      error: {
        type: errorType,
        message: errorMessage,
        details: lastError
      },
      retryCount: this.config.maxRetries,
      responseTime
    };
  }

  /**
   * 更新配置
   */
  updateConfig(newConfig: Partial<AIResponseConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

/**
 * 创建AI响应处理器的便捷函数
 */
export function createAIHandler(
  serviceType: AIServiceType, 
  config?: AIResponseConfig
): AIResponseHandler {
  return new AIResponseHandler(serviceType, config);
}

/**
 * 预定义的处理器实例
 */
export const aiHandlers = {
  chat: createAIHandler(AIServiceType.CHAT, {
    maxRetries: 2,
    showLoadingToast: false,
    showSuccessToast: false
  }),
  
  codeAnalysis: createAIHandler(AIServiceType.CODE_ANALYSIS, {
    maxRetries: 1,
    timeout: 45000,
    showLoadingToast: true,
    showSuccessToast: true
  }),
  
  personalizedRecommendation: createAIHandler(AIServiceType.PERSONALIZED_RECOMMENDATION, {
    maxRetries: 2,
    timeout: 30000,
    showLoadingToast: true
  }),
  
  errorDiagnosis: createAIHandler(AIServiceType.ERROR_DIAGNOSIS, {
    maxRetries: 1,
    timeout: 30000,
    showSuccessToast: true
  }),
  
  simulation: createAIHandler(AIServiceType.SIMULATION, {
    maxRetries: 1,
    timeout: 20000,
    showSuccessToast: true
  })
};