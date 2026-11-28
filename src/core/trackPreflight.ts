/**
 * Lightweight local dual-track preflight diagnosis for Stage 3 UI.
 * Runs synchronously in browser memory (zero network) to replace manual
 * "智能 vs 精校" guesswork with real timing diagnostics & a paired dialogue sample.
 */
import { isFilmOpeningCreditCard, isSubtitleCreditText } from '../utils/subtitle/analysis';
import { calculateOverlapRatio, isTemporalCueMatch } from '../utils/subtitle/engine';
import { msToTime, timeToMs } from '../utils/subtitle/model';
import { estimateGlobalOffsetFromStarts } from '../utils/timeline/offsetDiagnosis';

export type TrackPreflightStatus = 'synced' | 'shifted' | 'diverged' | 'single';

export interface TrackSamplePair {
  zh: string;
  en: string;
  ts: string;
}

export interface TrackPreflightReport {
  status: TrackPreflightStatus;
  zhCount: number;
  enCount: number;
  lineDiff: number;
  /** 0–100 estimated pair rate after accounting for any detected stable offset. */
  estimatedPairRate: number;
  /** 0–100 raw overlap pair rate without offset shifting (helps decide A/B value). */
  rawPairRate: number;
  offsetMs: number;
  offsetApplied: boolean;
  offsetConfidence: number;
  samplePair: TrackSamplePair | null;
}

interface LightCue {
  start: number;
  end: number;
  text: string;
}

const cleanLightText = (raw: string): string =>
  (raw || '')
    .replace(/\{[^}]*\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\\N|\\n/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const SRT_TS_RE = /(\d{1,2}:\d{2}:\d{2}[,.]\d{2,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{2,3})/;

function assClockToMs(clock: string): number {
  const m = clock.trim().match(/^(\d+):(\d{1,2}):(\d{1,2})[.:](\d{1,3})$/);
  if (!m) return NaN;
  const h = Number.parseInt(m[1], 10);
  const min = Number.parseInt(m[2], 10);
  const sec = Number.parseInt(m[3], 10);
  const fracRaw = m[4];
  const ms = fracRaw.length === 3
    ? Number.parseInt(fracRaw, 10)
    : Number.parseInt((fracRaw + '000').slice(0, 3), 10);
  return (h * 3600 + min * 60 + sec) * 1000 + ms;
}

function parseLightCues(text: string): LightCue[] {
  if (!text) return [];
  const cues: LightCue[] = [];
  if (text.includes('[Events]') && text.includes('Dialogue:')) {
    const lines = text.split(/\r?\n/);
    let formatKeys: string[] = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (line.startsWith('Format:')) {
        formatKeys = line.slice(7).split(',').map((k) => k.trim().toLowerCase());
        continue;
      }
      if (!line.startsWith('Dialogue:')) continue;
      const parts = raw.split(',');
      const startIdx = formatKeys.indexOf('start') >= 0 ? formatKeys.indexOf('start') : 1;
      const endIdx = formatKeys.indexOf('end') >= 0 ? formatKeys.indexOf('end') : 2;
      const textIdx = formatKeys.indexOf('text') >= 0 ? formatKeys.indexOf('text') : 9;
      if (parts.length <= textIdx) continue;
      const start = assClockToMs(parts[startIdx] || '');
      const end = assClockToMs(parts[endIdx] || '');
      const body = cleanLightText(parts.slice(textIdx).join(','));
      if (Number.isFinite(start) && Number.isFinite(end) && end > start && body) {
        cues.push({ start, end, text: body });
      }
    }
    return cues.sort((a, b) => a.start - b.start || a.end - b.end);
  }

  const lines = text.replace(/[\uFEFF\u200B]/g, '').split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    const match = line.match(SRT_TS_RE);
    if (!match) {
      i += 1;
      continue;
    }
    const start = timeToMs(match[1]);
    const end = timeToMs(match[2]);
    i += 1;
    const bodyLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (!cur || SRT_TS_RE.test(cur)) break;
      if (/^\d+$/.test(cur) && i + 1 < lines.length && SRT_TS_RE.test(lines[i + 1].trim())) break;
      bodyLines.push(cur);
      i += 1;
    }
    const body = cleanLightText(bodyLines.join(' '));
    if (Number.isFinite(start) && Number.isFinite(end) && end > start && body) {
      cues.push({ start, end, text: body });
    }
  }
  return cues.sort((a, b) => a.start - b.start || a.end - b.end);
}

