# Pulse 脉搏 · AI 热点雷达 —— 方案 / 架构文档

> 版本：v1.1（后端改用 Express 5，前后端分离 + Socket.io 实时推送 + node-cron 30 分钟采集）
> 更新时间：2026-12-23
> 说明：第三方 API 端点均通过 MCP（Context7）+ 官方文档核实，避免过期地址。

---

## 1. 技术选型（详见 TECH-STACK.md）

| 层 | 选型 | 版本 |
|----|------|------|
| 后端框架 | **Express** | 5.3（最新稳定） |
| 前端 | **React + Vite + Tailwind CSS** | 最新 |
| 图表 | **Recharts** | 最新 |
| 实时通信 | **Socket.io** | v4 |
| ORM / 数据库 | **Prisma + SQLite** | Prisma 7 |
| 定时任务 | **node-cron** | 4.6（最新） |
| AI | **OpenRouter** | 最新 API |
| 语言 | TypeScript | — |

> 前端选 React + Vite 的原因：后端独立为 Express 后，前端只需一个 SPA（单页应用）调用 API + 接收 WebSocket 推送，无需 Next.js 的 SSR，更轻、更契合「独特前端 + 实时推送」的目标。

---

## 2. 系统架构（前后端分离）

```
┌──────────────────────────────────────────────────────────────┐
│                      web（React + Vite SPA）                  │
│   独特 Bento 界面 · 脉冲雷达动效 · 趋势图 · Socket.io 客户端   │
└──────────────────────────┬───────────────────────────────────┘
                           │  REST API + Socket.io (WebSocket)
┌──────────────────────────▼───────────────────────────────────┐
│                   server（Express 5 后端）                    │
│                                                              │
│  ┌────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │  REST 路由  │  │  Socket.io    │  │  node-cron 调度器     │ │
│  │ (榜单/详情/ │  │  (实时推送    │  │  (每30分钟采集)       │ │
│  │  AI/趋势)   │  │   新热点)     │  │                      │ │
│  └────────────┘  └──────────────┘  └──────────┬───────────┘ │
│                                               │               │
│                    ┌──────────────────────────▼───────────┐  │
│                    │          聚合层 Aggregator            │  │
│                    │  去重 / 限频 / 降级 / 入库 / AI调度    │  │
│                    └──────────┬───────────────────────────┘  │
│         ┌──────────┬─────────┼─────────┬──────────┐          │
│    ┌────▼────┐ ┌───▼────┐ ┌──▼────┐ ┌──▼───────┐ ┌▼──────┐ │
│    │搜索爬虫 │ │平台热榜 │ │媒体RSS│ │ X连接器  │ │AI服务 │ │
│    │连接器  │ │连接器  │ │连接器 │ │(官方v2) │ │(OpenRouter)│
│    └────────┘ └────────┘ └───────┘ └──────────┘ └───────┘ │
└─────────────────────────────────────────────────────────────┘
                           │
                    Prisma + SQLite（数据持久化）
```

---

## 3. 目录结构（规划）

```
ai-re/
├─ REQUIREMENTS.md            # 需求文档
├─ DESIGN.md                  # 方案文档（本文档）
├─ TECH-STACK.md              # 技术选型说明
├─ server/                    # Express 5 后端
│  ├─ prisma/schema.prisma    # 数据模型
│  ├─ src/
│  │  ├─ index.ts             # Express + Socket.io 启动
│  │  ├─ app.ts               # Express app 与中间件
│  │  ├─ routes/              # REST 路由
│  │  │  ├─ hotspots.ts
│  │  │  ├─ trends.ts
│  │  │  ├─ ai.ts
│  │  │  └─ sources.ts
│  │  ├─ connectors/          # 连接器（多源）
│  │  │  ├─ types.ts
│  │  │  ├─ web-search.ts
│  │  │  ├─ hotlists.ts
│  │  │  ├─ rss.ts
│  │  │  └─ twitter.ts
│  │  ├─ aggregator/index.ts  # 聚合去重 + AI 调度
│  │  ├─ services/            # openrouter.ts / xapi.ts / rules.ts
│  │  ├─ cron/scheduler.ts    # node-cron 定时采集
│  │  └─ socket.ts            # Socket.io 推送
│  └─ package.json
├─ web/                       # React + Vite 前端
│  ├─ src/
│  │  ├─ App.tsx
│  │  ├─ pages/               # 首页 / 详情页
│  │  ├─ components/          # Bento卡片 / 雷达 / 趋势图 / AI面板
│  │  └─ lib/socket.ts        # Socket.io 客户端
│  └─ package.json
└─ .env                       # 环境变量
```

---

## 4. 数据模型（Prisma / SQLite）

