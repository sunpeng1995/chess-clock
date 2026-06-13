# 部署说明

## 当前生产环境

- 托管平台：Cloudflare Pages
- 项目名：`chess-clock`
- 生产地址：`https://chess-clock-a9f.pages.dev`
- 生产分支标记：`main`
- 构建命令：无
- 输出目录：仓库根目录

这是一个无需构建步骤的静态站。部署时包含这些文件和目录：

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

## 手动部署到 Cloudflare Pages

可以在 Cloudflare Dashboard 使用 Direct Upload，也可以用 Wrangler 部署：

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

当前仓库还没有配置 remote。创建 GitHub 仓库后：

```bash
git remote add origin <github-repo-url>
git push -u origin main
```

如果之后希望由 GitHub 自动触发 Cloudflare 部署，请按 Cloudflare Dashboard 当时提供的流程创建或迁移到 Git-integrated Pages 项目。现有 `chess-clock` 项目是 Direct Upload 项目。

## iPhone 发布验收

每次生产部署后检查：

- 在 iPhone Safari 打开 `https://chess-clock-a9f.pages.dev`。
- 需要验证 PWA 行为时，添加到主屏。
- 打开 `常亮` 并开始一局，等待超过系统 Auto-Lock 时间。
- 检查竖屏和横屏布局，尤其是 `10+5` 的 `10:00` 是否完整显示。
