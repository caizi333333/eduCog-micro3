
'use client'

import { useRef, useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
// Task 005: Lazy load the heavy knowledge graph component
import { LazyKnowledgeGraphComponent } from "@/lib/lazy-components";
import { RotateCcw } from "lucide-react";

// Import the ref type directly for type safety
import type { KnowledgeGraphRef } from "./graph-component";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LearningModuleWithProgress } from "@/components/LearningModuleWithProgress";

const chapterToNodeMapping: Record<string, string[]> = {
  'ch1': ['mcu', 'cpu', 'memory', 'io', 'timers', 'interrupts', 'uart'],
  'ch2': ['memory', 'harvard', 'program_mem', 'data_mem', 'internal_ram', 'sfr', 'register_banks', 'bit_addr_ram', 'general_ram'],
  'ch3': ['io', 'p0', 'p1', 'p2', 'p3'],
  'ch4': ['assembly', 'addressing_modes', 'immediate_addr', 'direct_addr', 'register_addr', 'indirect_addr'],
  'ch5': ['timers', 'tmod', 'tcon', 'timer_mode1', 'timer_mode2'],
  'ch6': ['interrupts', 'ie', 'ip', 'isr', 'int_sources', 'ext_int0', 'timer0_int', 'ext_int1', 'timer1_int', 'p3'],
  'ch7': ['led_scan', 'io', 'timers'],
  'ch8': ['adc_app', 'io'],
  'ch9': ['uart', 'scon', 'sbuf', 'timers', 'timer_mode2'],
};

const chapters = [
    { value: 'ch1', label: '第 1 章：绪论' },
    { value: 'ch2', label: '第 2 章：8051 单片机结构' },
    { value: 'ch3', label: '第 3 章：8051 指令系统与寻址方式' },
    { value: 'ch4', label: '第 4 章：I/O 端口编程' },
    { value: 'ch5', label: '第 5 章：定时器/计数器应用' },
    { value: 'ch6', label: '第 6 章：中断系统设计' },
    { value: 'ch7', label: '第 7 章：显示技术与数码管应用' },
    { value: 'ch8', label: '第 8 章：模数转换与数据采集' },
    { value: 'ch9', label: '第 9 章：串行通信与网络接口' },
];


function KnowledgeGraphContent() {
  const graphRef = useRef<KnowledgeGraphRef>(null);
  const searchParams = useSearchParams();
  const chapterFromQuery = searchParams?.get('chapter');
  const nodeFromQuery = searchParams?.get('node');

  const [selectedChapter, setSelectedChapter] = useState('');
  const [highlightNode, setHighlightNode] = useState<string | null>(null);

  const nodeToChapterMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const chapterKey in chapterToNodeMapping) {
      const chapterNumber = chapterKey.replace('ch', '');
      for (const nodeId of chapterToNodeMapping[chapterKey] || []) {
        // Assign the first chapter found for a given node as its primary chapter.
        if (!map[nodeId]) {
          map[nodeId] = chapterNumber;
        }
      }
    }
    return map;
  }, []);

  useEffect(() => {
    // Sync state with URL. Chapter selection takes precedence.
    if (chapterFromQuery) {
        setSelectedChapter(chapterFromQuery);
        setHighlightNode(null);
    } else if (nodeFromQuery) {
        setHighlightNode(nodeFromQuery);
        setSelectedChapter('');
    } else {
        // No params, clear everything
        setSelectedChapter('');
        setHighlightNode(null);
    }
  }, [chapterFromQuery, nodeFromQuery]);

  const handleReset = () => {
    graphRef.current?.reset();
    setSelectedChapter('');
    setHighlightNode(null);
  };
  
  const handleChapterSelect = (chapter: string) => {
    setSelectedChapter(chapter);
    setHighlightNode(null); // Clear single node highlight when chapter is selected
  };

  const filterHighlightIds = useMemo(() => {
    if (!selectedChapter || !chapterToNodeMapping[selectedChapter]) {
        return null;
    }
    return new Set(chapterToNodeMapping[selectedChapter]);
  }, [selectedChapter]);

  // Reset graph when chapter selection changes
  useEffect(() => {
    if (selectedChapter && chapterToNodeMapping[selectedChapter]) {
      graphRef.current?.reset();
    }
  }, [selectedChapter]);

  const initialNode = filterHighlightIds ? null : highlightNode;

  return (
    <LearningModuleWithProgress
      moduleId="knowledge-graph"
      chapterId={selectedChapter || highlightNode || 'explore'}
      className="w-full"
    >
      <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-4 justify-end items-center">
        <Select value={selectedChapter} onValueChange={handleChapterSelect}>
          <SelectTrigger className="w-auto min-w-[220px]">
            <SelectValue placeholder="按章节筛选..." />
          </SelectTrigger>
          <SelectContent>
            {chapters.map((chapter) => (
                <SelectItem key={chapter.value} value={chapter.value}>
                    {chapter.label}
                </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="secondary" onClick={handleReset}>
          <RotateCcw className="mr-2 h-4 w-4"/>
          重置视图
        </Button>
      </div>
      <Card className="flex-1 w-full">
        <CardHeader>
          <CardTitle>知识图谱</CardTitle>
        </CardHeader>
        <CardContent className="h-[75vh] p-0">
          <div className="w-full h-full rounded-b-lg border-t bg-card-foreground/[.02] overflow-auto">
            <div className="w-[1250px] h-[1000px] relative">
              <LazyKnowledgeGraphComponent 
                ref={graphRef} 
                filterHighlightIds={filterHighlightIds} 
                initialSelectedNodeId={initialNode} 
                nodeToChapterMap={nodeToChapterMap} 
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    </LearningModuleWithProgress>
  );
}

export default function KnowledgeGraphPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap gap-4 justify-end items-center">
          <div className="w-[220px] h-10 bg-muted animate-pulse rounded-md" />
          <div className="w-24 h-10 bg-muted animate-pulse rounded-md" />
        </div>
        <Card className="flex-1 w-full">
          <CardHeader>
            <CardTitle>知识图谱</CardTitle>
          </CardHeader>
          <CardContent className="h-[75vh] p-0">
            <div className="w-full h-full rounded-b-lg border-t bg-card-foreground/[.02] overflow-auto">
              <div className="w-[1250px] h-[1000px] relative flex items-center justify-center">
                <div className="text-muted-foreground">加载中...</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    }>
      <KnowledgeGraphContent />
    </Suspense>
  );
}

    