import { NextRequest, NextResponse } from 'next/server';
import { register } from '@/lib/auth';
import { parseAndValidate, registerSchema, getSafeErrorMessage } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    // 安全地解析和验证请求体
    const validation = await parseAndValidate(request, registerSchema);
    
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }
    
    // 注册用户
    const result = await register(validation.data);

    // 设置cookie
    const response = NextResponse.json({
      success: true,
      user: result.user,
      accessToken: result.accessToken,
      firstLoginAchievement: result.firstLoginAchievement
    }, { status: 201 });

    // 在测试环境中，cookies可能未定义
    if (response.cookies && response.cookies.set) {
      response.cookies.set('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60 // 30天
      });
    }

    return response;
  } catch (error: unknown) {
    console.error('注册错误:', error);
    
    // 数据库连接错误
    if (error instanceof Error && error.message.includes('Database connection failed')) {
      return NextResponse.json(
        { error: '服务器暂时不可用，请稍后重试' },
        { status: 503 }
      );
    }
    
    // 使用安全的错误消息处理
    const safeMessage = getSafeErrorMessage(error, '注册失败，请检查输入信息');
    
    return NextResponse.json(
      { error: safeMessage },
      { status: 400 }
    );
  }
}