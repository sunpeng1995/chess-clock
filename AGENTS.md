# Codex Notes

This is a static mobile-first chess clock for iPhone Safari. Future Codex sessions should read `docs/PROJECT_BRIEF.md` before making changes.

## Guardrails

- Keep the project build-free unless the user explicitly asks for a framework.
- Keep `index.html`, `manifest.webmanifest`, and `sw.js` at the repository root.
- Keep application CSS/JS under `src/`.
- Keep static media and PWA assets under `assets/`.
- For feature changes, create/use a git branch and commit the completed work so the project state is saved.
- When changing cacheable assets, bump both query versions in `index.html` / `src/script.js` and `CACHE_NAME` / `ASSETS` in `sw.js`.
- Do not add service-worker auto-refresh on activation; it can interrupt active games and iPhone keep-awake.
- Keep the keep-awake implementation on the standard Screen Wake Lock API path; official iPhone use should happen over HTTPS/PWA.

## Verification

Run:

```bash
node --check src/script.js
node --check sw.js
```

For UI changes, also verify mobile portrait and landscape behavior in Browser/Playwright when available.
