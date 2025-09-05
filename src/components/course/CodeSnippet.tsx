'use client';

import { useState } from 'react';
import { Copy, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CodeSnippetProps } from "@/types/components";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

/**
 * CodeSnippet component with copy functionality
 * Task 002: Main Page Component Refactoring
 */
export function CodeSnippet({ 
  code, 
  language = "text", 
  title,
  showCopyButton = true,
  className,
  onCopy
}: CodeSnippetProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      
      // Custom callback
      onCopy?.(code);
      
      // Toast notification
      toast({
        title: "已复制",
        description: "代码已成功复制到剪贴板。",
      });

      // Reset copied state after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
      toast({
        variant: "destructive",
        title: "复制失败",
        description: "无法将代码复制到剪贴板。",
      });
    }
  };

  return (
    <div className={cn("rounded-lg bg-background/50 my-6", className)}>
      {(title || showCopyButton) && (
        <div className="flex items-center justify-between px-4 py-2 border-b">
          {title && (
            <h3 className="text-sm font-semibold text-primary">{title}</h3>
          )}
          {showCopyButton && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-8 w-8 p-0"
              title={copied ? "已复制" : "复制代码"}
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      )}
      
      <div className="p-4">
        <pre className="text-sm text-foreground/80 font-mono leading-relaxed whitespace-pre-wrap break-words">
          <code className={`language-${language}`}>{code}</code>
        </pre>
      </div>
    </div>
  );
}