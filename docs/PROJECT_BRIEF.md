# Chess Timer Project Brief

## 目标

做一个可在 iPhone Safari 里直接访问使用的国际象棋棋钟。项目不依赖构建工具，使用静态文件即可运行，方便在局域网内通过手机访问。

## 当前方案

- `index.html` 是唯一页面入口。
- `src/styles.css` 负责响应式布局、棋钟视觉状态、手机横竖屏适配。
- `src/script.js` 负责计时状态机、设置持久化、声音、震动、iPhone 常亮兜底、service worker 注册。
- `sw.js` 提供离线缓存和资源版本控制。
- `manifest.webmanifest` 提供 PWA 安装信息。
- `assets/keep-awake.mp4` 是 iPhone 防熄屏兜底用的极小视频资源。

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

标准 Screen Wake Lock 在局域网 HTTP 和 iOS Safari 下不稳定，所以当前是双路径：

- 优先尝试 `navigator.wakeLock.request("screen")`，仅在 `window.isSecureContext` 为真时使用。
- 同时用 `assets/keep-awake.mp4` 作为 iOS 兜底，在用户 `pointerdown` / `touchstart` 事件里立即播放。
- 兜底视频是 2px 可见、非 muted、非 loop，通过 `timeupdate` 手动回绕，避免 iOS 忽略完全隐藏或 muted 的视频。
- `setInterval` watchdog 每 15 秒检查视频是否仍在播放，并重试 wake lock。

不要把常亮视频改成 `display: none`、`visibility: hidden`、`muted` 或纯 `loop`，这些都可能让 iPhone 重新熄屏。

### 声音模式

iOS 需要用户手势解锁音频。当前做法：

- 首次触摸页面时调用 `unlockAudio()`。
- 开启声音时播放 `test` 提示音。
- 优先 Web Audio，不可用时生成短 WAV 走 `<audio>` 兜底。

## 缓存和版本

当修改 `index.html` 引用、`src/styles.css`、`src/script.js`、`assets/keep-awake.mp4` 或 PWA 资源时：

- 同步提升 query version，例如 `v=13`。
- 同步提升 `sw.js` 里的 `CACHE_NAME`。
- 更新 `ASSETS` 中的资源路径。

不要在 service worker 激活后自动刷新所有页面。自动刷新会打断棋钟和常亮视频。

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
- 常亮开关勾选，用户点页面后创建 `.keep-awake-video`。

## 当前文件结构

```text
.
├── AGENTS.md
├── README.md
├── assets/
│   ├── icon.svg
│   └── keep-awake.mp4
├── docs/
│   ├── PROJECT_BRIEF.md
│   └── THIRD_PARTY_NOTICES.md
├── index.html
├── manifest.webmanifest
├── src/
│   ├── script.js
│   └── styles.css
└── sw.js
```

## 第三方来源

`assets/keep-awake.mp4` 来自 NoSleep.js v0.12.0 的 tiny video asset。许可证记录在 `docs/THIRD_PARTY_NOTICES.md`。
