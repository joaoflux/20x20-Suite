/**
 * PechaKucha Importer Application Controller
 * Handles folder scanning, metadata editing, confirmation review,
 * existing archive detection, conflict/merge modal, and standalone compilation.
 */

class PKImporterApp {
  constructor() {
    this.currentStep = 1; // 1 | 2 | 3
    this.scanData = null; // Stored scan payload
    this.cachedFolders = null; // Cache of folder list
    this.existingArchives = []; // List of existing archives in archives/

    // DOM Elements
    this.viewSelectFolder = document.getElementById('view-select-folder');
    this.viewReview = document.getElementById('view-review');
    this.viewSuccess = document.getElementById('view-success');

    this.pillStep1 = document.getElementById('pill-step-1');
    this.pillStep2 = document.getElementById('pill-step-2');
    this.pillStep3 = document.getElementById('pill-step-3');
    this.navHome = document.getElementById('nav-home');

    this.folderListContainer = document.getElementById('folder-list-container');
    this.reviewEventsContainer = document.getElementById('review-events-container');

    this.inputSiteName = document.getElementById('input-site-name');
    this.inputArchiveTitle = document.getElementById('input-archive-title');
    this.inputArchiveDesc = document.getElementById('input-archive-desc');
    this.inputArchiveFilename = document.getElementById('input-archive-filename');
    this.inputShowMissingAudio = document.getElementById('input-show-missing-audio');
    this.targetArchiveStatus = document.getElementById('target-archive-status');
    this.existingDatalist = document.getElementById('existing-archives-datalist');

    this.existingArchiveBanner = document.getElementById('existing-archive-banner');
    this.bannerArchiveTitle = document.getElementById('banner-archive-title');
    this.bannerArchiveDetails = document.getElementById('banner-archive-details');
    this.btnBannerChangeName = document.getElementById('btn-banner-change-name');

    this.reviewStatsHeading = document.getElementById('review-stats-heading');
    this.reviewTotalBadge = document.getElementById('review-total-badge');
    this.footerSelectedCount = document.getElementById('footer-selected-count');

    this.btnExecuteImport = document.getElementById('btn-execute-import');

    // Conflict Modal Elements
    this.modalConflict = document.getElementById('modal-conflict');
    this.conflictSubheading = document.getElementById('conflict-modal-subheading');
    this.conflictSummary = document.getElementById('conflict-existing-summary');
    this.btnConflictMerge = document.getElementById('btn-conflict-merge');
    this.btnConflictReplace = document.getElementById('btn-conflict-replace');
    this.btnConflictRename = document.getElementById('btn-conflict-rename');
    this.btnConflictCancel = document.getElementById('btn-conflict-cancel');

    // Language Detection Modal Elements
    this.modalDetect = document.getElementById('modal-detect-languages');
    this.btnDetectLanguages = document.getElementById('btn-detect-languages-importer');
    this.btnCloseDetectModal = document.getElementById('btn-close-detect-modal');
    this.btnCancelDetectConfig = document.getElementById('btn-cancel-detect-config');
    this.btnStartDetection = document.getElementById('btn-start-detection');
    this.btnAbortDetection = document.getElementById('btn-abort-detection');
    this.btnDiscardDetection = document.getElementById('btn-discard-detection');
    this.btnApplyDetection = document.getElementById('btn-apply-detection');
    this.detectStepConfig = document.getElementById('detect-step-config');
    this.detectStepProgress = document.getElementById('detect-step-progress');
    this.detectStepComplete = document.getElementById('detect-step-complete');
    this.detectProgressBar = document.getElementById('detect-progress-bar');
    this.detectProgressCount = document.getElementById('detect-progress-count');
    this.detectProgressPercent = document.getElementById('detect-progress-percent');
    this.detectProgressTitle = document.getElementById('detect-progress-title');
    this.detectProgressSub = document.getElementById('detect-progress-sub');
    this.detectSummaryPills = document.getElementById('detect-summary-pills');
    this.detectResultsScroll = document.getElementById('detect-results-scroll');
    this.detectCompleteSummaryText = document.getElementById('detect-complete-summary-text');
    this.currentDetectJobId = null;
    this.detectPollTimer = null;
    this.latestDetectionResults = null;

    this._bindEvents();
    this.loadImportFolders();
    this.loadExistingArchives();
  }

