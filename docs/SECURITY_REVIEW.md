# 安全检查记录

## 结论

按下面记录的检查结果，当前仓库可以公开发布。

- 未在已追踪文件中发现 API key、OAuth token、密码、私钥或 Cloudflare 凭证。
- 未追踪 `.env*`、证书、key、日志、`wrangler.toml` 或 `.wrangler/` 文件。
- 已扫描完整 git 历史，常见敏感信息模式没有命中。
- 应用是纯静态前端，没有后端、数据库、登录、分析脚本或第三方运行时资产。
- 用户偏好只保存在浏览器本地 `localStorage`，键名为 `chess-clock-settings`。

## 已有加固

- `.gitignore` 排除了 `.env*`、`.wrangler/`、日志、缓存/构建产物、`node_modules/` 和编辑器目录。
- `index.html` 包含基础 Content Security Policy：
  - 脚本、图片、manifest 和 service worker 只允许同源；
  - 样式允许同源，以及应用运行时需要写入的 inline style 属性；
  - 生成音频兜底允许 `blob:` media；
  - 禁止 object 嵌入和表单提交。
- `sw.js` 只处理并缓存同源 GET 请求。
- 生产环境运行在 Cloudflare Pages HTTPS 上，这是标准 Screen Wake Lock 的前提。

## 使用过的检查命令

```bash
git ls-files
find . -path ./.git -prune -o -type f -maxdepth 4 -print
find . -path ./.git -prune -o \( -name '.env*' -o -name '*.pem' -o -name '*.key' -o -name '*.p12' -o -name '*.log' -o -name '.wrangler' -o -name 'wrangler.toml' \) -print
git grep -n -I -E '(api[_-]?key|secret|token|password|passwd|pwd|bearer|authorization|oauth|client_secret|private[_-]?key|BEGIN (RSA|OPENSSH|EC|DSA|PRIVATE) KEY|CLOUDFLARE|CF_API|WRANGLER|sk-[A-Za-z0-9]|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35})' -- . ':!docs/SECURITY_REVIEW.md'
git grep -n -I -E '(api[_-]?key|secret|token|password|passwd|pwd|bearer|authorization|oauth|client_secret|private[_-]?key|BEGIN (RSA|OPENSSH|EC|DSA|PRIVATE) KEY|CLOUDFLARE|CF_API|WRANGLER|sk-[A-Za-z0-9]|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35})' $(git rev-list --all) -- . ':!docs/SECURITY_REVIEW.md'
node --check src/script.js
node --check sw.js
git diff --check
```

## 后续注意

- 这是仓库检查，不是 Cloudflare 账号审计。
- Wrangler 生成的 Cloudflare OAuth state 和账号缓存属于本机文件，应始终留在 git 之外。
- 如果后续加入自定义域名、分析脚本、后端 API 或新的第三方资产，需要重新做安全检查。
