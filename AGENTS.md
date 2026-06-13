# Codex 说明

这是一个面向 iPhone Safari 的静态、移动优先国际象棋棋钟。未来 Codex 会话在修改前应先阅读 `docs/PROJECT_BRIEF.md`。

## 约束

- 除非用户明确要求引入框架，否则保持项目无构建步骤。
- 保持 `index.html`、`manifest.webmanifest` 和 `sw.js` 位于仓库根目录。
- 保持应用 CSS/JS 位于 `src/`。
- 保持静态媒体和 PWA 资源位于 `assets/`。
- 功能变更要创建或使用 git 分支，并提交完成后的工作状态，确保项目状态被保存。
- `README.md` 和 `docs/` 下的文档默认使用简体中文；技术名称或术语在英文更清晰时可以保留英文。
- 修改可缓存资源时，同步提升 `index.html` / `src/script.js` 中的 query version，以及 `sw.js` 中的 `CACHE_NAME` / `ASSETS`。
- 不要在 service worker 激活时加入自动刷新页面逻辑；这会打断进行中的棋局和 iPhone keep-awake。
- keep-awake 实现保持在标准 Screen Wake Lock API 路径；iPhone 正式使用应走 HTTPS/PWA。

## 验证

运行：

```bash
node --check src/script.js
node --check sw.js
```

涉及 UI 的变更，还应在 Browser/Playwright 可用时验证移动竖屏和横屏行为。
