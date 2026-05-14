# 小红书 AI 写作助手

专为小红书创作者设计的垂直工具：一键完成「主题 → 标题 → 正文 → 违禁检测」，支持与独立「违禁词检测」、`localStorage` 历史记录以及卡密 VIP。

---

## 功能概览

| 功能 | 说明 |
|------|------|
| **一键创作** | 填主题 → 生成标题候选 → 选标题 → **生成正文后自动违禁词检测**（一步内完成）；可一键改写高风险片段后复制全文 |
| **违禁词检测** | 本地词库 + AI 复检，分级风险、摘要说明、高亮与改写建议 |
| **一键改写** | 依据检测结果极小改动原文，兼顾语气 |
| **历史记录** | 创作 / 检测 / 改写结果写入浏览器 `localStorage`，**最多保留 20 条**（换设备不同步） |
| **使用次数** | 未登录：**免费 8 次 / 自然日**（`localStorage` 计数）；**VIP 不限次** |
| **付费与激活** | 站内展示微信收款二维码（`public/erweima.jpg`）；用户付款后人工发放激活码，在「我有激活码」中校验 |

---

## 技术栈

- **框架**：Next.js（App Router）+ TypeScript
- **样式**：Tailwind CSS v4
- **AI**：钱多多开放平台（OpenAI 兼容 `/v1/chat/completions`），服务端通过 `openai` SDK 调用；封装见 `lib/deepseek.ts`（历史文件名保留）
- **卡密存储**：服务端 **Redis（仅支持 REST / Upstash 兼容接口）**：`lib/kv.ts` 读 `KV_REST_*` / `UPSTASH_REDIS_REST_*`。**常见做法**：单独使用 [Upstash](https://upstash.com/) 免费档存激活码；与业务是否部署在腾讯云无关。
- **部署**：腾讯云 CVM / 任意 Linux 自托管（Node + PM2 + Nginx）；亦可 Docker；Vercel 仅为可选方案

---

## 本地开发

```bash
cd xhs-ai-writer
npm install
npm run dev
```

浏览器访问 [http://localhost:3000](http://localhost:3000)。

### 环境变量

在项目根目录创建 `.env`（或 `.env.local`，后者优先级更高）：

```bash
# —— AI（必填，服务端）——
QDDD_API_KEY=sk-你的key
QDDD_BASE_URL=https://api2.aigcbest.top/v1
AI_MODEL=gpt-4o-mini

# —— 产品展示（可选）——
NEXT_PUBLIC_PRODUCT_NAME=小红书AI写作助手

# —— 卡密 / Redis（仅激活与生码接口需要；占位符会导致校验接口返回「未配置」类提示）——
KV_REST_API_URL=https://xxxx.upstash.io
KV_REST_API_TOKEN=xxxxxxxx
# 若控制台只下发了 Upstash 变量，也可不写上面两行，改填：
# UPSTASH_REDIS_REST_URL=
# UPSTASH_REDIS_REST_TOKEN=

# —— 管理员生码密钥（必填，用于保护 POST /api/admin/generate）——
ADMIN_SECRET=请改为高强度随机口令
```

> **说明**：`/api/check`、`/api/title`、`/api/content`、`/api/rewrite` 仅依赖 AI 变量；`/api/activate` 与 `/api/admin/generate` 额外依赖 Redis + `ADMIN_SECRET`。

---

## 部署（腾讯云服务器 / 自建）

本节以 **腾讯云 CVM** 为例（其它云 Linux 同理）。需要先准备：

- **Node.js** 建议 **20 LTS** 及以上；
- **进程守护**：推荐使用 [PM2](https://pm2.keymetrics.io/)；
- **域名与 HTTPS**：建议前面加 **Nginx** 反向代理 + 腾讯云免费 SSL 证书；
- **Redis**：卡密功能必须通过 **Redis REST**（环境变量里是 `https://…`）。**腾讯云「标准 Redis」默认是 6379 直连协议**，与当前 `@vercel/kv` **不兼容**；请另建 **[Upstash](https://upstash.com/) Redis**（或同类 REST Redis），把 `UPSTASH_REDIS_REST_URL` / `_TOKEN` 填进 `.env`。若坚持用腾讯云 TCP Redis，需自行改写 `lib/kv.ts` 为 `ioredis`（本仓库未包含）。

### 1. 服务器上拉代码与安装依赖

```bash
cd /opt   # 或你的目录
git clone <你的仓库> xhs-ai-writer
cd xhs-ai-writer
npm ci
```

### 2. 配置环境变量

在服务器上创建 `.env`（不要提交进 Git），内容与上文「环境变量」一致，至少包含 `QDDD_API_KEY`；若要用激活码，还需 Redis 相关变量与 `ADMIN_SECRET`。

### 3. 构建并启动（方式 A：next start + PM2，推荐）

```bash
npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup   # 按提示配置开机自启
```

默认监听 **`0.0.0.0:3000`**。请在 **安全组** 中按需放行：仅本机反代可只开放内网，若临时调试可放行 `3000`（不建议长期对公网暴露无 TLS 的 3000）。

### 4. Nginx 反向代理示例

将 `你的域名` 换成实际域名；证书路径按腾讯云证书安装位置调整。

```nginx
server {
    listen 443 ssl http2;
    server_name 你的域名;

    ssl_certificate     /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 5. 构建说明：`standalone`

`next.config.ts` 中已开启 `output: "standalone"`，便于小体积自托管。使用 **`npm run start`** / **PM2** 时行为与官方一致。若你希望自己用 `node .next/standalone/server.js` 启动，可参考 Next.js 文档，将 `public` 与 `.next/static` 按官方说明拷入 standalone 目录（**Dockerfile 已按此打包**）。

### 6. Docker（可选）

```bash
docker build -t xhs-ai-writer .
docker run -d --name xhs -p 3000:3000 --env-file .env --restart unless-stopped xhs-ai-writer
```

镜像内进程监听 `3000`；对外仍建议用宿主 Nginx + HTTPS。

---

## Vercel 部署（可选）

1. 将项目推送到 GitHub，在 [vercel.com/new](https://vercel.com/new) 导入。
2. Marketplace 创建 **Redis / Upstash**，把 `KV_REST_*` 或 `UPSTASH_REDIS_REST_*` 配进环境变量。
3. 同样配置 `QDDD_API_KEY`、`ADMIN_SECRET`、`AI_MODEL` 等。
4. 部署后用你的 Vercel 域名调用 `/api/admin/generate`（示例同下，把域名换掉即可）。
5. `public/erweima.jpg` 可替换为你的收款码。

任意环境部署完成后，批量生成激活码示例：

```bash
curl -X POST https://你的域名/api/admin/generate \
  -H "Content-Type: application/json" \
  -d "{\"secret\":\"你的ADMIN_SECRET\",\"count\":10,\"days\":30}"
```

---

## 项目结构

```
xhs-ai-writer/
├── Dockerfile                 # 可选：容器部署
├── ecosystem.config.cjs       # 可选：PM2
├── app/
│   ├── page.tsx                 # 主页 Tab：一键创作 | 检测 | 历史
│   ├── layout.tsx
│   ├── globals.css
│   └── api/
│       ├── check/route.ts       # 违禁词检测
│       ├── title/route.ts       # 标题生成
│       ├── content/route.ts     # 正文生成
│       ├── rewrite/route.ts     # 一键改写
│       ├── activate/route.ts    # 激活码校验（读 Redis）
│       └── admin/generate/route.ts  # 批量写激活码（需 ADMIN_SECRET）
├── components/
│   ├── ContentPanel.tsx         # 一键创作全流程
│   ├── CheckPanel.tsx           # 独立检测面板
│   ├── HistoryPanel.tsx         # 历史记录
│   ├── PaywallModal.tsx         # 微信码 + 激活码 Tab
│   ├── UsageCounter.tsx         # 次数 / VIP（useSyncExternalStore 避免 hydration 错位）
│   ├── HighlightText.tsx
│   └── TitlePanel.tsx           # 独立标题面板（当前首页以 ContentPanel 为主）
├── lib/
│   ├── deepseek.ts              # AI chat 封装（钱多多 endpoints）
│   ├── prompts.ts
│   ├── usage.ts                 # 日限额 + VIP 跳过计数
│   ├── vip.ts                   # VIP 写入 / 过期 localStorage
│   ├── history.ts               # 历史 localStorage（最多 20 条）
│   ├── kv.ts                    # Redis 客户端（惰性创建，占位 URL 不写死 https 的假值可避免 build 报错）
│   └── banned-words.ts
├── data/
│   └── banned-words.json        # 词库 JSON（多品类，数百条级）
└── public/
    └── erweima.jpg              # 微信收款二维码（可自行替换）
```

---

## Redis 在项目里做什么

仅用于存储 **服务端权威激活码**：`code:XXXX-XXXX-XXXX-XXXX` → `{ valid, expires_at, plan, … }`。用户浏览器里的 VIP 状态是缓存；真伪以 Redis 校验为准。不涉及页面缓存或与违禁词库的存储。

---

## 违禁词库

词库：`data/banned-words.json`，按 `categories` 分多类（含极限词、医疗、金融、平台规则、政治宗教、医美食品等——具体以文件中 `name` 字段为准）。

---

## 成本与免责

单次 AI 请求的 Token 与费用随模型与文案长度变化，与供应商计费一致；免费 8 次/日 × 用户数可粗算日成本。

本工具检测结果与生成内容仅供参考，不保证完全规避平台审核风险，发布前请自行判断合规性。
