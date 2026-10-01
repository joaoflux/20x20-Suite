/**
 * PK-Tools Single Talk Player Studio Controller
 * Unifies the creation, management, customization, compliance, and publishing
 * of standalone single-talk micro-sites.
 */

class PKSingleTalkPlayerApp {
  constructor() {
    this.talks = [];
    this.currentTalk = null;
    this.currentSlug = null;
    this.searchQuery = '';
    this.isSaving = false;
    this.activeSettingsTab = 'tab-settings-identity';
    this.currentPublishJobId = null;
    this._publishPollTimer = null;

    this.cacheDom();
    this.bindEvents();
    this.init();
  }

  cacheDom() {
    // Screens
    this.screenList = document.getElementById('screen-talks-list');
    this.screenEditor = document.getElementById('screen-talk-editor');

    // Stats
    this.statTotalTalks = document.getElementById('stat-total-talks');
    this.statTotalSlides = document.getElementById('stat-total-slides');

    // Search & Grid
    this.inputSearch = document.getElementById('input-search-talks');
    this.searchClearBtn = document.getElementById('search-clear-btn');
    this.talksCountPill = document.getElementById('talks-count-pill');
    this.talksGrid = document.getElementById('talks-grid');
    this.emptyState = document.getElementById('talks-empty-state');

    // Header buttons
    this.navHome = document.getElementById('nav-home');
    this.btnRefresh = document.getElementById('btn-refresh-talks');
    this.btnCreateModal = document.getElementById('btn-create-talk-modal');
    this.btnEmptyCreate = document.getElementById('btn-empty-create');

    // Tab Navigation
    this.settingsTabsBar = document.getElementById('settings-tabs-bar');
    this.settingsCard = document.getElementById('talk-settings-card');

    // Editor: Talk & Identity
    this.editorSiteName = document.getElementById('editor-site-name');
    this.editorTalkTitle = document.getElementById('editor-talk-title');
    this.editorTalkSpeaker = document.getElementById('editor-talk-speaker');
    this.editorTalkEvent = document.getElementById('editor-talk-event');
    this.editorTalkDate = document.getElementById('editor-talk-date');
    this.editorTalkLink = document.getElementById('editor-talk-link');
    this.editorTalkDelay = document.getElementById('editor-talk-delay');
    this.editorShowMissingAudio = document.getElementById('editor-show-missing-audio');
    this.editorAudioStatusPill = document.getElementById('editor-audio-status-pill');
    this.editorSlidesPreview = document.getElementById('editor-slides-preview');
    this.btnTranslateDesc = document.getElementById('btn-translate-talk-desc-langs');
    this.descLangTabs = document.getElementById('desc-lang-tabs');
    this.editorDescEn = document.getElementById('editor-talk-desc-en');
    this.editorDescDe = document.getElementById('editor-talk-desc-de');
    this.editorDescFr = document.getElementById('editor-talk-desc-fr');
    this.editorDescEs = document.getElementById('editor-talk-desc-es');

    // Editor: UX
    this.editorThemeMode = document.getElementById('editor-theme-mode');

    // Editor: Contact
    this.editorContactEnable = document.getElementById('editor-page-enable-contact');
    this.editorContactEndpoint = document.getElementById('editor-contact-endpoint');
    this.editorContactMethod = document.getElementById('editor-contact-method');
    this.editorContactHeaders = document.getElementById('editor-contact-headers');
    this.btnGenerateContact = document.getElementById('btn-generate-contact');
    this.btnTranslateContact = document.getElementById('btn-translate-contact-langs');
    this.contactLangTabs = document.getElementById('contact-lang-tabs');

    // Editor: Site Settings
    this.editorHideFromSearch = document.getElementById('editor-hide-from-search');
    this.editorEnablePassword = document.getElementById('editor-page-enable-password');
    this.editorPasswordPin = document.getElementById('editor-password-pin');
    this.editorEnableProtection = document.getElementById('editor-enable-protection');
    this.editorProtCanvas = document.getElementById('editor-prot-canvas');
    this.editorProtBlob = document.getElementById('editor-prot-blob');
    this.editorProtContextmenu = document.getElementById('editor-prot-contextmenu');

    // Impressum
    this.editorImpressumEnable = document.getElementById('editor-page-enable-impressum');
    this.btnGenerateImpressum = document.getElementById('btn-generate-impressum');
    this.impressumLangTabs = document.getElementById('impressum-lang-tabs');
    this.editorImpressumName = document.getElementById('editor-impressum-name');
    this.editorImpressumOrg = document.getElementById('editor-impressum-org');
    this.editorImpressumAddress = document.getElementById('editor-impressum-address');
    this.editorImpressumEmail = document.getElementById('editor-impressum-email');
    this.editorImpressumPhone = document.getElementById('editor-impressum-phone');
    this.editorImpressumWeb = document.getElementById('editor-impressum-web');
    this.editorImpressumEn = document.getElementById('editor-impressum-text-en');
    this.editorImpressumDe = document.getElementById('editor-impressum-text-de');
    this.editorImpressumFr = document.getElementById('editor-impressum-text-fr');
    this.editorImpressumEs = document.getElementById('editor-impressum-text-es');

    // Privacy
    this.editorPrivacyEnable = document.getElementById('editor-page-enable-privacy');
    this.btnGeneratePrivacy = document.getElementById('btn-generate-privacy');
    this.privacyLangTabs = document.getElementById('privacy-lang-tabs');
    this.editorPrivacyEn = document.getElementById('editor-privacy-text-en');
    this.editorPrivacyDe = document.getElementById('editor-privacy-text-de');
    this.editorPrivacyFr = document.getElementById('editor-privacy-text-fr');
    this.editorPrivacyEs = document.getElementById('editor-privacy-text-es');

    // Publish
    this.publishProtocol = document.getElementById('editor-publish-protocol');
    this.publishHost = document.getElementById('editor-publish-host');
    this.publishPort = document.getElementById('editor-publish-port');
    this.publishUser = document.getElementById('editor-publish-user');
    this.publishPassword = document.getElementById('editor-publish-password');
    this.publishRemoteDir = document.getElementById('editor-publish-remote-dir');
    this.publishScopeApp = document.getElementById('editor-publish-scope-app');
    this.publishScopeData = document.getElementById('editor-publish-scope-data');
    this.publishScopeMedia = document.getElementById('editor-publish-scope-media');
    this.publishDryRun = document.getElementById('editor-publish-dry-run');
    this.btnPublishTestConn = document.getElementById('btn-publish-test-conn');
    this.btnPublishSanityCheck = document.getElementById('btn-publish-sanity-check');
    this.btnPublishStart = document.getElementById('btn-publish-start');

    // Publish Modal
    this.modalPublishSync = document.getElementById('modal-publish-sync');
    this.publishModalTitle = document.getElementById('publish-modal-title');
    this.btnPublishClose = document.getElementById('btn-publish-close');
    this.publishProgressBar = document.getElementById('publish-progress-bar');
    this.publishProgressStatus = document.getElementById('publish-progress-status');
    this.publishProgressPercent = document.getElementById('publish-progress-percent');
    this.publishLogStream = document.getElementById('publish-log-stream');
    this.publishSpeedEta = document.getElementById('publish-speed-eta');
    this.btnPublishCancel = document.getElementById('btn-publish-cancel');

    // Footer & Save
    this.btnEditorBack = document.getElementById('btn-editor-back');
    this.btnEditorLaunch = document.getElementById('btn-editor-launch');
    this.btnEditorSave = document.getElementById('btn-editor-save');
    this.editorSaveStatus = document.getElementById('editor-save-status');

    // Create Modal
    this.modalCreateTalk = document.getElementById('modal-create-talk');
    this.btnCloseCreateModal = document.getElementById('btn-close-create-modal');
    this.btnCancelCreate = document.getElementById('btn-cancel-create');
    this.btnConfirmCreate = document.getElementById('btn-confirm-create');
    this.createTalkSlug = document.getElementById('create-talk-slug');
    this.createTalkSpeaker = document.getElementById('create-talk-speaker');
    this.createTalkTitle = document.getElementById('create-talk-title');
    this.createTalkSource = document.getElementById('create-talk-source');
  }

