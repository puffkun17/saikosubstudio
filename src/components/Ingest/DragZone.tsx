'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Upload } from 'lucide-react';
import { OriginalConfirmDialog } from '@/components/Ingest/OriginalConfirmDialog';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '@/store/useStudioStore';
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';
import { HomepageHeroStage } from '@/components/Ingest/dragzone/HomepageHeroStage';
import { summarizeImportForChip } from '@/utils/importSummary';
import {
  MAX_DROPPED_ENTRIES,
  PHASE_STEPS,
  collectEntryFiles,
  summarizeQueue,
  type IncomingFile,
} from '@/components/Ingest/dragzone/preflight';
import {
  FOLDER_UNSUPPORTED_HINT,
  useFolderPickSupported,
  useTapFirstIngest,
} from '@/components/Ingest/dragzone/environment';
import { useIngestPipeline } from '@/components/Ingest/dragzone/useIngestPipeline';
import { IngestDesk } from '@/components/Ingest/dragzone/IngestDesk';
import { StagingTray } from '@/components/Ingest/dragzone/StagingTray';
import { MultiWorkNotice } from '@/components/Ingest/dragzone/MultiWorkNotice';
import { useIngestStage } from '@/store/useIngestStage';
import { groupQueueByWork, workSignature } from '@/core/workGrouping';
import { isEditableKeyboardTarget } from '@/core/deskGestures';

