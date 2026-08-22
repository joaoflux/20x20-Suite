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

## Requirements

PK-Tools is designed to work **100% out of the box** with zero mandatory package installations.

### Core Requirements (Out-of-the-Box)
- **Python 3.8+** (Standard Library only) — Pre-installed on macOS and modern Linux distributions; standard installer for Windows.
- **Modern Web Browser** — Chrome, Safari, Firefox, Edge.
- **No Node.js or npm** — No build tools, bundlers, or package manager setups.
- **No Database** — Uses lightweight static JSON files and filesystem directory structures.
- **SFTP / FTPS Publishing** — Uses Python's built-in `ftplib` and standard system `sftp` (pre-installed on macOS/Linux).

### Optional Requirements
- **AI Spoken Language Detection** (`faster-whisper`):
  If you want the Importer and Archive Manager to automatically identify the spoken language of talks from their audio files using neural speech recognition:
  ```bash
  pip install faster-whisper
  ```
  *(If omitted, all other features work normally, and talk languages can be selected manually in the UI).*

---

## Quick Start & Installation

1. **Clone or copy** the `PK-Tools` directory anywhere on your system:
   ```bash
   git clone https://github.com/joaoflux/PK-Tools.git
   cd PK-Tools
   ```

2. **Start the local server**:
   ```bash
   # Starts server on http://localhost:8000 with byte-range audio streaming
   python3 scripts/serve.py
   ```
   *(or `python3 scripts/importer_server.py`)*

3. **Open in your browser**:
   - **Tools Landing Hub**: `http://localhost:8000/index.html`
   - **Live Event Stage Player**: `http://localhost:8000/eventPlayer.html`
   - **Archive Importer**: `http://localhost:8000/importer.html`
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
