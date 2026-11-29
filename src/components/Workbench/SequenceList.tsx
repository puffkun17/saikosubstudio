'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '@/store/useStudioStore';
import { isLyricText, isSubtitleCreditText } from '@/utils/subtitleCore';
import type { SubRow } from '@/utils/subtitleCore';
import { Check, ChevronDown, ChevronUp, Pencil, Redo2, Undo2, X } from 'lucide-react';
import { TimelineControls } from '@/components/Workbench/TimelineControls';
import { MARK_LABEL, InspectionMarkGlyph, type InspectionMarkKind } from '@/components/Workbench/inspectionMarks';
import { MarkerRail } from '@/components/Workbench/MarkerRail';
import { InlineReview } from '@/components/Workbench/InlineReview';
import type { WorkbenchListController } from '@/components/Workbench/workbenchFocus';
import { REVIEW_FOCUS_LABEL } from '@/core/workbenchReview';
import { isRowDimmed, lineProvenance, splitCueLines } from '@/core/workbenchAxis';

interface SequenceListProps {
  timelineDurationMs?: number;
  listController?: WorkbenchListController | null;
}

const LONG_PRESS_MS = 450;

const CueBlock: React.FC<{ text: string; struck?: boolean }> = ({ text, struck = false }) => {
  const { primary, secondary } = splitCueLines(text);
  return (
    <div className={struck ? 'wb-cue__was' : 'wb-cue__now'}>
      <div>{primary}</div>
      {secondary ? <div className="wb-cue__sub">{secondary}</div> : null}
    </div>
  );
};

/** 改前删除线 + 改后紧邻同一行高，不抬行、不留大空 */
const ProvenanceCue: React.FC<{ before: string; after: string }> = ({ before, after }) => {
  const b = splitCueLines(before);
  const a = splitCueLines(after);
  return (
    <>
      <div className="wb-cue__pair" title="改前 → 改后">
        <span className="wb-cue__was">{b.primary}</span>
        <span className="wb-cue__pair-sep" aria-hidden="true">→</span>
        <span className="wb-cue__now">{a.primary}</span>
      </div>
      {a.secondary ? <div className="wb-cue__sub">{a.secondary}</div> : null}
    </>
  );
};

