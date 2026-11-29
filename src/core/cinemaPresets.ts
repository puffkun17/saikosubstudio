export type CinemaFileFormat = 'srt' | 'ass' | 'zip' | 'rar' | '7z' | 'folder' | 'unknown';
export type CinemaSceneId = 'amber-2046' | 'starlight' | 'midnight-rose';
export type CinemaPaletteId = CinemaSceneId | 'cinema-white' | 'film-yellow';

export interface CinemaSubtitlePalette {
  id: CinemaPaletteId;
  name: string;
  tagline: string;
  zhColor: string;
  enColor: string;
  zhOutline: string;
  enOutline: string;
  lyricColor: string;
  previewBg: string;
}

export interface CinemaDemoScene {
  id: number;
  key: CinemaSceneId;
  name: string;
  tagline: string;
  background: string;
  leftName: string;
  leftFmt: CinemaFileFormat;
  leftLang: string;
  leftMono: boolean;
  leftLabel: string;
  rightName: string;
  rightFmt: CinemaFileFormat;
  rightLang: string;
  rightMono: boolean;
  rightLabel: string;
  zhBadge: string;
  syncShort: string;
  zh: string;
  subEn: string;
  subJa: string;
  demoFont: 'sans' | 'serif' | 'kai';
  dualPrimary: string;
  dualSecondary: string;
  zhOutline: string;
  enOutline: string;
  lyricColor: string;
  lyricZh: string;
  lyricSub: string;
}

export const CINEMA_DEMO_SCENES: CinemaDemoScene[] = [
  {
    id: 0,
    key: 'amber-2046',
    name: '暖金胶片',
    tagline: '高对比暖金主字 · 象牙副字',
    background: 'radial-gradient(ellipse at 26% 36%, rgba(188, 62, 42, 0.56) 0%, rgba(36, 46, 38, 0.72) 48%, #0E1210 100%)',
    leftName: '2046.Cht.srt',
    leftFmt: 'srt',
    leftLang: '繁',
    leftMono: false,
    leftLabel: '繁 .srt',
    rightName: '2046.Eng.srt',
    rightFmt: 'srt',
    rightLang: 'EN',
    rightMono: true,
    rightLabel: 'EN .srt',
    zhBadge: '繁',
    syncShort: '00:14:22',
    zh: '如果我多一張船票，你會不會跟我一起走？',
    subEn: 'If I had an extra ticket, would you come away with me?',
    subJa: 'もしもう一枚切符があったら、一緒に行ってくれる？',
    demoFont: 'serif',
    dualPrimary: '#F7D98C',
    dualSecondary: '#F4F1EA',
    zhOutline: '#1A1410',
    enOutline: '#0F0D0B',
    lyricColor: '#F7D98C',
    lyricZh: '♪ 所有的記憶都是潮濕的 ♪',
    lyricSub: '♪ Every memory is drenched in rain ♪',
  },
  {
    id: 1,
    key: 'starlight',
    name: '星际冷蓝',
    tagline: '纯白主字 · 冰蓝双语对照',
    background: 'radial-gradient(ellipse at 72% 74%, rgba(212, 146, 62, 0.44) 0%, rgba(28, 44, 78, 0.78) 46%, #090D16 100%)',
    leftName: 'Interstellar.Chs.ass',
    leftFmt: 'ass',
    leftLang: '简',
    leftMono: false,
    leftLabel: '简 .ass',
    rightName: 'Interstellar.Eng.srt',
    rightFmt: 'srt',
    rightLang: 'EN',
    rightMono: true,
    rightLabel: 'EN .srt',
    zhBadge: '简',
    syncShort: '00:52:14',
    zh: '不要温和地走进那个良夜。',
    subEn: 'Do not go gentle into that good night.',
    subJa: 'あの良き夜に穏やかに入るな。',
    demoFont: 'kai',
    dualPrimary: '#FFFFFF',
    dualSecondary: '#9CC8F5',
    zhOutline: '#0B1220',
    enOutline: '#070B14',
    lyricColor: '#B8D8FA',
    lyricZh: '♪ 群星在无声处回响，指引归途 ♪',
    lyricSub: '♪ Stay — across the silence of the stars ♪',
  },
  {
    id: 2,
    key: 'midnight-rose',
    name: '暗夜玫瑰',
    tagline: '米白柔光 · 绯樱柔和副字',
    background: 'radial-gradient(ellipse at 44% 28%, rgba(86, 126, 188, 0.42) 0%, rgba(24, 34, 56, 0.82) 52%, #0B0F1A 100%)',
    leftName: 'Signal.Chs.srt',
    leftFmt: 'srt',
    leftLang: '简',
    leftMono: false,
    leftLabel: '简 .srt',
    rightName: 'Signal.Eng.ass',
    rightFmt: 'ass',
    rightLang: 'EN',
    rightMono: true,
    rightLabel: 'EN .ass',
    zhBadge: '简',
    syncShort: '00:31:06',
    zh: '即使在看不见彼此的远方，信号也会抵达。',
    subEn: 'Even across unseen distances, this signal will reach you.',
    subJa: 'どれほど離れていても、この思いは必ず届く。',
    demoFont: 'serif',
    dualPrimary: '#FFF8F1',
    dualSecondary: '#F2B8B5',
    zhOutline: '#1A1216',
    enOutline: '#0E0A0D',
    lyricColor: '#F5C9C6',
    lyricZh: '♪ 光穿过黑夜，终会抵达彼岸 ♪',
    lyricSub: '♪ 光は夜を越えて、きっと届く ♪',
  },
];

