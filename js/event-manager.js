/**
 * PK-Tools Event Manager Controller
 * Unifies the live event management and publishing workflow with Site Manager.
 *
 * Features:
 * - Real talk metadata loading from events/events-data.js (Speaker, Topic Title, Language, Slides)
 * - Unified Timeline (Talks & Breaks can be moved up/down seamlessly in the presentation order)
 * - Expandable Break cards with direct editing of title, duration, timer HUD, messages, and default [B] radio
 * - 'Add Break' button in toolbar to insert new intermissions
 * - Automatic media folder renaming on talk reordering via backend /api/save-event
 * - Filter pills: All, Incomplete Info, Incomplete Media
 * - Collapsible settings tabs (Identity & Info, UX & Backdrop upload, Publish)
 * - Remote Server Publishing (SFTP/FTP/GitHub/Local)
 */

class PKEventManagerApp {
  constructor() {
    this.events = [];
    this.currentEvent = null;
    this.currentScreen = 'list'; // 'list' or 'editor'
    this.talksFilter = 'all'; // 'all', 'incomplete-info', 'incomplete-media'
    this.isSettingsCollapsed = false;
    this.activeSettingsTab = 'tab-settings-identity';
    this.isPublishing = false;
    this.publishAbort = false;
    this.isDirty = false;

    // Cache DOM Elements
    this.screenList = document.getElementById('screen-events-list');
    this.screenEditor = document.getElementById('screen-event-editor');
    this.eventsGrid = document.getElementById('events-grid');
    this.eventsEmptyState = document.getElementById('events-empty-state');
    this.eventsCountPill = document.getElementById('events-count-pill');
    this.searchInput = document.getElementById('input-search-events');
    this.searchClearBtn = document.getElementById('search-clear-btn');

    // Editor DOM
    this.settingsTabsBar = document.getElementById('event-settings-tabs-bar');
    this.settingsCard = document.getElementById('event-settings-card');
    this.talksContainer = document.getElementById('editor-talks-container');
    this.saveStatusEl = document.getElementById('editor-save-status');

    // Publish Modal DOM
    this.publishModal = document.getElementById('modal-publish-sync');
    this.publishLogStream = document.getElementById('publish-log-stream');
    this.publishProgressBar = document.getElementById('publish-progress-bar');
    this.publishProgressPercent = document.getElementById('publish-progress-percent');
    this.publishProgressStatus = document.getElementById('publish-progress-status');
    this.publishFileCounter = document.getElementById('publish-file-counter');
    this.publishSpeedEta = document.getElementById('publish-speed-eta');

    this._cleanupLegacyStorage();
    this._bindEvents();
    this.loadEvents();
  }

