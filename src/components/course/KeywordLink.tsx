'use client';

import Link from "next/link";

import { KeywordLinkProps } from "@/types/components";
import { cn } from "@/lib/utils";

/**
 * KeywordLink component for knowledge graph navigation
 * Task 002: Main Page Component Refactoring - Helper component
 */
export function KeywordLink({ nodeId, children, className }: KeywordLinkProps) {
  return (
    <Link 
      href={`/knowledge-graph?node=${nodeId}`} 
      className={cn("text-primary hover:underline font-semibold", className)}
    >
      {children}
    </Link>
  );
}