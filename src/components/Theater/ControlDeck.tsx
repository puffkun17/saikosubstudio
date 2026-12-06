'use client';

import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStudioStore } from '@/store/useStudioStore';
import { CINEMA_DEMO_SCENES, normalizeCinemaSceneId } from '@/core/cinemaPresets';
import {
  Check,
  Image as ImageIcon,
  ImageOff,
  Maximize2,
  RectangleHorizontal,
  Square,
  StretchHorizontal,
  Shuffle,
} from 'lucide-react';

const ASPECT_RATIOS = [
  { id: '4:3', label: '4:3', description: '标准', icon: <Square className="h-4 w-4 stroke-[2]" aria-hidden="true" /> },
  { id: '16:9', label: '16:9', description: '宽屏', icon: <RectangleHorizontal className="h-4 w-4 stroke-[2]" aria-hidden="true" /> },
  { id: '2.39:1', label: '2.39:1', description: '宽银幕', icon: <StretchHorizontal className="h-4 w-4 stroke-[2]" aria-hidden="true" /> },
  { id: '1.9:1', label: 'IMAX', description: '1.90:1', icon: <Maximize2 className="h-4 w-4 stroke-[2]" aria-hidden="true" /> },
];

export type TheaterDockId = 'aspect' | 'backdrop' | 'style' | 'export';

export const DOCK_TITLES: Record<TheaterDockId, string> = {
  aspect: '画幅',
  backdrop: '剧照',
  style: '样式',
  export: '导出选项',
};

/** 工具栏入口：不再弹下拉，统一打开右侧停靠面板（spec v1.1 §6）。 */
export const DockToggle: React.FC<{
  id: TheaterDockId;
  active: TheaterDockId | null;
  onToggle: (id: TheaterDockId) => void;
  icon: React.ReactNode;
  label: string;
  primary?: boolean;
}> = ({ id, active, onToggle, icon, label, primary }) => (
  <button
    type="button"
    className={primary ? 'ui-action ui-action--solid' : active === id ? 'ui-action' : 'ui-action ui-action--secondary'}
    aria-expanded={active === id}
    aria-controls="theater-dock"
    data-dock={id}
    onClick={() => onToggle(id)}
  >
    {icon}
    <span className="max-sm:sr-only">{label}</span>
  </button>
);

const MenuItem = ({
  active,
  disabled = false,
  onClick,
  icon,
  title,
  description,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  description?: string;
}) => (
  <button
    type="button"
    disabled={disabled}
    aria-pressed={active ? true : undefined}
    className={`v4-focus-ring flex w-full cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-[var(--ds-gap-item)] text-left transition-colors disabled:cursor-default disabled:opacity-40
      ${active ? 'ds-dock__item--active' : ''} ds-dock__item`}
    onClick={onClick}
  >
    <span className="grid h-5 w-5 shrink-0 place-items-center opacity-90" aria-hidden="true">
      {icon}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold leading-5">{title}</span>
      {description ? (
        <span className="mt-0.5 block ds-meta !leading-4">{description}</span>
      ) : null}
    </span>
    {active ? <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <span className="w-4 shrink-0" aria-hidden="true" />}
  </button>
);

/**
 * 放映厅顶部系统控件：画幅 / 剧照 / 模版 / 关灯。
 * 原底栏图标堆已迁到这里，并补上中文标签。
 */
export const TheaterSystemChrome: React.FC<{
  dock: TheaterDockId | null;
  onToggle: (id: TheaterDockId) => void;
}> = ({ dock, onToggle }) => {
  const { theaterAspect, tmdbBackdrop } = useStudioStore(useShallow((state) => ({
    theaterAspect: state.theaterAspect,
    tmdbBackdrop: state.tmdbBackdrop,
  })));
  const activeAspect = ASPECT_RATIOS.find((item) => item.id === theaterAspect) ?? ASPECT_RATIOS[1];
  return (
    <div className="theater-system-chrome flex flex-wrap items-center gap-2">
      <DockToggle id="aspect" active={dock} onToggle={onToggle} icon={activeAspect.icon} label="画幅" />
      <DockToggle
        id="backdrop"
        active={dock}
        onToggle={onToggle}
        icon={tmdbBackdrop ? <ImageIcon className="h-4 w-4 stroke-[2]" aria-hidden="true" /> : <ImageOff className="h-4 w-4 stroke-[2]" aria-hidden="true" />}
        label="剧照"
      />
    </div>
  );
};