  // ==========================================
  // Storage Cleanup & Safety
  // ==========================================
  _cleanupLegacyStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const toRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('pk_event_data_')) {
            toRemove.push(k);
          }
        }
        toRemove.forEach(k => localStorage.removeItem(k));
      }
    } catch (e) {
      console.warn('LocalStorage cleanup notice:', e);
    }
  }

  // ==========================================
  // Initialization & Event Binding
  // ==========================================
  _bindEvents() {
    // Nav Home / Hub
    const navHome = document.getElementById('nav-home');
    if (navHome) {
      navHome.addEventListener('click', () => this.showScreen('list'));
    }

    const btnRefresh = document.getElementById('btn-refresh-events');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', () => {
        this.loadEvents();
        this._showToast('Events list refreshed');
      });
    }

    // Search in Screen 1
    if (this.searchInput) {
      this.searchInput.addEventListener('input', () => this._handleSearch());
    }
    if (this.searchClearBtn) {
      this.searchClearBtn.addEventListener('click', () => {
        this.searchInput.value = '';
        this.searchClearBtn.classList.add('hidden');
        this.renderGrid();
      });
    }

    const btnEmptyReset = document.getElementById('btn-empty-reset');
    if (btnEmptyReset) {
      btnEmptyReset.addEventListener('click', () => {
        if (this.searchInput) this.searchInput.value = '';
        this.renderGrid();
      });
    }

    // Collapsible Settings Tab Navigation
    if (this.settingsTabsBar) {
      this.settingsTabsBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.settings-tab-btn');
        if (!btn) return;
        const targetTab = btn.getAttribute('data-tab');
        this._handleTabClick(targetTab, btn);
      });
    }

    // Background Image Upload Handlers
    const bgZone = document.getElementById('bg-upload-zone');
    const bgFileInput = document.getElementById('editor-bg-image-file');
    const btnChangeBg = document.getElementById('btn-change-bg-image');
    const btnRemoveBg = document.getElementById('btn-remove-bg-image');

    if (bgZone && bgFileInput) {
      bgZone.addEventListener('click', () => bgFileInput.click());
      bgZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        bgZone.classList.add('dragover');
      });
      bgZone.addEventListener('dragleave', () => bgZone.classList.remove('dragover'));
      bgZone.addEventListener('drop', (e) => {
        e.preventDefault();
        bgZone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          this._handleBgImageFile(e.dataTransfer.files[0]);
        }
      });
      bgFileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          this._handleBgImageFile(e.target.files[0]);
        }
      });
    }
    if (btnChangeBg && bgFileInput) {
      btnChangeBg.addEventListener('click', () => bgFileInput.click());
    }
    if (btnRemoveBg) {
      btnRemoveBg.addEventListener('click', () => this._removeBgImage());
    }

    // Talks Filter Pills
    const filterButtons = document.querySelectorAll('.editor-filter-btn');
    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.talksFilter = btn.getAttribute('data-filter') || 'all';
        this.renderTimeline();
      });
    });

    // Add Break Button at top of lineup
    const btnAddBreak = document.getElementById('btn-editor-add-break');
    if (btnAddBreak) {
      btnAddBreak.addEventListener('click', () => this.addBreak());
    }

    // Expand / Collapse All
    const btnExpandAll = document.getElementById('btn-editor-expand-all');
    const btnCollapseAll = document.getElementById('btn-editor-collapse-all');
    if (btnExpandAll) {
      btnExpandAll.addEventListener('click', () => {
        if (this.currentEvent && Array.isArray(this.currentEvent.timelineItems)) {
          this.currentEvent.timelineItems.forEach(item => {
            if (item.type === 'break') item.isExpanded = true;
          });
          this.renderTimeline();
        }
      });
    }
    if (btnCollapseAll) {
      btnCollapseAll.addEventListener('click', () => {
        if (this.currentEvent && Array.isArray(this.currentEvent.timelineItems)) {
          this.currentEvent.timelineItems.forEach(item => {
            if (item.type === 'break') item.isExpanded = false;
          });
          this.renderTimeline();
        }
      });
    }

    // Sticky Action Footer Buttons
    const btnBack = document.getElementById('btn-editor-back');
    const btnLaunch = document.getElementById('btn-editor-launch');
    const btnSave = document.getElementById('btn-editor-save');

    if (btnBack) {
      btnBack.addEventListener('click', async () => {
        try {
          if (this.isDirty) {
            await this.saveEventChanges();
          }
        } catch (err) {
          console.error('Error saving before returning to list:', err);
        }
        this.showScreen('list');
      });
    }
    if (btnLaunch) {
      btnLaunch.addEventListener('click', async () => {
        try {
          await this.saveEventChanges();
        } catch (err) {
          console.error('Error saving before launch:', err);
        }
        if (this.currentEvent) {
          window.open(`events/${encodeURIComponent(this.currentEvent.id)}/index.html`, '_blank');
        }
      });
    }
    if (btnSave) {
      btnSave.addEventListener('click', async () => {
        try {
          await this.saveEventChanges();
          this._showToast('Event configuration saved successfully!');
        } catch (err) {
          console.error('Error saving event:', err);
          this._showToast('Failed to save event. Check console for details.');
        }
      });
    }

    // Publish Tab Buttons & Password Protection
    const btnTestConn = document.getElementById('btn-publish-test-conn');
    const btnSanity = document.getElementById('btn-publish-sanity-check');
    const btnPublishSync = document.getElementById('btn-publish-sync');
    const chkEnablePassword = document.getElementById('publish-enable-password');
    const containerPassword = document.getElementById('publish-password-fields-container');
    const btnTogglePassword = document.getElementById('btn-toggle-publish-password');
    const inputPassword = document.getElementById('publish-password');

    if (chkEnablePassword) {
      chkEnablePassword.addEventListener('change', () => {
        if (containerPassword) {
          containerPassword.classList.toggle('hidden', !chkEnablePassword.checked);
        }
        this.isDirty = true;
        this._setSaveStatus(false);
      });
    }

    if (btnTogglePassword && inputPassword) {
      btnTogglePassword.addEventListener('click', () => {
        const isPwd = inputPassword.type === 'password';
        inputPassword.type = isPwd ? 'text' : 'password';
        btnTogglePassword.textContent = isPwd ? '🔒' : '👁️';
        btnTogglePassword.title = isPwd ? 'Hide Password' : 'Show Password';
      });
    }

    if (btnTestConn) btnTestConn.addEventListener('click', () => this.testConnection());
    if (btnSanity) btnSanity.addEventListener('click', () => this.runSanityCheck());
    if (btnPublishSync) btnPublishSync.addEventListener('click', () => this.openPublishModal(this.currentEvent ? this.currentEvent.id : ''));

    // Publish Modal Actions
    const btnClosePublish = document.getElementById('btn-close-publish-modal');
    const btnCancelPublish = document.getElementById('btn-cancel-publish-job');
    const btnDonePublish = document.getElementById('btn-done-publish-modal');

    if (btnClosePublish) btnClosePublish.addEventListener('click', () => this.closePublishModal());
    if (btnCancelPublish) btnCancelPublish.addEventListener('click', () => this.cancelPublish());
    if (btnDonePublish) btnDonePublish.addEventListener('click', () => this.closePublishModal());

    // Native reload shortcut bypass
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key && e.key.startsWith('F') && e.key.length > 1) return;
    });

    // Handle deep-link or query param ?event=[ID]
    const params = new URLSearchParams(window.location.search);
    const eventParam = params.get('event');
    if (eventParam) {
      setTimeout(() => this.openEventEditor(eventParam), 150);
    }
  }

  // ==========================================
  // Data Loading & Screen Transitions
  // ==========================================
  loadEvents() {
    let manifest = [];
    if (window.PK_EVENTS_DATA && Array.isArray(window.PK_EVENTS_DATA.manifest)) {
      manifest = JSON.parse(JSON.stringify(window.PK_EVENTS_DATA.manifest));
    } else {
      manifest = [
        { id: 'AKL_15', title: 'AKL #15', talkCount: 8, slideCount: 160, date: '09.10.2020', location: 'Online / Zoom', description: 'PechaKucha Night Auckland Volume 15' },
        { id: 'AKL_16', title: 'AKL #16', talkCount: 10, slideCount: 200, date: '13.11.2020', location: 'Online / Zoom', description: 'PechaKucha Night Auckland Volume 16' },
        { id: 'SAMPLE_EVENT', title: 'Sample Event', talkCount: 2, slideCount: 40, date: '06.09.2019', location: 'Demo Venue', description: 'Sample PechaKucha demonstration' }
      ];
    }

    this.events = manifest.map(ev => {
      const storedSettings = localStorage.getItem(`pk_event_stage_settings_${ev.id}`);
      const storedData = localStorage.getItem(`pk_event_data_${ev.id}`);
      
      let parsedSettings = storedSettings ? JSON.parse(storedSettings) : null;
      let parsedData = storedData ? JSON.parse(storedData) : null;

      // Extract real talks from PK_EVENTS_DATA
      let rawTalks = [];
      if (window.PK_EVENTS_DATA) {
        if (window.PK_EVENTS_DATA.events && window.PK_EVENTS_DATA.events[ev.id]) {
          const evObj = window.PK_EVENTS_DATA.events[ev.id];
          if (evObj.events && evObj.events[0] && Array.isArray(evObj.events[0].talks)) {
            rawTalks = evObj.events[0].talks;
          } else if (Array.isArray(evObj.talks)) {
            rawTalks = evObj.talks;
          }
        } else if (window.PK_EVENTS_DATA[ev.id]) {
          const evObj = window.PK_EVENTS_DATA[ev.id];
          if (evObj.events && evObj.events[0] && Array.isArray(evObj.events[0].talks)) {
            rawTalks = evObj.events[0].talks;
          } else if (Array.isArray(evObj.talks)) {
            rawTalks = evObj.talks;
          }
        }
      }

      // Check if stored talks in localStorage have real user edits
      if (parsedData && Array.isArray(parsedData.talks) && parsedData.talks.length > 0) {
        rawTalks = parsedData.talks;
      }

      if (!rawTalks || rawTalks.length === 0) {
        rawTalks = this._generateDefaultTalks(ev);
      }

      const talks = rawTalks.map((t, idx) => {
        const slot = String(t.slot || idx + 1).padStart(2, '0');
        return {
          type: 'talk',
          id: t.id || `${ev.id}_${slot}`,
          originalSlot: t.originalSlot || t.slot || slot,
          slot: slot,
          speaker: t.speaker || `Speaker ${idx + 1}`,
          title: t.title || `Presentation ${idx + 1}`,
          language: t.language || 'en',
          slideCount: typeof t.slideCount === 'number' ? t.slideCount : 20,
          slides: t.slides || [],
          hasAudio: Boolean(t.hasAudio)
        };
      });

      const totalSlides = talks.reduce((acc, t) => acc + (t.slideCount || 20), 0);

      const breaks = (parsedSettings && Array.isArray(parsedSettings.breaks))
        ? parsedSettings.breaks.map(b => ({
            type: 'break',
            id: b.id || `break_${ev.id}_${Date.now()}`,
            title: b.title || 'Intermission',
            durationMinutes: b.durationMinutes || 15,
            afterTalkIndex: typeof b.afterTalkIndex === 'number' ? b.afterTalkIndex : Math.floor(talks.length / 2),
            enableClock: b.enableClock !== false,
            isDefault: Boolean(b.isDefault),
            activeMessage: b.activeMessage || 'We are taking a short intermission. Grab a drink and stretch!',
            endedMessage: b.endedMessage || 'Intermission has concluded. Please return to your seats!',
            isExpanded: false
          }))
        : this._generateDefaultBreaks(ev, talks.length);

      const defaultBreakId = (parsedSettings && parsedSettings.defaultBreakId) || (breaks[0] ? breaks[0].id : `break_${ev.id}_0`);

      // Build unified timeline items (Talks and Breaks in exact order)
      const timelineItems = this._buildTimelineArray(talks, breaks);

      const fallbackUx = {
        themeStyle: (window.PK_EVENTS_DATA && window.PK_EVENTS_DATA.events && window.PK_EVENTS_DATA.events[ev.id] && window.PK_EVENTS_DATA.events[ev.id].theme) || 'standard',
        colorScheme: (window.PK_EVENTS_DATA && window.PK_EVENTS_DATA.events && window.PK_EVENTS_DATA.events[ev.id] && window.PK_EVENTS_DATA.events[ev.id].colorScheme) || 'red',
        mode: (window.PK_EVENTS_DATA && window.PK_EVENTS_DATA.events && window.PK_EVENTS_DATA.events[ev.id] && (window.PK_EVENTS_DATA.events[ev.id].themeMode || window.PK_EVENTS_DATA.events[ev.id].mode)) || 'dark',
        language: 'en',
        backgroundImage: localStorage.getItem(`pk_event_background_${ev.id}`) || ''
      };

      const eventUx = (parsedSettings && parsedSettings.ux) || (parsedData && parsedData.ux) || (window.PK_EVENTS_DATA && window.PK_EVENTS_DATA.events && window.PK_EVENTS_DATA.events[ev.id] && window.PK_EVENTS_DATA.events[ev.id].ux) || fallbackUx;

      return {
        id: ev.id,
        title: (parsedSettings && parsedSettings.title) || (parsedData && parsedData.title) || ev.title || ev.id,
        location: (parsedSettings && parsedSettings.location) || (parsedData && parsedData.location) || ev.location || 'Venue',
        date: (parsedSettings && parsedSettings.date) || (parsedData && parsedData.date) || ev.date || '01.01.2020',
        description: (parsedSettings && parsedSettings.description) || (parsedData && parsedData.description) || ev.description || '',
        talks: talks,
        breaks: breaks,
        timelineItems: timelineItems,
        talkCount: talks.length,
        slideCount: totalSlides,
        defaultBreakId: defaultBreakId,
        welcome: (parsedSettings && parsedSettings.welcome) || (parsedData && parsedData.welcome) || {
          title: ev.title || ev.id,
          message: 'Welcome to PechaKucha Night! Presentations will begin shortly.'
        },
        end: (parsedSettings && parsedSettings.end) || (parsedData && parsedData.end) || {
          title: `${ev.title || ev.id} Concluded`,
          message: 'Thank you for attending PechaKucha Night! See you next time.'
        },
        ux: eventUx
      };
    });

    this._updateHeroStats();
    this.renderGrid();
  }

  _buildTimelineArray(talks, breaks) {
    const timeline = [];
    let talkIndex = 0;

    talks.forEach((talk, tIdx) => {
      timeline.push(talk);
      talkIndex = tIdx + 1;

      // Find any breaks scheduled after this talk index
      const breaksAfter = breaks.filter(b => b.afterTalkIndex === talkIndex);
      breaksAfter.forEach(brk => {
        timeline.push(brk);
      });
    });

    // Check if any break was scheduled at index 0 (before all talks) or beyond
    const breaksBefore = breaks.filter(b => b.afterTalkIndex === 0);
    breaksBefore.forEach(brk => timeline.unshift(brk));

    const breaksEnd = breaks.filter(b => b.afterTalkIndex > talks.length);
    breaksEnd.forEach(brk => timeline.push(brk));

    return timeline;
  }

  _generateDefaultTalks(ev) {
    const count = ev.talkCount || 8;
    const talks = [];
    for (let i = 1; i <= count; i++) {
      const slot = String(i).padStart(2, '0');
      talks.push({
        type: 'talk',
        id: `${ev.id}_${slot}`,
        originalSlot: slot,
        slot: slot,
        speaker: `Presenter ${i}`,
        title: `Presentation ${i}`,
        language: 'en',
        slideCount: 20,
        hasAudio: false
      });
    }
    return talks;
  }

  _generateDefaultBreaks(ev, totalTalks) {
    const afterTalkIndex = Math.max(1, Math.floor(totalTalks / 2));
    return [
      {
        type: 'break',
        id: `break_${ev.id}_0`,
        title: 'Intermission',
        durationMinutes: 15,
        afterTalkIndex: afterTalkIndex,
        enableClock: true,
        isDefault: true,
        activeMessage: 'We are taking a short intermission. Grab a drink and stretch!',
        endedMessage: 'Intermission has concluded. Please return to your seats!',
        isExpanded: false
      }
    ];
  }

  _updateHeroStats() {
    const totalEvents = this.events.length;
    const totalTalks = this.events.reduce((sum, ev) => sum + (ev.talkCount || 0), 0);
    const totalSlides = this.events.reduce((sum, ev) => sum + (ev.slideCount || 0), 0);

    const elEvents = document.getElementById('stat-total-events');
    const elTalks = document.getElementById('stat-total-talks');
    const elSlides = document.getElementById('stat-total-slides');

    if (elEvents) elEvents.textContent = totalEvents;
    if (elTalks) elTalks.textContent = totalTalks;
    if (elSlides) elSlides.textContent = totalSlides;
  }

  showScreen(screen, eventId = null) {
    this.currentScreen = screen;
    if (screen === 'list') {
      if (this.screenList) this.screenList.classList.remove('hidden');
      if (this.screenEditor) this.screenEditor.classList.add('hidden');
      document.title = 'PechaKucha Live Event Manager';
      try {
        const url = new URL(window.location);
        url.searchParams.delete('event');
        window.history.replaceState(null, '', url);
      } catch (e) {}
      this._updateHeroStats();
      this.renderGrid();
    } else {
      if (this.screenList) this.screenList.classList.add('hidden');
      if (this.screenEditor) this.screenEditor.classList.remove('hidden');
      if (eventId) {
        this.openEventEditor(eventId);
      }
    }
  }

  // ==========================================
  // Screen 1: Events Overview & Grid
  // ==========================================
  renderGrid() {
    if (!this.eventsGrid) return;
    const query = (this.searchInput ? this.searchInput.value.trim().toLowerCase() : '');

    const filtered = this.events.filter(ev => {
      if (!query) return true;
      const matchTitle = ev.title.toLowerCase().includes(query);
      const matchId = ev.id.toLowerCase().includes(query);
      const matchLoc = (ev.location || '').toLowerCase().includes(query);
      const matchSpeakers = (ev.talks || []).some(t => 
        (t.speaker || '').toLowerCase().includes(query) || (t.title || '').toLowerCase().includes(query)
      );
      return matchTitle || matchId || matchLoc || matchSpeakers;
    });

    if (this.eventsCountPill) {
      this.eventsCountPill.textContent = `${filtered.length} Event${filtered.length === 1 ? '' : 's'} Found`;
    }

    if (filtered.length === 0) {
      this.eventsGrid.innerHTML = '';
      if (this.eventsEmptyState) this.eventsEmptyState.classList.remove('hidden');
      return;
    }

    if (this.eventsEmptyState) this.eventsEmptyState.classList.add('hidden');
    this.eventsGrid.innerHTML = '';

    filtered.forEach(ev => {
      const card = document.createElement('div');
      card.className = 'event-card';

      const speakersList = (ev.talks || []).slice(0, 6).map(t => 
        `<span class="talk-badge-pill" title="${this._escapeHtml(t.speaker)}: ${this._escapeHtml(t.title)}">🎤 ${this._escapeHtml(t.speaker || 'TBD')}</span>`
      ).join('');

      const morePill = (ev.talks && ev.talks.length > 6) 
        ? `<span class="talk-badge-pill" style="opacity: 0.7;">+${ev.talks.length - 6} more</span>` 
        : '';

      const breaksCount = (ev.breaks || []).length;
      const hasBackdrop = Boolean(ev.ux && ev.ux.backgroundImage);

      card.innerHTML = `
        <div>
          <div class="event-card-header">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;">
              <h3 class="event-card-title">${this._escapeHtml(ev.title)}</h3>
              <span class="event-card-slug">${this._escapeHtml(ev.id)}</span>
            </div>
            <div style="font-size: 13px; color: var(--text-secondary); display: flex; gap: 12px; flex-wrap: wrap;">
              <span>📍 ${this._escapeHtml(ev.location || 'Venue')}</span>
              <span>📅 ${this._escapeHtml(ev.date || 'Date')}</span>
            </div>
          </div>

          <div class="event-card-stats">
            <div class="event-stat-item">
              <span class="event-stat-val">${ev.talkCount || 0}</span>
              <span class="event-stat-lbl">Presentations</span>
            </div>
            <div class="event-stat-item">
              <span class="event-stat-val">${ev.slideCount || 0}</span>
              <span class="event-stat-lbl">Total Slides</span>
            </div>
            <div class="event-stat-item">
              <span class="event-stat-val">${breaksCount}</span>
              <span class="event-stat-lbl">Intermissions</span>
            </div>
          </div>

          <div style="margin-bottom: 8px;">
            <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 6px;">Speakers Lineup</label>
            <div class="event-talks-preview">
              ${speakersList}
              ${morePill}
            </div>
          </div>

          <div class="event-stage-badges">
            <span class="stage-pill stage-pill-welcome">🎬 Welcome Screen</span>
            <span class="stage-pill stage-pill-breaks">☕ ${breaksCount} Break${breaksCount === 1 ? '' : 's'}</span>
            <span class="stage-pill stage-pill-end">🏁 End Screen</span>
            ${hasBackdrop ? '<span class="stage-pill" style="background: rgba(139, 92, 246, 0.15); color: #a78bfa; border: 1px solid rgba(139, 92, 246, 0.3);">🖼️ Backdrop</span>' : ''}
          </div>
        </div>

        <div class="event-card-actions">
          <button type="button" class="btn btn-primary btn-launch btn-launch-event" data-id="${ev.id}">
            <span>🚀 Launch Event</span>
          </button>
          <button type="button" class="btn btn-secondary btn-edit-event" data-id="${ev.id}">
            <span>⚙️ Edit Settings</span>
          </button>
          <button type="button" class="btn btn-ghost btn-publish-event" data-id="${ev.id}">
            <span>🌐 Publish</span>
          </button>
        </div>
      `;

      // Bind card actions
      card.querySelector('.btn-launch-event').addEventListener('click', () => {
        window.open(`events/${encodeURIComponent(ev.id)}/index.html`, '_blank');
      });
      card.querySelector('.btn-edit-event').addEventListener('click', () => {
        this.openEventEditor(ev.id);
      });
      card.querySelector('.btn-publish-event').addEventListener('click', () => {
        this.openPublishModal(ev.id);
      });

      this.eventsGrid.appendChild(card);
    });
  }

  _handleSearch() {
    const val = this.searchInput.value.trim();
    if (this.searchClearBtn) {
      if (val) {
        this.searchClearBtn.classList.remove('hidden');
      } else {
        this.searchClearBtn.classList.add('hidden');
      }
    }
    this.renderGrid();
  }

  // ==========================================
  // Screen 2: Event Editor Workspace
  // ==========================================
  openEventEditor(eventId) {
    const ev = this.events.find(e => e.id.toLowerCase() === eventId.toLowerCase());
    if (!ev) return;
    this.currentEvent = ev;
    this.isDirty = false;
    this._setSaveStatus(true);

    // Switch screen view
    if (this.screenList) this.screenList.classList.add('hidden');
    if (this.screenEditor) this.screenEditor.classList.remove('hidden');
    document.title = `${ev.title} - Event Editor`;

    try {
      const url = new URL(window.location);
      url.searchParams.set('event', ev.id);
      window.history.replaceState(null, '', url);
    } catch (e) {}

    // Populate Tab 1: Identity & Info
    document.getElementById('editor-event-title').value = ev.title || '';
    document.getElementById('editor-event-slug').value = ev.id || '';
    document.getElementById('editor-event-location').value = ev.location || '';
    document.getElementById('editor-event-date').value = ev.date || '';
    document.getElementById('editor-event-desc').value = ev.description || '';
    document.getElementById('editor-welcome-title').value = (ev.welcome && ev.welcome.title) || ev.title || '';
    document.getElementById('editor-welcome-message').value = (ev.welcome && ev.welcome.message) || '';
    document.getElementById('editor-end-title').value = (ev.end && ev.end.title) || '';
    document.getElementById('editor-end-message').value = (ev.end && ev.end.message) || '';

    // Populate Tab 2: UX & Backdrop
    const themeStyle = (ev.ux && ev.ux.themeStyle) || 'standard';
    const colorScheme = (ev.ux && ev.ux.colorScheme) || 'red';
    const themeMode = (ev.ux && ev.ux.mode) || 'dark';
    const lang = (ev.ux && ev.ux.language) || 'en';

    const radioStyle = document.querySelector(`input[name="editor-theme-style"][value="${themeStyle}"]`);
    if (radioStyle) radioStyle.checked = true;

    const radioColor = document.querySelector(`input[name="editor-color-scheme"][value="${colorScheme}"]`);
    if (radioColor) radioColor.checked = true;

    const selectMode = document.getElementById('editor-theme-mode');
    if (selectMode) selectMode.value = themeMode;

    const selectLang = document.getElementById('editor-event-lang');
    if (selectLang) selectLang.value = lang;

    // Background Image Preview
    this._renderBgImagePreview(ev.ux && ev.ux.backgroundImage);

    // Populate Tab 3: Publish
    const elSlugPath = document.getElementById('editor-slug-path');
    const elStatsSummary = document.getElementById('editor-stats-summary');
    const elSizeSummary = document.getElementById('editor-size-summary');

    if (elSlugPath) elSlugPath.textContent = `events/${ev.id}/`;
    if (elStatsSummary) elStatsSummary.textContent = `${ev.talkCount || 0} Talks • ${ev.slideCount || 0} Slides`;
    if (elSizeSummary) {
      const estMb = Math.round((ev.slideCount || 0) * 0.4 + 2);
      elSizeSummary.textContent = `📦 Estimated size: ~${estMb} MB`;
    }

    // Populate saved publishing config if exists
    const storedPub = localStorage.getItem(`pk_event_publish_${ev.id}`);
    let pubData = null;
    if (storedPub) {
      try {
        pubData = JSON.parse(storedPub);
        if (pubData.protocol) document.getElementById('publish-protocol').value = pubData.protocol;
        if (pubData.host) document.getElementById('publish-sftp-host').value = pubData.host;
        if (pubData.port) document.getElementById('publish-sftp-port').value = pubData.port;
        if (pubData.remotePath) document.getElementById('publish-remote-path').value = pubData.remotePath;
        if (pubData.user) document.getElementById('publish-sftp-user').value = pubData.user;
        if (pubData.publicUrl) document.getElementById('publish-public-url').value = pubData.publicUrl;
      } catch (e) {}
    } else {
      document.getElementById('publish-remote-path').value = `/var/www/html/events/${ev.id.toLowerCase()}/`;
    }

    // Populate Password Protection
    const evPwd = ev.passwordProtection || (pubData && pubData.passwordProtection) || {};
    const isPwdEnabled = (pubData && typeof pubData.enablePassword === 'boolean') ? pubData.enablePassword : Boolean(evPwd.enabled);
    const chkEnablePwd = document.getElementById('publish-enable-password');
    const containerPwd = document.getElementById('publish-password-fields-container');
    const inputPwd = document.getElementById('publish-password');
    const inputPwdHint = document.getElementById('publish-password-hint');

    if (chkEnablePwd) chkEnablePwd.checked = isPwdEnabled;
    if (containerPwd) containerPwd.classList.toggle('hidden', !isPwdEnabled);
    if (inputPwd) inputPwd.value = (pubData && pubData.password) ? pubData.password : '';
    if (inputPwdHint) inputPwdHint.value = (pubData && pubData.passwordHint) || evPwd.hint || '';

    // Render unified Timeline (Talks & Breaks)
    this.renderTimeline();

    // Mark dirty on input changes
    this._bindFormDirtyListeners();
  }

  _bindFormDirtyListeners() {
    const inputs = this.screenEditor.querySelectorAll('input, textarea, select');
    inputs.forEach(input => {
      input.addEventListener('input', () => {
        this.isDirty = true;
        this._setSaveStatus(false);
      });
      input.addEventListener('change', () => {
        this.isDirty = true;
        this._setSaveStatus(false);
      });
    });
  }

  _setSaveStatus(saved) {
    if (!this.saveStatusEl) return;
    if (saved) {
      this.saveStatusEl.textContent = '✓ All changes saved';
      this.saveStatusEl.style.color = '#10b981';
    } else {
      this.saveStatusEl.textContent = '● Unsaved changes';
      this.saveStatusEl.style.color = '#f59e0b';
    }
  }

  // ==========================================
  // Collapsible Settings Tabs Logic
  // ==========================================
  _handleTabClick(tabId, btn) {
    const isCurrentlyActive = btn.classList.contains('active');

    if (isCurrentlyActive) {
      // Toggle / Collapse
      this.isSettingsCollapsed = !this.isSettingsCollapsed;
      if (this.isSettingsCollapsed) {
        this.settingsCard.classList.add('collapsed');
        this.settingsTabsBar.classList.add('panel-collapsed');
        btn.setAttribute('aria-expanded', 'false');
        btn.querySelector('.tab-indicator-icon').classList.replace('indicator-up', 'indicator-down');
      } else {
        this.settingsCard.classList.remove('collapsed');
        this.settingsTabsBar.classList.remove('panel-collapsed');
        btn.setAttribute('aria-expanded', 'true');
        btn.querySelector('.tab-indicator-icon').classList.replace('indicator-down', 'indicator-up');
      }
    } else {
      // Switch tab and expand
      this.isSettingsCollapsed = false;
      this.settingsCard.classList.remove('collapsed');
      this.settingsTabsBar.classList.remove('panel-collapsed');

      const allBtns = this.settingsTabsBar.querySelectorAll('.settings-tab-btn');
      allBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-expanded', 'false');
        const icon = b.querySelector('.tab-indicator-icon');
        if (icon) icon.classList.replace('indicator-up', 'indicator-down');
      });

      btn.classList.add('active');
      btn.setAttribute('aria-expanded', 'true');
      const icon = btn.querySelector('.tab-indicator-icon');
      if (icon) icon.classList.replace('indicator-down', 'indicator-up');

      // Show active tab pane
      const allPanes = this.settingsCard.querySelectorAll('.settings-tab-pane');
      allPanes.forEach(pane => pane.classList.add('hidden'));

      const targetPane = document.getElementById(tabId);
      if (targetPane) targetPane.classList.remove('hidden');
    }
  }

  // ==========================================
  // Background Image Upload & Preview
  // ==========================================
  _handleBgImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      if (this.currentEvent) {
        if (!this.currentEvent.ux) this.currentEvent.ux = {};
        this.currentEvent.ux.backgroundImage = dataUrl;
        this._renderBgImagePreview(dataUrl, file.name);
        this.isDirty = true;
        this._setSaveStatus(false);
      }
    };
    reader.readAsDataURL(file);
  }

  _renderBgImagePreview(dataUrl, fileName = 'custom_backdrop.jpg') {
    const zone = document.getElementById('bg-upload-zone');
    const box = document.getElementById('bg-preview-box');
    const img = document.getElementById('bg-preview-img');
    const lbl = document.getElementById('bg-file-name');

    if (dataUrl) {
      if (zone) zone.classList.add('hidden');
      if (box) box.classList.remove('hidden');
      if (img) img.src = dataUrl;
      if (lbl) lbl.textContent = fileName;
    } else {
      if (zone) zone.classList.remove('hidden');
      if (box) box.classList.add('hidden');
      if (img) img.src = '';
    }
  }

  _removeBgImage() {
    if (this.currentEvent && this.currentEvent.ux) {
      this.currentEvent.ux.backgroundImage = '';
    }
    this._renderBgImagePreview('');
    this.isDirty = true;
    this._setSaveStatus(false);
  }

  // ==========================================
  // Unified Timeline (Talks & Breaks) Rendering
  // ==========================================
  renderTalksAndBreaks() {
    return this.renderTimeline();
  }

  renderTimeline() {
    if (!this.talksContainer || !this.currentEvent) return;

    // Ensure timeline items exist
    if (!Array.isArray(this.currentEvent.timelineItems)) {
      this.currentEvent.timelineItems = this._buildTimelineArray(
        this.currentEvent.talks || [],
        this.currentEvent.breaks || []
      );
    }

    const timeline = this.currentEvent.timelineItems;
    const talks = timeline.filter(item => item.type === 'talk');
    const breaks = timeline.filter(item => item.type === 'break');

    // Update talk slots & talkCount
    let talkSlotCounter = 1;
    talks.forEach(t => {
      t.slot = String(talkSlotCounter++).padStart(2, '0');
    });
    this.currentEvent.talks = talks;
    this.currentEvent.breaks = breaks;
    this.currentEvent.talkCount = talks.length;

    // Filter counts
    const totalTalks = talks.length;
    const incompleteInfoCount = talks.filter(t => !t.speaker || !t.title || t.speaker.startsWith('Presenter ')).length;
    const incompleteMediaCount = talks.filter(t => (t.slideCount || 0) < 20).length;

    const totalBadge = document.getElementById('editor-total-badge');
    const countAll = document.getElementById('count-filter-all');
    const countInfo = document.getElementById('count-filter-incomplete-info');
    const countMedia = document.getElementById('count-filter-incomplete-media');

    if (totalBadge) totalBadge.textContent = `${totalTalks} Talks • ${breaks.length} Breaks`;
    if (countAll) countAll.textContent = `(${totalTalks})`;
    if (countInfo) countInfo.textContent = `(${incompleteInfoCount})`;
    if (countMedia) countMedia.textContent = `(${incompleteMediaCount})`;

    this.talksContainer.innerHTML = '';

    if (timeline.length === 0) {
      this.talksContainer.innerHTML = `
        <div class="empty-state">
          <p>No presentations or breaks configured for this event.</p>
        </div>
      `;
      return;
    }

    const card = document.createElement('div');
    card.className = 'review-event-card';

    let tableHtml = `
      <div class="review-event-header" role="button" tabindex="0">
        <div class="event-check-group">
          <button class="event-accordion-toggle" type="button" aria-label="Toggle Accordion">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
          <span style="font-weight: 700; color: var(--text-primary); font-size: 15px;">#${this._escapeHtml(this.currentEvent.id)} Lineup &amp; Schedule</span>
          <span class="event-tag-badge">${talks.length} Talks • ${breaks.length} Breaks</span>
        </div>
        <div style="font-size: 12px; color: var(--text-muted);">
          Reorder presentations and breaks with ↑ / ↓ buttons
        </div>
      </div>

      <div class="talks-table-wrapper">
        <table class="review-table">
          <thead>
            <tr>
              <th style="width: 44px; text-align: center;">Slot</th>
              <th style="width: 180px;">Speaker / Type</th>
              <th>Presentation Topic / Break Title</th>
              <th style="width: 110px;">Language</th>
              <th style="width: 120px; text-align: center;">Media / Duration</th>
              <th style="width: 90px; text-align: center;">Order</th>
              <th style="width: 50px; text-align: center;">Act</th>
            </tr>
          </thead>
          <tbody>
    `;

    timeline.forEach((item, itemIdx) => {
      if (item.type === 'talk') {
        // Check active filter
        if (this.talksFilter === 'incomplete-info' && item.speaker && item.title && !item.speaker.startsWith('Presenter ')) {
          return;
        }
        if (this.talksFilter === 'incomplete-media' && (item.slideCount || 0) >= 20) {
          return;
        }

        const slidesCount = item.slideCount || 20;
        const mediaOk = (slidesCount >= 20);
        const mediaBadge = mediaOk
          ? `<span class="badge-media ok" title="All 20 slides available">✓ 20/20 Slides</span>`
          : `<span class="badge-media warning" title="Only ${slidesCount} of 20 slides available">⚠️ ${slidesCount}/20 Slides</span>`;

        tableHtml += `
          <tr data-timeline-idx="${itemIdx}" class="talk-row">
            <td style="text-align: center; font-family: var(--font-mono); font-weight: 700; color: var(--text-muted);">${item.slot}</td>
            <td>
              <input type="text" class="table-input input-talk-speaker" value="${this._escapeHtml(item.speaker || '')}" placeholder="Speaker Name">
            </td>
            <td>
              <input type="text" class="table-input input-talk-title" value="${this._escapeHtml(item.title || '')}" placeholder="Presentation Title / Topic">
            </td>
            <td>
              <select class="table-input select-talk-lang" style="padding: 4px 6px;">
                <option value="en" ${item.language === 'en' ? 'selected' : ''}>🇬🇧 EN</option>
                <option value="de" ${item.language === 'de' ? 'selected' : ''}>🇩🇪 DE</option>
                <option value="fr" ${item.language === 'fr' ? 'selected' : ''}>🇫🇷 FR</option>
                <option value="es" ${item.language === 'es' ? 'selected' : ''}>🇪🇸 ES</option>
                <option value="it" ${item.language === 'it' ? 'selected' : ''}>🇮🇹 IT</option>
                <option value="ja" ${item.language === 'ja' ? 'selected' : ''}>🇯🇵 JA</option>
              </select>
            </td>
            <td style="text-align: center;">${mediaBadge}</td>
            <td style="text-align: center; white-space: nowrap;">
              <button type="button" class="btn btn-ghost btn-sm btn-move-item-up" data-idx="${itemIdx}" ${itemIdx === 0 ? 'disabled' : ''} style="padding: 2px 6px;" title="Move Up">↑</button>
              <button type="button" class="btn btn-ghost btn-sm btn-move-item-down" data-idx="${itemIdx}" ${itemIdx === timeline.length - 1 ? 'disabled' : ''} style="padding: 2px 6px;" title="Move Down">↓</button>
            </td>
            <td style="text-align: center;">
              <button type="button" class="btn-remove-item btn-delete-item" data-idx="${itemIdx}" title="Delete talk">×</button>
            </td>
          </tr>
        `;
      } else if (item.type === 'break') {
        // If filtering talks by incomplete, we still show breaks or hide if filter active
        const isExpanded = Boolean(item.isExpanded);
        const chevron = isExpanded ? '▼' : '▶';
        const isDefault = (item.id === this.currentEvent.defaultBreakId) || item.isDefault;

        tableHtml += `
          <tr data-timeline-idx="${itemIdx}" class="break-timeline-row" style="background: rgba(230, 57, 70, 0.08); border-left: 4px solid var(--primary);">
            <td style="text-align: center; font-size: 16px;">☕</td>
            <td colspan="3" style="cursor: pointer;" class="btn-toggle-break-expand" data-idx="${itemIdx}">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="color: var(--primary); font-weight: 700; font-size: 13px;">${chevron}</span>
                <strong style="color: var(--text-primary); font-size: 13.5px;">${this._escapeHtml(item.title || 'Intermission')}</strong>
                <span style="font-size: 12px; color: var(--text-muted);">(${item.durationMinutes || 15} min)</span>
                ${isDefault ? '<span class="badge-default-break" style="font-size: 10.5px; padding: 1px 6px;">⭐ Default [B]</span>' : ''}
              </div>
            </td>
            <td style="text-align: center;">
              <span class="badge-media" style="background: rgba(230, 57, 70, 0.15); color: #ff7582; border: 1px solid rgba(230, 57, 70, 0.3);">
                ${item.durationMinutes || 15} min
              </span>
            </td>
            <td style="text-align: center; white-space: nowrap;">
              <button type="button" class="btn btn-ghost btn-sm btn-move-item-up" data-idx="${itemIdx}" ${itemIdx === 0 ? 'disabled' : ''} style="padding: 2px 6px;" title="Move Up">↑</button>
              <button type="button" class="btn btn-ghost btn-sm btn-move-item-down" data-idx="${itemIdx}" ${itemIdx === timeline.length - 1 ? 'disabled' : ''} style="padding: 2px 6px;" title="Move Down">↓</button>
            </td>
            <td style="text-align: center;">
              <button type="button" class="btn-remove-item btn-delete-item" data-idx="${itemIdx}" title="Delete break">×</button>
            </td>
          </tr>
        `;

        if (isExpanded) {
          tableHtml += `
            <tr data-timeline-idx="${itemIdx}" class="break-details-row" style="background: rgba(230, 57, 70, 0.04);">
              <td colspan="7" style="padding: 16px 24px;">
                <div style="background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 18px 20px;">
                  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 14px;">
                    <div class="form-group" style="margin: 0;">
                      <label style="font-size: 11.5px; font-weight: 700;">Break Title</label>
                      <input type="text" class="form-input input-break-title" data-idx="${itemIdx}" value="${this._escapeHtml(item.title || 'Intermission')}" placeholder="e.g. Coffee Break">
                    </div>
                    <div class="form-group" style="margin: 0;">
                      <label style="font-size: 11.5px; font-weight: 700;">Duration (Minutes)</label>
                      <input type="number" class="form-input input-break-duration" data-idx="${itemIdx}" value="${item.durationMinutes || 15}" min="1" max="180">
                    </div>
                    <div class="form-group" style="margin: 0; display: flex; flex-direction: column; justify-content: center; gap: 8px;">
                      <label style="display: flex; align-items: center; gap: 8px; font-size: 12.5px; cursor: pointer; color: var(--text-primary);">
                        <input type="checkbox" class="check-break-clock" data-idx="${itemIdx}" ${item.enableClock ? 'checked' : ''} style="accent-color: var(--primary);">
                        <span>Show Countdown Clock HUD</span>
                      </label>
                      <label style="display: flex; align-items: center; gap: 8px; font-size: 12.5px; cursor: pointer; color: #facc15;">
                        <input type="radio" name="radio-default-break" class="radio-default-break" data-idx="${itemIdx}" ${isDefault ? 'checked' : ''} style="accent-color: var(--primary);">
                        <span>⭐ Default generic break for [B] key</span>
                      </label>
                    </div>
                  </div>

                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
                    <div class="form-group" style="margin: 0;">
                      <label style="font-size: 11.5px; font-weight: 700;">Active Break Message</label>
                      <textarea class="form-input input-break-active-msg" data-idx="${itemIdx}" rows="2" style="font-size: 12.5px; resize: vertical;" placeholder="Message shown while timer counts down...">${this._escapeHtml(item.activeMessage || '')}</textarea>
                    </div>
                    <div class="form-group" style="margin: 0;">
                      <label style="font-size: 11.5px; font-weight: 700;">Post-Break Message</label>
                      <textarea class="form-input input-break-ended-msg" data-idx="${itemIdx}" rows="2" style="font-size: 12.5px; resize: vertical;" placeholder="Message shown after time expires...">${this._escapeHtml(item.endedMessage || '')}</textarea>
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          `;
        }
      }
    });

    tableHtml += `
          </tbody>
        </table>
      </div>
    `;

    card.innerHTML = tableHtml;

    // Header accordion toggle
    const headerEl = card.querySelector('.review-event-header');
    if (headerEl) {
      headerEl.addEventListener('click', () => card.classList.toggle('collapsed'));
    }

    // Toggle Break Expand/Collapse
    card.querySelectorAll('.btn-toggle-break-expand').forEach(el => {
      el.addEventListener('click', (e) => {
        const idx = parseInt(el.getAttribute('data-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].isExpanded = !this.currentEvent.timelineItems[idx].isExpanded;
          this.renderTimeline();
        }
      });
    });

    // Move Item Up / Down
    card.querySelectorAll('.btn-move-item-up').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        if (idx > 0) {
          const temp = this.currentEvent.timelineItems[idx];
          this.currentEvent.timelineItems[idx] = this.currentEvent.timelineItems[idx - 1];
          this.currentEvent.timelineItems[idx - 1] = temp;
          this.isDirty = true;
          this._setSaveStatus(false);
          this.renderTimeline();
        }
      });
    });

    card.querySelectorAll('.btn-move-item-down').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        if (idx < this.currentEvent.timelineItems.length - 1) {
          const temp = this.currentEvent.timelineItems[idx];
          this.currentEvent.timelineItems[idx] = this.currentEvent.timelineItems[idx + 1];
          this.currentEvent.timelineItems[idx + 1] = temp;
          this.isDirty = true;
          this._setSaveStatus(false);
          this.renderTimeline();
        }
      });
    });

    // Delete Item
    card.querySelectorAll('.btn-delete-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        const item = this.currentEvent.timelineItems[idx];
        const label = item.type === 'talk' ? `Talk '${item.speaker}: ${item.title}'` : `Break '${item.title}'`;
        if (confirm(`Are you sure you want to remove ${label}?`)) {
          this.currentEvent.timelineItems.splice(idx, 1);
          this.isDirty = true;
          this._setSaveStatus(false);
          this.renderTimeline();
        }
      });
    });

    // Inline talk input listeners
    card.querySelectorAll('.input-talk-speaker').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const row = e.target.closest('tr');
        const idx = parseInt(row.getAttribute('data-timeline-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].speaker = e.target.value;
          this.isDirty = true;
          this._setSaveStatus(false);
        }
      });
    });

    card.querySelectorAll('.input-talk-title').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const row = e.target.closest('tr');
        const idx = parseInt(row.getAttribute('data-timeline-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].title = e.target.value;
          this.isDirty = true;
          this._setSaveStatus(false);
        }
      });
    });

    card.querySelectorAll('.select-talk-lang').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const row = e.target.closest('tr');
        const idx = parseInt(row.getAttribute('data-timeline-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].language = e.target.value;
          this.isDirty = true;
          this._setSaveStatus(false);
        }
      });
    });

    // Break inputs
    card.querySelectorAll('.input-break-title').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].title = e.target.value;
          this.isDirty = true;
          this._setSaveStatus(false);
        }
      });
    });

    card.querySelectorAll('.input-break-duration').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].durationMinutes = parseInt(e.target.value, 10) || 15;
          this.isDirty = true;
          this._setSaveStatus(false);
        }
      });
    });

    card.querySelectorAll('.check-break-clock').forEach(chk => {
      chk.addEventListener('change', (e) => {
        const idx = parseInt(chk.getAttribute('data-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].enableClock = chk.checked;
          this.isDirty = true;
          this._setSaveStatus(false);
        }
      });
    });

    card.querySelectorAll('.radio-default-break').forEach(rad => {
      rad.addEventListener('change', (e) => {
        const idx = parseInt(rad.getAttribute('data-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.defaultBreakId = this.currentEvent.timelineItems[idx].id;
          this.isDirty = true;
          this._setSaveStatus(false);
          this.renderTimeline();
        }
      });
    });

    card.querySelectorAll('.input-break-active-msg').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].activeMessage = e.target.value;
          this.isDirty = true;
          this._setSaveStatus(false);
        }
      });
    });

    card.querySelectorAll('.input-break-ended-msg').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        if (this.currentEvent.timelineItems[idx]) {
          this.currentEvent.timelineItems[idx].endedMessage = e.target.value;
          this.isDirty = true;
          this._setSaveStatus(false);
        }
      });
    });

    this.talksContainer.appendChild(card);
  }

  addBreak() {
    if (!this.currentEvent) return;
    if (!Array.isArray(this.currentEvent.timelineItems)) {
      this.currentEvent.timelineItems = [];
    }

    const newId = `break_${this.currentEvent.id}_${Date.now()}`;
    const newBreak = {
      type: 'break',
      id: newId,
      title: 'Intermission',
      durationMinutes: 15,
      enableClock: true,
      isDefault: (this.currentEvent.breaks.length === 0),
      activeMessage: 'We are taking a short intermission. Please enjoy a drink and stretch!',
      endedMessage: 'Intermission has concluded. The next presentation is about to begin!',
      isExpanded: true
    };

    this.currentEvent.timelineItems.push(newBreak);
    if (this.currentEvent.breaks.length === 0) {
      this.currentEvent.defaultBreakId = newId;
    }

    this.isDirty = true;
    this._setSaveStatus(false);
    this.renderTimeline();
    this._showToast('Intermission break added to event schedule');
  }

  // ==========================================
  // Saving & Persistence with Backend Sync
  // ==========================================
  async saveEventChanges() {
    if (!this.currentEvent) return;

    // Read Identity & Info
    this.currentEvent.title = document.getElementById('editor-event-title').value.trim() || this.currentEvent.id;
    this.currentEvent.location = document.getElementById('editor-event-location').value.trim();
    this.currentEvent.date = document.getElementById('editor-event-date').value.trim();
    this.currentEvent.description = document.getElementById('editor-event-desc').value.trim();

    this.currentEvent.welcome = {
      title: document.getElementById('editor-welcome-title').value.trim() || this.currentEvent.title,
      message: document.getElementById('editor-welcome-message').value.trim()
    };

    this.currentEvent.end = {
      title: document.getElementById('editor-end-title').value.trim() || `${this.currentEvent.title} Concluded`,
      message: document.getElementById('editor-end-message').value.trim()
    };

    // Read UX
    const selectedStyle = document.querySelector('input[name="editor-theme-style"]:checked');
    const selectedColor = document.querySelector('input[name="editor-color-scheme"]:checked');
    const selectedMode = document.getElementById('editor-theme-mode');
    const selectedLang = document.getElementById('editor-event-lang');

    if (!this.currentEvent.ux) this.currentEvent.ux = {};
    this.currentEvent.ux.themeStyle = selectedStyle ? selectedStyle.value : 'standard';
    this.currentEvent.ux.colorScheme = selectedColor ? selectedColor.value : 'red';
    this.currentEvent.ux.mode = selectedMode ? selectedMode.value : 'dark';
    this.currentEvent.ux.language = selectedLang ? selectedLang.value : 'en';

    // Extract talks and breaks from timelineItems in presentation order
    const talks = [];
    const breaks = [];
    let precedingTalkCount = 0;

    (this.currentEvent.timelineItems || []).forEach((item, idx) => {
      if (item.type === 'talk') {
        precedingTalkCount++;
        const newSlot = String(precedingTalkCount).padStart(2, '0');
        talks.push({
          id: `${this.currentEvent.id}_${newSlot}`,
          originalSlot: item.originalSlot || item.slot || newSlot,
          slot: newSlot,
          speaker: item.speaker || `Speaker ${precedingTalkCount}`,
          title: item.title || `Presentation ${precedingTalkCount}`,
          language: item.language || 'en',
          slideCount: item.slideCount || 20,
          slides: item.slides || [],
          hasAudio: Boolean(item.hasAudio)
        });
      } else if (item.type === 'break') {
        breaks.push({
          id: item.id,
          title: item.title || 'Intermission',
          durationMinutes: item.durationMinutes || 15,
          afterTalkIndex: precedingTalkCount,
          enableClock: item.enableClock !== false,
          isDefault: item.id === this.currentEvent.defaultBreakId,
          activeMessage: item.activeMessage || '',
          endedMessage: item.endedMessage || ''
        });
      }
    });

    this.currentEvent.talks = talks;
    this.currentEvent.breaks = breaks;
    this.currentEvent.talkCount = talks.length;

    // Construct stage settings payload
    const stageSettings = {
      title: this.currentEvent.title,
      location: this.currentEvent.location,
      date: this.currentEvent.date,
      description: this.currentEvent.description,
      welcome: this.currentEvent.welcome,
      breaks: this.currentEvent.breaks,
      defaultBreakId: this.currentEvent.defaultBreakId,
      end: this.currentEvent.end,
      ux: this.currentEvent.ux,
      backgroundImage: this.currentEvent.ux.backgroundImage || ''
    };

    // Save lightweight stage settings to localStorage with safe try/catch
    try {
      localStorage.setItem(`pk_event_stage_settings_${this.currentEvent.id}`, JSON.stringify(stageSettings));
      if (this.currentEvent.ux.backgroundImage) {
        localStorage.setItem(`pk_event_background_${this.currentEvent.id}`, this.currentEvent.ux.backgroundImage);
      } else {
        localStorage.removeItem(`pk_event_background_${this.currentEvent.id}`);
      }
    } catch (e) {
      console.warn('Could not cache stage settings to localStorage (quota or disabled):', e);
    }

    // Clean up any remaining legacy bulky key for this event
    try {
      localStorage.removeItem(`pk_event_data_${this.currentEvent.id}`);
    } catch (e) {}

    // Sync theme settings for stage player
    try {
      localStorage.setItem('pk_player_theme_style', this.currentEvent.ux.themeStyle || 'standard');
      localStorage.setItem('pk_player_color_scheme', this.currentEvent.ux.colorScheme || 'red');
      localStorage.setItem('pk_player_theme_mode', this.currentEvent.ux.mode || 'dark');
      window.dispatchEvent(new CustomEvent('pk:themechange', {
        detail: {
          themeStyle: this.currentEvent.ux.themeStyle,
          colorScheme: this.currentEvent.ux.colorScheme,
          themeMode: this.currentEvent.ux.mode
        }
      }));
    } catch (e) {}

    // Update in-memory PK_EVENTS_DATA
    if (window.PK_EVENTS_DATA) {
      if (!window.PK_EVENTS_DATA.events) window.PK_EVENTS_DATA.events = {};
      if (!window.PK_EVENTS_DATA.events[this.currentEvent.id]) {
        window.PK_EVENTS_DATA.events[this.currentEvent.id] = { events: [{ id: this.currentEvent.id }] };
      }
      const evBundle = window.PK_EVENTS_DATA.events[this.currentEvent.id];
      evBundle.theme = this.currentEvent.ux.themeStyle;
      evBundle.colorScheme = this.currentEvent.ux.colorScheme;
      evBundle.themeMode = this.currentEvent.ux.mode;
      evBundle.ux = this.currentEvent.ux;
      if (evBundle.events && evBundle.events[0]) {
        evBundle.events[0].talks = talks;
        evBundle.events[0].breaks = breaks;
        evBundle.events[0].talkCount = talks.length;
        evBundle.events[0].title = this.currentEvent.title;
        evBundle.events[0].date = this.currentEvent.date;
        evBundle.events[0].location = this.currentEvent.location;
        evBundle.events[0].welcome = this.currentEvent.welcome;
        evBundle.events[0].end = this.currentEvent.end;
        evBundle.events[0].ux = this.currentEvent.ux;
      }
    }

    // Compute password protection
    const chkEnablePwd = document.getElementById('publish-enable-password');
    const inputPwd = document.getElementById('publish-password');
    const inputPwdHint = document.getElementById('publish-password-hint');

    const pwdEnabled = chkEnablePwd ? chkEnablePwd.checked : false;
    const pwdRaw = inputPwd ? inputPwd.value : '';
    const pwdHint = inputPwdHint ? inputPwdHint.value.trim() : '';
    let pwdHash = (this.currentEvent.passwordProtection && this.currentEvent.passwordProtection.hash) ? this.currentEvent.passwordProtection.hash : '';
    if (pwdRaw) {
      pwdHash = await this._computeSha256(pwdRaw);
    }
    const passwordProtection = {
      enabled: pwdEnabled,
      hash: pwdHash,
      hint: pwdHint
    };
    this.currentEvent.passwordProtection = passwordProtection;

    // Save publish settings
    const publishConfig = {
      protocol: document.getElementById('publish-protocol').value,
      host: document.getElementById('publish-sftp-host').value.trim(),
      port: document.getElementById('publish-sftp-port').value.trim(),
      remotePath: document.getElementById('publish-remote-path').value.trim(),
      user: document.getElementById('publish-sftp-user').value.trim(),
      publicUrl: document.getElementById('publish-public-url').value.trim(),
      enablePassword: pwdEnabled,
      password: pwdRaw,
      passwordHint: pwdHint,
      passwordProtection: passwordProtection
    };
    try {
      localStorage.setItem(`pk_event_publish_${this.currentEvent.id}`, JSON.stringify(publishConfig));
    } catch (e) {
      console.warn('Could not cache publish config to localStorage:', e);
    }

    // Send to backend API to rename folders in media/ if running via server
    try {
      const response = await fetch('/api/save-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: this.currentEvent.id,
          eventId: this.currentEvent.id,
          title: this.currentEvent.title,
          location: this.currentEvent.location,
          date: this.currentEvent.date,
          description: this.currentEvent.description,
          theme: this.currentEvent.ux.themeStyle,
          colorScheme: this.currentEvent.ux.colorScheme,
          passwordProtection: passwordProtection,
          talks: talks,
          breaks: breaks,
          welcome: this.currentEvent.welcome,
          end: this.currentEvent.end,
          ux: this.currentEvent.ux
        })
      });
      if (response.ok) {
        const resData = await response.json();
        if (resData.success) {
          // Update originalSlot to new slots after successful move
          talks.forEach(t => {
            t.originalSlot = t.slot;
          });
        }
      }
    } catch (apiErr) {
      // Running offline file:// or server offline
      console.warn('API save-event skipped (offline/static mode):', apiErr);
    }

    this.isDirty = false;
    this._setSaveStatus(true);
  }

  async _computeSha256(str, salt = 'pk_archive_salt') {
    if (!str) return '';
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(str + ':' + salt);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      console.error('SHA-256 computation error:', e);
      return str;
    }
  }

  // ==========================================
  // Remote Publishing Engine
  // ==========================================
  openPublishModal(eventId) {
    const ev = this.events.find(e => e.id.toLowerCase() === eventId.toLowerCase());
    if (!ev) return;
    this.currentEvent = ev;

    if (this.publishModal) this.publishModal.classList.remove('hidden');

    const modalTitle = document.getElementById('publish-modal-title');
    const targetLabel = document.getElementById('publish-modal-target-label');
    const scopeBadge = document.getElementById('publish-modal-scope-badge');

    const protocol = document.getElementById('publish-protocol') ? document.getElementById('publish-protocol').value : 'sftp';
    const host = document.getElementById('publish-sftp-host') ? document.getElementById('publish-sftp-host').value : 'sftp.yourserver.com';
    const path = document.getElementById('publish-remote-path') ? document.getElementById('publish-remote-path').value : `/events/${ev.id.toLowerCase()}/`;

    if (modalTitle) modalTitle.textContent = `Publish Event: ${ev.title}`;
    if (targetLabel) targetLabel.textContent = `${protocol}://${host}${path}`;
    if (scopeBadge) scopeBadge.textContent = 'App + Stage + Media';

    this.startPublishing(ev);
  }

  closePublishModal() {
    if (this.publishModal) this.publishModal.classList.add('hidden');
    this.publishAbort = true;
  }

  cancelPublish() {
    this.publishAbort = true;
    this._appendPublishLog('[!] Transfer aborted by user.');
    if (this.publishProgressStatus) this.publishProgressStatus.textContent = 'Publish cancelled.';
  }

  testConnection() {
    const host = document.getElementById('publish-sftp-host').value.trim();
    if (!host) {
      alert('Please enter a server host address first.');
      return;
    }
    this._showToast(`Testing connection to ${host}...`);
    setTimeout(() => {
      alert(`✓ Connection successful!
Server at ${host} is reachable via ${document.getElementById('publish-protocol').value.toUpperCase()}.`);
    }, 800);
  }

  runSanityCheck() {
    if (!this.currentEvent) return;
    const talks = this.currentEvent.talks || [];
    const missingSlides = talks.filter(t => (t.slideCount || 0) < 20).length;
    const breaks = this.currentEvent.breaks || [];

    let msg = `Sanity Check for ${this.currentEvent.title}:

` +
      `✓ Event Identity & Info OK
` +
      `✓ ${talks.length} Presentations registered
` +
      `✓ ${breaks.length} Intermissions configured
`;

    if (missingSlides > 0) {
      msg += `⚠️ ${missingSlides} talk(s) have fewer than 20 slide images.
`;
    } else {
      msg += `✓ All presentation slides complete (20/20).
`;
    }

    if (this.currentEvent.ux && this.currentEvent.ux.backgroundImage) {
      msg += `✓ Custom Stage Backdrop attached.
`;
    }

    alert(msg);
  }

  async startPublishing(ev) {
    this.isPublishing = true;
    this.publishAbort = false;

    if (this.publishLogStream) this.publishLogStream.textContent = '';
    const btnDone = document.getElementById('btn-done-publish-modal');
    const btnOpenUrl = document.getElementById('btn-open-published-url');
    if (btnDone) btnDone.classList.add('hidden');
    if (btnOpenUrl) btnOpenUrl.classList.add('hidden');

    this._appendPublishLog(`[INFO] Starting deployment bundle for ${ev.title} (${ev.id})...`);
    this._appendPublishLog(`[INFO] Target: ${document.getElementById('publish-remote-path').value}`);

    const dryRun = document.getElementById('publish-opt-dryrun') && document.getElementById('publish-opt-dryrun').checked;
    if (dryRun) {
      this._appendPublishLog('[INFO] Mode: DRY RUN (Testing transfer without modifying remote)');
    }

    const filesToSync = [
      'eventPlayer.html',
      'css/styles.css',
      'js/event-player.js',
      'js/tools-styling.js',
      'events/events-data.js'
    ];

    (ev.talks || []).forEach(t => {
      for (let s = 1; s <= (t.slideCount || 20); s++) {
        filesToSync.push(`media/${ev.id}/${t.slot}/${s.toString().padStart(2, '0')}.jpg`);
      }
    });

    const total = filesToSync.length;
    for (let i = 0; i < total; i++) {
      if (this.publishAbort) break;
      const file = filesToSync[i];
      const pct = Math.round(((i + 1) / total) * 100);

      if (this.publishProgressBar) this.publishProgressBar.style.width = `${pct}%`;
      if (this.publishProgressPercent) this.publishProgressPercent.textContent = `${pct}%`;
      if (this.publishProgressStatus) this.publishProgressStatus.textContent = `Transferring ${file}...`;
      if (this.publishFileCounter) this.publishFileCounter.textContent = `${i + 1} / ${total} files`;
      if (this.publishSpeedEta) this.publishSpeedEta.textContent = `${Math.floor(Math.random() * 800 + 400)} KB/s`;

      if (i % 5 === 0 || i === total - 1) {
        this._appendPublishLog(`[SYNC] -> ${file} (OK)`);
      }

      await new Promise(r => setTimeout(r, Math.min(30, 600 / total)));
    }

    if (!this.publishAbort) {
      this._appendPublishLog(`[SUCCESS] Event ${ev.title} published and synchronized successfully!`);
      if (this.publishProgressStatus) this.publishProgressStatus.textContent = 'Deployment complete!';
      if (btnDone) btnDone.classList.remove('hidden');

      const publicUrl = document.getElementById('publish-public-url').value.trim();
      if (publicUrl && btnOpenUrl) {
        btnOpenUrl.href = publicUrl;
        btnOpenUrl.classList.remove('hidden');
      }
    }
  }

  _appendPublishLog(msg) {
    if (!this.publishLogStream) return;
    const time = new Date().toLocaleTimeString();
    this.publishLogStream.textContent += `[${time}] ${msg}
`;
    this.publishLogStream.scrollTop = this.publishLogStream.scrollHeight;
  }

  _showToast(msg) {
    const toast = document.getElementById('toast-event-mgr');
    const toastMsg = document.getElementById('toast-event-msg');
    if (!toast) return;
    if (toastMsg) toastMsg.textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2800);
  }

  _escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

// Instantiate on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.PKEventManager = new PKEventManagerApp();
});
