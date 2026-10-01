/**
 * PK-Tools Talk Editor Studio Controller
 * Full management, branding, slide/audio uploads, UX parity, contact configuration, and publishing for standalone single-talk micro-sites.
 */

class PKTalkEditorApp {
  constructor() {
    this.talks = [];
    this.currentSlug = null;
    this.currentTalk = null;
    this.searchQuery = '';
    this.isSaving = false;
    this.pendingSingleSlideIndex = null;
    this.activeSyncJobId = null;
    this.syncPollTimer = null;

    this.initDOM();
    this.bindEvents();
    this.loadTalks();
  }

  initDOM() {
    // Screen Elements
    this.screenList = document.getElementById('screen-talks-list');
    this.screenEditor = document.getElementById('screen-talk-editor');

    // Stats
    this.statTotalTalks = document.getElementById('stat-total-talks');
    this.statTotalSlides = document.getElementById('stat-total-slides');
    this.talksCountPill = document.getElementById('talks-count-pill');

    // List & Search
    this.inputSearch = document.getElementById('input-search-talks');
    this.searchClearBtn = document.getElementById('search-clear-btn');
    this.talksGrid = document.getElementById('talks-grid');
    this.emptyState = document.getElementById('talks-empty-state');
    this.btnRefresh = document.getElementById('btn-refresh-talks');

    // Create Modal
    this.modalCreateTalk = document.getElementById('modal-create-talk');
    this.btnOpenCreateModal = document.getElementById('btn-create-talk-modal');
    this.btnEmptyCreateTalk = document.getElementById('btn-empty-create-talk');
    this.btnCloseCreateModal = document.getElementById('btn-close-create-modal');
    this.btnCancelCreateTalk = document.getElementById('btn-cancel-create-talk');
    this.btnConfirmCreate = document.getElementById('btn-confirm-create-talk');
    this.createTalkSlug = document.getElementById('create-talk-slug');
    this.createTalkSpeaker = document.getElementById('create-talk-speaker');
    this.createTalkTitle = document.getElementById('create-talk-title');
    this.createTalkSource = document.getElementById('create-talk-source');

    // Editor Header & Nav
    this.btnBackToList = document.getElementById('btn-back-to-list');
    this.btnFooterBack = document.getElementById('btn-footer-back');
    this.talkSlugBadge = document.getElementById('editor-talk-slug-badge');
    this.btnLiveLaunchTop = document.getElementById('btn-live-launch-top');
    this.btnFooterPreview = document.getElementById('btn-footer-preview');
    this.btnSaveTop = document.getElementById('btn-save-talk-top');
    this.btnFooterSave = document.getElementById('btn-footer-save');
    this.footerSaveStatus = document.getElementById('footer-save-status');

    // Settings Tabs Bar & Card
    this.settingsTabsBar = document.getElementById('settings-tabs-bar');
    this.archiveSettingsCard = document.getElementById('archive-settings-card');
    this.isSettingsPanelCollapsed = false;
    this.tabButtons = document.querySelectorAll('.settings-tab-btn');
    this.tabPanes = document.querySelectorAll('.settings-tab-pane');

    // Tab 1: Talk & Identity Inputs
    this.editorSiteName = document.getElementById('editor-site-name');
    this.editorTalkTitle = document.getElementById('editor-talk-title');
    this.editorTalkSpeaker = document.getElementById('editor-talk-speaker');
    this.editorTalkEvent = document.getElementById('editor-talk-event');
    this.editorTalkDate = document.getElementById('editor-talk-date');
    this.editorTalkLink = document.getElementById('editor-talk-link');
    this.editorTalkDelay = document.getElementById('editor-talk-delay');
    this.editorDescEn = document.getElementById('editor-talk-desc-en');
    this.editorDescDe = document.getElementById('editor-talk-desc-de');
    this.editorDescFr = document.getElementById('editor-talk-desc-fr');
    this.editorDescEs = document.getElementById('editor-talk-desc-es');
    this.btnTranslateDesc = document.getElementById('btn-translate-talk-desc-langs');

    // Audio Elements
    this.editorAudioStatusPill = document.getElementById('editor-audio-status-pill');
    this.btnRemoveAudio = document.getElementById('btn-remove-audio');
    this.audioPreviewWrapper = document.getElementById('audio-player-preview-wrapper');
    this.audioPreviewEl = document.getElementById('audio-preview-element');
    this.dropzoneAudio = document.getElementById('dropzone-audio');
    this.fileInputAudio = document.getElementById('file-input-audio');

    // Slides Elements
    this.slideCountBadge = document.getElementById('slide-count-badge');
    this.btnUploadBulkSlides = document.getElementById('btn-upload-bulk-slides');
    this.btnClearAllSlides = document.getElementById('btn-clear-all-slides');
    this.dropzoneSlides = document.getElementById('dropzone-slides');
    this.fileInputBulkSlides = document.getElementById('file-input-bulk-slides');
    this.fileInputSingleSlide = document.getElementById('file-input-single-slide');
    this.editorSlidesGrid = document.getElementById('editor-slides-grid');

    // Tab 2: UX Inputs
    this.editorThemeMode = document.getElementById('editor-theme-mode');
    this.editorShowMissingAudio = document.getElementById('editor-show-missing-audio');

    // Tab 3: Contact Inputs
    this.editorContactEnable = document.getElementById('editor-page-enable-contact');
    this.contactConfigFields = document.getElementById('contact-config-fields-wrapper');
    this.editorContactEndpoint = document.getElementById('editor-contact-endpoint');
    this.editorContactMethod = document.getElementById('editor-contact-method');
    this.editorContactHeaders = document.getElementById('editor-contact-headers');
    this.btnResetContact = document.getElementById('btn-reset-contact-defaults');
    this.btnTranslateContact = document.getElementById('btn-translate-contact-langs');

    // Tab 4: Site Settings Inputs
    this.editorHideFromSearch = document.getElementById('editor-hide-from-search');
    this.editorEnablePassword = document.getElementById('editor-enable-password');
    this.passwordGateFields = document.getElementById('password-gate-fields');
    this.editorPasswordPin = document.getElementById('editor-password-pin');
    this.editorPasswordHint = document.getElementById('editor-password-hint');
    this.editorEnableProtection = document.getElementById('editor-enable-protection');
    this.editorProtCanvas = document.getElementById('editor-prot-canvas');
    this.editorProtBlob = document.getElementById('editor-prot-blob');
    this.editorProtContextmenu = document.getElementById('editor-prot-contextmenu');

    // Impressum & Privacy
    this.editorImpressumEnable = document.getElementById('editor-page-enable-impressum');
    this.btnGenImpressum = document.getElementById('btn-generate-impressum-text');
    this.editorImpressumName = document.getElementById('editor-impressum-name');
    this.editorImpressumOrg = document.getElementById('editor-impressum-org');
    this.editorImpressumEmail = document.getElementById('editor-impressum-email');
    this.editorImpressumAddress = document.getElementById('editor-impressum-address');
    this.editorImpressumPhone = document.getElementById('editor-impressum-phone');
    this.editorImpressumWeb = document.getElementById('editor-impressum-web');
    this.editorImpressumEn = document.getElementById('editor-impressum-text-en');
    this.editorImpressumDe = document.getElementById('editor-impressum-text-de');
    this.editorImpressumFr = document.getElementById('editor-impressum-text-fr');
    this.editorImpressumEs = document.getElementById('editor-impressum-text-es');

    this.editorPrivacyEnable = document.getElementById('editor-page-enable-privacy');
    this.btnGenPrivacy = document.getElementById('btn-generate-privacy-text');
    this.editorPrivacyEn = document.getElementById('editor-privacy-text-en');
    this.editorPrivacyDe = document.getElementById('editor-privacy-text-de');
    this.editorPrivacyFr = document.getElementById('editor-privacy-text-fr');
    this.editorPrivacyEs = document.getElementById('editor-privacy-text-es');

    // Tab 5: Publish Inputs
    this.publishProtocol = document.getElementById('editor-publish-protocol');
    this.publishHost = document.getElementById('editor-publish-host');
    this.publishPort = document.getElementById('editor-publish-port');
    this.publishUser = document.getElementById('editor-publish-user');
    this.publishPassword = document.getElementById('editor-publish-pass');
    this.publishRemoteDir = document.getElementById('editor-publish-remote-dir');
    this.publishScopeApp = document.getElementById('editor-publish-scope-app');
    this.publishScopeData = document.getElementById('editor-publish-scope-data');
    this.publishScopeMedia = document.getElementById('editor-publish-scope-media');
    this.publishDryRun = document.getElementById('editor-publish-dry-run');
    this.btnTestConn = document.getElementById('btn-publish-test-connection');
    this.btnSanityCheck = document.getElementById('btn-publish-sanity-check');
    this.btnStartSync = document.getElementById('btn-start-publish-sync');

    // Sync Modal
    this.modalSyncProgress = document.getElementById('modal-sync-progress');
    this.syncProgressBar = document.getElementById('sync-progress-bar');
    this.syncStatusText = document.getElementById('sync-status-text');
    this.syncLogTerminal = document.getElementById('sync-log-terminal');
    this.btnCloseSyncModal = document.getElementById('btn-close-sync-modal');
    this.btnCancelSync = document.getElementById('btn-cancel-sync');
    this.btnFinishSync = document.getElementById('btn-finish-sync');
  }

