/**
 * 用户行为追踪API接口
 * 处理用户交互事件的批量提交和存储
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  TrackBehaviorRequest,
  TrackBehaviorResponse,
  UserInteractionEvent,
  BehaviorTrackingRecord
} from '@/lib/learning-progress-v2/types';

// API路由最大执行时间
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // 验证用户身份
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, message: '未授权访问', processedCount: 0 },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyToken(token);
    
    if (!payload?.userId) {
      return NextResponse.json(
        { success: false, message: '无效的令牌', processedCount: 0 },
        { status: 401 }
      );
    }

    // 解析请求数据
    const requestData: TrackBehaviorRequest = await request.json();
    const { sessionId, events, sessionMetadata } = requestData;

    // 验证请求数据
    if (!sessionId || !Array.isArray(events)) {
      return NextResponse.json(
        { success: false, message: '无效的请求数据', processedCount: 0 },
        { status: 400 }
      );
    }

    // 限制单次提交的事件数量
    if (events.length > 100) {
      return NextResponse.json(
        { success: false, message: '单次提交事件过多', processedCount: 0 },
        { status: 400 }
      );
    }

    // 验证事件数据格式
    const validEvents = events.filter(event => {
      return event.type && 
             event.timestamp && 
             typeof event.timestamp === 'number' &&
             event.timestamp > 0;
    });

    if (validEvents.length === 0) {
      return NextResponse.json(
        { success: true, message: '无有效事件数据', processedCount: 0, sessionStatus: 'active' as const },
        { status: 200 }
      );
    }

    // 批量创建行为追踪记录
    const behaviorRecords: Omit<BehaviorTrackingRecord, 'id'>[] = validEvents.map(event => ({
      userId: payload.userId,
      sessionId,
      chapterId: undefined, // chapterId should be provided separately if needed
      eventType: event.type,
      eventData: JSON.stringify({
        ...event,
        sessionMetadata: sessionMetadata || null
      }),
      timestamp: event.timestamp,
      processingStatus: 'pending' as const,
      createdAt: Date.now()
    }));

    // 使用事务批量插入
    const insertedRecords = await prisma.$transaction(async (tx) => {
      const records = [];
      
      // 分批插入，每批最多20条记录
      const batchSize = 20;
      for (let i = 0; i < behaviorRecords.length; i += batchSize) {
        const batch = behaviorRecords.slice(i, i + batchSize);
        
        for (const record of batch) {
          const inserted = await tx.userBehaviorTracking.create({
            data: {
              id: `behavior_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              userId: record.userId,
              sessionId: record.sessionId,
              chapterId: record.chapterId,
              eventType: record.eventType,
              eventData: record.eventData,
              timestamp: record.timestamp,
              processingStatus: record.processingStatus,
              createdAt: new Date(record.createdAt)
            }
          });
          records.push(inserted);
        }
      }
      
      return records;
    });

    // 异步处理行为数据分析（不阻塞响应）
    processBehaviorDataAsync(payload.userId, sessionId, validEvents).catch(error => {
      console.error('异步处理行为数据失败:', error);
    });

    // 判断会话状态
    const sessionStatus = isSessionComplete(validEvents) ? 'completed' : 'active';

    const executionTime = Date.now() - startTime;
    
    const response: TrackBehaviorResponse = {
      success: true,
      message: `成功记录 ${insertedRecords.length} 个行为事件`,
      processedCount: insertedRecords.length,
      sessionStatus
    };

    // 添加性能指标
    return NextResponse.json(response, {
      status: 200,
      headers: {
        'X-Processing-Time': executionTime.toString(),
        'X-Events-Processed': insertedRecords.length.toString()
      }
    });

  } catch (error) {
    console.error('行为追踪API错误:', error);
    
    const executionTime = Date.now() - startTime;
    
    return NextResponse.json(
      {
        success: false,
        message: '服务器内部错误',
        processedCount: 0,
        error: error instanceof Error ? error.message : '未知错误'
      },
      { 
        status: 500,
        headers: {
          'X-Processing-Time': executionTime.toString()
        }
      }
    );
  }
}

/**
 * 异步处理行为数据分析
 */
