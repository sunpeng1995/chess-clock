# Deployment

## Current Production

- Host: Cloudflare Pages
- Project: `chess-clock`
- Production URL: `https://chess-clock-a9f.pages.dev`
- Production branch label: `main`
- Build command: none
- Output directory: repository root

This is a build-free static site. Deploy these files and directories:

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

## Manual Cloudflare Pages Deploy

Use Direct Upload from the Cloudflare dashboard, or deploy with Wrangler:

```bash
tmpdir=$(mktemp -d /tmp/chess-clock-pages.XXXXXX)
rsync -a index.html manifest.webmanifest sw.js src assets docs README.md AGENTS.md "$tmpdir"/
npx wrangler@latest pages deploy "$tmpdir" --project-name chess-clock --branch main
```

Wrangler may create `.wrangler/` locally. It is ignored and should not be committed.

## GitHub Publish Checklist

Before pushing to GitHub:

```bash
git status --short
node --check src/script.js
node --check sw.js
```

Run the repository safety checks recorded in [SECURITY_REVIEW.md](SECURITY_REVIEW.md) when preparing a public push.

The repository currently has no remote configured. After creating the GitHub repository:

```bash
git remote add origin <github-repo-url>
git push -u origin main
```

If you later want GitHub-triggered Cloudflare deployments, create or migrate to a Git-integrated Pages project according to Cloudflare's current dashboard flow. The existing `chess-clock` project is a Direct Upload project.

## iPhone Release Check

After each production deploy:

- Open `https://chess-clock-a9f.pages.dev` in iPhone Safari.
- Add to Home Screen when testing PWA behavior.
- Start a game with `常亮` enabled and wait longer than the system Auto-Lock interval.
- Check portrait and landscape layouts, especially `10+5` displaying `10:00`.
