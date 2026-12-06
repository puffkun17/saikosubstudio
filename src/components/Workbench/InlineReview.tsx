'use client';

import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { EASE_OUT, MOTION_S } from '@/core/motion';
import type { MergeReviewItem } from '@/utils/timeline/alignmentDiff';
import type { LineKind, SubRow } from '@/utils/subtitleCore';
import {
  STRUCTURE_KIND_LABEL,
  SUSPECT_CATEGORY_OPTIONS,
  guessSuspectCategory,
} from '@/core/workbenchReview';

type InlineReviewProps = {
  item: MergeReviewItem;
  row: SubRow;
  checked: boolean;
  onMarkReviewed: () => void;
  onConfirmCategory: (kind: Exclude<LineKind, 'credit'>) => void;
  onIgnore: () => void;
  onEdit?: () => void;
};

export const InlineReview: React.FC<InlineReviewProps> = ({
  item,
  row,
  checked,
  onMarkReviewed,
  onConfirmCategory,
  onIgnore,
  onEdit,
}) => {
  const reduce = useReducedMotion();
  const isSuspect = item.category === 'other-suspect';
  const guessed = guessSuspectCategory(row);
  const [picked, setPicked] = useState<Exclude<LineKind, 'credit'>>(guessed);

  if (checked) return null;

  const kindLabel = STRUCTURE_KIND_LABEL[item.category] || item.category;
  const isWatch = !isSuspect && item.severity === 'watch';
  const groupCount = item.rowIndexes.length;
  const groupSpanLabel = groupCount > 1
    ? `#${Math.min(...item.rowIndexes)}–#${Math.max(...item.rowIndexes)} · 共 ${groupCount} 行`
    : null;
  const pickedLabel = SUSPECT_CATEGORY_OPTIONS.find((o) => o.kind === picked)?.label ?? '';

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
      className={`wb-inline${isWatch ? ' wb-inline--watch' : ''}`}
      data-testid={isSuspect ? 'inline-review-suspect' : 'inline-review-structure'}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="wb-inline__sheet">
        <div className="wb-inline__copy">
          {isSuspect ? (
            <>
              <span className="wb-inline__k"><AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />类别待定</span>
              <p className="wb-inline__r">
                请选择归类，将决定「去音效 / 仅对白」导出是否保留。
                {item.reason ? `（${item.reason}）` : ''}
              </p>
            </>
          ) : (
            <>
              <span className="wb-inline__k">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                {isWatch ? `边界留意 · ${kindLabel}` : `结构差异 · ${kindLabel}`}
              </span>
              {groupSpanLabel ? (
                <span className="inline-flex items-center rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[var(--ink-muted)]">
                  {groupSpanLabel}
                </span>
              ) : null}
              <p className="wb-inline__r">{item.reason}</p>
            </>
          )}
        </div>
        <ReviewActions
          primary="核"
          primaryTitle={isSuspect ? `确认类别为${pickedLabel}并标为已核对` : '标为已核对'}
          onPrimary={isSuspect ? () => onConfirmCategory(picked) : onMarkReviewed}
          onEdit={onEdit}
          onSkip={onIgnore}
        />
        {isSuspect ? (
          <div className="wb-cats" role="radiogroup" aria-label="选择字幕类别">
            {SUSPECT_CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.kind}
                type="button"
                role="radio"
                aria-checked={picked === opt.kind}
                className={`wb-cat wb-focus-ring ${picked === opt.kind ? 'wb-sel' : ''}`}
                onClick={() => setPicked(opt.kind)}
              >
                {opt.label}
                {opt.kind === guessed ? <small>系统预测</small> : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
};

/**
 * 两条复核流共用同一槽：主按钮（已核对 / 确认「类别」）→ 修改 → 保留。
 * 次动作都是「保留现状并标为已核对」，不再用「忽略」。
 */
const ReviewActions = ({
  primary,
  primaryTitle,
  onPrimary,
  onEdit,
  onSkip,
}: {
  primary: string;
  primaryTitle: string;
  onPrimary: () => void;
  onEdit?: () => void;
  onSkip: () => void;
}) => (
  <div className="wb-inline__actions" role="group" aria-label="复核操作" data-inline-actions>
    <button type="button" className="ui-action ui-action--secondary" title={primaryTitle} aria-label={primaryTitle} onClick={onPrimary}>
      {primary}
    </button>
    {onEdit ? (
      <button type="button" className="ui-action ui-action--secondary" title="修改这行字幕" aria-label="修改" onClick={onEdit}>改</button>
    ) : null}
    <button type="button" className="ui-action ui-action--secondary" title="保留现状并标为已核对" aria-label="保留" onClick={onSkip}>
      留
    </button>
  </div>
);
