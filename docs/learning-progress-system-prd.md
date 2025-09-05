# 智能学习进度系统重构 PRD 文档

## 1. 项目背景与目标

### 1.1 当前问题分析
通过系统调研，发现现有学习进度系统存在以下关键问题：

**技术层面问题：**
- `useTrackProgress` Hook 过于庞大（914行），违反单一职责原则
- 进度计算逻辑分散，缺乏统一的算法框架
- 缺乏细粒度的用户行为追踪机制
- 时间跟踪不够精确，无法准确反映学习投入

**业务层面问题：**
- 进度计算过于简单，仅基于阅读进度和基础时长
- 缺乏对用户学习质量的深度分析
- 无法识别学习模式和习惯特征
- 缺少个性化的进度评估标准

### 1.2 项目目标
构建一个智能化、多维度、个性化的学习进度管理系统，实现：

1. **精确进度跟踪**：基于时间、点击、交互等多元素的综合进度评估
2. **学习质量分析**：深度挖掘学习行为，评估学习效果
3. **个性化算法**：根据用户特征调整进度计算权重
4. **实时反馈**：提供即时的学习建议和进度优化方案

## 2. 系统架构设计

### 2.1 整体架构
```
┌─────────────────────────────────────────────┐
│              用户界面层                        │
├─────────────────────────────────────────────┤
│            业务逻辑层                          │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐      │
│  │进度计算  │  │行为分析  │  │智能推荐  │      │
│  │引擎     │  │模块     │  │系统     │      │
│  └─────────┘  └─────────┘  └─────────┘      │
├─────────────────────────────────────────────┤
│            数据访问层                          │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐      │
│  │用户行为  │  │学习内容  │  │进度状态  │      │
│  │数据     │  │数据     │  │数据     │      │
│  └─────────┘  └─────────┘  └─────────┘      │
├─────────────────────────────────────────────┤
│            基础服务层                          │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐      │
│  │数据采集  │  │缓存管理  │  │事件总线  │      │
│  │服务     │  │服务     │  │服务     │      │
│  └─────────┘  └─────────┘  └─────────┘      │
└─────────────────────────────────────────────┘
```

### 2.2 核心模块设计

#### 2.2.1 数据采集模块 (DataCollectionService)
**功能职责：**
- 精确时间跟踪（页面停留时间、活跃时间）
- 用户交互捕获（点击、滚动、键盘输入）
- 学习行为记录（代码运行、测验提交、笔记创建）
- 系统状态监控（网络状态、设备信息）

**技术实现：**
```typescript
interface UserInteractionEvent {
  type: 'click' | 'scroll' | 'keypress' | 'focus' | 'blur';
  timestamp: number;
  elementId?: string;
  position?: { x: number; y: number };
  duration?: number;
  metadata?: Record<string, any>;
}

interface LearningSession {
  sessionId: string;
  userId: string;
  chapterId: string;
  startTime: number;
  endTime?: number;
  totalActiveTime: number;
  interactions: UserInteractionEvent[];
  learningActivities: LearningActivity[];
}
```

#### 2.2.2 进度计算引擎 (ProgressCalculationEngine)
**多维度评估模型：**

1. **时间维度权重 (35%)**
   - 实际学习时长（去除非活跃时间）
   - 学习频率和连续性
   - 时间分布合理性

2. **交互维度权重 (30%)**
   - 有效点击次数和质量
   - 代码编辑和运行频率
   - 测验参与度

3. **内容掌握维度权重 (25%)**
   - 章节完成度
   - 测验正确率
   - 知识点覆盖率

4. **学习质量维度权重 (10%)**
   - 笔记质量评估
   - 错误纠正能力
   - 学习路径优化度

**进度计算公式：**
```typescript
interface ProgressWeights {
  timeWeight: number;        // 时间维度权重
  interactionWeight: number; // 交互维度权重
  masteryWeight: number;     // 掌握维度权重
  qualityWeight: number;     // 质量维度权重
}

function calculateProgress(
  session: LearningSession,
  weights: ProgressWeights,
  userProfile: UserLearningProfile
): ProgressResult {
  const timeScore = calculateTimeScore(session);
  const interactionScore = calculateInteractionScore(session);
  const masteryScore = calculateMasteryScore(session);
  const qualityScore = calculateQualityScore(session);
  
  const rawScore = (
    timeScore * weights.timeWeight +
    interactionScore * weights.interactionWeight +
    masteryScore * weights.masteryWeight +
    qualityScore * weights.qualityWeight
  );
  
  // 根据用户画像调整
  const personalizedScore = applyPersonalization(rawScore, userProfile);
  
  return {
    overallProgress: personalizedScore,
    dimensionScores: {
      time: timeScore,
      interaction: interactionScore,
      mastery: masteryScore,
      quality: qualityScore
    },
    recommendations: generateRecommendations(session, personalizedScore)
  };
}
```

