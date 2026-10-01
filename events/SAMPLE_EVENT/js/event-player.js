/**
 * PechaKucha Archive - Live Event Stage Player
 * Fullscreen presentation tool for running live PechaKucha events.
 * Controls 20s auto-advancing slide timing, talk-to-talk transitions,
 * welcome/break/end screens, multi-break scheduling, and stage presenter shortcuts.
 */

class EventPlayer {
  constructor() {
    this.currentEvent = null;
    this.currentTalkIndex = 0; // 0-based index in currentEvent.talks
    this.currentSlideIndex = 1; // 1 to 20
    this.state = 'welcome'; // 'welcome' | 'talk_title' | 'playing' | 'paused' | 'break' | 'end'

    this.slideDurationMs = 20000;
    this.slideTimerId = null;
    this.slideStartTime = 0;
    this.slideRemainingTime = 20000;
    this.clockAnimFrame = null;

    this.inactivityTimer = null;
    this.toastTimer = null;
    this.isMenuOpen = false;
    this.controlsVisible = false; // Default: hidden for pristine live presentations
    this.timerHudVisible = true; // Default: clock/counter visible in lower right corner
    this.isShortcutsOpen = false;
    this.isSettingsOpen = false;

    // Multi-Break & Countdown Timers
    this.eventSettings = null;
    this.draftBreaks = [];
    this.activeBreakData = null;
    this.breakTimer = null;
    this.breakTimeRemaining = 0;
    this.breakTotalDuration = 0;
    this.pendingNextTalkIndex = 0;

    // DOM Elements
    this.viewContainer = document.getElementById('stage-viewport') || document.getElementById('view-stage');
    this.screenWelcome = document.getElementById('stage-screen-welcome');
    this.screenTalkTitle = document.getElementById('stage-screen-talk-title');
    this.screenBreak = document.getElementById('stage-screen-break');
    this.screenEnd = document.getElementById('stage-screen-end');
    this.clockHud = document.getElementById('stage-clock-hud');
    this.clockCanvas = document.getElementById('stage-clock-canvas');
    this.clockCtx = this.clockCanvas ? this.clockCanvas.getContext('2d') : null;
    this.hudSlideNum = document.getElementById('stage-hud-slide-num');
    this.hudTalkTitle = document.getElementById('stage-hud-talk-title');
    this.currentSlideImg = document.getElementById('stage-current-slide-img');
    this.stageCurrentSlideVideo = document.getElementById('stage-current-slide-video');
    this.stageSlideAudio = document.getElementById('stage-slide-audio');
    this.preloadSlideImg = document.getElementById('stage-preload-slide-img');
    this.currentSlideMediaType = 'image';
    this.talksMenu = document.getElementById('stage-talks-menu');
    this.talksMenuList = document.getElementById('stage-menu-list');
    this.stageNavPrev = document.getElementById('stage-nav-prev');
    this.stageNavNext = document.getElementById('stage-nav-next');
    this.stageSlideContainer = document.getElementById('stage-slide-container');
    this.presenterBar = document.getElementById('stage-presenter-bar');
    this.topBar = document.getElementById('stage-top-bar');
    this.modalShortcuts = document.getElementById('modal-shortcuts');
    this.modalSettings = document.getElementById('modal-event-settings');

    this._initCanvas();
    this._initInactivity();
    this._initStageNavigation();
    this._initTouchSwipe();
    this._initKeyboardShortcuts();
    this._initThemeObserver();
    this._initSettingsTabs();
    this._applyControlsVisibility(false, false);
  }