export const DragZone: React.FC = () => {
  const [confirmOriginal, setConfirmOriginal] = React.useState(false);
  const { isDragging, setIsDragging, addLog, isOfficialSubtitle, setIsOfficialSubtitle, isOriginalWork, setIsOriginalWork, setStatusNotice } = useStudioStore(useShallow((state) => ({
    isOriginalWork: state.isOriginalWork,
    setIsOriginalWork: state.setIsOriginalWork,
    isDragging: state.isDragging,
    setIsDragging: state.setIsDragging,
    addLog: state.addLog,
    isOfficialSubtitle: state.isOfficialSubtitle,
    setIsOfficialSubtitle: state.setIsOfficialSubtitle,
    setStatusNotice: state.setStatusNotice,
  })));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);
  const shouldReduceMotion = useReducedMotion();
  const tapFirst = useTapFirstIngest();
  const folderPickSupported = useFolderPickSupported();

  const handleFolderPick = () => {
    if (!folderPickSupported) {
      setStatusNotice({
        id: 'folder-pick-unsupported',
        tone: 'notice',
        title: '无法选择文件夹',
        message: FOLDER_UNSUPPORTED_HINT,
      });
      return;
    }
    folderInputRef.current?.click();
  };

  const [isAccepting, setIsAccepting] = useState(false);
  const dropZoneRef = useRef<HTMLDivElement>(null);


  const {
    isParsing: isParsingLive,
    ceremony: ceremonyLive,
    ingestPhase,
    ingestMessage,
    resultChips,
    retryMatch,
    chooseManualSearch,
    importSummary,
    queuedItems: queuedItemsLive,
    setQueuedItems,
    queueIssue,
    setQueueIssue,
    addFilesToQueue,
    removeQueuedFile,
  } = useIngestPipeline();

  // Keyboard shortcut Cmd/Ctrl+O opens native file picker directly from the homepage.
  useEffect(() => {
    if (isParsingLive || confirmOriginal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'o') return;
      if (isEditableKeyboardTarget(event.target) || isEditableKeyboardTarget(document.activeElement)) {
        return;
      }
      event.preventDefault();
      fileInputRef.current?.click();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmOriginal, isParsingLive]);

  // 交接（plan B）：放行那一刻清单在 store 里被清空、等待态结束，但这一页还在退场（popLayout）。
  // 退场期间冻结在最后一帧「等待态 + 清单」，文件行才能从原位飞到任务页，而不是先闪一下空拖放井。
  const isPresent = useIsPresent();
  const [frozen, setFrozen] = useState<{ queuedItems: typeof queuedItemsLive; ceremony: typeof ceremonyLive } | null>(null);
  if (isPresent && isParsingLive && (frozen?.queuedItems !== queuedItemsLive || frozen?.ceremony !== ceremonyLive)) {
    setFrozen({ queuedItems: queuedItemsLive, ceremony: ceremonyLive });
  }
  const holding = !isPresent && frozen !== null;
  const isParsing = holding ? true : isParsingLive;
  const ceremony = holding ? frozen.ceremony : ceremonyLive;
  const queuedItems = holding ? frozen.queuedItems : queuedItemsLive;

  // 暂存区（plan B）：与本次清单同住舞台 store，页面切换不丢。
  const {
    stagedItems, multiWorkDismissed, stageObjects, unstageObjects, clearStaged, dismissMultiWork,
    setMultiWorkOpen, multiWorkNudgeSeq, multiWorkNudgedSignature,
  } = useIngestStage(
    useShallow((state) => ({
      stagedItems: state.stagedItems,
      multiWorkDismissed: state.multiWorkDismissed,
      stageObjects: state.stageObjects,
      unstageObjects: state.unstageObjects,
      clearStaged: state.clearStaged,
      dismissMultiWork: state.dismissMultiWork,
      setMultiWorkOpen: state.setMultiWorkOpen,
      multiWorkNudgeSeq: state.multiWorkNudgeSeq,
      multiWorkNudgedSignature: state.multiWorkNudgedSignature,
    })),
  );
  const archivePeekPending = queuedItems.some((item) => (item.kind === 'zip' || item.kind === 'archive') && item.archivePeekStatus === 'loading');
  const workGrouping = React.useMemo(() => groupQueueByWork(
    queuedItems
      .filter((item) => item.accepted)
      .map((item) => ({
        objectId: item.objectId,
        names: item.archiveEntries && item.archiveEntries.length > 0 ? item.archiveEntries.map((entry) => entry.name) : [item.name],
        fileCount: item.archiveEntries && item.archiveEntries.length > 0 ? item.archiveEntries.length : 1,
      })),
  ), [queuedItems]);
  // 包内预览还没回来时不提示（包名常常只有片名，等轨名到了再判断，避免提示闪一下又变）。
  const multiWorkSignature = workSignature(workGrouping);
  const showMultiWork = !isParsing
    && !archivePeekPending
    && workGrouping.isMultiWork
    && multiWorkDismissed !== multiWorkSignature;
  // 告诉「整理文件」：提示还开着（第一次点先把提示带到眼前）。
  useEffect(() => {
    setMultiWorkOpen(showMultiWork ? multiWorkSignature : null);
  }, [showMultiWork, multiWorkSignature, setMultiWorkOpen]);
  useEffect(() => () => setMultiWorkOpen(null), [setMultiWorkOpen]);
  // 暂存区放在视线里：清单空时在拖放井上方（「继续整理？」提示），清单非空时在清单顶部（提示块下面）。
  const stagingTray = (
    <StagingTray
      stagedItems={stagedItems}
      queueEmpty={queuedItems.length === 0}
      onUnstage={(objectId) => unstageObjects([objectId])}
      onUnstageAll={() => unstageObjects()}
      onClear={clearStaged}
    />
  );
  const stageAllButWork = (workKey: string) => {
    const others = workGrouping.works.filter((work) => work.key !== workKey).flatMap((work) => work.objectIds);
    stageObjects(others);
  };


  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    if (isParsing) return;
    dragCounterRef.current += 1;
    if (dragCounterRef.current === 1) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (isParsing) return;
    dragCounterRef.current -= 1;
    if (dragCounterRef.current === 0) setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    // 等待态里清单只读：不在整理途中再加文件。
    if (isParsing) return;
    dragCounterRef.current = 0;
    setIsDragging(false);

    // 目录句柄必须在事件同步阶段取出（await 之后 dataTransfer 即失效）
    const droppedEntries: FileSystemEntry[] = [];
    const plainFiles: File[] = [];
    if (e.dataTransfer.items) {
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        const item = e.dataTransfer.items[i];
        if (item.kind !== 'file') continue;
        const entry = item.webkitGetAsEntry?.();
        if (entry) {
          droppedEntries.push(entry);
        } else {
          const file = item.getAsFile();
          if (file) plainFiles.push(file);
        }
      }
    } else {
      const filesList = e.dataTransfer.files;
      for (let i = 0; i < filesList.length; i++) {
        plainFiles.push(filesList[i]);
      }
    }

    const incoming: IncomingFile[] = plainFiles.map((file) => ({ file }));
    if (droppedEntries.length > 0) {
      const budget = { remaining: MAX_DROPPED_ENTRIES };
      for (const entry of droppedEntries) {
        await collectEntryFiles(entry, incoming, budget);
      }
      if (budget.remaining <= 0) {
        addLog(`拖入内容过多，仅读取前 ${MAX_DROPPED_ENTRIES} 个文件`, 'info');
      }
    }

    if (incoming.length === 0) return;
    setIsAccepting(false);
    addFilesToQueue(incoming);
  };

  const activeStepIndex = PHASE_STEPS.findIndex((step) => step.id === ingestPhase);
  const resolvedStepIdx = activeStepIndex >= 0
    ? activeStepIndex
    : ingestPhase === 'ready'
      ? PHASE_STEPS.length - 1
      : 0;
  const progressRatio = Math.min(1, Math.max(0.14, (resolvedStepIdx + 1) / PHASE_STEPS.length));

  // 等待态（影院感进度轨道 + 实时阶段 + 命中结果标签；不再灰蒙蒙洗白下方的队列）
  const ceremonyStatus = (
    <div className="w-full" data-ingest-ceremony-panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {ceremony?.needsChoice ? (
            <span className="ingest-local-static shrink-0" aria-hidden="true" data-ingest-match-static>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <circle cx="10.5" cy="10.5" r="5.5" />
                <path d="M15 15l4.5 4.5" />
              </svg>
            </span>
          ) : (
            <span className="studio-pulse-dot shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-[var(--ink-strong)] md:text-[15px]" data-ingest-parsing-title>
              {ceremony?.needsChoice ? '还没匹配到影片' : ingestMessage || '正在本地整理字幕…'}
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              文件仅在本地解码与匹配，不上传服务器
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" aria-hidden="true">
          {PHASE_STEPS.map((step, idx) => {
            const done = ingestPhase === 'ready' || idx < resolvedStepIdx;
            const current = !done && idx === resolvedStepIdx;
            return (
              <span
                key={step.id}
                className={`inline-flex items-center gap-1.5 rounded-[var(--pt-radius-sm)] border px-2 py-0.5 text-[11.5px] font-medium transition-colors ${
                  current
                    ? 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : done
                      ? 'border-[var(--rule-hair)] bg-[var(--paper-sunken)] text-[var(--ink-strong)]'
                      : 'border-transparent text-[var(--ink-muted)]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    current ? 'bg-[var(--accent)]' : done ? 'bg-[var(--state-success)]' : 'bg-[var(--rule-strong)]'
                  }`}
                />
                {step.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Kinetic hairline progress bar */}
      <div className="mt-3 h-[3px] w-full overflow-hidden rounded-full bg-[var(--paper-sunken)]" aria-hidden="true">
        <motion.div
          className="h-full origin-left rounded-full bg-[var(--accent)]"
          initial={{ scaleX: 0.14 }}
          animate={{ scaleX: progressRatio }}
          transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
        />
      </div>

      {resultChips.length > 0 && !ceremony?.needsChoice && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {resultChips.map((chip) => (
            <motion.span
              key={chip}
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
              className="rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-body)]"
            >
              {chip}
            </motion.span>
          ))}
        </div>
      )}

      {ceremony?.needsChoice ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule-hair)] pt-3" data-ingest-match-choice>
          <p className="text-xs text-[var(--ink-muted)] md:text-sm">
            {ceremony.choiceReason === 'failed'
              ? '影片资料没有取到。可以再试一次，或自己输入片名。'
              : '影片资料还没回来。可以再试一次，或自己输入片名。'}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={retryMatch} className="ui-action">
              重试
            </button>
            <button type="button" onClick={chooseManualSearch} className="ui-action ui-action--secondary">
              手动搜索
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );

  if (isParsing && queuedItems.length === 0) {
    return (
      <div className="relative mx-auto flex w-full max-w-lg min-h-[280px] flex-col items-center justify-center px-2">
        {ceremonyStatus}
      </div>
    );
  }

  const { rejectedItems, queueStatsLine } = summarizeQueue(queuedItems, { isOfficialSubtitle, isOriginalWork });

  return (
    <div
      ref={dropZoneRef}
      data-ingest-drop-zone
      data-stage-zone="intake"
      className={`ingest-drop-zone group/outer flex w-full flex-col ${
        queuedItems.length === 0 ? 'ingest-drop-zone--empty flex-1' : 'items-center py-1 md:py-2'
      }`}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {queuedItems.length === 0 && stagingTray}
      <div
        className={`ingest-stage relative z-10 select-none ${
          queuedItems.length > 0 ? 'has-queue px-3 py-4 md:px-4 md:py-6' : 'is-empty'
        } ${tapFirst ? 'ingest-stage--tap-first' : ''} ${isDragging && !tapFirst ? 'is-dragging' : ''} ${isAccepting ? 'is-accepting' : ''}`}
      >
        <AnimatePresence mode="wait">
          {queuedItems.length === 0 ? (
            <motion.div
              key="empty"
              initial={false}
              animate={{ opacity: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, transition: { duration: 0.14 } }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="ingest-local-add ingest-local-add--hero desk-stage-shell"
            >
              <HomepageHeroStage
                isDragging={isDragging}
                tapFirst={tapFirst}
                folderPickSupported={folderPickSupported}
                folderUnsupportedHint={FOLDER_UNSUPPORTED_HINT}
                shouldReduceMotion={Boolean(shouldReduceMotion)}
                onPickFiles={() => fileInputRef.current?.click()}
                onPickFolder={handleFolderPick}
              />
            </motion.div>
          ) : (
            <motion.div
              key="queue"
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="ingest-queue desk-stage-shell desk-stage-shell--mounted flex flex-col text-left"
              data-stage-zone="current"
              data-desk-dragging={!tapFirst && isDragging ? 'true' : undefined}
            >
              <AnimatePresence initial={false}>
                {!tapFirst && isDragging && (
                  <motion.div
                    key="desk-drop-banner"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: shouldReduceMotion ? 0 : 0.12, ease: [0.2, 0, 0, 1] } }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.15, ease: [0.2, 0, 0, 1] }}
                  >
                    <div className="desk-drop-banner">
                      <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>松开即可添加到当前字幕清单</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {isParsing ? (
                <div className="desk-sheet-header desk-sheet-header--ceremony" data-ingest-ceremony-head>
                  {ceremonyStatus}
                </div>
              ) : (
                <header className="desk-sheet-header">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <h3 className="text-base font-semibold tracking-tight text-[var(--ink-strong)] md:text-[17px]">
                        待整理字幕
                      </h3>
                      {(importSummary.autoHandled.length > 0 || importSummary.needsAttention.length > 0) && (
                        <span
                          className="inline-flex max-w-full items-center rounded-[var(--pt-radius-sm)] bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent-text)]"
                          title={[
                            ...importSummary.autoHandled.map((i) => `自动：${i.name}`),
                            ...importSummary.needsAttention.map((i) => `待确认：${i.name}`),
                          ].slice(0, 8).join('\n')}
                        >
                          {summarizeImportForChip(importSummary)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-medium tabular-nums text-[var(--ink-muted)] md:text-[13px]">
                      {queueStatsLine}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <label className={`desk-source-chip ${isOfficialSubtitle ? 'is-checked' : ''}`}>
                      <input
                        type="checkbox"
                        checked={isOfficialSubtitle}
                        onChange={(event) => setIsOfficialSubtitle(event.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="desk-source-box" aria-hidden="true">
                        {isOfficialSubtitle && <Check className="h-2.5 w-2.5" strokeWidth={2.75} />}
                      </span>
                      <span>官方字幕</span>
                    </label>
                    <label
                      className={`desk-source-chip ${isOriginalWork ? 'is-checked' : ''}`}
                      title="开启后可在工作台编辑署名"
                    >
                      <input
                        type="checkbox"
                        checked={isOriginalWork}
                        onChange={(event) => {
                          if (event.target.checked) setConfirmOriginal(true);
                          else setIsOriginalWork(false);
                        }}
                        className="peer sr-only"
                        data-testid="source-original"
                      />
                      <span className="desk-source-box" aria-hidden="true">
                        {isOriginalWork && <Check className="h-2.5 w-2.5" strokeWidth={2.75} />}
                      </span>
                      <span>原创</span>
                    </label>
                    {confirmOriginal && (
                      <OriginalConfirmDialog
                        onCancel={() => setConfirmOriginal(false)}
                        onConfirm={() => { setIsOriginalWork(true); setConfirmOriginal(false); }}
                      />
                    )}
                  </div>
                </header>
              )}

              {(showMultiWork || (!isParsing && stagedItems.length > 0) || ((queueIssue || rejectedItems.length > 0) && !isParsing)) && (
                <div className="px-4 pt-3.5 md:px-5 md:pt-4">
                  {showMultiWork && (
                    <MultiWorkNotice
                      key={multiWorkSignature}
                      grouping={workGrouping}
                      nudgeSeq={multiWorkNudgedSignature === multiWorkSignature ? multiWorkNudgeSeq : 0}
                      onConfirm={stageAllButWork}
                      onKeepAll={() => dismissMultiWork(multiWorkSignature)}
                    />
                  )}

                  {!isParsing && stagingTray}

                  {(queueIssue || rejectedItems.length > 0) && !isParsing && (
                    <p className="mb-3 rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-3 py-2 text-xs leading-5 text-[var(--state-warning)] md:text-[13px]">
                      {queueIssue || `${rejectedItems.length} 项无法处理，可移除后继续。`}
                    </p>
                  )}
                </div>
              )}

              <IngestDesk
                queuedItems={queuedItems}
                isParsing={isParsing}
                onRemoveFile={removeQueuedFile}
                onRemoveKeys={(keys) => {
                  const rm = new Set(keys);
                  setQueuedItems((items) => items.filter((item) => !rm.has(item.key)));
                  setQueueIssue(null);
                }}
                onClear={() => {
                  setQueuedItems([]);
                  setQueueIssue(null);
                }}
                onPickFiles={() => fileInputRef.current?.click()}
                onPickFolder={handleFolderPick}
                folderPickSupported={folderPickSupported}
                shouldReduceMotion={shouldReduceMotion}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".srt,.ass,.zip,.rar,.7z,video/*,.mkv"
        className="hidden"
        onChange={(e) => {
          addFilesToQueue(Array.from(e.target.files || []).map((file) => ({ file })));
          e.currentTarget.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        {...({ webkitdirectory: 'true', directory: 'true' } as React.InputHTMLAttributes<HTMLInputElement>)}
        className="hidden"
        onChange={(e) => {
          // webkitRelativePath 携带「文件夹/子目录/文件」的本地路径
          addFilesToQueue(
            Array.from(e.target.files || []).map((file) => ({
              file,
              relativePath: file.webkitRelativePath || undefined,
            })),
          );
          e.currentTarget.value = '';
        }}
      />
    </div>
  );
};
