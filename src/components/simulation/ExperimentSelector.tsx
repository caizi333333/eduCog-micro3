import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronRight, Target, Lightbulb, Cpu, CheckCircle, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { experiments, type ExperimentConfig } from '@/lib/experiment-config';

interface ExperimentSelectorProps {
  selectedExperiment: string | null;
  onExperimentSelect: (experimentId: string) => void;
  onLoadExperiment: (experimentId: string) => void;
  selectedDifficulty: string;
  onDifficultyChange: (difficulty: string) => void;
  experimentStatus: Record<string, any>;
  className?: string;
}

const ExperimentSelector: React.FC<ExperimentSelectorProps> = ({
  selectedExperiment,
  onExperimentSelect,
  onLoadExperiment,
  selectedDifficulty,
  onDifficultyChange,
  experimentStatus,
  className
}) => {
  const [openCategories, setOpenCategories] = React.useState<Record<string, boolean>>({});

  // 难度映射：前端选择值 -> 后端配置值
  const difficultyMapping: Record<string, string> = {
    'beginner': 'basic',
    'intermediate': 'intermediate', 
    'advanced': 'advanced'
  };

  const filteredExperiments = experiments.filter(exp => {
    if (selectedDifficulty === 'all') return true;
    const mappedDifficulty = difficultyMapping[selectedDifficulty] || selectedDifficulty;
    return exp.difficulty === mappedDifficulty;
  });

  const experimentsByCategory = filteredExperiments.reduce((acc, exp) => {
    if (!acc[exp.category]) {
      acc[exp.category] = [];
    }
    acc[exp.category].push(exp);
    return acc;
  }, {} as Record<string, ExperimentConfig[]>);

  const toggleCategory = (category: string) => {
    setOpenCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const getExperimentStatusBadge = (experimentId: string) => {
    const status = experimentStatus[experimentId];
    if (!status) return null;
    
    if (status.completed) {
      return <Badge variant="default" className="text-xs bg-green-100 text-green-700">已完成</Badge>;
    } else if (status.inProgress) {
      return <Badge variant="secondary" className="text-xs">进行中</Badge>;
    }
    return null;
  };

  return (
    <Card className={cn("h-full overflow-hidden", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Target className="w-4 h-4" />
          实验选择
        </CardTitle>
        
        {/* 难度筛选 */}
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">难度筛选</div>
          <Select value={selectedDifficulty} onValueChange={onDifficultyChange}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部难度</SelectItem>
              <SelectItem value="beginner">初级</SelectItem>
              <SelectItem value="intermediate">中级</SelectItem>
              <SelectItem value="advanced">高级</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 实验选择下拉菜单 */}
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">快速选择</div>
          <Select value={selectedExperiment || ''} onValueChange={onExperimentSelect}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="选择实验..." />
            </SelectTrigger>
            <SelectContent>
              {filteredExperiments.map(exp => (
                <SelectItem key={exp.id} value={exp.id}>
                  <div className="flex items-center gap-2">
                    <span>{exp.title}</span>
                    {getExperimentStatusBadge(exp.id)}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="p-0 h-[calc(100%-12rem)]">
        <ScrollArea className="h-full px-4">
          <div className="space-y-3 pb-4">
            {Object.entries(experimentsByCategory).map(([category, categoryExperiments]) => (
              <Collapsible 
                key={category} 
                open={openCategories[category] ?? true}
                onOpenChange={() => toggleCategory(category)}
              >
                <CollapsibleTrigger className="flex items-center gap-2 w-full text-left p-2 hover:bg-muted/50 rounded-md transition-colors">
                  {openCategories[category] ? (
                    <ChevronDown className="w-3 h-3" />
                  ) : (
                    <ChevronRight className="w-3 h-3" />
                  )}
                  <span className="text-sm font-medium">{category}</span>
                  <Badge variant="outline" className="text-xs ml-auto">
                    {categoryExperiments.length}
                  </Badge>
                </CollapsibleTrigger>
                
                <CollapsibleContent className="space-y-2 mt-2">
                  {categoryExperiments.map(exp => (
                    <ExperimentCard
                      key={exp.id}
                      experiment={exp}
                      isSelected={selectedExperiment === exp.id}
                      onSelect={() => onExperimentSelect(exp.id)}
                      onLoad={() => onLoadExperiment(exp.id)}
                      status={experimentStatus[exp.id]}
                    />
                  ))}
                </CollapsibleContent>
              </Collapsible>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

interface ExperimentCardProps {
  experiment: ExperimentConfig;
  isSelected: boolean;
  onSelect: () => void;
  onLoad: () => void;
  status?: any;
}

const ExperimentCard: React.FC<ExperimentCardProps> = ({
  experiment,
  isSelected,
  onSelect,
  onLoad,
  status
}) => {
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'basic': return 'bg-green-100 text-green-700';
      case 'intermediate': return 'bg-yellow-100 text-yellow-700';
      case 'advanced': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusBadge = () => {
    if (!status) return null;
    
    if (status.completed) {
      return <Badge variant="default" className="text-xs bg-green-100 text-green-700">已完成</Badge>;
    } else if (status.inProgress) {
      return <Badge variant="secondary" className="text-xs">进行中</Badge>;
    }
    return null;
  };

  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all duration-200 hover:shadow-md",
        isSelected && "ring-2 ring-blue-500 bg-blue-50"
      )}
      onClick={onSelect}
    >
      <CardContent className="p-3">
        <div className="space-y-2">
          {/* 标题和状态 */}
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-medium leading-tight">{experiment.title}</h4>
            <div className="flex flex-col gap-1">
              {getStatusBadge()}
              <Badge 
                variant="outline" 
                className={cn("text-xs", getDifficultyColor(experiment.difficulty))}
              >
                {experiment.difficulty === 'basic' ? '初级' : 
                 experiment.difficulty === 'intermediate' ? '中级' : '高级'}
              </Badge>
            </div>
          </div>

          {/* 描述 */}
          <p className="text-xs text-muted-foreground line-clamp-2">
            {experiment.objectives?.[0] || '暂无描述'}
          </p>

          {/* 目标 */}
          {experiment.objectives && experiment.objectives.length > 0 && (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Target className="w-3 h-3" />
                实验目标
              </div>
              <ul className="space-y-0.5">
                {experiment.objectives.slice(0, 2).map((obj, idx) => (
                  <li key={idx} className="text-xs flex items-start gap-1">
                    <ChevronRight className="w-3 h-3 mt-0.5 text-muted-foreground flex-shrink-0" />
                    <span className="line-clamp-1">{obj}</span>
                  </li>
                ))}
                {experiment.objectives.length > 2 && (
                  <li className="text-xs text-muted-foreground">+{experiment.objectives.length - 2} 更多...</li>
                )}
              </ul>
            </div>
          )}

          {/* 知识点 */}
          {experiment.knowledgePoints && experiment.knowledgePoints.length > 0 && (
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Lightbulb className="w-3 h-3" />
                知识点
              </div>
              <div className="flex flex-wrap gap-1">
                {experiment.knowledgePoints.slice(0, 3).map((point, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs">
                    {point}
                  </Badge>
                ))}
                {experiment.knowledgePoints.length > 3 && (
                  <Badge variant="outline" className="text-xs">+{experiment.knowledgePoints.length - 3}</Badge>
                )}
              </div>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex gap-2 pt-2">
            <Button 
              size="sm" 
              variant={isSelected ? "default" : "outline"}
              className="flex-1 h-7 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                onLoad();
              }}
            >
              <Play className="w-3 h-3 mr-1" />
              加载实验
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ExperimentSelector;