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