```prisma
generator client {
  provider = "prisma-client"   // Prisma 7 新 generator（非 prisma-client-js）
  output   = "./generated"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model HotItem {
  id           String   @id @default(cuid())
  title        String
  source       String            // weibo / zhihu / baidu / bing / x / rss ...
  sourceUrl    String?
  rank         Int?              // 源内排名
  heat         Float?            // 热度值
  category     String?           // AI 分类
  sentiment    String?           // AI 情感
  isNew        Boolean  @default(false)
  rankChange   Int?              // 排名变化
  rawPayload   String?           // 原始 JSON（备查）
  fetchedAt    DateTime @default(now())
  createdAt    DateTime @default(now())
  @@index([source, fetchedAt])
}

model Event {
  id           String   @id @default(cuid())
  title        String
  summary      String?           // AI 摘要
  insight      String?           // AI 一句话解读
  sentiment    String?           // AI 情感
  category     String?           // AI 分类
  prediction   String?           // 爆点预测：HOT / 爆点 / 平稳
  hotScore     Float    @default(0)
  status       String   @default("active")
  firstSeenAt  DateTime @default(now())
  updatedAt    DateTime @updatedAt
  items        HotItem[]         // 关联的多源条目
}

model TrendPoint {
  id        String   @id @default(cuid())
  eventId   String
  score     Float
  capturedAt DateTime @default(now())
  @@index([eventId, capturedAt])
}
```

---

## 5. 数据源连接器设计

统一接口：

```ts
// server/src/connectors/types.ts
export interface Connector {
  id: string;
  name: string;
  enabled: boolean;
  intervalMs: number;            // 限频间隔（默认 30 分钟）
  fetch(): Promise<RawHotItem[]>;
}

export interface RawHotItem {
  title: string;
  source: string;
  sourceUrl?: string;
  rank?: number;
  heat?: number;
  raw?: unknown;
}
```

### 5.1 网页搜索爬虫（无需 API）

- 搜索引擎 / 新闻聚合页：Bing News、Google News、DuckDuckGo、百度资讯。
- 使用服务端 `fetch` + HTML 解析（或 RSS/JSON 端点）。
- 限频：`intervalMs` 默认 30 分钟，指数退避，结果缓存。

### 5.2 平台热榜（公开 JSON）

- 微博热搜、知乎热榜、百度热搜 —— 抓公开 JSON 端点，解析排名与热度。

### 5.3 媒体 RSS

- 36氪、少数派、澎湃、华尔街见闻等 —— 解析 RSS XML。

---

## 6. X(Twitter) 官方 API v2 对接（已核实最新）

> 关键：**Base URL 是 `https://api.x.com/2/`**，不是旧的 `api.twitter.com`（避免过期代码）。

| 项 | 值 |
|----|----|
| Base URL | `https://api.x.com/2/` |
| 认证 | OAuth 2.0 App-Only → Bearer Token |
| 获取 Bearer Token | `POST https://api.x.com/2/oauth2/token`，`grant_type=client_credentials`（Basic auth：consumer key:secret） |
| 近期搜索 | `GET /2/tweets/search/recent?query=...&max_results=100` |
| 全量搜索 | `GET /2/tweets/search/all?query=...` |
| 分页 | `next_token` 参数 |
| 计费 | 按量付费，约 $0.005/条推文返回（无免费层，2026-02 起） |

请求示例：

```bash
curl "https://api.x.com/2/tweets/search/recent?query=AI%20lang:en&max_results=100" \
  -H "Authorization: Bearer $X_BEARER_TOKEN"
```

降级：若 X 连接器未配置 key 或失败，聚合层自动跳过该源，其余源照常工作。

---

## 7. AI 服务设计（OpenRouter，已核实最新）

| 项 | 值 |
|----|----|
| 端点 | `POST https://openrouter.ai/api/v1/chat/completions` |
| 认证 | `Authorization: Bearer <OPENROUTER_API_KEY>`（`sk-or-v1-` 开头） |
| 结构化输出 | `response_format: { type: 'json_object' }` 或 `json_schema` |
| 流式 | `stream: true`，SSE 流，响应 `message` → `delta` |

四个服务（模型名可配置，默认用高性价比模型）：

1. `cluster` — 输入多源 RawHotItem，输出合并后的 `Event`（JSON）。
2. `predict` — 输入热度序列，输出 `HOT / 爆点 / 平稳`。
3. `summarize` — 输入事件，输出摘要 + 一句话解读（流式）。
4. `sentiment` — 输入事件，输出情感 + 关键词（JSON）。

本地规则降级：OpenRouter 不可用/key 缺失时，用关键词匹配 + 热度阈值兜底。

---

## 8. REST API 设计（Express 5 路由）

