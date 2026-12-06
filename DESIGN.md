# SaikoSubStudio 设计基础 · Paper Ledger

> 状态：已接线（`design/paper-tokens`；`design/no-green` 去掉墨绿托盘）。本文件是**唯一活设计规矩**，取代旧的 Ridgeline（奶油/森林绿/橘）`DESIGN.md`。
> **已作废（勿再当 Spec）**：Ridgeline 墨绿品牌色、柑橘强调 `#ef8d5f`、实心橙主按钮、选中态「实心橙块 + 绿字」、`data-paper="chrome"` 绿托盘。
> 旧的 `DESIGN.md`、`DESIGN_AUDIT.md`、`DESIGN_BACKLOG.md`、`DESIGN_PLAN.md` 已归档到 `docs/design-archive/`，只作历史参考。
>
> Token 源文件：`src/styles/paper-tokens.css` · 旧变量映射：`docs/design/token-mapping.md` · 对比度脚本：`docs/design/contrast.py` · 预览：`docs/design/preview.html`

## 1. 产品与模式

SaikoSubStudio 是一个字幕工作台：导入（Ingest）→ 校对与编辑（Workbench）→ 关灯预览（Theater）。用户长时间盯着一列列时间码和双语字幕行，反复点选、修改、比对。

- **模式：Operate（操作型工具）**。界面的任务是让内容和状态清楚，而不是吸引注意。产品简报优先于任何通用设计规则。
- **用户流程带功能**：先保证“导入 → 改 → 看”这条路顺，再加功能。三个步骤共用一套色板，只改变密度。
- **空态首页舞台与工作台分离**：Act 1 空态首页（`HomepageHeroStage`）以交互式影院字幕演示舞台展示核心能力并引导拖入/导入；一旦挂载文件进入队列，立即切入**挂载进纸单**（纯纸面账本清单，见 §6），按标准面板圆角、零阴影与统一工具词汇呈现。
- **鼠标优先**：主要操作都能点到；键盘快捷键只是补充，不能是唯一入口。可点区域不小于 32px。
- **气质**：纸面账本。暖纸、深墨、细线、一个强调色。安静、克制、像一本好用的账簿，不像营销页。

## 2. 原则

1. **内容是主角。** 字幕文字永远是屏幕上对比度最高的东西；外框、图标、装饰都要退后。
2. **颜色只表达意义。** 近乎单色的纸与墨；酒红只用于“当前/主要操作/选中”；状态色只用于状态。**不使用绿色作为品牌色或大面积底色**（托盘、logo、theme-color、进度、评分都不用绿）。
3. **用线和纸色分层，不用阴影。** 页面内的层次靠纸色深浅 + 1px 发丝线；只有真正浮在上面的东西（菜单、弹层、对话框）才有阴影。**唯一场景例外**：Act 1 空态首页舞台的影院画框（`.hero-cinema-frame`）与居中分体主钮（`.hero-split-cta`）允许使用柔和落地投影，以在暖纸桌面上建立明确视觉焦点；挂载文件进入清单与后续工作台后严格回归零阴影。
4. **两档墨。** 深+重（`--ink-strong` + 500/600）给要读的内容；浅+轻（`--ink-muted` + 400）给元数据。中间档尽量少用。
5. **账本结构。** 行、列、时间码对齐；表头上下一道粗线，行间发丝线；数字等宽对齐。
6. **平静的状态变化。** hover 只换底色，按下只再深一点，没有位移、缩放、发光（空态首页分体主钮与文件夹图标悬停反馈见 §6/§9）。
7. **不抄大厂，不堆套路。** 不做侧边色条、渐变字、常规页面毛玻璃、紫色渐变、卡片套卡片、霓虹光晕（空态首页影院画框的拖入暗幕遮罩 `.hero-drop-veil` 允许轻量 `backdrop-blur-[4px]`）。

## 3. 颜色

全部数值来自 `paper-tokens.css`，对比度由 `python3 docs/design/contrast.py` 计算（108 组，全部通过；改值必须重跑）。正文要求 ≥4.5:1，控件边界与焦点要求 ≥3:1（WCAG 2.x AA）。

