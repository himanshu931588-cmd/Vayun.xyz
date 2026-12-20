# Vayun Skydive — Free AI Laptop & Chrome Agent (Holiday Edition)

**Zero subscription. Built for India & everyday laptop productivity.**
Control Windows / macOS apps, windows, clipboard, audio, and Chrome/Edge browser tabs using natural English or Hinglish voice/text commands — powered by **Gemini (free API key)**, **ChatGPT**, **local Ollama / LM Studio models**, or the instant **0 MB Skydive Core**.

---

## 5-Layer Agent Architecture

1. **Desktop Shell & Overlay UI** — Floating HUD, interactive spotlight highlights, and Christmas snow/garland controls (`Ctrl+K` quick focus, `prefers-reduced-motion` aware).
2. **Live Screen & Audio Capture** — Real-time DPI-aware desktop capture (`SetProcessDPIAware`), Chrome visible-tab capture, and `en-IN` / `hi-IN` Web Speech voice recognition.
3. **Multimodal Reasoning Engine** — Smart routing across Gemini (`gemini-2.5-flash`), OpenAI (`gpt-4o-mini` / ChatGPT), local LLMs, and deterministic compound planning with automatic pronoun resolution and settle delays.
4. **OS Control & Input Injection** — Window management (focus, snap left/right, maximize, minimize, restore, close), mouse wheel scrolling, cursor telemetry, UI Automation tree reading, and Chrome MV3 tab/DOM/bookmark/zoom automation.
5. **Safety & Interrupt Layer** — Local regex classifier blocking destructive OS commands (`format`, `rm -rf`, `taskkill` on critical system processes), `CAUTION` guardrails, Mouse Priority pause, and an instant **2× Esc Kill-Switch**.

---

## Quick Start (Windows)

### Option A — One-Click Laptop Launch
Double-click `start-skydive.bat` to launch the local bridge (`http://localhost:3000/`) as a clean standalone desktop app window in Edge or Chrome.

### Option B — CLI Development & Verification
```bash
npm install
npm run dev
```

Additional verified npm scripts:
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run test:skydive` — Run backend planner, safety classifier, path guard, and API route verification tests (`scripts/test-skydive.cjs`)
- `npm run build` — Compile TypeScript and build production assets to `dist/`
- `npm run backend` — Start the standalone HTTP API server (`backend/server.cjs`, default port `5000`)

---

## Chrome / Edge Extension (Manifest V3)

The browser extension in `public/extension/` (also packaged as `public/vayun-extension.zip`, v2.1.1) unlocks direct browser control inside Chrome Side Panel & Popup (`Alt+Shift+S`):
- **Chrome Tab Control:** New Tab, Incognito, Reload, Back/Forward, Mute/Pin/Duplicate tabs, Close Others, Zoom `+/-`, Copy URL, and Chrome internal pages (`History`, `Downloads`, `Bookmarks`, `Extensions`).
- **Active Webpage HUD & DOM:** Capture visible tab, inspect DOM elements with word/heading counts, click elements, scroll, or fill active inputs.
- **Voice & Kill-Switch:** Toggle `EN` (`en-IN`) / `HI` (`hi-IN`) speech recognition, hands-free loop, clear timeline, and global `2× Esc` kill-switch sync with the local Windows bridge.

To load unpacked in Chrome/Edge: open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `public/extension`.

---

## Project Structure

```text
StartUp/
|-- backend/
|   |-- routes.cjs           # REST API handlers (/api/skydive/*, /api/local-models)
|   |-- server.cjs           # Standalone Node HTTP server
|   `-- skydive.cjs          # 5-Layer planner, safety classifier, OS & Ollama engine
|-- public/
|   |-- extension/           # Manifest V3 extension (background, content, sidepanel, popup)
|   `-- vayun-extension.zip  # Packaged MV3 extension archive
|-- scripts/
|   `-- test-skydive.cjs     # Node verification suite for planner, safety, and routes
|-- src/
|   |-- components/skydive/  # Cockpit, System Deck, Models & 5-Layer Stack, Bharat Free Hub, Christmas Overlay
|   `-- App.tsx              # Application shell, persisted theme/model preferences, shortcuts
|-- package.json             # Scripts and dependencies
`-- start-skydive.bat        # Windows one-click desktop launcher
```

---

## Bharat Free Hub & Local Privacy

- Includes quick workflows and portals tailored for Indian users (DigiLocker, UMANG, Parivahan, EPFO, IRCTC, Income Tax, Scholarships NSP, NCS Jobs, plus instant RTI/UPI/freelance templates).
- No mandatory cloud login, no paywalls, and no telemetry tracking. API keys stay strictly in browser `localStorage` / `chrome.storage.local` and execute locally on your machine.
