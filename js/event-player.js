/**
 * PechaKucha Archive - Live Event Stage Player
 * Fullscreen presentation tool for running live PechaKucha events.
 * Controls 20s auto-advancing slide timing, talk-to-talk transitions,
 * break screens, and stage presenter shortcuts.
 */

class EventPlayer {
  constructor() {
    this.currentEvent = null;
    this.currentTalkIndex = 0; // 0-based index in currentEvent.talks
    this.currentSlideIndex = 1; // 1 to 20
    this.state = 'welcome'; // 'welcome' | 'talk_title' | 'playing' | 'paused' | 'break'

    this.slideDurationMs = 20000;
    this.slideTimerId = null;
    this.slideStartTime = 0;
    this.slideRemainingTime = 20000;
    this.clockAnimFrame = null;

    this.inactivityTimer = null;
    this.isMenuOpen = false;

    // DOM Elements
    this.viewContainer = document.getElementById('stage-viewport') || document.getElementById('view-stage');
    this.screenWelcome = document.getElementById('stage-screen-welcome');
    this.screenTalkTitle = document.getElementById('stage-screen-talk-title');
    this.screenBreak = document.getElementById('stage-screen-break');
    this.clockHud = document.getElementById('stage-clock-hud');
    this.clockCanvas = document.getElementById('stage-clock-canvas');
    this.clockCtx = this.clockCanvas ? this.clockCanvas.getContext('2d') : null;
    this.hudSlideNum = document.getElementById('stage-hud-slide-num');
    this.currentSlideImg = document.getElementById('stage-current-slide-img');
    this.preloadSlideImg = document.getElementById('stage-preload-slide-img');
    this.talksMenu = document.getElementById('stage-talks-menu');
    this.talksMenuList = document.getElementById('stage-menu-list');
    this.stageNavPrev = document.getElementById('stage-nav-prev');
    this.stageNavNext = document.getElementById('stage-nav-next');
    this.stageSlideContainer = document.getElementById('stage-slide-container');

    this._initCanvas();
    this._initInactivity();
    this._initStageNavigation();
    this._initTouchSwipe();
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
    const size = 70;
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
    if (!this.clockHud) this.clockHud = document.getElementById('stage-clock-hud');
    if (!this.clockCanvas) {
      this.clockCanvas = document.getElementById('stage-clock-canvas');
      this.clockCtx = this.clockCanvas ? this.clockCanvas.getContext('2d') : null;
      this._initCanvas();
    }
    if (!this.hudSlideNum) this.hudSlideNum = document.getElementById('stage-hud-slide-num');
    if (!this.hudTalkTitle) this.hudTalkTitle = document.getElementById('stage-hud-talk-title');
    if (!this.currentSlideImg) this.currentSlideImg = document.getElementById('stage-current-slide-img');
    if (!this.preloadSlideImg) this.preloadSlideImg = document.getElementById('stage-preload-slide-img');
    if (!this.talksMenu) this.talksMenu = document.getElementById('stage-talks-menu');
    if (!this.talksMenuList) this.talksMenuList = document.getElementById('stage-menu-list');
    if (!this.stageNavPrev) this.stageNavPrev = document.getElementById('stage-nav-prev');
    if (!this.stageNavNext) this.stageNavNext = document.getElementById('stage-nav-next');
    if (!this.stageSlideContainer) this.stageSlideContainer = document.getElementById('stage-slide-container');
  }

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

    // Populate Welcome Screen
    const badgeEl = document.getElementById('stage-event-badge');
    const titleEl = document.getElementById('stage-event-title');
    const locEl = document.getElementById('stage-event-location');
    const dateEl = document.getElementById('stage-event-date');
    const countEl = document.getElementById('stage-total-talks-num');

    if (badgeEl) badgeEl.textContent = 'PechaKucha Live';
    if (titleEl) titleEl.textContent = event.title || event.id;
    if (locEl) locEl.textContent = event.location || '';
    if (dateEl) dateEl.textContent = event.date || '';
    if (countEl) countEl.textContent = event.talks.length;

