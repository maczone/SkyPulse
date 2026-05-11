<p align="center">
  <img src="public/preview.png" alt="SkyPulse Preview" width="800">
</p>

<h1 align="center">✈️ SkyPulse</h1>

<p align="center">
  <strong>航班实时追踪系统</strong> — macOS 风格桌面航班状态 Widget
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/shadcn/ui-Latest-black" alt="shadcn/ui">
  <img src="https://img.shields.io/badge/Prisma-SQLite-2D3748?logo=prisma" alt="Prisma">
</p>

<p align="center">
  <a href="#功能特性">功能特性</a> • <a href="#技术架构">技术架构</a> • <a href="#快速开始">快速开始</a> • <a href="#项目结构">项目结构</a> • <a href="#开发指南">开发指南</a>
</p>

---

## 功能特性

### 🔍 搜索与展示
- **单航班搜索** — 支持国内外主要航空公司航班号查询
- **批量搜索** — 最多 10 个航班并行查询
- **搜索自动补全** — 实时匹配航班号、航司名称、城市、机场代码
- **搜索历史** — localStorage 持久化 + 跨 Tab 同步
- **Widget / 列表** 双视图切换
- **命令面板** — `⌘K` 快速搜索历史和当前航班
- **多维度筛选** — 按状态、航司、文本实时过滤

### 📊 航班详情
- **详情弹窗** — SVG 弧线航线可视化 + 机场天气 + 环形进度条 + 延误分析
- **航班对比** — 勾选 2 个航班并排对比 11 项指标
- **数据导出** — JSON / CSV / 剪贴板三种格式
- **日历导出** — ICS 文件 + Google / Outlook 日历集成
- **语音播报** — Web Speech API 中文语音播报
- **航班分享** — Web Share API + 剪贴板回退
- **航班备注** — 自动保存 + 字数限制
- **快捷操作面板** — 7 个快捷按钮（追踪/刷新/复制/日历/分享/语音/详情）

### 📍 航线地图
- **Canvas 地图** — 世界地图轮廓 + 航线可视化
- **动画飞机** — 沿弧线运动的飞机图标
- **25 家航空公司品牌色** 系统

### 🔔 追踪与通知
- **航班追踪收藏** — Prisma + SQLite 持久化
- **自动刷新** — 30s / 1m / 5m 间隔
- **浏览器通知推送** — 状态变更 / 延误 / 到达实时提醒
- **航班动态时间线** — 事件日志（搜索/刷新/状态变更/取消/到达/延误）
- **航班统计面板** — 状态分布、准点率、延误分析、航司排名

### 🎨 视觉与交互
- **macOS Widget 风格** — 磨砂玻璃、圆角卡片、渐变背景
- **Light / Dark 主题** — 系统跟随 + 手动切换
- **6 种主题色** — 默认蓝/翡翠绿/琥珀橙/玫瑰红/紫罗兰/青碧色
- **Framer Motion 动画** — 入场/退场/悬停/布局动画
- **45+ CSS 工具类** — glass-sweep, card-glow, ripple, text-shimmer, gradient-mesh 等
- **浮动光球背景** — 3 个不同周期的动画光球
- **流动渐变边框** — Header 和搜索卡片
- **响应式设计** — 移动端适配 + 底部抽屉 + 浮动按钮
- **PWA 支持** — 安装提示 + manifest 配置
- **键盘快捷键** — `⌘K` 搜索 / `Esc` 关闭 / `⌘R` 刷新 / `1` `2` 切换视图

### 🌤️ 机场天气
- **实时天气查询** — 机场温度、湿度、风速、天气描述
- **智能缓存** — 10 分钟本地缓存 + 模拟数据回退

### 📱 移动端
- **底部航班抽屉** — Sheet 组件 + 浮动 FAB 按钮
- **自适应布局** — sm/md/lg/xl 四级断点
- **触控优化** — 44px 最小触摸目标

---

## 技术架构

### 核心技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| **Next.js** | 16 (App Router) | 全栈框架 |
| **React** | 19 | UI 渲染 |
| **TypeScript** | 5 | 类型安全 |
| **Tailwind CSS** | 4 | 样式系统 |
| **shadcn/ui** | Latest | 组件库 |
| **Prisma** | 6 | ORM (SQLite) |
| **Zustand** | 5 | 客户端状态管理 |
| **Framer Motion** | 12 | 动画引擎 |
| **Lucide Icons** | Latest | 图标库 |
| **Recharts** | 2 | 数据可视化 |