### 3.1 工作室表面（Precision Silver Studio）

| Token | 值 | 用途 |
|---|---|---|
| `--paper-desk` | `#F2F4F8` | 工作区底色 |
| `--paper-sheet` | `#FFFFFF` | 面板、账本卡 |
| `--paper-raised` | `#FFFFFF` | 输入框、次按钮、弹层 |
| `--paper-sunken` | `#E9EDF3` | 托盘、表头、hover 行、禁用底、skeleton |

### 3.2 墨（中性深靛板岩阶调）

| Token | 值 | desk / sheet / raised / sunken | 用途 |
|---|---|---|---|
| `--ink-strong` | `#0F141C` | 16.77 / 18.47 / 18.47 / 15.72 | 标题、字幕正文、关键数值 |
| `--ink-body` | `#2A3342` | 11.55 / 12.72 / 12.72 / 10.83 | 说明段落 |
| `--ink-muted` | `#525E71` | 5.96 / 6.57 / 6.57 / 5.59 | 元数据、时间码、次要标签 |
| `--ink-placeholder` | `#626E80` | — / — / 5.17 / — | 输入占位 |
| `--ink-faint` | `#768295` | 3.89（sheet） | 只给图标、禁用、刻度；不承载必读文字 |

### 3.3 线

| Token | 值 | 对比 | 用途 |
|---|---|---|---|
| `--rule-hair` | `#E0E5EE` | 1.25（装饰） | 行间线、面板内分隔 |
| `--rule-strong` | `#C5CDD9` | 1.56（装饰） | 面板外框、分组线 |
| `--rule-control` | `#798598` | 3.74 raised/sheet | 输入框、次按钮边框（控件边界须 ≥3:1） |
| `--rule-ledger` | = ink-strong | — | 账本表头上下 1.5px 粗线 |

### 3.4 强调：影院酒红 Cinema Burgundy（唯一）

| Token | 值 | 对比 |
|---|---|---|
| `--accent` | `#8B1E32` | 作文字：desk 8.28 / sheet 9.01 / sunken 7.65 |
| `--accent-hover` | `#A1263D` | 按钮字 7.06 |
| `--accent-press` | `#701627` | 按钮字 10.97 |
| `--accent-ink` | `#FFF9F5` | 主按钮字 8.61 |
| `--accent-soft` | accent 10% | 选中行底；其上 ink-strong 15.61、accent 7.53 |

- 主按钮、当前步骤、选中行、链接用酒红；一个视图里只有一个主按钮。
- 旧方案的橘色（`#EF8D5F` / `#E07845`）在奶油底上做文字只有约 2–3:1，被 `--accent-text` 取代。

### 3.5 状态（与酒红分开）

| Token | 值 | sheet / sunken / 自身 10% 底 | 说明 |
|---|---|---|---|
| `--state-danger` | `#B0361C` | 5.94 / 5.03 / 5.08 | 朱红偏橙，和酒红一眼可分；实心按钮字 5.88 |
| `--state-warning` | `#8A5A0B` | 5.67 / 4.81 / 4.95 | 深琥珀（旧 `#C4893A` 做字不达标） |
| `--state-success` | `#2D6640` | 6.52 / 5.53 / 5.63 | 完成、已校对。**全站唯一的绿**，只用于小面积状态指示（勾、小圆点、提示条细边），不做底色；进度和评分不用它 |
| `--state-info` | `#2E5A84` | 6.91 / 5.86 / 5.96 | 提示、处理中 |

状态永远是“图标/文字 + 颜色”双通道，不只靠颜色。

### 3.6 焦点

`--focus-ring: #2E5A84`（sheet 6.91:1），2px 环 + 2px 间隙，只在 `:focus-visible` 时出现，鼠标点击不出环。焦点色用蓝而不用酒红，这样主按钮上的焦点也看得见。

### 3.7 深色主题与局部深色表面

全站主题挂在 `html[data-theme="light|dark"]`（托盘小开关 + `localStorage nexus_site_theme`；首次无存档时可用系统偏好作默认）。深色 remap 与关灯放映同族暖近黑，**不是**冷蓝灰、也不是反相。

