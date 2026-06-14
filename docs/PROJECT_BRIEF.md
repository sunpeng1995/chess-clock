# 国际象棋棋钟项目简报

## 目标

做一个可在 iPhone Safari 里直接访问使用的国际象棋棋钟。项目不依赖构建工具，使用静态文件即可运行；本地 HTTP 用于开发预览，正式使用建议部署到 Cloudflare Pages 等 HTTPS 静态托管。

## 当前方案

- `index.html` 是唯一页面入口。
- `src/styles.css` 负责响应式布局、棋钟视觉状态、手机横竖屏适配。
- `src/script.js` 负责计时状态机、设置持久化、声音、震动、标准 Screen Wake Lock 常亮、service worker 注册。
- `sw.js` 提供离线缓存和资源版本控制。
- `manifest.webmanifest` 提供 PWA 安装信息。
- 生产站部署在 Cloudflare Pages：`https://chess-clock-a9f.pages.dev`。

## 功能范围

- 预设时间：`1+0`、`3+2`、`5+0`、`10+5`、`15+10`。
- 自定义分钟和每步加秒。
- 白方/黑方先走。
- 点击正在计时的一方棋钟完成落子，并切换到另一方。
- Fischer increment：落子按钟后，给刚刚走棋的一方加秒。
- 加秒视觉反馈：面板左下角短暂显示 `+N秒`。
- 暂停、继续、重置。
- 对坐模式：竖屏上方棋钟旋转给对面玩家看。
- 声音提示：开始、换边、重置、超时。
- 常亮模式：尽量阻止 iPhone 自动熄屏。
- 局部离线缓存。

## iPhone 关键设计

### 视口高度

iOS Safari 地址栏会改变可视高度，不能只依赖 `100vh`。当前做法：

- `syncViewportHeight()` 读取 `visualViewport.height || innerHeight`。
- 写入 CSS 变量 `--app-height`。
- `.app` 使用这个高度锁定页面。

### 数字不裁切

棋钟数字不能只按整屏高度/宽度缩放，否则 `10:00` 在 iPhone 上会被裁掉。当前 CSS 使用：

```css
font-size: clamp(52px, min(22vw, 15svh), 116px);
```

横屏另有更保守的字体规则。

### 常亮模式

常亮模式只使用标准 Screen Wake Lock API：

- 仅在 `window.isSecureContext` 为真且 `navigator.wakeLock.request` 可用时启用。
- 用户打开 `常亮` 后，开始或继续棋局会请求 `navigator.wakeLock.request("screen")`。
- 页面进入后台或被隐藏时释放 wake lock；回到前台且开关仍开启时重新请求。
- 局域网 HTTP 不满足标准 HTTPS 要求，正式 iPhone 使用路径是 Cloudflare Pages 的 `https://chess-clock-a9f.pages.dev` 或自定义 HTTPS 域名。
- 不支持标准 Wake Lock 的浏览器会禁用 `常亮` 开关并显示提示。

### 声音模式

iOS 需要用户手势解锁音频。当前做法：

- 首次触摸页面时调用 `unlockAudio()`。
- 开启声音时播放 `test` 提示音。
- 优先 Web Audio，不可用时生成短 WAV 走 `<audio>` 兜底。

## 缓存和版本

当修改 `index.html` 引用、`src/styles.css`、`src/script.js` 或 PWA 资源时：

- 同步提升 query version，例如当前 CSS/JS 查询版本 `v=14`。
- 同步提升 `sw.js` 里的 `CACHE_NAME`。
- 更新 `ASSETS` 中的资源路径。

不要在 service worker 激活后自动刷新所有页面。自动刷新会打断棋钟和 wake lock。

### 安全约束

- 页面使用基础 Content Security Policy：脚本、图片、manifest 和 service worker 只允许同源；样式允许同源和应用运行时写入的 inline style attributes；音频兜底允许 `blob:`。
- service worker 只处理并缓存同源 GET 请求，避免意外缓存外部资源。
- 项目没有后端、数据库、登录、分析脚本或第三方运行时资产。
- 用户设置只保存在浏览器本地 `localStorage`，键名为 `chess-clock-settings`。
- 不要提交 `.env*`、`.wrangler/`、日志、构建产物或 Cloudflare 本地账号缓存。

## 本地启动

```bash
python3 -m http.server 5173 --bind 0.0.0.0
```

电脑访问：

```text
http://localhost:5173/
```

手机访问：

```text
http://<电脑局域网 IP>:5173/
```

局域网 HTTP 仅用于开发预览，不保证 `常亮` 可用。

## Cloudflare Pages 部署

生产环境使用 Cloudflare Pages GitHub 集成部署：

1. GitHub 仓库为 `https://github.com/sunpeng1995/chess-clock`。
2. Cloudflare Pages 项目名为 `chess-clock`，生产地址是 `https://chess-clock-a9f.pages.dev`。
3. 推送到 `main` 会触发生产部署；非生产分支和 Pull Request 会触发 Preview 部署。
4. 项目无构建步骤，Cloudflare Pages 构建命令使用 `exit 0`，输出目录为仓库根目录 `/`。
5. 在 iPhone Safari 打开 HTTPS 地址，并添加到主屏。

项目没有后端、数据库或 Pages Functions，免费计划足够使用。正常发布应通过 GitHub 集成触发 Cloudflare Pages 部署；Direct Upload 或 Wrangler 手动上传只作为 GitHub 集成不可用时的应急路径。

## 验证清单

每次修改后至少运行：

```bash
node --check src/script.js
node --check sw.js
curl -I http://127.0.0.1:5173/
```

前端改动还要检查：

- iPhone 竖屏尺寸下无横向溢出。
- iPhone 横屏矮视口下控制栏可见。
- `10+5` 的 `10:00` 完整显示。
- 白方先走、按白方面板后切黑方。
- `+N秒` 出现且不遮挡主时间。
- 声音开关不会报错。
- HTTPS 且浏览器支持 Wake Lock 时，常亮开关可用，开始棋局后能持有 `WakeLockSentinel`。
- HTTP 或不支持 Wake Lock 时，常亮开关禁用并显示限制提示。

## 当前文件结构

```text
.
├── AGENTS.md
├── README.md
├── assets/
│   └── icon.svg
├── docs/
│   ├── DEPLOYMENT.md
│   ├── PROJECT_BRIEF.md
│   ├── SECURITY_REVIEW.md
│   └── THIRD_PARTY_NOTICES.md
├── index.html
├── manifest.webmanifest
├── src/
│   ├── script.js
│   └── styles.css
└── sw.js
```

## 第三方来源

当前没有随包分发的第三方运行时资产。