function lowerBoundStart(cues: LightCue[], targetMs: number): number {
  let lo = 0;
  let hi = cues.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].start < targetMs) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function findBestMatch(
  cue: LightCue,
  sortedTarget: LightCue[],
  shiftMs: number,
): LightCue | null {
  if (sortedTarget.length === 0) return null;
  const shiftedStart = cue.start + shiftMs;
  const shiftedEnd = cue.end + shiftMs;
  const idx = lowerBoundStart(sortedTarget, shiftedStart - 2500);
  let best: LightCue | null = null;
  let bestScore = -1;
  for (let j = idx; j < sortedTarget.length; j += 1) {
    const cand = sortedTarget[j];
    if (cand.start > shiftedEnd + 2500) break;
    const overlap = calculateOverlapRatio(cue.start, cue.end, cand.start - shiftMs, cand.end - shiftMs);
    const diff = Math.abs(cue.start - (cand.start - shiftMs));
    if (!isTemporalCueMatch(overlap, diff)) continue;
    const score = overlap * 10 - diff / 500;
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

const isSampleWorthy = (text: string): boolean => {
  if (!text || text.length < 2) return false;
  if (/^[\[(（【♪♫]/.test(text)) return false;
  if (isSubtitleCreditText(text) || isFilmOpeningCreditCard(text)) return false;
  if (/^《[^》]{1,36}》$/.test(text)) return false;
  return true;
};

function measureMatchRate(
  sampledPrimary: LightCue[],
  sortedSecondary: LightCue[],
  shiftMs: number,
): number {
  if (sampledPrimary.length === 0 || sortedSecondary.length === 0) return 0;
  let hits = 0;
  for (const cue of sampledPrimary) {
    if (findBestMatch(cue, sortedSecondary, shiftMs)) hits += 1;
  }
  return Math.round((hits / sampledPrimary.length) * 100);
}

/**
 * Diagnose compatibility, global offset, and pick a temporally matched dialogue pair
 * between primary (`zhText`) and secondary (`enText`) subtitle files.
 */
export function diagnoseTrackPair(zhText: string, enText: string): TrackPreflightReport {
  const zhCues = parseLightCues(zhText);
  const enCues = parseLightCues(enText);
  const zhCount = zhCues.length;
  const enCount = enCues.length;
  const lineDiff = Math.abs(zhCount - enCount);

  if (zhCount === 0 || enCount === 0) {
    const firstZh = zhCues.find((c) => isSampleWorthy(c.text)) ?? zhCues[0] ?? null;
    const firstEn = enCues.find((c) => isSampleWorthy(c.text)) ?? enCues[0] ?? null;
    return {
      status: 'single',
      zhCount,
      enCount,
      lineDiff,
      estimatedPairRate: zhCount > 0 ? 100 : 0,
      rawPairRate: zhCount > 0 ? 100 : 0,
      offsetMs: 0,
      offsetApplied: false,
      offsetConfidence: 0,
      samplePair: firstZh && firstEn
        ? {
            zh: firstZh.text,
            en: firstEn.text,
            ts: `${msToTime(firstZh.start)} --> ${msToTime(firstZh.end)}`,
          }
        : firstZh
          ? { zh: firstZh.text, en: '', ts: `${msToTime(firstZh.start)} --> ${msToTime(firstZh.end)}` }
          : null,
    };
  }

  const diagnosis = estimateGlobalOffsetFromStarts(
    zhCues.map((c) => c.start),
    enCues.map((c) => c.start),
  );
  const offsetApplied = diagnosis.shouldApply;
  const appliedShift = offsetApplied ? diagnosis.offsetMs : 0;

  const sampleTarget = Math.min(160, zhCues.length);
  const sampled: LightCue[] = [];
  for (let i = 0; i < sampleTarget; i += 1) {
    const idx = Math.round((i / Math.max(1, sampleTarget - 1)) * (zhCues.length - 1));
    sampled.push(zhCues[idx]);
  }

  const rawPairRate = measureMatchRate(sampled, enCues, 0);
  const estimatedPairRate = offsetApplied
    ? measureMatchRate(sampled, enCues, appliedShift)
    : rawPairRate;

  // Pick a true temporally matched spoken-dialogue pair near 16%..40% of the track
  const startPick = Math.floor(zhCues.length * 0.16);
  const endPick = Math.min(zhCues.length, Math.max(startPick + 24, Math.floor(zhCues.length * 0.45)));
  let samplePair: TrackSamplePair | null = null;
  for (let i = startPick; i < endPick; i += 1) {
    const z = zhCues[i];
    if (!isSampleWorthy(z.text)) continue;
    const match = findBestMatch(z, enCues, appliedShift);
    if (match && isSampleWorthy(match.text)) {
      samplePair = {
        zh: z.text,
        en: match.text,
        ts: `${msToTime(z.start)} --> ${msToTime(z.end)}`,
      };
      break;
    }
  }
  if (!samplePair) {
    for (let i = 0; i < zhCues.length; i += 1) {
      const z = zhCues[i];
      const match = findBestMatch(z, enCues, appliedShift);
      if (match) {
        samplePair = {
          zh: z.text,
          en: match.text,
          ts: `${msToTime(z.start)} --> ${msToTime(z.end)}`,
        };
        break;
      }
    }
  }
  if (!samplePair) {
    const z = zhCues[Math.min(zhCues.length - 1, startPick)];
    const e = enCues[Math.min(enCues.length - 1, Math.floor(enCues.length * 0.16))];
    samplePair = {
      zh: z.text,
      en: e.text,
      ts: `${msToTime(z.start)} --> ${msToTime(z.end)}`,
    };
  }

  const diffRatio = Math.max(zhCount, enCount) > 0 ? lineDiff / Math.max(zhCount, enCount) : 0;
  let status: TrackPreflightStatus = 'synced';
  if (offsetApplied) {
    status = 'shifted';
  } else if (estimatedPairRate < 84 || (diffRatio > 0.12 && lineDiff > 15)) {
    status = 'diverged';
  }

  return {
    status,
    zhCount,
    enCount,
    lineDiff,
    estimatedPairRate,
    rawPairRate,
    offsetMs: diagnosis.offsetMs,
    offsetApplied,
    offsetConfidence: diagnosis.confidence,
    samplePair,
  };
}