局部仍用属性：`:root` / `[data-paper="sheet"]` 为浅纸（sheet 用来在深色里重新放一块浅纸）；`[data-paper="theater"]` 关灯放映必须继续在 Act 3 局部覆盖主题。组件尽量读语义 token，不必为主题各写一套。

**纸面托盘（顶栏/底栏/步骤条）**：直接用浅色 token。底 `--paper-sunken #EFECE7`，与页面/信息栏（`--paper-sheet`）之间一条 `--rule-hair` 发丝线无缝衔接；字 `--ink-strong`（15.86）/ `--ink-body`（12.08）/ `--ink-muted`（6.15）；托盘按钮 `--paper-raised` 底 + `--tray-line-control`（= `--ink-placeholder`，sunken 上 4.60）边，图标带顺滑明暗旋转切换与酒红标记。**当前步骤 = `--paper-raised` 纸片 + 墨字（18.69）+ `layoutId` 弹性滑行酒红下划线**；其余步骤统一中性（sunken 底 + 发丝分隔线）。

- `[data-paper="theater"]` / `[data-theme="dark"]`（Cinema Obsidian）：底 `#0E0D0C`/`#161514`/`#1F1D1B`，字 `#F2EDE4`（16.65/15.64/14.41）、muted `#A69E92`（≥6.34）、强调提亮为 `#DF6B80`（按钮，深字 6.06）与 `#F0A3B2`（文字 ≥8.47）；状态色均 ≥6.1。

## 4. 字体

只用已经在仓库里或系统自带的字体（`public/fonts/geist`、`public/fonts/noto-serif-sc`），CSP 不变。

| 角色 | Token | 栈 |
|---|---|---|
| UI / 字幕 | `--pt-font-ui` | Geist Sans → PingFang SC → Hiragino Sans GB → Microsoft YaHei UI → Noto/Source Han Sans → system-ui |
| 时间码 / 数值 | `--pt-font-mono` | Geist Mono → SF Mono → Cascadia Mono → … → PingFang SC |
| 片名 | `--pt-font-title` | Noto Serif SC（只有 500/700 字重，用 500） |

- **变化点（待确认）**：现有 `--font-sans` 是中文字体在前；这里改为 Geist 在前，让英文、数字在 Mac/Windows 上一致，中文自动回退到系统黑体。若接线后中英混排基线不齐，退回中文在前。
- 字重只有 400 / 500 / 600。不用 700：PingFang 最高到 600 左右，且 `font-synthesis: none` 下 700 会退化，中英粗细不一致。
- 时间码、序号、时长一律 `font-variant-numeric: tabular-nums`。
- 中文段落行高 1.6（`--pt-leading-cjk`），UI 1.45，标题 1.25；标题用 `text-wrap: balance`，段落 `pretty`。
- 不用全大写做中文标签；英文小标签可用 `--pt-tracking-caps`。

| Token | 尺寸 | 用途 |
|---|---|---|
| `--pt-size-micro` | 12 | 语言牌、徽标（下限） |
| `--pt-size-meta` | 13 | 元数据、时间码、提示 |
| `--pt-size-dense` | 14 | 账本行、紧凑控件 |
| `--pt-size-control` | 15 | 按钮、输入 |
| `--pt-size-body` | 16 | 正文、字幕预览 |
| `--pt-size-title` | 18 | 面板标题 |
| `--pt-size-page` | 20 | 页标题、片名 |
| `--pt-size-display` | 24 | 空态大标题（上限） |

## 5. 间距、圆角、层级

