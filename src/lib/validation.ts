import { z } from 'zod';

// 用户认证相关的验证schemas
export const loginSchema = z.object({
  emailOrUsername: z.string()
    .min(1, '邮箱或用户名不能为空')
    .max(255, '邮箱或用户名过长')
    .refine(
      (val) => val.includes('@') ? z.string().email().safeParse(val).success : val.length >= 3,
      '请输入有效的邮箱地址或用户名(至少3个字符)'
    ),
  password: z.string()
    .min(6, '密码至少6个字符')
    .max(128, '密码不能超过128个字符')
    .regex(/^[^\s]+$/, '密码不能包含空格')
});

export const registerSchema = z.object({
  email: z.string()
    .email('请输入有效的邮箱地址')
    .max(255, '邮箱地址过长'),
  username: z.string()
    .min(3, '用户名至少3个字符')
    .max(50, '用户名不能超过50个字符')
    .regex(/^[a-zA-Z0-9_-]+$/, '用户名只能包含字母、数字、下划线和连字符'),
  password: z.string()
    .min(6, '密码至少6个字符')
    .max(128, '密码不能超过128个字符')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]+$/, '密码必须包含大小写字母和数字'),
  name: z.string()
    .min(1, '姓名不能为空')
    .max(100, '姓名不能超过100个字符')
    .regex(/^[\u4e00-\u9fa5a-zA-Z\s]+$/, '姓名只能包含中文、英文和空格'),
  role: z.enum(['STUDENT', 'TEACHER']).optional()
});

// 用户资料更新验证
export const profileUpdateSchema = z.object({
  name: z.string()
    .min(1, '姓名不能为空')
    .max(100, '姓名不能超过100个字符')
    .regex(/^[\u4e00-\u9fa5a-zA-Z\s]+$/, '姓名只能包含中文、英文和空格')
    .optional(),
  avatar: z.string()
    .url('头像必须是有效的URL地址')
    .optional(),
  studentId: z.string()
    .max(50, '学号不能超过50个字符')
    .optional(),
  class: z.string()
    .max(50, '班级不能超过50个字符')
    .optional(),
  grade: z.string()
    .max(50, '年级不能超过50个字符')
    .optional(),
  major: z.string()
    .max(100, '专业不能超过100个字符')
    .optional()
});

// 测验提交验证
export const quizSubmissionSchema = z.object({
  answers: z.array(z.object({
    questionId: z.string()
      .uuid('问题ID格式不正确'),
    selectedOption: z.number()
      .int('选项必须是整数')
      .min(0, '选项索引不能为负数')
      .max(10, '选项索引过大')
  })).min(1, '至少需要回答一个问题'),
  timeSpent: z.number()
    .int('花费时间必须是整数')
    .min(1, '花费时间至少1秒')
    .max(7200, '花费时间不能超过2小时')
});

// 实验保存验证
export const experimentSaveSchema = z.object({
  experimentId: z.string()
    .min(1, '实验ID不能为空')
    .max(100, '实验ID过长'),
  code: z.string()
    .min(1, '代码不能为空')
    .max(50000, '代码过长'),
  results: z.object({
    success: z.boolean(),
    output: z.string().max(10000, '输出结果过长'),
    errors: z.array(z.string().max(1000, '错误信息过长')).optional()
  }).optional()
});

// 成就解锁验证
export const achievementUnlockSchema = z.object({
  achievementId: z.string()
    .min(1, '成就ID不能为空')
    .max(100, '成就ID过长'),
  name: z.string()
    .min(1, '成就名称不能为空')
    .max(200, '成就名称过长'),
  description: z.string()
    .min(1, '成就描述不能为空')
    .max(500, '成就描述过长'),
  icon: z.string()
    .max(10, '图标不能超过10个字符'),
  category: z.string()
    .min(1, '成就分类不能为空')
    .max(50, '成就分类过长'),
  progress: z.number()
    .int('进度必须是整数')
    .min(0, '进度不能为负数')
    .max(100, '进度不能超过100%')
    .optional()
});

// 通用ID验证
export const idSchema = z.string()
  .uuid('ID格式不正确');

// 分页参数验证
export const paginationSchema = z.object({
  page: z.number()
    .int('页码必须是整数')
    .min(1, '页码至少为1')
    .max(1000, '页码不能超过1000'),
  limit: z.number()
    .int('限制数量必须是整数')
    .min(1, '限制数量至少为1')
    .max(100, '限制数量不能超过100')
});

// 安全的错误消息处理
export function getSafeErrorMessage(error: unknown, defaultMessage: string = '操作失败'): string {
  if (error instanceof z.ZodError) {
    return error.errors.map(e => e.message).join(', ');
  }
  
  if (error instanceof Error) {
    // 只在开发环境返回详细错误信息
    if (process.env.NODE_ENV === 'development') {
      return error.message;
    }
  }
  
  return defaultMessage;
}

// 输入清理函数
export function sanitizeInput(input: unknown): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  return input
    .replace(/[<>]/g, '') // 移除潜在的HTML标签
    .replace(/javascript:/gi, '') // 移除JavaScript协议
    .replace(/on\w+=/gi, '') // 移除事件处理器
    .trim()
    .slice(0, 1000); // 限制长度
}

// JSON解析安全包装器
export async function parseAndValidate<T>(
  request: Request, 
  schema: z.ZodSchema<T>
): Promise<{ success: true; data: T } | { success: false; error: string }> {
  try {
    const rawData = await request.json();
    const validatedData = schema.parse(rawData);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        error: error.errors.map(e => e.message).join(', ')
      };
    }
    
    return { 
      success: false, 
      error: '请求格式不正确'
    };
  }
}

// 类型导出
export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;
export type ProfileUpdateData = z.infer<typeof profileUpdateSchema>;
export type QuizSubmissionData = z.infer<typeof quizSubmissionSchema>;
export type ExperimentSaveData = z.infer<typeof experimentSaveSchema>;
export type AchievementUnlockData = z.infer<typeof achievementUnlockSchema>;