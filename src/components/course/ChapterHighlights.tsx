'use client';

import { Star, BrainCircuit, Siren, PenTool } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChapterHighlightsProps } from "@/types/components";
import { cn } from "@/lib/utils";

/**
 * ChapterHighlights component for key points and highlights
 * Task 002: Main Page Component Refactoring - Extracted from main page
 */
export function ChapterHighlights({ highlights, className }: ChapterHighlightsProps) {
  return (
    <div className={cn("my-8 space-y-4", className)}>
      <h3 className="text-xl font-semibold text-primary border-l-4 border-primary pl-3">
        核心知识点梳理
      </h3>
      
      <div className="grid md:grid-cols-2 gap-4">
        {highlights.keyPoints && (
          <Card className="bg-chart-1/10 border-chart-1/20">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <Star className="w-5 h-5 text-chart-1" />
              <CardTitle className="text-base text-chart-1">本章重点</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside text-sm text-foreground/80 space-y-1 pl-2">
                {highlights.keyPoints.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
        
        {highlights.difficultPoints && (
          <Card className="bg-chart-4/10 border-chart-4/20">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <BrainCircuit className="w-5 h-5 text-chart-4" />
              <CardTitle className="text-base text-chart-4">核心难点</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside text-sm text-foreground/80 space-y-1 pl-2">
                {highlights.difficultPoints.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
        
        {highlights.commonMistakes && (
          <Card className="bg-chart-5/10 border-chart-5/20">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <Siren className="w-5 h-5 text-chart-5" />
              <CardTitle className="text-base text-chart-5">常见易错点</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside text-sm text-foreground/80 space-y-1 pl-2">
                {highlights.commonMistakes.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
        
        {highlights.examPoints && (
          <Card className="bg-chart-2/10 border-chart-2/20">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <PenTool className="w-5 h-5 text-chart-2" />
              <CardTitle className="text-base text-chart-2">高频考点</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside text-sm text-foreground/80 space-y-1 pl-2">
                {highlights.examPoints.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}