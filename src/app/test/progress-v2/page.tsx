/**
 * 学习进度系统V2测试页面
 * 提供完整的进度系统测试环境
 */

import React from 'react';
import { ProgressSystemTestV2 } from '@/components/ProgressSystemTestV2';

export default function ProgressV2TestPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <ProgressSystemTestV2 
        userId="test-user-123"
        chapterId="chapter-basic-io"
        moduleId="module-8051-basics"
      />
    </div>
  );
}