- 间距 4 基准：`--pt-space-1…7` = 4 / 8 / 12 / 16 / 24 / 32 / 48。账本行 `8px 12px`。
- 控件高 36 / 32 / 28（`--pt-control-h*`），可点区域 ≥32。
- 圆角（为工具软化，不做胶囊）：xs 2（数据标记）· sm 4（chip、语言牌）· **md 6（按钮、输入）** · lg 8（面板、菜单）· xl 12（对话框上限）· pill 只给开关轨道。
- 层级：常规页面内 **零阴影**，靠纸色 + 线。浮层二选一只用阴影：`--pt-elev-float`（菜单、popover、toast）、`--pt-elev-modal`（对话框）。不叠“边框 + 阴影 + 光晕”。**Act 1 空态首页舞台例外**：`.hero-cinema-frame` 与 `.hero-split-cta` 允许单层柔和落地投影以确立主舞台层级。
- 对话框遮罩 `--pt-scrim`；点遮罩不关闭有未保存修改的对话框。

## 6. 组件规则

**按钮**（高 36，圆角 6，字 15/500）
- 主要：`--accent` 底 + `--accent-ink` 字；hover → `--accent-hover`；按下 → `--accent-press`；不位移、不缩放、不发光。
- 次要：`--paper-raised` 底 + 1px `--rule-control` 边 + `--ink-strong` 字；hover → `--paper-sunken`。
- 安静：透明底 + `--ink-body`；hover → `--paper-sunken`。用于工具条。
- 危险：默认是次要样式 + `--state-danger` 字；只有确认对话框里才用实心 `--state-danger`。
- 禁用：`--paper-sunken` 底 + `--ink-faint` 字 + `cursor: not-allowed`；不用整体透明度。
- 加载中：保持宽度，文字换成“处理中…”，不放转圈。

**输入框**：`--paper-raised` 底、1px `--rule-control` 边、圆角 6、高 36；占位 `--ink-placeholder`；聚焦边变 `--accent` + 焦点环；错误边 `--state-danger` + 下方文字说明。

**账本行（字幕表）**
- 表头：`--paper-sunken` 底，上下 1.5px `--rule-ledger`，13/500 `--ink-muted`。
- 行：14/400，行间 1px `--rule-hair`，无斑马纹；序号、时间码用 mono + tabular-nums + `--ink-muted`。
- 双语：原文 `--ink-strong`，译文 `--ink-body`，同一格上下排，行高 1.6。
- hover：`--paper-sunken`；选中：`--accent-soft` 底 + 序号变 `--accent-text`，**不加左侧色条**。
- 状态列：文字 + 小圆点，颜色走 `--state-*`。

**面板**：`--paper-sheet` 底、1px `--rule-strong` 边、圆角 8、无阴影；标题 18/600 + 下方发丝线。不在面板里再套卡片，用分隔线分组。

**纸面托盘**：不加 `data-paper`；`--paper-sunken` 底 + 发丝线分隔页面；步骤之间用发丝线；当前步骤 raised 纸片 + 墨字 + 酒红下划线。

**进度与评分**：进度条、评分环用墨色（高分）/酒红（中段），低分才用 `--state-danger`；不用绿色。

**品牌标与浏览器色**：logo 为墨底 `#141210` + 纸色字幕轨 + 酒红条；`theme-color` / manifest `theme_color` = 托盘色 `#EFECE7`。

**首页空态舞台（Act 1，`HomepageHeroStage` + `homepage-hero.css`）**：
- 仅在 `queuedItems.length === 0` 时展示：上方为交互式影院字幕画框（`.hero-cinema-frame`，圆角 12、`1px solid var(--rule-strong)`、暗幕底 `#12100E` 与轻微落地投影），中间留出 `46px` 格式倾倒跑道，下方为居中分体主操作钮 `[ 导入字幕 | 文件夹 ]`（`.hero-split-cta`，高 46、圆角 11、`--accent` 实心底 + 左侧酒红主选文件 + 右侧分隔半透深底选文件夹）。
- 画框内悬浮半透明暗底 HUD 胶囊（`.hero-screen-hud`）：左上显示当前双轨状态与样片计数滚筒（1–3 切换），右上为 4 枚机械密码锁式功能滚筒（字体 / 配色 / 副语 / 顶部歌词），支持点击切换与聚焦/悬停后滚轮拨动（采用显式 `{ passive: false }` 监听，页面可滚动时未聚焦且悬停未满 220ms 不拦截页面滚动）。
- 拖入文件时画框内出现 `.hero-drop-veil`（允许 `backdrop-blur-[4px]` 与四角 `--accent` 取景框），其余工作区面板仍严禁毛玻璃。

