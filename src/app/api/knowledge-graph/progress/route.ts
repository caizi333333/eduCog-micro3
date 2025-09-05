import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

interface UserProgressData {
  userId: string;
  nodeId: string;
  pathId?: string;
  progress: number; // 0-100
  timeSpent: number; // minutes
  lastAccessed: string;
  completed: boolean;
  mastery: number; // 0-100
}

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const nodeId = searchParams.get('nodeId');
    const pathId = searchParams.get('pathId');
    const userId = decoded.userId;

    // 获取特定节点的进度
    if (nodeId) {
      const mockProgress = {
        userId,
        nodeId,
        progress: 75,
        timeSpent: 45,
        lastAccessed: new Date().toISOString(),
        completed: false,
        mastery: 68,
        achievements: ['first-attempt', 'quick-learner'],
        nextRecommendations: ['related-node-1', 'related-node-2']
      };

      return NextResponse.json({
        success: true,
        data: mockProgress
      });
    }

    // 获取特定路径的进度
    if (pathId) {
      const mockPathProgress = {
        userId,
        pathId,
        overallProgress: 45,
        completedNodes: ['basic-concepts', '8051-architecture'],
        currentNode: 'programming-basics',
        totalTimeSpent: 180,
        estimatedTimeRemaining: 120,
        nodeProgress: [
          { nodeId: 'basic-concepts', progress: 100, mastery: 85, completed: true },
          { nodeId: '8051-architecture', progress: 100, mastery: 78, completed: true },
          { nodeId: 'programming-basics', progress: 35, mastery: 42, completed: false }
        ],
        achievements: ['path-starter', 'consistent-learner'],
        milestones: [
          { name: '基础概念掌握', completed: true, date: '2024-01-15' },
          { name: '架构理解', completed: true, date: '2024-01-18' },
          { name: '编程入门', completed: false, date: null }
        ]
      };

      return NextResponse.json({
        success: true,
        data: mockPathProgress
      });
    }

    // 获取用户整体进度概览
    const mockOverallProgress = {
      userId,
      totalNodesAccessed: 15,
      totalNodesCompleted: 8,
      totalTimeSpent: 420,
      averageMastery: 72,
      activePaths: [
        { pathId: 'beginner-path', progress: 45, title: '初学者路径' },
        { pathId: 'intermediate-path', progress: 12, title: '进阶路径' }
      ],
      recentActivity: [
        { nodeId: 'programming-basics', action: 'started', timestamp: '2024-01-20T10:30:00Z' },
        { nodeId: '8051-architecture', action: 'completed', timestamp: '2024-01-18T15:45:00Z' }
      ],
      achievements: ['first-steps', 'dedicated-learner', 'problem-solver'],
      streakDays: 7,
      level: 3,
      experiencePoints: 1250
    };

    return NextResponse.json({
      success: true,
      data: mockOverallProgress
    });

  } catch (error) {
    console.error('User progress API error:', error);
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

    const progressData: UserProgressData = await request.json();
    progressData.userId = decoded.userId;

    // 验证必需字段
    if (!progressData.nodeId || progressData.progress === undefined) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields'
      }, { status: 400 });
    }

    // 验证进度值范围
    if (progressData.progress < 0 || progressData.progress > 100) {
      return NextResponse.json({
        success: false,
        error: 'Progress must be between 0 and 100'
      }, { status: 400 });
    }

    // 检查是否解锁新成就
    const achievements = [];
    if (progressData.progress >= 100) {
      achievements.push('node-completed');
    }
    if (progressData.timeSpent && progressData.timeSpent <= 30) {
      achievements.push('quick-learner');
    }

    // 这里应该将进度数据保存到数据库
    // 暂时返回成功响应
    const responseData: any = {
      ...progressData,
      lastAccessed: new Date().toISOString(),
      completed: progressData.progress >= 100
    };

    if (achievements.length > 0) {
      responseData.newAchievements = achievements;
    }

    return NextResponse.json({
      success: true,
      message: 'Progress updated successfully',
      data: responseData
    });

  } catch (error) {
    console.error('User progress POST API error:', error);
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

    const progressData: UserProgressData = await request.json();
    progressData.userId = decoded.userId;

    // 验证必需字段
    if (!progressData.nodeId) {
      return NextResponse.json({
        success: false,
        error: 'Node ID is required'
      }, { status: 400 });
    }

    // 这里应该更新数据库中的进度数据
    // 暂时返回成功响应
    return NextResponse.json({
      success: true,
      message: 'Progress updated successfully',
      data: {
        ...progressData,
        lastAccessed: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('User progress PUT API error:', error);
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

    const decoded = await verifyToken(token);
    if (!decoded) {
      return NextResponse.json({
        success: false,
        error: 'Invalid token'
      }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const nodeId = searchParams.get('nodeId');
    const pathId = searchParams.get('pathId');

    if (!nodeId && !pathId) {
      return NextResponse.json({
        success: false,
        error: 'Node ID or Path ID is required'
      }, { status: 400 });
    }

    // 这里应该从数据库删除进度记录
    // 暂时返回成功响应
    return NextResponse.json({
      success: true,
      message: 'Progress record deleted successfully'
    });

  } catch (error) {
    console.error('User progress DELETE API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}