'use client';

import React from 'react';
import { FileFormatGlyph, resolveFileFormat, type IconTone } from '@/components/ui/FileFormatIcon';
import type { DeskExt } from '@/core/deskGrouping';

/**
 * 桌面叠放组与文件统一图标：
 * - 单份：直接复用 Paper-Ink `FileFormatGlyph`（DESIGN.md §3）。
 * - 多份同源叠放：底层双纸角偏移衬底 + 顶层 `FileFormatGlyph` + 右下角等宽数量角标。
 */
export const DeskVolumeIcon: React.FC<{
  ext: DeskExt;
  count?: number;
  tone?: IconTone;
  className?: string;
}> = ({ ext, count = 1, tone = 'default', className = '' }) => {
  const format = resolveFileFormat(ext);

  if (count <= 1) {
    return (
      <span
        className={`desk-volume-icon relative inline-flex h-8 w-8 shrink-0 items-center justify-center ${className}`.trim()}
        aria-hidden="true"
      >
        <FileFormatGlyph format={format} size="lg" tone={tone} />
      </span>
    );
  }

  return (
    <span
      className={`desk-volume-icon is-stacked relative inline-flex h-9 w-9 shrink-0 items-center justify-center ${className}`.trim()}
      aria-hidden="true"
    >
      <span className="desk-volume-plate desk-volume-plate--back" />
      <span className="desk-volume-plate desk-volume-plate--mid" />
      <span className="relative z-10 block h-8 w-8">
        <FileFormatGlyph format={format} size="lg" tone={tone} />
      </span>
      <span className="desk-volume-count">×{count}</span>
    </span>
  );
};