**挂载进纸单（Act 1，`DragZone` 队列态 + `IngestDesk` + `DeskVolumeIcon`）**：
- **面板与圆角**：`queuedItems.length > 0` 时以单张纸面进纸单（`.desk-stage-shell--mounted`）承载清单，`--paper-sheet` 底 + `1px solid var(--rule-strong)` 边 + 标准面板圆角 `--pt-radius-lg`（8px）、零阴影；因内嵌底栏需向上弹出菜单，外壳使用 `overflow: visible`，内嵌顶栏、底栏与拖入横幅的外贴角统一使用 `calc(var(--pt-radius-lg) - 1px)`（7px），避免圆角错层。
- **表头（`--paper-raised`）**：左侧「待整理字幕」标题与 `tabular-nums` 统计行（`--ink-muted`）及可选导入摘要 chip；右侧放「官方字幕」「原创」双切换 chip（真实 `<input type="checkbox">` 语义，选中态走 `--accent-soft` + `--accent-line` + `--accent-text`，`:focus-visible` 走 `--focus-ring` 焦点环）。
- **上下文条（按需出现）**：仅在存在共同文件名前缀或可叠放同源系列时渲染；左侧折叠展示一次 `共同前缀`（标签与 `MiddleTruncate` 元数据均不得用 `--ink-faint`），右侧在存在可叠放同源系列时提供「清单 | 叠放 · N」分段切换（热区高 `≥32px`）；单部影片的多语言文件不提示也不提供叠放切换。
- **账本清单行与叠放视图**：
  - 行内复用 `FileFormatIcon`（叠放视图用 `DeskVolumeIcon`；hover 只换底色，禁止衬底位移），主列以 `MiddleTruncate` 突出区分尾段，定宽语言列对齐 `LanguageMark`（叠放组按组内所有文件聚合去重全部语种，超过 2 项收为 `+N`），文件体积、前缀说明等可读元数据统一使用 `--ink-muted`（不用 `--ink-faint`）。
  - 所有行内交互按钮（展开/收起、单行移除 `×`、分段切换、叠放抽屉单集移除 `×`）可点热区一律 `≥32px`（`--pt-hit-min`），并具备 `:focus-visible` `--focus-ring`。
  - 压缩包明细抽屉与叠放抽屉采用内嵌 `--paper-sunken` 区域，只做 `opacity` 淡入淡出（不做 `height: 0 → auto` 宽高布局动画）。
- **内嵌底栏（`--paper-raised`）**：左侧依次为「+ 继续添加」（向上弹出 `.ui-menu`）、「清空」（内联 4s 二次确认整行替换）与「仅在本地处理」（`--ink-muted`），右侧为本页唯一实心酒红主前进按钮「整理文件 >」（无按下缩放）；`<640px` 移动端折成双行并拉通主按钮全宽。
- **继续拖入反馈**：拖拽悬停时外框边框切为 `--accent`，并在顶部以透明度淡入 `--accent-soft` 提示条（无高度变化动画）。
- **双轨体检、快速本地整理与工作台可逆复核（Act 1 Stage 3 & Act 2，`DragZone` + `trackPreflight` + `AlignmentModeShowcase` + `WorkbenchStep`）**：
  - 导入拖入与阶段推进不再注入人造 `sleep` 延迟（仪式最短门限收短至 `320ms`，仍完整等待 TMDB 结果），整理期间顶部渲染 5 步动态轨道（`读取 → 识轨 → 归组 → 匹配 → 完成`）与实时标签，不再把下方面板洗灰。
  - 第 3 阶段片源卡在桌面端隐藏原生纵向滚动条占位缝；取消旧「智能 / 精校」盲选卡片，改为默认「自动对齐」+ 头部紧凑「自动对齐 | 严格守轴」切换，下方 `AlignmentModeShowcase` 由 `diagnoseTrackPair` 提供真实预检状态（吻合 / 偏移 / 断句差异）、预计配对率与同时间窗匹配样本台词，并联动 TMDB 剧照/海报（未匹配回落到「暖金胶片」场景）。
  - 工作台输出策略分段更名为 **「完整 / 去音效 / 仅对白」**（内部键值保持 `keep` / `smart` / `clean`），并在双轨工作台顶栏提供可逆的 `对齐: 自动 | 守轴` 切换，无需退回导入页；多行复核组（如 `#1–#5`）在列表左侧贯通整组边框，区分 `watch`（边界留意）与 `review`（结构差异），「改」作用于当前焦点行。
