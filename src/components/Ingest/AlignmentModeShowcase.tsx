'use client';

import React, { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Film, Sparkles, SlidersHorizontal, ArrowLeftRight } from 'lucide-react';
import { parseSrt } from '@/utils/subtitleCore';
import type { Subfile } from '@/store/useStudioStore';
import type { TmdbMetadata } from '@/store/types';
import { CINEMA_DEMO_SCENES } from '@/core/cinemaPresets';
import { EASE_OUT, MOTION_S } from '@/core/motion';

export type AlignmentMode = 'standard' | 'industrial';

const cleanCueText = (raw: string): string =>
  raw
    .replace(/\{[^}]*\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\\N/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const extractSampleCue = (file: Subfile | null | undefined): string | null => {
  if (!file?.text) return null;
  if (file.text.includes('[Events]') && file.text.includes('Dialogue:')) {
    const lines = file.text
      .split('\n')
      .filter((line: string) => line.trim().startsWith('Dialogue:'));
    if (lines.length === 0) return null;
    const pick = lines[Math.min(lines.length - 1, Math.floor(lines.length * 0.16))];
    const parts = pick.split(',');
    const body = parts.slice(9).join(',');
    return cleanCueText(body) || null;
  }
  try {
    const cues = parseSrt(file.text);
    if (cues.length === 0) return null;
    const pick = cues[Math.min(cues.length - 1, Math.floor(cues.length * 0.16))];
    return cleanCueText(pick.text) || null;
  } catch {
    return null;
  }
};

export const AlignmentModeShowcase: React.FC<{
  mode: AlignmentMode;
  zhFile: Subfile | null;
  enFile: Subfile | null;
  zhCount: number;
  enCount: number;
  tmdbData: TmdbMetadata | null;
  tmdbBackdrop: string | null;
}> = ({
  mode,
  zhFile,
  enFile,
  zhCount,
  enCount,
  tmdbData,
  tmdbBackdrop,
}) => {
  const reduce = useReducedMotion();

  const samplePair = useMemo(() => {
    const zh = extractSampleCue(zhFile);
    const en = extractSampleCue(enFile);
    return {
      zh: zh || '这是主字幕对白示例效果，合轴后将与副字幕精准匹配。',
      en: en || 'Secondary dialogue stays crisp and time-locked below.',
    };
  }, [zhFile, enFile]);

  const bgImage = tmdbBackdrop || tmdbData?.backdropUrl || tmdbData?.posterUrl || null;
  const lineDiff = Math.abs(zhCount - enCount);
  const diffRatio = Math.max(zhCount, enCount) > 0
    ? lineDiff / Math.max(zhCount, enCount)
    : 0;
  const isLargeDiff = diffRatio > 0.08 && lineDiff > 12;

  return (
    <div
      className="mt-2 overflow-hidden rounded-[var(--pt-radius-lg)] border border-[var(--rule-hair)] bg-[var(--paper-raised)]"
      data-testid="alignment-showcase"
    >
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* Left: Live TMDB Cinema Backdrop + Real Sample Dialogue Pair */}
        <div
          className="relative flex min-h-[126px] flex-col justify-between overflow-hidden bg-[#12100e] px-3.5 py-3 text-white"
          style={
            bgImage
              ? {
                  backgroundImage: `linear-gradient(180deg, rgba(16,14,12,0.52) 0%, rgba(16,14,12,0.28) 45%, rgba(16,14,12,0.88) 100%), url(${bgImage})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center 25%',
                }
              : {
                  backgroundImage: `linear-gradient(180deg, rgba(14,12,10,0.42) 0%, rgba(14,12,10,0.82) 100%), ${CINEMA_DEMO_SCENES[0].background}`,
                }
          }
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-white/80">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
              <Film className="h-3.5 w-3.5 shrink-0 text-[#F7D98C]" aria-hidden="true" />
              <span className="truncate">
                {tmdbData?.title ? `${tmdbData.title}${tmdbData.year ? ` (${tmdbData.year})` : ''}` : '双语合轴成片效果示例'}
              </span>
            </span>
            <span className="shrink-0 rounded bg-white/12 px-1.5 py-0.5 font-mono text-[10px] text-white/90">
              双轨预览
            </span>
          </div>

          <div className="mt-4 text-center">
            <p
              className="line-clamp-1 text-[13.5px] font-semibold tracking-wide text-[#F7D98C]"
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}
            >
              {samplePair.zh}
            </p>
            <p
              className="mt-0.5 line-clamp-1 text-[11.5px] font-medium text-[#F4F1EA]/90"
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}
            >
              {samplePair.en}
            </p>
          </div>
        </div>

        {/* Right: Kinetic Mode Explanation + Live Line Count Comparison */}
        <div className="flex flex-col justify-between gap-2.5 border-t border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-3.5 md:border-l md:border-t-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-strong)]">
              {mode === 'standard' ? (
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
              ) : (
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
              )}
              <span>{mode === 'standard' ? '智能时间窗配对' : '精校全局搜索对齐'}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
              <span>主 {zhCount}</span>
              <ArrowLeftRight className="h-3 w-3 opacity-70" aria-hidden="true" />
              <span>副 {enCount}</span>
              {lineDiff > 0 && (
                <span className={isLargeDiff ? 'text-[var(--state-warning)] font-semibold' : ''}>
                  (差 {lineDiff})
                </span>
              )}
            </span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {mode === 'standard' ? (
              <motion.div
                key="standard"
                initial={reduce ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: 6 }}
                transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                className="flex flex-col gap-2"
              >
                {/* Paired 1:1 Track Schematic */}
                <div className="relative rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2.5 py-2">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 3].map((idx) => (
                      <motion.span
                        key={`z-${idx}`}
                        initial={reduce ? false : { opacity: 0.5, scaleX: 0.9 }}
                        animate={{ opacity: 1, scaleX: 1 }}
                        transition={{ delay: reduce ? 0 : idx * 0.04, duration: 0.2 }}
                        className="h-2 rounded-[2px] bg-[var(--accent)]"
                      />
                    ))}
                  </div>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 3].map((idx) => (
                      <motion.span
                        key={`e-${idx}`}
                        initial={reduce ? false : { opacity: 0.5, scaleX: 0.9 }}
                        animate={{ opacity: 1, scaleX: 1 }}
                        transition={{ delay: reduce ? 0 : 0.08 + idx * 0.04, duration: 0.2 }}
                        className="h-2 rounded-[2px] bg-[var(--ink-muted)]/55"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  按重叠时间窗就近配对；若检测到整体偏移或孤立行过多，自动升级至精校引擎。
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="industrial"
                initial={reduce ? false : { opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: -6 }}
                transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                className="flex flex-col gap-2"
              >
                {/* Offset + 1:N DP Re-alignment Schematic */}
                <div className="relative rounded-[var(--pt-radius-sm)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-[26%] rounded-[2px] bg-[var(--accent)]" />
                    <span className="h-2 w-[38%] rounded-[2px] bg-[var(--accent)]" />
                    <span className="h-2 w-[24%] rounded-[2px] bg-[var(--accent)]" />
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 pl-3">
                    <motion.span
                      animate={reduce ? undefined : { x: [-6, 0] }}
                      transition={{ duration: 0.35, ease: EASE_OUT }}
                      className="h-2 w-[26%] rounded-[2px] bg-[var(--ink-muted)]/60"
                    />
                    <motion.span
                      animate={reduce ? undefined : { x: [-4, 0] }}
                      transition={{ duration: 0.35, delay: 0.05, ease: EASE_OUT }}
                      className="h-2 w-[18%] rounded-[2px] bg-[var(--ink-muted)]/60"
                    />
                    <motion.span
                      animate={reduce ? undefined : { x: [-4, 0] }}
                      transition={{ duration: 0.35, delay: 0.1, ease: EASE_OUT }}
                      className="h-2 w-[18%] rounded-[2px] bg-[var(--ink-muted)]/60"
                    />
                    <motion.span
                      animate={reduce ? undefined : { x: [-2, 0] }}
                      transition={{ duration: 0.35, delay: 0.14, ease: EASE_OUT }}
                      className="h-2 w-[24%] rounded-[2px] bg-[var(--ink-muted)]/60"
                    />
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  全局动态规划搜索并估算全局偏移 Δt，稳健吸收插删台词与一拆二断句差异。
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
