# 国际象棋棋钟

一个可直接在浏览器里运行的手机友好棋钟。

## 目录

```text
.
├── assets/                 # PWA 图标等静态资源
├── docs/                   # 项目方案、交接文档、第三方说明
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

例如当前机器 IP 是 `192.168.50.61`，手机打开：

```text
http://192.168.50.61:5173/
```

局域网 HTTP 不满足标准 Screen Wake Lock 的 HTTPS 要求，所以本地 HTTP 只作为开发预览，不保证 `常亮` 可用。

## 正式部署

推荐使用 Cloudflare Pages 的 Direct Upload 发布纯静态站：

1. 登录 Cloudflare Dashboard，创建 Pages 项目。
2. 选择 Direct Upload。
3. 上传仓库根目录，至少包含 `index.html`、`manifest.webmanifest`、`sw.js`、`src/`、`assets/`。
4. 发布后用 Cloudflare 提供的 `https://<project>.pages.dev/` 地址访问。
5. 在 iPhone Safari 打开该 HTTPS 地址，并添加到主屏。

项目没有后端、数据库或 Pages Functions，使用 Cloudflare Pages 免费计划即可。后续如果接入 GitHub，可以把发布方式切到 Git 自动部署。

## 操作

- 选择 `1+0`、`3+2` 等预设，或输入自定义分钟和每步加秒。
- `加秒` 会在一方落子并按下自己的棋钟后，加到这一方的剩余时间里。
- 点 `白方先走` 或 `黑方先走` 开始。
- 轮到某方计时时，点击该方大面板完成落子并切到对方。
- `对坐` 会把竖屏上方棋钟旋转给对面的人看。
- `声音` 打开时会试播一声，并在开始、按钟换边、重置和超时时播放提示音；iPhone 静音模式或音量太低时可能听不到。
- `常亮` 使用标准 Screen Wake Lock API；需要 HTTPS 和支持 Wake Lock 的浏览器，不支持时开关会禁用并提示。

更多实现方案见 [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md)。
