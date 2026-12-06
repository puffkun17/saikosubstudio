'use client';

import { motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Database,
  FileLock2,
  HardDrive,
  MessageSquareText,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { EASE_OUT, MOTION_S } from '@/core/motion';

const PILLARS = [
  {
    icon: HardDrive,
    title: '纯本地处理',
    desc: '字幕文本、编码转码、压缩包与参照媒体全在本机内存与 Web Worker 运行，永不上传服务器。',
  },
  {
    icon: Database,
    title: '可控的本地存储',
    desc: '历史存档与界面偏好只保存在当前浏览器（IndexedDB / localStorage），无账号、不追踪。',
  },
  {
    icon: Scale,
    title: 'TMDB 最小化请求',
    desc: '仅当你匹配影片资料时发送片名、类型或年份，不附带字幕内容、文件路径或个人标识。',
  },
] as const;

const Section = ({
  title,
  en,
  children,
}: {
  title: string;
  en?: string;
  children: React.ReactNode;
}) => (
  <section className="border-t border-[var(--rule-hair)] py-6 first:border-t-0 first:pt-0">
    <h2 className="text-base font-semibold tracking-tight text-[var(--ink-strong)]">{title}</h2>
    {en ? (
      <p className="mt-1 text-xs font-medium tracking-wide text-[var(--ink-muted)]">{en}</p>
    ) : null}
    <div className="mt-3 space-y-3 text-sm leading-6 text-[var(--ink-body)]">{children}</div>
  </section>
);

export default function AboutPage() {
  const reduce = useReducedMotion();

  return (
    <main className="flex-1 overflow-y-auto bg-[var(--v4-canvas)] px-[var(--ds-page-x)] py-[var(--ds-gap-section)] md:py-8">
      <div className="mx-auto w-full max-w-3xl pb-[var(--ds-gap-section)]">
        <motion.header
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : MOTION_S.base, ease: EASE_OUT }}
          className="mt-2 flex items-start gap-4"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <ShieldCheck className="h-5 w-5 stroke-[2]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] text-[var(--accent-text)]">
              SAIKOSUBSTUDIO · PRIVACY &amp; LEGAL
            </p>
            <h1 className="ds-title mt-1 !text-[24px]">隐私政策与版权法律说明</h1>
            <p className="mt-1 text-xs font-medium tracking-[0.04em] text-[var(--ink-muted)]">
              Privacy Notice, Metadata Attribution &amp; Terms of Local Use
            </p>
            <p className="mt-2.5 max-w-[68ch] text-sm leading-6 text-[var(--ink-body)]">
              SaikoSubStudio 将字幕与媒体计算保留在你的设备上；外部元数据检索与人工反馈均严格遵循最小必要原则。
            </p>
          </div>
        </motion.header>

        {/* Three Commitment Tiles */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-4 shadow-[var(--studio-elev-card)]"
              >
                <Icon className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                <h2 className="mt-2.5 text-sm font-semibold text-[var(--ink-strong)]">{item.title}</h2>
                <p className="mt-1 text-xs leading-5 text-[var(--ink-muted)]">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-6 shadow-[var(--studio-elev-card)]">
          <Section
            title="1. 本地文件与浏览器存储 / Local Processing & Storage"
            en="Subtitle payloads never leave your browser; device storage can be cleared anytime."
          >
            <p>
              你拖入或选择的字幕文件（SRT / ASS / SSA）、压缩包（ZIP / RAR / 7z）与作为参考的本地媒体，均只在当前设备内存中完成读取、语言判定与合轴导出，不会上传到本站服务器或第三方分析平台。
            </p>
            <p>
              使用过程中的界面偏好（浅/深色主题、网页缩放、默认命名规则）与「历史存档」保存在浏览器的本地存储与 IndexedDB 中。本站不提供账号体系，更换设备或清除浏览器站点数据后本地记录不会跨端同步。
            </p>
            <p className="flex items-start gap-2 rounded-[var(--pt-radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-3.5 py-2.5 text-xs leading-5 text-[var(--ink-muted)]">
              <FileLock2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
              文件大小与解包条目护栏只用于保护浏览器稳定性，绝不会修改或覆盖磁盘上的原始文件。
            </p>
          </Section>

          <Section
            title="2. 影视资料与 TMDB 接口披露 / Film Metadata & Attribution"
            en="Title search sends only query parameters via our TMDB proxy."
          >
            <p>
              影片搜索与海报、剧照加载会将片名检索词、媒体类型、年份或条目 ID 经由本站代理接口向 The Movie Database (TMDB) 请求公开元数据。请勿在片名检索框中输入个人敏感信息。
            </p>
            <p className="font-medium text-[var(--ink-strong)]">本产品使用 TMDB API，但未获 TMDB 认可或认证。</p>
            <p className="text-xs text-[var(--ink-muted)]">
              This product uses the TMDB API but is not endorsed or certified by TMDB.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <img
                src="/tmdb_logo_blue_square.svg"
                alt="The Movie Database (TMDB)"
                className="h-8 w-auto object-contain"
              />
              <p className="text-xs leading-5 text-[var(--ink-muted)]">
                影片资料、封面与剧照图像来源于 TMDB；展示其标识仅用于来源署名，不代表商业合作或官方背书。
              </p>
            </div>
          </Section>

          <Section
            title="3. 反馈与托管日志 / Feedback & Hosting Telemetry"
            en="This snapshot does not send feedback to a private inbox."
          >
            <p>
              这个开源快照不会把反馈发到维护者的邮箱。问题请开到{' '}
              <a
                href="https://github.com/puffkun17/saikosubstudio/issues"
                className="font-semibold text-[var(--accent-text)] underline-offset-4 hover:underline"
              >
                GitHub Issues
              </a>
              。线上站点的反馈页是另一套部署，不在此仓库的默认配置里。
            </p>
            <p>
              如果你把这份代码部署到自己的平台，托管方可能为防滥用记录标准 HTTP 元数据。应用本身不记录字幕正文、文件名或本地目录。
            </p>
          </Section>

          <Section
            title="4. 版权归属与免责条款 / Copyright & User Responsibility"
            en="SaikoSubStudio does not host, index, or distribute subtitles or media."
          >
            <p>
              SaikoSubStudio 是面向个人及字幕协作者的纯本地编辑与预览工具，不提供任何影视作品、字幕库的在线托管、检索索引或分发服务。
            </p>
            <p>
              使用者需自行确认所导入与导出的字幕、译文与参考媒体均具有合法访问与使用授权；因衍生编辑与传播产生的版权及合规责任由使用者自行承担。
            </p>
          </Section>

          <Section
            title="5. 开源组件与字体致谢 / Open Source & Typography"
            en="Built with open standards and permissive libraries."
          >
            <p className="text-xs leading-6 text-[var(--ink-muted)]">
              核心界面与运行依赖 React、Motion、Zustand、Lucide Icons、JSZip、libarchive.js；字体资产包含本地托管的{' '}
              <span className="font-medium text-[var(--ink-body)]">Geist / Geist Mono</span> 与{' '}
              <span className="font-medium text-[var(--ink-body)]">Noto Serif SC</span>。
            </p>
          </Section>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule-hair)] pt-5 text-xs text-[var(--ink-muted)]">
            <span>条款最近修订：2026-11-29</span>
            <div className="flex flex-wrap items-center gap-2">
              <a href="/guide" className="ui-action ui-action--secondary">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                使用指南
              </a>
              <a href="/feedback" className="ui-action ui-action--secondary">
                <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                提交反馈
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