  bindEvents() {
    // Nav Home
    const navHome = document.getElementById('nav-home');
    if (navHome) {
      navHome.addEventListener('click', () => this.showScreen('list'));
    }

    // Search
    if (this.inputSearch) {
      this.inputSearch.addEventListener('input', () => this.handleSearch());
    }
    if (this.searchClearBtn) {
      this.searchClearBtn.addEventListener('click', () => {
        this.inputSearch.value = '';
        this.handleSearch();
      });
    }
    if (this.btnRefresh) {
      this.btnRefresh.addEventListener('click', () => this.loadTalks());
    }

    // Create Modal
    const openCreate = () => this.openCreateModal();
    if (this.btnOpenCreateModal) this.btnOpenCreateModal.addEventListener('click', openCreate);
    if (this.btnEmptyCreateTalk) this.btnEmptyCreateTalk.addEventListener('click', openCreate);
    if (this.btnCloseCreateModal) this.btnCloseCreateModal.addEventListener('click', () => this.closeCreateModal());
    if (this.btnCancelCreateTalk) this.btnCancelCreateTalk.addEventListener('click', () => this.closeCreateModal());
    if (this.btnConfirmCreate) this.btnConfirmCreate.addEventListener('click', () => this.submitCreateTalk());

    // Navigation & Screen Switches
    if (this.btnBackToList) this.btnBackToList.addEventListener('click', () => this.showScreen('list'));
    if (this.btnFooterBack) this.btnFooterBack.addEventListener('click', () => this.showScreen('list'));

    // Save
    if (this.btnSaveTop) this.btnSaveTop.addEventListener('click', () => this.saveCurrentTalk());
    if (this.btnFooterSave) this.btnFooterSave.addEventListener('click', () => this.saveCurrentTalk());

    // Settings Tab Switching & Collapsible Toggle
    document.querySelectorAll('.settings-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTabId = btn.getAttribute('data-tab');
        const isCurrentlyActive = btn.classList.contains('active');

        if (isCurrentlyActive) {
          // Clicking the currently active tab toggles collapse / expand
          this.toggleSettingsPanel();
        } else {
          // Switching section: activate new tab and automatically expand if collapsed!
          this.switchSettingsTab(targetTabId);
          this.expandSettingsPanel();
        }
      });
    });

    // Multilingual Sub-Tabs
    this.bindLanguageTabs('desc-lang-tabs', 'desc-lang-pane');
    this.bindLanguageTabs('contact-lang-tabs', 'contact-lang-pane');
    this.bindLanguageTabs('impressum-lang-tabs', 'impressum-lang-pane');
    this.bindLanguageTabs('privacy-lang-tabs', 'privacy-lang-pane');

    // Auto-Translations & Text Generators
    if (this.btnTranslateDesc) this.btnTranslateDesc.addEventListener('click', () => this.autoTranslateDesc());
    if (this.btnTranslateContact) this.btnTranslateContact.addEventListener('click', () => this.autoTranslateContact());
    if (this.btnResetContact) this.btnResetContact.addEventListener('click', () => this.resetContactDefaults());
    if (this.btnGenImpressum) this.btnGenImpressum.addEventListener('click', () => this.generateImpressum());
    if (this.btnGenPrivacy) this.btnGenPrivacy.addEventListener('click', () => this.generatePrivacy());

    // Audio Upload & Management
    if (this.dropzoneAudio) {
      this.dropzoneAudio.addEventListener('click', () => this.fileInputAudio.click());
      this.dropzoneAudio.addEventListener('dragover', (e) => { e.preventDefault(); this.dropzoneAudio.classList.add('drag-over'); });
      this.dropzoneAudio.addEventListener('dragleave', () => this.dropzoneAudio.classList.remove('drag-over'));
      this.dropzoneAudio.addEventListener('drop', (e) => {
        e.preventDefault();
        this.dropzoneAudio.classList.remove('drag-over');
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          this.handleAudioFile(e.dataTransfer.files[0]);
        }
      });
    }
    if (this.fileInputAudio) {
      this.fileInputAudio.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          this.handleAudioFile(e.target.files[0]);
        }
      });
    }
    if (this.btnRemoveAudio) {
      this.btnRemoveAudio.addEventListener('click', () => this.removeAudio());
    }

    // Slides Upload & Management
    if (this.btnUploadBulkSlides) {
      this.btnUploadBulkSlides.addEventListener('click', () => this.fileInputBulkSlides.click());
    }
    if (this.fileInputBulkSlides) {
      this.fileInputBulkSlides.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          this.handleBulkSlideFiles(Array.from(e.target.files));
        }
      });
    }
    if (this.dropzoneSlides) {
      this.dropzoneSlides.addEventListener('click', () => this.fileInputBulkSlides.click());
      this.dropzoneSlides.addEventListener('dragover', (e) => { e.preventDefault(); this.dropzoneSlides.classList.add('drag-over'); });
      this.dropzoneSlides.addEventListener('dragleave', () => this.dropzoneSlides.classList.remove('drag-over'));
      this.dropzoneSlides.addEventListener('drop', (e) => {
        e.preventDefault();
        this.dropzoneSlides.classList.remove('drag-over');
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          this.handleBulkSlideFiles(Array.from(e.dataTransfer.files));
        }
      });
    }
    if (this.btnClearAllSlides) {
      this.btnClearAllSlides.addEventListener('click', () => this.clearAllSlides());
    }
    if (this.fileInputSingleSlide) {
      this.fileInputSingleSlide.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0 && this.pendingSingleSlideIndex) {
          this.handleSingleSlideFile(e.target.files[0], this.pendingSingleSlideIndex);
        }
      });
    }

    // Contact Form Toggle
    if (this.editorContactEnable) {
      this.editorContactEnable.addEventListener('change', () => {
        if (this.contactConfigFields) {
          this.contactConfigFields.classList.toggle('hidden', !this.editorContactEnable.checked);
        }
      });
    }

    // Password Protection Toggle
    if (this.editorEnablePassword) {
      this.editorEnablePassword.addEventListener('change', () => {
        if (this.passwordGateFields) {
          this.passwordGateFields.classList.toggle('hidden', !this.editorEnablePassword.checked);
        }
      });
    }

    // Publishing Actions
    if (this.btnTestConn) this.btnTestConn.addEventListener('click', () => this.testPublishConnection());
    if (this.btnSanityCheck) this.btnSanityCheck.addEventListener('click', () => this.runPublishSanityCheck());
    if (this.btnStartSync) this.btnStartSync.addEventListener('click', () => this.startPublishSync());
    if (this.btnCloseSyncModal) this.btnCloseSyncModal.addEventListener('click', () => this.closeSyncModal());
    if (this.btnFinishSync) this.btnFinishSync.addEventListener('click', () => this.closeSyncModal());
    if (this.btnCancelSync) this.btnCancelSync.addEventListener('click', () => this.cancelPublishSync());

    // Track Form Changes
    const inputs = document.querySelectorAll('#screen-talk-editor input, #screen-talk-editor select, #screen-talk-editor textarea');
    inputs.forEach(input => {
      input.addEventListener('input', () => this.setSavingStatus('Unsaved changes'));
      input.addEventListener('change', () => this.setSavingStatus('Unsaved changes'));
    });
  }

  bindLanguageTabs(barId, paneClass) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    bar.querySelectorAll('.lang-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const lang = btn.getAttribute('data-lang');
        bar.querySelectorAll('.lang-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const container = bar.closest('.form-group') || bar.closest('.lang-tabs-container').parentElement;
        container.querySelectorAll(`.${paneClass}`).forEach(pane => {
          pane.classList.toggle('hidden', pane.id !== `${paneClass.replace('-pane', '')}-pane-${lang}`);
        });
      });
    });
  }

  showScreen(screen) {
    if (screen === 'editor') {
      this.screenList.classList.add('hidden');
      this.screenEditor.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      this.screenEditor.classList.add('hidden');
      this.screenList.classList.remove('hidden');
      this.currentSlug = null;
      this.currentTalk = null;
      this.loadTalks();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  switchTab(tabId) {
    this.switchSettingsTab(tabId);
  }

  switchSettingsTab(targetTabId) {
    document.querySelectorAll('.settings-tab-btn').forEach(b => {
      const isTarget = b.getAttribute('data-tab') === targetTabId;
      b.classList.toggle('active', isTarget);
      this._updateTabIndicator(b, isTarget, !this.isSettingsPanelCollapsed);
    });

    document.querySelectorAll('.settings-tab-pane').forEach(pane => {
      pane.classList.toggle('hidden', pane.id !== targetTabId);
    });
  }

  toggleSettingsPanel() {
    if (this.isSettingsPanelCollapsed) {
      this.expandSettingsPanel();
    } else {
      this.collapseSettingsPanel();
    }
  }

  collapseSettingsPanel() {
    this.isSettingsPanelCollapsed = true;
    if (this.archiveSettingsCard) {
      this.archiveSettingsCard.classList.add('collapsed');
    }
    if (this.settingsTabsBar) {
      this.settingsTabsBar.classList.add('panel-collapsed');
    }
    this._updateAllTabIndicators();
  }

  expandSettingsPanel() {
    this.isSettingsPanelCollapsed = false;
    if (this.archiveSettingsCard) {
      this.archiveSettingsCard.classList.remove('collapsed');
    }
    if (this.settingsTabsBar) {
      this.settingsTabsBar.classList.remove('panel-collapsed');
    }
    this._updateAllTabIndicators();
  }

  _updateAllTabIndicators() {
    document.querySelectorAll('.settings-tab-btn').forEach(btn => {
      const isActive = btn.classList.contains('active');
      this._updateTabIndicator(btn, isActive, !this.isSettingsPanelCollapsed);
    });
  }

  _updateTabIndicator(btn, isActive, isExpanded) {
    const icon = btn.querySelector('.tab-indicator-icon');
    if (!icon) return;

    if (isActive && isExpanded) {
      // Active & Expanded: Chevron points UP (click to collapse)
      icon.innerHTML = '<polyline points="18 15 12 9 6 15"></polyline>';
      icon.classList.remove('indicator-down');
      icon.classList.add('indicator-up');
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('title', 'Active section — Click to collapse settings panel');
    } else {
      // Inactive OR Collapsed: Chevron points DOWN (click to open / expand)
      icon.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
      icon.classList.remove('indicator-up');
      icon.classList.add('indicator-down');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('title', `Switch to ${btn.querySelector('span')?.textContent || 'this'} section and expand`);
    }
  }

  setSavingStatus(text) {
    if (this.footerSaveStatus) {
      this.footerSaveStatus.textContent = text;
      if (text === 'Unsaved changes') {
        this.footerSaveStatus.style.color = 'var(--primary)';
        this.footerSaveStatus.style.fontWeight = '600';
      } else {
        this.footerSaveStatus.style.color = 'var(--text-muted)';
        this.footerSaveStatus.style.fontWeight = 'normal';
      }
    }
  }

  async _fetchJson(url, options = {}) {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      return { ok: res.ok, status: res.status, data };
    }
    const text = await res.text();
    return { ok: res.ok, status: res.status, data: { error: text } };
  }

  // ==========================================================================
  // SCREEN 1: TALKS LIST
  // ==========================================================================

  async loadTalks() {
    try {
      const { ok, data } = await this._fetchJson('/api/list-talks');
      if (ok && data && data.success) {
        this.talks = data.talks || [];
        this.renderTalksList();
      } else {
        // Fallback to sites list if list-talks not available
        const fallback = await this._fetchJson('/api/list-existing-sites');
        const allSites = (fallback.ok && fallback.data && fallback.data.sites) || [];
        this.talks = allSites.filter(s => s.talkCount === 1);
        this.renderTalksList();
      }
    } catch (err) {
      console.error('Error loading talks:', err);
    }
  }

  handleSearch() {
    const q = (this.inputSearch.value || '').trim().toLowerCase();
    this.searchQuery = q;
    if (q) {
      this.searchClearBtn.classList.remove('hidden');
    } else {
      this.searchClearBtn.classList.add('hidden');
    }
    this.renderTalksList();
  }

  renderTalksList() {
    let filtered = this.talks;
    if (this.searchQuery) {
      filtered = filtered.filter(t => {
        const title = (t.title || '').toLowerCase();
        const speaker = (t.speaker || '').toLowerCase();
        const eventName = (t.eventName || '').toLowerCase();
        const slug = (t.slug || '').toLowerCase();
        return title.includes(this.searchQuery) || speaker.includes(this.searchQuery) || eventName.includes(this.searchQuery) || slug.includes(this.searchQuery);
      });
    }

    // Update Stats
    if (this.statTotalTalks) this.statTotalTalks.textContent = this.talks.length;
    let totalSlides = 0;
    this.talks.forEach(t => { totalSlides += (t.slideCount || 20); });
    if (this.statTotalSlides) this.statTotalSlides.textContent = totalSlides;
    if (this.talksCountPill) this.talksCountPill.textContent = `${filtered.length} talk${filtered.length === 1 ? '' : 's'}`;

    if (!filtered || filtered.length === 0) {
      this.talksGrid.innerHTML = '';
      this.emptyState.classList.remove('hidden');
      return;
    }

    this.emptyState.classList.add('hidden');
    this.talksGrid.innerHTML = filtered.map(t => {
      const slug = t.slug || t.talkSlug;
      const speaker = t.speaker || 'Speaker';
      const title = t.title || 'Presentation Title';
      const eventName = t.eventName || 'PechaKucha';
      const dateStr = t.date || '';
      const thumb = t.thumbnail ? `/talks/${slug}/${t.thumbnail}` : '';
      const theme = t.theme || 'standard';
      const color = t.colorScheme || 'red';
      const audioBadge = t.hasAudio ? '<span class="badge" style="background: rgba(0,214,143,0.15); color: #00d68f; border: 1px solid rgba(0,214,143,0.3); font-size: 11px; padding: 2px 8px; border-radius: 12px;">🎙️ Audio OK</span>'
                                    : '<span class="badge" style="background: rgba(255,176,0,0.15); color: #ffb000; border: 1px solid rgba(255,176,0,0.3); font-size: 11px; padding: 2px 8px; border-radius: 12px;">⏱️ Timer (20s)</span>';

      return `
        <div class="talk-card-item" data-slug="${slug}">
          <div>
            <div class="talk-thumb-preview">
              ${thumb ? `<img src="${thumb}" alt="${title}" onerror="this.onerror=null;this.parentElement.innerHTML='<div class=\\'talk-thumb-fallback\\'>🎙️</div>';">` : `<div class="talk-thumb-fallback">🎙️</div>`}
              <div style="position: absolute; top: 10px; right: 10px;">${audioBadge}</div>
            </div>

            <div style="margin-bottom: 12px;">
              <h3 style="margin: 0 0 4px 0; font-size: 17px; font-weight: 700; line-height: 1.3;">${title}</h3>
              <div style="font-size: 14px; color: var(--primary); font-weight: 600;">${speaker}</div>
              <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
                ${eventName}${dateStr ? ` &bull; ${dateStr}` : ''}
              </div>
            </div>

            <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px;">
              <span style="font-size: 11px; padding: 2px 8px; background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle); border-radius: 6px; color: var(--text-secondary);">
                🎨 ${theme} &bull; ${color}
              </span>
              <span style="font-size: 11px; padding: 2px 8px; background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle); border-radius: 6px; color: var(--text-secondary);">
                ${t.slideCount || 20} slides (20×20)
              </span>
              ${t.sizeFormatted ? `<span style="font-size: 11px; padding: 2px 8px; background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle); border-radius: 6px; color: var(--text-secondary);">${t.sizeFormatted}</span>` : ''}
            </div>
          </div>

          <div style="display: flex; gap: 10px; justify-content: space-between; align-items: center; padding-top: 14px; border-top: 1px solid var(--border-subtle);">
            <a href="/talks/${slug}/index.html" target="_blank" class="btn btn-secondary btn-sm" style="text-decoration: none;">
              <span>🚀 Launch ↗</span>
            </a>
            <button type="button" class="btn btn-primary btn-sm btn-open-talk-editor" data-slug="${slug}">
              <span>⚙️ Manage &amp; Publish</span>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Bind Edit Buttons
    this.talksGrid.querySelectorAll('.btn-open-talk-editor').forEach(btn => {
      btn.addEventListener('click', () => {
        const slug = btn.getAttribute('data-slug');
        this.openTalkEditor(slug);
      });
    });
  }

  // ==========================================================================
  // CREATE TALK MODAL
  // ==========================================================================

  openCreateModal() {
    this.createTalkSlug.value = '';
    this.createTalkSpeaker.value = '';
    this.createTalkTitle.value = '';
    this.createTalkSource.value = 'empty';
    this.modalCreateTalk.classList.remove('hidden');
  }

  closeCreateModal() {
    this.modalCreateTalk.classList.add('hidden');
  }

  async submitCreateTalk() {
    const slug = (this.createTalkSlug.value || '').trim();
    const speaker = (this.createTalkSpeaker.value || '').trim();
    const title = (this.createTalkTitle.value || '').trim();
    const source = this.createTalkSource.value || 'empty';

    if (!slug) {
      alert('Please enter a valid directory slug.');
      this.createTalkSlug.focus();
      return;
    }

    try {
      this.btnConfirmCreate.disabled = true;
      this.btnConfirmCreate.textContent = 'Creating...';

      const { ok, data } = await this._fetchJson('/api/create-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          speaker: speaker || 'Speaker Name',
          title: title || 'Presentation Title',
          source
        })
      });

      if (!ok || !data.success) {
        throw new Error(data.error || 'Failed to create talk site.');
      }

      this.closeCreateModal();
      await this.loadTalks();
      this.openTalkEditor(data.slug || slug);
    } catch (e) {
      alert(`Error creating talk site: ${e.message}`);
    } finally {
      this.btnConfirmCreate.disabled = false;
      this.btnConfirmCreate.textContent = 'Create Talk Site';
    }
  }

  // ==========================================================================
  // SCREEN 2: TALK EDITOR WORKSPACE
  // ==========================================================================

  async openTalkEditor(slug) {
    try {
      this.setSavingStatus(`Loading ${slug}...`);
      const { ok, data } = await this._fetchJson(`/api/get-talk-detail?slug=${encodeURIComponent(slug)}`);
      if (!ok || !data.success || !data.talk) {
        throw new Error(data.error || 'Failed to load talk details.');
      }

      this.currentSlug = slug;
      this.currentTalk = data.talk;
      this.populateEditor(data);
      this.showScreen('editor');
      this.setSavingStatus('All changes saved');
    } catch (e) {
      alert(`Error opening talk editor: ${e.message}`);
    }
  }

  populateEditor(detail) {
    const t = detail.talk;
    const events = t.events || [];
    const firstTalk = (events[0] && events[0].talks) ? events[0].talks[0] : {};

    // Header Links
    if (this.talkSlugBadge) this.talkSlugBadge.textContent = this.currentSlug;
    if (this.btnLiveLaunchTop) this.btnLiveLaunchTop.href = `/talks/${this.currentSlug}/index.html`;
    if (this.btnFooterPreview) this.btnFooterPreview.href = `/talks/${this.currentSlug}/index.html`;

    // 1. Talk & Identity
    this.editorSiteName.value = t.siteName || '';
    this.editorTalkTitle.value = firstTalk.title || t.archiveTitle || '';
    this.editorTalkSpeaker.value = firstTalk.speaker || '';
    this.editorTalkEvent.value = firstTalk.eventTitle || (events[0] ? events[0].title : '') || '';
    this.editorTalkDate.value = firstTalk.date || (events[0] ? events[0].date : '') || '';
    this.editorTalkLink.value = firstTalk.link || '';
    this.editorTalkDelay.value = firstTalk.delayMs || 0;
    this.editorShowMissingAudio.checked = t.showMissingAudioIndicator !== false;

    // Multilingual description
    const desc = firstTalk.description || t.archiveDescription || {};
    if (typeof desc === 'object') {
      this.editorDescEn.value = desc.en || '';
      this.editorDescDe.value = desc.de || '';
      this.editorDescFr.value = desc.fr || '';
      this.editorDescEs.value = desc.es || '';
    } else {
      this.editorDescEn.value = desc || '';
      this.editorDescDe.value = '';
      this.editorDescFr.value = '';
      this.editorDescEs.value = '';
    }

    // Audio preview & Status
    this.updateAudioState(detail.hasAudio, firstTalk.audio, this.currentSlug);

    // 20 Slide Previews
    this.renderSlideSlots(detail.existingSlides || [], this.currentSlug);

    // 2. UX Settings (Parity with manager.html)
    const themeStyle = t.theme || 'standard';
    const colorScheme = t.colorScheme || 'red';
    const themeMode = t.themeMode || 'dark';

    const styleRadio = document.querySelector(`input[name="editor-theme-style"][value="${themeStyle}"]`);
    if (styleRadio) styleRadio.checked = true;

    const colorRadio = document.querySelector(`input[name="editor-color-scheme"][value="${colorScheme}"]`);
    if (colorRadio) colorRadio.checked = true;

    if (this.editorThemeMode) this.editorThemeMode.value = themeMode;

    const enabledLangs = t.languages || ['en', 'de', 'fr', 'es'];
    document.querySelectorAll('.editor-lang-check').forEach(cb => {
      cb.checked = enabledLangs.includes(cb.value);
    });

    const defaultLang = t.defaultLanguage || 'en';
    const defLangRadio = document.querySelector(`input[name="editor-default-lang"][value="${defaultLang}"]`);
    if (defLangRadio) defLangRadio.checked = true;

    // 3. Contact Settings
    const contact = t.contact || {};
    this.editorContactEnable.checked = contact.enabled !== false;
    if (this.contactConfigFields) {
      this.contactConfigFields.classList.toggle('hidden', !this.editorContactEnable.checked);
    }
    this.editorContactEndpoint.value = contact.endpoint || '';
    this.editorContactMethod.value = contact.method || 'POST';
    this.editorContactHeaders.value = typeof contact.headers === 'string' ? contact.headers : JSON.stringify(contact.headers || {}, null, 2);

    const fields = contact.fields || {
      name: { enabled: true, required: true },
      email: { enabled: true, required: true },
      phone: { enabled: true, required: false },
      topic: { enabled: true, required: true },
      subject: { enabled: true, required: true },
      message: { enabled: true, required: true }
    };

    ['name', 'email', 'phone', 'topic', 'subject', 'message'].forEach(f => {
      const enableEl = document.getElementById(`contact-field-${f}-enable`);
      const reqEl = document.getElementById(`contact-field-${f}-required`);
      if (enableEl) enableEl.checked = fields[f] ? fields[f].enabled !== false : true;
      if (reqEl) reqEl.checked = fields[f] ? !!fields[f].required : false;
    });

    const cTexts = contact.texts || {};
    ['en', 'de', 'fr', 'es'].forEach(l => {
      const txt = cTexts[l] || {};
      const titleEl = document.getElementById(`editor-contact-title-${l}`);
      const submitEl = document.getElementById(`editor-contact-submit-${l}`);
      const descEl = document.getElementById(`editor-contact-desc-${l}`);
      const topicsEl = document.getElementById(`editor-contact-topics-${l}`);
      const sTitleEl = document.getElementById(`editor-contact-success-title-${l}`);
      const sMsgEl = document.getElementById(`editor-contact-success-msg-${l}`);
      const sBtnEl = document.getElementById(`editor-contact-send-another-${l}`);

      if (titleEl && txt.title) titleEl.value = txt.title;
      if (submitEl && txt.submitButton) submitEl.value = txt.submitButton;
      if (descEl && txt.description) descEl.value = txt.description;
      if (topicsEl && txt.topics) topicsEl.value = txt.topics;
      if (sTitleEl && txt.successTitle) sTitleEl.value = txt.successTitle;
      if (sMsgEl && txt.successMessage) sMsgEl.value = txt.successMessage;
      if (sBtnEl && txt.sendAnotherButton) sBtnEl.value = txt.sendAnotherButton;
    });

    // 4. Site Settings (Search, Password, Content Protection, Impressum, Privacy)
    this.editorHideFromSearch.checked = !!t.hideFromSearchEngines;
    const pwd = t.passwordProtection || {};
    this.editorEnablePassword.checked = !!pwd.enabled;
    if (this.passwordGateFields) {
      this.passwordGateFields.classList.toggle('hidden', !this.editorEnablePassword.checked);
    }
    this.editorPasswordPin.value = '';
    this.editorPasswordHint.value = pwd.passwordHint || '';

    const prot = t.contentProtection || {};
    this.editorEnableProtection.checked = prot.enabled !== false;
    this.editorProtCanvas.checked = prot.canvasRendering !== false;
    this.editorProtBlob.checked = prot.blobAudioStreaming !== false;
    this.editorProtContextmenu.checked = prot.preventContextMenu !== false;

    // Impressum
    const imp = t.impressum || {};
    this.editorImpressumEnable.checked = imp.enabled !== false;
    this.editorImpressumName.value = imp.name || '';
    this.editorImpressumOrg.value = imp.organization || '';
    this.editorImpressumAddress.value = imp.address || '';
    this.editorImpressumEmail.value = imp.email || '';
    this.editorImpressumPhone.value = imp.phone || '';
    this.editorImpressumWeb.value = imp.website || '';

    const impTexts = imp.texts || {};
    this.editorImpressumEn.value = impTexts.en || '';
    this.editorImpressumDe.value = impTexts.de || '';
    this.editorImpressumFr.value = impTexts.fr || '';
    this.editorImpressumEs.value = impTexts.es || '';

    // Privacy
    const priv = t.privacy || {};
    this.editorPrivacyEnable.checked = priv.enabled !== false;
    const privTexts = priv.texts || {};
    this.editorPrivacyEn.value = privTexts.en || '';
    this.editorPrivacyDe.value = privTexts.de || '';
    this.editorPrivacyFr.value = privTexts.fr || '';
    this.editorPrivacyEs.value = privTexts.es || '';

    // 5. Publish Settings
    const pub = t.publish || {};
    if (this.publishProtocol) this.publishProtocol.value = pub.protocol || 'sftp';
    if (this.publishHost) this.publishHost.value = pub.host || '';
    if (this.publishPort) this.publishPort.value = pub.port || 22;
    if (this.publishUser) this.publishUser.value = pub.username || '';
    if (this.publishPassword) this.publishPassword.value = '';
    if (this.publishRemoteDir) this.publishRemoteDir.value = pub.remoteDir || `/var/www/talks/${this.currentSlug}/`;

    const modeRadio = document.querySelector(`input[name="editor-publish-mode"][value="${pub.mode || 'incremental'}"]`);
    if (modeRadio) modeRadio.checked = true;

    const scope = pub.scope || { app: true, data: true, media: true };
    if (this.publishScopeApp) this.publishScopeApp.checked = scope.app !== false;
    if (this.publishScopeData) this.publishScopeData.checked = scope.data !== false;
    if (this.publishScopeMedia) this.publishScopeMedia.checked = scope.media !== false;
    if (this.publishDryRun) this.publishDryRun.checked = !!pub.dryRun;
  }

  updateAudioState(hasAudio, audioRelPath, slug) {
    if (hasAudio) {
      this.editorAudioStatusPill.textContent = '🎙️ Audio Recording OK';
      this.editorAudioStatusPill.className = 'badge-status badge-success';
      this.editorAudioStatusPill.style.background = 'rgba(0,214,143,0.2)';
      this.editorAudioStatusPill.style.color = '#00d68f';
      if (this.btnRemoveAudio) this.btnRemoveAudio.classList.remove('hidden');
      if (this.audioPreviewWrapper && this.audioPreviewEl) {
        this.audioPreviewEl.src = `/talks/${slug}/${audioRelPath || 'media/' + slug + '/01/recording.mp3'}?t=${Date.now()}`;
        this.audioPreviewWrapper.classList.remove('hidden');
      }
    } else {
      this.editorAudioStatusPill.textContent = '⏱️ Auto-Timer Mode (No recording)';
      this.editorAudioStatusPill.className = 'badge-status badge-warning';
      this.editorAudioStatusPill.style.background = 'rgba(255,176,0,0.2)';
      this.editorAudioStatusPill.style.color = '#ffb000';
      if (this.btnRemoveAudio) this.btnRemoveAudio.classList.add('hidden');
      if (this.audioPreviewWrapper) this.audioPreviewWrapper.classList.add('hidden');
      if (this.audioPreviewEl) this.audioPreviewEl.src = '';
    }
  }

  renderSlideSlots(existingSlides, slug) {
    if (!this.editorSlidesGrid) return;

    const mapByNum = {};
    (existingSlides || []).forEach(s => {
      if (!s) return;
      if (s.exists === false) return;
      const pathStr = typeof s === 'string' ? s : (s.path || s.filename || s.name || '');
      const filename = pathStr.split('/').pop() || '';
      // Support: "01.png", "1.jpg", "slide_01.png", "media/.../01.jpeg"
      const m = filename.match(/^0?(\d{1,2})\./) || filename.match(/(?:^|_|slide_?)(\d{1,2})\./i);
      if (m) {
        const num = parseInt(m[1], 10);
        if (num >= 1 && num <= 20) {
          const relPath = typeof s === 'string' ? s : (s.path || `media/${slug}/01/${filename}`);
          mapByNum[num] = {
            path: relPath,
            filename: filename,
            name: filename
          };
        }
      }
    });

    const totalUploaded = Object.keys(mapByNum).length;
    if (this.slideCountBadge) this.slideCountBadge.textContent = totalUploaded;

    let html = '';
    for (let i = 1; i <= 20; i++) {
      const slide = mapByNum[i];
      const timeSec = (i - 1) * 20;
      const mm = String(Math.floor(timeSec / 60)).padStart(2, '0');
      const ss = String(timeSec % 60).padStart(2, '0');
      const timeLabel = `${mm}:${ss}`;

      if (slide) {
        const cleanPath = slide.path.startsWith('/') ? slide.path.slice(1) : slide.path;
        const src = `/talks/${slug}/${cleanPath}?t=${Date.now()}`;
        html += `
          <div class="slide-slot-card" data-index="${i}">
            <div class="slide-slot-thumb">
              <img src="${src}" alt="Slide ${i}" onerror="this.onerror=null;this.parentElement.innerHTML='<div class=\\'slide-slot-empty\\'>Slide ${i}</div>';">
            </div>
            <div class="slide-slot-badge">#${i} &bull; ${timeLabel}</div>
            <div class="slide-slot-actions">
              <button type="button" class="btn btn-secondary btn-xs btn-replace-slide" data-index="${i}" title="Replace Slide ${i}">
                <span>Replace</span>
              </button>
              <button type="button" class="btn btn-ghost btn-xs btn-delete-slide" data-index="${i}" title="Delete Slide ${i}" style="color: var(--color-red);">
                <span>✕</span>
              </button>
            </div>
          </div>
        `;
      } else {
        html += `
          <div class="slide-slot-card" data-index="${i}" style="border-style: dashed;">
            <div class="slide-slot-thumb">
              <div class="slide-slot-empty">No image</div>
            </div>
            <div class="slide-slot-badge">#${i} &bull; ${timeLabel}</div>
            <div class="slide-slot-actions">
              <button type="button" class="btn btn-primary btn-xs btn-upload-slide" data-index="${i}" title="Upload Slide ${i}">
                <span>+ Upload</span>
              </button>
            </div>
          </div>
        `;
      }
    }

    this.editorSlidesGrid.innerHTML = html;

    // Bind slot actions
    this.editorSlidesGrid.querySelectorAll('.btn-replace-slide, .btn-upload-slide').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        this.pendingSingleSlideIndex = idx;
        this.fileInputSingleSlide.click();
      });
    });

    this.editorSlidesGrid.querySelectorAll('.btn-delete-slide').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        this.deleteSingleSlide(idx);
      });
    });
  }

  // ==========================================================================
  // MEDIA UPLOAD METHODS
  // ==========================================================================

  readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
    });
  }

  async handleAudioFile(file) {
    if (!this.currentSlug || !file) return;
    try {
      this.setSavingStatus(`Uploading audio ${file.name}...`);
      const base64Data = await this.readFileAsBase64(file);
      const { ok, data } = await this._fetchJson('/api/upload-talk-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: this.currentSlug,
          audioData: base64Data,
          audioFilename: file.name
        })
      });

      if (!ok || !data.success) {
        throw new Error(data.error || 'Failed to upload audio.');
      }

      this.updateAudioState(true, data.audio, this.currentSlug);
      this.setSavingStatus('Audio uploaded & saved successfully');
    } catch (e) {
      alert(`Audio upload failed: ${e.message}`);
      this.setSavingStatus('Error uploading audio');
    }
  }

  async removeAudio() {
    if (!this.currentSlug) return;
    if (!confirm('Are you sure you want to remove the audio recording for this talk? The player will revert to 20-second timer mode.')) {
      return;
    }

    try {
      this.setSavingStatus('Removing audio...');
      const { ok, data } = await this._fetchJson('/api/upload-talk-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: this.currentSlug,
          action: 'delete_audio'
        })
      });

      if (!ok || !data.success) {
        throw new Error(data.error || 'Failed to remove audio.');
      }

      this.updateAudioState(false, '', this.currentSlug);
      this.setSavingStatus('Audio removed');
    } catch (e) {
      alert(`Failed to remove audio: ${e.message}`);
    }
  }

  async handleBulkSlideFiles(files) {
    if (!this.currentSlug || !files || files.length === 0) return;

    try {
      this.setSavingStatus(`Encoding and uploading ${files.length} slides...`);
      // Natural sort by filename
      files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

      const slidesPayload = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const dataB64 = await this.readFileAsBase64(file);
        slidesPayload.push({
          index: i + 1,
          filename: file.name,
          data: dataB64
        });
      }

      const { ok, data } = await this._fetchJson('/api/upload-talk-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: this.currentSlug,
          slides: slidesPayload
        })
      });

      if (!ok || !data.success) {
        throw new Error(data.error || 'Failed to upload slides.');
      }

      if (data.detail && data.detail.existingSlides) {
        this.renderSlideSlots(data.detail.existingSlides, this.currentSlug);
      } else {
        await this.reloadCurrentTalkDetails();
      }

      this.setSavingStatus(`Uploaded ${files.length} slides successfully`);
    } catch (e) {
      alert(`Bulk slide upload failed: ${e.message}`);
      this.setSavingStatus('Error uploading slides');
    }
  }

  async handleSingleSlideFile(file, index) {
    if (!this.currentSlug || !file || !index) return;
    try {
      this.setSavingStatus(`Uploading Slide #${index}...`);
      const base64Data = await this.readFileAsBase64(file);
      const { ok, data } = await this._fetchJson('/api/upload-talk-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: this.currentSlug,
          slideIndex: index,
          slideFilename: file.name,
          slideData: base64Data
        })
      });

      if (!ok || !data.success) {
        throw new Error(data.error || `Failed to upload Slide #${index}.`);
      }

      if (data.detail && data.detail.existingSlides) {
        this.renderSlideSlots(data.detail.existingSlides, this.currentSlug);
      } else {
        await this.reloadCurrentTalkDetails();
      }

      this.setSavingStatus(`Slide #${index} updated successfully`);
    } catch (e) {
      alert(`Slide upload failed: ${e.message}`);
      this.setSavingStatus('Error uploading slide');
    } finally {
      this.pendingSingleSlideIndex = null;
      this.fileInputSingleSlide.value = '';
    }
  }

  async deleteSingleSlide(index) {
    if (!this.currentSlug || !index) return;
    if (!confirm(`Delete Slide #${index}?`)) return;

    try {
      this.setSavingStatus(`Deleting Slide #${index}...`);
      const { ok, data } = await this._fetchJson('/api/upload-talk-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: this.currentSlug,
          action: 'delete_slide',
          slideIndex: index
        })
      });

      if (!ok || !data.success) {
        throw new Error(data.error || `Failed to delete Slide #${index}.`);
      }

      if (data.detail && data.detail.existingSlides) {
        this.renderSlideSlots(data.detail.existingSlides, this.currentSlug);
      } else {
        await this.reloadCurrentTalkDetails();
      }

      this.setSavingStatus(`Slide #${index} deleted`);
    } catch (e) {
      alert(`Failed to delete slide: ${e.message}`);
    }
  }

  async clearAllSlides() {
    if (!this.currentSlug) return;
    if (!confirm('Are you sure you want to remove ALL slides from this talk?')) return;

    try {
      this.setSavingStatus('Clearing all slides...');
      const { ok, data } = await this._fetchJson('/api/upload-talk-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: this.currentSlug,
          action: 'clear_slides'
        })
      });

      if (!ok || !data.success) {
        throw new Error(data.error || 'Failed to clear slides.');
      }

      this.renderSlideSlots([], this.currentSlug);
      this.setSavingStatus('All slides cleared');
    } catch (e) {
      alert(`Failed to clear slides: ${e.message}`);
    }
  }

  async reloadCurrentTalkDetails() {
    if (!this.currentSlug) return;
    const { ok, data } = await this._fetchJson(`/api/get-talk-detail?slug=${encodeURIComponent(this.currentSlug)}`);
    if (ok && data && data.success) {
      this.populateEditor(data);
    }
  }

  // ==========================================================================
  // SAVE FUNCTIONALITY
  // ==========================================================================

  async saveCurrentTalk() {
    if (!this.currentSlug || this.isSaving) return;

    try {
      this.isSaving = true;
      this.setSavingStatus('Saving changes...');

      // Gather Languages
      const langs = [];
      document.querySelectorAll('.editor-lang-check:checked').forEach(cb => langs.push(cb.value));

      const defLangRadio = document.querySelector('input[name="editor-default-lang"]:checked');
      const defaultLanguage = defLangRadio ? defLangRadio.value : 'en';

      // Theme
      const styleRadio = document.querySelector('input[name="editor-theme-style"]:checked');
      const colorRadio = document.querySelector('input[name="editor-color-scheme"]:checked');

      // Contact Form Texts
      const contactTexts = {};
      ['en', 'de', 'fr', 'es'].forEach(l => {
        contactTexts[l] = {
          title: (document.getElementById(`editor-contact-title-${l}`) || {}).value || '',
          submitButton: (document.getElementById(`editor-contact-submit-${l}`) || {}).value || '',
          description: (document.getElementById(`editor-contact-desc-${l}`) || {}).value || '',
          topics: (document.getElementById(`editor-contact-topics-${l}`) || {}).value || '',
          successTitle: (document.getElementById(`editor-contact-success-title-${l}`) || {}).value || '',
          successMessage: (document.getElementById(`editor-contact-success-msg-${l}`) || {}).value || '',
          sendAnotherButton: (document.getElementById(`editor-contact-send-another-${l}`) || {}).value || ''
        };
      });

      // Impressum Texts
      const impressumTexts = {
        en: (this.editorImpressumEn || {}).value || '',
        de: (this.editorImpressumDe || {}).value || '',
        fr: (this.editorImpressumFr || {}).value || '',
        es: (this.editorImpressumEs || {}).value || ''
      };

      // Privacy Texts
      const privacyTexts = {
        en: (this.editorPrivacyEn || {}).value || '',
        de: (this.editorPrivacyDe || {}).value || '',
        fr: (this.editorPrivacyFr || {}).value || '',
        es: (this.editorPrivacyEs || {}).value || ''
      };

      // Contact headers JSON parsing
      let contactHeaders = {};
      try {
        contactHeaders = JSON.parse(this.editorContactHeaders.value || '{}');
      } catch (e) {
        contactHeaders = this.editorContactHeaders.value || '';
      }

      const publishModeRadio = document.querySelector('input[name="editor-publish-mode"]:checked');

      const payload = {
        slug: this.currentSlug,
        siteName: this.editorSiteName.value.trim(),
        archiveTitle: this.editorTalkTitle.value.trim(),
        theme: styleRadio ? styleRadio.value : 'standard',
        colorScheme: colorRadio ? colorRadio.value : 'red',
        themeMode: this.editorThemeMode ? this.editorThemeMode.value : 'dark',
        languages: langs.length > 0 ? langs : ['en'],
        defaultLanguage: defaultLanguage,
        showMissingAudioIndicator: this.editorShowMissingAudio ? this.editorShowMissingAudio.checked : true,
        hideFromSearchEngines: this.editorHideFromSearch ? this.editorHideFromSearch.checked : false,
        
        talk: {
          title: this.editorTalkTitle.value.trim(),
          speaker: this.editorTalkSpeaker.value.trim(),
          eventTitle: this.editorTalkEvent.value.trim(),
          date: this.editorTalkDate.value.trim(),
          link: this.editorTalkLink.value.trim(),
          delayMs: parseInt(this.editorTalkDelay.value, 10) || 0,
          description: {
            en: (this.editorDescEn || {}).value || '',
            de: (this.editorDescDe || {}).value || '',
            fr: (this.editorDescFr || {}).value || '',
            es: (this.editorDescEs || {}).value || ''
          }
        },

        contentProtection: {
          enabled: this.editorEnableProtection ? this.editorEnableProtection.checked : false,
          canvasRendering: this.editorProtCanvas ? this.editorProtCanvas.checked : true,
          blobAudioStreaming: this.editorProtBlob ? this.editorProtBlob.checked : true,
          preventContextMenu: this.editorProtContextmenu ? this.editorProtContextmenu.checked : true
        },

        passwordProtection: {
          enabled: this.editorEnablePassword ? this.editorEnablePassword.checked : false,
          password: this.editorPasswordPin ? this.editorPasswordPin.value : '',
          passwordHint: this.editorPasswordHint ? this.editorPasswordHint.value.trim() : ''
        },

        contact: {
          enabled: this.editorContactEnable ? this.editorContactEnable.checked : false,
          endpoint: this.editorContactEndpoint ? this.editorContactEndpoint.value.trim() : '',
          method: this.editorContactMethod ? this.editorContactMethod.value : 'POST',
          headers: contactHeaders,
          fields: {
            name: { enabled: document.getElementById('contact-field-name-enable').checked, required: document.getElementById('contact-field-name-required').checked },
            email: { enabled: document.getElementById('contact-field-email-enable').checked, required: document.getElementById('contact-field-email-required').checked },
            phone: { enabled: document.getElementById('contact-field-phone-enable').checked, required: document.getElementById('contact-field-phone-required').checked },
            topic: { enabled: document.getElementById('contact-field-topic-enable').checked, required: document.getElementById('contact-field-topic-required').checked },
            subject: { enabled: document.getElementById('contact-field-subject-enable').checked, required: document.getElementById('contact-field-subject-required').checked },
            message: { enabled: document.getElementById('contact-field-message-enable').checked, required: document.getElementById('contact-field-message-required').checked }
          },
          texts: contactTexts
        },

        impressum: {
          enabled: this.editorImpressumEnable ? this.editorImpressumEnable.checked : true,
          name: this.editorImpressumName.value.trim(),
          organization: this.editorImpressumOrg.value.trim(),
          address: this.editorImpressumAddress.value.trim(),
          email: this.editorImpressumEmail.value.trim(),
          phone: this.editorImpressumPhone.value.trim(),
          website: this.editorImpressumWeb.value.trim(),
          texts: impressumTexts
        },

        privacy: {
          enabled: this.editorPrivacyEnable ? this.editorPrivacyEnable.checked : true,
          texts: privacyTexts
        },

        publish: {
          protocol: this.publishProtocol ? this.publishProtocol.value : 'sftp',
          host: this.publishHost ? this.publishHost.value.trim() : '',
          port: parseInt(this.publishPort.value, 10) || 22,
          username: this.publishUser ? this.publishUser.value.trim() : '',
          password: this.publishPassword ? this.publishPassword.value : '',
          remoteDir: this.publishRemoteDir ? this.publishRemoteDir.value.trim() : '',
          mode: publishModeRadio ? publishModeRadio.value : 'incremental',
          scope: {
            app: this.publishScopeApp ? this.publishScopeApp.checked : true,
            data: this.publishScopeData ? this.publishScopeData.checked : true,
            media: this.publishScopeMedia ? this.publishScopeMedia.checked : true
          },
          dryRun: this.publishDryRun ? this.publishDryRun.checked : false
        }
      };

      const { ok, data } = await this._fetchJson('/api/save-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!ok || !data.success) {
        throw new Error(data.error || 'Failed to save talk.');
      }

      this.setSavingStatus('All changes saved');
    } catch (e) {
      alert(`Error saving talk: ${e.message}`);
      this.setSavingStatus('Error saving changes');
    } finally {
      this.isSaving = false;
    }
  }

  // ==========================================================================
  // AUTO TRANSLATION & GENERATORS
  // ==========================================================================

  async autoTranslateDesc() {
    const srcText = (this.editorDescEn.value || this.editorDescDe.value || '').trim();
    if (!srcText) {
      alert('Please enter a description in English or German first.');
      return;
    }

    try {
      this.btnTranslateDesc.disabled = true;
      this.btnTranslateDesc.innerHTML = '<span>⏳ Translating...</span>';

      const { ok, data } = await this._fetchJson('/api/auto-translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: srcText,
          sourceLang: this.editorDescEn.value.trim() ? 'en' : 'de',
          targetLangs: ['en', 'de', 'fr', 'es']
        })
      });

      if (ok && data.translations) {
        if (data.translations.en && !this.editorDescEn.value.trim()) this.editorDescEn.value = data.translations.en;
        if (data.translations.de && !this.editorDescDe.value.trim()) this.editorDescDe.value = data.translations.de;
        if (data.translations.fr && !this.editorDescFr.value.trim()) this.editorDescFr.value = data.translations.fr;
        if (data.translations.es && !this.editorDescEs.value.trim()) this.editorDescEs.value = data.translations.es;
        this.setSavingStatus('Unsaved changes');
      }
    } catch (e) {
      console.error(e);
    } finally {
      this.btnTranslateDesc.disabled = false;
      this.btnTranslateDesc.innerHTML = '<span>⚡ Auto-Translate / Fill Missing Languages</span>';
    }
  }

  async autoTranslateContact() {
    const enTitle = (document.getElementById('editor-contact-title-en') || {}).value || 'Get in Touch';
    const enDesc = (document.getElementById('editor-contact-desc-en') || {}).value || '';
    const enSubmit = (document.getElementById('editor-contact-submit-en') || {}).value || 'Send Message';
    const enTopics = (document.getElementById('editor-contact-topics-en') || {}).value || '';
    const enSTitle = (document.getElementById('editor-contact-success-title-en') || {}).value || 'Message Sent!';
    const enSMsg = (document.getElementById('editor-contact-success-msg-en') || {}).value || '';
    const enSBtn = (document.getElementById('editor-contact-send-another-en') || {}).value || 'Send Another Message';

    try {
      this.btnTranslateContact.disabled = true;
      this.btnTranslateContact.innerHTML = '<span>⏳ Translating...</span>';

      for (const lang of ['de', 'fr', 'es']) {
        const trTitle = await this._fetchJson('/api/auto-translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: enTitle, sourceLang: 'en', targetLangs: [lang] }) });
        const trDesc = await this._fetchJson('/api/auto-translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: enDesc, sourceLang: 'en', targetLangs: [lang] }) });
        const trSubmit = await this._fetchJson('/api/auto-translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: enSubmit, sourceLang: 'en', targetLangs: [lang] }) });
        const trTopics = await this._fetchJson('/api/auto-translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: enTopics, sourceLang: 'en', targetLangs: [lang] }) });
        const trSTitle = await this._fetchJson('/api/auto-translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: enSTitle, sourceLang: 'en', targetLangs: [lang] }) });
        const trSMsg = await this._fetchJson('/api/auto-translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: enSMsg, sourceLang: 'en', targetLangs: [lang] }) });
        const trSBtn = await this._fetchJson('/api/auto-translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: enSBtn, sourceLang: 'en', targetLangs: [lang] }) });

        const titleEl = document.getElementById(`editor-contact-title-${lang}`);
        const descEl = document.getElementById(`editor-contact-desc-${lang}`);
        const submitEl = document.getElementById(`editor-contact-submit-${lang}`);
        const topicsEl = document.getElementById(`editor-contact-topics-${lang}`);
        const sTitleEl = document.getElementById(`editor-contact-success-title-${lang}`);
        const sMsgEl = document.getElementById(`editor-contact-success-msg-${lang}`);
        const sBtnEl = document.getElementById(`editor-contact-send-another-${lang}`);

        if (titleEl && trTitle.ok && trTitle.data.translations && trTitle.data.translations[lang]) titleEl.value = trTitle.data.translations[lang];
        if (descEl && trDesc.ok && trDesc.data.translations && trDesc.data.translations[lang]) descEl.value = trDesc.data.translations[lang];
        if (submitEl && trSubmit.ok && trSubmit.data.translations && trSubmit.data.translations[lang]) submitEl.value = trSubmit.data.translations[lang];
        if (topicsEl && trTopics.ok && trTopics.data.translations && trTopics.data.translations[lang]) topicsEl.value = trTopics.data.translations[lang];
        if (sTitleEl && trSTitle.ok && trSTitle.data.translations && trSTitle.data.translations[lang]) sTitleEl.value = trSTitle.data.translations[lang];
        if (sMsgEl && trSMsg.ok && trSMsg.data.translations && trSMsg.data.translations[lang]) sMsgEl.value = trSMsg.data.translations[lang];
        if (sBtnEl && trSBtn.ok && trSBtn.data.translations && trSBtn.data.translations[lang]) sBtnEl.value = trSBtn.data.translations[lang];
      }
      this.setSavingStatus('Unsaved changes');
    } catch (e) {
      console.error(e);
    } finally {
      this.btnTranslateContact.disabled = false;
      this.btnTranslateContact.innerHTML = '<span>⚡ Auto-Translate</span>';
    }
  }

  resetContactDefaults() {
    const defaults = {
      en: { title: 'Get in Touch', desc: 'Feel free to send a message or inquiry regarding this presentation.', submit: 'Send Message', topics: 'General Inquiry\nSpeaker Collaboration\nFeedback\nPress', sTitle: 'Message Sent!', sMsg: 'Thank you! Your message has been sent successfully.', sBtn: 'Send Another Message' },
      de: { title: 'Kontaktieren Sie uns', desc: 'Haben Sie Fragen oder Feedback zu dieser Präsentation? Schreiben Sie uns!', submit: 'Nachricht senden', topics: 'Allgemeine Anfrage\nZusammenarbeit\nFeedback\nPresse', sTitle: 'Vielen Dank!', sMsg: 'Ihre Nachricht wurde erfolgreich übermittelt.', sBtn: 'Weitere Nachricht senden' },
      fr: { title: 'Contactez-nous', desc: "N'hésitez pas à nous envoyer un message concernant cette présentation.", submit: 'Envoyer le message', topics: 'Demande générale\nCollaboration\nCommentaires\nPresse', sTitle: 'Message envoyé !', sMsg: 'Merci ! Votre message a été envoyé avec succès.', sBtn: 'Envoyer un autre message' },
      es: { title: 'Contáctenos', desc: 'Envíenos un mensaje o consulta sobre esta presentación.', submit: 'Enviar mensaje', topics: 'Consulta general\nColaboración\nComentarios\nPrensa', sTitle: '¡Mensaje enviado!', sMsg: '¡Gracias! Su mensaje ha sido enviado exitosamente.', sBtn: 'Enviar otro mensaje' }
    };

    ['en', 'de', 'fr', 'es'].forEach(l => {
      const d = defaults[l];
      const titleEl = document.getElementById(`editor-contact-title-${l}`);
      const descEl = document.getElementById(`editor-contact-desc-${l}`);
      const submitEl = document.getElementById(`editor-contact-submit-${l}`);
      const topicsEl = document.getElementById(`editor-contact-topics-${l}`);
      const sTitleEl = document.getElementById(`editor-contact-success-title-${l}`);
      const sMsgEl = document.getElementById(`editor-contact-success-msg-${l}`);
      const sBtnEl = document.getElementById(`editor-contact-send-another-${l}`);

      if (titleEl) titleEl.value = d.title;
      if (descEl) descEl.value = d.desc;
      if (submitEl) submitEl.value = d.submit;
      if (topicsEl) topicsEl.value = d.topics;
      if (sTitleEl) sTitleEl.value = d.sTitle;
      if (sMsgEl) sMsgEl.value = d.sMsg;
      if (sBtnEl) sBtnEl.value = d.sBtn;
    });
    this.setSavingStatus('Unsaved changes');
  }

  generateImpressum() {
    const speaker = (this.editorTalkSpeaker.value || 'Speaker Name').trim();
    const name = (this.editorImpressumName.value || speaker).trim();
    const org = (this.editorImpressumOrg.value || '').trim();
    const email = (this.editorImpressumEmail.value || '').trim();
    const addr = (this.editorImpressumAddress.value || '').trim();
    const phone = (this.editorImpressumPhone.value || '').trim();
    const web = (this.editorImpressumWeb.value || '').trim();

    const infoDe = `${name}${org ? '\n' + org : ''}${addr ? '\n' + addr : ''}\n\nKontakt:\n${email ? 'E-Mail: ' + email + '\n' : ''}${phone ? 'Telefon: ' + phone + '\n' : ''}${web ? 'Web: ' + web + '\n' : ''}`;
    const infoEn = `${name}${org ? '\n' + org : ''}${addr ? '\n' + addr : ''}\n\nContact:\n${email ? 'Email: ' + email + '\n' : ''}${phone ? 'Phone: ' + phone + '\n' : ''}${web ? 'Website: ' + web + '\n' : ''}`;

    this.editorImpressumDe.value = `Impressum (§ 5 DDG)\n\nAngaben gemäß § 5 Digitale-Dienste-Gesetz (DDG):\n\n${infoDe}\nVerantwortlich für den Inhalt nach § 18 Abs. 2 MStV:\n${name}\n\nUrheberrecht:\nDie Präsentationsinhalte und Folien sind urheberrechtlich geschützt.`;
    this.editorImpressumEn.value = `Legal Notice (§ 5 DDG)\n\nInformation pursuant to § 5 DDG:\n\n${infoEn}\nResponsible for content:\n${name}\n\nCopyright Notice:\nAll presentation materials, slides, and audio recordings are protected by copyright.`;
    this.editorImpressumFr.value = `Mentions Légales\n\nInformations conformément au droit applicable:\n\n${infoEn}\nResponsable du contenu:\n${name}\n\nDroits d'auteur:\nTous les éléments de la présentation sont protégés par le droit d'auteur.`;
    this.editorImpressumEs.value = `Aviso Legal\n\nInformación legal:\n\n${infoEn}\nResponsable del contenido:\n${name}\n\nDerechos de autor:\nTodos los materiales de la presentación están protegidos por derechos de autor.`;

    this.setSavingStatus('Unsaved changes');
  }

  generatePrivacy() {
    this.editorPrivacyEn.value = `Privacy Policy (GDPR / DSGVO)\n\n1. General Information\nWe value your privacy. This single-talk presentation website is designed with data privacy in mind.\n\n2. Data Processing & Cookies\nThis presentation site does not use tracking cookies, analytics services, or third-party profiling trackers.\n\n3. Contact Form\nIf you submit an inquiry through our contact form, your provided contact details are transmitted solely to process your request.\n\n4. Your Rights\nYou have the right to access, rectify, or erase personal data at any time.`;
    this.editorPrivacyDe.value = `Datenschutzerklärung (DSGVO)\n\n1. Datenschutz auf einen Blick\nDer Schutz Ihrer persönlichen Daten ist uns ein wichtiges Anliegen. Diese Präsentationsseite arbeitet datensparsam.\n\n2. Datenerfassung & Cookies\nDiese Seite setzt keine Tracking-Cookies ein und nutzt keine externen Analysedienste.\n\n3. Kontaktformular\nWenn Sie uns über das Kontaktformular Anfragen zukommen lassen, werden Ihre Angaben ausschließlich zur Bearbeitung der Anfrage genutzt.\n\n4. Ihre Rechte\nSie haben jederzeit das Recht auf unentgeltliche Auskunft, Berichtigung oder Löschung Ihrer gespeicherten personenbezogenen Daten.`;
    this.editorPrivacyFr.value = `Politique de Confidentialité (RGPD)\n\n1. Vue d'ensemble\nLa protection de vos données personnelles est une priorité. Ce site ne collecte pas de données superflues.\n\n2. Cookies et traceurs\nCe site n'utilise pas de cookies de suivi ni d'outils d'analyse tiers.\n\n3. Formulaire de contact\nLes informations envoyées via le formulaire de contact sont utilisées uniquement pour répondre à votre demande.`;
    this.editorPrivacyEs.value = `Política de Privacidad (RGPD)\n\n1. Información general\nNos tomamos muy en serio la protección de sus datos personales. Este sitio no recopila datos innecesarios.\n\n2. Cookies y seguimiento\nEste sitio no utiliza cookies de seguimiento ni servicios de análisis de terceros.\n\n3. Formulario de contacto\nLos datos enviados a través del formulario de contacto se utilizan únicamente para procesar su consulta.`;

    this.setSavingStatus('Unsaved changes');
  }

  // ==========================================================================
  // PUBLISHING ENGINE & SFTP/FTPS INTEGRATION
  // ==========================================================================

  async testPublishConnection() {
    if (!this.currentSlug) return;
    try {
      this.btnTestConn.disabled = true;
      this.btnTestConn.innerHTML = '<span>🔌 Testing...</span>';

      const payload = {
        action: 'publish-test-connection',
        slug: this.currentSlug,
        talkSlug: this.currentSlug,
        protocol: this.publishProtocol.value,
        host: this.publishHost.value.trim(),
        port: parseInt(this.publishPort.value, 10) || 22,
        username: this.publishUser.value.trim(),
        password: this.publishPassword.value,
        remotePath: this.publishRemoteDir.value.trim()
      };

      const { ok, data } = await this._fetchJson('/api/create-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (ok && data.success) {
        alert('✅ Connection Successful!\n\nConnected to server: ' + (data.message || 'Authentication & remote directory verified.'));
      } else {
        alert('❌ Connection Failed:\n\n' + (data.error || data.message || 'Unknown connection error'));
      }
    } catch (e) {
      alert(`Connection test error: ${e.message}`);
    } finally {
      this.btnTestConn.disabled = false;
      this.btnTestConn.innerHTML = '<span>🔌 Test Connection</span>';
    }
  }

  async runPublishSanityCheck() {
    if (!this.currentSlug) return;
    try {
      this.btnSanityCheck.disabled = true;
      this.btnSanityCheck.innerHTML = '<span>🛡️ Checking...</span>';

      const payload = {
        action: 'publish-sanity-check',
        slug: this.currentSlug,
        talkSlug: this.currentSlug
      };

      const { ok, data } = await this._fetchJson('/api/create-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (ok && data.success) {
        const issues = data.issues || [];
        if (issues.length === 0) {
          alert('✅ Sanity Check Passed!\n\nAll slides, template HTML, styles, scripts, and media files are in place.');
        } else {
          alert('⚠️ Sanity Check Warnings:\n\n' + issues.join('\n'));
        }
      } else {
        alert('❌ Sanity Check Failed:\n\n' + (data.error || 'Check failed.'));
      }
    } catch (e) {
      alert(`Sanity check error: ${e.message}`);
    } finally {
      this.btnSanityCheck.disabled = false;
      this.btnSanityCheck.innerHTML = '<span>🛡️ Run Sanity Check</span>';
    }
  }

  async startPublishSync() {
    if (!this.currentSlug) return;
    await this.saveCurrentTalk();

    try {
      this.modalSyncProgress.classList.remove('hidden');
      this.syncProgressBar.style.width = '0%';
      this.syncStatusText.textContent = 'Initializing publish sync...';
      this.syncLogTerminal.textContent = 'Starting sync for ' + this.currentSlug + '...\n';
      this.btnCancelSync.classList.remove('hidden');
      this.btnFinishSync.classList.add('hidden');

      const publishModeRadio = document.querySelector('input[name="editor-publish-mode"]:checked');

      const payload = {
        action: 'publish-sync',
        slug: this.currentSlug,
        talkSlug: this.currentSlug,
        protocol: this.publishProtocol.value,
        host: this.publishHost.value.trim(),
        port: parseInt(this.publishPort.value, 10) || 22,
        username: this.publishUser.value.trim(),
        password: this.publishPassword.value,
        remotePath: this.publishRemoteDir.value.trim(),
        options: {
          mode: publishModeRadio ? publishModeRadio.value : 'incremental',
          scopeApp: this.publishScopeApp ? this.publishScopeApp.checked : true,
          scopeData: this.publishScopeData ? this.publishScopeData.checked : true,
          scopeMedia: this.publishScopeMedia ? this.publishScopeMedia.checked : true,
          dryRun: this.publishDryRun ? this.publishDryRun.checked : false
        }
      };

      const { ok, data } = await this._fetchJson('/api/create-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!ok || !data.success) {
        throw new Error(data.error || 'Failed to start publishing.');
      }

      this.activeSyncJobId = data.jobId;
      this.pollSyncProgress();
    } catch (e) {
      this.syncStatusText.textContent = `Sync failed: ${e.message}`;
      this.syncLogTerminal.textContent += `\nError: ${e.message}\n`;
      this.btnCancelSync.classList.add('hidden');
      this.btnFinishSync.classList.remove('hidden');
    }
  }

  pollSyncProgress() {
    if (this.syncPollTimer) clearInterval(this.syncPollTimer);

    this.syncPollTimer = setInterval(async () => {
      if (!this.activeSyncJobId) {
        clearInterval(this.syncPollTimer);
        return;
      }

      try {
        const { ok, data } = await this._fetchJson(`/api/publish/status?jobId=${encodeURIComponent(this.activeSyncJobId)}`);
        if (ok && data) {
          const percent = data.percent || 0;
          this.syncProgressBar.style.width = `${percent}%`;
          this.syncStatusText.textContent = data.message || `Transferring (${percent}%)...`;

          if (data.logs && Array.isArray(data.logs)) {
            this.syncLogTerminal.textContent = data.logs.join('\n');
            this.syncLogTerminal.scrollTop = this.syncLogTerminal.scrollHeight;
          }

          if (data.status === 'completed') {
            clearInterval(this.syncPollTimer);
            this.syncProgressBar.style.width = '100%';
            this.syncStatusText.textContent = '✅ Sync Completed Successfully!';
            this.btnCancelSync.classList.add('hidden');
            this.btnFinishSync.classList.remove('hidden');
          } else if (data.status === 'failed' || data.status === 'cancelled') {
            clearInterval(this.syncPollTimer);
            this.syncStatusText.textContent = `❌ Sync ${data.status}: ${data.error || ''}`;
            this.btnCancelSync.classList.add('hidden');
            this.btnFinishSync.classList.remove('hidden');
          }
        }
      } catch (err) {
        console.error('Error polling sync progress:', err);
      }
    }, 600);
  }

  async cancelPublishSync() {
    if (!this.activeSyncJobId) {
      this.closeSyncModal();
      return;
    }

    try {
      await this._fetchJson('/api/publish/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: this.activeSyncJobId })
      });
    } catch (e) {}

    this.closeSyncModal();
  }

  closeSyncModal() {
    if (this.syncPollTimer) clearInterval(this.syncPollTimer);
    this.activeSyncJobId = null;
    this.modalSyncProgress.classList.add('hidden');
  }
}

// Instantiate on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.PKTalkEditor = new PKTalkEditorApp();
});