async function processBehaviorDataAsync(
  userId: string,
  sessionId: string,
  events: UserInteractionEvent[]
): Promise<void> {
  try {
    // 分析用户行为模式
    const behaviorAnalysis = analyzeBehaviorPatterns(events);
    
    // 更新用户行为统计
    await updateUserBehaviorStats(userId, behaviorAnalysis);
    
    // 检测异常行为
    const anomalies = detectAnomalies(events);
    if (anomalies.length > 0) {
      await logBehaviorAnomalies(userId, sessionId, anomalies);
    }
    
    // 更新处理状态
    await prisma.userBehaviorTracking.updateMany({
      where: {
        userId,
        sessionId,
        processingStatus: 'pending'
      },
      data: {
        processingStatus: 'processed'
      }
    });

  } catch (error) {
    console.error('异步行为数据处理失败:', error);
    
    // 标记为处理失败
    await prisma.userBehaviorTracking.updateMany({
      where: {
        userId,
        sessionId,
        processingStatus: 'pending'
      },
      data: {
        processingStatus: 'error'
      }
    }).catch(console.error);
  }
}

/**
 * 分析行为模式
 */
function analyzeBehaviorPatterns(events: UserInteractionEvent[]): {
  totalInteractions: number;
  interactionTypes: Record<string, number>;
  averageInterval: number;
  focusPeriods: number;
  activeTimeRatio: number;
} {
  const interactionTypes: Record<string, number> = {};
  let totalInterval = 0;
  let focusPeriods = 0;
  let focusStart: number | null = null;
  let totalFocusTime = 0;

  events.forEach((event, index) => {
    // 统计交互类型
    interactionTypes[event.type] = (interactionTypes[event.type] || 0) + 1;
    
    // 计算交互间隔
    if (index > 0) {
      totalInterval += event.timestamp - events[index - 1].timestamp;
    }
    
    // 分析专注时间段
    if (event.type === 'focus') {
      focusStart = event.timestamp;
    } else if (event.type === 'blur' && focusStart) {
      totalFocusTime += event.timestamp - focusStart;
      focusPeriods++;
      focusStart = null;
    }
  });

  const totalTime = events.length > 1 ? events[events.length - 1].timestamp - events[0].timestamp : 0;
  const activeTimeRatio = totalTime > 0 ? totalFocusTime / totalTime : 0;

  return {
    totalInteractions: events.length,
    interactionTypes,
    averageInterval: events.length > 1 ? totalInterval / (events.length - 1) : 0,
    focusPeriods,
    activeTimeRatio
  };
}

/**
 * 更新用户行为统计
 */
async function updateUserBehaviorStats(userId: string, analysis: any): Promise<void> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        // 这里可以更新一些行为统计字段
        // 需要先在User模型中添加相应字段
      }
    });
  } catch (error) {
    console.error('更新用户行为统计失败:', error);
  }
}

/**
 * 检测异常行为
 */
function detectAnomalies(events: UserInteractionEvent[]): Array<{
  type: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  events: UserInteractionEvent[];
}> {
  const anomalies = [];

  // 检测异常快速点击
  const clickEvents = events.filter(e => e.type === 'click');
  if (clickEvents.length > 0) {
    const rapidClicks = [];
    for (let i = 1; i < clickEvents.length; i++) {
      const interval = clickEvents[i].timestamp - clickEvents[i - 1].timestamp;
      if (interval < 100) { // 100ms内的连续点击
        rapidClicks.push(clickEvents[i - 1], clickEvents[i]);
      }
    }
    
    if (rapidClicks.length > 10) {
      anomalies.push({
        type: 'rapid_clicking',
        description: '检测到异常快速点击行为',
        severity: 'medium' as const,
        events: rapidClicks
      });
    }
  }

  // 检测长时间无交互
  let maxIdleTime = 0;
  for (let i = 1; i < events.length; i++) {
    const idleTime = events[i].timestamp - events[i - 1].timestamp;
    maxIdleTime = Math.max(maxIdleTime, idleTime);
  }
  
  if (maxIdleTime > 300000) { // 5分钟无交互
    anomalies.push({
      type: 'long_idle',
      description: '检测到长时间无交互',
      severity: 'low' as const,
      events: []
    });
  }

  return anomalies;
}

/**
 * 记录行为异常
 */
async function logBehaviorAnomalies(
  userId: string,
  sessionId: string,
  anomalies: Array<{ type: string; description: string; severity: string }>
): Promise<void> {
  try {
    // 这里可以将异常记录到专门的异常日志表
    console.log(`用户 ${userId} 会话 ${sessionId} 检测到行为异常:`, anomalies);
  } catch (error) {
    console.error('记录行为异常失败:', error);
  }
}

/**
 * 判断会话是否完成
 */
function isSessionComplete(events: UserInteractionEvent[]): boolean {
  // 查找会话结束标志
  return events.some(event => 
    event.elementId === 'session_end' || 
    event.metadata?.action === 'session_end'
  );
}