### 后端 API

| 路由 | 方法 | 描述 |
|------|------|------|
| `/api/flights/search` | POST | 航班号搜索（LLM + Web Search + 模拟回退） |
| `/api/flights/track` | GET/POST/DELETE | 追踪航班 CRUD |
| `/api/flights/refresh` | POST | 刷新航班数据 |
| `/api/flights/weather` | GET | 机场天气查询 |

### 数据模型

```
TrackedFlight {
  id           String   @id
  flightNumber String
  airline      String
  departure    String   // 机场代码
  arrival      String   // 机场代码
  departureTime String?
  arrivalTime   String?
  status       String   // scheduled/boarding/departed/in_flight/arrived/landed/delayed/cancelled
  date         String
  note         String?
  createdAt    DateTime
  updatedAt    DateTime
}
```

---

## 快速开始

### 前置要求

- **Node.js** >= 18
- **Bun** >= 1.0（推荐）或 npm / yarn
- **Git**

### 安装

```bash
# 克隆仓库
git clone https://github.com/your-username/skypulse.git
cd skypulse

# 安装依赖
bun install

# 配置环境变量
cp .env.example .env

# 初始化数据库
bun run db:push
```

### 环境变量

创建 `.env` 文件（参考 `.env.example`）：

```env
# 数据库（SQLite，相对路径）
DATABASE_URL=file:./db/custom.db
```

### 开发模式

```bash
# 启动开发服务器
bun run dev
```

