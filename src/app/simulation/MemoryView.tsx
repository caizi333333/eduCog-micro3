'use client';

import React, { memo, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface MemoryViewProps {
  memoryData: number[]; // Array of 256 bytes for RAM
  sp: number; // Stack Pointer
  updatedAddress: number | null;
}

export const MemoryView = memo(({ memoryData, sp, updatedAddress }: MemoryViewProps) => {
  const renderMemoryCells = useMemo(() => () => {
    const rows = [];
    for (let i = 0; i < 8; i++) { // Display only the first 128 bytes (00H-7FH)
      const cells = [];
      for (let j = 0; j < 16; j++) {
        const address = i * 16 + j;
        const value = memoryData[address] ?? 0;
        const isSp = address === sp;
        const isUpdated = address === updatedAddress;

        cells.push(
          <div
            key={j}
            className={cn(
              'w-10 h-8 flex items-center justify-center text-xs font-mono rounded',
              isSp && 'bg-blue-500/30 border-2 border-blue-600 text-blue-100',
              isUpdated && 'bg-amber-500/50 animate-pulse',
              !isSp && !isUpdated && 'bg-secondary/30'
            )}
            title={`地址: 0x${address.toString(16).toUpperCase().padStart(2, '0')}`}
          >
            {value.toString(16).toUpperCase().padStart(2, '0')}
          </div>
        );
      }
      rows.push(<div key={i} className="flex gap-1">{cells}</div>);
    }
    return rows;
  }, [memoryData, sp, updatedAddress]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>内存监视器 (RAM: 00H-7FH)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2">
          <div className="flex flex-col gap-1 text-xs font-mono text-muted-foreground/70">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-8 flex items-center">{`${(i * 16).toString(16).toUpperCase().padStart(2, '0')}`}</div>
            ))}
          </div>
          <div className="flex-grow space-y-1">
            {renderMemoryCells()}
          </div>
        </div>
        <div className="mt-4 flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-blue-500/30 border-2 border-blue-600"></div>
                <span>堆栈指针 (SP)</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-amber-500/50"></div>
                <span>最近更新</span>
            </div>
        </div>
      </CardContent>
    </Card>
  );
});

MemoryView.displayName = 'MemoryView';