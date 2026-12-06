'use client';

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Cpu,
  FileArchive,
  Film,
  HardDrive,
  Layers,
  MessageSquareText,
  MonitorPlay,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EASE_OUT, MOTION_S } from '@/core/motion';

const WORKFLOW_ACTS = [
  {
    act: '01 · 导入与双轨体检',
    title: '一次拖入整套文件，自动识别与匹配',
    icon: FileArchive,
    points: [
      '支持 SRT / ASS / SSA 以及 ZIP / RAR / 7z 压缩包与整季文件夹',
      '本机 Web Worker 自动探测简繁中文、外语轨道、SDH 与编码转换',
      '本地预检直接测算时间轴吻合度、全局偏移，并与 TMDB 剧照联动预览',
    ],
  },
  {
    act: '02 · 工作台复核与微调',
    title: '聚焦结构差异与辅助内容，结果可逆',
    icon: Layers,
    points: [
      '自动将未配对行、1:N 断句拆合、平移段落归组，工作台一键跳行「核 / 改 / 留」',
      '顶栏随时切换「完整 / 去音效 / 仅对白」与「自动对齐 / 严格守轴」',
      '纯正片头制作卡与星号歌词自动识别，不再误触发人工复核弹窗',
    ],
  },
  {
    act: '03 · 影院预览与导出',
    title: '真实银幕比例校验排版，导出所见即所得',
    icon: MonitorPlay,
    points: [
      '内置「暖金胶片 / 星际冷蓝 / 暗夜玫瑰」三种配色，可叠加 TMDB 实景剧照试看',
      '支持 ASS（双语独立字号、描边、HDR 压暗与署名定位）与 UTF-8 SRT 导出',
      '每次合并自动保存本机历史存档，刷新或切换页面也可一键恢复',
    ],
  },
] as const;

const FAQ_ITEMS: Array<{ id: string; q: string; a: string }> = [
  {
    id: 'align-mode',
    q: '「自动对齐」和「严格守轴」有什么区别？随时能改吗？',
    a: '默认「自动对齐」在本机全局动态规划下自动吸收断句一拆二与稳定整体偏移；「严格守轴」则只合并时间严格重叠的行、绝不整体平移副轨。两者在导入页与工作台顶栏都可一键切换重算，不会修改硬盘源文件。',
  },
  {
    id: 'local-privacy',
    q: '离线能用吗？为什么还会有 TMDB 片名搜索？',
    a: '所有字幕解析、编码转码、合轴计算、样式渲染和导出都只在你的浏览器与本机 Web Worker 中执行，不经过任何服务器，断网后作为 PWA 仍可使用完整流程。唯一的外网请求是按片名与年份查询 TMDB 海报与剧照，且可随时点跳过。',
  },
  {
    id: 'credits-and-lyrics',
    q: '为什么有的中文译制片头不弹出核对提示，而某段缺英文会提示？',
    a: '像「某某影业 出品 / 译制 / 导演作品」和《片名》卡会被识别为标题告示而不当成遗漏对白；真正属于剧情台词但另一侧缺少对应翻译的行，才会按连续片段合并入「结构差异」供你「核 / 改 / 留」确认。',
  },
  {
    id: 'tmdb-mismatch',
    q: 'TMDB 匹配错版本或拿不到剧照怎么办？',
    a: '在导入确认页左侧点击封面卡片下的搜索图标（或「手动匹配」），可按中文名、英文原名或年份重搜；如果片源太新或无合适剧照，也能直接在第三幕预览中使用内置影院光影场景与截图取色。',
  },
  {
    id: 'export-hdr',
    q: '在 HDR 片源上看字幕刺眼，导出 ASS 时怎么压暗？',
    a: '进入第三幕「预览 → 样式」，开启右侧样式面板中的 HDR 亮度档位与内置暖灰配色（如「暖金胶片」），预览器与导出的 ASS 色值会按同一条色彩换算表生成。',
  },
];

const SUPPORTED_BADGES = [
  'SRT',
  'ASS / SSA',
  'ZIP / RAR / 7z',
  'UTF-8 / GBK / Big5',
  '简体 / 繁体',
  '英 / 日 / 韩 / 西 / 法 / 德 / 葡 / 意',
];