#### 2.2.3 行为分析模块 (BehaviorAnalysisModule)
**用户画像构建：**
```typescript
interface UserLearningProfile {
  learningSpeedd: 'slow' | 'medium' | 'fast';
  preferredLearningTime: 'morning' | 'afternoon' | 'evening' | 'night';
  interactionStyle: 'visual' | 'hands-on' | 'theoretical';
  attentionSpan: number; // 平均专注时长（分钟）
  strengthAreas: string[]; // 擅长领域
  weaknessAreas: string[]; // 薄弱环节
  learningConsistency: number; // 学习连续性评分 0-100
}
```

**行为模式识别：**
- 学习时间偏好分析
- 注意力集中度评估
- 学习节奏识别
- 困难点检测

#### 2.2.4 智能推荐系统 (IntelligentRecommendationSystem)
**推荐策略：**
1. **时间管理建议**
   - 最佳学习时段推荐
   - 休息时间优化
   - 学习强度调整

2. **内容路径优化**
   - 个性化学习顺序
   - 难度递进建议
   - 知识点关联推荐

3. **学习方法指导**
   - 基于行为数据的方法建议
   - 错误模式纠正
   - 学习效率提升方案

## 3. 数据模型设计

### 3.1 核心数据表结构

#### 3.1.1 用户行为跟踪表 (UserBehaviorTracking)
```sql
CREATE TABLE user_behavior_tracking (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  session_id VARCHAR(36) NOT NULL,
  chapter_id VARCHAR(100),
  event_type VARCHAR(50) NOT NULL,
  event_data JSON,
  timestamp BIGINT NOT NULL,
  processing_status ENUM('pending', 'processed') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_session (user_id, session_id),
  INDEX idx_timestamp (timestamp),
  INDEX idx_processing_status (processing_status)
);
```

#### 3.1.2 学习会话表 (LearningSession)
```sql
CREATE TABLE learning_sessions (
  session_id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  chapter_id VARCHAR(100),
  start_time BIGINT NOT NULL,
  end_time BIGINT,
  total_active_time INT DEFAULT 0, -- 秒
  total_interactions INT DEFAULT 0,
  progress_score DECIMAL(5,2) DEFAULT 0,
  quality_score DECIMAL(5,2) DEFAULT 0,
  session_data JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_chapter (user_id, chapter_id),
  INDEX idx_start_time (start_time)
);
```

#### 3.1.3 用户学习画像表 (UserLearningProfile)
```sql
CREATE TABLE user_learning_profiles (
  user_id VARCHAR(36) PRIMARY KEY,
  learning_speed ENUM('slow', 'medium', 'fast') DEFAULT 'medium',
  preferred_learning_time ENUM('morning', 'afternoon', 'evening', 'night'),
  interaction_style ENUM('visual', 'hands-on', 'theoretical'),
  average_attention_span INT, -- 分钟
  strength_areas JSON,
  weakness_areas JSON,
  learning_consistency_score DECIMAL(5,2) DEFAULT 0,
  profile_data JSON,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### 3.2 数据处理流程

#### 3.2.1 实时数据采集
```typescript
class RealTimeBehaviorTracker {
  private eventQueue: UserInteractionEvent[] = [];
  private flushInterval = 5000; // 5秒批量提交
  
  trackInteraction(event: UserInteractionEvent): void {
    this.eventQueue.push({
      ...event,
      timestamp: Date.now()
    });
    
    if (this.eventQueue.length >= 10) {
      this.flush();
    }
  }
  
  private async flush(): Promise<void> {
    if (this.eventQueue.length === 0) return;
    
    const events = [...this.eventQueue];
    this.eventQueue = [];
    
    await this.submitBehaviorData(events);
  }
}
```

#### 3.2.2 批量数据处理
```typescript
class BatchProgressCalculator {
  async processUserSessions(userId: string, timeRange: TimeRange): Promise<void> {
    const sessions = await this.getUserSessions(userId, timeRange);
    const userProfile = await this.getUserProfile(userId);
    
    for (const session of sessions) {
      const progressResult = await this.calculateSessionProgress(session, userProfile);
      await this.updateProgressData(session.sessionId, progressResult);
    }
    
    // 更新用户画像
    await this.updateUserProfile(userId, sessions);
  }
}
```

## 4. API 接口设计

### 4.1 行为跟踪接口
```typescript
// POST /api/learning-progress/track-behavior
interface TrackBehaviorRequest {
  sessionId: string;
  events: UserInteractionEvent[];
}

interface TrackBehaviorResponse {
  success: boolean;
  message: string;
  processedCount: number;
}
```

### 4.2 进度查询接口
```typescript
// GET /api/learning-progress/detailed
interface DetailedProgressRequest {
  userId: string;
  chapterId?: string;
  timeRange?: {
    start: number;
    end: number;
  };
}

