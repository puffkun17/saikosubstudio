'use client';

import { FormEvent, useRef, useState, useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Bug,
  CheckCircle2,
  Lightbulb,
  LoaderCircle,
  MessageSquareText,
  Send,
  ShieldCheck,
  ThumbsUp,
} from 'lucide-react';
import { ERROR_CODES, LAST_ERROR_KEY, type ErrorCode } from '@/core/errorCodes';
import { EASE_OUT, MOTION_S, springNoBounce } from '@/core/motion';

const readLastErrorCode = (): ErrorCode | null => {
  try {
    const v = sessionStorage.getItem(LAST_ERROR_KEY);
    return v && v in ERROR_CODES ? (v as ErrorCode) : null;
  } catch {
    return null;
  }
};
const noopSubscribe = () => () => undefined;

type FeedbackCategory = 'issue' | 'idea' | 'other';

const categories: Array<{ id: FeedbackCategory; label: string; description: string; icon: typeof Bug }> = [
  { id: 'issue', label: '问题反馈', description: '合轴异常、样式错乱或结果不符预期', icon: Bug },
  { id: 'idea', label: '功能建议', description: '工作流优化或新格式与排版需求', icon: Lightbulb },
  { id: 'other', label: '其他意见', description: '体验评价、文案指正或使用交流', icon: MessageSquareText },
];

const QUICK_PROMPTS: Array<{ label: string; category: FeedbackCategory; template: string }> = [
  { label: '合轴错位 / 漏配', category: 'issue', template: '【现象】两条轨道合轴后在某时段出现错位或漏配：\n【样本特点】格式（SRT/ASS）、大概行数或是否有片头偏移：' },
  { label: '编码或压缩包异常', category: 'issue', template: '【现象】导入字幕文件或压缩包时出现乱码 / 未识别语言：\n【文件后缀与系统】' },
  { label: 'TMDB 匹配偏差', category: 'issue', template: '【片名与年份】\n【预期条目 vs 实际匹配结果】' },
  { label: '建议或样式需求', category: 'idea', template: '【希望改进的环节】（导入 / 工作台 / 预览 / 导出）\n【具体需求】' },
];

const subscribeToLocalSupport = (onStoreChange: () => void) => {
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
};
const getLocalSupportSnapshot = () => window.localStorage.getItem('saiko-feedback-support') === 'liked';
const getServerSupportSnapshot = () => false;