export default function GuidePage() {
  const reduce = useReducedMotion();
  const [openFaq, setOpenFaq] = useState<string>('align-mode');

  return (
    <main className="flex-1 overflow-y-auto bg-[var(--v4-canvas)] px-[var(--ds-page-x)] py-[var(--ds-gap-section)] md:py-8">
      <div className="mx-auto w-full max-w-4xl pb-[var(--ds-gap-section)]">
        <motion.header
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : MOTION_S.base, ease: EASE_OUT }}
          className="mt-2 flex flex-col gap-4 rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-6 shadow-[var(--studio-elev-card)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-[var(--accent-text)]">
                SAIKOSUBSTUDIO · USER GUIDE
              </p>
              <h1 className="ds-title mt-1 !text-[24px]">使用指南与工作流说明</h1>
              <p className="mt-1.5 max-w-[60ch] text-sm leading-6 text-[var(--ink-body)]">
                从拖入字幕包、本机双轨体检到工作台复核与影院级成片预览，三幕全程在浏览器本机完成。
              </p>
            </div>
          </div>

          <a
            href="/"
            className="ui-action ui-action--solid shrink-0 self-start sm:self-center"
          >
            开始合轴
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </motion.header>

        {/* Three-Act Visual Map */}
        <section className="mt-6" aria-labelledby="guide-acts-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="guide-acts-heading" className="text-base font-semibold text-[var(--ink-strong)]">
              三幕操作流程
            </h2>
            <span className="text-xs text-[var(--ink-muted)]">与主工作台顶部步骤一一对应</span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {WORKFLOW_ACTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.article
                  key={item.act}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduce ? 0 : MOTION_S.base, delay: reduce ? 0 : idx * 0.05, ease: EASE_OUT }}
                  className="flex flex-col rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-5 shadow-[var(--studio-elev-card)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--accent-text)]">{item.act}</span>
                    <span className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--rule-hair)] bg-[var(--paper-sunken)] text-[var(--ink-strong)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-3 text-[15px] font-semibold leading-snug text-[var(--ink-strong)]">
                    {item.title}
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs leading-5 text-[var(--ink-body)]">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* Local Architecture + Format Support */}
        <section className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)]" aria-label="纯本地运行架构与支持格式">
          <div className="rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-5 shadow-[var(--studio-elev-card)]">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-strong)]">
              <Cpu className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
              <span>纯本地数据流向（零上传验证）</span>
            </div>
            <p className="mt-1.5 text-xs leading-5 text-[var(--ink-muted)]">
              文件解压、语言探测与时间轴运算全部运行在浏览器本机 Web Worker，合轴结果与双轨体检图绝不离开你的设备。
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-[var(--pt-radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2.5 py-3">
                <HardDrive className="mx-auto h-4 w-4 text-[var(--ink-strong)]" aria-hidden="true" />
                <p className="mt-1.5 text-xs font-semibold text-[var(--ink-strong)]">本地磁盘文件</p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">只读打开，不改原档</p>
              </div>
              <div className="rounded-[var(--pt-radius-md)] border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-3">
                <Sparkles className="mx-auto h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                <p className="mt-1.5 text-xs font-semibold text-[var(--ink-strong)]">本机 Web Worker</p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-body)]">体检 · 对齐 · 导出</p>
              </div>
              <div className="rounded-[var(--pt-radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2.5 py-3">
                <Film className="mx-auto h-4 w-4 text-[var(--ink-strong)]" aria-hidden="true" />
                <p className="mt-1.5 text-xs font-semibold text-[var(--ink-strong)]">可选 TMDB 查询</p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">仅发片名/年份</p>
              </div>
            </div>
          </div>

          <div className="rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-5 shadow-[var(--studio-elev-card)]">
            <h2 className="text-sm font-semibold text-[var(--ink-strong)]">支持格式与语言范围</h2>
            <p className="mt-1.5 text-xs leading-5 text-[var(--ink-muted)]">
              混合编码或嵌套压缩包会在导入时自动解密与转码；繁/简与常见拉丁、日韩音轨可自动配对。
            </p>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {SUPPORTED_BADGES.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center rounded-[var(--pt-radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ink-body)]"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive FAQ */}
        <section className="mt-6 rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-5 shadow-[var(--studio-elev-card)]" aria-labelledby="guide-faq-heading">
          <h2 id="guide-faq-heading" className="text-base font-semibold text-[var(--ink-strong)]">
            常见问题解答
          </h2>
          <div className="mt-3 divide-y divide-[var(--rule-hair)]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaq === item.id;
              return (
                <div key={item.id} className="py-3 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? '' : item.id)}
                    className="v4-focus-ring flex w-full cursor-pointer items-center justify-between gap-3 rounded-md py-1 text-left text-sm font-semibold text-[var(--ink-strong)] hover:text-[var(--accent-text)]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${isOpen ? 'rotate-180 text-[var(--accent-text)]' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <motion.p
                      initial={reduce ? false : { opacity: 0, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
                      className="mt-2 pr-6 text-sm leading-6 text-[var(--ink-body)]"
                    >
                      {item.a}
                    </motion.p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Cross Navigation */}
        <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-5 py-4 text-xs text-[var(--ink-muted)]">
          <span>仍在尝试新版本或遇到了边缘字幕样本？</span>
          <div className="flex flex-wrap items-center gap-2">
            <a href="/about" className="ui-action ui-action--secondary">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              隐私与法律条款
            </a>
            <a href="/feedback" className="ui-action ui-action--secondary">
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
              提交问题与建议
            </a>
          </div>
        </footer>
      </div>
    </main>
  );
}
