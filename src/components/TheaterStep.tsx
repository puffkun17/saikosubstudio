'use client';

import React, { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '@/store/useStudioStore';
import { ScreenSimulator } from '@/components/Theater/ScreenSimulator';
import { SimulatorBoundary } from '@/components/Theater/SimulatorBoundary';
import { TheaterSystemChrome, TheaterDockOptions, DockToggle, DOCK_TITLES, type TheaterDockId } from '@/components/Theater/ControlDeck';
import { TimelineControls } from '@/components/Workbench/TimelineControls';
import { StyleSidebar } from '@/components/Settings/StyleSidebar';
import { ExportPanel } from '@/hooks/useExport';
import { resolvePreviewStyle } from '@/utils/previewStyle';
import { EXPORT_PRESETS } from '@/utils/exportPresets';
import { isHiddenByPolicy } from '@/core/lineKinds';
import { SPECIAL_LABEL, specialIndices, pagerOrdinal, stepSpecial, slideIndexFor, type SpecialKind } from '@/core/specialLines';
import { CINEMA_DEMO_SCENES, CINEMA_SUBTITLE_PALETTES, normalizeCinemaSceneId, paletteToStylePatch, type CinemaSubtitlePalette } from '@/core/cinemaPresets';
import { OverlayPortal } from '@/components/Global/OverlayPortal';
import { ChevronLeft, Palette, SlidersHorizontal, SquareArrowRightExit, X } from 'lucide-react';
import { SubtitleDataSlot, BackdropSlot, StyleSettings } from '@/types/subtitleTypes';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { EASE_IN, EASE_OUT, MOTION_S, springNoBounce } from '@/core/motion';

/**
 * 只有这个小组件按帧订阅播放时钟——
 * TheaterStep 本体（含标题栏 / 样式抽屉）不再跟着 60fps 重渲染。
 */
const SimulatorWithClock: React.FC<{
  subtitle: SubtitleDataSlot;
  backdrop: BackdropSlot;
  style: StyleSettings;
  previewIndex: number;
  theaterAspect: string;
  guides: { show: boolean; temp: boolean };
  cueDimmed?: boolean;
}> = (props) => {
  const previewClockMs = useStudioStore((state) => state.previewClockMs);
  const isPreviewPlaying = useStudioStore((state) => state.isPreviewPlaying);
  return (
    <ScreenSimulator
      {...props}
      previewClockMs={previewClockMs}
      isPreviewPlaying={isPreviewPlaying}
    />
  );
};

export const TheaterStep: React.FC = () => {
  const {
    processedSubs,
    previewIndex,
    setWorkflowStep,
    isSettingsOpen,
    setIsSettingsOpen,
    customStyle,
    setCustomStyle,
    sceneBackground,
    setSceneBackground,
    tmdbBackdrop,
    tmdbBackdropList,
    cycleBackdrop,
    theaterAspect,
    showGuides,
    tempShowGuides,
    isLightsOff,
    setLightsOff,
    setPreviewIndex,
    setJumpLineVal,
    setIsPreviewPlaying,
    exportPresetId,
    hdrEnabled,
    hdrLevel,
    styleOverrides,
    setStyleOverrides,
  } = useStudioStore(useShallow((state) => ({
    processedSubs: state.processedSubs,
    previewIndex: state.previewIndex,
    setWorkflowStep: state.setWorkflowStep,
    isSettingsOpen: state.isSettingsOpen,
    setIsSettingsOpen: state.setIsSettingsOpen,
    customStyle: state.customStyle,
    setCustomStyle: state.setCustomStyle,
    sceneBackground: state.sceneBackground,
    setSceneBackground: state.setSceneBackground,
    tmdbBackdrop: state.tmdbBackdrop,
    tmdbBackdropList: state.tmdbBackdropList,
    cycleBackdrop: state.cycleBackdrop,
    theaterAspect: state.theaterAspect,
    showGuides: state.showGuides,
    tempShowGuides: state.tempShowGuides,
    isLightsOff: state.isLightsOff,
    setLightsOff: state.setLightsOff,
    setPreviewIndex: state.setPreviewIndex,
    setJumpLineVal: state.setJumpLineVal,
    setIsPreviewPlaying: state.setIsPreviewPlaying,
    exportPresetId: state.exportPresetId,
    hdrEnabled: state.hdrEnabled,
    hdrLevel: state.hdrLevel,
    styleOverrides: state.styleOverrides,
    setStyleOverrides: state.setStyleOverrides,
  })));
  // Preview == export: render with the chosen ASS preset, and dim fills like the HDR copy when it is on.
  const previewStyle = React.useMemo(
    () => resolvePreviewStyle(customStyle, exportPresetId, hdrEnabled ? hdrLevel : null, styleOverrides),
    [customStyle, exportPresetId, hdrEnabled, hdrLevel, styleOverrides],
  );

  const reduce = useReducedMotion();
  const safePreviewIndex = processedSubs && processedSubs.length > 0
    ? Math.min(Math.max(previewIndex, 0), processedSubs.length - 1)
    : 0;

  const [showLightsExitTip, setShowLightsExitTip] = useState(false);
  const [slideshow, setSlideshow] = useState(true);
  // 唯一的右侧停靠面板（spec v1.1 §6）：所有工具栏选项都在这里打开，预览缩小但始终完整可见。
  const [dock, setDock] = useState<TheaterDockId | null>(() => (isSettingsOpen ? 'style' : null));
  const toggleDock = (id: TheaterDockId) => {
    const next = dock === id ? null : id;
    setDock(next);
    setIsSettingsOpen(next === 'style');
  };
  // 其他面板（如样式里的「另附 HDR 版」）请求切换停靠面板。
  useEffect(() => {
    const onOpen = (event: Event) => {
      const id = (event as CustomEvent<TheaterDockId>).detail;
      setDock(id);
      setIsSettingsOpen(id === 'style');
    };
    window.addEventListener('saiko:open-dock', onOpen);
    return () => window.removeEventListener('saiko:open-dock', onOpen);
  }, [setIsSettingsOpen]);
  // 特殊行导航（spec v1.1 §6.3）：分类标签 + 分类内翻页 + 时间轴刻度/高亮。
  // 辅助字幕策略与导出同一函数：被隐去的行在预览里不显示、不计入特殊行、方向键跳过。
  const auxMode = customStyle.auxiliaryMode || 'keep';
  const hiddenRows = React.useMemo(() => {
    const set = new Set<number>();
    (processedSubs ?? []).forEach((row, i) => { if (isHiddenByPolicy(row, auxMode)) set.add(i); });
    return set;
  }, [processedSubs, auxMode]);
  const special = React.useMemo(() => {
    const all = specialIndices(processedSubs ?? []);
    if (hiddenRows.size === 0) return all;
    const out = { ...all };
    (Object.keys(out) as SpecialKind[]).forEach((k) => { out[k] = all[k].filter((i) => !hiddenRows.has(i)); });
    return out;
  }, [processedSubs, hiddenRows]);
  const kinds = (Object.keys(SPECIAL_LABEL) as SpecialKind[]).filter((k) => special[k].length > 0);
  const [specialKind, setSpecialKind] = useState<SpecialKind | null>(null);
  const [pulse, setPulse] = useState<{ row: number; key: number } | null>(null);
  const pulseSeq = React.useRef(0);
  const goRow = (row: number) => {
    if (row < 0) return;
    setIsPreviewPlaying(false);
    setPreviewIndex(row);
    setJumpLineVal(String(row + 1));
    pulseSeq.current += 1;
    setPulse({ row, key: pulseSeq.current });
  };
  const pickKind = (kind: SpecialKind) => {
    setSpecialKind(kind);
    goRow(special[kind][0]);
  };
  const activeIdx = specialKind ? special[specialKind] : [];
  const specialFocus = Boolean(specialKind);
  const onSpecialHit = specialFocus && activeIdx.includes(safePreviewIndex);
  const dimMarks = specialFocus
    ? kinds.flatMap((kind) => (kind === specialKind ? [] : special[kind]))
    : undefined;
  const [coachSeen, setCoachSeen] = useState(true);
  useEffect(() => {
    try { setCoachSeen(localStorage.getItem('saiko_coach_special') === '1'); } catch { /* private mode */ }
  }, []);
  const dismissCoach = React.useCallback(() => {
    setCoachSeen(true);
    try { localStorage.setItem('saiko_coach_special', '1'); } catch { /* ignore */ }
  }, []);
  // 首次提示不常驻：8 秒后或第一次选类别后自动收起，并记住。
  useEffect(() => {
    if (coachSeen) return;
    const t = window.setTimeout(dismissCoach, 8000);
    return () => window.clearTimeout(t);
  }, [coachSeen, dismissCoach]);
  useEffect(() => { if (specialKind && !coachSeen) dismissCoach(); }, [specialKind, coachSeen, dismissCoach]);

  // 进入关灯时给短提示；开灯或卸载时清掉。
  useEffect(() => {
    if (!isLightsOff) {
      setShowLightsExitTip(false);
      return;
    }
    setShowLightsExitTip(true);
    const timer = window.setTimeout(() => setShowLightsExitTip(false), 3500);
    return () => window.clearTimeout(timer);
  }, [isLightsOff]);

  const handleBack = () => {
    setWorkflowStep(2);
  };

  // Preserve selected built-in cinema scenes (`amber-2046`, `starlight`, `midnight-rose`) cleanly.
  const activeCinemaScene = React.useMemo(() => {
    const normalized = normalizeCinemaSceneId(sceneBackground);
    return CINEMA_DEMO_SCENES.find((scene) => scene.key === normalized) ?? CINEMA_DEMO_SCENES[0];
  }, [sceneBackground]);
  useEffect(() => {
    const normalized = normalizeCinemaSceneId(sceneBackground);
    if (sceneBackground !== normalized && sceneBackground !== 'amber-2046' && sceneBackground !== 'starlight' && sceneBackground !== 'midnight-rose') {
      setSceneBackground(normalized);
    }
  }, [sceneBackground, setSceneBackground]);

  // If entering Theater on a single-line opening title card (index 0), jump once to the first real bilingual row.
  const didAutoFocusBilingualRef = React.useRef(false);
  useEffect(() => {
    if (didAutoFocusBilingualRef.current || !processedSubs?.length) return;
    didAutoFocusBilingualRef.current = true;
    const state = useStudioStore.getState();
    const cur = processedSubs[state.previewIndex];
    if (state.previewIndex === 0 && cur && !cur.text.includes('\n')) {
      const bilingualIdx = processedSubs.findIndex((row) => row.type === 'merged' && row.text.includes('\n'));
      if (bilingualIdx > 0) {
        setPreviewIndex(bilingualIdx);
        setJumpLineVal(String(bilingualIdx + 1));
      }
    }
  }, [processedSubs, setPreviewIndex, setJumpLineVal]);

  const applyRecommendedPalette = React.useCallback((palette: CinemaSubtitlePalette) => {
    const patch = paletteToStylePatch(palette);
    if (EXPORT_PRESETS[exportPresetId]?.style) {
      setStyleOverrides(patch);
    } else {
      setCustomStyle({ ...customStyle, ...patch });
    }
  }, [exportPresetId, setStyleOverrides, setCustomStyle, customStyle]);

  useEffect(() => {
    if (!dock) return;
    const handleEscape = (event: KeyboardEvent) => {
      // 关灯优先吃掉 Esc；再按一次才关面板。
      if (useStudioStore.getState().isLightsOff) return;
      if (event.key === 'Escape') { setDock(null); setIsSettingsOpen(false); }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [dock, setIsSettingsOpen]);

  // ── 关灯模式退出规则 ────────────────────────────────────────────
  // Esc / 点击暗幕 / 再按 L → 退出；离开放映厅 → 复位。
  // 样式抽屉可与关灯共存（夜光 LCD 侧栏）；不再因开抽屉强制开灯。
  useEffect(() => () => setLightsOff(false), [setLightsOff]);

  // 放映厅键盘操作：← / → 切行，空格播放暂停，L 关灯。
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches('input, textarea, select, [contenteditable="true"]')) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const state = useStudioStore.getState();
      const subs = state.processedSubs;

      if (event.key === 'Escape' && state.isLightsOff) {
        event.preventDefault();
        setLightsOff(false);
        return;
      }
      if (event.key === 'l' || event.key === 'L') {
        event.preventDefault();
        setLightsOff(!state.isLightsOff);
        return;
      }
      if (!subs || subs.length === 0) return;

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const delta = event.key === 'ArrowLeft' ? -1 : 1;
        const mode = state.customStyle.auxiliaryMode || 'keep';
        let next = state.previewIndex;
        for (let i = state.previewIndex + delta; i >= 0 && i < subs.length; i += delta) {
          if (!isHiddenByPolicy(subs[i], mode)) { next = i; break; }
        }
        setIsPreviewPlaying(false);
        setPreviewIndex(next);
        setJumpLineVal(String(next + 1));
        return;
      }
      if (event.key === ' ') {
        event.preventDefault();
        setIsPreviewPlaying(!state.isPreviewPlaying);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [setLightsOff, setIsPreviewPlaying, setPreviewIndex, setJumpLineVal]);

  // 转换数据格式
  const subtitleSlot: SubtitleDataSlot = processedSubs
    ? { status: 'ready', data: hiddenRows.size ? processedSubs.map((row, i) => (hiddenRows.has(i) ? { ...row, text: '' } : row)) : processedSubs }
    : { status: 'idle' };

  let backdropSlot: BackdropSlot;
  // Slideshow: with several stills, the still advances with the timeline position.
  const slideUrl = slideshow && tmdbBackdrop && tmdbBackdropList.length > 1
    ? tmdbBackdropList[slideIndexFor(safePreviewIndex, processedSubs?.length ?? 0, tmdbBackdropList.length)]
    : null;
  if (slideUrl || tmdbBackdrop) {
    backdropSlot = { type: 'tmdb', backdropUrl: (slideUrl || tmdbBackdrop) as string };
  } else {
    backdropSlot = { type: 'preset', name: sceneBackground };
  }

  return (
    <div className="relative flex h-full w-full flex-1 flex-col overflow-hidden">
      
      {/* 顶部导航栏 */}
      <div className="relative z-[var(--z-raised)] flex flex-col gap-2 border-b border-[var(--v4-line)] bg-[var(--v4-canvas-raised)] px-3 py-2 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
            type="button"
            className="ui-action ui-action--secondary ui-action--icon"
            onClick={handleBack}
            aria-label="返回工作台"
          >
            <ChevronLeft className="w-4 h-4" />
            </button>
          
            <div>
              <h2 className="ds-head">字幕预览</h2>
              <p className="ds-meta">{theaterAspect} · {tmdbBackdrop ? '影片剧照' : `内置影院 · ${activeCinemaScene.name}`}</p>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center justify-end gap-2">
            <TheaterSystemChrome dock={dock} onToggle={toggleDock} />
            <DockToggle id="style" active={dock} onToggle={toggleDock} icon={<SlidersHorizontal className="h-4 w-4 stroke-[2]" aria-hidden="true" />} label="样式" />
            <DockToggle id="export" active={dock} onToggle={toggleDock} icon={<SquareArrowRightExit className="h-4 w-4" aria-hidden="true" />} label="导出选项" />
          </div>
        </div>
      </div>

      {/* 主体：关灯时整块（预览 + 夜光侧栏）提到暗幕之上 */}
        <div
          data-paper={isLightsOff ? 'theater' : undefined}
          className={`flex-1 flex min-h-0 flex-col overflow-hidden relative lg:flex-row ${isLightsOff ? 'lights-off-stage' : ''}`}
        >
        {/* L0 舞台：隔离内部 z，避免电视框压过样式面板 */}
        <div
          className={`relative z-[var(--z-theater-stage)] isolate flex min-w-0 flex-1 flex-col items-center justify-center gap-2.5 p-3 md:p-5 xl:p-6${specialFocus ? ' theater-stage--focus' : ''}`}
          data-special-focus={specialKind ?? undefined}
        >
          {/* 推荐字幕模板条：置于仿真电视屏幕上方，一键套用并直接映射导出配色 */}
          {!isLightsOff && (
            <div
              className="flex w-full max-w-[1080px] shrink-0 items-center justify-between gap-2 rounded-[var(--pt-radius-lg)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] px-2.5 py-1.5 shadow-[var(--studio-elev-card)]"
              data-testid="theater-recommended-styles"
            >
              <span className="inline-flex shrink-0 items-center gap-1.5 px-1 text-xs font-semibold text-[var(--ink-muted)]">
                <Palette className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                <span className="hidden sm:inline">推荐样式</span>
              </span>

              <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scrollbar-none">
                {CINEMA_SUBTITLE_PALETTES.map((palette) => {
                  const isActive =
                    previewStyle.zhColor.toUpperCase() === palette.zhColor.toUpperCase()
                    && previewStyle.enColor.toUpperCase() === palette.enColor.toUpperCase();
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => applyRecommendedPalette(palette)}
                      data-theater-preset={palette.id}
                      aria-pressed={isActive}
                      title={`${palette.name} · ${palette.tagline}`}
                      className={`v4-focus-ring relative flex shrink-0 cursor-pointer items-center gap-2 rounded-[var(--pt-radius-md)] border px-2 py-1 text-left transition-colors ${
                        isActive
                          ? 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--ink-strong)]'
                          : 'border-[var(--rule-hair)] bg-[var(--paper-sunken)] text-[var(--ink-body)] hover:border-[var(--rule-strong)] hover:bg-[var(--paper-raised)]'
                      }`}
                    >
                      <span
                        className="flex h-6 w-9 shrink-0 flex-col items-center justify-center rounded-[4px] border border-white/15 leading-none"
                        style={{ backgroundImage: palette.previewBg }}
                        aria-hidden="true"
                      >
                        <span className="text-[9px] font-bold" style={{ color: palette.zhColor }}>中</span>
                        <span className="text-[6.5px] font-medium" style={{ color: palette.enColor }}>En</span>
                      </span>
                      <span className="whitespace-nowrap text-xs font-semibold">{palette.name}</span>
                      {isActive && (
                        <motion.span
                          layoutId={reduce ? undefined : 'theater-rec-style'}
                          transition={reduce ? { duration: 0 } : springNoBounce(MOTION_S.fast)}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[var(--accent)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {dock !== 'style' && (
                <button
                  type="button"
                  onClick={() => toggleDock('style')}
                  className="ui-action ui-action--quiet shrink-0 !h-7 !px-2 text-xs"
                >
                  更多微调
                </button>
              )}
            </div>
          )}

          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <SimulatorBoundary>
              <SimulatorWithClock
                subtitle={subtitleSlot}
                backdrop={backdropSlot}
                style={previewStyle}
                previewIndex={safePreviewIndex}
                theaterAspect={theaterAspect}
                guides={{ show: showGuides, temp: tempShowGuides }}
                cueDimmed={specialFocus && !onSpecialHit}
              />
            </SimulatorBoundary>
          </div>

          {/* 特殊行导航：空分类不显示；无任何特殊行时整条隐藏 */}
          {kinds.length > 0 && (
            <div className="theater-special-nav flex w-full max-w-[1080px] flex-wrap items-center gap-2 px-1" role="toolbar" aria-label="特殊行导航">
              <div className="flex flex-wrap items-center gap-1.5">
                {kinds.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className="ds-chip"
                    aria-pressed={specialKind === kind}
                    data-kind={kind}
                    onClick={() => pickKind(kind)}
                    title={`定位到第一处${SPECIAL_LABEL[kind]}`}
                  >
                    {SPECIAL_LABEL[kind]}
                    <span className="ds-chip__count">{special[kind].length}</span>
                  </button>
                ))}
              </div>
              <AnimatePresence initial={false}>
                {specialKind && (
                  <motion.div
                    key="special-pager"
                    initial={reduce ? false : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduce ? undefined : { opacity: 0, x: -4 }}
                    transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                    className="ds-pager"
                    role="group"
                    aria-label={`${SPECIAL_LABEL[specialKind]}翻页`}
                  >
                    <button type="button" className="ds-pager__btn" aria-label="上一处" onClick={() => goRow(stepSpecial(activeIdx, safePreviewIndex, -1))}>‹</button>
                    <span className="ds-pager__pos" aria-live="polite">{pagerOrdinal(activeIdx, safePreviewIndex)} / {activeIdx.length}</span>
                    <button type="button" className="ds-pager__btn" aria-label="下一处" onClick={() => goRow(stepSpecial(activeIdx, safePreviewIndex, 1))}>›</button>
                  </motion.div>
                )}
              </AnimatePresence>
              {!coachSeen && (
                <p className="ds-coach" role="note">
                  <span>点类别定位特殊行，‹ › 逐处查看</span>
                  <button type="button" className="ds-coach__close" aria-label="不再提示" onClick={dismissCoach}>知道了</button>
                </p>
              )}
            </div>
          )}

          {/* 播放条：几何避让由抽屉 bottom 让出，禁止临时抬 z。 */}
            <div className="theater-stage-chrome relative flex w-full max-w-[1080px] shrink-0 px-1">
            <TimelineControls
              variant="theater"
              theaterChrome={{
                lightsOff: isLightsOff,
                marks: specialFocus ? activeIdx : undefined,
                dimMarks,
                pulse,
                playheadDim: specialFocus && !onSpecialHit,
              }}
            />
          </div>
        </div>

        {/* 停靠面板：文档流内的兄弟节点（不是浮层），预览随之缩小、保持比例、不被遮挡。 */}
        <AnimatePresence initial={false}>
          {dock && (
            <motion.aside
              key="theater-dock"
              id="theater-dock"
              data-paper={isLightsOff ? 'theater' : undefined}
              className="theater-style-shell ds-dock"
              aria-label={DOCK_TITLES[dock]}
              initial={reduce ? false : { opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: 16, transition: { duration: MOTION_S.exit, ease: EASE_IN } }}
              transition={{ duration: reduce ? 0 : MOTION_S.base, ease: EASE_OUT }}
            >
              <header className="ds-dock__head">
                <h3 className="ds-head">{DOCK_TITLES[dock]}</h3>
                <button type="button" className="ui-action ui-action--secondary ui-action--icon" aria-label="关闭面板" onClick={() => { setDock(null); setIsSettingsOpen(false); }}>
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </header>
              <div className="ds-dock__body">
                <motion.div
                  key={dock}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                >
                  {dock === 'style' && <StyleSidebar tone="theater" embedded />}
                  {dock === 'export' && <ExportPanel onOpenStyle={() => toggleDock('style')} />}
                  {(dock === 'aspect' || dock === 'backdrop') && (
                    <TheaterDockOptions
                      panel={dock}
                      carouselOn={slideshow && dock === 'backdrop'}
                      onAdvanceStill={() => {
                        cycleBackdrop();
                        setSlideshow(false);
                      }}
                    />
                  )}
                  {dock === 'backdrop' && tmdbBackdropList.length > 1 && (
                    <label className="ds-check ds-dock__group" title={slideshow ? '按播放进度换剧照。点「下一张」会暂停。' : '按播放进度切换剧照'}>
                      <input type="checkbox" checked={slideshow} onChange={(e) => setSlideshow(e.target.checked)} />
                      剧照轮播
                    </label>
                  )}
                </motion.div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* 关灯暗幕：压暗双托盘与放映厅其余界面，点击即开灯 */}
      <OverlayPortal>
        <AnimatePresence>
          {isLightsOff && (
            <motion.button
              type="button"
              aria-label="点击空白处、按 Esc 或 L 退出关灯"
              title="点击空白处、按 Esc 或 L 退出关灯"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0, transition: { duration: MOTION_S.exit, ease: EASE_IN } }}
              transition={{ duration: reduce ? 0 : MOTION_S.slow, ease: EASE_OUT }}
              className="lights-off-scrim"
              onClick={() => setLightsOff(false)}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {isLightsOff && showLightsExitTip && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: reduce ? 0 : MOTION_S.base, ease: EASE_OUT }}
              data-paper="theater"
              className="lights-off-exit-tip pointer-events-none fixed bottom-8 left-1/2 z-[calc(var(--z-dim)+1)] w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 text-center"
            >
              <span className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-raised)] px-3 py-1.5 text-xs font-medium tracking-wide text-[var(--ink-strong)] shadow-[var(--pt-elev-float)]">
                点击空白处、按 Esc 或 L 退出关灯
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </OverlayPortal>
    </div>
  );
};
