import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from './_compile.mjs';
import { cuesToSrt } from './_mergeInvariants.mjs';

const core = loadCore();
const S = core('utils/subtitleCore');
const D = core('utils/timeline/alignmentDiff');
const M = core('core/mergeJob');
const P = core('core/trackPreflight');

test('theatrical film opening credits and 《title》 cards are screen_text and excluded from single-track review', () => {
  const zhSrt = cuesToSrt([
    [1200, 4200, '二十世纪影业 出品'],
    [4700, 8700, '中国电影集团公司 进口'],
    [9200, 13200, '中国电影股份公司 译制'],
    [13700, 17700, '华夏电影发行有限责任公司 发行'],
    [20200, 24200, '大卫·弗兰科尔 导演作品'],
    [26200, 29200, '《穿普拉达的女王2》'],
    [35100, 36730, '*一二三嘿*'],
    [40000, 43000, '安迪，你迟到了。'],
  ], S.msToTime);

  const enSrt = cuesToSrt([
    [35158, 36741, '♪ One, two, three, ayy ♪'],
    [40020, 43010, 'Andy, you are late.'],
  ], S.msToTime);

  const rows = S.alignSubtitlesIndustrial(
    S.parseSubtitle(zhSrt),
    S.parseSubtitle(enSrt),
  );

  for (const card of [
    '二十世纪影业 出品',
    '中国电影集团公司 进口',
    '中国电影股份公司 译制',
    '华夏电影发行有限责任公司 发行',
    '大卫·弗兰科尔 导演作品',
    '《穿普拉达的女王2》',
  ]) {
    const row = rows.find((r) => r.text.includes(card));
    assert.ok(row, `expected row for ${card}`);
    assert.equal(row.cueKind, 'screen_text', `expected ${card} cueKind=screen_text, got ${row.cueKind}`);
    assert.equal(S.classifyLineKind(row), 'screen', `expected ${card} lineKind=screen`);
  }

  // *一二三嘿* + ♪ One, two, three, ayy ♪ must merge as one bilingual lyrics row
  const lyricRow = rows.find((r) => r.text.includes('*一二三嘿*') && r.text.includes('♪ One, two, three, ayy ♪'));
  assert.ok(lyricRow, 'starred lyric cue should pair with overlapping ♪ English lyric cue');
  assert.equal(lyricRow.cueKind, 'lyrics');
  assert.equal(lyricRow.type, 'lyrics');

  // Opening film cards must NOT create a single-track review item
  const queue = D.buildMergeReviewQueue(rows);
  const singleItems = queue.items.filter((item) => item.category === 'single-track');
  assert.equal(singleItems.length, 0, `expected 0 single-track review items, got ${JSON.stringify(singleItems)}`);
});

test('industrial aligner shifts unpaired secondary single-track cues and notes when global offset applies', () => {
  const offset = 5000;
  const zh = [];
  const en = [];
  for (let i = 0; i < 24; i += 1) {
    const start = 20_000 + i * 4000;
    zh.push([start, start + 1800, `第${i + 1}句对白。`]);
    en.push([start + offset, start + 1800 + offset, `Line ${i + 1}.`]);
  }
  // Insert one unpaired English dialogue cue & one unpaired English note mid-way (+5s shifted)
  en.splice(6, 0, [42_000 + offset, 43_500 + offset, 'Wait a second!']);
  en.splice(10, 0, [54_000 + offset, 55_500 + offset, '[phone ringing]']);

  const rows = S.alignSubtitlesIndustrial(
    S.parseSubtitle(cuesToSrt(zh, S.msToTime)),
    S.parseSubtitle(cuesToSrt(en, S.msToTime)),
  );

  const orphanEn = rows.find((r) => r.text === 'Wait a second!');
  assert.ok(orphanEn, 'unpaired secondary cue must be retained');
  assert.equal(orphanEn.ts, '00:00:42,000 --> 00:00:43,500');

  const orphanNote = rows.find((r) => r.text === '[phone ringing]');
  assert.ok(orphanNote, 'unpaired secondary note must be retained');
  assert.equal(orphanNote.ts, '00:00:54,000 --> 00:00:55,500');
});