  bindEvents() {
    // Top Home & Back
    if (this.navHome) {
      this.navHome.addEventListener('click', () => this.showScreen('list'));
    }
    if (this.btnEditorBack) {
      this.btnEditorBack.addEventListener('click', () => this.showScreen('list'));
    }

    if (this.btnRefresh) {
      this.btnRefresh.addEventListener('click', () => this.loadTalks());
    }

    // Search
    if (this.inputSearch) {
      this.inputSearch.addEventListener('input', () => this.handleSearch());
    }
    if (this.searchClearBtn) {
      this.searchClearBtn.addEventListener('click', () => {
        this.inputSearch.value = '';
        this.searchClearBtn.classList.add('hidden');
        this.handleSearch();
      });
    }

    // Tab Navigation
    if (this.settingsTabsBar) {
      this.settingsTabsBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.settings-tab-btn');
        if (!btn) return;
        const targetTab = btn.getAttribute('data-tab');
        this.switchSettingsTab(targetTab, btn);
      });
    }

    // Create Modal
    if (this.btnCreateModal) {
      this.btnCreateModal.addEventListener('click', () => this.openCreateModal());
    }
    if (this.btnEmptyCreate) {
      this.btnEmptyCreate.addEventListener('click', () => this.openCreateModal());
    }
    if (this.btnCloseCreateModal) {
      this.btnCloseCreateModal.addEventListener('click', () => this.closeCreateModal());
    }
    if (this.btnCancelCreate) {
      this.btnCancelCreate.addEventListener('click', () => this.closeCreateModal());
    }
    if (this.btnConfirmCreate) {
      this.btnConfirmCreate.addEventListener('click', () => this.submitCreateTalk());
    }

    // Editor Actions
    if (this.btnEditorSave) {
      this.btnEditorSave.addEventListener('click', () => this.saveCurrentTalk());
    }
    if (this.btnEditorLaunch) {
      this.btnEditorLaunch.addEventListener('click', () => {
        if (this.currentSlug) {
          window.open(`/talks/${this.currentSlug}/index.html`, '_blank');
        }
      });
    }

    // Multilingual Tab Switchers
    this.bindLangTabs('desc-lang-tabs', 'desc-pane');
    this.bindLangTabs('contact-lang-tabs', 'contact-pane');
    this.bindLangTabs('impressum-lang-tabs', 'impressum-pane');
    this.bindLangTabs('privacy-lang-tabs', 'privacy-pane');

    // Generators & Auto-Translators
    if (this.btnTranslateDesc) {
      this.btnTranslateDesc.addEventListener('click', () => this.autoTranslateDescription());
    }
    if (this.btnGenerateContact) {
      this.btnGenerateContact.addEventListener('click', () => this.generateContactDefaults());
    }
    if (this.btnTranslateContact) {
      this.btnTranslateContact.addEventListener('click', () => this.autoTranslateContactTexts());
    }
    if (this.btnGenerateImpressum) {
      this.btnGenerateImpressum.addEventListener('click', () => this.generateImpressumTexts());
    }
    if (this.btnGeneratePrivacy) {
      this.btnGeneratePrivacy.addEventListener('click', () => this.generatePrivacyTexts());
    }

    // Publish Handlers
    if (this.btnPublishTestConn) {
      this.btnPublishTestConn.addEventListener('click', () => this.testPublishConnection());
    }
    if (this.btnPublishSanityCheck) {
      this.btnPublishSanityCheck.addEventListener('click', () => this.runPublishSanityCheck());
    }
    if (this.btnPublishStart) {
      this.btnPublishStart.addEventListener('click', () => this.startPublishSync());
    }
    if (this.btnPublishClose) {
      this.btnPublishClose.addEventListener('click', () => this.closePublishModal());
    }
    if (this.btnPublishCancel) {
      this.btnPublishCancel.addEventListener('click', () => this.cancelPublishJob());
    }
  }

  bindLangTabs(barId, panePrefix) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.lang-tab-btn');
      if (!btn) return;
      const lang = btn.getAttribute('data-lang');
      bar.querySelectorAll('.lang-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      ['en', 'de', 'fr', 'es'].forEach(l => {
        const pane = document.getElementById(`${panePrefix}-${l}`);
        if (pane) {
          if (l === lang) {
            pane.classList.remove('hidden');
          } else {
            pane.classList.add('hidden');
          }
        }
      });
    });
  }

  init() {
    this.loadTalks();
  }

  showScreen(screen) {
    if (screen === 'list') {
      this.screenList.classList.remove('hidden');
      this.screenEditor.classList.add('hidden');
      this.loadTalks();
    } else {
      this.screenList.classList.add('hidden');
      this.screenEditor.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  switchSettingsTab(tabId, clickedBtn) {
    this.activeSettingsTab = tabId;
    if (this.settingsTabsBar) {
      this.settingsTabsBar.querySelectorAll('.settings-tab-btn').forEach(btn => {
        btn.classList.remove('active');
        btn.setAttribute('aria-expanded', 'false');
      });
    }
    if (clickedBtn) {
      clickedBtn.classList.add('active');
      clickedBtn.setAttribute('aria-expanded', 'true');
    }

    const panes = this.settingsCard.querySelectorAll('.settings-tab-pane');
    panes.forEach(pane => pane.classList.add('hidden'));

    const targetPane = document.getElementById(tabId);
    if (targetPane) {
      targetPane.classList.remove('hidden');
    }
  }

  async _fetchJson(url, options = {}) {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const text = await res.text().catch(() => '');
      if (!res.ok) {
        throw new Error(`Server error (HTTP ${res.status}): ${text || res.statusText || 'Endpoint not found'}`);
      }
      throw new Error(`Invalid non-JSON response from server (HTTP ${res.status})`);
    }
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  }

  // ==========================================================================
  // SCREEN 1: TALKS LISTING & SEARCH
  // ==========================================================================

  async loadTalks() {
    try {
      this.setSavingStatus('Loading single talks...');
      const { ok, data } = await this._fetchJson('/api/list-talks');
      if (!ok) throw new Error(data.error || 'Failed to load talks');
      this.talks = data.talks || [];
      this.renderTalksList();
      this.setSavingStatus('Ready');
    } catch (e) {
      console.warn('Failed to load from /api/list-talks, attempting fallback...', e);
      try {
        const { ok, data } = await this._fetchJson('/api/list-existing-sites');
        const allSites = (ok && data && data.sites) || [];
        this.talks = allSites.filter(s => s.talkCount === 1);
        this.renderTalksList();
      } catch (err) {
        console.error('Error loading talks:', err);
      }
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
                20 slides (20×20)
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
    this.createTalkSource.value = 'sample';
    this.modalCreateTalk.classList.remove('hidden');
  }

  closeCreateModal() {
    this.modalCreateTalk.classList.add('hidden');
  }

  async submitCreateTalk() {
    const slug = (this.createTalkSlug.value || '').trim();
    const speaker = (this.createTalkSpeaker.value || '').trim();
    const title = (this.createTalkTitle.value || '').trim();
    const source = this.createTalkSource.value || 'sample';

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

    // Audio status pill
    if (detail.hasAudio) {
      this.editorAudioStatusPill.textContent = '🎙️ Recording Available';
      this.editorAudioStatusPill.className = 'badge-status badge-success';
      this.editorAudioStatusPill.style.background = 'rgba(0,214,143,0.2)';
      this.editorAudioStatusPill.style.color = '#00d68f';
    } else {
      this.editorAudioStatusPill.textContent = '⏱️ Auto-Timer Mode (No recording)';
      this.editorAudioStatusPill.className = 'badge-status badge-warning';
      this.editorAudioStatusPill.style.background = 'rgba(255,176,0,0.2)';
      this.editorAudioStatusPill.style.color = '#ffb000';
    }

    // 20 Slide Previews
    this.renderSlidePreviews(detail.existingSlides || [], this.currentSlug);

    // 2. UX Settings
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

    // 3. Contact Settings
    const contact = t.contact || {};
    this.editorContactEnable.checked = contact.enabled !== false;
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
    this.editorPasswordPin.value = '';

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

  renderSlidePreviews(slides, slug) {
    if (!this.editorSlidesPreview) return;
    if (!slides || slides.length === 0) {
      this.editorSlidesPreview.innerHTML = '<div style="color: var(--text-muted); font-size: 13px; grid-column: 1 / -1; padding: 12px;">No slides found in media/ directory.</div>';
      return;
    }

    this.editorSlidesPreview.innerHTML = slides.map((s, idx) => {
      const slideNum = idx + 1;
      const src = `/talks/${slug}/${s.path}`;
      return `
        <div class="talk-slide-item">
          <img src="${src}" alt="Slide ${slideNum}" onerror="this.onerror=null;this.parentElement.innerHTML='<div style=\\'height:64px;display:flex;align-items:center;justify-content:center;background:var(--bg-surface);border:1px dashed var(--border-subtle);border-radius:4px;color:var(--text-muted);font-size:10px;\\'>Slide ${slideNum}</div>';">
          <span style="color: var(--text-secondary);">#${slideNum}</span>
        </div>
      `;
    }).join('');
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

      // Contact Fields
      const contactFields = {};
      ['name', 'email', 'phone', 'topic', 'subject', 'message'].forEach(f => {
        contactFields[f] = {
          enabled: (document.getElementById(`contact-field-${f}-enable`) || {}).checked !== false,
          required: (document.getElementById(`contact-field-${f}-required`) || {}).checked === true
        };
      });

      // Impressum Texts
      const impressumTexts = {
        en: this.editorImpressumEn.value,
        de: this.editorImpressumDe.value,
        fr: this.editorImpressumFr.value,
        es: this.editorImpressumEs.value
      };

      // Privacy Texts
      const privacyTexts = {
        en: this.editorPrivacyEn.value,
        de: this.editorPrivacyDe.value,
        fr: this.editorPrivacyFr.value,
        es: this.editorPrivacyEs.value
      };

      // Publish Mode
      const pubModeRadio = document.querySelector('input[name="editor-publish-mode"]:checked');

      const payload = {
        slug: this.currentSlug,
        siteName: this.editorSiteName.value.trim() || `${this.editorTalkSpeaker.value} — ${this.editorTalkTitle.value}`,
        archiveTitle: this.editorTalkTitle.value.trim(),
        theme: styleRadio ? styleRadio.value : 'standard',
        colorScheme: colorRadio ? colorRadio.value : 'red',
        themeMode: this.editorThemeMode.value,
        languages: langs.length > 0 ? langs : ['en'],
        defaultLanguage: langs[0] || 'en',
        showMissingAudioIndicator: this.editorShowMissingAudio.checked,
        hideFromSearchEngines: this.editorHideFromSearch.checked,
        talk: {
          speaker: this.editorTalkSpeaker.value.trim(),
          title: this.editorTalkTitle.value.trim(),
          event: this.editorTalkEvent.value.trim(),
          date: this.editorTalkDate.value.trim(),
          link: this.editorTalkLink.value.trim(),
          delayMs: parseInt(this.editorTalkDelay.value || '0', 10),
          description: {
            en: this.editorDescEn.value.trim(),
            de: this.editorDescDe.value.trim(),
            fr: this.editorDescFr.value.trim(),
            es: this.editorDescEs.value.trim()
          }
        },
        contact: {
          enabled: this.editorContactEnable.checked,
          endpoint: this.editorContactEndpoint.value.trim(),
          method: this.editorContactMethod.value,
          headers: this.editorContactHeaders.value.trim(),
          fields: contactFields,
          texts: contactTexts
        },
        impressum: {
          enabled: this.editorImpressumEnable.checked,
          name: this.editorImpressumName.value.trim(),
          organization: this.editorImpressumOrg.value.trim(),
          address: this.editorImpressumAddress.value.trim(),
          email: this.editorImpressumEmail.value.trim(),
          phone: this.editorImpressumPhone.value.trim(),
          website: this.editorImpressumWeb.value.trim(),
          texts: impressumTexts
        },
        privacy: {
          enabled: this.editorPrivacyEnable.checked,
          texts: privacyTexts
        },
        contentProtection: {
          enabled: this.editorEnableProtection.checked,
          canvasRendering: this.editorProtCanvas.checked,
          blobAudioStreaming: this.editorProtBlob.checked,
          preventContextMenu: this.editorProtContextmenu.checked
        },
        passwordProtection: {
          enabled: this.editorEnablePassword.checked,
          password: this.editorPasswordPin.value.trim() || undefined
        },
        publish: {
          protocol: this.publishProtocol.value,
          host: this.publishHost.value.trim(),
          port: parseInt(this.publishPort.value || '22', 10),
          username: this.publishUser.value.trim(),
          remoteDir: this.publishRemoteDir.value.trim(),
          mode: pubModeRadio ? pubModeRadio.value : 'incremental',
          scope: {
            app: this.publishScopeApp.checked,
            data: this.publishScopeData.checked,
            media: this.publishScopeMedia.checked
          },
          dryRun: this.publishDryRun.checked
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

      this.setSavingStatus('✓ All changes saved');
    } catch (e) {
      alert(`Error saving talk: ${e.message}`);
      this.setSavingStatus('Error saving changes');
    } finally {
      this.isSaving = false;
    }
  }

  setSavingStatus(text) {
    if (this.editorSaveStatus) {
      this.editorSaveStatus.textContent = text;
    }
  }

  // ==========================================================================
  // GENERATORS & AUTO-TRANSLATION
  // ==========================================================================

  async autoTranslateDescription() {
    const srcText = this.editorDescEn.value.trim() || this.editorDescDe.value.trim();
    if (!srcText) {
      alert('Please enter a presentation description in English or German first.');
      return;
    }

    try {
      this.btnTranslateDesc.disabled = true;
      this.btnTranslateDesc.textContent = 'Translating...';

      const { ok, data } = await this._fetchJson('/api/auto-translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: srcText,
          sourceLang: this.editorDescEn.value.trim() ? 'en' : 'de',
          targetLangs: ['en', 'de', 'fr', 'es']
        })
      });

      if (data && data.translations) {
        if (!this.editorDescEn.value && data.translations.en) this.editorDescEn.value = data.translations.en;
        if (!this.editorDescDe.value && data.translations.de) this.editorDescDe.value = data.translations.de;
        if (!this.editorDescFr.value && data.translations.fr) this.editorDescFr.value = data.translations.fr;
        if (!this.editorDescEs.value && data.translations.es) this.editorDescEs.value = data.translations.es;
      }
    } catch (e) {
      alert(`Translation error: ${e.message}`);
    } finally {
      this.btnTranslateDesc.disabled = false;
      this.btnTranslateDesc.textContent = '⚡ Auto-Translate / Fill Missing Languages';
    }
  }

  generateContactDefaults() {
    const defaults = {
      en: {
        title: 'Get in Touch',
        description: 'Feel free to send a message or inquiry regarding this presentation.',
        submitButton: 'Send Message',
        topics: 'General Inquiry\nSpeaker Collaboration\nFeedback\nPress',
        successTitle: 'Message Sent!',
        successMessage: 'Thank you! Your message has been sent successfully.',
        sendAnotherButton: 'Send Another Message'
      },
      de: {
        title: 'Kontaktieren Sie uns',
        description: 'Haben Sie Fragen oder Feedback zu dieser Präsentation? Schreiben Sie uns!',
        submitButton: 'Nachricht senden',
        topics: 'Allgemeine Anfrage\nZusammenarbeit\nFeedback\nPresse',
        successTitle: 'Vielen Dank!',
        successMessage: 'Ihre Nachricht wurde erfolgreich übermittelt.',
        sendAnotherButton: 'Weitere Nachricht senden'
      },
      fr: {
        title: 'Contactez-nous',
        description: "N'hésitez pas à nous envoyer un message concernant cette présentation.",
        submitButton: 'Envoyer le message',
        topics: 'Demande générale\nCollaboration\nCommentaires\nPresse',
        successTitle: 'Message envoyé !',
        successMessage: 'Merci ! Votre message a été envoyé avec succès.',
        sendAnotherButton: 'Envoyer un autre message'
      },
      es: {
        title: 'Contáctenos',
        description: 'Envíenos un mensaje o consulta sobre esta presentación.',
        submitButton: 'Enviar mensaje',
        topics: 'Consulta general\nColaboración\nComentarios\nPrensa',
        successTitle: '¡Mensaje enviado!',
        successMessage: '¡Gracias! Su mensaje ha sido enviado exitosamente.',
        sendAnotherButton: 'Enviar otro mensaje'
      }
    };

    ['en', 'de', 'fr', 'es'].forEach(l => {
      const d = defaults[l];
      const titleEl = document.getElementById(`editor-contact-title-${l}`);
      const submitEl = document.getElementById(`editor-contact-submit-${l}`);
      const descEl = document.getElementById(`editor-contact-desc-${l}`);
      const topicsEl = document.getElementById(`editor-contact-topics-${l}`);
      const sTitleEl = document.getElementById(`editor-contact-success-title-${l}`);
      const sMsgEl = document.getElementById(`editor-contact-success-msg-${l}`);
      const sBtnEl = document.getElementById(`editor-contact-send-another-${l}`);

      if (titleEl) titleEl.value = d.title;
      if (submitEl) submitEl.value = d.submitButton;
      if (descEl) descEl.value = d.description;
      if (topicsEl) topicsEl.value = d.topics;
      if (sTitleEl) sTitleEl.value = d.successTitle;
      if (sMsgEl) sMsgEl.value = d.successMessage;
      if (sBtnEl) sBtnEl.value = d.sendAnotherButton;
    });
  }

  async autoTranslateContactTexts() {
    const srcTitle = document.getElementById('editor-contact-title-en').value.trim();
    const srcDesc = document.getElementById('editor-contact-desc-en').value.trim();
    if (!srcTitle && !srcDesc) {
      alert('Please fill out English contact form fields first.');
      return;
    }

    try {
      this.btnTranslateContact.disabled = true;
      this.btnTranslateContact.textContent = 'Translating...';

      const { ok, data } = await this._fetchJson('/api/auto-translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `${srcTitle}\n---\n${srcDesc}`,
          sourceLang: 'en',
          targetLangs: ['de', 'fr', 'es']
        })
      });

      if (data && data.translations) {
        ['de', 'fr', 'es'].forEach(lang => {
          const trans = data.translations[lang];
          if (trans && trans.includes('---')) {
            const parts = trans.split('---');
            const titleEl = document.getElementById(`editor-contact-title-${lang}`);
            const descEl = document.getElementById(`editor-contact-desc-${lang}`);
            if (titleEl && !titleEl.value) titleEl.value = parts[0].trim();
            if (descEl && !descEl.value) descEl.value = parts[1].trim();
          }
        });
      }
    } catch (e) {
      alert(`Translation error: ${e.message}`);
    } finally {
      this.btnTranslateContact.disabled = false;
      this.btnTranslateContact.textContent = '⚡ Auto-Translate';
    }
  }

  generateImpressumTexts() {
    const name = this.editorImpressumName.value.trim() || this.editorTalkSpeaker.value.trim() || 'Publisher';
    const org = this.editorImpressumOrg.value.trim();
    const addr = this.editorImpressumAddress.value.trim();
    const email = this.editorImpressumEmail.value.trim();
    const phone = this.editorImpressumPhone.value.trim();
    const web = this.editorImpressumWeb.value.trim();

    const infoBlock = [
      name + (org ? ` (${org})` : ''),
      addr,
      email ? `Email: ${email}` : '',
      phone ? `Tel: ${phone}` : '',
      web ? `Web: ${web}` : ''
    ].filter(Boolean).join('\n');

    this.editorImpressumEn.value = `Legal Notice (§ 5 DDG)\n\nPublished by:\n${infoBlock}\n\nAll presentation materials and slides are subject to copyright.`;
    this.editorImpressumDe.value = `Impressum (§ 5 DDG)\n\nVeröffentlicht durch:\n${infoBlock}\n\nAlle Präsentationsmaterialien und Folien unterliegen dem Urheberrecht.`;
    this.editorImpressumFr.value = `Mentions Légales\n\nPublié par :\n${infoBlock}\n\nTous les éléments de présentation sont protégés par le droit d'auteur.`;
    this.editorImpressumEs.value = `Aviso Legal\n\nPublicado por:\n${infoBlock}\n\nTodos los materiales de la presentación están protegidos por derechos de autor.`;
  }

  generatePrivacyTexts() {
    this.editorPrivacyEn.value = `Privacy Policy (GDPR / DSGVO)\n\n1. Data Controller\nThis single-talk presentation site is provided for viewing educational content.\n\n2. Data Collection\nWe do not use tracking cookies, analytics trackers, or collect personal browsing logs.\nIf you submit an inquiry via the contact form, your provided name and email are transmitted directly to the speaker for correspondence purposes only.`;
    this.editorPrivacyDe.value = `Datenschutzerklärung (DSGVO)\n\n1. Verantwortlicher\nDiese Präsentations-Website dient der Bereitstellung von Vortragsinhalten.\n\n2. Datenerfassung\nEs werden keine Tracking-Cookies, Analysedienste oder Tracking-Pixel verwendet.\nWenn Sie das Kontaktformular nutzen, werden die eingegebenen Daten ausschließlich zur Beantwortung Ihrer Anfrage verarbeitet.`;
    this.editorPrivacyFr.value = `Politique de Confidentialité (RGPD)\n\n1. Responsable du traitement\nCe site de présentation est mis à disposition pour la consultation de conférences.\n\n2. Collecte des données\nAucun cookie de pistage ni outil d'analyse n'est utilisé. Les données saisies dans le formulaire de contact sont uniquement utilisées pour répondre à votre message.`;
    this.editorPrivacyEs.value = `Política de Privacidad (RGPD)\n\n1. Responsable del traitement\nEste sitio de presentación se proporciona para la visualización de ponencias.\n\n2. Recopilación de datos\nNo se utilizan cookies de seguimiento ni herramientas de análisis. Los datos enviados mediante el formulario de contacto se utilizan únicamente para responder a su consulta.`;
  }

  // ==========================================================================
  // REMOTE PUBLISHING & SYNC
  // ==========================================================================

  async testPublishConnection() {
    const protocol = this.publishProtocol.value;
    const host = this.publishHost.value.trim();
    const port = parseInt(this.publishPort.value || '22', 10);
    const username = this.publishUser.value.trim();
    const password = this.publishPassword.value;
    const remotePath = this.publishRemoteDir.value.trim();

    if (protocol !== 'local' && !host) {
      alert('Please specify a server host.');
      return;
    }

    try {
      this.btnPublishTestConn.disabled = true;
      this.btnPublishTestConn.textContent = 'Testing...';

      const { ok, data } = await this._fetchJson('/api/publish/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          protocol,
          host,
          port,
          username,
          password,
          remotePath
        })
      });

      if (ok && data && data.success) {
        alert('✓ Connection Test Successful!\nConnected and verified target directory.');
      } else {
        alert(`✗ Connection Failed:\n${(data && data.error) || 'Unknown error'}`);
      }
    } catch (e) {
      alert(`Connection test error: ${e.message}`);
    } finally {
      this.btnPublishTestConn.disabled = false;
      this.btnPublishTestConn.textContent = '⚡ Test Connection';
    }
  }

  async runPublishSanityCheck() {
    if (!this.currentSlug) return;
    try {
      this.btnPublishSanityCheck.disabled = true;
      this.btnPublishSanityCheck.textContent = 'Checking...';

      const { ok, data } = await this._fetchJson('/api/create-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish-sanity-check',
          talkSlug: this.currentSlug
        })
      });

      if (ok && data && data.success) {
        const counts = data.counts || {};
        const sizes = data.sizes || {};
        const msg = `✓ Sanity Check Passed!\n\n` +
          `• Total Size: ${((sizes.totalBytes || 0) / 1024 / 1024).toFixed(2)} MB\n` +
          `• App Files: ${counts.appFiles || 0}\n` +
          `• Data Files: ${counts.dataFiles || 0}\n` +
          `• Media Files: ${counts.mediaFiles || 0}\n` +
          `• Ready to publish to remote host.`;
        alert(msg);
      } else {
        alert(`✗ Sanity Check Warning:\n${(data && data.error) || 'Issues detected'}`);
      }
    } catch (e) {
      alert(`Sanity check error: ${e.message}`);
    } finally {
      this.btnPublishSanityCheck.disabled = false;
      this.btnPublishSanityCheck.textContent = '🔍 Sanity Check';
    }
  }

  async startPublishSync() {
    if (!this.currentSlug) return;

    // First auto-save
    await this.saveCurrentTalk();

    const protocol = this.publishProtocol.value;
    const host = this.publishHost.value.trim();
    const port = parseInt(this.publishPort.value || '22', 10);
    const username = this.publishUser.value.trim();
    const password = this.publishPassword.value;
    const remoteDir = this.publishRemoteDir.value.trim();
    const pubModeRadio = document.querySelector('input[name="editor-publish-mode"]:checked');

    if (protocol !== 'local' && !host) {
      alert('Please specify a server host before publishing.');
      return;
    }

    try {
      this.publishModalTitle.textContent = `Publishing Talk: ${this.currentSlug}...`;
      this.publishProgressBar.style.width = '0%';
      this.publishProgressPercent.textContent = '0%';
      this.publishProgressStatus.textContent = 'Initializing transfer...';
      this.publishLogStream.textContent = `[${new Date().toLocaleTimeString()}] Starting single talk synchronization...\n`;
      this.btnPublishClose.classList.add('hidden');
      this.modalPublishSync.classList.remove('hidden');

      const { ok, data } = await this._fetchJson('/api/create-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish-sync',
          talkSlug: this.currentSlug,
          host,
          port,
          username,
          password,
          remotePath: remoteDir,
          options: {
            protocol,
            mode: pubModeRadio ? pubModeRadio.value : 'incremental',
            scope: {
              app: this.publishScopeApp.checked,
              data: this.publishScopeData.checked,
              media: this.publishScopeMedia.checked
            },
            dryRun: this.publishDryRun.checked
          }
        })
      });

      if (!ok || !data || !data.success) {
        throw new Error((data && data.error) || 'Failed to start publish job.');
      }

      this.currentPublishJobId = data.jobId;
      this.pollPublishProgress();
    } catch (e) {
      this.publishProgressStatus.textContent = `Error: ${e.message}`;
      this.publishLogStream.textContent += `\n[ERROR] ${e.message}\n`;
      this.btnPublishClose.classList.remove('hidden');
    }
  }

  pollPublishProgress() {
    if (this._publishPollTimer) clearTimeout(this._publishPollTimer);

    const poll = async () => {
      if (!this.currentPublishJobId) return;

      try {
        const { ok, data } = await this._fetchJson(`/api/publish/status?jobId=${encodeURIComponent(this.currentPublishJobId)}`);

        if (ok && data && data.success && data.job) {
          const job = data.job;
          const pct = Math.min(100, Math.max(0, job.progressPercent || 0));
          this.publishProgressBar.style.width = `${pct}%`;
          this.publishProgressPercent.textContent = `${pct}%`;
          this.publishProgressStatus.textContent = job.statusMessage || 'Transferring...';

          if (Array.isArray(job.logs)) {
            this.publishLogStream.textContent = job.logs.join('\n');
            this.publishLogStream.scrollTop = this.publishLogStream.scrollHeight;
          }

          if (job.status === 'completed' || job.completed) {
            this.publishModalTitle.textContent = '✓ Single Talk Published Successfully!';
            this.publishProgressStatus.textContent = 'Transfer complete.';
            this.btnPublishClose.classList.remove('hidden');
            return;
          } else if (job.status === 'failed' || job.status === 'error') {
            this.publishModalTitle.textContent = '✗ Publishing Failed';
            this.publishProgressStatus.textContent = job.error || 'An error occurred during transfer.';
            this.btnPublishClose.classList.remove('hidden');
            return;
          }
        }
      } catch (err) {
        console.warn('Publish polling error:', err);
      }

      this._publishPollTimer = setTimeout(poll, 800);
    };

    poll();
  }

  closePublishModal() {
    if (this._publishPollTimer) clearTimeout(this._publishPollTimer);
    this.currentPublishJobId = null;
    this.modalPublishSync.classList.add('hidden');
  }

  async cancelPublishJob() {
    if (!this.currentPublishJobId) {
      this.closePublishModal();
      return;
    }

    try {
      await this._fetchJson('/api/publish/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: this.currentPublishJobId })
      });
      this.publishProgressStatus.textContent = 'Transfer cancelled.';
      this.btnPublishClose.classList.remove('hidden');
    } catch (e) {
      console.warn('Cancel error:', e);
    }
  }
}

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  window.PKSingleTalkPlayer = new PKSingleTalkPlayerApp();
});
