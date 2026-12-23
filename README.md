# Pulse 脉搏 · AI 热点雷达

多源实时热点聚合 + AI 洞察的雷达式看板。后端 Express + Prisma(SQLite) + Socket.IO + node-cron，前端 React 19 + Vite 6 + Tailwind 4 + Recharts。

## 环境要求

- Node.js **>= 22**（pnpm 11 需要；本项目开发使用 Node v24.22.3 + pnpm 11.28.5）
- pnpm（monorepo workspace）

> 系统默认 Node 若低于 22，请先用 nvm 切到 ≥22 再执行 pnpm。

## 快速开始

```bash
# 1. 安装依赖（pnpm 会提示批准依赖构建脚本）
pnpm install
pnpm approve-builds        # 勾选 better-sqlite3 / esbuild / @prisma/engines / prisma

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env，填入 OPENROUTER_API_KEY（可选，缺省时 AI 摘要降级为本地规则）

# 3. 初始化数据库（生成 Prisma client + 建表）
pnpm db:generate
pnpm db:migrate

# 4. 启动（两个终端，或分别后台运行）
pnpm dev:server   # 后端 http://localhost:4000
pnpm dev:web      # 前端 http://localhost:5173
```

打开 http://localhost:5173 即可看到雷达看板。

## 脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev:server` | 启动后端（tsx watch） |
| `pnpm dev:web` | 启动前端（vite dev） |
| `pnpm build:web` | 构建前端产物到 `web/dist` |
| `pnpm db:generate` | 生成 Prisma client |
| `pnpm db:migrate` | 同步数据库表结构 |
| `pnpm typecheck` | 后端类型检查 |
| `pnpm test` | 运行后端测试（14 条） |

## 数据源

| 源 | 状态 | 说明 |
| --- | --- | --- |
| 微博热搜 / 百度热搜 / B站热门 | ✅ | 公开热榜接口 |
| Google News / Bing 资讯 | ✅ | RSS |
| 少数派 | ✅ | RSS |
| 知乎热榜 | ⚠️ | 需登录态，当前返回 401（优雅降级） |
| 36氪 | ⛔ | feed 改为反爬页，已禁用 |
| X(Twitter) | ⚠️ | 需 `X_BEARER_TOKEN` 等 key，未配置时自动禁用 |

## 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORT` | 4000 | 后端端口 |
| `DATABASE_URL` | `file:./dev.db` | SQLite 路径 |
| `OPENROUTER_API_KEY` | 空 | AI 摘要/洞察，缺省时用本地规则降级 |
| `OPENROUTER_MODEL` | `meta-llama/llama-3.1-8b-instruct` | 模型 |
| `X_BEARER_TOKEN` / `X_API_KEY` / `X_API_SECRET` | 空 | X 连接器 |
| `CRON_INTERVAL_MIN` | 30 | 采集间隔（分钟） |
| `WEB_ORIGIN` | `http://localhost:5173` | CORS 允许的前端源 |

## 目录结构

```
server/                后端
  prisma/schema.prisma 数据模型（HotItem / Event / TrendPoint）
  src/
    connectors/        数据源连接器
    aggregator/        事件聚类 + 相似度
    services/          OpenRouter AI + 本地规则（分类/情感/预测）
    routes/            REST 路由
    socket.ts          WebSocket 推送
    cron.ts            定时采集
    app.ts             Express 装配
    index.ts           入口
web/                   前端
  src/
    components/        Radar / FilterBar / Sparkline / HotCard / DetailPanel
    lib/               api / socket / labels
    App.tsx            Bento 网格布局
```

## API

- `GET /api/hotspots` — 聚合事件列表（支持 `category` / `source` / `q` 过滤）
- `GET /api/hotspots/:id` — 事件详情
- `GET /api/trends/:id` — 事件热度趋势
- `POST /api/ai/summarize` — AI 摘要（SSE 流式，无 key 时返回 `{stream:false, summary:null, ...}`）
- `GET /api/sources` — 各源健康状态
- `GET /api/health` — 存活探针
