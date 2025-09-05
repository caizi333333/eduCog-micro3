import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

interface LearningPathData {
  id: string;
  title: string;
  description: string;
  nodes: string[];
  estimatedTime: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
  isPublic: boolean;
  createdBy?: string;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pathId = searchParams.get('id');
    // const userId = searchParams.get('userId'); // Currently not used
    const difficulty = searchParams.get('difficulty');

    // 获取单个学习路径详情
    if (pathId) {
      const mockPath = {
        id: pathId,
        title: '初学者路径',
        description: '适合零基础学习者的完整学习路径',
        nodes: ['basic-concepts', '8051-architecture', 'programming-basics'],
        estimatedTime: 255,
        difficulty: 'beginner',
        completionRate: 85,
        enrolledUsers: 1250,
        rating: 4.6,
        tags: ['入门', '基础', '完整'],
        isPublic: true,
        createdBy: 'system'
      };

      return NextResponse.json({
        success: true,
        data: mockPath
      });
    }

    // 获取学习路径列表
    const mockPaths = [
      {
        id: 'beginner-path',
        title: '初学者路径',
        description: '适合零基础学习者的完整学习路径',
        nodes: ['basic-concepts', '8051-architecture', 'programming-basics'],
        estimatedTime: 255,
        difficulty: 'beginner',
        completionRate: 85,
        enrolledUsers: 1250,
        rating: 4.6,
        tags: ['入门', '基础', '完整'],
        isPublic: true
      },
      {
        id: 'intermediate-path',
        title: '进阶路径',
        description: '适合有一定基础的学习者',
        nodes: ['io-ports', 'interrupts', 'timers', 'serial-communication'],
        estimatedTime: 420,
        difficulty: 'intermediate',
        completionRate: 72,
        enrolledUsers: 890,
        rating: 4.4,
        tags: ['进阶', '实践', '项目'],
        isPublic: true
      },
      {
        id: 'advanced-path',
        title: '高级路径',
        description: '适合高级学习者的挑战性路径',
        nodes: ['sensor-interface', 'smart-home-project', 'industrial-control'],
        estimatedTime: 600,
        difficulty: 'advanced',
        completionRate: 58,
        enrolledUsers: 456,
        rating: 4.7,
        tags: ['高级', '项目', '实战'],
        isPublic: true
      }
    ];

    // 根据难度筛选
    let filteredPaths = mockPaths;
    if (difficulty) {
      filteredPaths = mockPaths.filter(path => path.difficulty === difficulty);
    }

    return NextResponse.json({
      success: true,
      data: filteredPaths
    });

  } catch (error) {
    console.error('Learning paths API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized'
      }, { status: 401 });
    }

    const decoded = await verifyToken(token);
    if (!decoded) {
      return NextResponse.json({
        success: false,
        error: 'Invalid token'
      }, { status: 401 });
    }

    const pathData: LearningPathData = await request.json();

    // 验证必需字段
    if (!pathData.id || !pathData.title || !pathData.nodes || pathData.nodes.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields'
      }, { status: 400 });
    }

    // 添加创建者信息
    pathData.createdBy = decoded.userId;

    // 这里应该将路径数据保存到数据库
    // 暂时返回成功响应
    return NextResponse.json({
      success: true,
      message: 'Learning path created successfully',
      data: pathData
    });

  } catch (error) {
    console.error('Learning paths POST API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized'
      }, { status: 401 });
    }

    const decoded = await verifyToken(token);
    if (!decoded) {
      return NextResponse.json({
        success: false,
        error: 'Invalid token'
      }, { status: 401 });
    }

    const pathData: LearningPathData = await request.json();

    // 验证必需字段
    if (!pathData.id) {
      return NextResponse.json({
        success: false,
        error: 'Path ID is required'
      }, { status: 400 });
    }

    // 这里应该更新数据库中的路径数据
    // 暂时返回成功响应
    return NextResponse.json({
      success: true,
      message: 'Learning path updated successfully',
      data: pathData
    });

  } catch (error) {
    console.error('Learning paths PUT API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized'
      }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({
        success: false,
        error: 'Invalid token'
      }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const pathId = searchParams.get('id');

    if (!pathId) {
      return NextResponse.json({
        success: false,
        error: 'Path ID is required'
      }, { status: 400 });
    }

    // 这里应该从数据库删除路径
    // 暂时返回成功响应
    return NextResponse.json({
      success: true,
      message: 'Learning path deleted successfully'
    });

  } catch (error) {
    console.error('Learning paths DELETE API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}