- **第三幕内置影院场景与字幕配色联动（`src/core/cinemaPresets.ts` + `ScreenSimulator` + `ControlDeck` + `StyleSidebar`）**：
  - 第一幕空态英雄舞台与第三幕放映厅共用 `暖金胶片（amber-2046）`、`星际冷蓝（starlight）`、`暗夜玫瑰（midnight-rose）` 3 套内置影院渐变背景与双语字色案例；匹配到 TMDB 剧照时优先播剧照，未匹配或手动切回时可在「剧照与影院场景」及「样式 · 内置影院配色案例」一键选用并导出。
- **配套静态入口页（`/guide`、`/about`、`/feedback`）**：
  - 顶栏导航与移动端抽屉提供「指南 / 隐私 / 反馈」入口，共用 `SystemTray`、`AppShell` 与浅/深双主题，涵盖三幕流程与本地数据流图示、TMDB 法律署名与常见问题折叠解答。

**格式图标（`FileFormatIcon` / `FileFormatGlyph`）**：只用纸 / 墨 / 酒红三色双色调行业意象（SRT 折角文档、ASS 酒红样式角星芒、ZIP 拉链收纳袋、RAR 三册束带叠书、7z 双切块 `7|z`、文件夹标签夹）；纸片本体保持不透明，叠放时不透出下层内容。

**焦点环**：`outline: var(--focus-ring-width) solid var(--focus-ring); outline-offset: var(--focus-ring-offset);` 仅 `:focus-visible`。

**加载**：skeleton（`--skeleton` 纯色块，形状贴近真实内容）；可以有 1.6s 的轻微透明度脉动，减少动效时静止。不用转圈占满面板。

**浏览器表面**：`::selection` 用 `--selection-bg`；`caret-color: var(--accent)`；滚动条 thumb 用 `--scrollbar-thumb`；`accent-color: var(--accent)`。


## 7. 交互分层（A–E）

适用于导入确认 / 工作台 / 预览的 InfoBar 与幕内控件（Act 2 契约；导入页同吃）。实现皮：`.ui-action` / `.ui-action--info` / `.ui-action--solid` 等（见 `src/styles/globals.css`）。

| 层 | 含义 | 形态 |
|---|---|---|
| **A** | 信息展示 | 排印 / 轻元数据；非按钮 |
| **B** | ⓘ 提示 | 只放补充说明；点击区 ≥32 |
| **C** | 信息录入 | 输入、开抽屉/概览等入口；用 `.ui-action--info` 等，**禁用** `ui-action--quiet` |
| **D** | 数据筛选 | 显式筛选/模式切换（如 OutputMode）；可点但不是流程推进 |
| **E** | 操作 | 确认、清除、前进、危险确认；真控件，不是下划线伪链 |

**InfoBar**
- `status` / display：**A**，若有模式切换则为 **A + 显式 D**（如 OutputMode）。
- `actions`：**只放 E**。
- 每屏 **一个** 实心主前进（酒红 `.ui-action--solid`），默认落在右下（例：工作台「打开预览」）。
- 返回：**左下 XOR 顶栏 chevron**，二者只留一条，不双轨。
- 清除 / 关闭类：必须是真 **E** 控件，禁止做成 quiet 下划线文字装内容。
- 闸门红字：默认锁在 **A**（只读提示）；用户点进筛选后才升为 **D**（软选皮）。
- 主钮 ≤1：同一视图不得出现第二个实心酒红主按钮。

## 8. 信息层级 / 跨区从属

跨区原则：任务身份、片源信息、操作钮 **不得同权同皮**。A–E 管控件语义；本节管「谁压过谁」。