访问 [http://localhost:3000](http://localhost:3000)

### 生产构建

```bash
# 构建
bun run build

# 启动
bun run start
```

### 数据库管理

```bash
# 推送 schema 到数据库
bun run db:push

# 生成 Prisma Client
bun run db:generate

# 运行迁移
bun run db:migrate

# 重置数据库
bun run db:reset
```

---

## 项目结构

```
skypulse/
├── public/                     # 静态资源
│   ├── icon-192.png           # PWA 图标
│   ├── icon-512.png
│   ├── manifest.json          # PWA 配置
│   ├── preview.png            # README 预览图
│   └── robots.txt
├── prisma/
│   └── schema.prisma          # 数据库模型
├── src/
│   ├── app/
│   │   ├── api/flights/       # API 路由
│   │   │   ├── search/        # 航班搜索
│   │   │   ├── track/         # 追踪管理
│   │   │   ├── refresh/       # 数据刷新
│   │   │   └── weather/       # 天气查询
│   │   ├── error.tsx          # 错误边界
│   │   ├── layout.tsx         # 根布局
│   │   ├── page.tsx           # 主页面
│   │   └── providers.tsx      # Theme + LazyMotion Provider
│   ├── components/
│   │   ├── flight/            # 航班业务组件 (35 个)
│   │   │   ├── FlightCard.tsx
│   │   │   ├── FlightWidget.tsx
│   │   │   ├── FlightDetailDialog.tsx
│   │   │   ├── FlightSearchWidget.tsx
│   │   │   ├── FlightRouteMap.tsx
│   │   │   ├── FlightStatistics.tsx
│   │   │   ├── FlightNotificationCenter.tsx
│   │   │   └── ...            # 更多组件
│   │   └── ui/                # shadcn/ui 基础组件
│   ├── lib/
│   │   ├── db.ts              # Prisma 客户端
│   │   └── utils.ts           # 工具函数
│   ├── store/
│   │   └── flight-store.ts    # Zustand 状态管理
│   ├── types/
│   │   └── flight.ts          # TypeScript 类型定义
│   └── app/globals.css        # 全局样式 + CSS 工具类
├── .env.example
├── .gitignore
├── components.json            # shadcn/ui 配置
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
└── tsconfig.json
```

---

## 开发指南

### 代码规范

- **ESLint** — `bun run lint` 检查代码质量
- **TypeScript 严格模式** — 所有文件必须通过类型检查
- **shadcn/ui 组件** — 优先使用 `src/components/ui/` 中的组件

### 添加新组件

1. 在 `src/components/flight/` 下创建 `.tsx` 文件
2. 使用 `export function ComponentName()` 命名导出
3. 如需 SSR 安全（使用浏览器 API），在 `src/app/page.tsx` 中通过 `dynamic()` 导入：
   ```tsx
   const MyComponent = dynamic(
     () => import('@/components/flight/MyComponent')
       .then(m => ({ default: m.MyComponent })),
     { ssr: false }
   );
   ```

### 状态管理

- **全局状态** — `src/store/flight-store.ts` (Zustand)
- **服务端状态** — Prisma + SQLite
- **外部存储** — `useSyncExternalStore`（时间、搜索历史、通知偏好等）

### CSS 工具类

项目包含 45+ 自定义 CSS 工具类（定义在 `globals.css`）：

| 类名 | 效果 |
|------|------|
| `card-glow` | 卡片悬停外发光 |
| `glass-sweep` | 玻璃光扫动画 |
| `animated-border-top` | 顶部流动渐变边框 |
| `text-gradient` | 文字渐变 |
| `hover-lift` | 悬停微上移 |
| `gradient-mesh` | 渐变网格背景 |
| `animate-float` | 浮动动画 |
| `text-shimmer` | 文字流光 |
| `tilt-hover` | 3D 透视悬停 |
| `spotlight` | 鼠标聚光灯 |

---

## 组件一览 (35 个航班组件)

| 组件 | 功能 |
|------|------|
| `FlightCard` | 航班列表卡片 |
| `FlightWidget` | macOS 风格航班 Widget |
| `FlightSearchWidget` | 搜索输入 + 快速查询 |
| `FlightSearchAutocomplete` | 搜索自动补全 |
| `FlightDetailDialog` | 航班详情弹窗 |
| `FlightTrackerPanel` | 追踪航班面板 |
| `FlightNotificationCenter` | 通知中心 |
| `FlightTimeline` | 航班动态时间线 |
| `FlightStatistics` | 统计面板 |
| `FlightFilterBar` | 多维度筛选器 |
| `FlightComparisonDialog` | 航班对比 |
| `FlightRouteMap` | Canvas 航线地图 |
| `FlightRouteArc` | SVG 弧线航线 |
| `FlightStatusBadge` | 增强状态徽章 |
| `FlightProgress` | 飞行进度条 |
| `FlightProgressRing` | 环形进度条 |
| `FlightDelayAlert` | 延误风险评估 |
| `FlightCalendarExport` | 日历导出 |
| `FlightDataExport` | 数据导出 |
| `FlightVoiceAnnounce` | 语音播报 |
| `FlightQuickActions` | 快捷操作面板 |
| `FlightShareButton` | 航班分享 |
| `FlightNoteEditor` | 航班备注 |
| `BatchSearchDialog` | 批量搜索 |
| `SearchCommandPalette` | 命令面板 |
| `SearchHistoryPanel` | 搜索历史 |
| `ScrollingFlightTicker` | 滚动航班条 |
| `MobileFlightDrawer` | 移动端抽屉 |
| `KeyboardShortcuts` | 键盘快捷键 |
| `OnboardingOverlay` | 新手引导 |
| `ThemeAccentPicker` | 主题色选择器 |
| `PWAInstallPrompt` | PWA 安装提示 |
| `AirlineLogo` | 航司 Logo |
| `AirportWeatherBadge` | 机场天气 |
| `FlightSkeleton` | 加载骨架屏 |
| `ProgressRing` | 通用进度环 |

---

## 键盘快捷键

| 快捷键 | 功能 |
|--------|------|
| `⌘K` / `Ctrl+K` | 打开命令面板 |
| `Esc` | 关闭弹窗/面板 |
| `⌘R` / `Ctrl+R` | 刷新所有航班 |
| `1` | 切换 Widget 视图 |
| `2` | 切换列表视图 |

---

## 浏览器支持

- Chrome / Edge (推荐)
- Firefox
- Safari

需要支持 `Notification API`（推送通知）和 `Web Speech API`（语音播报）。

---

## 许可证

MIT License — 详见 [LICENSE](LICENSE) 文件。

---

<p align="center">
  Built with ❤️ using Next.js, React, and Tailwind CSS
</p>