  _initThemeObserver() {
    const redraw = () => {
      this._drawClock(this.slideProgress || 0);
      if (this.state === 'break' && this.breakTotalDuration > 0) {
        const prog = Math.max(0, Math.min(1, 1 - (this.breakTimeRemaining / this.breakTotalDuration)));
        this._drawBreakClock(prog);
      }
    };

    window.addEventListener('pk:themechange', redraw);
    window.addEventListener('storage', (e) => {
      if (e && e.key && (e.key.startsWith('pk_') || e.key.includes('theme') || e.key.includes('color') || e.key.includes('mode'))) {
        setTimeout(redraw, 50);
      }
    });

    if (typeof MutationObserver !== 'undefined' && document.documentElement) {
      const observer = new MutationObserver(redraw);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-color', 'data-mode', 'data-theme-style', 'data-theme-mode', 'class']
      });
      if (document.body) {
        observer.observe(document.body, {
          attributes: true,
          attributeFilter: ['data-theme', 'data-color', 'data-mode', 'data-theme-style', 'data-theme-mode', 'class']
        });
      }
    }
  }

  _initStageNavigation() {
    if (this.stageNavPrev) {
      this.stageNavPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        this.prevSlide();
      });
    }

    if (this.stageNavNext) {
      this.stageNavNext.addEventListener('click', (e) => {
        e.stopPropagation();
        this.nextSlide();
      });
    }
  }

  _initTouchSwipe() {
    if (!this.stageSlideContainer) return;
    let touchStartX = 0;
    let touchStartY = 0;

    this.stageSlideContainer.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    this.stageSlideContainer.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      const touchEndY = e.changedTouches[0].screenY;
      const diffX = touchEndX - touchStartX;
      const diffY = touchEndY - touchStartY;

      if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX < 0) {
          this.nextSlide();
        } else {
          this.prevSlide();
        }
      }
    }, { passive: true });
  }

  _initCanvas() {
    if (!this.clockCanvas) return;
    const dpr = window.devicePixelRatio || 1;
    const size = 76;
    this.clockCanvas.width = size * dpr;
    this.clockCanvas.height = size * dpr;
    this.clockCanvas.style.width = `${size}px`;
    this.clockCanvas.style.height = `${size}px`;
    if (this.clockCtx) {
      this.clockCtx.scale(dpr, dpr);
    }
  }

  _initInactivity() {
    const resetTimer = () => {
      document.body.classList.remove('inactivity-hidden');
      clearTimeout(this.inactivityTimer);
      // When playing, auto-hide cursor & floating toolbars after 3 seconds of inactivity
      if (this.state === 'playing') {
        this.inactivityTimer = setTimeout(() => {
          document.body.classList.add('inactivity-hidden');
        }, 3000);
      }
    };

    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('touchstart', resetTimer);
  }

  _ensureDomElements() {
    if (!this.screenWelcome) this.screenWelcome = document.getElementById('stage-screen-welcome');
    if (!this.screenTalkTitle) this.screenTalkTitle = document.getElementById('stage-screen-talk-title');
    if (!this.screenBreak) this.screenBreak = document.getElementById('stage-screen-break');
    if (!this.screenEnd) this.screenEnd = document.getElementById('stage-screen-end');
    if (!this.clockHud) this.clockHud = document.getElementById('stage-clock-hud');
    if (!this.clockCanvas) {
      this.clockCanvas = document.getElementById('stage-clock-canvas');
      this.clockCtx = this.clockCanvas ? this.clockCanvas.getContext('2d') : null;
      this._initCanvas();
    }
    if (!this.hudSlideNum) this.hudSlideNum = document.getElementById('stage-hud-slide-num');
    if (!this.hudTalkTitle) this.hudTalkTitle = document.getElementById('stage-hud-talk-title');
    if (!this.currentSlideImg) this.currentSlideImg = document.getElementById('stage-current-slide-img');
    if (!this.stageCurrentSlideVideo) this.stageCurrentSlideVideo = document.getElementById('stage-current-slide-video');
    if (!this.stageSlideAudio) this.stageSlideAudio = document.getElementById('stage-slide-audio');
    if (!this.preloadSlideImg) this.preloadSlideImg = document.getElementById('stage-preload-slide-img');
    if (!this.talksMenu) this.talksMenu = document.getElementById('stage-talks-menu');
    if (!this.talksMenuList) this.talksMenuList = document.getElementById('stage-menu-list');
    if (!this.stageNavPrev) this.stageNavPrev = document.getElementById('stage-nav-prev');
    if (!this.stageNavNext) this.stageNavNext = document.getElementById('stage-nav-next');
    if (!this.stageSlideContainer) this.stageSlideContainer = document.getElementById('stage-slide-container');
    if (!this.presenterBar) this.presenterBar = document.getElementById('stage-presenter-bar');
    if (!this.topBar) this.topBar = document.getElementById('stage-top-bar');
    if (!this.modalShortcuts) this.modalShortcuts = document.getElementById('modal-shortcuts');
    if (!this.modalSettings) this.modalSettings = document.getElementById('modal-event-settings');
  }

  // =========================================================================
  // Event Settings & Multi-Break Configuration Engine
  // =========================================================================

  _getSettingsStorageKey(eventId) {
    return `pk_event_stage_settings_${eventId || 'default'}`;
  }

  _getDefaultEventSettings(event) {
    const title = (event && event.title) ? event.title : 'PechaKucha Live';
    const talksCount = (event && event.talks) ? event.talks.length : 0;
    const breaks = [];
    let defaultBreakId = null;

    // Sensible default break at midpoint for events with 4 or more talks
    if (talksCount >= 4) {
      const mid = Math.max(1, Math.floor(talksCount / 2));
      const defBreak = {
        id: `break_${Date.now()}_1`,
        afterTalkIndex: mid, // 1-indexed (e.g. after Talk 4 is 4)
        title: 'Intermission',
        durationMinutes: 15,
        enableClock: true,
        isDefault: true,
        activeMessage: 'PechaKucha will resume in 15 minutes. Grab a drink and meet our speakers!',
        endedMessage: 'Intermission has concluded. Please take your seats, presentations are continuing!'
      };
      breaks.push(defBreak);
      defaultBreakId = defBreak.id;
    }

    return {
      welcome: {
        title: title,
        message: 'Welcome to PechaKucha Night! Presentations will begin shortly.'
      },
      breaks: breaks,
      defaultBreakId: defaultBreakId,
      end: {
        title: title,
        message: 'Thank you for attending PechaKucha Night! Have a wonderful evening.'
      }
    };
  }

  _loadEventSettings(eventId) {
    const key = this._getSettingsStorageKey(eventId);
    const defaults = this._getDefaultEventSettings(this.currentEvent);

    try {
      const stored = localStorage.getItem(key);
      const bgStored = localStorage.getItem(`pk_event_background_${eventId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        const breaks = (this.currentEvent && Array.isArray(this.currentEvent.breaks) && this.currentEvent.breaks.length > 0)
          ? this.currentEvent.breaks
          : (Array.isArray(parsed.breaks) ? parsed.breaks : defaults.breaks);
        const evUx = (this.currentEvent && this.currentEvent.ux) || {};
        const authoritativeUx = {
          themeStyle: evUx.themeStyle || (this.currentEvent && this.currentEvent.theme) || (parsed.ux && parsed.ux.themeStyle) || 'standard',
          colorScheme: evUx.colorScheme || (this.currentEvent && this.currentEvent.colorScheme) || (parsed.ux && parsed.ux.colorScheme) || 'red',
          mode: evUx.mode || (this.currentEvent && (this.currentEvent.themeMode || this.currentEvent.mode)) || (parsed.ux && (parsed.ux.mode || parsed.ux.themeMode)) || 'dark',
          language: evUx.language || (parsed.ux && parsed.ux.language) || 'en'
        };
        const bg = (this.currentEvent && this.currentEvent.ux && this.currentEvent.ux.backgroundImage) 
          || (parsed.ux && parsed.ux.backgroundImage) 
          || parsed.backgroundImage 
          || bgStored 
          || '';
        return {
          welcome: { ...defaults.welcome, ...(parsed.welcome || {}), ...(this.currentEvent && this.currentEvent.welcome ? this.currentEvent.welcome : {}) },
          breaks: breaks,
          defaultBreakId: parsed.defaultBreakId || (this.currentEvent ? this.currentEvent.defaultBreakId : null) || (breaks[0] ? breaks[0].id : null),
          end: { ...defaults.end, ...(parsed.end || {}), ...(this.currentEvent && this.currentEvent.end ? this.currentEvent.end : {}) },
          ux: authoritativeUx,
          backgroundImage: bg
        };
      } else if (this.currentEvent && (this.currentEvent.breaks || this.currentEvent.ux || bgStored)) {
        return {
          ...defaults,
          breaks: Array.isArray(this.currentEvent.breaks) ? this.currentEvent.breaks : defaults.breaks,
          ux: this.currentEvent.ux || {},
          backgroundImage: (this.currentEvent.ux && this.currentEvent.ux.backgroundImage) || bgStored || ''
        };
      } else if (bgStored) {
        return {
          ...defaults,
          backgroundImage: bgStored
        };
      }
    } catch (err) {
      console.warn('Could not parse stored event stage settings:', err);
    }
    return defaults;
  }

  _saveEventSettings(eventId, settings) {
    const key = this._getSettingsStorageKey(eventId);
    try {
      localStorage.setItem(key, JSON.stringify(settings));
    } catch (err) {
      console.error('Failed to save event stage settings to localStorage:', err);
    }
  }

  _initSettingsTabs() {
    const tabsContainer = document.getElementById('stage-settings-tabs');
    if (!tabsContainer) return;

    tabsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.stage-settings-tab-btn');
      if (!btn) return;
      const tabName = btn.getAttribute('data-tab');
      if (!tabName) return;

      tabsContainer.querySelectorAll('.stage-settings-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const modal = document.getElementById('modal-event-settings');
      if (modal) {
        modal.querySelectorAll('.stage-settings-tab-pane').forEach(pane => pane.classList.remove('active'));
        const activePane = modal.querySelector(`#stage-tab-pane-${tabName}`);
        if (activePane) activePane.classList.add('active');
      }
    });
  }

  toggleSettingsModal(forceState) {
    this.isSettingsOpen = (typeof forceState === 'boolean') ? forceState : !this.isSettingsOpen;
    this._ensureDomElements();

    if (this.modalSettings) {
      this.modalSettings.classList.toggle('hidden', !this.isSettingsOpen);
    }

    const topBtn = document.getElementById('stage-btn-settings-toggle');
    if (topBtn) {
      topBtn.classList.toggle('active', this.isSettingsOpen);
      topBtn.setAttribute('aria-expanded', this.isSettingsOpen ? 'true' : 'false');
    }

    if (this.isSettingsOpen) {
      this._populateSettingsForm();
    }
    return this.isSettingsOpen;
  }

  _populateSettingsForm() {
    if (!this.eventSettings) {
      this.eventSettings = this._loadEventSettings(this.currentEvent ? this.currentEvent.id : 'default');
    }

    // Welcome Tab
    const welcomeTitleInput = document.getElementById('stage-input-welcome-title');
    const welcomeMsgInput = document.getElementById('stage-input-welcome-message');
    if (welcomeTitleInput) welcomeTitleInput.value = this.eventSettings.welcome.title || '';
    if (welcomeMsgInput) welcomeMsgInput.value = this.eventSettings.welcome.message || '';

    // End Tab
    const endTitleInput = document.getElementById('stage-input-end-title');
    const endMsgInput = document.getElementById('stage-input-end-message');
    if (endTitleInput) endTitleInput.value = this.eventSettings.end.title || '';
    if (endMsgInput) endMsgInput.value = this.eventSettings.end.message || '';

    // Breaks Tab
    this.draftBreaks = JSON.parse(JSON.stringify(this.eventSettings.breaks || []));
    this._renderBreaksFormList();
  }

  _renderBreaksFormList() {
    const listEl = document.getElementById('stage-breaks-list');
    const badgeEl = document.getElementById('stage-breaks-tab-badge');
    if (badgeEl) badgeEl.textContent = this.draftBreaks.length;
    if (!listEl) return;

    listEl.innerHTML = '';
    const talks = (this.currentEvent && this.currentEvent.talks) ? this.currentEvent.talks : [];

    if (this.draftBreaks.length === 0) {
      listEl.innerHTML = `
        <div style="text-align: center; padding: 28px; background: rgba(255,255,255,0.02); border: 1px dashed var(--border-medium); border-radius: var(--radius-md); color: var(--text-muted);">
          <p style="margin: 0 0 10px 0; font-size: 14px;">No breaks currently configured for this event.</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.eventPlayer && window.eventPlayer.addBreakCard()">➕ Add First Break</button>
        </div>
      `;
      return;
    }

    const hasAnyDefault = this.draftBreaks.some(b => b.isDefault || (this.eventSettings && b.id === this.eventSettings.defaultBreakId));

    this.draftBreaks.forEach((brk, idx) => {
      const card = document.createElement('div');
      card.className = 'stage-break-card';
      card.setAttribute('data-break-index', idx);

      let optionsHtml = '';
      talks.forEach((talk, tIdx) => {
        const slotNum = talk.slot || (tIdx + 1);
        const selected = (parseInt(brk.afterTalkIndex, 10) === (tIdx + 1)) ? 'selected' : '';
        optionsHtml += `<option value="${tIdx + 1}" ${selected}>After Talk ${slotNum}: ${talk.speaker} (${talk.title})</option>`;
      });

      const isDef = brk.isDefault || (this.eventSettings && this.eventSettings.defaultBreakId === brk.id) || (idx === 0 && !hasAnyDefault);

      card.innerHTML = `
        <div class="stage-break-card-header">
          <div class="stage-break-card-title">
            <span class="badge badge-accent">Break #${idx + 1}</span>
            <span>${brk.title || 'Intermission'}</span>
            ${isDef ? '<span class="badge badge-default-break" title="Triggered when pressing [B] shortcut">⭐ Default for [B]</span>' : ''}
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm btn-delete-break" title="Remove this break" aria-label="Delete break" style="color: var(--pk-red);">&times;</button>
        </div>

        <div class="stage-break-grid">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 12px;">Position in Event</label>
            <select class="form-select break-input-position">
              ${optionsHtml || '<option value="1">After Talk 1</option>'}
            </select>
          </div>

          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 12px;">Break Title</label>
            <input type="text" class="form-input break-input-title" value="${brk.title || 'Intermission'}" placeholder="e.g. Intermission">
          </div>
        </div>

        <div class="stage-break-grid" style="margin-top: 10px;">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 12px;">Break Duration (Minutes)</label>
            <input type="number" class="form-input break-input-duration" min="1" max="120" value="${brk.durationMinutes || 15}">
          </div>

          <div class="form-group" style="margin-bottom: 0; display: flex; align-items: center; padding-top: 20px;">
            <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; cursor: pointer;">
              <input type="checkbox" class="break-input-clock" ${brk.enableClock !== false ? 'checked' : ''}>
              <span>Enable Countdown Clock</span>
            </label>
          </div>
        </div>

        <div class="form-group" style="margin-top: 10px; margin-bottom: 8px;">
          <label class="form-label" style="font-size: 12px;">Active Break Message</label>
          <textarea class="form-textarea break-input-active-msg" rows="2" placeholder="e.g. PechaKucha will resume in 15 minutes. Grab a drink!">${brk.activeMessage || ''}</textarea>
        </div>

        <div class="form-group" style="margin-bottom: 10px;">
          <label class="form-label" style="font-size: 12px;">Post-Break Message (After Timer Reaches 0:00)</label>
          <textarea class="form-textarea break-input-ended-msg" rows="2" placeholder="e.g. Break has ended! Please return to your seats.">${brk.endedMessage || ''}</textarea>
        </div>

        <div class="stage-break-default-wrap">
          <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; cursor: pointer; color: var(--text-primary);">
            <input type="radio" name="stage_default_break_radio" class="break-input-is-default" value="${idx}" ${isDef ? 'checked' : ''}>
            <span>⭐ Set as Generic / Default Break for <strong>[B]</strong> Shortcut &amp; Controls</span>
          </label>
        </div>
      `;

      // Bind delete button
      const delBtn = card.querySelector('.btn-delete-break');
      if (delBtn) {
        delBtn.addEventListener('click', () => {
          this.removeBreakCard(idx);
        });
      }

      // Bind radio change to update badges in real-time
      const radio = card.querySelector('.break-input-is-default');
      if (radio) {
        radio.addEventListener('change', () => {
          this.draftBreaks.forEach((b, i) => { b.isDefault = (i === idx); });
          this._renderBreaksFormList();
        });
      }

      listEl.appendChild(card);
    });
  }

  addBreakCard() {
    const talksCount = (this.currentEvent && this.currentEvent.talks) ? this.currentEvent.talks.length : 1;
    const defaultPos = Math.max(1, Math.floor(talksCount / 2));
    const isFirst = (this.draftBreaks.length === 0);

    this.draftBreaks.push({
      id: `break_${Date.now()}_${this.draftBreaks.length + 1}`,
      afterTalkIndex: defaultPos,
      title: `Intermission ${this.draftBreaks.length + 1}`,
      durationMinutes: 15,
      enableClock: true,
      isDefault: isFirst,
      activeMessage: 'PechaKucha will resume shortly. Grab a drink and meet our speakers!',
      endedMessage: 'Intermission has concluded. Please take your seats, presentations are continuing!'
    });
    this._renderBreaksFormList();
  }

  removeBreakCard(index) {
    if (index >= 0 && index < this.draftBreaks.length) {
      const wasDefault = this.draftBreaks[index].isDefault;
      this.draftBreaks.splice(index, 1);
      if (wasDefault && this.draftBreaks.length > 0) {
        this.draftBreaks[0].isDefault = true;
      }
      this._renderBreaksFormList();
    }
  }

  saveSettingsFromModal() {
    const welcomeTitleInput = document.getElementById('stage-input-welcome-title');
    const welcomeMsgInput = document.getElementById('stage-input-welcome-message');
    const endTitleInput = document.getElementById('stage-input-end-title');
    const endMsgInput = document.getElementById('stage-input-end-message');

    // Read default radio
    const defaultRadio = document.querySelector('input[name="stage_default_break_radio"]:checked');
    const defaultIdx = defaultRadio ? parseInt(defaultRadio.value, 10) : 0;

    // Read breaks from rendered cards
    const cards = document.querySelectorAll('.stage-break-card');
    const updatedBreaks = [];
    let defaultBreakId = null;

    cards.forEach((card, idx) => {
      const posSelect = card.querySelector('.break-input-position');
      const titleInput = card.querySelector('.break-input-title');
      const durationInput = card.querySelector('.break-input-duration');
      const clockCheckbox = card.querySelector('.break-input-clock');
      const activeMsgInput = card.querySelector('.break-input-active-msg');
      const endedMsgInput = card.querySelector('.break-input-ended-msg');
      const isDef = (idx === defaultIdx);

      const brkId = (this.draftBreaks[idx] && this.draftBreaks[idx].id) ? this.draftBreaks[idx].id : `break_${Date.now()}_${idx}`;
      if (isDef) defaultBreakId = brkId;

      updatedBreaks.push({
        id: brkId,
        afterTalkIndex: posSelect ? parseInt(posSelect.value, 10) : 1,
        title: titleInput ? titleInput.value.trim() || 'Intermission' : 'Intermission',
        durationMinutes: durationInput ? Math.max(1, parseInt(durationInput.value, 10) || 15) : 15,
        enableClock: clockCheckbox ? clockCheckbox.checked : true,
        isDefault: isDef,
        activeMessage: activeMsgInput ? activeMsgInput.value.trim() : '',
        endedMessage: endedMsgInput ? endedMsgInput.value.trim() : ''
      });
    });

    this.eventSettings = {
      welcome: {
        title: welcomeTitleInput ? welcomeTitleInput.value.trim() : '',
        message: welcomeMsgInput ? welcomeMsgInput.value.trim() : ''
      },
      breaks: updatedBreaks,
      defaultBreakId: defaultBreakId || (updatedBreaks[0] ? updatedBreaks[0].id : null),
      end: {
        title: endTitleInput ? endTitleInput.value.trim() : '',
        message: endMsgInput ? endMsgInput.value.trim() : ''
      }
    };

    if (this.currentEvent) {
      this._saveEventSettings(this.currentEvent.id, this.eventSettings);
    }

    // Immediately update the currently active screen UI
    if (this.state === 'welcome') {
      this._applyWelcomeScreenData();
    } else if (this.state === 'end') {
      this._applyEndScreenData();
    }

    this._buildMenu();
    this.toggleSettingsModal(false);
    this._showToast('Stage Settings Saved Successfully', 1800);
  }

  resetSettingsToDefaults() {
    this.eventSettings = this._getDefaultEventSettings(this.currentEvent);
    if (this.currentEvent) {
      this._saveEventSettings(this.currentEvent.id, this.eventSettings);
    }
    this._populateSettingsForm();
    this._showToast('Settings Reset to Defaults', 1500);
  }

  // =========================================================================
  // Screen Presentation & Stage Transitions
  // =========================================================================

  /**
   * Initializes and opens an event in Stage Mode.
   */
  loadEvent(event, startTalkIndex = 0) {
    if (!event || !event.talks || event.talks.length === 0) return;
    this._ensureDomElements();

    this.currentEvent = event;
    this.currentTalkIndex = Math.max(0, Math.min(event.talks.length - 1, startTalkIndex));
    this.currentSlideIndex = 1;
    this.state = 'welcome';

    // Load custom stage settings for this event
    this.eventSettings = this._loadEventSettings(event.id);

    // Apply event-specific UX Styling (Theme style, Color Scheme, Color Mode)
    this._applyEventTheme(event);

    // Apply Backdrop Background Image if present
    this._applyBackdropImage();

    // Populate Welcome Screen
    this._applyWelcomeScreenData();
    this._updateTopBarInfo();
    this._buildMenu();
    this._showScreen('welcome');
    this._applyControlsVisibility(false, false);
  }

  _applyEventTheme(event) {
    if (!event) return;
    const evUx = (event && event.ux) || {};
    const settingsUx = (this.eventSettings && this.eventSettings.ux) || {};
    const themeStyle = evUx.themeStyle || event.theme || settingsUx.themeStyle || 'standard';
    const colorScheme = evUx.colorScheme || event.colorScheme || settingsUx.colorScheme || 'red';
    const themeMode = evUx.mode || evUx.themeMode || event.themeMode || event.mode || settingsUx.mode || settingsUx.themeMode || 'dark';

    const effectiveTheme = (themeStyle === 'retro') ? `retro-${colorScheme}` : colorScheme;
    let resolvedMode = themeMode;
    if (resolvedMode === 'auto') {
      resolvedMode = (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
    }

    if (typeof document !== 'undefined') {
      if (document.documentElement) {
        document.documentElement.setAttribute('data-theme', effectiveTheme);
        document.documentElement.setAttribute('data-theme-style', themeStyle);
        document.documentElement.setAttribute('data-color', colorScheme);
        document.documentElement.setAttribute('data-mode', resolvedMode);
        document.documentElement.setAttribute('data-theme-mode', themeMode);
        document.documentElement.classList.toggle('theme-light', resolvedMode === 'light');
        document.documentElement.classList.toggle('theme-dark', resolvedMode === 'dark');
      }
      if (document.body) {
        document.body.setAttribute('data-theme', effectiveTheme);
        document.body.setAttribute('data-theme-style', themeStyle);
        document.body.setAttribute('data-color', colorScheme);
        document.body.setAttribute('data-mode', resolvedMode);
        document.body.setAttribute('data-theme-mode', themeMode);
        document.body.classList.toggle('theme-light', resolvedMode === 'light');
        document.body.classList.toggle('theme-dark', resolvedMode === 'dark');
      }
    }

    try {
      localStorage.setItem('pk_player_theme_style', themeStyle);
      localStorage.setItem('pk_player_color_scheme', colorScheme);
      localStorage.setItem('pk_player_theme_mode', themeMode);
      localStorage.setItem('pk_player_styling_scope', 'current');
    } catch (e) {}

    if (window.PKToolsStyling) {
      window.PKToolsStyling.colorScheme = colorScheme;
      window.PKToolsStyling.themeStyle = themeStyle;
      window.PKToolsStyling.themeMode = themeMode;
      window.PKToolsStyling.scope = 'current';
    }

    // Re-draw HUD clocks in active theme color
    if (this.clockCtx) {
      this._drawClock(this.slideProgress || 0);
    }
    if (this.state === 'break') {
      const remainingSecs = (this.breakTotalMinutes * 60) - this.breakElapsedSeconds;
      const progress = this.breakTotalMinutes > 0 ? (remainingSecs / (this.breakTotalMinutes * 60)) : 0;
      this._drawBreakClock(progress);
    }

    // Dispatch pk:themechange so canvas clock HUD and dynamic listeners re-render
    try {
      window.dispatchEvent(new CustomEvent('pk:themechange', {
        detail: { themeStyle, colorScheme, themeMode, effectiveTheme, resolvedMode }
      }));
    } catch (e) {}
  }

  _applyWelcomeScreenData() {
    const badgeEl = document.getElementById('stage-event-badge');
    const titleEl = document.getElementById('stage-welcome-title');
    const msgEl = document.getElementById('stage-welcome-message');
    const locEl = document.getElementById('stage-event-location');
    const dateEl = document.getElementById('stage-event-date');
    const countEl = document.getElementById('stage-total-talks-num');

    const evTitle = (this.eventSettings && this.eventSettings.welcome && this.eventSettings.welcome.title) 
      ? this.eventSettings.welcome.title 
      : (this.currentEvent ? this.currentEvent.title : 'PechaKucha Live');

    const evMsg = (this.eventSettings && this.eventSettings.welcome && this.eventSettings.welcome.message)
      ? this.eventSettings.welcome.message
      : 'Welcome to PechaKucha Night! Presentations will begin shortly.';

    if (badgeEl) badgeEl.textContent = 'PechaKucha Live';
    if (titleEl) titleEl.textContent = evTitle;
    if (msgEl) msgEl.textContent = evMsg;
    if (locEl) locEl.textContent = this.currentEvent ? (this.currentEvent.location || '') : '';
    if (dateEl) dateEl.textContent = this.currentEvent ? (this.currentEvent.date || '') : '';
    if (countEl) countEl.textContent = this.currentEvent ? this.currentEvent.talks.length : 0;
  }

  _applyEndScreenData() {
    const endTitleEl = document.getElementById('stage-end-title');
    const endMsgEl = document.getElementById('stage-end-message');

    const title = (this.eventSettings && this.eventSettings.end && this.eventSettings.end.title)
      ? this.eventSettings.end.title
      : (this.currentEvent ? this.currentEvent.title : 'PechaKucha Night');

    const msg = (this.eventSettings && this.eventSettings.end && this.eventSettings.end.message)
      ? this.eventSettings.end.message
      : 'Thank you for attending PechaKucha Night! Have a wonderful evening.';

    if (endTitleEl) endTitleEl.textContent = title;
    if (endMsgEl) endMsgEl.textContent = msg;
  }

  _applyBackdropImage() {
    let bgUrl = (this.eventSettings && this.eventSettings.backgroundImage) 
      || (this.currentEvent && this.currentEvent.ux && this.currentEvent.ux.backgroundImage)
      || (this.currentEvent && this.currentEvent.backgroundImage) 
      || '';

    if (!bgUrl && this.currentEvent && this.currentEvent.id) {
      try {
        bgUrl = localStorage.getItem(`pk_event_background_${this.currentEvent.id}`) || '';
      } catch (e) {}
    }

    const screens = [
      document.getElementById('stage-screen-welcome'),
      document.getElementById('stage-screen-break'),
      document.getElementById('stage-screen-end')
    ];

    screens.forEach(screen => {
      if (!screen) return;
      if (bgUrl) {
        screen.style.setProperty('--stage-custom-bg', `url("${bgUrl}")`);
        screen.classList.add('has-custom-bg');
      } else {
        screen.style.removeProperty('--stage-custom-bg');
        screen.classList.remove('has-custom-bg');
      }
    });

    // Ensure talk title screen never has custom backdrop
    const talkTitleScreen = document.getElementById('stage-screen-talk-title');
    if (talkTitleScreen) {
      talkTitleScreen.style.removeProperty('--stage-custom-bg');
      talkTitleScreen.classList.remove('has-custom-bg');
    }
  }

  _updateTopBarInfo() {
    const infoEl = document.getElementById('stage-top-event-info');
    if (!infoEl) return;
    if (!this.currentEvent) {
      infoEl.textContent = 'PechaKucha Live';
      return;
    }
    const talk = this._getCurrentTalk();
    if (this.state === 'break') {
      infoEl.textContent = `${this.currentEvent.title} • ☕ Break: ${this.activeBreakData ? this.activeBreakData.title : 'Intermission'}`;
    } else if (this.state === 'end') {
      infoEl.textContent = `${this.currentEvent.title} • Event Concluded`;
    } else if (talk) {
      infoEl.textContent = `${this.currentEvent.title} • Talk ${talk.slot || (this.currentTalkIndex + 1)}/${this.currentEvent.talks.length}: ${talk.speaker}`;
    } else {
      infoEl.textContent = `${this.currentEvent.title} (${this.currentEvent.talks.length} Talks)`;
    }
  }

  _buildMenu() {
    if (!this.talksMenuList || !this.currentEvent) return;
    this.talksMenuList.innerHTML = '';

    // Event Switcher Header inside drawer menu
    const headerBox = document.createElement('div');
    headerBox.className = 'stage-menu-event-header';
    headerBox.innerHTML = `
      <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); margin-bottom: 6px; letter-spacing: 0.5px;">Current Event:</div>
      <div style="font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 2px;">${this.currentEvent.title}</div>
      <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 12px;">${this.currentEvent.location || ''} ${this.currentEvent.date ? ('• ' + this.currentEvent.date) : ''}</div>
      <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 14px;">
        <button type="button" class="btn btn-ghost btn-sm stage-event-switch-chip ${this.currentEvent.id === 'AKL_15' ? 'active' : ''}" data-ev="AKL_15">AKL #15</button>
        <button type="button" class="btn btn-ghost btn-sm stage-event-switch-chip ${this.currentEvent.id === 'AKL_16' ? 'active' : ''}" data-ev="AKL_16">AKL #16</button>
        <button type="button" class="btn btn-ghost btn-sm stage-event-switch-chip ${this.currentEvent.id === 'SAMPLE_EVENT' ? 'active' : ''}" data-ev="SAMPLE_EVENT">Sample Event</button>
        <button type="button" class="btn btn-ghost btn-sm stage-event-switch-chip ${this.currentEvent.id === 'SAMPLE_TALK' ? 'active' : ''}" data-ev="SAMPLE_TALK">Single Talk</button>
      </div>
      <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); margin-bottom: 6px; letter-spacing: 0.5px;">Event Timeline:</div>
    `;

    headerBox.querySelectorAll('.stage-event-switch-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const evId = btn.getAttribute('data-ev');
        if (typeof window.loadAndDisplayEvent === 'function') {
          window.loadAndDisplayEvent(evId, true);
        }
      });
    });

    this.talksMenuList.appendChild(headerBox);

    const breaks = (this.eventSettings && Array.isArray(this.eventSettings.breaks)) ? this.eventSettings.breaks : [];

    // 1. Welcome Screen Menu Item
    const welcomeItem = document.createElement('div');
    welcomeItem.className = `stage-menu-item stage-menu-welcome-item ${this.state === 'welcome' ? 'active' : ''}`;
    welcomeItem.style.borderBottom = '1px solid var(--border-subtle)';
    welcomeItem.style.marginBottom = '6px';
    welcomeItem.innerHTML = `
      <span class="stage-menu-slot" style="color: #60a5fa;">🎬</span>
      <div class="stage-menu-info">
        <span class="stage-menu-speaker" style="color: #60a5fa; font-weight: 700;">Welcome Screen</span>
        <span class="stage-menu-title" style="color: var(--text-muted); font-size: 11px;">Event opening &amp; introduction</span>
      </div>
    `;
    welcomeItem.addEventListener('click', () => {
      this._showScreen('welcome');
      this.toggleMenu(false);
    });
    this.talksMenuList.appendChild(welcomeItem);

    // 2. Presentations & Intermissions Lineup
    this.currentEvent.talks.forEach((talk, idx) => {
      const item = document.createElement('div');
      item.className = `stage-menu-item ${idx === this.currentTalkIndex && this.state !== 'break' && this.state !== 'end' && this.state !== 'welcome' ? 'active' : ''}`;
      item.innerHTML = `
        <span class="stage-menu-slot">#${talk.slot || (idx + 1)}</span>
        <div class="stage-menu-info">
          <span class="stage-menu-speaker">${talk.speaker}</span>
          <span class="stage-menu-title">${talk.title}</span>
        </div>
      `;
      item.addEventListener('click', () => {
        this.selectTalk(idx);
        this.toggleMenu(false);
      });
      this.talksMenuList.appendChild(item);

      // Check if a break is scheduled right after this talk
      const scheduledBreak = breaks.find(b => parseInt(b.afterTalkIndex, 10) === (idx + 1));
      if (scheduledBreak) {
        const breakItem = document.createElement('div');
        breakItem.className = `stage-menu-item stage-menu-break-item ${this.state === 'break' && this.activeBreakData && this.activeBreakData.id === scheduledBreak.id ? 'active' : ''}`;
        breakItem.style.background = 'rgba(230, 57, 70, 0.08)';
        breakItem.style.borderLeft = '3px solid var(--primary)';
        breakItem.innerHTML = `
          <span class="stage-menu-slot" style="color: var(--primary);">☕</span>
          <div class="stage-menu-info">
            <span class="stage-menu-speaker" style="color: var(--primary);">${scheduledBreak.title || 'Intermission'} ${scheduledBreak.isDefault ? '⭐' : ''}</span>
            <span class="stage-menu-title" style="color: var(--text-muted);">${scheduledBreak.durationMinutes || 15} min break${scheduledBreak.enableClock ? ' • Timer' : ''}</span>
          </div>
        `;
        breakItem.addEventListener('click', () => {
          this.pendingNextTalkIndex = idx + 1;
          this._showScreen('break', { breakData: scheduledBreak });
          this.toggleMenu(false);
        });
        this.talksMenuList.appendChild(breakItem);
      }
    });

    // 3. End Screen Menu Item
    const endItem = document.createElement('div');
    endItem.className = `stage-menu-item stage-menu-end-item ${this.state === 'end' ? 'active' : ''}`;
    endItem.style.borderTop = '1px solid var(--border-subtle)';
    endItem.style.marginTop = '6px';
    endItem.innerHTML = `
      <span class="stage-menu-slot" style="color: #34d399;">🏁</span>
      <div class="stage-menu-info">
        <span class="stage-menu-speaker" style="color: #34d399; font-weight: 700;">End Screen</span>
        <span class="stage-menu-title" style="color: var(--text-muted); font-size: 11px;">Event concluded &amp; acknowledgments</span>
      </div>
    `;
    endItem.addEventListener('click', () => {
      this._showScreen('end');
      this.toggleMenu(false);
    });
    this.talksMenuList.appendChild(endItem);
  }

  _resolvePath(path) {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/') || path.startsWith('data:')) {
      return path;
    }
    if (this.currentEvent && this.currentEvent.basePath) {
      if (path.startsWith('events/')) return path;
      const base = this.currentEvent.basePath.endsWith('/') ? this.currentEvent.basePath : (this.currentEvent.basePath + '/');
      return base + path;
    }
    return path;
  }

  _showScreen(screenName, options = {}) {
    this._ensureDomElements();
    this.state = screenName;
    this._stopSlideTimer();

    if (screenName !== 'break') {
      this._stopBreakTimer();
    }

    if (this.screenWelcome) this.screenWelcome.classList.toggle('hidden', screenName !== 'welcome');
    if (this.screenTalkTitle) this.screenTalkTitle.classList.toggle('hidden', screenName !== 'talk_title');
    if (this.screenBreak) this.screenBreak.classList.toggle('hidden', screenName !== 'break');
    if (this.screenEnd) this.screenEnd.classList.toggle('hidden', screenName !== 'end');

    const isPresenting = (screenName === 'playing' || screenName === 'paused');
    if (this.stageSlideContainer) {
      this.stageSlideContainer.classList.toggle('hidden', !isPresenting);
    }

    if (!isPresenting) {
      this._stopSlideVideo();
      this._stopSlideAudio();
    }

    // Precision slide HUD: shown during playback presentations when timerHudVisible is true
    if (this.clockHud) {
      this.clockHud.classList.toggle('hidden', !isPresenting || !this.timerHudVisible);
    }

    if (screenName === 'welcome' || screenName === 'break' || screenName === 'end') {
      this._applyBackdropImage();
    }

    if (screenName === 'welcome') {
      this._applyWelcomeScreenData();
    } else if (screenName === 'talk_title') {
      const talk = this._getCurrentTalk();
      if (talk) {
        const slotEl = document.getElementById('stage-talk-slot-tag');
        if (slotEl) {
          slotEl.textContent = `${this.currentEvent.title || ''} • Talk ${talk.slot || (this.currentTalkIndex + 1)} of ${this.currentEvent.talks.length}`;
        }
        const speakerEl = document.getElementById('stage-talk-speaker');
        if (speakerEl) speakerEl.textContent = talk.speaker;
        const titleEl = document.getElementById('stage-talk-title');
        if (titleEl) titleEl.textContent = talk.title;
        if (this.hudTalkTitle) this.hudTalkTitle.textContent = `${talk.speaker} — ${talk.title}`;

        // Preload first slide
        if (talk.slides && talk.slides.length > 0) {
          this.currentSlideImg.src = this._resolvePath(talk.slides[0]);
        }
      }
    } else if (screenName === 'break') {
      let breakData = options.breakData;
      if (!breakData) {
        const breaks = (this.eventSettings && Array.isArray(this.eventSettings.breaks)) ? this.eventSettings.breaks : [];
        // 1. Try break scheduled for current talk
        breakData = breaks.find(b => parseInt(b.afterTalkIndex, 10) === (this.currentTalkIndex + 1));
        // 2. Try default break for [B]
        if (!breakData) {
          breakData = breaks.find(b => b.isDefault || (this.eventSettings && b.id === this.eventSettings.defaultBreakId));
        }
        // 3. Fallback
        if (!breakData) {
          breakData = breaks[0] || {
            title: 'Intermission',
            durationMinutes: 15,
            enableClock: true,
            activeMessage: 'PechaKucha will resume shortly',
            endedMessage: 'Intermission has ended. Presentations are resuming!'
          };
        }
      }
      this.activeBreakData = breakData;

      const titleEl = document.getElementById('stage-break-title');
      const msgEl = document.getElementById('stage-break-message');
      const clockWrap = document.getElementById('stage-break-clock-wrap');

      if (titleEl) titleEl.textContent = breakData.title || 'Intermission';
      if (msgEl) msgEl.textContent = breakData.activeMessage || 'PechaKucha will resume shortly';

      if (clockWrap) {
        if (breakData.enableClock !== false) {
          clockWrap.classList.remove('hidden', 'ended');
          this._startBreakTimer(breakData.durationMinutes || 15, breakData);
        } else {
          clockWrap.classList.add('hidden');
          this._stopBreakTimer();
        }
      }
    } else if (screenName === 'end') {
      this._applyEndScreenData();
    }

    this._updateTopBarInfo();
    this._updateStagePlayIcon();
    this._updateActiveMenuItem();
  }

  // =========================================================================
  // Break Countdown Clock Timer
  // =========================================================================

  _startBreakTimer(durationMinutes, breakData) {
    this._stopBreakTimer();
    const durationSec = Math.max(1, durationMinutes || 15) * 60;
    this.breakTotalDuration = durationSec;
    this.breakTimeRemaining = durationSec;

    const timeEl = document.getElementById('stage-break-clock-time');
    const msgEl = document.getElementById('stage-break-message');
    const clockWrap = document.getElementById('stage-break-clock-wrap');

    const updateDisplay = () => {
      const mins = Math.floor(this.breakTimeRemaining / 60);
      const secs = this.breakTimeRemaining % 60;
      if (timeEl) {
        timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }
      const progress = Math.max(0, Math.min(1, 1 - (this.breakTimeRemaining / this.breakTotalDuration)));
      this._drawBreakClock(progress);
    };

    updateDisplay();

    this.breakTimer = setInterval(() => {
      this.breakTimeRemaining--;
      if (this.breakTimeRemaining <= 0) {
        this.breakTimeRemaining = 0;
        this._stopBreakTimer();
        if (timeEl) timeEl.textContent = '00:00';
        if (clockWrap) clockWrap.classList.add('ended');
        this._drawBreakClock(1.0);

        // Switch to the post-break message
        if (breakData && breakData.endedMessage && msgEl) {
          msgEl.textContent = breakData.endedMessage;
        }
      } else {
        updateDisplay();
      }
    }, 1000);
  }

  _stopBreakTimer() {
    if (this.breakTimer) {
      clearInterval(this.breakTimer);
      this.breakTimer = null;
    }
  }

  _drawBreakClock(progress) {
    const canvas = document.getElementById('stage-break-clock-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 140;
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      ctx.scale(dpr, dpr);
    }

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = 56;

    ctx.clearRect(0, 0, size, size);

    // Dynamically sample active theme variables
    const targetEl = document.body || document.documentElement;
    const computed = window.getComputedStyle(targetEl);
    const bgMain = computed.getPropertyValue('--bg-surface').trim() || computed.getPropertyValue('--bg-primary').trim() || '#0b0f17';
    const primary = computed.getPropertyValue('--primary').trim() || '#e63946';
    const borderSubtle = computed.getPropertyValue('--border-medium').trim() || 'rgba(128, 128, 128, 0.25)';

    // Fill circular background matching theme
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 6, 0, Math.PI * 2, false);
    ctx.fillStyle = bgMain;
    ctx.fill();

    // Track circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2, false);
    ctx.lineWidth = 5;
    ctx.strokeStyle = borderSubtle;
    ctx.stroke();

    // Progress countdown ring
    if (progress > 0) {
      ctx.beginPath();
      const startAngle = -0.5 * Math.PI;
      const endAngle = startAngle + (progress * Math.PI * 2);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle, false);
      ctx.lineWidth = 6;
      ctx.strokeStyle = primary;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  _getCurrentTalk() {
    if (!this.currentEvent || !this.currentEvent.talks) return null;
    return this.currentEvent.talks[this.currentTalkIndex] || null;
  }

  selectTalk(index) {
    if (!this.currentEvent || index < 0 || index >= this.currentEvent.talks.length) return;
    this.currentTalkIndex = index;
    this.currentSlideIndex = 1;
    this._showScreen('talk_title');
  }

  startCurrentTalk() {
    const talk = this._getCurrentTalk();
    if (!talk || !talk.slides || talk.slides.length === 0) return;

    this.currentSlideIndex = 1;
    this.slideRemainingTime = this.slideDurationMs;
    this._showScreen('playing');
    this._displaySlide(1);
    this._startSlideTimer(this.slideDurationMs);
  }

  _getMediaType(url) {
    if (!url) return 'image';
    const cleanUrl = url.split('?')[0].toLowerCase();
    if (cleanUrl.endsWith('.mp4') || cleanUrl.endsWith('.mov') || cleanUrl.endsWith('.webm') || cleanUrl.endsWith('.m4v') || cleanUrl.endsWith('.ogv')) {
      return 'video';
    }
    if (cleanUrl.endsWith('.mp3') || cleanUrl.endsWith('.ogg') || cleanUrl.endsWith('.m4a') || cleanUrl.endsWith('.wav') || cleanUrl.endsWith('.aac')) {
      return 'audio';
    }
    return 'image';
  }

  _stopSlideVideo() {
    if (this.stageCurrentSlideVideo) {
      try {
        this.stageCurrentSlideVideo.pause();
        this.stageCurrentSlideVideo.removeAttribute('src');
        this.stageCurrentSlideVideo.load();
        this.stageCurrentSlideVideo.classList.add('hidden');
      } catch (e) {}
    }
  }

  _stopSlideAudio() {
    if (this.stageSlideAudio) {
      try {
        this.stageSlideAudio.pause();
        this.stageSlideAudio.removeAttribute('src');
        this.stageSlideAudio.load();
      } catch (e) {}
    }
  }

  _displaySlide(slideNum) {
    this.currentSlideIndex = slideNum;
    const talk = this._getCurrentTalk();
    if (!talk || !talk.slides) return;

    const idx = slideNum - 1;
    const rawSlide = talk.slides[idx];
    if (!rawSlide) {
      this._stopSlideVideo();
      this._stopSlideAudio();
      return;
    }

    const slideUrl = this._resolvePath(rawSlide);
    const mediaType = this._getMediaType(slideUrl);
    this.currentSlideMediaType = mediaType;
    const talkTitleScreen = document.getElementById('stage-screen-talk-title');

    if (mediaType === 'video') {
      if (this.currentSlideImg) this.currentSlideImg.classList.add('hidden');
      if (talkTitleScreen) talkTitleScreen.classList.add('hidden');
      this._stopSlideAudio();

      if (this.stageCurrentSlideVideo) {
        this.stageCurrentSlideVideo.classList.remove('hidden');
        if (this.stageCurrentSlideVideo.src !== slideUrl) {
          this.stageCurrentSlideVideo.src = slideUrl;
        }
        try {
          this.stageCurrentSlideVideo.currentTime = 0;
        } catch (e) {}

        this.stageCurrentSlideVideo.muted = false;
        this.stageCurrentSlideVideo.volume = 1.0;
        if (this.state === 'playing') {
          this.stageCurrentSlideVideo.play().catch(() => {});
        } else {
          this.stageCurrentSlideVideo.pause();
        }
      }
    } else if (mediaType === 'audio') {
      // Audio slide: display talk title / start screen on stage while audio plays
      if (this.currentSlideImg) this.currentSlideImg.classList.add('hidden');
      this._stopSlideVideo();

      if (talkTitleScreen) {
        talkTitleScreen.classList.remove('hidden');
        const speakerEl = document.getElementById('stage-talk-speaker');
        if (speakerEl) speakerEl.textContent = talk.speaker || '';
        const titleEl = document.getElementById('stage-talk-title');
        if (titleEl) titleEl.textContent = talk.title || '';
      }

      if (this.stageSlideAudio) {
        if (this.stageSlideAudio.src !== slideUrl) {
          this.stageSlideAudio.src = slideUrl;
        }
        try {
          this.stageSlideAudio.currentTime = 0;
        } catch (e) {}

        this.stageSlideAudio.muted = false;
        this.stageSlideAudio.volume = 1.0;
        if (this.state === 'playing') {
          this.stageSlideAudio.play().catch(() => {});
        } else {
          this.stageSlideAudio.pause();
        }
      }
    } else {
      // Image slide
      this._stopSlideVideo();
      this._stopSlideAudio();
      if (talkTitleScreen) talkTitleScreen.classList.add('hidden');

      if (this.currentSlideImg) {
        this.currentSlideImg.classList.remove('hidden');
        this.currentSlideImg.src = slideUrl;
      }
      if (talk.slides[idx + 1] && this.preloadSlideImg && this._getMediaType(talk.slides[idx + 1]) === 'image') {
        this.preloadSlideImg.src = this._resolvePath(talk.slides[idx + 1]);
      }
    }

    if (this.hudSlideNum) this.hudSlideNum.textContent = slideNum;
    const barCounter = document.getElementById('stage-bar-slide-counter');
    if (barCounter) {
      const totalSlides = Math.min(talk.slides.length, 20);
      barCounter.textContent = `Slide ${slideNum} / ${totalSlides}`;
    }
  }

  _startSlideTimer(duration) {
    this._stopSlideTimer();
    this.slideStartTime = performance.now();
    this.slideRemainingTime = duration;

    const updateLoop = () => {
      const elapsed = performance.now() - this.slideStartTime;
      const progress = Math.min(1, elapsed / duration);
      this._drawClock(progress);

      if (elapsed >= duration) {
        this._advanceSlide();
      } else {
        this.clockAnimFrame = requestAnimationFrame(updateLoop);
      }
    };

    this.clockAnimFrame = requestAnimationFrame(updateLoop);
  }

  _stopSlideTimer() {
    if (this.clockAnimFrame) {
      cancelAnimationFrame(this.clockAnimFrame);
      this.clockAnimFrame = null;
    }
  }

  _advanceSlide() {
    this._stopSlideTimer();
    const talk = this._getCurrentTalk();
    const totalSlides = talk && talk.slides ? Math.min(talk.slides.length, 20) : 20;

    if (this.currentSlideIndex < totalSlides) {
      this.currentSlideIndex++;
      this._displaySlide(this.currentSlideIndex);
      this._startSlideTimer(this.slideDurationMs);
    } else {
      // Talk completed -> check for scheduled breaks or end screen
      this._onTalkComplete();
    }
  }

  _onTalkComplete() {
    this._stopSlideTimer();

    // Check if any break is scheduled after this talk index
    const breaks = (this.eventSettings && Array.isArray(this.eventSettings.breaks)) ? this.eventSettings.breaks : [];
    const scheduledBreak = breaks.find(b => parseInt(b.afterTalkIndex, 10) === (this.currentTalkIndex + 1));

    if (scheduledBreak) {
      this.pendingNextTalkIndex = this.currentTalkIndex + 1;
      this._showScreen('break', { breakData: scheduledBreak });
      return;
    }

    if (this.currentTalkIndex + 1 < this.currentEvent.talks.length) {
      this.currentTalkIndex++;
      this.currentSlideIndex = 1;
      this._showScreen('talk_title');
    } else {
      // All talks in event completed -> automatically show End screen!
      this._showScreen('end');
    }
  }

  // =========================================================================
  // Controls & HUD Visibility Toggle (Default: Hidden)
  // =========================================================================

  toggleControls(forceState) {
    const newState = (typeof forceState === 'boolean') ? forceState : !this.controlsVisible;
    return this._applyControlsVisibility(newState, true);
  }

  _applyControlsVisibility(visible, showFeedback = true) {
    this.controlsVisible = visible;
    this._ensureDomElements();

    const body = document.body;
    const viewport = this.viewContainer || document.getElementById('stage-viewport');

    if (body) {
      body.classList.toggle('controls-hidden', !visible);
      body.classList.toggle('controls-visible', visible);
    }
    if (viewport) {
      viewport.classList.toggle('controls-hidden', !visible);
      viewport.classList.toggle('controls-visible', visible);
    }

    if (this.presenterBar) {
      this.presenterBar.classList.toggle('hidden', !visible);
      this.presenterBar.classList.toggle('controls-hidden', !visible);
    }

    if (this.stageNavPrev) this.stageNavPrev.classList.toggle('hidden', !visible);
    if (this.stageNavNext) this.stageNavNext.classList.toggle('hidden', !visible);

    if (!visible && this.clockHud) {
      this.clockHud.classList.remove('force-visible');
    }

    // Update toggle button UI
    const btn = document.getElementById('stage-btn-toggle-controls');
    if (btn) {
      btn.classList.toggle('active', visible);
      btn.setAttribute('aria-pressed', visible ? 'true' : 'false');
      btn.setAttribute('title', visible ? 'Hide Event Controls (C)' : 'Show Event Controls (C)');
      const label = btn.querySelector('.btn-label') || btn.querySelector('span');
      if (label) {
        label.textContent = visible ? 'Hide Controls' : 'Controls';
      }
    }

    const btnHide = document.getElementById('stage-btn-hide-controls');
    if (btnHide) {
      btnHide.classList.toggle('active', visible);
    }

    if (showFeedback) {
      this._showToast(visible ? 'Controls: Visible (Press C to hide)' : 'Controls: Hidden (Press C to show)', 1800);
    }
    return visible;
  }

  toggleTimerHud(forceState) {
    this.timerHudVisible = (typeof forceState === 'boolean') ? forceState : !this.timerHudVisible;
    this._ensureDomElements();

    if (this.clockHud) {
      const isPresenting = (this.state === 'playing' || this.state === 'paused');
      this.clockHud.classList.toggle('hidden', !isPresenting || !this.timerHudVisible);
    }

    const btn = document.getElementById('stage-btn-toggle-timer');
    if (btn) {
      btn.classList.toggle('active', this.timerHudVisible);
    }

    this._showToast(this.timerHudVisible ? 'Clock HUD: Visible' : 'Clock HUD: Hidden', 1500);
    return this.timerHudVisible;
  }

  toggleShortcutsModal(forceState) {
    this.isShortcutsOpen = (typeof forceState === 'boolean') ? forceState : !this.isShortcutsOpen;
    const modal = document.getElementById('modal-shortcuts');
    if (modal) {
      modal.classList.toggle('hidden', !this.isShortcutsOpen);
    }
    const btn = document.getElementById('stage-btn-shortcuts-toggle');
    if (btn) {
      btn.classList.toggle('active', this.isShortcutsOpen);
      btn.setAttribute('aria-expanded', this.isShortcutsOpen ? 'true' : 'false');
    }
    return this.isShortcutsOpen;
  }

  toggleFullscreen() {
    const doc = document.documentElement;
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (!isFs) {
      try {
        if (doc.requestFullscreen) {
          const p = doc.requestFullscreen();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else if (doc.webkitRequestFullscreen) {
          doc.webkitRequestFullscreen();
        }
      } catch (err) {}
      document.body.classList.add('is-fullscreen');
    } else {
      try {
        if (document.exitFullscreen) {
          const p = document.exitFullscreen();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      } catch (err) {}
      document.body.classList.remove('is-fullscreen');
    }
  }

  restartTalk() {
    const talk = this._getCurrentTalk();
    if (!talk) return;
    this.currentSlideIndex = 1;
    this.slideRemainingTime = this.slideDurationMs;
    if (this.state === 'playing') {
      this._displaySlide(1);
      this._startSlideTimer(this.slideDurationMs);
      this._showToast('Presentation Restarted (Slide 01/20)', 1500);
    } else if (this.state === 'paused') {
      this._displaySlide(1);
      this._showToast('Reset to Slide 01/20 (Paused)', 1500);
    } else {
      this._showScreen('talk_title');
    }
  }

  jumpToSlide(slideNum) {
    const talk = this._getCurrentTalk();
    if (!talk || !talk.slides) return;
    const totalSlides = Math.min(talk.slides.length, 20);
    const target = Math.max(1, Math.min(totalSlides, slideNum));

    this.currentSlideIndex = target;
    this._displaySlide(target);
    if (this.state === 'playing') {
      this._startSlideTimer(this.slideDurationMs);
    }
    this._showToast(`Slide ${String(target).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`, 1200);
  }

  _showToast(msg, duration = 1500) {
    let toast = document.getElementById('stage-toast-notification');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'stage-toast-notification';
      toast.className = 'stage-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');

    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  // =========================================================================
  // Playback & Presentation Controls
  // =========================================================================

  togglePlayPause() {
    if (this.state === 'welcome') {
      this.selectTalk(0);
    } else if (this.state === 'talk_title') {
      this.startCurrentTalk();
    } else if (this.state === 'playing') {
      // Pause
      this._stopSlideTimer();
      const elapsed = performance.now() - this.slideStartTime;
      this.slideRemainingTime = Math.max(0, this.slideDurationMs - elapsed);
      this.state = 'paused';
      if (this.stageCurrentSlideVideo) this.stageCurrentSlideVideo.pause();
      if (this.stageSlideAudio) this.stageSlideAudio.pause();
      this._updateStagePlayIcon();
      this._showToast('Presentation Paused', 1200);
    } else if (this.state === 'paused') {
      // Resume
      this.state = 'playing';
      this._startSlideTimer(this.slideRemainingTime);
      if (this.currentSlideMediaType === 'video' && this.stageCurrentSlideVideo && !this.stageCurrentSlideVideo.ended) {
        this.stageCurrentSlideVideo.play().catch(() => {});
      } else if (this.currentSlideMediaType === 'audio' && this.stageSlideAudio && !this.stageSlideAudio.ended) {
        this.stageSlideAudio.play().catch(() => {});
      }
      this._updateStagePlayIcon();
      this._showToast('Presentation Resumed', 1200);
    } else if (this.state === 'break') {
      this.toggleBreak();
    } else if (this.state === 'end') {
      this.selectTalk(0);
    }
  }

  nextSlide() {
    if (this.state === 'playing' || this.state === 'paused') {
      this._advanceSlide();
    }
  }

  prevSlide() {
    if (this.state === 'playing' || this.state === 'paused') {
      if (this.currentSlideIndex > 1) {
        this.currentSlideIndex--;
        this._displaySlide(this.currentSlideIndex);
        if (this.state === 'playing') {
          this._startSlideTimer(this.slideDurationMs);
        }
      }
    }
  }

  nextTalk() {
    if (!this.currentEvent) return;

    if (this.state === 'welcome') {
      this.selectTalk(0);
      return;
    }

    if (this.state === 'break') {
      const nextIdx = (typeof this.pendingNextTalkIndex === 'number')
        ? this.pendingNextTalkIndex
        : this.currentTalkIndex + 1;
      if (nextIdx < this.currentEvent.talks.length) {
        this.selectTalk(nextIdx);
      } else {
        this._showScreen('end');
      }
      return;
    }

    if (this.state === 'end') {
      this._showToast('Event Concluded • Press W for Welcome', 1500);
      return;
    }

    // If currently presenting or on talk title screen, check if a break is scheduled after this talk!
    const breaks = (this.eventSettings && Array.isArray(this.eventSettings.breaks)) ? this.eventSettings.breaks : [];
    const scheduledBreak = breaks.find(b => parseInt(b.afterTalkIndex, 10) === (this.currentTalkIndex + 1));

    if (scheduledBreak) {
      this.pendingNextTalkIndex = this.currentTalkIndex + 1;
      this._showScreen('break', { breakData: scheduledBreak });
      return;
    }

    if (this.currentTalkIndex + 1 < this.currentEvent.talks.length) {
      this.selectTalk(this.currentTalkIndex + 1);
    } else {
      this._showScreen('end');
    }
  }

  prevTalk() {
    if (!this.currentEvent) return;

    if (this.state === 'end') {
      this.selectTalk(this.currentEvent.talks.length - 1);
      return;
    }

    if (this.state === 'break') {
      this.selectTalk(this.currentTalkIndex);
      return;
    }

    if (this.currentTalkIndex > 0) {
      this.selectTalk(this.currentTalkIndex - 1);
    } else {
      this._showScreen('welcome');
    }
  }

  toggleBreak() {
    if (!this.currentEvent) return;

    if (this.state === 'break') {
      const nextIdx = (typeof this.pendingNextTalkIndex === 'number')
        ? this.pendingNextTalkIndex
        : this.currentTalkIndex + 1;

      if (nextIdx < this.currentEvent.talks.length) {
        this.selectTalk(nextIdx);
      } else {
        this._showScreen('end');
      }
    } else {
      const breaks = (this.eventSettings && Array.isArray(this.eventSettings.breaks)) ? this.eventSettings.breaks : [];

      // 1. Try to find break scheduled after current talk
      let targetBreak = breaks.find(b => parseInt(b.afterTalkIndex, 10) === (this.currentTalkIndex + 1));

      // 2. If not, use the break explicitly designated as generic/default for 'B'
      if (!targetBreak) {
        targetBreak = breaks.find(b => b.isDefault || (this.eventSettings && b.id === this.eventSettings.defaultBreakId));
      }

      // 3. Fallback to first break or default fallback
      if (!targetBreak) {
        targetBreak = breaks[0] || {
          id: 'break_fallback',
          title: 'Intermission',
          durationMinutes: 15,
          enableClock: true,
          activeMessage: 'PechaKucha will resume shortly. Grab a drink and meet our speakers!',
          endedMessage: 'Intermission has concluded. Please take your seats, presentations are continuing!'
        };
      }

      this.pendingNextTalkIndex = this.currentTalkIndex + 1;
      this._showScreen('break', { breakData: targetBreak });
    }
  }

  toggleMenu(forceState) {
    this.isMenuOpen = (typeof forceState === 'boolean') ? forceState : !this.isMenuOpen;
    if (this.talksMenu) {
      this.talksMenu.classList.toggle('hidden', !this.isMenuOpen);
    }
    const btn = document.getElementById('stage-btn-menu-toggle');
    if (btn) {
      btn.classList.toggle('active', this.isMenuOpen);
    }
  }

  _updateActiveMenuItem() {
    if (!this.talksMenuList) return;
    const items = this.talksMenuList.children;
    for (let i = 0; i < items.length; i++) {
      if (items[i].classList.contains('stage-menu-item')) {
        items[i].classList.toggle('active', i === this.currentTalkIndex && this.state !== 'break' && this.state !== 'end');
      }
    }
  }

  _updateStagePlayIcon() {
    const playIcon = document.getElementById('stage-icon-play');
    const pauseIcon = document.getElementById('stage-icon-pause');
    const isPlaying = (this.state === 'playing');

    if (playIcon && pauseIcon) {
      playIcon.classList.toggle('hidden', isPlaying);
      pauseIcon.classList.toggle('hidden', !isPlaying);
    }
  }

  _drawClock(progress) {
    if (!this.clockCtx) return;
    this.slideProgress = progress;
    const ctx = this.clockCtx;
    const size = 76;
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = 30;

    ctx.clearRect(0, 0, size, size);

    // Dynamically sample active theme variables from documentElement or body
    const targetEl = document.body || document.documentElement;
    const computed = window.getComputedStyle(targetEl);
    const bgMain = computed.getPropertyValue('--bg-surface').trim() || computed.getPropertyValue('--bg-primary').trim() || '#0b0f17';
    const primary = computed.getPropertyValue('--primary').trim() || '#e63946';
    const borderSubtle = computed.getPropertyValue('--border-medium').trim() || 'rgba(128, 128, 128, 0.25)';

    // Fill pure circular background matching theme background (no square box)
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 4, 0, Math.PI * 2, false);
    ctx.fillStyle = bgMain;
    ctx.fill();

    // Track ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2, false);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = borderSubtle;
    ctx.stroke();

    // Progress arc in theme primary color
    if (progress > 0) {
      ctx.beginPath();
      const startAngle = -0.5 * Math.PI;
      const endAngle = startAngle + (progress * Math.PI * 2);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle, false);
      ctx.lineWidth = 4;
      ctx.strokeStyle = primary;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // =========================================================================
  // Keyboard Shortcut Handler (Whole Functionality)
  // =========================================================================

  _initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ignore when password gate is displayed
      if (document.getElementById('pk-password-gate')) {
        return;
      }

      // Never intercept browser navigation, reload, hard reload, devtools, or OS combos (Cmd+R, Cmd+Shift+R, Ctrl+R, Ctrl+Shift+R, F5, Ctrl+F5, Cmd+Option+I, etc.)
      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      if (e.key && e.key.startsWith('F') && e.key.length > 1) {
        return;
      }

      // Ignore when focused in text input elements
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) {
        return;
      }

      const modalShortcuts = document.getElementById('modal-shortcuts');
      const modalStyling = document.getElementById('modal-tools-styling') || document.getElementById('styling-modal');
      const modalSettings = document.getElementById('modal-event-settings');
      const isShortcutsOpen = modalShortcuts && !modalShortcuts.classList.contains('hidden');
      const isStylingOpen = modalStyling && !modalStyling.classList.contains('hidden');
      const isSettingsOpen = modalSettings && !modalSettings.classList.contains('hidden');

      if (e.key === 'Escape') {
        e.preventDefault();
        if (isShortcutsOpen) {
          this.toggleShortcutsModal(false);
          return;
        }
        if (isSettingsOpen) {
          this.toggleSettingsModal(false);
          return;
        }
        if (isStylingOpen) {
          if (typeof window.closeToolsStylingModal === 'function') {
            window.closeToolsStylingModal();
          } else {
            modalStyling.classList.add('hidden');
          }
          return;
        }
        if (this.isMenuOpen) {
          this.toggleMenu(false);
          return;
        }
        if (this.controlsVisible) {
          this.toggleControls(false);
          return;
        }
        if (this.state === 'break') {
          this.toggleBreak();
          return;
        }
        if (this.state === 'playing' || this.state === 'paused') {
          this._stopSlideTimer();
          this._showScreen('talk_title');
          return;
        }
        if (this.state === 'talk_title') {
          this._showScreen('welcome');
          return;
        }
        if (this.state === 'end') {
          this._showScreen('welcome');
          return;
        }
        return;
      }

      // If a modal is open, ignore other presentation keys
      if (isShortcutsOpen || isStylingOpen || isSettingsOpen) {
        return;
      }

      switch (e.key) {
        // 1. Playback & Timing
        case ' ':
        case 'Enter':
        case 'k':
        case 'K':
          e.preventDefault();
          if (this.state === 'welcome') {
            this.selectTalk(0);
          } else if (this.state === 'talk_title') {
            this.startCurrentTalk();
          } else if (this.state === 'break') {
            this.toggleBreak();
          } else if (this.state === 'end') {
            this.selectTalk(0);
          } else {
            this.togglePlayPause();
          }
          break;

        case 'ArrowDown':
        case 'PageDown':
        case ']':
        case 'n':
        case 'N':
          e.preventDefault();
          if (this.state === 'welcome') {
            this.selectTalk(0);
          } else if (this.state === 'talk_title') {
            this.startCurrentTalk();
          } else if (this.state === 'break') {
            this.toggleBreak();
          } else if (this.state === 'end') {
            this.selectTalk(0);
          } else {
            this.nextSlide();
          }
          break;

        case 'ArrowUp':
        case 'PageUp':
        case '[':
        case 'p':
        case 'P':
          e.preventDefault();
          this.prevSlide();
          break;

        case 'Home':
          e.preventDefault();
          if (this.state === 'playing' || this.state === 'paused') {
            this.jumpToSlide(1);
          } else {
            this._showScreen('welcome');
          }
          break;

        case 'End':
          e.preventDefault();
          if (this.state === 'playing' || this.state === 'paused') {
            this.jumpToSlide(20);
          } else {
            this._showScreen('end');
          }
          break;

        case 'r':
        case 'R':
          e.preventDefault();
          this.restartTalk();
          break;

        // Slide jumping 1-9 & 0 (10)
        case '1': case '2': case '3': case '4': case '5':
        case '6': case '7': case '8': case '9':
          if (this.state === 'playing' || this.state === 'paused') {
            e.preventDefault();
            this.jumpToSlide(parseInt(e.key, 10));
          }
          break;
        case '0':
          if (this.state === 'playing' || this.state === 'paused') {
            e.preventDefault();
            this.jumpToSlide(10);
          }
          break;

        // 2. Talk & Schedule Navigation
        case 'ArrowRight':
        case 'l':
        case 'L':
        case '>':
          e.preventDefault();
          this.nextTalk();
          break;

        case 'ArrowLeft':
        case 'j':
        case 'J':
        case '<':
          e.preventDefault();
          this.prevTalk();
          break;

        case 'm':
        case 'M':
          e.preventDefault();
          this.toggleMenu();
          break;

        case 'b':
        case 'B':
          e.preventDefault();
          this.toggleBreak();
          break;

        case 'w':
        case 'W':
          e.preventDefault();
          this._showScreen('welcome');
          break;

        case 'e':
        case 'E':
          e.preventDefault();
          this._showScreen('end');
          break;

        // 3. UI, Settings & Controls Visibility
        case 'o':
        case 'O':
          e.preventDefault();
          this.toggleSettingsModal();
          break;

        case 'c':
        case 'C':
        case 'h':
        case 'H':
          e.preventDefault();
          this.toggleControls();
          break;

        case 't':
        case 'T':
          e.preventDefault();
          this.toggleTimerHud();
          break;

        case 'f':
        case 'F':
          e.preventDefault();
          this.toggleFullscreen();
          break;

        case '?':
        case '/':
          e.preventDefault();
          this.toggleShortcutsModal();
          break;

        case 's':
        case 'S':
          if (!e.shiftKey && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            if (typeof window.openToolsStylingModal === 'function') {
              window.openToolsStylingModal();
            } else {
              const btnStyling = document.getElementById('btn-tools-styling') || document.querySelector('[data-action="open-styling"]');
              if (btnStyling) btnStyling.click();
            }
          }
          break;
      }
    });
  }

  reset() {
    this._stopSlideTimer();
    this._stopBreakTimer();
    this.currentEvent = null;
    this.state = 'welcome';
    this.toggleMenu(false);
    this.toggleControls(false);
    this.toggleSettingsModal(false);
    document.body.classList.remove('inactivity-hidden');
  }
}

// Global instance
window.eventPlayer = new EventPlayer();
