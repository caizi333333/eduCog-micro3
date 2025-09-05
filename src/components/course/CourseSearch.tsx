'use client';

import { Search } from "lucide-react";
import { useState, useEffect } from "react";

import { Input } from "@/components/ui/input";
import { CourseSearchProps } from "@/types/components";
import { cn } from "@/lib/utils";


/**
 * CourseSearch component with debounced search functionality
 * Task 002: Main Page Component Refactoring
 */
export function CourseSearch({ 
  searchQuery, 
  onSearchChange, 
  placeholder = "仅搜索章节标题...",
  className,
  debounceMs = 300
}: CourseSearchProps) {
  const [localQuery, setLocalQuery] = useState(searchQuery);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localQuery !== searchQuery) {
        onSearchChange(localQuery);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [localQuery, searchQuery, onSearchChange, debounceMs]);

  // Sync external changes
  useEffect(() => {
    if (searchQuery !== localQuery) {
      setLocalQuery(searchQuery);
    }
  }, [searchQuery, localQuery]);

  return (
    <div className={cn("flex flex-wrap gap-4 justify-end items-center", className)}>
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder={placeholder}
          className="pl-9"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
        />
      </div>
    </div>
  );
}