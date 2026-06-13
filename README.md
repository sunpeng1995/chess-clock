# 国际象棋棋钟

一个可直接在浏览器里运行的手机友好棋钟。

线上地址：[https://chess-clock-a9f.pages.dev](https://chess-clock-a9f.pages.dev)

## 功能

- 预设时间：`1+0`、`3+2`、`5+0`、`10+5`、`15+10`。
- 支持自定义分钟和 Fischer increment 加秒。
- 支持白方/黑方先走、暂停、继续、重置。
- 支持对坐模式、声音提示、震动提示和 PWA 离线缓存。
- `常亮` 使用标准 Screen Wake Lock API，需要 HTTPS 和浏览器支持。

## 项目结构

```text
.
├── assets/                 # PWA 图标等静态资源
├── docs/                   # 项目方案、部署和安全说明
├── src/                    # 页面样式和棋钟逻辑
├── index.html              # 静态入口
├── manifest.webmanifest    # PWA manifest
└── sw.js                   # 离线缓存 service worker
```

## 本地开发

```bash
python3 -m http.server 5173 --bind 0.0.0.0
```

电脑访问：

```text
http://localhost:5173/
```

手机同一 Wi-Fi 下也可以打开局域网地址做布局预览：

```text
http://你的电脑局域网 IP:5173/
```

局域网 HTTP 不满足标准 Screen Wake Lock 的 HTTPS 要求，所以本地 HTTP 只作为开发预览，不保证 `常亮` 可用。

## 正式部署

当前生产站托管在 Cloudflare Pages：

```text
https://chess-clock-a9f.pages.dev
```

手动发布可使用 Cloudflare Pages Direct Upload。项目没有构建步骤，上传仓库根目录中的静态文件即可：

1. 登录 Cloudflare Dashboard，创建 Pages 项目。
2. 选择 Direct Upload。
3. 上传仓库根目录，至少包含 `index.html`、`manifest.webmanifest`、`sw.js`、`src/`、`assets/`。
4. 发布后用 Cloudflare 提供的 `https://<project>.pages.dev/` 地址访问。
5. 在 iPhone Safari 打开该 HTTPS 地址，并添加到主屏。

更多部署细节见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)。

## 操作

- 点 `白方先走` 或 `黑方先走` 开始。
- 轮到某方计时时，点击该方大面板完成落子并切到对方。
- `对坐` 会把竖屏上方棋钟旋转给对面的人看。
- `声音` 打开时会试播一声，并在开始、按钟换边、重置和超时时播放提示音；iPhone 静音模式或音量太低时可能听不到。
- `常亮` 使用标准 Screen Wake Lock API；需要 HTTPS 和支持 Wake Lock 的浏览器，不支持时开关会禁用并提示。

## 安全和隐私

- 项目是纯静态站，没有后端、数据库、登录、分析脚本或第三方运行时资产。
- 用户设置只保存在浏览器本地 `localStorage`，键名为 `chess-clock-settings`。
- `.gitignore` 排除了 `.env*`、`.wrangler/`、日志、构建产物和编辑器配置。
- 页面设置了基础 Content Security Policy；service worker 只缓存同源 GET 请求。
- 发布前安全检查记录见 [docs/SECURITY_REVIEW.md](docs/SECURITY_REVIEW.md)。

更多实现方案见 [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md)。
