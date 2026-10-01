/**
 * PechaKucha Archive - Talk Player Engine
 * High-precision 20x20 playback controller with intro-delay support,
 * audio timeline synchronization, 20-segment scrubber, responsive stage navigation,
 * and reliable inactivity control hiding.
 */

class AudioEngine {
  constructor() {
    this.audioElement = document.getElementById("audio-engine");
    if (!this.audioElement) {
      this.audioElement = document.createElement("audio");
      this.audioElement.id = "audio-engine";
      this.audioElement.preload = "auto";
      this.audioElement.setAttribute("playsinline", "true");
      this.audioElement.setAttribute("webkit-playsinline", "true");
      document.body.appendChild(this.audioElement);
    } else {
      this.audioElement.setAttribute("playsinline", "true");
      this.audioElement.setAttribute("webkit-playsinline", "true");
    }
    this.syntheticDuration = 400; // 20 slides * 20s
    this.syntheticCurrentTime = 0;
    this.syntheticStartTime = 0;
    this.isSynthetic = false;
    this.isPlaying = false;
    this.playbackRate = 1.0;
    this.volume = 1.0;
    this.isMuted = false;
    this.onEndedCallback = null;
    this.onPlaybackFailed = null;
    this.onPlayStateChange = null;
    this._unlocked = false;
    this._isUnlocking = false;
    this._seeking = false;

    this.audioElement.addEventListener("ended", () => {
      if (this.onEndedCallback) this.onEndedCallback();
    });

    this.audioElement.addEventListener("playing", () => {
      if (this._isUnlocking) return;
      this.isPlaying = true;
      if (typeof this.onPlayStateChange === "function") this.onPlayStateChange(true);
    });

    this.audioElement.addEventListener("pause", () => {
      if (this._isUnlocking || this._seeking) return;
      this.isPlaying = false;
      if (typeof this.onPlayStateChange === "function") this.onPlayStateChange(false);
    });

    this.audioElement.addEventListener("error", (e) => {
      // Only fall back to synthetic clock if audio truly failed to load (no valid src)
      if (!this.audioElement.src || this.audioElement.src.trim() === "" || this.audioElement.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
        this.isSynthetic = true;
      } else {
        console.warn("Audio loading notice:", e);
      }
    });
  }

  unlockAudio() {
    if (this._unlocked || this.isPlaying) return;
    if (this.audioElement) {
      this._isUnlocking = true;
      const prevMuted = this.audioElement.muted;
      try {
        this.audioElement.muted = true;
        const p = this.audioElement.play();
        if (p !== undefined) {
          p.then(() => {
            if (!this.isPlaying) {
              this.audioElement.pause();
            }
            this.audioElement.muted = prevMuted;
            this._unlocked = true;
            this._isUnlocking = false;
          }).catch(() => {
            this.audioElement.muted = prevMuted;
            this._isUnlocking = false;
          });
        } else {
          this._isUnlocking = false;
        }
      } catch (e) {
        this._isUnlocking = false;
      }
    }
  }

  async load(audioSrc, durationSec = 400, useBlob = false) {
    this.syntheticDuration = durationSec;
    this.syntheticCurrentTime = 0;

    if (this._blobUrl) {
      try {
        URL.revokeObjectURL(this._blobUrl);
      } catch (e) {}
      this._blobUrl = null;
    }

    if (audioSrc && audioSrc.trim() !== "") {
      this.isSynthetic = false;

      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints && navigator.maxTouchPoints > 2);
      if (useBlob && !isMobile && typeof fetch === "function" && !audioSrc.startsWith("blob:") && !audioSrc.startsWith("data:")) {
        try {
          const resp = await fetch(audioSrc);
          if (resp.ok) {
            const blob = await resp.blob();
            this._blobUrl = URL.createObjectURL(blob);
            this.audioElement.src = this._blobUrl;
          } else {
            this.audioElement.src = audioSrc;
          }
        } catch (e) {
          this.audioElement.src = audioSrc;
        }
      } else {
        this.audioElement.src = audioSrc;
      }

      this.audioElement.playbackRate = this.playbackRate;
      this.audioElement.muted = this.isMuted;
      try {
        this.audioElement.volume = this.isMuted ? 0 : this.volume;
      } catch (e) {}
      this.audioElement.load();
    } else {
      this.isSynthetic = true;
      this.audioElement.removeAttribute("src");
      this.audioElement.load();
    }
  }

  async play(fromSec = null) {
    this.isPlaying = true;
    if (fromSec !== null) {
      this.syntheticCurrentTime = fromSec;
    }
    this.syntheticStartTime = performance.now() - (this.syntheticCurrentTime * 1000 / this.playbackRate);

    if (!this.isSynthetic && this.audioElement && this.audioElement.src) {
      if (fromSec !== null && isFinite(fromSec)) {
        try {
          if (this.audioElement.readyState >= 1) {
            if (Math.abs(this.audioElement.currentTime - fromSec) > 0.2) {
              this.audioElement.currentTime = fromSec;
            }
          } else {
            const onMeta = () => {
              try {
                if (Math.abs(this.audioElement.currentTime - fromSec) > 0.2) {
                  this.audioElement.currentTime = fromSec;
                }
              } catch (e) {}
              this.audioElement.removeEventListener("loadedmetadata", onMeta);
            };
            this.audioElement.addEventListener("loadedmetadata", onMeta, { once: true });
          }
        } catch (e) {}
      }
      this.audioElement.playbackRate = this.playbackRate;
      this.audioElement.muted = this.isMuted;
      try {
        this.audioElement.volume = this.isMuted ? 0 : this.volume;
      } catch (e) {}

      try {
        const playPromise = this.audioElement.play();
        if (playPromise !== undefined) {
          await playPromise;
        }
        const actuallyPlaying = !this.audioElement.paused;
        this.isPlaying = actuallyPlaying;
        return actuallyPlaying;
      } catch (err) {
        console.warn("Audio playback gesture needed or delayed:", err.name);
        this.isPlaying = false;
        if (typeof this.onPlaybackFailed === "function") {
          this.onPlaybackFailed(err);
        }
        return false;
      }
    }
    return true;
  }

  pause() {
    this.isPlaying = false;
    this.syntheticCurrentTime = this.getCurrentTime();
    if (!this.isSynthetic && this.audioElement) {
      try {
        this.audioElement.pause();
      } catch (e) {}
    }
  }

  stop() {
    this.pause();
    this.seek(0);
  }

  seek(sec) {
    sec = Math.max(0, Math.min(this.getDuration(), sec));
    this.syntheticCurrentTime = sec;
    this.syntheticStartTime = performance.now() - (this.syntheticCurrentTime * 1000 / this.playbackRate);

    if (!this.isSynthetic && this.audioElement && this.audioElement.src) {
      this._seeking = true;
      try {
        if (this.audioElement.readyState >= 1) {
          this.audioElement.currentTime = sec;
          setTimeout(() => { this._seeking = false; }, 50);
        } else {
          const onCanPlay = () => {
            try { this.audioElement.currentTime = sec; } catch(e) {}
            this.audioElement.removeEventListener("canplay", onCanPlay);
            setTimeout(() => { this._seeking = false; }, 50);
          };
          this.audioElement.addEventListener("canplay", onCanPlay);
        }
      } catch (err) {
        this._seeking = false;
        console.warn("Seek notice:", err);
      }
    }
  }

  getCurrentTime() {
    if (this.isSynthetic || !this.audioElement || !this.audioElement.src || isNaN(this.audioElement.currentTime)) {
      if (this.isPlaying) {
        const elapsed = (performance.now() - this.syntheticStartTime) * this.playbackRate / 1000;
        return Math.min(this.syntheticDuration, elapsed);
      }
      return this.syntheticCurrentTime;
    }
    return this.audioElement.currentTime || 0;
  }

  getDuration() {
    if (this.isSynthetic || !this.audioElement || !this.audioElement.duration || isNaN(this.audioElement.duration)) {
      return this.syntheticDuration;
    }
    return this.audioElement.duration;
  }

  setPlaybackRate(rate) {
    this.playbackRate = rate;
    if (this.audioElement) {
      try { this.audioElement.playbackRate = rate; } catch(e) {}
    }
    if (this.isPlaying) {
      const cur = this.getCurrentTime();
      this.syntheticStartTime = performance.now() - (cur * 1000 / this.playbackRate);
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.audioElement) {
      this.audioElement.muted = this.isMuted || this.volume === 0;
      try {
        this.audioElement.volume = this.isMuted ? 0 : this.volume;
      } catch (e) {}
    }
  }

  setMute(mute) {
    this.isMuted = !!mute;
    if (this.audioElement) {
      this.audioElement.muted = this.isMuted;
      try {
        this.audioElement.volume = this.isMuted ? 0 : this.volume;
      } catch (e) {}
    }
  }
}