/** 停靠面板内容：画幅 / 剧照（样式与显示亮度在「样式」面板）。选中即生效，面板保持打开以便对照画面。 */
export const TheaterDockOptions: React.FC<{
  panel: 'aspect' | 'backdrop';
  /** 轮播开着时，「更换」改成下一张并暂停，避免两个心智同时转。 */
  carouselOn?: boolean;
  onAdvanceStill?: () => void;
}> = ({ panel, carouselOn = false, onAdvanceStill }) => {
  const {
    theaterAspect,
    setTheaterAspect,
    sceneBackground,
    setSceneBackground,
    tmdbBackdrop,
    tmdbBackdropList,
    setTmdbBackdrop,
    shuffleBackdrop,
  } = useStudioStore(useShallow((state) => ({
    theaterAspect: state.theaterAspect,
    setTheaterAspect: state.setTheaterAspect,
    sceneBackground: state.sceneBackground,
    setSceneBackground: state.setSceneBackground,
    tmdbBackdrop: state.tmdbBackdrop,
    tmdbBackdropList: state.tmdbBackdropList,
    setTmdbBackdrop: state.setTmdbBackdrop,
    shuffleBackdrop: state.shuffleBackdrop,
  })));
  const hasBackdropPool = tmdbBackdropList.length > 0;
  const canShuffleBackdrop = tmdbBackdropList.length > 1;
  const activeSceneId = normalizeCinemaSceneId(sceneBackground);

  if (panel === 'aspect') {
    return (
      <div className="ds-dock__list" role="radiogroup" aria-label="画幅">
        {ASPECT_RATIOS.map((item) => (
          <MenuItem key={item.id} active={theaterAspect === item.id} icon={item.icon} title={item.label} description={item.description} onClick={() => setTheaterAspect(item.id)} />
        ))}
      </div>
    );
  }
  if (panel === 'backdrop') {
    return (
      <div className="ds-dock__list" aria-label="剧照与影院场景">
        <div className="px-4 pb-1 pt-2 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
          内置影院场景（与首页示例同源）
        </div>
        {CINEMA_DEMO_SCENES.map((scene) => {
          const isSceneActive = !tmdbBackdrop && activeSceneId === scene.key;
          return (
            <MenuItem
              key={scene.key}
              active={isSceneActive}
              icon={
                <span
                  className="block h-5 w-5 rounded-[4px] border border-[var(--rule-strong)]"
                  style={{ background: scene.background }}
                />
              }
              title={scene.name}
              description={scene.tagline}
              onClick={() => {
                setTmdbBackdrop(null);
                setSceneBackground(scene.key);
              }}
            />
          );
        })}

        <div className="mt-2 border-t border-[var(--rule-hair)] px-4 pb-1 pt-3 text-[11px] font-semibold tracking-wider text-[var(--ink-muted)]">
          TMDB 影片剧照
        </div>
        <MenuItem
          active={Boolean(tmdbBackdrop)}
          disabled={!hasBackdropPool}
          icon={<ImageIcon className="h-4 w-4 stroke-[2]" aria-hidden="true" />}
          title={hasBackdropPool ? `使用影片剧照（${tmdbBackdropList.length} 张）` : '使用影片剧照'}
          description={hasBackdropPool ? '取自匹配影片' : '需先匹配影片'}
          onClick={() => { if (hasBackdropPool && !tmdbBackdrop) setTmdbBackdrop(tmdbBackdropList[0]); }}
        />
        {canShuffleBackdrop ? (
          <MenuItem
            icon={<Shuffle className="h-4 w-4 stroke-[2]" aria-hidden="true" />}
            title={carouselOn ? '下一张' : '更换剧照'}
            description={
              !tmdbBackdrop
                ? '需先启用影片剧照'
                : carouselOn
                  ? '下一张，并暂停轮播'
                  : '随机选取另一张'
            }
            disabled={!tmdbBackdrop}
            onClick={() => {
              if (!tmdbBackdrop) return;
              if (carouselOn && onAdvanceStill) onAdvanceStill();
              else shuffleBackdrop();
            }}
          />
        ) : null}
      </div>
    );
  }
  return null;
};
