'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, FilePlus, FolderPlus, HardDrive, Layers, List, Plus, X } from 'lucide-react';
import { WorkflowContinueInFlow } from '@/components/Global/WorkflowChrome';
import { FileFormatIcon, LanguageMark, resolveFileFormat } from '@/components/ui/FileFormatIcon';
import { MiddleTruncate } from '@/components/ui/MiddleTruncate';
import { DeskVolumeIcon } from '@/components/Ingest/dragzone/DeskVolumeIcon';
import { groupDisplayNames } from '@/components/Ingest/dragzone/QueueTree';
import { FOLDER_UNSUPPORTED_HINT } from '@/components/Ingest/dragzone/environment';
import { stageObjectMotion, useHandoffLayoutAllow } from '@/components/Ingest/dragzone/handoffLayout';
import { groupDeskItems, normalizeDeskExt, type DeskGroup } from '@/core/deskGrouping';
import { createShakeTracker, recordShakeMove, resetShakeTracker } from '@/core/deskGestures';
import { EASE_OUT, MOTION_S, springNoBounce } from '@/core/motion';
import {
  CLEAR_CONFIRM_TIMEOUT_MS,
  formatBytes,
  languagesForItem,
  type LanguageSpec,
  type PreflightItem,
} from '@/components/Ingest/dragzone/preflight';

type DeskItem = PreflightItem & { sizeBytes: number };

const LONG_MOVE = springNoBounce(MOTION_S.longMove);
const TAB_SPRING = springNoBounce(MOTION_S.fast);

const languagesForGroup = (items: DeskItem[]): LanguageSpec[] => {
  const seen = new Map<string, LanguageSpec>();
  for (const item of items) {
    for (const spec of languagesForItem(item)) {
      const key = spec.pair ? `${spec.pair.primary}+${spec.pair.secondary}` : spec.label;
      if (!seen.has(key)) seen.set(key, spec);
    }
  }
  return [...seen.values()];
};

const archiveSummaryText = (item: DeskItem): string | null => {
  if (item.kind !== 'zip' && item.kind !== 'archive') return null;
  if (item.archivePeekStatus === 'loading') return '正在读取压缩包目录…';
  if (item.archivePeekStatus === 'error') return item.archivePeekError || item.note;
  const n = item.archiveEntries?.length ?? 0;
  return n > 0 ? `压缩包 · 内含 ${n} 条字幕轨` : item.note;
};

const subfolderOf = (item: DeskItem): string | null => {
  if (!item.relativePath || item.relativePath === item.name) return null;
  const dir = item.relativePath.slice(0, item.relativePath.length - item.name.length).replace(/\/$/, '');
  return dir || null;
};

/**
 * Act 1 挂载阶段（Paper Ledger Intake Sheet）：
 * - 清单视图：折叠共同前缀，突出各轨区分段、对齐语言牌与体积，支持直接单行移除与压缩包展开。
 * - 智能叠放视图：仅在存在可叠放同源系列时提供「清单 / 归组叠放」切换（并保留晃动叠放）。
 * - 集成底栏：承载「+ 添加」「清空（二次确认）」「整理文件 >」，无漂浮重阴影。
 */
