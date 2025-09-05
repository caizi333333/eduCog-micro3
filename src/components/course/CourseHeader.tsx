'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CourseHeaderProps } from "@/types/components";
import { cn } from "@/lib/utils";

/**
 * CourseHeader component for course introduction and header display
 * Task 002: Main Page Component Refactoring
 */
export function CourseHeader({ 
  title, 
  description, 
  className,
  children 
}: CourseHeaderProps) {
  return (
    <Card className={cn("mb-6", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && (
          <p className="text-muted-foreground">{description}</p>
        )}
      </CardHeader>
      {children && (
        <CardContent>
          {children}
        </CardContent>
      )}
    </Card>
  );
}