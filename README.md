# PineRender — Render Time Calculator (Web App + Chrome Extension)

A 3D/VFX render time calculator inspired by a **Braun Pine × Apple Frost Glass** aesthetic, built from a single codebase as both an installable **Web App (PWA)** and a **Google Chrome Extension (Manifest V3: Popup + Side Panel)**.

👉 **[Try it Live (Web App / PWA)](https://joelbastonelopez.github.io/Render_Calculator/)**

![PineRender — Render Time Calculator](docs/preview.png)

## Features

- **Real-Time LCD Calculation**: tabular numerals, live finish ETA, and safety overhead toggles (`Exact`, `+10%`, `+15%`).
- **Cumulative Render Queue**: stack multiple shots/scenes, reorder, enable/pause individual items, inspect the proportional timeline bar and chained ETAs, import/export JSON, and copy formatted summaries for Slack/WhatsApp.
- **Reverse Deadline Mode**: enter a target delivery date/time to check whether you're on track, see the maximum allowed time per frame, and calculate how many render nodes you need (with one-click apply).
- **Duration ↔ Frames (FPS) Converter**: switch seamlessly between frame count, frame range (`1001–1240`), or duration × FPS (`24 / 25 / 30 / 60`).
- **What-If Simulator**: preview how scaling resolution (`720p` to `8K`) or multiplying samples (`0.25×` to `4×`) impacts render duration with live `+/-` deltas.
- **Local Power Cost Estimator**: estimate kWh usage and electricity cost based on per-node wattage and local utility rate (`USD`, `ARS`, `EUR`, `MXN`, `CLP`).
- **Local vs. Render Farm Comparator**: compare render time saved and estimated cloud spend across node counts and hourly rates (includes presets such as free SheepIt).
- **Disk Storage Estimator**: estimate per-frame MB and total GB for `PNG 8/16-bit`, `EXR 16-bit DWAA/ZIP`, `EXR 32-bit Multi-pass (AOVs)`, and `MP4`, with a configurable free-space warning threshold.
- **Live Countdown Timer + Notifications**: run a synced countdown from the current shot or entire queue; in Chrome, displays remaining time on the extension badge and triggers native `chrome.notifications` via `chrome.alarms` even when the popup is closed.
- **Adaptive Layout**: pocket-sized 5-tab dock in the Chrome Popup / mobile view, and a 2-column Studio layout on Desktop Web App or Chrome Side Panel.

---

## Use in 1 Click (Web App / PWA)

1. Open **[https://joelbastonelopez.github.io/Render_Calculator/](https://joelbastonelopez.github.io/Render_Calculator/)** on desktop or mobile.
2. To install it as a standalone offline app, click **Install app** in the Chrome/Edge address bar (or **Share → Add to Home Screen** on iOS Safari).

> **GitHub Pages setup (one-time):** in your repository settings on GitHub, go to **Settings → Pages → Source** and select **GitHub Actions**. Every `git push` to `main` runs tests and deploys automatically via `.github/workflows/deploy.yml`.

---

## Local Development, Tests & Build

Requirements: **Node.js 20+** and **npm**.

```bash
# 1. Install dependencies
npm install

# 2. Start dev server (Web App)
npm run dev

# 3. Run unit tests
npm test

# 4. Generate icons, type-check, and build Web App + Chrome Extension
npm run build
```

Running `npm run build` outputs two production folders:
- `dist-web/` → **Web App (PWA)**
- `dist-extension/` → **Chrome Extension (Manifest V3)**

*(The original Python/Tkinter script `RenderCalculadoraKyle.py` is kept intact in the repository root as legacy reference.)*

---

## Install the Chrome Extension Locally

1. Run `npm run build` (or `npm run build:ext`).
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right), click **Load unpacked**, and select the `dist-extension/` folder.