test('getRowSides uses provenance.timingSource so ASCII lines inside primary track keep grouping', () => {
  const rows = [
    {
      index: 1,
      ts: '00:00:10,000 --> 00:00:11,500',
      text: '怎么了？',
      type: 'dialogue',
      provenance: { method: 'single-track', timingSource: 'primary', primary: { cueIndex: 1, ts: '00:00:10,000 --> 00:00:11,500', text: '怎么了？' } },
    },
    {
      index: 2,
      ts: '00:00:12,000 --> 00:00:13,000',
      text: 'OK.',
      type: 'dialogue',
      provenance: { method: 'single-track', timingSource: 'primary', primary: { cueIndex: 2, ts: '00:00:12,000 --> 00:00:13,000', text: 'OK.' } },
    },
    {
      index: 3,
      ts: '00:00:13,500 --> 00:00:15,000',
      text: '那就这样。',
      type: 'dialogue',
      provenance: { method: 'single-track', timingSource: 'primary', primary: { cueIndex: 3, ts: '00:00:13,500 --> 00:00:15,000', text: '那就这样。' } },
    },
  ];
  const summary = D.analyzeAlignmentDiff(rows);
  const singles = summary.entries.filter((e) => e.kind === 'single-track');
  assert.equal(singles.length, 1, 'consecutive primary single-track cues including "OK." must form 1 group');
  assert.deepEqual(singles[0].rowIndexes, [1, 2, 3]);
});

test('executeMergeJob strictTiming keeps standard mode without silent auto-upgrade', () => {
  const zh = [];
  const en = [];
  for (let i = 0; i < 24; i += 1) {
    const start = 20_000 + i * 4000;
    zh.push([start, start + 1800, `第${i + 1}句对白。`]);
    en.push([start + 3500, start + 5300, `Line ${i + 1}.`]);
  }
  const result = M.executeMergeJob({
    zhText: cuesToSrt(zh, S.msToTime),
    enText: cuesToSrt(en, S.msToTime),
    commentaryText: '',
    mode: 'standard',
    bilingualSingle: false,
    strictTiming: true,
  }, () => {});
  assert.equal(result.usedMode, 'standard');
});

test('diagnoseTrackPair detects synced vs shifted tracks and finds a real matched samplePair', () => {
  const zh = [[1200, 3500, '二十世纪影业 出品']];
  const en = [];
  const enShifted = [];
  let cursor = 20_000;
  for (let i = 0; i < 24; i += 1) {
    const start = cursor;
    cursor += 3200 + ((i * 1370) % 4100);
    zh.push([start, start + 1800, `第${i + 1}句中文台词。`]);
    en.push([start + 40, start + 1820, `English line ${i + 1}.`]);
    enShifted.push([start + 4200, start + 5900, `Shifted English ${i + 1}.`]);
  }
  const zhText = cuesToSrt(zh, S.msToTime);
  const synced = P.diagnoseTrackPair(zhText, cuesToSrt(en, S.msToTime));
  assert.equal(synced.status, 'synced');
  assert.ok(synced.estimatedPairRate >= 90);
  assert.ok(synced.samplePair && synced.samplePair.zh.startsWith('第') && synced.samplePair.en.startsWith('English line'));

  const shifted = P.diagnoseTrackPair(zhText, cuesToSrt(enShifted, S.msToTime));
  assert.equal(shifted.status, 'shifted');
  assert.equal(shifted.offsetApplied, true);
  assert.ok(Math.abs(shifted.offsetMs - 4200) <= 300);
  assert.ok(shifted.samplePair && shifted.samplePair.en.startsWith('Shifted English'));
});