  _bindEvents() {
    // Language Detection Listeners
    if (this.btnDetectLanguages) {
      this.btnDetectLanguages.addEventListener('click', () => this.openDetectModal());
    }
    if (this.btnCloseDetectModal) {
      this.btnCloseDetectModal.addEventListener('click', () => this.closeDetectModal());
    }
    if (this.btnCancelDetectConfig) {
      this.btnCancelDetectConfig.addEventListener('click', () => this.closeDetectModal());
    }
    if (this.btnStartDetection) {
      this.btnStartDetection.addEventListener('click', () => this.startLanguageDetection());
    }
    if (this.btnAbortDetection) {
      this.btnAbortDetection.addEventListener('click', () => this.cancelDetection());
    }
    if (this.btnDiscardDetection) {
      this.btnDiscardDetection.addEventListener('click', () => this.closeDetectModal());
    }
    if (this.btnApplyDetection) {
      this.btnApplyDetection.addEventListener('click', () => this.applyDetectionResults());
    }
    // Step 2 toolbar buttons
    const btnExpandAll = document.getElementById('btn-expand-all');
    if (btnExpandAll) {
      btnExpandAll.addEventListener('click', () => {
        document.querySelectorAll('#review-events-container .review-event-card').forEach(c => c.classList.remove('collapsed'));
      });
    }

    const btnCollapseAll = document.getElementById('btn-collapse-all');
    if (btnCollapseAll) {
      btnCollapseAll.addEventListener('click', () => {
        document.querySelectorAll('#review-events-container .review-event-card').forEach(c => c.classList.add('collapsed'));
      });
    }

    document.getElementById('btn-select-all').addEventListener('click', () => {
      this._setAllTalksSelection(true);
    });

    document.getElementById('btn-deselect-all').addEventListener('click', () => {
      this._setAllTalksSelection(false);
    });

    if (this.navHome) {
      this.navHome.addEventListener('click', () => {
        this.goToStep(1);
      });
      this.navHome.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.goToStep(1);
        }
      });
    }

    document.getElementById('btn-back-to-step-1').addEventListener('click', () => {
      this.goToStep(1);
    });

    document.getElementById('btn-cancel-review').addEventListener('click', () => {
      this.goToStep(1);
    });

    // Execute Import Button
    this.btnExecuteImport.addEventListener('click', () => {
      this.executeImport();
    });

    // Live Target Filename Change Listener
    this.inputArchiveFilename.addEventListener('input', () => {
      this._updateTargetFilenameStatus();
    });

    // Banner Change Name Button
    if (this.btnBannerChangeName) {
      this.btnBannerChangeName.addEventListener('click', () => {
        this.inputArchiveFilename.focus();
        this.inputArchiveFilename.select();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Conflict Modal Handlers
    this.btnConflictMerge.addEventListener('click', () => {
      this._hideConflictModal();
      this._performExport({ writeMode: 'merge' });
    });

    this.btnConflictReplace.addEventListener('click', () => {
      this._hideConflictModal();
      this._performExport({ writeMode: 'replace' });
    });

    this.btnConflictRename.addEventListener('click', () => {
      this._hideConflictModal();
      this.inputArchiveFilename.focus();
      this.inputArchiveFilename.select();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    this.btnConflictCancel.addEventListener('click', () => {
      this._hideConflictModal();
    });

    // Listen for universal workspace changes
    window.addEventListener('pk-workspace-changed', (e) => {
      const displayImportDir = document.getElementById('display-import-dir');
      if (displayImportDir && e.detail && e.detail.import_dir) {
        displayImportDir.textContent = e.detail.import_dir;
        displayImportDir.title = e.detail.import_dir;
      }
      this.cachedFolders = null;
      this.loadImportFolders();
      this.loadExistingArchives();
    });

    // Refresh Folders Button
    const btnRefresh = document.getElementById('btn-refresh-folders');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', async () => {
        const icon = btnRefresh.querySelector('.icon');
        const label = btnRefresh.querySelector('span');
        if (icon) icon.classList.add('spin');
        if (label) label.textContent = 'Scanning...';
        btnRefresh.disabled = true;

        try {
          this.cachedFolders = null;
          await this.loadImportFolders();
          await this.loadExistingArchives();
          if (label) label.textContent = 'Refreshed!';
        } catch (err) {
          console.error('Refresh folders error:', err);
          if (label) label.textContent = 'Refresh Error';
        } finally {
          setTimeout(() => {
            if (icon) icon.classList.remove('spin');
            if (label) label.textContent = 'Refresh Folders';
            btnRefresh.disabled = false;
          }, 600);
        }
      });
    }

    // Browse External Folder & Reveal Import Directory
    const btnBrowseExt = document.getElementById('btn-browse-external-folder');
    if (btnBrowseExt) {
      btnBrowseExt.addEventListener('click', async () => {
        let chosen = null;
        if (window.Suite20x20Workspace && typeof window.Suite20x20Workspace.browseFolder === 'function') {
          chosen = await window.Suite20x20Workspace.browseFolder('import', null);
        } else {
          const manual = window.prompt("Enter or paste full folder path to import:");
          if (manual && manual.trim()) chosen = manual.trim();
        }

        if (chosen) {
          this.scanTargetFolder(chosen);
        }
      });
    }

    const btnRevealImp = document.getElementById('btn-reveal-import-dir');
    if (btnRevealImp) {
      btnRevealImp.addEventListener('click', async () => {
        if (window.Suite20x20Workspace && typeof window.Suite20x20Workspace.openFolderInOS === 'function') {
          window.Suite20x20Workspace.openFolderInOS('import');
        } else {
          try {
            await fetch('/api/workspace/open-folder', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ target: 'import' })
            });
          } catch (e) {
            console.error('Failed to open import folder:', e);
          }
        }
      });
    }

    // Import Another
    const btnImportAnother = document.getElementById('btn-import-another');
    if (btnImportAnother) {
      btnImportAnother.addEventListener('click', () => {
        this.goToStep(1);
        this.loadImportFolders();
        this.loadExistingArchives();
      });
    }
  }

  async loadExistingArchives() {
    try {
      const response = await fetch(`/api/list-existing-sites?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      const data = await response.json();
      const list = data && (data.sites || data.archives);
      if (data.success && list) {
        this.existingArchives = list;
        this._populateExistingArchivesDatalist();
      }
    } catch (err) {
      console.warn('Existing sites list not returned:', err);
    }
  }

  _populateExistingArchivesDatalist() {
    if (!this.existingDatalist) return;
    this.existingDatalist.innerHTML = '';
    this.existingArchives.forEach(arch => {
      const opt = document.createElement('option');
      opt.value = arch.slug || (arch.fileName || '').replace(/\.html$/i, '');
      opt.label = `${arch.title} (${arch.eventCount} events, ${arch.talkCount} talks)`;
      this.existingDatalist.appendChild(opt);
    });
  }

  _updateTargetFilenameStatus() {
    const rawVal = this.inputArchiveFilename ? this.inputArchiveFilename.value.trim() : '';
    const previewEl = document.getElementById('target-folder-preview');

    if (!rawVal) {
      if (this.targetArchiveStatus) this.targetArchiveStatus.innerHTML = '';
      if (previewEl) previewEl.textContent = '';
      if (this.existingArchiveBanner) this.existingArchiveBanner.classList.add('hidden');
      return;
    }

    let slug = rawVal.toLowerCase().replace(/[\/\\]+/g, '').trim();
    if (slug.endsWith('.html')) {
      slug = slug.substring(0, slug.length - 5);
    }

    if (previewEl) {
      previewEl.textContent = `Destination: sites/${slug}/index.html`;
    }

    const matched = this.existingArchives.find(a => 
      a.slug === slug || 
      (a.fileName && a.fileName.toLowerCase() === `${slug}.html`) ||
      (a.slug && a.slug.toLowerCase() === slug)
    );

    if (matched) {
      if (this.targetArchiveStatus) {
        this.targetArchiveStatus.innerHTML = `
          <span style="color: var(--pk-amber); font-weight: 600;" title="${(matched.events || []).join(', ')}">
            📦 Existing Site (${matched.eventCount} events)
          </span>
        `;
      }
      // If user hasn't typed a custom title yet, sync title with existing site
      if (this.inputSiteName && (!this.inputSiteName.value || this.inputSiteName.value.startsWith('PechaKucha pk') || this.inputSiteName.value === 'PechaKucha Site' || this.inputSiteName.value === 'PechaKucha Archive')) {
        this.inputSiteName.value = matched.title;
      }
      if (this.inputArchiveTitle && (!this.inputArchiveTitle.value || this.inputArchiveTitle.value === 'PechaKucha Presentation Site' || this.inputArchiveTitle.value === 'PechaKucha Presentation Archive')) {
        this.inputArchiveTitle.value = matched.title;
      }

      if (this.existingArchiveBanner) {
        this.existingArchiveBanner.classList.remove('hidden');
        this.bannerArchiveTitle.textContent = `Target folder "sites/${matched.slug}/" already exists (${matched.eventCount} events, ${matched.talkCount} talks)`;
        this.bannerArchiveDetails.textContent = `Existing events: ${(matched.events || []).join(', ')}`;
      }
    } else {
      if (this.targetArchiveStatus) {
        this.targetArchiveStatus.innerHTML = `
          <span style="color: var(--pk-emerald); font-weight: 600;">
            ✨ New Site Folder
          </span>
        `;
      }
      if (this.existingArchiveBanner) this.existingArchiveBanner.classList.add('hidden');
    }
  }

  _showConflictModal(conflictData) {
    const slug = conflictData.siteSlug || conflictData.archiveSlug || conflictData.slug;
    this.conflictSubheading.innerHTML = `Target folder <code>sites/${slug}/</code> already exists.`;

    let eventNames = '';
    if (conflictData.events && conflictData.events.length > 0) {
      eventNames = conflictData.events.map(e => {
        const id = typeof e === 'object' ? e.id : e;
        const count = typeof e === 'object' && e.talkCount ? ` (${e.talkCount} talks)` : '';
        return `<strong>${id}</strong>${count}`;
      }).join(', ');
    }

    this.conflictSummary.innerHTML = `
      <div style="color: var(--text-primary); margin-bottom: 6px;">
        Existing Archive: <strong>${this._escapeHtml(conflictData.archiveTitle || slug)}</strong>
      </div>
      <div style="color: var(--text-secondary); line-height: 1.5;">
        Currently contains <strong>${conflictData.eventCount} events</strong> (${conflictData.talkCount} talks)${eventNames ? ': ' + eventNames : ''}
      </div>
    `;

    this.modalConflict.style.display = 'flex';
  }

  _hideConflictModal() {
    this.modalConflict.style.display = 'none';
  }

  goToStep(stepNum) {
    this.currentStep = stepNum;

    // When returning to Step 1, ensure the folder cards are restored
    if (stepNum === 1) {
      if (this.cachedFolders && this.cachedFolders.length > 0) {
        this._renderFolderCards(this.cachedFolders);
      } else {
        this.loadImportFolders();
      }
      this.loadExistingArchives();
    }

    this.viewSelectFolder.classList.toggle('hidden', stepNum !== 1);
    this.viewReview.classList.toggle('hidden', stepNum !== 2);
    this.viewSuccess.classList.toggle('hidden', stepNum !== 3);

    this.pillStep1.className = `step-pill ${stepNum === 1 ? 'active' : (stepNum > 1 ? 'completed' : '')}`;
    this.pillStep2.className = `step-pill ${stepNum === 2 ? 'active' : (stepNum > 2 ? 'completed' : '')}`;
    this.pillStep3.className = `step-pill ${stepNum === 3 ? 'active' : ''}`;

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Fetches available folders inside import/ or custom path.
   */
  async loadImportFolders(customPath = null) {
    try {
      const url = customPath
        ? `/api/list-import-folders?customPath=${encodeURIComponent(customPath)}&t=${Date.now()}`
        : `/api/list-import-folders?t=${Date.now()}`;

      const response = await fetch(url, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      const data = await response.json();

      const displayImportDir = document.getElementById('display-import-dir');
      const activeImportDir = (data && data.importDir) || (window.Suite20x20Workspace && window.Suite20x20Workspace.currentData && window.Suite20x20Workspace.currentData.import_dir) || 'import/';
      if (displayImportDir) {
        displayImportDir.textContent = activeImportDir;
        displayImportDir.title = activeImportDir;
      }

      if (!data.success || !data.folders || data.folders.length === 0) {
        const dirLabel = activeImportDir;
        this.folderListContainer.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 48px 24px; background: var(--bg-surface); border: 1px dashed var(--border-medium); border-radius: var(--radius-lg);">
            <div style="font-size: 40px; margin-bottom: 12px;">📥</div>
            <h3 style="margin-bottom: 8px;">No Presentation Folders Found</h3>
            <p style="color: var(--text-secondary); max-width: 520px; margin: 0 auto 20px; font-size: 13px; line-height: 1.5;">
              No importable presentations were detected in <code style="word-break: break-all;">${this._escapeHtml(dirLabel)}</code>.<br>
              Click below to browse any folder on your computer / external USB drive, or reveal the folder to paste your media.
            </p>
            <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
              <button type="button" class="btn btn-primary" id="btn-empty-browse-any">
                <span>📁 Browse Any Folder to Import...</span>
              </button>
              <button type="button" class="btn btn-secondary" id="btn-empty-reveal-import">
                <span>📂 Open Folder in Finder / Explorer</span>
              </button>
              <button type="button" class="btn btn-ghost" data-action="open-workspace">
                <span>⚙️ Configure Workspace Locations</span>
              </button>
            </div>
          </div>
        `;

        const emptyBrowse = document.getElementById('btn-empty-browse-any');
        if (emptyBrowse) {
          emptyBrowse.addEventListener('click', () => {
            const btn = document.getElementById('btn-browse-external-folder');
            if (btn) btn.click();
          });
        }
        const emptyReveal = document.getElementById('btn-empty-reveal-import');
        if (emptyReveal) {
          emptyReveal.addEventListener('click', () => {
            const btn = document.getElementById('btn-reveal-import-dir');
            if (btn) btn.click();
          });
        }
        return;
      }

      this.cachedFolders = data.folders;
      this._renderFolderCards(data.folders);
    } catch (err) {
      console.error('Error loading import folders:', err);
      const displayImportDir = document.getElementById('display-import-dir');
      if (displayImportDir && displayImportDir.textContent.includes('Loading')) {
        const fallback = (window.Suite20x20Workspace && window.Suite20x20Workspace.currentData && window.Suite20x20Workspace.currentData.import_dir) || 'import/';
        displayImportDir.textContent = fallback;
      }
      this.folderListContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">⚠️</div>
          <h3>Failed to connect to Importer Server</h3>
          <p>Please make sure the Python server is running (<code>python3 scripts/serve.py</code>).</p>
        </div>
      `;
    }
  }

  _renderFolderCards(folders) {
    this.folderListContainer.innerHTML = '';

    folders.forEach(f => {
      const card = document.createElement('div');
      card.className = 'folder-card';

      let subOptionsHtml = '';
      if (!f.isDirectEvent && f.events && f.events.length > 0) {
        subOptionsHtml = `
          <div style="margin-top: 12px;">
            <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 4px;">OR SCAN SPECIFIC EVENT:</label>
            <select class="subevent-select" id="select-event-${this._escapeHtml(f.name)}">
              <option value="">-- Choose individual event --</option>
              ${f.events.map(ev => `<option value="${this._escapeHtml(ev.relPath)}">${this._escapeHtml(ev.name)}</option>`).join('')}
            </select>
          </div>
        `;
      }

      const scanBtnText = f.isDirectEvent
        ? `Scan This Event (${f.name})`
        : `Scan Entire Collection (${f.eventCount} event${f.eventCount === 1 ? '' : 's'})`;

      card.innerHTML = `
        <div>
          <div class="folder-icon">${f.isDirectEvent ? '🎤' : '📁'}</div>
          <div class="folder-name">${this._escapeHtml(f.name)}</div>
          <div class="folder-meta">${f.isDirectEvent ? 'Single presentation event folder' : `${f.eventCount} detected event folders`}</div>
          ${subOptionsHtml}
        </div>
        <div class="folder-actions" style="margin-top: 20px;">
          <button class="btn btn-primary btn-scan-full" data-path="${this._escapeHtml(f.relPath)}">
            <span>${scanBtnText}</span>
          </button>
        </div>
      `;

      // Button: Scan collection / event
      card.querySelector('.btn-scan-full').addEventListener('click', () => {
        this.scanTargetFolder(f.relPath);
      });

      // Dropdown: Scan single event
      const subSelect = card.querySelector(`select.subevent-select`);
      if (subSelect) {
        subSelect.addEventListener('change', (e) => {
          if (e.target.value) {
            this.scanTargetFolder(e.target.value);
          }
        });
      }

      this.folderListContainer.appendChild(card);
    });
  }

  _formatDefaultArchiveTitle(relPath) {
    const parts = String(relPath || '').split(/[\/\\]/).filter(Boolean);
    let baseName = parts.length > 0 ? parts[parts.length - 1] : 'Collection';
    if (/^\d+$/.test(baseName) && parts.length > 1) {
      baseName = parts[parts.length - 2];
    }
    if (/^pk/i.test(baseName)) {
      baseName = baseName.replace(/^pk[-_]?/i, '');
    }
    baseName = baseName.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ');
    baseName = baseName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ').trim();
    if (!baseName) baseName = 'Collection';
    return `PechaKucha ${baseName} Archive`;
  }

  /**
   * Scans a target folder and opens the Confirmation / Editing Review screen.
   */
  async scanTargetFolder(relPath) {
    try {
      this.folderListContainer.innerHTML = `
        <div class="folder-card" style="grid-column: 1 / -1; text-align: center; padding: 40px;">
          <div style="font-size: 32px; margin-bottom: 16px;">⏳</div>
          <h3 style="color: #fff; margin-bottom: 8px;">Scanning and parsing metadata...</h3>
          <p style="color: var(--text-secondary); font-family: var(--font-mono); font-size: 13px; word-break: break-all;">${this._escapeHtml(relPath)}</p>
        </div>
      `;

      const response = await fetch('/api/scan-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: relPath })
      });

      const result = await response.json();

      if (!result.success || !result.events || result.events.length === 0) {
        alert(result.error || 'No valid PechaKucha events or talks found in this folder.');
        this.goToStep(1);
        return;
      }

      this.scanData = result;

      // Determine default site title and archive slug
      const parts = String(relPath || '').split(/[\/\\]/).filter(Boolean);
      let collectionName = parts.length > 0 ? parts[parts.length - 1] : 'imported';
      if (/^\d+$/.test(collectionName) && parts.length > 1) {
        collectionName = parts[parts.length - 2];
      }
      const cleanSlug = collectionName.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/^-+|-+$/g, '') || 'pk-site';
      const defaultArchiveSlug = `${cleanSlug}-site`;

      const defaultSiteName = this._formatDefaultArchiveTitle(collectionName);
      if (this.inputSiteName) this.inputSiteName.value = defaultSiteName;
      if (this.inputArchiveTitle) this.inputArchiveTitle.value = defaultSiteName;
      if (this.inputArchiveDesc) this.inputArchiveDesc.value = '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.';
      this.inputArchiveFilename.value = defaultArchiveSlug;

      this.renderReviewWorkspace();
      this._updateTargetFilenameStatus();
      this.goToStep(2);
    } catch (err) {
      console.error('Scan error:', err);
      alert(`Error scanning folder: ${err.message}`);
      this.goToStep(1);
    }
  }

  /**
   * Renders Step 2: Events & Talks Confirmation & Editable Table.
   */
  renderReviewEvents() {
    this.renderReviewWorkspace();
  }

  renderReviewWorkspace(forceExpand = false) {
    if (!this.scanData || !this.scanData.events) return;

    // Preserve expanded event card IDs
    const expandedEventIds = new Set();
    this.reviewEventsContainer.querySelectorAll('.review-event-card:not(.collapsed)').forEach(card => {
      const evId = card.getAttribute('data-ev-id');
      if (evId) expandedEventIds.add(evId);
    });

    this.reviewEventsContainer.innerHTML = '';
    const events = this.scanData.events;

    this.reviewStatsHeading.textContent = `Scanned from "${this.scanData.targetPath}"`;
    this.reviewTotalBadge.textContent = `${this.scanData.totalTalks} Talks in ${events.length} Events`;

    events.forEach((ev, evIdx) => {
      const card = document.createElement('div');
      const isExpanded = forceExpand || expandedEventIds.has(ev.id) || events.length === 1;
      card.className = `review-event-card ${isExpanded ? '' : 'collapsed'}`;
      card.setAttribute('data-ev-id', ev.id);

      const totalTalks = (ev.talks || []).length;
      const missingMediaTalks = (ev.talks || []).filter(t => !t.hasAudio || (t.slideCount < 20)).length;
      const mediaBadgeHtml = (missingMediaTalks === 0)
        ? `<span class="badge-media ok" title="All ${totalTalks} talks have complete slides and audio">✓ Media Complete</span>`
        : `<span class="badge-media warning" title="${missingMediaTalks} of ${totalTalks} talks have missing audio or slides">⚠️ ${missingMediaTalks} Incomplete</span>`;

      card.innerHTML = `
        <div class="review-event-header" role="button" tabindex="0" title="Click to Expand / Collapse Event">
          <div class="event-check-group">
            <button class="event-accordion-toggle" type="button" aria-label="Toggle Event Accordion">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
            <input type="checkbox" id="check-event-${evIdx}" class="event-master-check" ${ev.included ? 'checked' : ''}>
            <label for="check-event-${evIdx}" style="font-weight: 700; color: #fff; font-size: 15px; cursor: pointer;">#${ev.id}</label>
            <span class="event-tag-badge" style="font-size: 11px;">${totalTalks} Talks</span>
            ${mediaBadgeHtml}
          </div>
          <div class="event-edit-inputs">
            <input type="text" class="table-input input-ev-title" value="${this._escapeHtml(ev.title)}" placeholder="Event Title" title="Event Title" style="flex: 2;">
            <input type="text" class="table-input input-ev-date" value="${this._escapeHtml(ev.date)}" placeholder="Date (e.g. 09.10.2020)" title="Event Date" style="flex: 1;">
            <input type="text" class="table-input input-ev-loc" value="${this._escapeHtml(ev.location)}" placeholder="Location (e.g. Berlin)" title="Location" style="flex: 1;">
          </div>
        </div>

        <div class="talks-table-wrapper">
          <table class="review-table">
            <thead>
              <tr>
                <th style="width: 36px; text-align: center;">Inc</th>
                <th style="width: 44px; text-align: center;">Slot</th>
                <th style="width: 170px;">Speaker</th>
                <th>Presentation Topic / Title</th>
                <th style="width: 120px;">Language</th>
                <th style="width: 140px;">Date</th>
                <th style="width: 115px;" title="Delay In (milliseconds)">Delay (ms)</th>
                <th style="width: 140px;">Link</th>
                <th style="width: 125px;">Media Status</th>
              </tr>
            </thead>
            <tbody id="talks-tbody-${evIdx}">
            </tbody>
          </table>
        </div>
      `;

      // Accordion toggle click handler
      const headerEl = card.querySelector('.review-event-header');
      headerEl.addEventListener('click', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'LABEL' || e.target.closest('input')) {
          return;
        }
        card.classList.toggle('collapsed');
      });

      card.querySelectorAll('.event-edit-inputs input, .event-master-check, .event-check-group label').forEach(input => {
        input.addEventListener('click', (e) => e.stopPropagation());
      });

      // Bind Event-Level inputs to data model
      const evTitleInput = card.querySelector('.input-ev-title');
      evTitleInput.addEventListener('input', (e) => {
        ev.title = e.target.value;
      });

      const evDateInput = card.querySelector('.input-ev-date');
      evDateInput.addEventListener('input', (e) => {
        ev.date = e.target.value;
      });

      const evLocInput = card.querySelector('.input-ev-loc');
      evLocInput.addEventListener('input', (e) => {
        ev.location = e.target.value;
      });

      // Master Event Checkbox
      const masterCheck = card.querySelector('.event-master-check');
      masterCheck.addEventListener('change', (e) => {
        const isChecked = e.target.checked;
        ev.included = isChecked;
        ev.talks.forEach(t => t.included = isChecked);
        card.querySelectorAll('.talk-row-check').forEach(chk => chk.checked = isChecked);
        this._updateCounts();
      });

      // Populate Talks rows
      const tbody = card.querySelector(`#talks-tbody-${evIdx}`);
      ev.talks.forEach((talk, talkIdx) => {
        const tr = document.createElement('tr');

        const slidesBadge = (talk.slideCount >= 20)
          ? `<span class="badge-media ok">✓ ${talk.slideCount} slides</span>`
          : (talk.slideCount > 0)
            ? `<span class="badge-media warning">⚠️ ${talk.slideCount}/20 slides</span>`
            : `<span class="badge-media warning">No slides</span>`;

        const audioBadge = talk.hasAudio
          ? `<span class="badge-media ok">✓ Audio</span>`
          : `<span class="badge-media warning">No audio</span>`;

        const isInconclusive = (talk.languageInconclusive === true || (typeof talk.languageConfidence === 'number' && talk.languageConfidence > 0 && talk.languageConfidence < 0.75));
        const inconcBadge = isInconclusive
          ? `<div class="btn-clear-inconclusive" title="Confidence: ${Math.round((talk.languageConfidence || 0.65)*100)}% - Click to clear warning" style="cursor: pointer; margin-top: 4px; font-size: 10px; background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 4px; padding: 2px 6px; display: inline-flex; align-items: center; gap: 4px; font-weight: 600;">
               <span>⚠️ Inconclusive</span>
               <span style="opacity: 0.7; font-size: 9px;">✕</span>
             </div>`
          : '';

        tr.innerHTML = `
          <td>
            <input type="checkbox" class="talk-row-check" data-ev="${evIdx}" data-talk="${talkIdx}" ${talk.included ? 'checked' : ''}>
          </td>
          <td style="font-family: var(--font-mono); font-weight: 700; color: var(--text-muted);">
            #${talk.slot}
          </td>
          <td>
            <input type="text" class="table-input talk-speaker-input" value="${this._escapeHtml(talk.speaker)}">
          </td>
          <td>
            <input type="text" class="table-input talk-title-input" value="${this._escapeHtml(talk.title)}">
          </td>
          <td>
            <input type="text" class="table-input talk-lang-input" value="${this._escapeHtml(talk.language || '')}" placeholder="e.g. German">
            ${inconcBadge}
          </td>
          <td>
            <input type="text" class="table-input talk-date-input" value="${this._escapeHtml(talk.date)}">
          </td>
          <td>
            <input type="number" class="table-input talk-delay-input" value="${talk.delayMs}" step="1000" title="${Math.round(talk.delayMs / 1000)} seconds">
          </td>
          <td>
            <input type="text" class="table-input talk-link-input" value="${this._escapeHtml(talk.link)}" placeholder="https://...">
          </td>
          <td>
            <div style="display: flex; flex-direction: column; gap: 4px;">
              ${slidesBadge}
              ${audioBadge}
            </div>
          </td>
        `;

        // Row checkbox listener
        tr.querySelector('.talk-row-check').addEventListener('change', (e) => {
          talk.included = e.target.checked;
          const anyChecked = ev.talks.some(t => t.included);
          ev.included = anyChecked;
          masterCheck.checked = anyChecked;
          this._updateCounts();
        });

        // Clear Inconclusive Badge Action
        const clearInconcBtn = tr.querySelector('.btn-clear-inconclusive');
        if (clearInconcBtn) {
          clearInconcBtn.addEventListener('click', () => {
            talk.languageInconclusive = false;
            delete talk.languageConfidence;
            this.renderReviewEvents();
          });
        }

        // Field inputs
        tr.querySelector('.talk-speaker-input').addEventListener('input', (e) => {
          talk.speaker = e.target.value;
        });

        tr.querySelector('.talk-title-input').addEventListener('input', (e) => {
          talk.title = e.target.value;
        });

        tr.querySelector('.talk-lang-input').addEventListener('input', (e) => {
          talk.language = e.target.value.trim();
          talk.languageInconclusive = false;
          delete talk.languageConfidence;
        });

        tr.querySelector('.talk-date-input').addEventListener('input', (e) => {
          talk.date = e.target.value;
        });

        tr.querySelector('.talk-delay-input').addEventListener('input', (e) => {
          talk.delayMs = parseInt(e.target.value, 10) || 0;
        });

        tr.querySelector('.talk-link-input').addEventListener('input', (e) => {
          talk.link = e.target.value;
        });

        tbody.appendChild(tr);
      });

      this.reviewEventsContainer.appendChild(card);
    });

    this._updateCounts();
  }

  _setAllTalksSelection(selectAll) {
    if (!this.scanData) return;
    this.scanData.events.forEach(ev => {
      ev.included = selectAll;
      ev.talks.forEach(t => t.included = selectAll);
    });
    document.querySelectorAll('.event-master-check, .talk-row-check').forEach(chk => {
      chk.checked = selectAll;
    });
    this._updateCounts();
  }

  _updateCounts() {
    if (!this.scanData) return;
    let selectedTalks = 0;
    let selectedEvents = 0;

    this.scanData.events.forEach(ev => {
      let countInEv = ev.talks.filter(t => t.included).length;
      selectedTalks += countInEv;
      if (countInEv > 0) selectedEvents += 1;
    });

    this.footerSelectedCount.textContent = `${selectedTalks} talks selected across ${selectedEvents} events`;
    this.btnExecuteImport.disabled = (selectedTalks === 0);
  }

  /**
   * Main Compile trigger.
   */
  async executeImport() {
    const writeModeSetting = (document.querySelector('input[name="write-mode"]:checked') || {}).value || 'ask';
    await this._performExport({ writeMode: writeModeSetting });
  }

  /**
   * Sends the payload to /api/create-archive with chosen writeMode ('ask' | 'merge' | 'replace' | 'new').
   */
  async _performExport({ writeMode = 'ask' } = {}) {
    const siteName = this.inputSiteName ? (this.inputSiteName.value.trim() || 'PechaKucha Archive') : 'PechaKucha Archive';
    const archiveTitle = this.inputArchiveTitle ? (this.inputArchiveTitle.value.trim() || 'PechaKucha Presentation Archive') : 'PechaKucha Presentation Archive';
    const archiveDesc = this.inputArchiveDesc ? (this.inputArchiveDesc.value.trim() || '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.') : '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.';
    let rawFolder = this.inputArchiveFilename ? this.inputArchiveFilename.value.trim() : '';
    if (!rawFolder) rawFolder = 'my-pk-archive';
    let slug = rawFolder.toLowerCase().replace(/[\/\\]+/g, '').trim();
    if (slug.endsWith('.html')) {
      slug = slug.substring(0, slug.length - 5);
    }
    const fileName = `${slug}.html`;

    const transferMode = (document.querySelector('input[name="transfer-mode"]:checked') || {}).value || 'copy';
    const showMissingAudio = this.inputShowMissingAudio ? this.inputShowMissingAudio.checked : true;

    this.btnExecuteImport.disabled = true;
    this.btnExecuteImport.innerHTML = `<span>Compiling Archive...</span>`;

    const payload = {
      siteName: siteName,
      archiveTitle: archiveTitle,
      archiveDescription: archiveDesc,
      slug: slug,
      fileName: fileName,
      transferMode: transferMode,
      writeMode: writeMode,
      showMissingAudioIndicator: showMissingAudio,
      theme: 'standard',
      colorScheme: 'red',
      themeMode: 'dark',
      events: this.scanData.events
    };

    try {
      const response = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      // If existing archive conflict is detected by server, show the choice modal!
      if (result.conflict) {
        this._showConflictModal(result);
        return;
      }

      if (!result.success) {
        alert(`Failed to create site: ${result.error || 'Unknown error'}`);
        return;
      }

      // Refresh existing sites cache
      await this.loadExistingArchives();

      const finalSlug = result.siteSlug || result.archiveSlug || result.slug;
      const finalTitle = result.siteName || result.archiveTitle || finalSlug;

      // Step 3: Success Screen
      document.getElementById('success-title').textContent = result.merged
        ? `${finalTitle} Updated!`
        : `${finalTitle} Created!`;

      document.getElementById('success-desc').textContent = result.merged
        ? `Added new events to existing site "${finalSlug}/". Total events in site: ${result.totalEvents}.`
        : `Standalone site compiled in "${finalSlug}/" with ${transferMode === 'copy' ? 'copied' : 'moved'} media files.`;

      document.getElementById('success-events-count').textContent = result.totalEvents;
      document.getElementById('success-talks-count').textContent = result.totalTalks;
      document.getElementById('success-slides-count').textContent = result.totalSlides;
      document.getElementById('success-filepath').textContent = `Location: sites/${finalSlug}/index.html`;

      const launchBtn = document.getElementById('success-launch-btn');
      if (launchBtn) {
        launchBtn.href = result.url || `sites/${finalSlug}/index.html`;
      }

      const manageBtn = document.getElementById('success-manage-btn');
      if (manageBtn) {
        manageBtn.href = `manager.html?edit=${encodeURIComponent(finalSlug)}`;
      }

      this.goToStep(3);
    } catch (err) {
      console.error('Import error:', err);
      alert(`Import error: ${err.message}`);
    } finally {
      this.btnExecuteImport.disabled = false;
      this.btnExecuteImport.innerHTML = `<span>Compile Standalone Site</span>`;
    }
  }

  // ==========================================
  // LANGUAGE DETECTION WORKFLOW
  // ==========================================

  openDetectModal() {
    if (!this.scanData || !this.scanData.events || this.scanData.events.length === 0) {
      alert('No scanned talks available to detect.');
      return;
    }
    if (!this.modalDetect) return;

    // Reset steps
    this.detectStepConfig.classList.remove('hidden');
    this.detectStepProgress.classList.add('hidden');
    this.detectStepComplete.classList.add('hidden');
    this.modalDetect.classList.remove('hidden');
  }

  closeDetectModal() {
    if (!this.modalDetect) return;
    this.modalDetect.classList.add('hidden');
    if (this.detectPollTimer) {
      clearInterval(this.detectPollTimer);
      this.detectPollTimer = null;
    }
  }

  async startLanguageDetection() {
    if (!this.scanData || !this.scanData.events) return;

    const scopeRadio = document.querySelector('input[name="detect-scope-option"]:checked');
    const scope = scopeRadio ? scopeRadio.value : 'only_missing';

    // Transition to progress step
    this.detectStepConfig.classList.add('hidden');
    this.detectStepProgress.classList.remove('hidden');
    this.detectStepComplete.classList.add('hidden');

    this.detectProgressBar.style.width = '0%';
    this.detectProgressPercent.textContent = '0%';
    this.detectProgressCount.textContent = 'Preparing audio analysis...';
    this.detectProgressTitle.textContent = 'Analyzing audio recordings...';
    this.detectProgressSub.textContent = 'Initializing local Whisper speech model...';

    try {
      const response = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'detect-languages',
          events: this.scanData.events,
          scope: scope,
          modelSize: 'tiny'
        })
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to start language detection');
      }

      this.currentDetectJobId = data.jobId;
      this.pollDetectionProgress(data.jobId);
    } catch (err) {
      console.error('Detection start error:', err);
      alert(`Could not start language detection: ${err.message}`);
      this.closeDetectModal();
    }
  }

  pollDetectionProgress(jobId) {
    if (this.detectPollTimer) clearInterval(this.detectPollTimer);

    this.detectPollTimer = setInterval(async () => {
      try {
        const res = await fetch('/api/create-archive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'detect-progress',
            jobId: jobId
          })
        });
        const data = await res.json();

        if (!data.success) {
          clearInterval(this.detectPollTimer);
          alert(`Error checking progress: ${data.error}`);
          this.closeDetectModal();
          return;
        }

        if (data.status === 'running') {
          const processed = data.processed || 0;
          const total = data.total || 1;
          const percent = Math.min(100, Math.round((processed / total) * 100));

          this.detectProgressBar.style.width = `${percent}%`;
          this.detectProgressPercent.textContent = `${percent}%`;
          this.detectProgressCount.textContent = `${processed} / ${total} talks analyzed`;

          if (data.currentTalk) {
            this.detectProgressSub.textContent = `[${data.currentTalk.eventId} #${data.currentTalk.slot}] ${data.currentTalk.speaker} — ${data.currentTalk.title}`;
          }
        } else if (data.status === 'done') {
          clearInterval(this.detectPollTimer);
          this.detectPollTimer = null;
          this.latestDetectionResults = data.results || [];
          this.showDetectionResults(data);
        } else if (data.status === 'cancelled') {
          clearInterval(this.detectPollTimer);
          this.detectPollTimer = null;
          this.closeDetectModal();
        } else if (data.status === 'error') {
          clearInterval(this.detectPollTimer);
          this.detectPollTimer = null;
          alert(`Language detection failed: ${data.error || 'Unknown error'}`);
          this.closeDetectModal();
        }
      } catch (e) {
        console.error('Progress poll error:', e);
      }
    }, 600);
  }

  async cancelDetection() {
    if (this.currentDetectJobId) {
      try {
        await fetch('/api/create-archive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'cancel-detect-languages',
            jobId: this.currentDetectJobId
          })
        });
      } catch (e) {
        console.error('Cancel error:', e);
      }
    }
    this.closeDetectModal();
  }

  showDetectionResults(data) {
    this.detectStepProgress.classList.add('hidden');
    this.detectStepComplete.classList.remove('hidden');

    const results = data.results || [];
    const summary = data.summary || {};
    const totalCount = results.length;

    this.detectCompleteSummaryText.textContent = `Successfully analyzed ${totalCount} talks across selected events.`;

    // Render summary pills
    let pillsHtml = '';
    const flagMap = {
      'German': '🇩🇪',
      'English': '🇬🇧',
      'French': '🇫🇷',
      'Spanish': '🇪🇸',
      'Italian': '🇮🇹',
      'Japanese': '🇯🇵',
      'Dutch': '🇳🇱',
      'Portuguese': '🇵🇹'
    };

    Object.entries(summary).sort((a, b) => b[1] - a[1]).forEach(([lang, count]) => {
      if (lang === '_inconclusive') return;
      const flag = flagMap[lang] || '🌐';
      pillsHtml += `<span style="background: rgba(255,255,255,0.06); border: 1px solid var(--border-medium); padding: 4px 10px; border-radius: 20px; font-weight: 600; color: #fff; font-size: 13px;">${flag} ${lang}: <strong>${count}</strong></span>`;
    });

    if (summary._inconclusive) {
      pillsHtml += `<span style="background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.4); padding: 4px 10px; border-radius: 20px; font-weight: 600; color: #f59e0b; font-size: 13px;">⚠️ Inconclusive: <strong>${summary._inconclusive}</strong></span>`;
    }

    if (!pillsHtml) {
      pillsHtml = `<span style="color: var(--text-muted); font-size: 13px;">No new languages detected.</span>`;
    }
    this.detectSummaryPills.innerHTML = pillsHtml;

    // Render scrollable item list
    let listHtml = '<div style="display: flex; flex-direction: column; gap: 8px;">';
    results.forEach(item => {
      const confPct = Math.round((item.confidence || 0) * 100);
      const flag = flagMap[item.detectedLanguage] || '🌐';
      let langBadge = '';
      if (item.detectedLanguage) {
        if (item.isInconclusive) {
          langBadge = `<span style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 11px;">${flag} ${item.detectedLanguage} (${confPct}% - ⚠️ Inconclusive)</span>`;
        } else {
          langBadge = `<span style="background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 11px;">${flag} ${item.detectedLanguage} (${confPct}%)</span>`;
        }
      } else if (item.hasAudio) {
        langBadge = `<span style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 11px;">⚠️ Inconclusive</span>`;
      } else {
        langBadge = `<span style="background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 11px;">No Audio</span>`;
      }

      listHtml += `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,0.04);">
          <div style="flex: 1; min-width: 0;">
            <div style="font-weight: 600; color: #fff; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              [${item.eventId} #${item.slot}] ${this._escapeHtml(item.speaker)}
            </div>
            <div style="font-size: 11px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${this._escapeHtml(item.title || 'Untitled')}
            </div>
          </div>
          <div>${langBadge}</div>
        </div>
      `;
    });
    listHtml += '</div>';
    this.detectResultsScroll.innerHTML = listHtml;
  }

  applyDetectionResults() {
    if (!this.latestDetectionResults || !this.scanData) {
      this.closeDetectModal();
      return;
    }

    let updatedCount = 0;
    let inconclusiveCount = 0;
    this.latestDetectionResults.forEach(item => {
      const ev = (this.scanData.events || []).find(e => e.id === item.eventId);
      if (ev && ev.talks) {
        const talk = ev.talks[item.talkIndex] || ev.talks.find(t => t.slot === item.slot);
        if (talk) {
          if (item.detectedLanguage) {
            talk.language = item.detectedLanguage;
            updatedCount++;
          }
          talk.languageInconclusive = Boolean(item.isInconclusive);
          talk.languageConfidence = item.confidence;
          talk.languageSnippet = item.snippet;
          if (item.isInconclusive) {
            inconclusiveCount++;
          }
        }
      }
    });

    this.closeDetectModal();
    this.renderReviewEvents();

    const toast = document.getElementById('toast-save');
    const toastMsg = document.getElementById('toast-message');
    if (toast && toastMsg) {
      const extraMsg = inconclusiveCount > 0 ? ` (${inconclusiveCount} flagged as inconclusive)` : '';
      toastMsg.textContent = `Applied detected languages to ${updatedCount} talks${extraMsg}!`;
      toast.classList.remove('hidden');
      setTimeout(() => toast.classList.add('hidden'), 3500);
    }
  }

  _escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

// Global instance
document.addEventListener('DOMContentLoaded', () => {
  window.importerApp = new PKImporterApp();
});

