'use client';

import React, { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  ArrowLeftRight,
  CheckCircle2,
  Film,
  Lock,
  SlidersHorizontal,
  TimerReset,
} from 'lucide-react';
import type { Subfile } from '@/store/useStudioStore';
import type { TmdbMetadata } from '@/store/types';
import { CINEMA_DEMO_SCENES } from '@/core/cinemaPresets';
import { diagnoseTrackPair } from '@/core/trackPreflight';
import { EASE_OUT, MOTION_S, springNoBounce } from '@/core/motion';
import { InfoHint } from '@/components/ui/InfoHint';

export type AlignmentMode = 'standard' | 'industrial';

const MODE_OPTIONS: Array<{ id: AlignmentMode; label: string; title: string }> = [
  { id: 'industrial', label: '自动对齐', title: '全局对齐搜索与偏移校正，兼容断句差异（推荐默认）' },
  { id: 'standard', label: '严格守轴', title: '不整体平移，只合并时间严格重叠的行' },
];

export const AlignmentModeShowcase: React.FC<{
  mode: AlignmentMode;
  onModeChange: (mode: AlignmentMode) => void;
  zhFile: Subfile | null;
  enFile: Subfile | null;
  zhCount: number;
  enCount: number;
  tmdbData: TmdbMetadata | null;
  tmdbBackdrop: string | null;
}> = ({
  mode,
  onModeChange,
  zhFile,
  enFile,
  zhCount,
  enCount,
  tmdbData,
  tmdbBackdrop,
}) => {
  const reduce = useReducedMotion();

  const report = useMemo(
    () => diagnoseTrackPair(zhFile?.text || '', enFile?.text || ''),
    [zhFile?.text, enFile?.text],
  );

  const displayZh = report.zhCount || zhCount;
  const displayEn = report.enCount || enCount;
  const lineDiff = Math.abs(displayZh - displayEn);
  const bgImage = tmdbBackdrop || tmdbData?.backdropUrl || tmdbData?.posterUrl || null;

  const isStrict = mode === 'standard';
  const offsetSeconds = (report.offsetMs / 1000).toFixed(2);
  const offsetSigned = `${report.offsetMs >= 0 ? '+' : ''}${offsetSeconds}s`;

  let statusLabel = '时间轴吻合';
  let StatusIcon = CheckCircle2;
  let statusToneClass = 'text-[var(--state-success)]';
  let summaryCopy = `双轨时间高度同步，预计可配对约 ${report.estimatedPairRate}%；进入工作台后仍可切换策略。`;

  if (report.status === 'shifted') {
    statusLabel = `检测到偏移 ${offsetSigned}`;
    StatusIcon = TimerReset;
    statusToneClass = 'text-[var(--state-warning)]';
    summaryCopy = isStrict
      ? `副轨整体偏移 ${offsetSigned}；当前「严格守轴」不自动平移，将仅按原始时间重叠合并。`
      : `已自动识别副轨稳定偏移 ${offsetSigned}（置信 ${Math.round(report.offsetConfidence * 100)}%），合轴时将自动对齐。`;
  } else if (report.status === 'diverged') {
    statusLabel = '存在版本或断句差异';
    StatusIcon = Activity;
    statusToneClass = 'text-[var(--accent-text)]';
    summaryCopy = isStrict
      ? `直接时间重叠率约 ${report.rawPairRate}%，严格守轴会保留更多未配对单行，建议核对后再导出。`
      : `全局搜索预计可配对约 ${report.estimatedPairRate}%（已吸收一拆二与删减差异）。`;
  } else if (isStrict) {
    summaryCopy = `按严格重叠时间窗合轴（预计约 ${report.rawPairRate}%），不改动原始分段与全局偏移。`;
  }

  return (
    <div className="ds-section" data-testid="alignment-showcase">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h4 className="ds-head">双轨体检</h4>
          <InfoHint label="双轨体检与对齐策略说明" side="right">
            本机预先采样比对两轨时间轴。默认「自动对齐」兼顾全局偏移校正与断句差异；如需完全保留原始切轴，可切换「严格守轴」，进入工作台后也能随时切换。
          </InfoHint>
        </div>

        <div
          className="inline-flex h-8 items-center rounded-[var(--pt-radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] p-0.5"
          role="radiogroup"
          aria-label="对齐策略"
        >
          {MODE_OPTIONS.map((option) => {
            const active = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                title={option.title}
                onClick={() => onModeChange(option.id)}
                className={`v4-focus-ring relative inline-flex h-7 cursor-pointer items-center gap-1 rounded-[calc(var(--pt-radius-md)-2px)] px-2.5 text-xs font-semibold transition-colors ${
                  active ? 'text-[var(--ink-strong)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-strong)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={reduce ? undefined : 'align-mode-active'}
                    transition={reduce ? { duration: 0 } : springNoBounce(MOTION_S.fast)}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[calc(var(--pt-radius-md)-2px)] border border-[var(--accent-line)] bg-[var(--paper-raised)]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1">
                  {option.id === 'standard' && <Lock className="h-3 w-3 opacity-75" aria-hidden="true" />}
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-raised)] p-3 shadow-[var(--studio-elev-card)]">
        <div className="grid grid-cols-1 items-center gap-3.5 md:grid-cols-[auto_minmax(0,1fr)]">
          {/* Left: Authentic 16:9 Cinema Frame echoing Act 1 HomepageHeroStage */}
          <div
            className="relative aspect-video w-full overflow-hidden rounded-[10px] border border-white/12 bg-[#0a0c10] shadow-[0_10px_26px_rgba(10,12,18,0.28)] md:w-[272px]"
          >
            <div
              className="absolute inset-0"
              style={
                bgImage
                  ? {
                      backgroundImage: `url(${bgImage})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center 25%',
                    }
                  : {
                      backgroundImage: CINEMA_DEMO_SCENES[0].background,
                    }
              }
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(8,10,14,0.58) 0%, rgba(8,10,14,0.10) 36%, rgba(8,10,14,0.24) 58%, rgba(8,10,14,0.88) 100%)',
              }}
            />

            {/* Act-1-style floating cinema HUD */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-2.5 pt-2">
              <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/14 bg-black/55 px-2 py-0.5 text-[10.5px] font-medium text-white/90 backdrop-blur-sm">
                <Film className="h-3 w-3 shrink-0 text-[#F7D98C]" aria-hidden="true" />
                <span className="truncate max-w-[140px]">
                  {tmdbData?.title ? `${tmdbData.title}${tmdbData.year ? ` (${tmdbData.year})` : ''}` : '16:9 银幕预览'}
                </span>
              </span>
              <span className="shrink-0 rounded-full border border-white/14 bg-black/55 px-2 py-0.5 font-mono text-[10px] tabular-nums text-white/90 backdrop-blur-sm">
                预计 {isStrict ? report.rawPairRate : report.estimatedPairRate}%
              </span>
            </div>

            {/* Crisp cinema subtitles anchored to lower third */}
            <div className="absolute inset-x-3 bottom-2.5 z-10 flex flex-col items-center text-center">
              <p
                className="line-clamp-1 text-[13px] font-semibold tracking-[0.02em] text-[#F7D98C]"
                style={{
                  textShadow: '0 1px 2px rgba(0,0,0,0.95), 0 3px 10px rgba(0,0,0,0.72)',
                }}
              >
                {report.samplePair?.zh || '正在读取主字幕对话样本…'}
              </p>
              <p
                className="mt-0.5 line-clamp-1 text-[10.5px] font-medium tracking-[0.01em] text-[#F3F6FA]/95"
                style={{
                  textShadow: '0 1px 2px rgba(0,0,0,0.95), 0 2px 8px rgba(0,0,0,0.72)',
                }}
              >
                {report.samplePair?.en || 'Secondary line locks in sync below.'}
              </p>
            </div>
          </div>

          {/* Right: Live Telemetry + Kinetic Track Schematic */}
          <div className="flex min-w-0 flex-col justify-between gap-2.5 px-1 py-0.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusToneClass}`}>
                <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-[var(--ink-strong)]">{statusLabel}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                <span>主 {displayZh}</span>
                <ArrowLeftRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                <span>副 {displayEn}</span>
                {lineDiff > 0 && <span>(差 {lineDiff})</span>}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {!isStrict ? (
                <motion.div
                  key="industrial-visual"
                  initial={reduce ? false : { opacity: 0, x: 4 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -4 }}
                  transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                  className="flex flex-col gap-2"
                >
                  <div className="relative rounded-[var(--pt-radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2.5 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-[26%] rounded-[3px] bg-[var(--accent)]" />
                      <span className="h-2 w-[38%] rounded-[3px] bg-[var(--accent)]" />
                      <span className="h-2 w-[24%] rounded-[3px] bg-[var(--accent)]" />
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <motion.span
                        initial={reduce ? false : { x: report.status === 'shifted' ? 8 : -4 }}
                        animate={{ x: 0 }}
                        transition={{ duration: reduce ? 0 : 0.35, ease: EASE_OUT }}
                        className="h-2 w-[26%] rounded-[3px] bg-[var(--ink-muted)]/60"
                      />
                      <motion.span
                        initial={reduce ? false : { x: report.status === 'shifted' ? 8 : -2 }}
                        animate={{ x: 0 }}
                        transition={{ duration: reduce ? 0 : 0.35, delay: 0.04, ease: EASE_OUT }}
                        className="h-2 w-[18%] rounded-[3px] bg-[var(--ink-muted)]/60"
                      />
                      <motion.span
                        initial={reduce ? false : { x: report.status === 'shifted' ? 8 : -2 }}
                        animate={{ x: 0 }}
                        transition={{ duration: reduce ? 0 : 0.35, delay: 0.08, ease: EASE_OUT }}
                        className="h-2 w-[18%] rounded-[3px] bg-[var(--ink-muted)]/60"
                      />
                      <motion.span
                        initial={reduce ? false : { x: report.status === 'shifted' ? 8 : 0 }}
                        animate={{ x: 0 }}
                        transition={{ duration: reduce ? 0 : 0.35, delay: 0.12, ease: EASE_OUT }}
                        className="h-2 w-[24%] rounded-[3px] bg-[var(--ink-muted)]/60"
                      />
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ink-muted)]">{summaryCopy}</p>
                </motion.div>
              ) : (
                <motion.div
                  key="strict-visual"
                  initial={reduce ? false : { opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: 4 }}
                  transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                  className="flex flex-col gap-2"
                >
                  <div className="relative rounded-[var(--pt-radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2.5 py-2">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((idx) => (
                        <span key={`sz-${idx}`} className="h-2 rounded-[3px] bg-[var(--accent)]" />
                      ))}
                    </div>
                    <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((idx) => (
                        <span
                          key={`se-${idx}`}
                          className={`h-2 rounded-[3px] ${
                            idx === 2 && report.status !== 'synced'
                              ? 'border border-dashed border-[var(--ink-muted)]/50 bg-transparent'
                              : 'bg-[var(--ink-muted)]/55'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="inline-flex items-start gap-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                    <SlidersHorizontal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-faint)]" aria-hidden="true" />
                    <span>{summaryCopy}</span>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};