class TalkPlayer {
  constructor() {
    this.currentTalk = null;
    this.currentSlideIndex = 1; // 1-indexed (1 to 20)
    this.slideDurationMs = 20000; // 20s per slide
    this.slideElapsedMs = 0;
    this.isPlaying = false;
    this.totalSlides = 20;
    this.delayMs = 0;
    this.autoplayNext = true;
    this.animFrameId = null;

    // High-performance audio engine
    this.audioEngine = new AudioEngine();
    this.audioEngine.onEndedCallback = () => this._onTalkEnded();
    this.audioEngine.onPlaybackFailed = () => {
      this.isPlaying = false;
      this._stopAnimationLoop();
      this._updatePlayPauseIcons();
      this._showSplash();
    };
    this.audioEngine.onPlayStateChange = (playing) => {
      this.isPlaying = !!playing;
      this._updatePlayPauseIcons();
      if (playing) {
        this._startAnimationLoop();
      } else {
        this._stopAnimationLoop();
      }
    };
    this.inIntroDelay = false;

    // Inactivity timer properties
    this.inactivityTimer = null;
    this.inactivityDelayMs = 3500;

    // Grab DOM Elements
    this.appView = document.getElementById("view-player");
    this.stage = document.getElementById("player-stage");
    this.stageNavPrev = document.getElementById("player-stage-prev");
    this.stageNavNext = document.getElementById("player-stage-next");
    this.currentSlideImg = document.getElementById("current-slide-img");
    this.currentSlideVideo = document.getElementById("current-slide-video");
    this.slideAudioEngine = document.getElementById("slide-audio-engine");
    this.preloadSlideImg = document.getElementById("preload-slide-img");
    this.currentSlideMediaType = 'image';
    this.slideCanvas = document.getElementById("slide-canvas");
    this.slideCanvasCtx = this.slideCanvas ? this.slideCanvas.getContext("2d") : null;
    this._cachedSlideImages = new Map();
    this.splashOverlay = document.getElementById("player-splash");
    this.splashScreen = this.splashOverlay;
    this.splashSpeaker = document.getElementById("splash-speaker");
    this.splashTitle = document.getElementById("splash-title");
    this.splashEvent = document.getElementById("splash-event");
    this.splashDate = document.getElementById("splash-date");
    this.splashLang = document.getElementById("splash-lang");
    this.splashLangWrapper = document.getElementById("splash-lang-wrapper");
    this.splashLink = document.getElementById("splash-link");
    this.splashLinkWrapper = document.getElementById("splash-link-wrapper");
    this.splashPlayBtn = document.getElementById("splash-play-btn");
    this.splashPlayBtnText = document.getElementById("splash-btn-text");
    this.btnSkipIntro = document.getElementById("splash-skip-intro-btn");
    this.clockCanvas = document.getElementById("clock-canvas");
    this.clockContext = this.clockCanvas ? this.clockCanvas.getContext("2d") : null;
    this.hudSlideNum = document.getElementById("hud-slide-num");
    this.indicatorCurSlide = document.getElementById("indicator-cur-slide");
    this.indicatorSlideTimer = document.getElementById("indicator-slide-timer");
    this.timeCurrent = document.getElementById("time-current");
    this.timeTotal = document.getElementById("time-total");
    this.scrubberTrack = document.getElementById("scrubber-track");
    this.scrubberTooltip = document.getElementById("scrubber-tooltip");
    this.scrubberTooltipImg = document.getElementById("scrubber-tooltip-img");
    this.scrubberTooltipText = document.getElementById("scrubber-tooltip-text");

    this._initCanvas();
    this._initScrubberHover();
    this._initStageNavigation();
    this._initTouchSwipe();
    this._initInactivity();
    this._initResizeListeners();
  }

