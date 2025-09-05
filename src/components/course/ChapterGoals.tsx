'use client';

import { GraduationCap, Wrench, Brain } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChapterGoalsProps } from "@/types/components";
import { cn } from "@/lib/utils";

/**
 * ChapterGoals component for displaying learning objectives
 * Task 002: Main Page Component Refactoring - Extracted from main page
 */
export function ChapterGoals({ goals, className }: ChapterGoalsProps) {
  return (
    <div className={cn("mb-6 space-y-4", className)}>
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="bg-secondary/50">
          <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
            <GraduationCap className="w-6 h-6 text-primary" />
            <CardTitle className="text-base">知识点目标</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              {goals.knowledge.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        
        <Card className="bg-secondary/50">
          <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
            <Wrench className="w-5 h-5 text-primary" />
            <CardTitle className="text-base">技能目标</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              {goals.skills.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      
      <Card className="bg-primary/10 border-primary/20">
        <CardHeader className="flex-row items-center gap-3 space-y-0">
          <Brain className="w-5 h-5 text-primary" />
          <CardTitle className="text-base text-primary">思政融合点</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-foreground/90 pb-4">
          {goals.ideology}
        </CardContent>
      </Card>
    </div>
  );
}