export default function FeedbackPage() {
  const reduce = useReducedMotion();
  const [category, setCategory] = useState<FeedbackCategory>('issue');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const [showSupportPrompt, setShowSupportPrompt] = useState(false);
  const lastErrorCode = useSyncExternalStore(noopSubscribe, readLastErrorCode, () => null);
  const [attachCode, setAttachCode] = useState(true);
  const hasLiked = useSyncExternalStore(subscribeToLocalSupport, getLocalSupportSnapshot, getServerSupportSnapshot);
  const supportPromptRef = useRef<HTMLDivElement>(null);

  const registerSupport = () => {
    window.localStorage.setItem('saiko-feedback-support', 'liked');
    window.dispatchEvent(new StorageEvent('storage', { key: 'saiko-feedback-support', newValue: 'liked' }));
  };

  const applyQuickPrompt = (item: (typeof QUICK_PROMPTS)[number]) => {
    setCategory(item.category);
    setMessage((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n${item.template}` : item.template));
    setState('idle');
    setError('');
    setShowSupportPrompt(false);
  };

  const submitFeedback = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = message.trim();
    if (text.length < 10) {
      setShowSupportPrompt(true);
      setState('idle');
      setError('');
      window.requestAnimationFrame(() => supportPromptRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
      return;
    }

    setState('sending');
    setError('');
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, message: lastErrorCode && attachCode ? `错误代码：${lastErrorCode}\n${text}` : text }),
      });
      const body = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(body?.error || '反馈暂时未能送达，请稍后再试。');

      setMessage('');
      setState('sent');
      setShowSupportPrompt(false);
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : '反馈暂时未能送达，请稍后再试。');
      setState('error');
    }
  };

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
            <MessageSquareText className="h-5 w-5 stroke-[2]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] text-[var(--accent-text)]">
              SAIKOSUBSTUDIO · FEEDBACK
            </p>
            <h1 className="ds-title mt-1 !text-[24px]">提交反馈与问题报告</h1>
            <p className="mt-1 text-xs font-medium tracking-[0.04em] text-[var(--ink-muted)]">
              Direct Note to Developer · Zero File Attachments Sent
            </p>
            <p className="mt-2.5 max-w-[68ch] text-sm leading-6 text-[var(--ink-body)]">
              反馈正文直接投递给开发者。仅发送表单内填写的文字，绝不读取或附带你的字幕文件、路径或个人标识。
            </p>
          </div>
        </motion.header>

        <form
          onSubmit={submitFeedback}
          className="mt-6 space-y-6 rounded-[var(--studio-radius-card)] border border-[var(--rule-hair)] bg-[var(--paper-sheet)] p-6 shadow-[var(--studio-elev-card)]"
        >
          <fieldset>
            <legend className="text-sm font-semibold text-[var(--ink-strong)]">
              反馈类别 <span className="ml-1.5 text-xs font-medium text-[var(--ink-muted)]">Category</span>
            </legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {categories.map((item) => {
                const Icon = item.icon;
                const selected = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => { setCategory(item.id); setState('idle'); setError(''); }}
                    className={`v4-focus-ring relative flex min-h-24 cursor-pointer flex-col items-start gap-2.5 overflow-hidden rounded-[var(--pt-radius-lg)] border p-4 text-left transition-colors ${
                      selected
                        ? 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--ink-strong)]'
                        : 'border-[var(--rule-hair)] bg-[var(--paper-sunken)] text-[var(--ink-body)] hover:border-[var(--rule-strong)] hover:bg-[var(--paper-raised)]'
                    }`}
                    aria-pressed={selected}
                  >
                    {selected && (
                      <motion.span
                        layoutId={reduce ? undefined : 'feedback-category-active'}
                        transition={reduce ? { duration: 0 } : springNoBounce(MOTION_S.fast)}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[var(--accent)]"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 stroke-[2] ${selected ? 'text-[var(--accent-text)]' : 'text-[var(--ink-muted)]'}`}
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-[var(--ink-strong)]">{item.label}</span>
                      <span className="mt-1 block text-xs leading-5 text-[var(--ink-muted)]">{item.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="feedback-message" className="text-sm font-semibold text-[var(--ink-strong)]">
                详细描述 <span className="ml-1.5 text-xs font-medium text-[var(--ink-muted)]">Message</span>
              </label>
              <span className="text-xs text-[var(--ink-muted)]">可选快捷模板填充：</span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => applyQuickPrompt(tpl)}
                  className="v4-focus-ring cursor-pointer rounded-[var(--pt-radius-md)] border border-[var(--rule-hair)] bg-[var(--paper-sunken)] px-2.5 py-1 text-xs font-medium text-[var(--ink-body)] transition-colors hover:border-[var(--rule-strong)] hover:text-[var(--ink-strong)]"
                >
                  + {tpl.label}
                </button>
              ))}
            </div>

            <textarea
              id="feedback-message"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                setState('idle');
                setError('');
                if (event.target.value.trim().length >= 10) setShowSupportPrompt(false);
              }}
              maxLength={3000}
              required
              rows={7}
              placeholder="请简要说明你遇到的问题现象或改进想法（至少 10 个字）。"
              className="mt-3 w-full resize-y rounded-[var(--pt-radius-md)] border border-[var(--rule-strong)] bg-[var(--paper-raised)] px-3.5 py-3 text-sm font-medium leading-6 text-[var(--ink-strong)] outline-none transition-colors placeholder:text-[var(--ink-placeholder)] focus:border-[var(--accent)]"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              {lastErrorCode ? (
                <label className="ds-check text-xs">
                  <input type="checkbox" checked={attachCode} onChange={(event) => setAttachCode(event.target.checked)} />
                  附带本会话最近错误代码 {lastErrorCode}（{ERROR_CODES[lastErrorCode]}），不含任何字幕正文
                </label>
              ) : (
                <span className="text-xs text-[var(--ink-muted)]">不含字幕文本，提交后即时直达维护者收件箱</span>
              )}
              <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">{message.length} / 3000</span>
            </div>
          </div>

          {showSupportPrompt && (
            <motion.div
              ref={supportPromptRef}
              initial={reduce ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduce ? 0 : MOTION_S.fast, ease: EASE_OUT }}
              className="flex flex-col gap-3 rounded-[var(--pt-radius-lg)] border border-[var(--accent-line)] bg-[var(--accent-soft)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              role="status"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink-strong)]">如果只是想表达认可，点个赞也很棒。</p>
                <p className="mt-0.5 text-xs leading-5 text-[var(--ink-body)]">需要发送文字报告时请至少输入 10 个字符。</p>
              </div>
              <button
                type="button"
                onClick={registerSupport}
                disabled={hasLiked}
                className="ui-action ui-action--secondary shrink-0"
              >
                <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                {hasLiked ? '已点赞支持' : '点赞支持'}
              </button>
            </motion.div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule-hair)] pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={state === 'sending' || message.trim().length === 0}
                className="ui-action ui-action--solid min-h-10 px-5 text-sm disabled:cursor-not-allowed disabled:opacity-45"
              >
                {state === 'sending'
                  ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                  : <Send className="h-4 w-4" aria-hidden="true" />}
                发送反馈
              </button>

              {state === 'sent' && (
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--state-success)]" role="status">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  反馈已送达，感谢参与。
                </p>
              )}
              {state === 'error' && <p className="text-sm font-medium text-[var(--state-danger)]" role="alert">{error}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <a href="/guide" className="ui-action ui-action--quiet">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                先看使用指南
              </a>
              <a href="/about" className="ui-action ui-action--quiet">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                隐私说明
              </a>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