export const IngestDesk: React.FC<{
  queuedItems: PreflightItem[];
  isParsing: boolean;
  onRemoveFile: (key: string) => void;
  onRemoveKeys: (keys: string[]) => void;
  onClear: () => void;
  onPickFiles: () => void;
  onPickFolder: () => void;
  folderPickSupported: boolean;
  shouldReduceMotion: boolean | null;
}> = ({
  queuedItems,
  isParsing,
  onRemoveFile,
  onRemoveKeys,
  onClear,
  onPickFiles,
  onPickFolder,
  folderPickSupported,
  shouldReduceMotion,
}) => {
  const layoutAllow = useHandoffLayoutAllow();
  const reduce = Boolean(shouldReduceMotion);

  const [isOrganized, setIsOrganized] = useState(false);
  const [expandedArchiveKeys, setExpandedArchiveKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const shakeRef = useRef(createShakeTracker());

  const deskItems: DeskItem[] = useMemo(
    () => queuedItems.map((item) => ({ ...item, sizeBytes: item.file.size })),
    [queuedItems],
  );

  const { prefix: sharedPrefix, display: displayNames } = useMemo(
    () => groupDisplayNames(deskItems.map((item) => item.name)),
    [deskItems],
  );

  const groups = useMemo(() => groupDeskItems(deskItems), [deskItems]);
  const hasStackableGroups = useMemo(() => groups.some((group) => group.isStack), [groups]);

  useEffect(() => {
    if (!confirmingClear) return;
    const timer = window.setTimeout(() => setConfirmingClear(false), CLEAR_CONFIRM_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [confirmingClear]);

  useEffect(() => {
    if (!menuOpen && !confirmingClear) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (menuOpen) setMenuOpen(false);
      if (confirmingClear) setConfirmingClear(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [confirmingClear, menuOpen]);

  useEffect(() => {
    if (isOrganized || isParsing || !hasStackableGroups) {
      resetShakeTracker(shakeRef.current);
    }
  }, [hasStackableGroups, isOrganized, isParsing]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isParsing || isOrganized || !hasStackableGroups) {
      resetShakeTracker(shakeRef.current);
      return;
    }
    const result = recordShakeMove(shakeRef.current, event.clientX, Date.now());
    if (result === 'trigger') {
      resetShakeTracker(shakeRef.current);
      setIsOrganized(true);
      setSelectedGroupId(groups.find((g) => g.isStack)?.id ?? null);
    }
  };

  const toggleArchiveExpand = (key: string) => {
    setExpandedArchiveKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const renderGroupDrawerItems = (group: DeskGroup<DeskItem>) => {
    if (group.items.length === 1 && (group.items[0].kind === 'zip' || group.items[0].kind === 'archive')) {
      const entries = group.items[0].archiveEntries || [];
      if (entries.length === 0) {
        return <span className="desk-ep-chip">{group.items[0].note}</span>;
      }
      const { display: entryDisplay } = groupDisplayNames(entries.slice(0, 24).map((entry) => entry.name));
      return entries.slice(0, 24).map((entry, idx) => (
        <span key={entry.objectId || entry.name} className="desk-ep-chip">
          <FileFormatIcon format={resolveFileFormat(entry.name)} size="sm" showLabel={false} />
          <span className="truncate">{entryDisplay[idx] ?? entry.name}</span>
          <LanguageMark
            label={entry.languageLabel}
            languagePair={entry.languagePair}
            size="sm"
            showLabel={false}
          />
        </span>
      ));
    }

    const { display: itemDisplay } = groupDisplayNames(group.items.map((it) => it.name));
    return group.items.map((item, idx) => (
      <span key={item.key} className={`desk-ep-chip ${!isParsing ? 'has-remove' : ''}`}>
        <span className="truncate">{itemDisplay[idx] ?? item.name}</span>
        <span className="text-[11px] tabular-nums text-[var(--ink-muted)]">{formatBytes(item.sizeBytes)}</span>
        {!isParsing && (
          <button
            type="button"
            className="desk-ep-chip-x"
            aria-label={`移出 ${item.name}`}
            onClick={(event) => {
              event.stopPropagation();
              onRemoveFile(item.key);
            }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </span>
    ));
  };

  const showContextStrip = !isParsing && (Boolean(sharedPrefix) || hasStackableGroups);
  const showStackView = isOrganized && hasStackableGroups;

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      onMouseMove={handleMouseMove}
    >
      {/* Contextual Strip: Shared prefix folding & optional stack view toggle (only when applicable) */}
      {showContextStrip && (
        <div className="desk-context-strip" data-desk-context-strip>
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            {sharedPrefix ? (
              <>
                <span className="shrink-0 text-[11px] font-medium tracking-wide text-[var(--ink-muted)]">
                  共同前缀
                </span>
                <MiddleTruncate
                  text={sharedPrefix}
                  keepTail={12}
                  title={sharedPrefix}
                  className="min-w-0 font-mono text-xs text-[var(--ink-body)]"
                />
              </>
            ) : (
              <span className="text-xs text-[var(--ink-muted)]">
                可切换按系列叠放查看
              </span>
            )}
          </div>

          {hasStackableGroups && (
            <div className="desk-view-segment" role="tablist" aria-label="清单视图">
              <button
                type="button"
                role="tab"
                aria-selected={!showStackView}
                className={`desk-view-tab ${!showStackView ? 'is-active' : ''}`}
                onClick={() => {
                  setIsOrganized(false);
                  setSelectedGroupId(null);
                }}
              >
                {!showStackView && (
                  <motion.span
                    layoutId={reduce ? undefined : 'desk-view-active'}
                    transition={reduce ? { duration: 0 } : TAB_SPRING}
                    className="desk-view-tab-bg"
                    aria-hidden="true"
                  />
                )}
                <List className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">清单</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={showStackView}
                className={`desk-view-tab ${showStackView ? 'is-active' : ''}`}
                onClick={() => {
                  setIsOrganized(true);
                  setSelectedGroupId(null);
                }}
                data-desk-stack-toggle
              >
                {showStackView && (
                  <motion.span
                    layoutId={reduce ? undefined : 'desk-view-active'}
                    transition={reduce ? { duration: 0 } : TAB_SPRING}
                    className="desk-view-tab-bg"
                    aria-hidden="true"
                  />
                )}
                <Layers className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">叠放 · {groups.length}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content: Paper Ledger List OR Organized Series Stack */}
      <div className="min-h-0 flex-1">
        {!showStackView ? (
          <div className="desk-ledger-list" data-desk-ledger-list>
            <AnimatePresence initial={false}>
              {deskItems.map((item, index) => {
                const ext = normalizeDeskExt(item.name);
                const isArchive = item.kind === 'zip' || item.kind === 'archive';
                const entries = item.archiveEntries ?? [];
                const canExpandArchive = isArchive && entries.length > 0;
                const isExpanded = canExpandArchive && expandedArchiveKeys.has(item.key);
                const archiveNote = archiveSummaryText(item);
                const folderNote = subfolderOf(item);
                const langs = languagesForItem(item);
                const secondaryText = !item.accepted
                  ? item.note
                  : archiveNote || folderNote;
                const archivePrefixSplit = isExpanded
                  ? groupDisplayNames(entries.slice(0, 24).map((entry) => entry.name))
                  : null;
                const entryPrefix = archivePrefixSplit?.prefix ?? null;
                const entryDisplay = archivePrefixSplit?.display ?? [];

                return (
                  <motion.div
                    key={item.objectId}
                    {...stageObjectMotion(item.objectId, shouldReduceMotion, layoutAllow)}
                    initial={reduce ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, transition: { duration: MOTION_S.exit, ease: EASE_OUT } }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { duration: MOTION_S.base, ease: EASE_OUT, layout: LONG_MOVE }
                    }
                    data-stage-object={item.objectId}
                    data-desk-file-row
                    data-file-key={item.key}
                    data-ext={ext}
                    className={`desk-ledger-item ${!item.accepted ? 'is-rejected' : ''}`}
                  >
                    <div
                      className={`desk-ledger-row ${canExpandArchive ? 'cursor-pointer' : ''}`}
                      onClick={canExpandArchive ? () => toggleArchiveExpand(item.key) : undefined}
                    >
                      <FileFormatIcon
                        format={resolveFileFormat(item.name)}
                        size="md"
                        tone={item.accepted ? 'default' : 'faint'}
                      />

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium leading-snug md:text-[15px] ${
                            item.accepted ? 'text-[var(--ink-strong)]' : 'text-[var(--state-danger)]'
                          }`}
                          data-desk-file-name
                        >
                          <MiddleTruncate
                            text={displayNames[index] ?? item.name}
                            title={item.relativePath || item.name}
                          />
                        </p>
                        {secondaryText && (
                          <p
                            className={`mt-0.5 truncate text-xs ${
                              item.accepted ? 'text-[var(--ink-muted)]' : 'text-[var(--state-danger)]'
                            }`}
                          >
                            {secondaryText}
                          </p>
                        )}
                      </div>

                      <div className="desk-ledger-lang" data-desk-lang-col>
                        {langs.slice(0, 2).map((spec) => (
                          <LanguageMark
                            key={`${item.key}:${spec.pair ? `${spec.pair.primary}+${spec.pair.secondary}` : spec.label}`}
                            label={spec.label}
                            languagePair={spec.pair}
                            size="sm"
                          />
                        ))}
                        {langs.length > 2 && (
                          <span
                            className="inline-flex h-[18px] items-center rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-1.5 font-mono text-[10.5px] font-medium text-[var(--ink-muted)]"
                            title={langs.slice(2).map((s) => s.label).join('、')}
                          >
                            +{langs.length - 2}
                          </span>
                        )}
                      </div>

                      <span className="desk-ledger-size tabular-nums text-xs text-[var(--ink-muted)]">
                        {formatBytes(item.sizeBytes)}
                      </span>

                      <div className="desk-ledger-actions">
                        {canExpandArchive && (
                          <button
                            type="button"
                            className="desk-ledger-icon-btn"
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? '收起' : '展开'} ${item.name} 内含字幕`}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleArchiveExpand(item.key);
                            }}
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-150 ${isExpanded ? 'rotate-180' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                        {!isParsing && (
                          <button
                            type="button"
                            className="desk-ledger-icon-btn desk-ledger-remove"
                            aria-label={`移出 ${item.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onRemoveFile(item.key);
                            }}
                            data-desk-remove-file
                          >
                            <X className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={reduce ? false : { opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                        >
                          <div className="desk-drawer">
                            {entryPrefix && (
                              <p className="flex min-w-0 items-baseline gap-1.5 pb-1 text-[11px] text-[var(--ink-muted)]">
                                <span className="shrink-0">包内前缀</span>
                                <MiddleTruncate
                                  text={entryPrefix}
                                  keepTail={12}
                                  title={entryPrefix}
                                  className="min-w-0 font-mono text-[11.5px] text-[var(--ink-body)]"
                                />
                              </p>
                            )}
                            {entries.slice(0, 24).map((entry, idx) => (
                              <div key={entry.objectId || entry.name} className="desk-drawer-entry">
                                <FileFormatIcon format={resolveFileFormat(entry.name)} size="sm" showLabel={false} />
                                <MiddleTruncate
                                  text={entryDisplay[idx] ?? entry.name}
                                  title={entry.name}
                                  className="min-w-0 flex-1 text-xs font-medium text-[var(--ink-body)]"
                                />
                                <LanguageMark
                                  label={entry.languageLabel}
                                  languagePair={entry.languagePair}
                                  size="sm"
                                />
                              </div>
                            ))}
                            {entries.length > 24 && (
                              <p className="pt-1 text-xs text-[var(--ink-muted)]">
                                仅展示前 24 条（共 {entries.length} 条）
                              </p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          <div className="desk-stack-list" data-desk-stack-list>
            {groups.map((group) => {
              const sel = selectedGroupId === group.id;
              const firstItem = group.items[0];
              const langs = languagesForGroup(group.items);
              const desc = group.isStack
                ? `${group.ext.toUpperCase()} 同源序列（${group.continuityNote || `共 ${group.items.length} 份`}） · ${formatBytes(group.totalBytes)}`
                : `${archiveSummaryText(firstItem) || firstItem.note} · ${formatBytes(group.totalBytes)}`;

              return (
                <div
                  key={group.id}
                  data-desk-group-id={group.id}
                  className={`desk-stack-group ${sel ? 'is-expanded' : ''}`}
                >
                  <div
                    className="desk-stack-row cursor-pointer"
                    onClick={() => setSelectedGroupId(sel ? null : group.id)}
                  >
                    <motion.div
                      {...stageObjectMotion(firstItem.objectId, shouldReduceMotion, layoutAllow)}
                      data-stage-object={firstItem.objectId}
                      className="flex shrink-0 items-center justify-center"
                    >
                      <DeskVolumeIcon ext={group.ext} count={group.items.length} />
                    </motion.div>

                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="min-w-0 truncate text-sm font-semibold text-[var(--ink-strong)] md:text-[15px]" title={group.displayTitle}>
                          {group.displayTitle}
                        </span>
                        {!group.isStack && (
                          <span className="desk-kind-badge">
                            {group.ext === 'zip' || group.ext === 'rar' || group.ext === '7z' ? '压缩包' : '单文件'}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">{desc}</p>
                    </div>

                    <div className="desk-ledger-lang">
                      {langs.slice(0, 2).map((spec) => (
                        <LanguageMark
                          key={`${group.id}:${spec.pair ? `${spec.pair.primary}+${spec.pair.secondary}` : spec.label}`}
                          label={spec.label}
                          languagePair={spec.pair}
                          size="sm"
                        />
                      ))}
                      {langs.length > 2 && (
                        <span
                          className="inline-flex h-[18px] items-center rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-1.5 font-mono text-[10.5px] font-medium text-[var(--ink-muted)]"
                          title={langs.slice(2).map((s) => s.label).join('、')}
                        >
                          +{langs.length - 2}
                        </span>
                      )}
                    </div>

                    <div className="desk-ledger-actions">
                      <button
                        type="button"
                        className="desk-ledger-icon-btn"
                        aria-expanded={sel}
                        aria-label={`${sel ? '收起' : '展开'} ${group.displayTitle} 明细`}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedGroupId(sel ? null : group.id);
                        }}
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-150 ${sel ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                      {!isParsing && (
                        <button
                          type="button"
                          className="desk-ledger-icon-btn desk-ledger-remove"
                          aria-label={`移除 ${group.displayTitle}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            onRemoveKeys(group.items.map((it) => it.key));
                          }}
                        >
                          <X className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {sel && (
                      <motion.div
                        initial={reduce ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                      >
                        <div className="desk-drawer desk-drawer--chips">
                          {renderGroupDrawerItems(group)}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Integrated Paper Ledger Footer Bar */}
      {!isParsing && (
        <footer className="desk-footer-bar">
          <AnimatePresence mode="wait" initial={false}>
            {confirmingClear ? (
              <motion.div
                key="confirm"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                className="desk-footer-confirm"
                data-queue-action-bar
                data-queue-clear-confirm
                role="group"
                aria-label="确认清空"
              >
                <span className="text-sm font-medium text-[var(--ink-body)]">
                  确定清空清单里的 {queuedItems.length} 项文件？
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="ui-action ui-action--quiet !h-9 !px-3 !text-[13px]"
                    onClick={() => setConfirmingClear(false)}
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    className="ui-action ui-action--danger !h-9 !px-3.5 !text-[13px]"
                    onClick={() => {
                      setConfirmingClear(false);
                      onClear();
                    }}
                    data-queue-clear-yes
                  >
                    清空
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="bar"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                className="desk-footer-row"
                data-queue-action-bar
              >
                <div className="desk-footer-tools">
                  <div className="relative" ref={menuRef}>
                    <button
                      type="button"
                      onClick={() => setMenuOpen((open) => !open)}
                      className="ui-action ui-action--secondary !h-9 !px-3 !text-[13px]"
                      aria-expanded={menuOpen}
                      aria-haspopup="menu"
                      data-queue-add
                    >
                      <Plus className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                      <span>继续添加</span>
                    </button>
                    {menuOpen && (
                      <div role="menu" className="ui-menu absolute bottom-full left-0 z-30 mb-2 min-w-[11.5rem]">
                        <button
                          type="button"
                          role="menuitem"
                          className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-[var(--ink-strong)] hover:bg-[var(--accent-soft)]"
                          onClick={() => {
                            setMenuOpen(false);
                            onPickFiles();
                          }}
                        >
                          <FilePlus className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                          <span>文件 / 压缩包</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className={`flex w-full items-center gap-2 border-t border-[var(--rule-hair)] px-3.5 py-2.5 text-left text-sm ${
                            folderPickSupported
                              ? 'text-[var(--ink-strong)] hover:bg-[var(--accent-soft)]'
                              : 'cursor-help text-[var(--ink-faint)]'
                          }`}
                          title={folderPickSupported ? undefined : FOLDER_UNSUPPORTED_HINT}
                          aria-disabled={!folderPickSupported || undefined}
                          onClick={() => {
                            setMenuOpen(false);
                            onPickFolder();
                          }}
                        >
                          <FolderPlus className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                          <span>{folderPickSupported ? '文件夹' : '文件夹（不可用）'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="ui-action ui-action--quiet !h-9 !px-2.5 !text-[13px]"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmingClear(true);
                    }}
                    aria-label="清空导入队列"
                    data-queue-clear
                  >
                    清空
                  </button>

                  <span className="hidden items-center gap-1.5 pl-1.5 text-xs text-[var(--ink-muted)] md:inline-flex">
                    <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>仅在本地处理</span>
                  </span>
                </div>

                <div className="desk-footer-cta">
                  <WorkflowContinueInFlow className="!h-9 min-w-[7.75rem] justify-center max-sm:w-full" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </footer>
      )}
    </div>
  );
};