  _initResizeListeners() {
    const onResize = () => {
      this._initCanvas();
      if (this.currentTalk) {
        this._setSlide(this.currentSlideIndex);
      }
    };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });
  }

  _initCanvas() {
    if (!this.clockCanvas) return;
    const dpr = window.devicePixelRatio || 1;
    const size = 80;
    this.clockCanvas.width = size * dpr;
    this.clockCanvas.height = size * dpr;
    this.clockCanvas.style.width = `${size}px`;
    this.clockCanvas.style.height = `${size}px`;
    if (this.clockContext) {
      this.clockContext.scale(dpr, dpr);
    }
  }

  _initStageNavigation() {
    if (this.stageNavPrev) {
      this.stageNavPrev.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.prevSlide();
      });
    }

    if (this.stageNavNext) {
      this.stageNavNext.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.nextSlide();
      });
    }
  }

  _initTouchSwipe() {
    const stageEl = this.stage || document.getElementById("player-stage");
    if (!stageEl) return;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let wasControlsHidden = false;

    stageEl.addEventListener("touchstart", (e) => {
      if (e.changedTouches && e.changedTouches.length > 0) {
        touchStartX = e.changedTouches[0].clientX;
        touchStartY = e.changedTouches[0].clientY;
        touchStartTime = Date.now();
        wasControlsHidden = document.body.classList.contains("inactivity-hidden");
      }
    }, { passive: true });

    stageEl.addEventListener("touchend", (e) => {
      if (e.changedTouches && e.changedTouches.length > 0) {
        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;
        const elapsed = Date.now() - touchStartTime;

        // If simple tap on stage (not swiping and not tapping a button/link/control)
        if (Math.abs(diffX) < 20 && Math.abs(diffY) < 20 && elapsed < 400) {
          const target = e.target;
          if (target && !target.closest("button") && !target.closest("a") && !target.closest(".scrubber-track") && !target.closest(".player-controls-dock") && !target.closest(".player-top-bar")) {
            this.toggleControls();
            return;
          }
        }

        // Horizontal swipe navigation (minimum 40px horizontal threshold)
        if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
          if (diffX < 0) {
            this.nextSlide();
          } else {
            this.prevSlide();
          }
        }
      }
    }, { passive: true });
  }

  _initInactivity() {
    // Controls stay visible by default during playback unless explicitly toggled via 'C'
  }

  showControls() {
    document.body.classList.remove("inactivity-hidden");
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
  }

  hideControls() {
    document.body.classList.add("inactivity-hidden");
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
  }

  toggleControls() {
    if (document.body.classList.contains("inactivity-hidden")) {
      this.showControls();
    } else {
      this.hideControls();
    }
  }

  /**
   * Loads and prepares a talk for playback.
   */
  async loadTalk(talk) {
    if (!talk) return;

    // Ensure playback is completely stopped and reset to a clean paused state
    this.isPlaying = false;
    this._stopAnimationLoop();
    this.audioEngine.stop();
    this._stopSlideVideo();
    this._stopSlideAudio();
    this.currentSlideMediaType = 'image';
    this.showControls();

    this.currentTalk = talk;
    this.currentSlideIndex = 1;
    this.slideElapsedMs = 0;
    this.delayMs = talk.delayMs || 0;
    this.inIntroDelay = (this.delayMs > 0);
    this.totalSlides = talk.slides ? Math.min(talk.slides.length, 20) : 20;

    // Update metadata header
    const tagEl = document.getElementById("player-event-tag");
    if (tagEl) tagEl.textContent = talk.eventTitle || "PechaKucha 20×20";

    const headEl = document.getElementById("player-heading");
    if (headEl) headEl.textContent = `${talk.speaker} — ${talk.title}`;

    // Populate Splash Screen
    const spkEl = document.getElementById("splash-speaker");
    if (spkEl) spkEl.textContent = talk.speaker;

    const ttlEl = document.getElementById("splash-title");
    if (ttlEl) ttlEl.textContent = talk.title;

    const evEl = document.getElementById("splash-event");
    if (evEl) evEl.textContent = talk.eventTitle || "PechaKucha";

    const dtEl = document.getElementById("splash-date");
    if (dtEl) dtEl.textContent = talk.eventDate || talk.date || "";

    const splashLangWrapper = document.getElementById("splash-lang-wrapper");
    const splashLang = document.getElementById("splash-lang");
    if (talk.language && talk.language.trim() !== "") {
      if (splashLang) splashLang.textContent = talk.language.toUpperCase();
      if (splashLangWrapper) splashLangWrapper.classList.remove("hidden");
    } else {
      if (splashLangWrapper) splashLangWrapper.classList.add("hidden");
    }
    
    const splashLinkWrapper = document.getElementById("splash-link-wrapper");
    const splashLink = document.getElementById("splash-link");
    if (talk.link && talk.link.trim() !== "") {
      if (splashLink) {
        splashLink.href = talk.link;
        splashLink.textContent = talk.link.replace(/^https?:\/\//, "");
      }
      if (splashLinkWrapper) splashLinkWrapper.classList.remove("hidden");
    } else {
      if (splashLinkWrapper) splashLinkWrapper.classList.add("hidden");
    }

    const cp = window.dataStore && window.dataStore.getContentProtection ? window.dataStore.getContentProtection() : {};
    const isCpOn = window.dataStore && window.dataStore.isContentProtectionEnabled ? window.dataStore.isContentProtectionEnabled() : false;
    const useBlob = isCpOn && (cp.blobAudio !== false);

    this._initContentProtection();

    // Set slide image (slide 1)
    this._setSlide(1);

    // Setup audio engine
    const totalTalkSec = Math.round((this.delayMs + (this.totalSlides * this.slideDurationMs)) / 1000);
    if (talk.audio) {
      await this.audioEngine.load(talk.audio, totalTalkSec, useBlob);
    } else {
      await this.audioEngine.load(null, totalTalkSec, false);
    }

    // Build 20-segment Scrubber
    this._buildScrubber();
    this._updateScrubber(1, 0);
    this._updateNavButtons();

    // Show splash screen initially
    this._showSplash();
    if (this.splashPlayBtnText) {
      this.splashPlayBtnText.textContent = window.i18n ? window.i18n.t("startTalk") : "Start Talk";
    }
    if (this.btnSkipIntro) {
      if (this.delayMs > 0) {
        this.btnSkipIntro.classList.remove("hidden");
      } else {
        this.btnSkipIntro.classList.add("hidden");
      }
    }
    this._updatePlayPauseIcons();
    this._drawClock(0);
    this._updateHud(1, 20);

    if (this.timeCurrent) this.timeCurrent.textContent = "00:00";
    if (this.timeTotal) this.timeTotal.textContent = this._formatTime(totalTalkSec);
  }

  _buildScrubber() {
    if (!this.scrubberTrack) return;
    this.scrubberTrack.innerHTML = "";

    for (let i = 1; i <= this.totalSlides; i++) {
      const seg = document.createElement("div");
      seg.className = `scrubber-segment ${i === 1 ? "active" : ""}`;
      seg.dataset.slide = i;

      const fill = document.createElement("div");
      fill.className = "scrubber-fill";
      seg.appendChild(fill);

      seg.addEventListener("click", (e) => {
        e.stopPropagation();
        this.jumpToSlide(i);
      });

      this.scrubberTrack.appendChild(seg);
    }
  }

  _initScrubberHover() {
    if (!this.scrubberTrack || !this.scrubberTooltip) return;

    const handleScrubAt = (clientX) => {
      if (!this.currentTalk || !this.currentTalk.slides) return;
      const rect = this.scrubberTrack.getBoundingClientRect();
      const x = clientX - rect.left;
      const pct = Math.max(0, Math.min(1, x / rect.width));
      const targetSlide = Math.min(this.totalSlides, Math.max(1, Math.floor(pct * this.totalSlides) + 1));

      const slideIdx = targetSlide - 1;
      if (this.currentTalk.slides[slideIdx]) {
        this.scrubberTooltipImg.src = this.currentTalk.slides[slideIdx];
      }

      const approxSeconds = (this.delayMs + ((targetSlide - 1) * this.slideDurationMs)) / 1000;
      this.scrubberTooltipText.textContent = window.i18n
        ? window.i18n.t("slideTooltip", { slide: targetSlide, time: this._formatTime(approxSeconds) })
        : `Slide ${targetSlide} (${this._formatTime(approxSeconds)})`;

      const clampedX = Math.max(20, Math.min(rect.width - 20, x));
      this.scrubberTooltip.style.left = `${clampedX}px`;
      this.scrubberTooltip.classList.remove("hidden");
      return targetSlide;
    };

    this.scrubberTrack.addEventListener("mousemove", (e) => {
      handleScrubAt(e.clientX);
    });

    this.scrubberTrack.addEventListener("mouseleave", () => {
      this.scrubberTooltip.classList.add("hidden");
    });

    // Touch scrubbing support on mobile devices
    let isTouchScrubbing = false;
    let touchSlideTarget = 1;

    this.scrubberTrack.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches.length > 0) {
        isTouchScrubbing = true;
        this.showControls();
        const slide = handleScrubAt(e.touches[0].clientX);
        if (slide) touchSlideTarget = slide;
      }
    }, { passive: true });

    this.scrubberTrack.addEventListener("touchmove", (e) => {
      if (isTouchScrubbing && e.touches && e.touches.length > 0) {
        const slide = handleScrubAt(e.touches[0].clientX);
        if (slide) touchSlideTarget = slide;
      }
    }, { passive: true });

    const endTouchScrub = () => {
      if (isTouchScrubbing) {
        isTouchScrubbing = false;
        this.scrubberTooltip.classList.add("hidden");
        if (touchSlideTarget) {
          this.jumpToSlide(touchSlideTarget);
        }
      }
    };

    this.scrubberTrack.addEventListener("touchend", endTouchScrub, { passive: true });
    this.scrubberTrack.addEventListener("touchcancel", endTouchScrub, { passive: true });
  }

  _startAnimationLoop() {
    const loop = () => {
      if (!this.isPlaying) return;
      this._syncPlayback();
      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  _stopAnimationLoop() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  /**
   * Synchronizes slide display and clock from audio engine.
   */
  _syncPlayback() {
    if (!this.currentTalk) return;

    const curAudioSec = this.audioEngine.getCurrentTime();
    const curAudioMs = curAudioSec * 1000;
    const talkTimeMs = curAudioMs - this.delayMs;

    let slideNum = 1;
    let slideProgress = 0; // 0 to 1
    let slideRemainingSec = 20;
    let wasInIntro = this.inIntroDelay;

    if (talkTimeMs < 0) {
      // In intro delay offset: audio is playing from the beginning, start screen remains visible!
      this.inIntroDelay = true;
      slideNum = 1;
      const introProgress = (this.delayMs > 0) ? Math.max(0, Math.min(1, curAudioMs / this.delayMs)) : 0;
      slideProgress = 0;
      slideRemainingSec = Math.max(1, Math.ceil(Math.abs(talkTimeMs) / 1000));

      const splash = this.splashOverlay || this.splashScreen || document.getElementById("player-splash");
      if (splash && splash.classList.contains("hidden")) {
        this._showSplash();
      }

      if (this.splashPlayBtnText) {
        const timeStr = `${slideRemainingSec}s`;
        const isAudioActive = this.isPlaying;
        this.splashPlayBtnText.textContent = isAudioActive
          ? (window.i18n ? window.i18n.t("introPlaying", { time: timeStr }) : `Intro Playing (${timeStr})`)
          : (window.i18n ? window.i18n.t("resumeIntro", { time: timeStr }) : `Resume Intro (${timeStr})`);
      }

      this._drawClock(introProgress);
    } else {
      this.inIntroDelay = false;
      // Delay has elapsed: hide start screen and show slide 1..20
      const splash = this.splashOverlay || this.splashScreen || document.getElementById("player-splash");
      if (splash && !splash.classList.contains("hidden")) {
        this._hideSplash();
      }

      slideNum = Math.min(this.totalSlides, Math.floor(talkTimeMs / this.slideDurationMs) + 1);
      const slideElapsedMs = talkTimeMs % this.slideDurationMs;
      slideProgress = Math.max(0, Math.min(1, slideElapsedMs / this.slideDurationMs));
      slideRemainingSec = Math.max(0, Math.ceil((this.slideDurationMs - slideElapsedMs) / 1000));

      this._drawClock(slideProgress);
    }

    if (slideNum !== this.currentSlideIndex || (talkTimeMs >= 0 && wasInIntro)) {
      const currentSlideElapsedSec = talkTimeMs >= 0 ? ((talkTimeMs % this.slideDurationMs) / 1000) : 0;
      this._setSlide(slideNum, currentSlideElapsedSec);
    } else if (talkTimeMs >= 0) {
      const slideElapsedMs = talkTimeMs % this.slideDurationMs;
      this._syncSlideMediaPlayback(slideElapsedMs / 1000);
    }

    this._updateHud(slideNum, slideRemainingSec);
    this._updateScrubber(slideNum, slideProgress);
    this._updateNavButtons();

    if (this.timeCurrent) {
      this.timeCurrent.textContent = this._formatTime(curAudioSec);
    }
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
    if (this.currentSlideVideo) {
      try {
        this.currentSlideVideo.pause();
        this.currentSlideVideo.removeAttribute("src");
        this.currentSlideVideo.load();
        this.currentSlideVideo.classList.add("hidden");
      } catch (e) {}
    }
  }

  _stopSlideAudio() {
    if (this.slideAudioEngine) {
      try {
        this.slideAudioEngine.pause();
        this.slideAudioEngine.removeAttribute("src");
        this.slideAudioEngine.load();
      } catch (e) {}
    }
  }

  _syncSlideMediaPlayback(slideElapsedSec) {
    if (!this.currentSlideMediaType || this.inIntroDelay) return;

    if (this.currentSlideMediaType === 'video' && this.currentSlideVideo) {
      const vidDur = this.currentSlideVideo.duration;
      const isPastEnd = (vidDur && !isNaN(vidDur) && isFinite(vidDur)) ? (slideElapsedSec >= vidDur - 0.05) : false;

      if (!isPastEnd) {
        if (typeof slideElapsedSec === 'number' && Math.abs(this.currentSlideVideo.currentTime - slideElapsedSec) > 0.6) {
          try { this.currentSlideVideo.currentTime = slideElapsedSec; } catch (e) {}
        }
        if (this.isPlaying && this.currentSlideVideo.paused && !this.currentSlideVideo.ended) {
          this.currentSlideVideo.play().catch(() => {});
        } else if (!this.isPlaying && !this.currentSlideVideo.paused) {
          this.currentSlideVideo.pause();
        }
      } else {
        if (!this.currentSlideVideo.paused) {
          this.currentSlideVideo.pause();
        }
      }
    } else if (this.currentSlideMediaType === 'audio' && this.slideAudioEngine) {
      const audDur = this.slideAudioEngine.duration;
      const isPastEnd = (audDur && !isNaN(audDur) && isFinite(audDur)) ? (slideElapsedSec >= audDur - 0.05) : false;

      if (!isPastEnd) {
        if (typeof slideElapsedSec === 'number' && Math.abs(this.slideAudioEngine.currentTime - slideElapsedSec) > 0.6) {
          try { this.slideAudioEngine.currentTime = slideElapsedSec; } catch (e) {}
        }
        if (this.isPlaying && this.slideAudioEngine.paused && !this.slideAudioEngine.ended) {
          this.slideAudioEngine.play().catch(() => {});
        } else if (!this.isPlaying && !this.slideAudioEngine.paused) {
          this.slideAudioEngine.pause();
        }
      } else {
        if (!this.slideAudioEngine.paused) {
          this.slideAudioEngine.pause();
        }
      }
    }
  }

  _setSlide(slideNum, explicitElapsedSec = null) {
    this.currentSlideIndex = slideNum;
    const idx = slideNum - 1;

    if (!this.currentTalk || !this.currentTalk.slides || !this.currentTalk.slides[idx]) {
      this._stopSlideVideo();
      this._stopSlideAudio();
      this._updateNavButtons();
      return;
    }

    const curAudioMs = this.audioEngine.getCurrentTime() * 1000;
    const talkTimeMs = curAudioMs - this.delayMs;
    const isDuringIntro = (curAudioMs < this.delayMs);
    const slideElapsedSec = (explicitElapsedSec !== null)
      ? explicitElapsedSec
      : (isDuringIntro ? 0 : Math.max(0, (talkTimeMs % this.slideDurationMs) / 1000));

    const slideUrl = this.currentTalk.slides[idx];
    const mediaType = this._getMediaType(slideUrl);
    this.currentSlideMediaType = mediaType;

    const splash = this.splashOverlay || this.splashScreen || document.getElementById("player-splash");

    if (mediaType === 'video') {
      // Hide images / canvas, stop slide audio
      if (this.currentSlideImg) this.currentSlideImg.classList.add("hidden");
      if (this.slideCanvas) this.slideCanvas.classList.add("hidden");
      if (splash && !isDuringIntro) this._hideSplash();
      this._stopSlideAudio();

      if (this.currentSlideVideo) {
        if (!isDuringIntro) {
          this.currentSlideVideo.classList.remove("hidden");
        } else {
          this.currentSlideVideo.classList.add("hidden");
        }
        const fullSlideUrl = new URL(slideUrl, window.location.href).href;
        if (this.currentSlideVideo.src !== fullSlideUrl && this.currentSlideVideo.src !== slideUrl) {
          this.currentSlideVideo.src = slideUrl;
        }
        try {
          this.currentSlideVideo.currentTime = slideElapsedSec;
        } catch (e) {}

        const isMuted = this.audioEngine ? this.audioEngine.isMuted : false;
        const masterVol = this.audioEngine ? this.audioEngine.volume : 1;
        this.currentSlideVideo.muted = isMuted;
        this.currentSlideVideo.volume = isMuted ? 0 : masterVol;

        if (this.isPlaying && !isDuringIntro) {
          this.currentSlideVideo.play().catch(() => {});
        } else {
          this.currentSlideVideo.pause();
        }
      }
    } else if (mediaType === 'audio') {
      // Audio slide: display talk start/splash screen visual, hide video, hide image/canvas
      if (this.currentSlideImg) this.currentSlideImg.classList.add("hidden");
      if (this.slideCanvas) this.slideCanvas.classList.add("hidden");
      this._stopSlideVideo();

      if (splash) {
        this._showSplash();
      }

      if (this.slideAudioEngine) {
        const fullSlideUrl = new URL(slideUrl, window.location.href).href;
        if (this.slideAudioEngine.src !== fullSlideUrl && this.slideAudioEngine.src !== slideUrl) {
          this.slideAudioEngine.src = slideUrl;
        }
        try {
          this.slideAudioEngine.currentTime = slideElapsedSec;
        } catch (e) {}

        const isMuted = this.audioEngine ? this.audioEngine.isMuted : false;
        const masterVol = this.audioEngine ? this.audioEngine.volume : 1;
        this.slideAudioEngine.muted = isMuted;
        this.slideAudioEngine.volume = isMuted ? 0 : masterVol;

        if (this.isPlaying && !isDuringIntro) {
          this.slideAudioEngine.play().catch(() => {});
        } else {
          this.slideAudioEngine.pause();
        }
      }
    } else {
      // Standard image slide
      this._stopSlideVideo();
      this._stopSlideAudio();
      if (splash && !isDuringIntro) {
        this._hideSplash();
      }

      const cp = window.dataStore && window.dataStore.getContentProtection ? window.dataStore.getContentProtection() : {};
      const isCpOn = window.dataStore && window.dataStore.isContentProtectionEnabled ? window.dataStore.isContentProtectionEnabled() : false;
      const useCanvas = isCpOn && (cp.canvasRendering !== false);

      if (useCanvas && this.slideCanvas) {
        if (this.currentSlideImg) this.currentSlideImg.classList.add("hidden");
        this.slideCanvas.classList.remove("hidden");
        this._renderSlideToCanvas(slideUrl, cp.watermark);

        // Preload next slide in memory if it's an image
        if (this.currentTalk.slides[idx + 1] && this._getMediaType(this.currentTalk.slides[idx + 1]) === 'image') {
          this._preloadImageInMemory(this.currentTalk.slides[idx + 1]);
        }
      } else {
        if (this.slideCanvas) this.slideCanvas.classList.add("hidden");
        if (this.currentSlideImg) {
          this.currentSlideImg.classList.remove("hidden");
          this.currentSlideImg.src = slideUrl;
        }
        if (this.currentTalk.slides[idx + 1] && this.preloadSlideImg && this._getMediaType(this.currentTalk.slides[idx + 1]) === 'image') {
          this.preloadSlideImg.src = this.currentTalk.slides[idx + 1];
        }
      }
    }

    this._updateNavButtons();
  }

  _renderSlideToCanvas(src, watermarkText) {
    if (!this.slideCanvas || !this.slideCanvasCtx) return;
    const ctx = this.slideCanvasCtx;
    const canvas = this.slideCanvas;

    let img = this._cachedSlideImages.get(src);
    if (!img) {
      img = new Image();
      img.crossOrigin = "anonymous";
      img.src = src;
      this._cachedSlideImages.set(src, img);
    }

    const draw = () => {
      if (!img.naturalWidth || !img.naturalHeight) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
      const displayW = rect.width > 0 ? rect.width : 1280;
      const displayH = rect.height > 0 ? rect.height : 720;

      const targetW = Math.round(displayW * dpr);
      const targetH = Math.round(displayH * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, displayW, displayH);

      // Aspect ratio calculation to fit cleanly without stretching
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const targetAspect = displayW / displayH;
      let drawW, drawH, drawX, drawY;

      if (imgAspect > targetAspect) {
        drawW = displayW;
        drawH = displayW / imgAspect;
        drawX = 0;
        drawY = (displayH - drawH) / 2;
      } else {
        drawH = displayH;
        drawW = displayH * imgAspect;
        drawX = (displayW - drawW) / 2;
        drawY = 0;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      // Optional subtle watermark
      if (watermarkText && watermarkText.trim() !== "") {
        ctx.font = "600 13px 'JetBrains Mono', monospace";
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText(watermarkText, drawX + drawW - 16, drawY + drawH - 12);
      }

      ctx.restore();
    };

    if (img.complete && img.naturalWidth > 0) {
      draw();
    } else {
      img.onload = draw;
    }
  }

  _preloadImageInMemory(src) {
    if (this._cachedSlideImages.has(src)) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    this._cachedSlideImages.set(src, img);
  }

  _initContentProtection() {
    const isCpOn = window.dataStore && window.dataStore.isContentProtectionEnabled ? window.dataStore.isContentProtectionEnabled() : false;
    const cp = window.dataStore && window.dataStore.getContentProtection ? window.dataStore.getContentProtection() : {};

    if (isCpOn) {
      document.body.classList.add("content-protected");
      if (cp.preventContextMenu !== false) {
        const prevent = (e) => e.preventDefault();
        const targets = [
          document.getElementById("view-player"),
          document.getElementById("player-stage"),
          document.getElementById("slide-frame"),
          document.getElementById("slide-canvas"),
          document.getElementById("current-slide-img"),
          document.getElementById("player-viewport-container"),
          document.getElementById("scrubber-tooltip")
        ];
        targets.forEach(el => {
          if (el && !el._cpAttached) {
            el.addEventListener("contextmenu", prevent);
            el.addEventListener("dragstart", prevent);
            el._cpAttached = true;
          }
        });
      }
    } else {
      document.body.classList.remove("content-protected");
    }
  }

  _updateNavButtons() {
    const curAudioMs = this.audioEngine ? (this.audioEngine.getCurrentTime() * 1000) : 0;
    const isAtStart = (this.currentSlideIndex <= 1 && curAudioMs <= 0.1);
    const isAtEnd = (this.currentSlideIndex >= this.totalSlides);

    const btnFirst = document.getElementById("btn-first-slide");
    const btnPrev = document.getElementById("btn-prev-slide");
    const btnNext = document.getElementById("btn-next-slide");
    const btnLast = document.getElementById("btn-last-slide");

    if (btnFirst) btnFirst.disabled = isAtStart;
    if (btnPrev) btnPrev.disabled = (this.currentSlideIndex <= 1 && curAudioMs <= (this.delayMs || 0));
    if (btnNext) btnNext.disabled = isAtEnd;
    if (btnLast) btnLast.disabled = isAtEnd;

    if (this.stageNavPrev) {
      this.stageNavPrev.classList.toggle("disabled", this.currentSlideIndex <= 1 && curAudioMs <= (this.delayMs || 0));
    }
    if (this.stageNavNext) {
      this.stageNavNext.classList.toggle("disabled", isAtEnd);
    }
  }

  jumpToBeginning() {
    if (!this.currentTalk) return;
    this.showControls();
    this.currentSlideIndex = 1;
    this.slideElapsedMs = 0;
    this.audioEngine.seek(0);
    this._stopSlideVideo();
    this._stopSlideAudio();

    if (this.delayMs > 0) {
      this.inIntroDelay = true;
      this._showSplash();
    } else {
      this.inIntroDelay = false;
      this._setSlide(1, 0);
      this._hideSplash();
    }

    this._drawClock(0);
    this._updateHud(1, 20);
    this._updateScrubber(1, 0);
    this._updateNavButtons();

    if (this.timeCurrent) {
      this.timeCurrent.textContent = "00:00";
    }
  }

  jumpToEnd() {
    if (!this.currentTalk) return;
    this.jumpToSlide(this.totalSlides);
  }

  _updateHud(slideNum, remainingSec) {
    if (this.hudSlideNum) this.hudSlideNum.textContent = slideNum;
    if (this.indicatorCurSlide) this.indicatorCurSlide.textContent = slideNum;
    const pill = document.querySelector(".slide-indicator-pill");
    if (pill) {
      const slideSpan = pill.querySelector("span:not(.indicator-timer)");
      if (slideSpan) {
        slideSpan.innerHTML = window.i18n
          ? window.i18n.t("slideIndicatorHtml", { current: slideNum, total: this.totalSlides || 20 })
          : `Slide <strong id="indicator-cur-slide">${slideNum}</strong> of <strong>${this.totalSlides || 20}</strong>`;
        this.indicatorCurSlide = document.getElementById("indicator-cur-slide");
      }
    }
    if (this.indicatorSlideTimer) this.indicatorSlideTimer.textContent = `${remainingSec}s`;
  }

  _updateScrubber(curSlide, curProgress) {
    if (!this.scrubberTrack) return;
    const segments = this.scrubberTrack.children;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const slideIndex = i + 1;
      const fill = seg.querySelector(".scrubber-fill");

      if (slideIndex < curSlide) {
        seg.className = "scrubber-segment completed";
        if (fill) fill.style.width = "100%";
      } else if (slideIndex === curSlide) {
        seg.className = "scrubber-segment active";
        if (fill) fill.style.width = `${curProgress * 100}%`;
      } else {
        seg.className = "scrubber-segment";
        if (fill) fill.style.width = "0%";
      }
    }
  }

  _drawClock(progress) {
    if (!this.clockContext) return;
    const ctx = this.clockContext;
    const size = 80;
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = 34;

    ctx.clearRect(0, 0, size, size);

    // Background circle track
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2, false);
    ctx.fillStyle = "rgba(11, 15, 23, 0.75)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.stroke();

    // Progress arc
    if (progress > 0) {
      ctx.beginPath();
      const startAngle = -0.5 * Math.PI;
      const endAngle = startAngle + (progress * Math.PI * 2);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle, false);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = "#e63946"; // PechaKucha crimson
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }

  _getSlideStartTimeSec(slideNum) {
    return Math.max(0, (this.delayMs + ((slideNum - 1) * this.slideDurationMs)) / 1000);
  }

  // ==========================================
  // Slide Jumping and Audio Navigation Methods
  // ==========================================

  /**
   * Jumps directly to slide `slideNum` (1..20) and aligns audio playback.
   */
  jumpToSlide(slideNum) {
    if (!this.currentTalk) return;
    this.showControls();

    const targetSlide = Math.max(1, Math.min(this.totalSlides, slideNum));
    const targetAudioSec = this._getSlideStartTimeSec(targetSlide);

    this.currentSlideIndex = targetSlide;
    this.slideElapsedMs = 0;
    this.inIntroDelay = false;

    // Seek audio engine immediately
    this.audioEngine.seek(targetAudioSec);
    if (this.isPlaying) {
      this.audioEngine.play(targetAudioSec);
    }

    // Refresh UI instantly with explicit 0 elapsed seconds
    this._setSlide(targetSlide, 0);
    this._hideSplash();
    this._drawClock(0);
    this._updateHud(targetSlide, 20);
    this._updateScrubber(targetSlide, 0);
    this._updateNavButtons();

    if (this.timeCurrent) {
      this.timeCurrent.textContent = this._formatTime(targetAudioSec);
    }
  }

  /**
   * Jumps to the next slide or skips intro if in delay.
   */
  nextSlide() {
    if (!this.currentTalk) return;
    this.showControls();
    const curAudioSec = this.audioEngine.getCurrentTime();
    if (curAudioSec * 1000 < this.delayMs) {
      this.skipIntro();
    } else if (this.currentSlideIndex < this.totalSlides) {
      this.jumpToSlide(this.currentSlideIndex + 1);
    }
  }

  /**
   * Skips the intro delay and starts Slide 1 immediately.
   */
  skipIntro() {
    if (!this.currentTalk) return;
    this.showControls();
    this.jumpToSlide(1);
    if (!this.isPlaying) {
      this.play();
    }
  }

  /**
   * Jumps to the previous slide.
   */
  prevSlide() {
    if (!this.currentTalk) return;
    this.showControls();
    if (this.currentSlideIndex > 1) {
      this.jumpToSlide(this.currentSlideIndex - 1);
    } else {
      this.jumpToSlide(1);
    }
  }

  seekToSlide(slideNum) {
    this.jumpToSlide(slideNum);
  }

  // Playback Control Actions
  async play() {
    if (!this.currentTalk) return;
    this.isPlaying = true;
    this._updatePlayPauseIcons();

    const curAudioSec = this.audioEngine.getCurrentTime();
    const isDuringIntro = (curAudioSec * 1000 < this.delayMs);

    // Only hide splash screen if delay has already elapsed
    if (!isDuringIntro) {
      this._hideSplash();
    } else {
      this._showSplash();
    }

    this._startAnimationLoop();

    // Reveal controls on play
    this.showControls();

    const started = await this.audioEngine.play(curAudioSec);
    if (started === false) {
      this.isPlaying = false;
      this._stopAnimationLoop();
      this._updatePlayPauseIcons();
      this._showSplash();
      if (this.currentSlideVideo) this.currentSlideVideo.pause();
      if (this.slideAudioEngine) this.slideAudioEngine.pause();
    } else {
      if (!isDuringIntro) {
        if (this.currentSlideMediaType === 'video' && this.currentSlideVideo && this.currentSlideVideo.paused && !this.currentSlideVideo.ended) {
          this.currentSlideVideo.play().catch(() => {});
        } else if (this.currentSlideMediaType === 'audio' && this.slideAudioEngine && this.slideAudioEngine.paused && !this.slideAudioEngine.ended) {
          this.slideAudioEngine.play().catch(() => {});
        }
      }
    }
  }

  pause() {
    this.isPlaying = false;
    this._stopAnimationLoop();
    this._updatePlayPauseIcons();
    this.audioEngine.pause();

    if (this.currentSlideVideo) {
      this.currentSlideVideo.pause();
    }
    if (this.slideAudioEngine) {
      this.slideAudioEngine.pause();
    }

    // Controls must remain visible when paused
    this.showControls();

    const curAudioSec = this.audioEngine.getCurrentTime();
    if (curAudioSec * 1000 < this.delayMs && this.splashPlayBtnText) {
      const slideRemainingSec = Math.max(1, Math.ceil(Math.abs(this.delayMs - curAudioSec * 1000) / 1000));
      this.splashPlayBtnText.textContent = (curAudioSec > 0)
        ? (window.i18n ? window.i18n.t("resumeIntro", { time: `${slideRemainingSec}s` }) : `Resume Intro (${slideRemainingSec}s)`)
        : (window.i18n ? window.i18n.t("startTalk") : "Start Talk");
    }
  }

  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  setSpeed(speed) {
    this.showControls();
    this.audioEngine.setPlaybackRate(speed);
    if (this.currentSlideVideo) this.currentSlideVideo.playbackRate = speed;
    if (this.slideAudioEngine) this.slideAudioEngine.playbackRate = speed;
    const btn = document.getElementById("btn-speed");
    if (btn) btn.textContent = `${speed.toFixed(1)}×`;
  }

  setVolume(vol) {
    this.showControls();
    this.audioEngine.setVolume(vol);
    const effVol = this.audioEngine.isMuted ? 0 : vol;
    if (this.currentSlideVideo) this.currentSlideVideo.volume = effVol;
    if (this.slideAudioEngine) this.slideAudioEngine.volume = effVol;
    this._updateVolumeIcons();
  }

  toggleMute() {
    this.showControls();
    this.audioEngine.setMute(!this.audioEngine.isMuted);
    const isMuted = this.audioEngine.isMuted;
    const effVol = isMuted ? 0 : this.audioEngine.volume;
    if (this.currentSlideVideo) {
      this.currentSlideVideo.muted = isMuted;
      this.currentSlideVideo.volume = effVol;
    }
    if (this.slideAudioEngine) {
      this.slideAudioEngine.muted = isMuted;
      this.slideAudioEngine.volume = effVol;
    }
    this._updateVolumeIcons();
  }

  toggleFullscreen() {
    this.showControls();
    if (window.uiManager && window.uiManager.toggleUniversalFullscreen) {
      window.uiManager.toggleUniversalFullscreen();
      return;
    }

    try {
      const docElm = document.documentElement;
      const isInFullScreen = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement);

      if (!isInFullScreen) {
        if (docElm.requestFullscreen) {
          const p = docElm.requestFullscreen();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } else if (docElm.webkitRequestFullscreen) {
          docElm.webkitRequestFullscreen();
        } else if (docElm.mozRequestFullScreen) {
          docElm.mozRequestFullScreen();
        }
      } else {
        if (document.exitFullscreen) {
          const p = document.exitFullscreen();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          document.mozCancelFullScreen();
        }
      }
    } catch (e) {}
  }

  _showSplash() {
    const splash = this.splashOverlay || this.splashScreen || document.getElementById("player-splash");
    if (splash) splash.classList.remove("hidden");
    const curAudioMs = this.audioEngine.getCurrentTime() * 1000;
    if (this.btnSkipIntro) {
      if (this.delayMs > 0 && curAudioMs < this.delayMs) {
        this.btnSkipIntro.classList.remove("hidden");
      } else {
        this.btnSkipIntro.classList.add("hidden");
      }
    }
  }

  _hideSplash() {
    const splash = this.splashOverlay || this.splashScreen || document.getElementById("player-splash");
    if (splash) splash.classList.add("hidden");
    if (this.btnSkipIntro) this.btnSkipIntro.classList.add("hidden");
  }

  _updatePlayPauseIcons() {
    const isPlaying = !!this.isPlaying;

    const playIcon = document.getElementById("icon-play");
    const pauseIcon = document.getElementById("icon-pause");
    if (playIcon && pauseIcon) {
      playIcon.classList.toggle("hidden", isPlaying);
      pauseIcon.classList.toggle("hidden", !isPlaying);
    }

    const splashPlayIcon = document.getElementById("splash-icon-play");
    const splashPauseIcon = document.getElementById("splash-icon-pause");
    if (splashPlayIcon && splashPauseIcon) {
      splashPlayIcon.classList.toggle("hidden", isPlaying);
      splashPauseIcon.classList.toggle("hidden", !isPlaying);
    }
  }

  _updateVolumeIcons() {
    const volHigh = document.getElementById("icon-vol-high");
    const volMute = document.getElementById("icon-vol-mute");
    const isMuted = this.audioEngine.isMuted || this.audioEngine.volume === 0;

    if (volHigh && volMute) {
      volHigh.classList.toggle("hidden", isMuted);
      volMute.classList.toggle("hidden", !isMuted);
    }
  }

  _onTalkEnded() {
    if (this.autoplayNext && this.currentTalk) {
      const nextTalk = window.dataStore.getNextTalk(this.currentTalk.id);
      if (nextTalk) {
        this.loadTalk(nextTalk);
        this.play();
        return;
      }
    }
    this.pause();
    this._showSplash();
  }

  _formatTime(sec) {
    const totalSec = Math.floor(sec);
    const mins = Math.floor(totalSec / 60);
    const remainingSec = totalSec % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSec.toString().padStart(2, "0")}`;
  }

  onLanguageChanged(lang) {
    this._updateHud(this.currentSlideIndex || 1, 20);
    if (this.splashPlayBtnText) {
      const curAudioSec = this.audioEngine ? this.audioEngine.getCurrentTime() : 0;
      if (curAudioSec * 1000 < this.delayMs) {
        const slideRemainingSec = Math.max(1, Math.ceil(Math.abs(this.delayMs - curAudioSec * 1000) / 1000));
        if (this.isPlaying) {
          this.splashPlayBtnText.textContent = window.i18n ? window.i18n.t("introPlaying", { time: `${slideRemainingSec}s` }) : `Intro Playing (${slideRemainingSec}s)`;
        } else {
          this.splashPlayBtnText.textContent = (curAudioSec > 0)
            ? (window.i18n ? window.i18n.t("resumeIntro", { time: `${slideRemainingSec}s` }) : `Resume Intro (${slideRemainingSec}s)`)
            : (window.i18n ? window.i18n.t("startTalk") : "Start Talk");
        }
      } else {
        if (!this.isPlaying && this.currentSlideIndex === 1 && curAudioSec === 0) {
          this.splashPlayBtnText.textContent = window.i18n ? window.i18n.t("startTalk") : "Start Talk";
        } else if (!this.isPlaying) {
          this.splashPlayBtnText.textContent = window.i18n ? window.i18n.t("resumeTalk") : "Resume Talk";
        }
      }
    }
    if (this.btnSkipIntro && window.i18n) {
      this.btnSkipIntro.textContent = window.i18n.t("skipIntro");
      this.btnSkipIntro.title = window.i18n.t("skipIntroTooltip");
    }
    this._updateNavButtons();
  }

  reset() {
    this.pause();
    this.showControls();
    this.audioEngine.stop();
    this.currentTalk = null;
    this.currentSlideIndex = 1;
    this.slideElapsedMs = 0;
  }
}

// Global instance
window.talkPlayer = new TalkPlayer();
window.player = window.talkPlayer;
