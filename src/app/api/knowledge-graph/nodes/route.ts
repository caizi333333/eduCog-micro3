import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

interface KnowledgeNodeData {
  id: string;
  title: string;
  type: 'concept' | 'skill' | 'project' | 'theory' | 'practice';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  description: string;
  prerequisites: string[];
  connections: string[];
  learningTime: number;
  tags: string[];
  resources: {
    videos: number;
    exercises: number;
    projects: number;
    documents: number;
  };
  position: { x: number; y: number };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const nodeId = searchParams.get('id');
    const userId = searchParams.get('userId');

    // 获取单个节点详情
    if (nodeId) {
      // 这里应该从数据库获取，暂时返回模拟数据
      const mockNode = {
        id: nodeId,
        title: '节点标题',
        type: 'concept',
        difficulty: 'beginner',
        description: '节点描述',
        prerequisites: [],
        connections: [],
        learningTime: 60,
        completionRate: 85,
        popularity: 90,
        tags: ['标签1', '标签2'],
        resources: { videos: 5, exercises: 10, projects: 2, documents: 8 },
        position: { x: 100, y: 100 },
        mastery: userId ? 75 : 0
      };

      return NextResponse.json({
        success: true,
        data: mockNode
      });
    }

    // 获取所有节点
    return NextResponse.json({
      success: true,
      data: [] // 这里应该从数据库获取所有节点
    });

  } catch (error) {
    console.error('Knowledge graph nodes API error:', error);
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

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({
        success: false,
        error: 'Invalid token'
      }, { status: 401 });
    }

    const nodeData: KnowledgeNodeData = await request.json();

    // 验证必需字段
    if (!nodeData.id || !nodeData.title || !nodeData.type) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields'
      }, { status: 400 });
    }

    // 这里应该将节点数据保存到数据库
    // 暂时返回成功响应
    return NextResponse.json({
      success: true,
      message: 'Node created successfully',
      data: nodeData
    });

  } catch (error) {
    console.error('Knowledge graph nodes POST API error:', error);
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

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({
        success: false,
        error: 'Invalid token'
      }, { status: 401 });
    }

    const nodeData: KnowledgeNodeData = await request.json();

    // 验证必需字段
    if (!nodeData.id) {
      return NextResponse.json({
        success: false,
        error: 'Node ID is required'
      }, { status: 400 });
    }

    // 这里应该更新数据库中的节点数据
    // 暂时返回成功响应
    return NextResponse.json({
      success: true,
      message: 'Node updated successfully',
      data: nodeData
    });

  } catch (error) {
    console.error('Knowledge graph nodes PUT API error:', error);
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
    const nodeId = searchParams.get('id');

    if (!nodeId) {
      return NextResponse.json({
        success: false,
        error: 'Node ID is required'
      }, { status: 400 });
    }

    // 这里应该从数据库删除节点
    // 暂时返回成功响应
    return NextResponse.json({
      success: true,
      message: 'Node deleted successfully'
    });

  } catch (error) {
    console.error('Knowledge graph nodes DELETE API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}