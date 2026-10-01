/**
 * PechaKucha Archive - Application Main Entry & Router
 * Manages app initialization, URL hash routing, and global keyboard shortcuts.
 */

document.addEventListener('DOMContentLoaded', async () => {
  try {
    // 1. Load static JSON data archive
    await window.dataStore.loadArchive('data/archive.json');

    // 1.5. Initialize Internationalization (i18n)
    if (window.i18n) {
      window.i18n.init(window.dataStore.getLanguages(), window.dataStore.getDefaultLanguage());
    }

    // 1.6. Check Password Protection Gate
    if (window.dataStore.isPasswordProtected() && !window.dataStore.isSessionUnlocked()) {
      await showPasswordGate();
    }

    // 1.8. Configure Search Engine Visibility (Robots Meta Tag)
    const metaRobots = document.getElementById('meta-robots') || document.querySelector('meta[name="robots"]');
    if (window.dataStore.isSearchEngineHidden()) {
      if (metaRobots) {
        metaRobots.setAttribute('content', 'noindex, nofollow');
      } else {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex, nofollow';
        document.head.appendChild(meta);
      }
    } else if (metaRobots) {
      metaRobots.setAttribute('content', 'index, follow');
    }

    // 2. Initialize UI components and catalog views
    window.uiManager.initCatalogUI();

    // 3. Initialize URL Hash Router
    initRouter();

    // 4. Register Global Keyboard Shortcuts
    initKeyboardShortcuts();

    // 5. Mobile & Safari Audio Gesture Unlocker
    const unlockAudioSession = () => {
      if (window.talkPlayer && window.talkPlayer.audioEngine) {
        window.talkPlayer.audioEngine.unlockAudio();
      }
      window.removeEventListener("touchstart", unlockAudioSession, true);
      window.removeEventListener("touchend", unlockAudioSession, true);
      window.removeEventListener("click", unlockAudioSession, true);
    };
    window.addEventListener("touchstart", unlockAudioSession, { capture: true, passive: true });
    window.addEventListener("touchend", unlockAudioSession, { capture: true, passive: true });
    window.addEventListener("click", unlockAudioSession, { capture: true, passive: true });

    console.log('PechaKucha Archive successfully initialized.');
  } catch (err) {
    console.error('Initialization error:', err);
    const mainEl = document.getElementById('app-main') || document.body;
    mainEl.innerHTML = `
      <div class="empty-state" style="padding: 60px 24px; text-align: center;">
        <div class="empty-icon" style="font-size: 48px; margin-bottom: 16px;">⚠️</div>
        <h3>Failed to load archive data</h3>
        <p style="color: var(--text-secondary); margin: 8px 0 24px;">${err.message}</p>
        <button class="btn btn-primary" onclick="location.reload()">Reload Application</button>
      </div>
    `;
  }
});

/**
 * URL Hash Routing Handler.
 */
function initRouter() {
  const handleRoute = () => {
    if (window.uiManager && window.uiManager._handleHashRouting) {
      window.uiManager._handleHashRouting();
    }
  };

  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}

/**
 * Global Keyboard Navigation.
 */
function initKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // If password gate is active, do not intercept keys
    if (document.getElementById('pk-password-gate')) {
      return;
    }

    // Never intercept browser navigation, reload, devtools, or OS combos (Cmd+R, Ctrl+R, F5, etc.)
    if (e.metaKey || e.ctrlKey || e.altKey) {
      return;
    }

    if (e.key && e.key.startsWith('F') && e.key.length > 1) {
      return;
    }

    // If typing in search box or input elements, ignore playback shortcuts
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) {
      if (e.key === 'Escape') {
        e.target.blur();
      }
      return;
    }

    // Modal / Help shortcuts (work across all views)
    if (e.key === 'k' || e.key === 'K' || e.key === '?') {
      e.preventDefault();
      if (window.uiManager) window.uiManager.toggleShortcutsModal();
      return;
    }

    if (e.key === 'Escape') {
      if (window.uiManager && window.uiManager.isPageViewerOpen && window.uiManager.isPageViewerOpen()) {
        e.preventDefault();
        window.uiManager.closePageView();
        return;
      }
      if (window.uiManager && window.uiManager.isShortcutsModalOpen && window.uiManager.isShortcutsModalOpen()) {
        e.preventDefault();
        window.uiManager.toggleShortcutsModal(false);
        return;
      }
      if (window.uiManager && window.uiManager.currentView === 'player') {
        e.preventDefault();
        window.uiManager.navigateTo(window.uiManager.lastListView || 'home');
        return;
      }
      return;
    }

    const currentView = window.uiManager ? window.uiManager.currentView : 'home';

    // View: Recorded Talk Player
    if (currentView === 'player') {
      switch (e.key) {
        case ' ': // Space: Play/Pause
          e.preventDefault();
          window.talkPlayer.togglePlay();
          break;
        case 'Home':
          e.preventDefault();
          window.talkPlayer.jumpToBeginning();
          break;
        case 'End':
          e.preventDefault();
          window.talkPlayer.jumpToEnd();
          break;
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
          e.preventDefault();
          window.talkPlayer.nextSlide();
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
        case 'j':
        case 'J':
          e.preventDefault();
          window.talkPlayer.prevSlide();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          if (window.uiManager && window.uiManager.toggleUniversalFullscreen) {
            window.uiManager.toggleUniversalFullscreen();
          } else {
            window.talkPlayer.toggleFullscreen();
          }
          break;
        case 'c':
        case 'C':
          e.preventDefault();
          if (window.talkPlayer && window.talkPlayer.toggleControls) {
            window.talkPlayer.toggleControls();
          }
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          window.talkPlayer.toggleMute();
          break;
      }
      return;
    }

    // Views: Catalog / Search
    if (e.key === '/') {
      e.preventDefault();
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    }
  });
}

/**
 * Renders the secure password gate and awaits authentication.
 */
function showPasswordGate() {
  return new Promise((resolve) => {
    const config = window.dataStore.getPasswordProtection();
    const t = (key) => (window.i18n ? window.i18n.t(key) : '');

    const titleText = t('passwordProtectedTitle') || 'Password Protected';
    const promptText = config.hint || t('passwordPrompt') || 'Please enter the password to access this archive.';
    const placeholderText = t('passwordPlaceholder') || 'Enter password...';
    const unlockBtnText = t('passwordUnlockBtn') || 'Unlock';
    const incorrectText = t('passwordIncorrect') || 'Incorrect password. Please try again.';

    const gateEl = document.createElement('div');
    gateEl.className = 'pk-password-gate';
    gateEl.id = 'pk-password-gate';
    gateEl.innerHTML = `
      <div class="pk-password-card">
        <div class="pk-password-icon-wrapper">
          <span>🔒</span>
        </div>
        <h2 class="pk-password-title">${titleText}</h2>
        <p class="pk-password-prompt">${promptText}</p>
        <form class="pk-password-form" id="pk-password-form">
          <div class="pk-password-input-group">
            <input type="password" id="pk-password-gate-input" class="pk-password-input" placeholder="${placeholderText}" autofocus autocomplete="current-password">
            <button type="button" id="pk-password-gate-eye" class="pk-password-eye-btn" title="Show/Hide Password" aria-label="Toggle password visibility">👁️</button>
          </div>
          <div class="pk-password-error-msg" id="pk-password-error">${incorrectText}</div>
          <button type="submit" class="btn btn-primary pk-password-submit-btn">
            <span>${unlockBtnText}</span>
          </button>
        </form>
      </div>
    `;

    document.body.appendChild(gateEl);

    const form = gateEl.querySelector('#pk-password-form');
    const input = gateEl.querySelector('#pk-password-gate-input');
    const eyeBtn = gateEl.querySelector('#pk-password-gate-eye');
    const errorEl = gateEl.querySelector('#pk-password-error');

    setTimeout(() => {
      if (input) input.focus();
    }, 100);

    if (eyeBtn && input) {
      eyeBtn.addEventListener('click', () => {
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        eyeBtn.textContent = isPwd ? '🔒' : '👁️';
      });
    }

    if (input) {
      input.addEventListener('input', () => {
        input.classList.remove('pk-input-error');
        if (errorEl) errorEl.classList.remove('visible');
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pwd = input ? input.value : '';
        const isValid = await window.dataStore.verifyPassword(pwd);
        if (isValid) {
          window.dataStore.setSessionUnlocked();
          gateEl.classList.add('pk-unlocked');
          setTimeout(() => {
            if (gateEl.parentNode) gateEl.parentNode.removeChild(gateEl);
          }, 350);
          resolve();
        } else {
          if (input) {
            input.classList.add('pk-input-error');
            input.focus();
            input.select();
          }
          if (errorEl) errorEl.classList.add('visible');
        }
      });
    }
  });
}