interface DetailedProgressResponse {
  overallProgress: number;
  dimensionScores: {
    time: number;
    interaction: number;
    mastery: number;
    quality: number;
  };
  recentSessions: LearningSessionSummary[];
  recommendations: RecommendationItem[];
  learningInsights: LearningInsight[];
}
```

### 4.3 个性化配置接口
```typescript
// PUT /api/learning-progress/personalization
interface PersonalizationUpdateRequest {
  userId: string;
  preferences: {
    progressCalculationWeights?: ProgressWeights;
    difficultyPreference?: 'adaptive' | 'challenging' | 'comfortable';
    feedbackFrequency?: 'immediate' | 'periodic' | 'milestone';
  };
}
```

## 5. 前端集成方案

### 5.1 React Hook 重构
将现有的巨大Hook拆分为多个专门化Hook：

```typescript
// 主要进度管理Hook
export const useProgressManager = () => {
  const tracking = useBehaviorTracking();
  const calculation = useProgressCalculation();
  const recommendations = useRecommendations();
  
  return {
    currentProgress: calculation.progress,
    recommendations: recommendations.items,
    trackInteraction: tracking.track,
    updateProgress: calculation.update,
  };
};

// 行为跟踪Hook
export const useBehaviorTracking = () => {
  const [sessionId] = useState(() => generateSessionId());
  const tracker = useRef(new RealTimeBehaviorTracker());
  
  const track = useCallback((event: UserInteractionEvent) => {
    tracker.current.trackInteraction(event);
  }, []);
  
  return { track, sessionId };
};

// 进度计算Hook
export const useProgressCalculation = () => {
  const [progress, setProgress] = useState<ProgressResult | null>(null);
  
  const update = useCallback(async (sessionData: LearningSession) => {
    const result = await calculateProgress(sessionData);
    setProgress(result);
  }, []);
  
  return { progress, update };
};
```

### 5.2 用户界面优化
```tsx
interface ProgressDashboardProps {
  userId: string;
  chapterId?: string;
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({
  userId,
  chapterId
}) => {
  const { progress, recommendations } = useProgressManager();
  
  return (
    <div className="progress-dashboard">
      <ProgressOverview progress={progress} />
      <DimensionAnalysis scores={progress?.dimensionScores} />
      <RecommendationPanel items={recommendations} />
      <LearningInsights userId={userId} />
    </div>
  );
};
```

## 6. 实施计划

### Phase 1: 基础架构搭建 (1周)
- [ ] 设计并创建新的数据表结构
- [ ] 实现数据采集服务基础框架
- [ ] 搭建事件处理和存储机制

### Phase 2: 核心算法开发 (1.5周)
- [ ] 开发多维度进度计算引擎
- [ ] 实现用户行为分析算法
- [ ] 构建用户画像生成逻辑

### Phase 3: API接口开发 (1周)
- [ ] 实现行为跟踪API接口
- [ ] 开发进度查询和更新接口
- [ ] 构建个性化配置接口

### Phase 4: 前端集成改造 (1周)
- [ ] 重构现有Hook结构
- [ ] 开发新的进度展示组件
- [ ] 集成智能推荐界面

### Phase 5: 测试与优化 (0.5周)
- [ ] 单元测试和集成测试
- [ ] 性能优化和压力测试
- [ ] 用户体验测试和调优

## 7. 预期效果

### 7.1 技术层面改进
- **代码质量**：Hook代码行数减少60%以上，模块化程度显著提升
- **性能优化**：批量处理和缓存机制，响应速度提升50%
- **扩展性**：插件化架构支持快速功能扩展
- **维护性**：清晰的模块边界，降低维护成本

### 7.2 用户体验提升
- **进度准确性**：多维度评估，进度反映更准确和合理
- **个性化体验**：基于用户画像的个性化推荐
- **学习效果**：智能建议提升学习效率15-25%
- **参与度**：实时反馈机制提高用户粘性

### 7.3 业务价值创造
- **数据驱动**：丰富的学习行为数据支持教学优化
- **智能化程度**：AI驱动的学习分析和建议
- **竞争优势**：先进的学习进度管理成为产品差异化优势

## 8. 风险控制

### 8.1 技术风险
- **数据迁移风险**：制定详细的数据迁移计划和回滚方案
- **性能风险**：实时数据处理可能影响系统性能，需要优化和监控
- **兼容性风险**：确保新系统与现有功能的兼容性

### 8.2 业务风险
- **用户习惯**：新的进度展示可能需要用户适应期
- **数据隐私**：增强的行为跟踪需要符合隐私保护要求
- **算法偏差**：定期评估和调整算法避免不公平评估

### 8.3 缓解措施
- 分阶段上线，逐步替换旧系统
- 提供新旧系统对比和用户引导
- 建立完善的监控和告警机制
- 定期进行算法公平性评估和调优

---

## 总结

本PRD提出了一个全面的智能学习进度系统重构方案，通过多维度数据采集、智能算法分析和个性化推荐，彻底解决现有系统"太简单且不合理"的问题。新系统将为用户提供更准确、更智能、更个性化的学习进度管理体验，同时为平台积累宝贵的学习行为数据，支持未来的教学优化和产品创新。