# PechaKucha 20×20 Presentation Tools Suite (PK-Tools)

A lightweight, modern, 100% static web application suite for creating, presenting, editing, managing, importing, and publishing **PechaKucha 20×20** presentations, live stage events, and standalone multi-event archive websites.

---

## Applications in this Suite

The PK-Tools suite is composed of modular, standalone applications sharing a unified design system and universal top navigation bar:

1. **[`index.html`](file:///Users/joao/Development/PK-Tools/index.html) — PechaKucha Tools Landing Hub**:
   - Central dashboard and launchpad for the entire suite.
   - Quick launch for live presentations, single talks, and compiled sites.
   - Universal styling controller (`#btn-tools-styling`) to switch themes (Standard vs. Retro 80s CRT), accent color schemes, and color modes across the entire suite.

2. **[`talkEditor.html`](file:///Users/joao/Development/PK-Tools/talkEditor.html) — Talk Editor & Micro-Site Builder**:
   - Create, edit, and organize individual PechaKucha talks.
   - Upload and manage 20 presentation slides (bulk or individual slide replacement) with live previews.
   - Upload, preview, and synchronize pre-recorded talk audio.
   - Configure speaker bio, affiliations, description, links, content protection, and password protection.
   - Compiles standalone single-talk micro-sites into `talks/<slug>/`.

3. **[`singleTalkPlayer.html`](file:///Users/joao/Development/PK-Tools/singleTalkPlayer.html) — Single Talk Presentation Player**:
   - Distraction-free player tailored for individual talk playback.
   - Automatic 20-second slide timing with synchronized pre-recorded audio streaming.
   - Comprehensive keyboard navigation (<kbd>Space</kbd> Play/Pause, <kbd>←</kbd> / <kbd>→</kbd> Step Slides, <kbd>M</kbd> Info Drawer, <kbd>F</kbd> Fullscreen, <kbd>K</kbd> Shortcuts Modal).
   - Centered slide title and speaker metadata header with responsive light/dark/retro styling.

4. **[`eventManager.html`](file:///Users/joao/Development/PK-Tools/eventManager.html) — Live Event Manager**:
   - Comprehensive live event organizer and lineup manager.
   - Configure event metadata, talk order, Welcome screen, scheduled Multi-Breaks (with live countdown clock timers and messages), and End screen.
   - Remote event publishing to external servers via SFTP, FTPS, GitHub, or Local directory sync.
   - Quick-launch into the live stage presentation player.

5. **[`eventPlayer.html`](file:///Users/joao/Development/PK-Tools/eventPlayer.html) — Live Stage Presentation Player**:
   - Built specifically for live stage presentations with projectors (live speaking without pre-recorded audio).
   - Automated 20-second slide advance with circular countdown clock HUD overlay.
   - Opening Welcome screen, talk intro screens, intermission / break mode with live countdown clock (<kbd>B</kbd>), schedule lineup drawer (<kbd>M</kbd>), and projector-optimized fullscreen mode (<kbd>F</kbd>).

6. **[`manager.html`](file:///Users/joao/Development/PK-Tools/manager.html) — Standalone Site Manager & Visual Customizer**:
   - Manage, configure, and customize standalone multi-event archive websites.
   - **Start Page Customization**: Choose between Chronological (newest first) or Randomized (shuffled) order, toggle **Cluster by event** (grouped under event headers or continuous flat grid), configure Featured Talk modes (Handpicked, Random on load, None), and adjust talks visibility (All, Selected, None).
   - **Content & Password Protection**: Secure media with HTML5 Canvas rendering, audio blob streaming, context menu protection, watermarking, and SHA-256 password protection with hint and session unlock.
   - **Multilingual Support**: Localized interface and multilingual content tabs (English, German, French, Spanish) with automated translation support.
   - **Remote Publishing**: Built-in SFTP / FTPS / GitHub / Local sync manager.

7. **[`importer.html`](file:///Users/joao/Development/PK-Tools/importer.html) — Legacy Archive Importer & Builder**:
   - Import historical PechaKucha events and talks from directories inside `import/`.
   - Automatically parses legacy metadata (`speaker`, `topic`, `date`, `delay_in`, `link`, `place`, `event`) and detects audio languages.
   - Compiles standalone, self-contained static sites into `sites/`.

---

## Key Features & Capabilities

- **Zero Mandatory Dependencies**: Runs 100% out of the box using Python's standard library. No `npm`, `Node.js`, bundlers, or databases required.
- **Universal Top Navigation Bar**: Standardized header across all 5 suite tools with active page highlighting and quick styling customizer.
- **Universal Theme & Styling Engine**: Modern standard theme or authentic 1980s phosphor CRT retro theme with 10+ accent color schemes (Emerald, Blue, Amber, Cyan, Purple, Orange, Ruby, Crimson, etc.) and Dark/Light/Auto modes.
- **Dynamic Live Stage HUD Clocks**: Canvas-rendered circular timer HUDs for both slide progression (20s) and multi-break stage intermissions.
- **Byte-Range Audio Streaming**: Custom local Python HTTP server supporting HTTP 206 Partial Content for instant seeking and smooth scrubbing in presentation audio.
- **Standalone Site & Event Compilation**: Generates clean, zero-dependency static bundles in `sites/`, `events/`, and `talks/` ready for web hosting or offline thumb-drive distribution.

---

## System Requirements

### Core Requirements (Out-of-the-Box)
- **Python 3.8+** (Standard Library only) — Pre-installed on macOS and Linux; standard installer on Windows.
- **Modern Web Browser** — Chrome, Safari, Firefox, Edge.
- **No Node.js or npm** required.
- **No Database** required — Static JSON files and directory structures.
- **SFTP / FTPS Publishing** — Uses Python's built-in `ftplib` and system `sftp`.

### Optional Requirements
- **AI Spoken Language Detection** (`faster-whisper`):
  For automatic spoken language identification during legacy archive import:
  ```bash
  pip install faster-whisper
  ```
  *(If omitted, language detection gracefully falls back to manual UI selection).*

---

## Quick Start & Usage

### 1. Start the Local Server
From the repository root:
```bash
python3 scripts/serve.py 8000
```

### 2. Access the Applications
Open your browser and navigate to any of the tool entry points:
- **Tools Landing Hub**: [http://localhost:8000/index.html](http://localhost:8000/index.html)
- **Talk Editor**: [http://localhost:8000/talkEditor.html](http://localhost:8000/talkEditor.html)
- **Single Talk Player**: [http://localhost:8000/singleTalkPlayer.html](http://localhost:8000/singleTalkPlayer.html)
- **Live Event Manager**: [http://localhost:8000/eventManager.html](http://localhost:8000/eventManager.html)
- **Live Event Stage Player**: [http://localhost:8000/eventPlayer.html](http://localhost:8000/eventPlayer.html)
- **Site Manager**: [http://localhost:8000/manager.html](http://localhost:8000/manager.html)
- **Legacy Archive Importer**: [http://localhost:8000/importer.html](http://localhost:8000/importer.html)

### 3. Restarting the Server from Terminal
To restart the server if already running in the background:
```bash
pkill -f "scripts/serve.py" || true
python3 scripts/serve.py 8000
```

---

## Project Structure

```
PK-Tools/
├── index.html                  # PechaKucha Tools Landing Hub & Dashboard
├── talkEditor.html             # Talk Editor & single-talk site builder
├── singleTalkPlayer.html       # Standalone Single Talk Presentation Player
├── eventManager.html           # Live Event Manager & stage settings organizer
├── eventPlayer.html            # Standalone Live Event Stage Player
├── manager.html                # Standalone Site Manager & visual customizer
├── importer.html               # Legacy Archive Importer & Builder
├── assets/                     # Shared static assets (branding, icons)
├── css/
│   └── styles.css              # Universal design system, responsive styles & themes
├── js/
│   ├── app.js                  # Standalone site application controller
│   ├── data.js                 # Data store, search & filter indexer, date sorters
│   ├── event-manager.js        # Live Event Manager controller & stage publisher
│   ├── event-player.js         # Live Stage Presenter (auto-timer, multi-breaks HUD)
│   ├── i18n.js                 # UI localization dictionary & language switcher
│   ├── importer.js             # Legacy archive importer frontend controller
│   ├── manager.js              # Site Manager frontend controller
│   ├── player.js               # Multi-talk audio engine & presentation player
│   ├── single-talk-player.js   # Single talk player controller
│   ├── talk-editor.js          # Talk editor & media uploader controller
│   ├── tools-styling.js        # Universal tools styling and theme controller
│   └── ui.js                   # UI components, card renderers, scrubbers, modals
├── templates/                  # Master templates for compiled standalone sites
│   ├── site_template.html      # Multi-event archive site template
│   ├── event_template.html     # Live event stage player template
│   └── single_talk_template.html # Single talk micro-site template
├── talks/                      # Compiled standalone single-talk sites (<slug>/)
├── events/                     # Live presentation events for eventPlayer (<event-id>/)
│   ├── events.json             # Live events manifest
│   └── events-data.js          # Embedded events bundle
├── sites/                      # Standalone compiled archive sites (<slug>/)
├── import/                     # Source folders for legacy archive import
├── scratch/                    # Automated unit tests and test fixtures
└── scripts/
    ├── serve.py                # Streaming server (HTTP 206 Partial Content) & REST API
    ├── importer_engine.py      # Core backend engine (scanning, compilation, sync)
    ├── sync_sites.py           # Template synchronizer for compiled sites/events/talks
    ├── sftp_publisher.py       # SFTP / FTP asynchronous publisher
    └── language_detector.py    # Neural AI speech language detection worker
```

---

## Maintenance & Testing

### Running the Test Suite
Execute the automated test suite across all modules:
```bash
python3 -m unittest discover -s scratch -p "test_*.py"
```

### Synchronizing Compiled Sites & Templates
To propagate template updates (HTML, CSS, JS) to all compiled standalone sites in `sites/`, `events/`, and `talks/`:
```bash
python3 scripts/sync_sites.py
```
