# PechaKucha 20×20 Presentation Tools Suite (PK-Tools)

A lightweight, modern, 100% static web application suite for presenting, importing, browsing, and managing **PechaKucha 20×20** presentations.

---

## Applications in this Suite

1. **[`index.html`](file:///Users/joao/Development/PK-Tools/index.html) — PechaKucha Tools Landing Hub**:
   - Central dashboard to launch live event presentations, import new archives, and manage compiled archives.

2. **[`eventPlayer.html`](file:///Users/joao/Development/PK-Tools/eventPlayer.html) — Standalone Live Event Stage Player**:
   - Designed for live stage presentations with projectors (no pre-recorded audio).
   - Auto-advances slides every 20 seconds with countdown clock HUD.
   - Includes event selection screen, talk title screens, intermission / break screen (<kbd>B</kbd>), talks drawer (<kbd>M</kbd>), and projector-optimized fullscreen mode (<kbd>F</kbd>).

3. **[`importer.html`](file:///Users/joao/Development/PK-Tools/importer.html) — Archive Importer & Builder**:
   - Import PechaKucha events and talks from directories inside `import/`.
   - Automatically parses metadata (`speaker`, `topic`, `date`, `delay_in`, `link`, `place`, `event`) and detects audio languages.
   - Compiles standalone, self-contained archives inside `archives/`.

4. **[`manager.html`](file:///Users/joao/Development/PK-Tools/manager.html) — Archive Manager & Visual Customizer**:
   - Manage, configure, re-order, and customize existing standalone archives.

---

## Quick Start (Running Locally)

Start the local server with full audio streaming (HTTP 206 byte-ranges) and Importer REST API support:

```bash
# Start server on http://localhost:8000
python3 scripts/serve.py
```
*(or `python3 scripts/importer_server.py`)*

Then open in your browser:
- **Tools Landing Hub**: `http://localhost:8000/index.html`
- **Live Event Stage Player**: `http://localhost:8000/eventPlayer.html`
- **Importer Application**: `http://localhost:8000/importer.html`
- **Archive Manager**: `http://localhost:8000/manager.html`

---

## Project Structure

```
PK-Tools/
├── index.html               # PechaKucha Tools Landing Page
├── eventPlayer.html         # Live stage presenter & event runner
├── importer.html            # Archive importer & builder web app
├── manager.html             # Standalone archive manager & visual customizer
├── assets/                  # Global assets (favicon.ico, branding)
├── templates/               # Standalone archive viewer templates (archive_template.html)
├── events/                  # Live presentation events for eventPlayer (AKL_15, AKL_16, etc.)
│   ├── events.json          # Live events manifest
│   └── <event-id>/          # Event folder with data/archive.json and media/
├── archives/                # Standalone compiled archives (pkberlin-archive, pk-berlin-12, etc.)
├── import/                  # Source folders containing presentation folders to import
├── css/
│   └── styles.css           # Design system & responsive styling
├── js/
│   ├── app.js               # Standalone archive application controller
│   ├── data.js              # Data store, search & filter indexer
│   ├── player.js            # Dual-mode audio engine & 20x20 presentation player
│   ├── event-player.js      # Live stage presenter (auto-timer + talk flow)
│   ├── importer.js          # Importer frontend controller & API client
│   ├── manager.js           # Archive manager controller
│   └── ui.js                # UI components, cards, scrubber, and modals
└── scripts/
    ├── serve.py             # Local server with byte-range streaming & REST API
    ├── importer_server.py   # Dedicated runner for the server
    └── importer_engine.py   # Core backend engine for scanning, language detection & compilation
```
