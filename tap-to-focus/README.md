# Tap-to-Focus Desk Companion — by MoneyArchiveLab

A cozy focus timer that grows a pixel desk plant with every completed session.
Single-file HTML5. Free. 100% offline. No sign-up, no tracking, no external requests.

- **Live URL (HTTP 200 verified):** https://wewinjps.github.io/moneytools/tap-to-focus/
- **Play in browser:** open the live URL (or `index.html`) — desktop or phone.
- **itch.io:** not published — the MoneyArchiveLab itch.io account hit its project limit (20/20 pages). See *itch.io status* below.

---

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole product — single file, no CDN fonts/scripts, CSP-locked with sha256 hashes, works from `file://` |
| `tap-to-focus-desk-companion.zip` | itch.io HTML5 upload package (`index.html` at zip root) |
| `cover-630x500.png` | 630×500 itch.io cover art (rendered locally) |
| `evidence/` | Real-browser screenshots (1280×800 desktop, 390×844 mobile), QA reports (local 55/55, live 14/14), sample backup JSON, itch.io blocker screenshot |
| `README.md` | This file |

## Features

1. **One-tap focus timer** — presets `25/5`, `50/10`, `15/3` and a custom focus/break preset (1–180 / 1–90 min). Big Start/Pause/Reset/Skip controls, circular progress ring, remaining time in the browser tab title, accurate countdown that survives pausing and page reloads (end-time based).
2. **100% browser-synthesized ambience (Web Audio API — zero audio files, zero copyright)** — 🌧 Rain, 🟤 Brown noise, 🍃 Soft wind (all looping noise chains with slow LFO movement) and 🔔 a gentle lo-fi completion chime (soft sine/triangle arpeggio with vibrato). Each has its own on/off toggle and volume slider, plus a master mute.
3. **Pixel desk plant growth (gamification)** — every completed focus session adds 1 of 12 growth steps: Seed → Sprout → Leafy → Bud → Bloom → 🧺 Harvest. At 12 sessions the plant is harvested and the next pot design unlocks: Terracotta → Mint Glaze → Midnight Blue → Sunburst → Moss Stone → Gold Leaf. Drawn as inline SVG pixel art (24×28 grid) with a subtle sway.
4. **Progress & today's one-liners** — daily and total focus minutes, completed sessions, day streak, 7-day bar chart, and a checklist of up to 5 small tasks for today. Everything persists only in this browser's `localStorage` under the `ttf.v1.*` namespace.
5. **Three themes + Zen mode + backup** — Cozy Dark, Warm Paper, Forest Moss; full-screen Zen focus mode (hides everything but the timer); JSON export/import of all data.
6. **Gentle, optional funnel** — a small footer bar links to the MoneyArchiveLab Free Tools Hub, a Gumroad product, the Gumroad store and the itch.io store. No pop-ups, no forced checkout, no payment prompts.
7. **Keyboard shortcuts (desktop)** — `Space` start/pause · `R` reset · `S` skip · `Z` Zen · `1` `2` `3` themes · `Esc` exit Zen.

## Technical notes

- One file, ~78 KB. No external fonts, scripts, images or network calls (verified: 0 non-local requests).
- Content-Security-Policy meta: `default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; img-src data:; base-uri 'none'; form-action 'none'` — inline script/style are pinned by hash, so nothing third-party can be injected or loaded.
- Audio is created only after a user gesture, so browsers never warn about autoplay.
- Responsive: 1-column phone (390 px), 2-column tablet, 3-column bento desktop (1280 px+). `prefers-reduced-motion` respected.
- No personal data is collected or transmitted; the only storage is `localStorage` keys `ttf.v1.settings`, `ttf.v1.progress`, `ttf.v1.todos`, `ttf.v1.timer`.

## Verification (real headless Chromium 1243)

- Local `file://` QA: **55/55 checks passed**, console errors 0, page errors 0, console warnings 0.
- Live URL QA: **14/14 checks passed**, console errors 0; live HTML is byte-identical to `index.html` (sha256 `f153ef2b9e8f47d838a2cc625400cb77febb5e07400eeae1aa9545d5757df761`).
- Screenshots: `evidence/01…08` (local, 3 themes, bloom, harvest, Zen, mobile), `evidence/10…11` (live URL desktop/mobile), `evidence/12-itchio-project-limit-reached.png`.
- PII/secret scan of `index.html`: no real name, email, phone, address or secret. Brand shown: **MoneyArchiveLab** only.

## itch.io status (blocked — account project limit)

- Signed in to itch.io as **MoneyArchiveLab** (`https://moneyarchivelab.itch.io/`, 20 published projects).
- `https://itch.io/game/new` → **“Project limit reached — You’ve reached the limit of new projects for your account. If you need a higher limit, please contact support.”**
- itch.io FAQ: project pages are soft-capped (~20) to prevent spam; the cap is raised by support on request.
- An earlier request already exists: Gmail thread `1a29ba631e154ebb` — “Request to raise project limit for MoneyArchiveLab account”, sent 2026-12-22, auto-receipt **ticket #434436**; no staff reply received as of 2026-12-29.
- Nothing was forced: no new account, no edits to existing projects, no support message sent. The itch.io store link was added to the footer instead (`https://moneyarchivelab.itch.io/`).
- To publish later: once support raises the limit, upload `tap-to-focus-desk-companion.zip` as an HTML5 project, set price to free / pay-what-you-want (`$0+`), use `cover-630x500.png` as cover, add the screenshots and set the description from this README, then set `ITCH_URL` to the new page and rebuild/redeploy.

## Ownership

100% original work created for MoneyArchiveLab (code, pixel art, synthesized sound design, copy). No third-party assets, no stock audio, no libraries.
