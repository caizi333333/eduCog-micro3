'use client';

import { Card, CardContent } from "@/components/ui/card";
import { EnrichmentCardProps } from "@/types/components";
import { cn } from "@/lib/utils";

/**
 * EnrichmentCard component for enhanced content display
 * Task 002: Main Page Component Refactoring - Helper component
 */
export function EnrichmentCard({ icon, title, children, className }: EnrichmentCardProps) {
  return (
    <div className={cn("mt-8", className)}>
      <h3 className="text-xl font-semibold text-primary border-l-4 border-primary pl-3 mb-4 flex items-center gap-3">
        {icon}
        {title}
      </h3>
      <Card className="bg-secondary/50">
        <CardContent className="pt-6 text-sm text-foreground/80 space-y-2">
          {children}
        </CardContent>
      </Card>
    </div>
  );
}