| 路由 | 方法 | 说明 |
|------|------|------|
| `/api/hotspots` | GET | 榜单列表（支持 `?category=&source=&q=`） |
| `/api/hotspots/:id` | GET | 事件详情 + AI 解读 |
| `/api/trends/:id` | GET | 热度趋势曲线 |
| `/api/ai/summarize` | POST | 触发 AI 解读（流式 SSE） |
| `/api/sources` | GET | 各源抓取状态 |

---

## 9. 实时推送设计（Socket.io）

- 后端 `node-cron` 每 30 分钟触发一次采集 → 聚合去重 → 入库。
- 若发现**新热点 / 排名显著变化**，通过 Socket.io 向所有已连接前端 `emit` 事件（如 `hotspot:new`、`hotspot:update`）。
- 前端 `socket.on(...)` 实时更新榜单，无需刷新。
- 连接断开自动重连；无客户端在线时不推送。

---

## 10. 前端设计（独特视觉）

**主题：深空雷达 + 电光脉冲**（来自设计智能库推荐，已调高大胆度/动效）。

- 风格：Bento Box 不对称网格 + 深色 OLED + 玻璃拟态。
- 配色：深空黑背景 + 电光紫 `#7C3AED`（主）+ 青色 `#0891B2`（强调）+ 涨绿/跌红状态色。
- 字体：Fira Code（等宽，用于排名/热度数字）+ Fira Sans（正文）。
- 招牌视觉：
  - 顶部「脉冲雷达」同心波纹扩散动效。
  - 热点卡片「热度脉搏线」（streaming area chart）。
  - 排名等宽数字 + 升降徽章（↑3 / ↓5 / NEW / 🔥HOT）。
  - AI 解读逐字流式输出 + 「AI 生成」标识。
  - 卡片 hover 微缩放 1.02 + 圆角 16px + 柔和阴影。
- 无障碍：减少动效开关、键盘可达、图表文本降级、更新时间与过期状态标注。

---

## 11. 采集与限频策略

- **node-cron 调度**：默认 `0 */30 * * * *`（每 30 分钟，6 段 cron：秒 分 时 日 月 星期），间隔可用 `CRON_INTERVAL_MIN` 配置。
- 每个连接器独立 `intervalMs`（默认 30 分钟），失败指数退避。
- 请求头声明 `User-Agent`，遵守 `robots.txt`。
- 结果缓存，避免重复请求；抓取结果入库保存历史趋势。

---

## 12. 环境变量（.env）

```env
PORT=4000
DATABASE_URL="file:./dev.db"
OPENROUTER_API_KEY=sk-or-v1-...      # OpenRouter
OPENROUTER_MODEL=meta-llama/llama-3.1-8b-instruct
X_BEARER_TOKEN=...                    # X API v2 Bearer Token（或下方 consumer 凭据）
X_API_KEY=...                         # 可选，用于自动生成 Bearer Token
X_API_SECRET=...
CRON_INTERVAL_MIN=30                  # 采集间隔（分钟）
WEB_ORIGIN=http://localhost:5173       # 前端地址（CORS）
```

---

## 13. 开发计划（分阶段）

| 阶段 | 内容 | 产出 |
|------|------|------|
| P1 | 后端脚手架（Express 5 + Prisma）+ 数据模型 + 聚合层 + 搜索/热榜/RSS 连接器 + 榜单 API + node-cron | 能抓取展示多源热点 |
| P2 | OpenRouter 接入 + 4 个 AI 服务 + 事件聚类 | AI 能识别/合并/解读 |
| P3 | X(Twitter) API v2 连接器 + Socket.io 实时推送 | 拉取最新推文 + 实时推送 |
| P4 | 独特前端（React+Vite，Bento + 雷达 + 趋势图 + AI 面板 + 详情页 + Socket.io 客户端） | 完整网页版 |
| P5 | 测试（单元 + 端到端自测）+ 修复 | 交付验收 |
| P6 | Agent Skills（验收通过后） | DSH 可调用热点查询技能 |

---

## 14. 测试与验收方案

- **单元测试**：连接器解析、聚合去重、AI JSON 解析、规则降级。
- **集成自测**：启动 server → cron 触发抓取 → 入库 → 榜单 API → Socket.io 推送 → 前端渲染 → AI 解读链路。
- **验收**：对照 REQUIREMENTS.md 第 9 节验收标准逐条确认。

---

## 15. 风险与对策

| 风险 | 对策 |
|------|------|
| 平台热榜 / 搜索页结构变动导致解析失败 | 连接器独立、解析器可快速替换、失败降级跳过 |
| X API 按量计费成本 | 30 分钟限频抓取、只拉必要字段、设置预算上限 |
| OpenRouter 不可用 | 本地规则引擎降级，页面照常可用 |
| 爬虫被反爬/封禁 | 限频 + 退避 + User-Agent + robots.txt 合规 |
