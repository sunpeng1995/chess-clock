# 部署说明

## 当前生产环境

- 托管平台：Cloudflare Pages
- 项目名：`chess-clock`
- 生产地址：`https://chess-clock-a9f.pages.dev`
- 代码仓库：`https://github.com/sunpeng1995/chess-clock`
- 部署方式：Cloudflare Pages GitHub 集成
- 生产分支：`main`
- 构建命令：`exit 0`
- 输出目录：仓库根目录 `/`

这是一个无需构建步骤的静态站。Cloudflare Pages 会在 `main` 分支更新后自动部署仓库根目录。生产部署应包含这些文件和目录：

```text
index.html
manifest.webmanifest
sw.js
src/
assets/
docs/
README.md
AGENTS.md
```

## GitHub 自动部署

当前项目已连接 Cloudflare Pages 的 GitHub 集成：

- 推送到 `main` 会触发生产部署。
- 非生产分支和 Pull Request 会触发 Preview 部署。
- Cloudflare 会在 GitHub 上回写部署状态和预览链接。

Cloudflare Pages 项目设置应保持：

- Source provider：GitHub
- Repository：`sunpeng1995/chess-clock`
- Production branch：`main`
- Build command：`exit 0`
- Build output directory：`/`
- Root directory：仓库根目录

## 手动部署应急路径

正常发布不要使用 Direct Upload 或 Wrangler 直接上传，以免绕过 GitHub 部署记录。只有在 GitHub 集成不可用且需要临时恢复线上服务时，才使用 Wrangler 手动部署：

```bash
tmpdir=$(mktemp -d /tmp/chess-clock-pages.XXXXXX)
rsync -a index.html manifest.webmanifest sw.js src assets docs README.md AGENTS.md "$tmpdir"/
npx wrangler@latest pages deploy "$tmpdir" --project-name chess-clock --branch main
```

Wrangler 可能会在本地生成 `.wrangler/`。它已经被 `.gitignore` 排除，不应提交到仓库。

## GitHub 发布清单

推送到 GitHub 前至少运行：

```bash
git status --short
node --check src/script.js
node --check sw.js
```

准备公开发布时，也运行 [SECURITY_REVIEW.md](SECURITY_REVIEW.md) 里记录的仓库安全检查。

当前仓库 remote 应指向：

```text
https://github.com/sunpeng1995/chess-clock.git
```

## iPhone 发布验收

每次生产部署后检查：

- 在 iPhone Safari 打开 `https://chess-clock-a9f.pages.dev`。
- 需要验证 PWA 行为时，添加到主屏。
- 打开 `常亮` 并开始一局，等待超过系统 Auto-Lock 时间。
- 检查竖屏和横屏布局，尤其是 `10+5` 的 `10:00` 是否完整显示。