1. **任务身份 / 任务切换 > 剧集 · TMDB 片源信息。**
2. 任务轨放在 **InfoBar 主位**，或紧贴标题旁的任务轨；不要压在内容卡里当附属 chip。
3. 「N 个任务 · 格式 · 来源」是 **轻 A** 元数据，不得做成按钮皮，也不得与任务轨抢一级。
4. 海报 / TMDB / 片名 / 年份 / 类型标签留在 **片源卡**；类型是片源附属 A，视觉权重低于任务轨。
5. 取消、移除、继续添加、开始合轴等属 **E**，与 A 元数据、片源标签 **不同皮**；危险项用确认槽或图标，避免一排 quiet 字钮。
6. 任务名有空间就完整显示，禁止无必要的硬 `max-width` + truncate；不够再 truncate 并保留 `title`。

## 9. 动效（Operate）

- 时长：`--motion-fast` 150（hover、颜色）· `--motion-base` 200（展开、切换）· `--motion-slow` 250（抽屉、对话框，上限）· `--motion-exit` 150（退出比进入快）。
- 曲线：进入 `--motion-ease-out`，退出 `--motion-ease-in`。
- 只动 `opacity`、`transform`、颜色；不动宽高布局。
- 没有页面加载动画、没有装饰动画、没有弹跳。
- `prefers-reduced-motion`：时长都压到 150，`--motion-move` 归零（位移去掉，颜色/透明度保留）。
- **唯一例外（Act 1 舞台）**：
  - 跨区远距离移动（文件从列表落到舞台 / 暂存区，2026-10-30 批准）：`visualDuration` ≤ 350，弹簧 bounce 0，只动 transform。代码常量见 `src/core/motion.ts`。
  - **Act 1 空态首页舞台编排（`HomepageHeroStage`）**：仅空态首页允许按节拍演示「文件芯片自 CTA 后方滑出落定字幕基线 → 居中展开双语/歌词 → 46px 跑道前导/悬停倾倒格式图标 → 漏斗微动 → 机械滚筒步进」。`prefers-reduced-motion` 下直接落定在 `unfold` 静态演示态，所有循环动画停用且过渡压缩至 `10ms`。

## 10. 要做 / 不要做

| 要做 | 不要做 |
|---|---|
| 常规页用纸色 + 发丝线分层 | 常规页内卡片投影、卡片套卡片 |
| Act 1 空态舞台限定使用画框/主钮投影与拖入暗幕轻模糊 | 把首页影院重阴影/毛玻璃扩散到清单页或工作台 |
| 一个酒红主按钮 | 多个彩色按钮抢注意 |
| 选中 = 淡底 + 文字变色 | 左侧粗色条（>1px）、发光描边 |
| 时间码等宽对齐 | 渐变字、毛玻璃、紫色渐变、霓虹光晕 |
| 状态 = 图标/文字 + 颜色 | 只靠颜色区分状态 |
| skeleton 占位 | 全屏转圈、页面入场动画 |
| 圆角 6/8（空态画框 12 / 分体主钮 11） | 胶囊按钮、20px 大圆角面板 |
| 400/500/600 两档墨 | 700 粗体、灰上加灰的三四层文字 |
| 任务轨压过片源卡；E 与 A 不同皮 | 任务 / TMDB / 操作钮同权同皮 |
| 酒红实心主钮 ≤1 | Ridgeline 实心橙、选中「橙块+绿字」、绿托盘 |

## 11. 不在本次范围

- 字幕样式本身（`--lang-*`、`--fmt-*`、烧录预设的颜色）是用户内容的身份色，不迁移到这套 token。
- 工作台分类色（`--wb-cat-*`，含 review 的 `#B8433C`）是数据编码，本次保留不动，记录在 `docs/migration-notes.md`；以后再评估是否收进 `--state-*`。
- 旧名 `--v4-*` / `--v5-*` 现在只是指向新 token 的别名（`src/styles/globals.css`），映射见 `docs/design/token-mapping.md`；逐个改名是后续工作。

---

视觉原则参考 Cindy Design System（Apache-2.0）。