export const CINEMA_SUBTITLE_PALETTES: CinemaSubtitlePalette[] = [
  ...CINEMA_DEMO_SCENES.map((scene) => ({
    id: scene.key,
    name: scene.name,
    tagline: scene.tagline,
    zhColor: scene.dualPrimary,
    enColor: scene.dualSecondary,
    zhOutline: scene.zhOutline,
    enOutline: scene.enOutline,
    lyricColor: scene.lyricColor,
    previewBg: scene.background,
  })),
  {
    id: 'cinema-white',
    name: '院线纯白',
    tagline: '高洁纯白主字 · 浅霜银灰副字',
    zhColor: '#FFFFFF',
    enColor: '#DCE3EC',
    zhOutline: '#0F1115',
    enOutline: '#0B0D11',
    lyricColor: '#E5ECF6',
    previewBg: 'radial-gradient(ellipse at 50% 25%, rgba(72, 85, 108, 0.45) 0%, #10141D 100%)',
  },
  {
    id: 'film-yellow',
    name: '胶片柔黄',
    tagline: '经典港台黄 · 亮白副字',
    zhColor: '#F5E17A',
    enColor: '#EEF1F5',
    zhOutline: '#17130C',
    enOutline: '#0F1115',
    lyricColor: '#F7E79B',
    previewBg: 'radial-gradient(ellipse at 60% 35%, rgba(154, 114, 42, 0.48) 0%, #14120E 100%)',
  },
];

export const DEFAULT_CINEMA_SCENE_ID: CinemaSceneId = 'amber-2046';

/** Build a reusable style patch for quick cinema palette application in Theater/StyleSidebar. */
export const paletteToStylePatch = (palette: CinemaSubtitlePalette) => ({
  zhColor: palette.zhColor,
  enColor: palette.enColor,
  zhOutline: palette.zhOutline,
  enOutline: palette.enOutline,
  lyricColor: palette.lyricColor,
});

/** Map preset backdrop identifiers to unified built-in cinema scenes (shared with Act 1 Hero). */
export const resolveCinemaBackdropCss = (name?: string | null): string => {
  if (name === 'starlight' || name === 'night') {
    return CINEMA_DEMO_SCENES[1].background;
  }
  if (name === 'midnight-rose' || name === 'nature') {
    return CINEMA_DEMO_SCENES[2].background;
  }
  return CINEMA_DEMO_SCENES[0].background;
};

export const normalizeCinemaSceneId = (name?: string | null): CinemaSceneId => {
  if (name === 'starlight' || name === 'night') return 'starlight';
  if (name === 'midnight-rose' || name === 'nature') return 'midnight-rose';
  return 'amber-2046';
};
