---
name: verify-ryan-portfolio
description: Launch the ryan-portfolio Next.js site (a single-page web UI) on its own port and drive it in headless Chromium to prove a change works the way a visitor sees it. Captures screenshots, ARIA snapshots and a JSON report for each section. Use after editing src/presets/*, components, styles or public assets, or whenever asked to verify, screenshot or check the portfolio.
---

# Verify ryan-portfolio

The app is one page at `/`. It has five sections: hero, Experience, Projects, Writings and footer. From `lg` up, the side margins also show today's date and the live local time. All content comes from `src/presets/personal.ts`, `src/presets/work.ts` and `src/presets/writings.ts`. A visitor can read it, hover project cards (a preview video plays) and follow links that open in a new tab. There is no backend, database or auth.

Everything goes through one executable: `.claude/skills/verify-ryan-portfolio/scripts/verify` (run from the repo root; below it is `$V`).

```bash
V=.claude/skills/verify-ryan-portfolio/scripts/verify
$V launch                          # start next dev on :3100 and wait until the hero renders
$V doctor                          # read-only health check
$V drive <journey> [--viewport desktop|laptop|mobile]
$V cleanup                         # stop what launch started; evidence is kept
```

## Launch

`$V launch` runs `next dev --port 3100` (override with `VERIFY_PORT`) in its own process group, records its group id, port, log and git revision in `.verify/state/`, and returns only when `GET /` answers with HTML containing the hero `<h1>`. That means the page compiled, not just that a port is open. The first compile takes ~5–20s. It installs `node_modules` if missing.

Isolation: two `next dev` processes in this repo would both write `.next/`, so launch **refuses** if the user's own `next dev` is running here, and tells you its pid. Ask the user to stop it; do not kill it. Only one harness instance at a time per checkout.

Dev mode hot-reloads, so edits made after launch are live on the next `drive`. Wait ~2s after saving a file before driving.

## Doctor

`$V doctor` checks: process group alive, port owned by our group, `GET /` is 200 with the hero `<h1>`, `.verify/state/server.log` has no compile errors, and prints launch revision vs HEAD. It exits 1 on any problem. Run it first whenever anything looks off. If the log shows a compile error, that error is the result: report it, do not drive around it.

## Drive

`$V drive <journey>` runs `scripts/drive.mjs` with Playwright 1.58.2 installed once into `~/.cache/verify-ryan-portfolio` (not into the project's package.json). Journeys: `hero`, `experience`, `projects`, `writings`, `footer`, `clock`, `all` (the first five), and `snapshot`. Viewports: `desktop` (1440×900, default), `laptop` (1024×768, the `lg` edge) and `mobile` (390×844, touch). Layout differs by breakpoint (`sm`, `md`, `lg`), so a layout change needs desktop and mobile, plus laptop for anything that lives in the `lg` side margins.

Each check prints `PASS`/`FAIL`, the run ends with `RESULT PASS|FAIL`, and the exit code is 0 or 1. The recipe for each section, with its handles and pass criteria, is in [`features/`](features/README.md). Read the matching file before driving.

The run is offline: every request not served by the dev server is recorded in the report's `blockedExternal` and aborted. External links are proven by the URL the new tab tried to open, not by loading LinkedIn or GitHub. The `nextjs-portal` dev badge is hidden in screenshots.

To check something no journey covers, add a journey to `drive.mjs` (same `check`/`shot`/`aria` helpers) and a feature file for it. Do not drive with one-off scripts that leave no evidence.

## Evidence

Each drive writes to `.verify/runs/<run-id>/` (gitignored; set `VERIFY_RUN_ID` to group several drives, default is a timestamp). Files are named `<journey>-<viewport>-<what>`:

- `*.png`: screenshots (section clips, full page, first card mid-hover)
- `*.aria.yml`: ARIA snapshot of the section
- `*-report.json`: everything observed (texts, hrefs, image-load and video-play state), failures, console errors, blocked external URLs

Proof standards:
- Drive the page the way a visitor does (load, scroll, hover, click). Never prove a change by reading the preset file alone, by calling component code, or by checking the HTML from curl.
- Check the result for the specific change: if you edited a project, find that title in `observed.cards` with the expected tags and links, and look at the screenshot. A `RESULT PASS` only means the existing checks held.
- Content changes (adding, removing or reordering entries) need the rendered list and order compared against the preset. Entries render highest `id` first.
- Look at the screenshots. Checks catch broken behaviour, not ugly layout.
- New images or videos must actually load: `imageLoaded` / `hoverPlays` true. A wrong `/public` path fails here.

## Cleanup

`$V cleanup` sends TERM (then KILL) to the recorded process group only, removes `.verify/state/`, and keeps `.verify/runs/`. Run it after every session, including failed ones. Never `pkill next` or kill by port: the user may have their own server running.

## Gotchas

- `.verify/` must stay in `.gitignore` (it is). Never commit evidence.
- Run `next build` while the harness is running and it clobbers `.next/` under the dev server. Clean up first.
- Fonts come from `next/font/google`, which needs network on the **first** compile. Offline-blocking in the browser does not affect that.