    this._buildMenu();
    this._showScreen('welcome');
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
      <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); margin-bottom: 6px; letter-spacing: 0.5px;">Presentations (${this.currentEvent.talks.length}):</div>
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

    this.currentEvent.talks.forEach((talk, idx) => {
      const item = document.createElement('div');
      item.className = `stage-menu-item ${idx === this.currentTalkIndex ? 'active' : ''}`;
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
    });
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

  _showScreen(screenName) {
    this.state = screenName;
    this._stopSlideTimer();

    this.screenWelcome.classList.toggle('hidden', screenName !== 'welcome');
    this.screenTalkTitle.classList.toggle('hidden', screenName !== 'talk_title');
    this.screenBreak.classList.toggle('hidden', screenName !== 'break');
    this.clockHud.classList.toggle('hidden', screenName !== 'playing');

    if (screenName === 'talk_title') {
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
    }

    this._updateStagePlayIcon();
    this._updateActiveMenuItem();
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

  _displaySlide(slideNum) {
    this.currentSlideIndex = slideNum;
    const talk = this._getCurrentTalk();
    if (!talk || !talk.slides) return;

    const idx = slideNum - 1;
    if (talk.slides[idx]) {
      this.currentSlideImg.src = this._resolvePath(talk.slides[idx]);
      if (talk.slides[idx + 1]) {
        this.preloadSlideImg.src = this._resolvePath(talk.slides[idx + 1]);
      }
    }

    if (this.hudSlideNum) this.hudSlideNum.textContent = slideNum;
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
      // Talk completed
      this._onTalkComplete();
    }
  }

  _onTalkComplete() {
    this._stopSlideTimer();
    if (this.currentTalkIndex + 1 < this.currentEvent.talks.length) {
      this.currentTalkIndex++;
      this.currentSlideIndex = 1;
      this._showScreen('talk_title');
    } else {
      // All talks in event completed -> return to welcome screen
      this._showScreen('welcome');
    }
  }

  // Stage Keyboard Actions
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
      this._updateStagePlayIcon();
    } else if (this.state === 'paused') {
      // Resume
      this.state = 'playing';
      this._startSlideTimer(this.slideRemainingTime);
      this._updateStagePlayIcon();
    } else if (this.state === 'break') {
      this.toggleBreak();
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
        this._startSlideTimer(this.slideDurationMs);
      }
    }
  }

  nextTalk() {
    if (!this.currentEvent) return;
    if (this.currentTalkIndex + 1 < this.currentEvent.talks.length) {
      this.selectTalk(this.currentTalkIndex + 1);
    } else {
      this._showScreen('welcome');
    }
  }

  prevTalk() {
    if (!this.currentEvent) return;
    if (this.currentTalkIndex > 0) {
      this.selectTalk(this.currentTalkIndex - 1);
    } else {
      this._showScreen('welcome');
    }
  }

  toggleBreak() {
    if (this.state === 'break') {
      this._showScreen('talk_title');
    } else {
      this._showScreen('break');
    }
  }

  toggleMenu(forceState) {
    this.isMenuOpen = (typeof forceState === 'boolean') ? forceState : !this.isMenuOpen;
    if (this.talksMenu) {
      this.talksMenu.classList.toggle('hidden', !this.isMenuOpen);
    }
  }

  _updateActiveMenuItem() {
    if (!this.talksMenuList) return;
    const items = this.talksMenuList.children;
    for (let i = 0; i < items.length; i++) {
      items[i].classList.toggle('active', i === this.currentTalkIndex);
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
    const ctx = this.clockCtx;
    const size = 70;
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = 28;

    ctx.clearRect(0, 0, size, size);

    // Track
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2, false);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.stroke();

    // Progress arc
    if (progress > 0) {
      ctx.beginPath();
      const startAngle = -0.5 * Math.PI;
      const endAngle = startAngle + (progress * Math.PI * 2);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle, false);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#e63946';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  reset() {
    this._stopSlideTimer();
    this.currentEvent = null;
    this.state = 'welcome';
    this.toggleMenu(false);
    document.body.classList.remove('inactivity-hidden');
  }
}

// Global instance
window.eventPlayer = new EventPlayer();