export const SequenceList: React.FC<SequenceListProps> = ({ timelineDurationMs, listController = null }) => {
  const {
    processedSubs,
    previewIndex,
    setPreviewIndex,
    locateGroupIndexes,
    setLocateGroupIndexes,
    setJumpLineVal,
    showAllSubs,
    setShowAllSubs,
    editSubtitleText,
    undoSubtitleEdit,
    redoSubtitleEdit,
    canUndo,
    canRedo,
    editHistory,
    lyricPosition,
  } = useStudioStore(useShallow((state) => ({
    processedSubs: state.processedSubs,
    previewIndex: state.previewIndex,
    setPreviewIndex: state.setPreviewIndex,
    locateGroupIndexes: state.locateGroupIndexes,
    setLocateGroupIndexes: state.setLocateGroupIndexes,
    setJumpLineVal: state.setJumpLineVal,
    showAllSubs: state.showAllSubs,
    setShowAllSubs: state.setShowAllSubs,
    editSubtitleText: state.editSubtitleText,
    undoSubtitleEdit: state.undoSubtitleEdit,
    redoSubtitleEdit: state.redoSubtitleEdit,
    canUndo: state.editHistory.length > 0,
    canRedo: state.editFuture.length > 0,
    editHistory: state.editHistory,
    lyricPosition: state.customStyle.lyricPosition ?? 'top',
  })));
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftZh, setDraftZh] = useState('');
  const [draftSecondary, setDraftSecondary] = useState('');
  /** 仅在多选时有内容；单选直接跟随 previewIndex，避免 effect 内 setState。 */
  const [multiSelectedIndexes, setMultiSelectedIndexes] = useState<Set<number>>(() => new Set());
  const [selectionAnchor, setSelectionAnchor] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const prevIndexRef = useRef<number>(-1);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const [visibleRange, setVisibleRange] = useState({ first: 0, last: 20 });
  const reduceMotion = useSyncExternalStore(
    (onChange) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {};
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },
    () => (typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false),
    () => false,
  );

  const activeReview = listController?.activeItem?.reviewItem ?? null;
  const activeArrayIndexes = useMemo(
    () => new Set(listController?.activeItem?.arrayIndexes ?? []),
    [listController?.activeItem],
  );

  const selectedIndexes = (() => {
    if (multiSelectedIndexes.size > 1) return multiSelectedIndexes;
    if (locateGroupIndexes.length > 1) return new Set<number>(locateGroupIndexes);
    return new Set<number>([previewIndex]);
  })();

  const THRESHOLD = 500;
  const LIMIT = 100;

  useEffect(() => {
    if (previewIndex >= LIMIT && !showAllSubs) {
      setShowAllSubs(true);
    }
  }, [previewIndex, showAllSubs, setShowAllSubs]);

  useEffect(() => {
    if (processedSubs && processedSubs.length > 0) {
      if (prevIndexRef.current === -1 || prevIndexRef.current >= processedSubs.length) {
        prevIndexRef.current = previewIndex;
      }
    }

    if (previewIndex === prevIndexRef.current && showAllSubs && !listController?.highlightNonce) return;
    prevIndexRef.current = previewIndex;

    const timer = setTimeout(() => {
      const el = document.getElementById(`wb-row-${previewIndex}`);
      const container = listRef.current;
      if (el && container) {
        const containerRect = container.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const scrollTop = container.scrollTop + (elRect.top - containerRect.top) - (containerRect.height / 2) + (elRect.height / 2);
        const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth';
        container.scrollTo({ top: scrollTop, behavior });
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [previewIndex, showAllSubs, processedSubs, listController?.highlightNonce, reduceMotion]);

  useEffect(() => {
    const container = listRef.current;
    if (!container || !processedSubs?.length) return;

    const updateVisible = () => {
      const rows = container.querySelectorAll<HTMLElement>('[data-wb-row]');
      if (rows.length === 0) return;
      const top = container.scrollTop;
      const bottom = top + container.clientHeight;
      let first = 0;
      let last = rows.length - 1;
      for (let i = 0; i < rows.length; i += 1) {
        const el = rows[i];
        const elTop = el.offsetTop;
        const elBottom = elTop + el.offsetHeight;
        if (elBottom >= top) { first = Number(el.dataset.wbRow) || i; break; }
      }
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        const el = rows[i];
        const elTop = el.offsetTop;
        if (elTop <= bottom) { last = Number(el.dataset.wbRow) || i; break; }
      }
      setVisibleRange({ first, last });
    };

    updateVisible();
    container.addEventListener('scroll', updateVisible, { passive: true });
    return () => container.removeEventListener('scroll', updateVisible);
  }, [processedSubs, showAllSubs]);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const applyPreview = useCallback((rowIndex: number) => {
    setPreviewIndex(rowIndex);
    setJumpLineVal(String(rowIndex + 1));
  }, [setJumpLineVal, setPreviewIndex]);

  const handleRowSelect = useCallback((sub: SubRow, event: React.MouseEvent | React.KeyboardEvent) => {
    const idx = sub.index - 1;
    if (locateGroupIndexes.length > 0) setLocateGroupIndexes([]);
    const shift = 'shiftKey' in event && event.shiftKey;
    const toggle = ('metaKey' in event && event.metaKey)
      || ('ctrlKey' in event && event.ctrlKey)
      || ('altKey' in event && event.altKey);

    if (shift) {
      const anchor = selectionAnchor ?? previewIndex;
      const from = Math.min(anchor, idx);
      const to = Math.max(anchor, idx);
      const next = new Set<number>();
      for (let i = from; i <= to; i += 1) next.add(i);
      setMultiSelectedIndexes(next);
      if (selectionAnchor == null) setSelectionAnchor(previewIndex);
    } else if (toggle) {
      setMultiSelectedIndexes((prev) => {
        const base = prev.size > 0 ? prev : new Set<number>([previewIndex]);
        const next = new Set(base);
        if (next.has(idx)) next.delete(idx);
        else next.add(idx);
        if (next.size === 0) next.add(idx);
        return next;
      });
      setSelectionAnchor(idx);
    } else {
      setMultiSelectedIndexes(new Set());
      setSelectionAnchor(idx);
    }
    applyPreview(idx);
  }, [applyPreview, previewIndex, selectionAnchor, locateGroupIndexes, setLocateGroupIndexes]);

  const beginEditing = (sub: SubRow) => {
    const parts = sub.text.replace(/\\N/gi, '\n').split('\n');
    setDraftZh(parts[0] || '');
    setDraftSecondary(parts.slice(1).join('\n'));
    setEditingIndex(sub.index);
  };

  const cancelEditing = () => {
    setEditingIndex(null);
    setDraftZh('');
    setDraftSecondary('');
  };

  const commitEditing = () => {
    if (editingIndex === null || !processedSubs) return;
    const nextText = draftSecondary.trim().length > 0 ? `${draftZh}\n${draftSecondary}` : draftZh;
    editSubtitleText(editingIndex, nextText);
    cancelEditing();
  };

  const undoEdit = () => {
    undoSubtitleEdit();
    cancelEditing();
  };

  const redoEdit = () => {
    redoSubtitleEdit();
    cancelEditing();
  };

  useEffect(() => {
    const handleHistoryShortcut = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return;
      const target = event.target as HTMLElement | null;
      if (target?.matches('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      setEditingIndex(null);
      if (event.shiftKey) redoSubtitleEdit();
      else undoSubtitleEdit();
    };
    document.addEventListener('keydown', handleHistoryShortcut);
    return () => document.removeEventListener('keydown', handleHistoryShortcut);
  }, [redoSubtitleEdit, undoSubtitleEdit]);

  useEffect(() => () => clearLongPress(), [clearLongPress]);

  const total = processedSubs?.length ?? 0;
  const isOverlimit = total > THRESHOLD;

  const visibleSubs = processedSubs
    ? (isOverlimit
        ? (showAllSubs ? processedSubs : processedSubs.slice(0, LIMIT))
        : processedSubs)
    : [];

  const hasMore = isOverlimit && !showAllSubs && total > LIMIT;
  const canCollapse = isOverlimit && showAllSubs && total > LIMIT;

  const foldButton = canCollapse ? (
    <button
      type="button"
      onClick={() => setShowAllSubs(false)}
      className="ui-action ui-action--secondary"
      title="折叠回前 100 行"
    >
      <ChevronUp className="h-4 w-4" aria-hidden="true" />
      折叠显示
    </button>
  ) : null;

  const focusedIndexes = listController?.focusedIndexes ?? null;
  const focusActive = focusedIndexes != null;
  const highlightIndex = listController?.highlightArrayIndex ?? null;
  const highlightNonce = listController?.highlightNonce ?? 0;
  const historyButtons = (
    <div className="wb-edit-history" role="group" aria-label="字幕编辑记录">
      <button type="button" onClick={undoEdit} disabled={!canUndo} className="ui-action ui-action--secondary ui-action--icon" aria-label="撤销字幕文本修改" title="撤销字幕修改 (Ctrl+Z)">
        <Undo2 className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" onClick={redoEdit} disabled={!canRedo} className="ui-action ui-action--secondary ui-action--icon" aria-label="重做字幕文本修改" title="重做字幕修改 (Ctrl+Shift+Z)">
        <Redo2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div className="v4-panel flex flex-1 flex-col overflow-hidden">
      {total > 0 && (
        <div className="timeline-head flex flex-wrap items-center gap-2 border-b border-[var(--v4-line)] bg-[var(--v4-panel-muted)] p-[var(--ds-pad-card)]">
          <div className="min-w-0 flex-1">
            <TimelineControls
              timelineDurationMs={timelineDurationMs}
              focusChrome={focusedIndexes != null ? {
                active: true,
                marks: Array.from(focusedIndexes),
                label: listController?.focus === 'review'
                  ? '待核'
                  : (listController?.focus ? REVIEW_FOCUS_LABEL[listController.focus] : undefined),
                playheadDim: !focusedIndexes.has(previewIndex),
                pulse: highlightIndex != null && highlightNonce > 0
                  ? { row: highlightIndex, key: highlightNonce }
                  : null,
              } : undefined}
            />
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {focusActive ? (
              <button
                type="button"
                className="ui-action ui-action--secondary"
                onClick={listController?.onClearFocus}
                aria-label="清除筛选"
                title="清除筛选"
                data-testid="clear-focus"
              >
                清除
              </button>
            ) : null}
            {selectedIndexes.size > 1 ? (
              <span className="ui-meta-row tabular-nums">已选 {selectedIndexes.size}</span>
            ) : null}
            {hasMore && (
              <button
                type="button"
                onClick={() => setShowAllSubs(true)}
                className="ui-action ui-action--secondary"
                title={isOverlimit && !showAllSubs ? `当前只显示前 ${LIMIT} 行，拖动进度时会自动展开` : undefined}
              >
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                显示全部
              </button>
            )}
            {foldButton}
          </div>
        </div>
      )}

      <div
        className="wb-list-shell"
        data-focus-empty={focusedIndexes != null && focusedIndexes.size === 0 ? 'true' : undefined}
      >
      <div ref={listRef} className="wb-list-shell__scroll">
        {visibleSubs.length > 0 ? (
          <div className="flex flex-col relative">
            <div className="sticky top-0 z-20 hidden md:grid grid-cols-[3.75rem_minmax(7.75rem,auto)_minmax(0,1fr)_2rem] items-center gap-2 border-b border-[var(--v4-line)] bg-[var(--v4-canvas-raised)] px-4 py-1 text-xs font-semibold tracking-wide text-[var(--v4-text-muted)] select-none md:grid-cols-[4.25rem_minmax(9.5rem,auto)_minmax(0,1fr)_2.25rem] md:gap-3">
              <div className="pl-0.5">行号</div>
              <div>时间轴</div>
              <div>字幕内容</div>
              <div className="sr-only">编辑</div>
            </div>
            {visibleSubs.map((sub) => {
              const rowIndex = sub.index - 1;
              const isActive = previewIndex === rowIndex;
              const isSelected = selectedIndexes.has(rowIndex);
              const isDimmed = isRowDimmed(focusedIndexes, rowIndex);
              const isPassedMark = Boolean(listController?.passedArrayIndexes.has(rowIndex));
              const showInline = Boolean(
                activeReview
                && activeArrayIndexes.has(rowIndex)
                && rowIndex === (activeArrayIndexes.size ? Math.max(...Array.from(activeArrayIndexes)) : -1)
                && !listController?.checkedReviewIds.has(activeReview.id),
              );
              const inActiveGroup = activeArrayIndexes.has(rowIndex);
              const inActiveReviewGroup = Boolean(
                inActiveGroup
                && activeReview
                && !listController?.checkedReviewIds.has(activeReview.id),
              );
              const groupBorderClass = inActiveReviewGroup
                ? activeReview?.severity === 'watch'
                  ? 'border-l-[3px] border-l-[var(--state-warning)]'
                  : 'border-l-[3px] border-l-[var(--wb-cat-review)]'
                : '';
              const isSweep = highlightIndex === rowIndex && highlightNonce > 0;
              const enText = splitCueLines(sub.text).secondary;
              const isLyric = sub.type === 'lyrics' || sub.cueKind === 'lyrics' || isLyricText(sub.text);
              const isCredit = !isLyric && (
                sub.type === 'credit'
                || sub.cueKind === 'credit'
                || isSubtitleCreditText(sub.text)
              );
              const isExpandedDialogue = sub.alignment === 'expanded-dialogue';
              const isCoverageMerge = sub.alignment === 'coverage-merge';
              const isShiftedMatch = sub.alignment === 'shifted-match';
              const isSingleTrack = sub.provenance?.method === 'single-track' && !isExpandedDialogue && !isCoverageMerge && !isShiftedMatch;
              const isSoundCaption = !isLyric && !isCredit && sub.cueKind === 'sound_caption';
              const isScreenText = !isLyric && !isCredit && (
                sub.cueKind === 'screen_text' || sub.auxiliary?.category === 'screen_text'
              );
              const isAuxiliarySemantic = !isLyric && !isCredit && (
                sub.cueKind === 'narration'
                || sub.auxiliary?.category === 'semantic_sdh'
                || sub.auxiliary?.category === 'speech_context'
              );
              const lyricPosLabel = lyricPosition === 'bottom' ? '底部' : '顶部';
              const rowMarkKind: InspectionMarkKind | null = isCredit
                ? 'credit'
                : isLyric
                  ? 'lyrics'
                  : isSoundCaption
                    ? 'sound'
                    : isScreenText
                      ? 'screen'
                      : null;
              const alignmentBadge = isCoverageMerge
                ? { short: '覆', title: '时间覆盖合并' }
                : isExpandedDialogue
                  ? { short: '组', title: '对话组' }
                  : isShiftedMatch
                    ? { short: '移', title: '整体平移配对' }
                    : isSingleTrack
                      ? { short: '单', title: '单侧字轨' }
                      : null;
              const rowMarkTitle = rowMarkKind === 'lyrics'
                ? `${MARK_LABEL.lyrics} · ${lyricPosLabel}`
                : rowMarkKind
                  ? MARK_LABEL[rowMarkKind]
                  : isAuxiliarySemantic
                    ? '辅助信息'
                    : alignmentBadge
                      ? alignmentBadge.title
                      : undefined;

              const startTime = sub.ts.split(' --> ')[0]?.replace(',', '.').trim() || '';
              const endTime = sub.ts.split(' --> ')[1]?.replace(',', '.').trim() || '';

              const editing = editingIndex === sub.index;
              const provenance = lineProvenance(editHistory, sub.index, sub.text);
              const struckText = provenance?.before ?? sub.text;
              const rowClass = `wb-row group relative grid grid-cols-[2.5rem_minmax(0,1fr)_1.75rem] md:grid-cols-[4.25rem_minmax(9.5rem,auto)_minmax(0,1fr)_2.25rem] items-center gap-2 md:gap-3 py-1.5 px-3 md:px-4 border-b border-[var(--v4-line)] cursor-pointer select-none text-left ${editing ? 'is-editing' : 'overflow-hidden'} transition-colors duration-150
                ${isActive ? 'glass-lens-active' : isSelected ? 'bg-[var(--v4-accent-soft)]/55' : 'bg-transparent hover:bg-[var(--v4-panel-muted)]'}
                ${(isLyric || isCredit) && !isActive && !isSelected ? 'bg-[var(--v4-panel-muted)]/50' : ''}
                ${isDimmed ? 'dim' : ''}
                ${isPassedMark ? 'done' : ''}
                ${isSweep && !reduceMotion ? 'sweep' : ''}
                ${groupBorderClass}
                ${sub.index > 30 ? 'timeline-row-deferred' : ''}`;

              return (
                <React.Fragment key={sub.rowId ?? sub.index}>
                <div
                  id={`wb-row-${rowIndex}`}
                  data-wb-row={rowIndex}
                  onClick={(event) => {
                    if (longPressFiredRef.current) {
                      longPressFiredRef.current = false;
                      return;
                    }
                    handleRowSelect(sub, event);
                  }}
                  onDoubleClick={() => beginEditing(sub)}
                  onPointerDown={(event) => {
                    if (event.button !== 0 || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
                    clearLongPress();
                    longPressFiredRef.current = false;
                    longPressTimerRef.current = window.setTimeout(() => {
                      longPressFiredRef.current = true;
                      setMultiSelectedIndexes((prev) => {
                        const base = prev.size > 0 ? prev : new Set<number>([previewIndex]);
                        const next = new Set(base);
                        next.add(rowIndex);
                        return next;
                      });
                      setSelectionAnchor(rowIndex);
                      applyPreview(rowIndex);
                    }, LONG_PRESS_MS);
                  }}
                  onPointerUp={clearLongPress}
                  onPointerLeave={clearLongPress}
                  onPointerCancel={clearLongPress}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleRowSelect(sub, event);
                    }
                    if (event.key === 'F2') {
                      event.preventDefault();
                      beginEditing(sub);
                    }
                  }}
                  tabIndex={0}
                  aria-selected={isSelected}
                  data-dim={isDimmed ? 'true' : 'false'}
                  aria-label={`第 ${sub.index} 行字幕${provenance ? '，已修改' : ''}，按 F2 编辑；Shift 连选，⌥/⌘/Ctrl 跳选`}
                  className={rowClass}
                >
                  <div className={`flex min-w-0 items-center gap-1 self-center pl-0.5 font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${isActive ? 'text-[var(--v4-accent-strong)]' : 'text-[var(--v4-text-muted)]'}`}>
                    <span>#{sub.index}</span>
                    {/* 检查标记放在行号后的固定槽，不挤占时间轴列对齐 */}
                    <span
                      className="inline-flex h-3 w-3 shrink-0 items-center justify-center"
                      title={rowMarkTitle}
                      aria-label={rowMarkKind || isAuxiliarySemantic || alignmentBadge ? rowMarkTitle : undefined}
                      aria-hidden={!rowMarkKind && !isAuxiliarySemantic && !alignmentBadge}
                    >
                      {isPassedMark ? (
                        <span className="wb-chk" aria-label="已核对">✓</span>
                      ) : focusedIndexes?.has(rowIndex) && (listController?.focus === 'review' || listController?.focus === 'structure') ? (
                        <span className="wb-mk" title={REVIEW_FOCUS_LABEL.structure} />
                      ) : focusedIndexes?.has(rowIndex) && listController?.focus === 'suspect' ? (
                        <span className="wb-mk ring" title={REVIEW_FOCUS_LABEL.suspect} />
                      ) : rowMarkKind ? (
                        <InspectionMarkGlyph kind={rowMarkKind} size={10} />
                      ) : (isAuxiliarySemantic || alignmentBadge) ? (
                        <span className="inline-flex h-3 min-w-3 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--v4-line-strong)] px-0.5 font-mono text-[8px] font-semibold leading-none text-[var(--v4-text-faint)]">
                          {alignmentBadge ? alignmentBadge.short : '辅'}
                        </span>
                      ) : null}
                    </span>
                  </div>

                  <div className="hidden min-w-0 items-center gap-2 self-center select-none md:flex">
                    <div className="relative flex flex-col items-center self-stretch py-0.5">
                      <span className={`mt-0.5 h-2 w-2 rounded-full border ${isActive ? 'bg-[var(--v4-accent-strong)] border-[var(--v4-accent-strong)]' : 'bg-[var(--v4-accent-soft)] border-[var(--v4-line-strong)]'}`} />
                      <span className="mt-1 flex-1 w-px bg-[var(--v4-line)]" />
                    </div>
                    <div className={`flex min-w-0 flex-col whitespace-nowrap font-mono text-xs leading-tight tabular-nums tracking-tight ${isActive ? 'font-semibold text-[var(--v4-accent-strong)]' : 'font-medium text-[var(--v4-text-muted)]'}`}>
                      <span>{startTime}</span>
                      <span className="mt-0.5 opacity-80">{endTime}</span>
                    </div>
                  </div>

                  <div className="wb-cue min-w-0 pr-1">
                    <span className={`ds-mono text-[length:var(--ds-fs-micro)] tabular-nums md:hidden ${isActive ? 'text-[var(--v4-accent-strong)]' : 'text-[var(--ds-ink-3)]'}`}>{startTime} → {endTime}</span>
                    {editing ? (
                      <div
                        className="wb-edit-inline"
                        data-line-edit
                        data-testid="wb-edit-slot"
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => e.stopPropagation()}
                      >
                        {/* 改前留在轴上作对照；输入盖在同行内容区，不沉到下一行被 list 裁切 */}
                        <div className="wb-edit-inline__was" aria-label="修改前">
                          <CueBlock text={struckText} struck />
                        </div>
                        <input
                          type="text"
                          value={draftZh}
                          onChange={(e) => setDraftZh(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEditing();
                            if (e.key === 'Escape') cancelEditing();
                          }}
                          className="wb-line-edit__input"
                          placeholder="中文字幕文本"
                          aria-label="修改后的字幕"
                          autoFocus
                        />
                        {(enText || draftSecondary) ? (
                          <input
                            type="text"
                            value={draftSecondary}
                            onChange={(e) => setDraftSecondary(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEditing();
                              if (e.key === 'Escape') cancelEditing();
                            }}
                            className="wb-line-edit__input wb-line-edit__input--sub"
                            placeholder="副字幕文本"
                            aria-label="修改后的副字幕"
                          />
                        ) : null}
                        <div className="wb-edit-inline__bar">
                          {historyButtons}
                          <div className="wb-edit-inline__actions">
                            <button type="button" className="ui-action ui-action--secondary" onClick={(e) => { e.stopPropagation(); cancelEditing(); }}>
                              <X className="h-4 w-4" aria-hidden="true" />取消
                            </button>
                            <button
                              type="button"
                              className="ui-action ui-action--secondary"
                              onClick={(e) => { e.stopPropagation(); commitEditing(); }}
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />保存
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : provenance ? (
                      <ProvenanceCue before={provenance.before} after={sub.text} />
                    ) : (
                      <CueBlock text={sub.text} />
                    )}
                  </div>

                  <div className="flex items-center justify-end self-center">
                    {!editing && (
                      <button
                        type="button"
                        className={`v4-focus-ring inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--v4-text-muted)] transition-opacity hover:bg-[var(--v4-accent-soft)] hover:text-[var(--v4-text)] pointer-events-none group-hover:pointer-events-auto group-focus-within:pointer-events-auto focus-visible:pointer-events-auto focus-visible:opacity-100 ${
                          isActive
                            ? 'opacity-70 group-hover:opacity-100'
                            : 'opacity-0 group-hover:opacity-100'
                        }`}
                        onClick={(event) => { event.stopPropagation(); beginEditing(sub); }}
                        aria-label={`编辑第 ${sub.index} 行`}
                        title="编辑 (F2 / 双击)"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
                {showInline && activeReview && listController && !editing ? (
                  <InlineReview
                    item={activeReview}
                    row={sub}
                    checked={Boolean(listController.checkedReviewIds.has(activeReview.id))}
                    onMarkReviewed={() => listController.onMarkReviewed(activeReview.id)}
                    onConfirmCategory={(kind) => listController.onConfirmCategory(activeReview, kind)}
                    onIgnore={() => listController.onIgnore(activeReview.id)}
                    onEdit={() => {
                      const targetRow = activeArrayIndexes.has(previewIndex) && processedSubs?.[previewIndex]
                        ? processedSubs[previewIndex]
                        : sub;
                      beginEditing(targetRow);
                    }}
                  />
                ) : null}
                {listController?.focus === 'screen' && inActiveGroup && listController.activeItem?.id === `screen-${sub.index}` ? (
                  <div className="wb-peek">
                    <span className="swatch" aria-hidden="true" />
                    <span>
                      标题告示 · 招牌、短信、标题卡等画面文字 · 只影响列表筛选，不改导出
                    </span>
                  </div>
                ) : null}
                </React.Fragment>
              );
            })}

            {hasMore && (
              <button
                type="button"
                onClick={() => setShowAllSubs(true)}
                className="flex cursor-pointer items-center justify-center gap-2 border-t border-[var(--v4-line)] bg-[var(--v4-panel-muted)] py-3.5 text-sm font-medium text-[var(--v4-text-muted)] transition-colors hover:bg-[var(--v4-panel)] hover:text-[var(--v4-text)]"
              >
                <ChevronDown className="w-4 h-4" />
                显示剩余 {total - LIMIT} 行
              </button>
            )}
            {canCollapse && (
              <button
                type="button"
                onClick={() => setShowAllSubs(false)}
                className="flex cursor-pointer items-center justify-center gap-2 border-t border-[var(--v4-line)] bg-[var(--v4-panel-muted)] py-3.5 text-sm font-medium text-[var(--v4-text-muted)] transition-colors hover:bg-[var(--v4-panel)] hover:text-[var(--v4-text)]"
              >
                <ChevronUp className="w-4 h-4" />
                折叠显示
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[var(--v4-text-muted)] text-xs tracking-wide py-24 select-none">
            当前没有可预览的字幕
          </div>
        )}
      </div>
      {listController && total > 0 ? (
        <MarkerRail
          totalLines={total}
          hits={listController.railHits}
          focus={listController.focus}
          firstVisibleArrayIndex={visibleRange.first}
          lastVisibleArrayIndex={visibleRange.last}
          onJump={listController.onJumpToArrayIndex}
        />
      ) : null}
      {editingIndex == null && (canUndo || canRedo) ? (
        <div className="wb-edit-dock" data-testid="wb-edit-dock">
          {historyButtons}
        </div>
      ) : null}
      </div>
    </div>
  );
};
