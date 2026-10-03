/**
 * PechaKucha Archive - UI Manager
 * Handles multi-view navigation (Start Page / Home, All Talks, Events, Explore, Player),
 * in-hero expandable About drawer with "... more" inline link,
 * event-aware pagination across all views, faceted search and filtering,
 * start-page ordering (chronological / randomized), and compliance modals.
 */

class UIManager {
  constructor() {
    this.currentView = "home"; // "home" | "talks" | "events" | "explore" | "player"
    this.lastListView = "home";

    // View Pagination States (default page size 12)
    this.homePageSize = 12;
    this.homeCurrentPage = 1;

    this.talksPageSize = 12;
    this.talksCurrentPage = 1;

    this.eventsPageSize = 12;
    this.eventsCurrentPage = 1;

    this.explorePageSize = 12;
    this.exploreCurrentPage = 1;

    // Explore faceted filters
    this.exploreFilters = {
      query: "",
      eventId: "ALL",
      language: "ALL",
      location: "ALL",
      year: "ALL"
    };

    // Events view filter
    this.activeEventFilter = "ALL";

    // Global search query
    this.searchQuery = "";
    this.activePageKey = null;
    this.isFeaturedTalkClosed = false;

    // Cache DOM Elements
    this.header = document.getElementById("app-header");
    this.navLogo = document.getElementById("nav-logo");
    this.headerNav = document.getElementById("header-nav");
    this.navItemTalks = document.getElementById("nav-item-talks");
    this.navItemEvents = document.getElementById("nav-item-events");
    this.navItemExplore = document.getElementById("nav-item-explore");
    this.navItemPartners = document.getElementById("nav-item-partners");
    this.navItemAbout = document.getElementById("nav-item-about");

    // Views
    this.viewHome = document.getElementById("view-home");
    this.viewTalks = document.getElementById("view-talks");
    this.viewEvents = document.getElementById("view-events");
    this.viewExplore = document.getElementById("view-explore");
    this.viewPartners = document.getElementById("view-partners");
    this.viewPlayer = document.getElementById("view-player");
    this.partnerSitesGrid = document.getElementById("partner-sites-grid");

    // Hero & About Drawer Elements
    this.archiveHero = document.getElementById("archive-hero");
    this.heroDescText = document.getElementById("hero-desc-text");
    this.heroAboutMoreBtn = document.getElementById("hero-about-more-btn");
    this.heroAboutDrawer = document.getElementById("hero-about-drawer");
    this.heroAboutContent = document.getElementById("hero-about-content");
    this.btnHeroAboutCollapse = document.getElementById("btn-hero-about-collapse");

    // Home DOM Elements
    this.homeContent = document.getElementById("home-content");
    this.homePagination = document.getElementById("home-pagination");
    this.homePaginationInfo = document.getElementById("home-pagination-info");
    this.homePaginationPages = document.getElementById("home-pagination-pages");
    this.homePageSizeSelector = document.getElementById("home-page-size-selector");

    // All Talks DOM Elements
    this.allTalksGrid = document.getElementById("all-talks-grid");
    this.talksTotalBadge = document.getElementById("talks-total-badge");
    this.talksPagination = document.getElementById("talks-pagination");
    this.paginationInfoText = document.getElementById("pagination-info-text");
    this.paginationPagesList = document.getElementById("pagination-pages-list");
    this.pageSizeSelector = document.getElementById("page-size-selector");

    // Events DOM Elements
    this.eventsContent = document.getElementById("events-content");
    this.eventFilters = document.getElementById("event-filters");
    this.btnEventNavPrev = document.getElementById("btn-event-nav-prev");
    this.btnEventNavNext = document.getElementById("btn-event-nav-next");
    this.eventNavSummary = document.getElementById("event-nav-summary");
    this.eventsPagination = document.getElementById("events-pagination");
    this.eventsPaginationInfo = document.getElementById("events-pagination-info");
    this.eventsPaginationPages = document.getElementById("events-pagination-pages");
    this.eventsPageSizeSelector = document.getElementById("events-page-size-selector");

    // Explore DOM Elements
    this.filterEventSelect = document.getElementById("filter-event-select");
    this.filterLangSelect = document.getElementById("filter-lang-select");
    this.filterLocSelect = document.getElementById("filter-loc-select");
    this.filterYearSelect = document.getElementById("filter-year-select");
    this.btnExploreReset = document.getElementById("btn-explore-reset");
    this.exploreStatusCount = document.getElementById("explore-status-count");
    this.exploreActiveChips = document.getElementById("explore-active-chips");
    this.exploreContent = document.getElementById("explore-content");
    this.explorePagination = document.getElementById("explore-pagination");
    this.explorePaginationInfo = document.getElementById("explore-pagination-info");
    this.explorePaginationPages = document.getElementById("explore-pagination-pages");
    this.explorePageSizeSelector = document.getElementById("explore-page-size-selector");
    this.emptyState = document.getElementById("empty-state");
    this.btnClearSearchEmpty = document.getElementById("btn-clear-search-empty");

    // Search Header
    this.searchInput = document.getElementById("search-input");
    this.searchClearBtn = document.getElementById("search-clear-btn");

    // Modals
    this.modalShortcuts = document.getElementById("modal-shortcuts") || document.getElementById("modal-shortcuts-help");
    this.modalPageViewer = document.getElementById("modal-page-viewer");
    this.pageModalTabs = document.getElementById("page-modal-tabs");
    this.pageModalContent = document.getElementById("page-modal-content");

    // Footer
    this.appFooter = document.getElementById("app-footer");
    this.footerPagesLinks = document.getElementById("footer-pages-links");
    this.footerLinkImpressum = document.getElementById("footer-link-impressum");
    this.footerLinkPrivacy = document.getElementById("footer-link-privacy");
    this.footerLinkContact = document.getElementById("footer-link-contact");
    this.footerBrandName = document.getElementById("footer-brand-name");
    this.footerYear = document.getElementById("footer-year");

    this._bindEvents();
  }

  _bindEvents() {
    // 1. Logo Click / Site Title Dropdown
    if (this.navLogo) {
      this.navLogo.addEventListener("click", (e) => {
        // If clicked on a partner site dropdown link, let default link navigation occur
        if (e.target.closest(".site-title-dropdown-item") && !e.target.closest(".current-site-item")) {
          return;
        }

        const isDropdownEnabled = window.dataStore && window.dataStore.isPartnersDropdownEnabled && window.dataStore.isPartnersDropdownEnabled();
        const dropdown = this.navLogo.querySelector(".site-title-dropdown-menu");

        if (isDropdownEnabled && dropdown) {
          if (e.target.closest(".current-site-item")) {
            dropdown.classList.add("hidden");
            this.navLogo.classList.remove("dropdown-open");
            this.isFeaturedTalkClosed = false;
            this.showHome();
            return;
          }
          // Toggle dropdown menu
          const isHidden = dropdown.classList.toggle("hidden");
          this.navLogo.classList.toggle("dropdown-open", !isHidden);
          return;
        }

        e.preventDefault();
        this.isFeaturedTalkClosed = false;
        this.showHome();
      });
    }

    // Close dropdown on outside click
    document.addEventListener("click", (e) => {
      if (this.navLogo && !this.navLogo.contains(e.target)) {
        const dropdown = this.navLogo.querySelector(".site-title-dropdown-menu");
        if (dropdown && !dropdown.classList.contains("hidden")) {
          dropdown.classList.add("hidden");
        }
        this.navLogo.classList.remove("dropdown-open");
      }
    });

    // Close dropdown on Escape key
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.navLogo) {
        const dropdown = this.navLogo.querySelector(".site-title-dropdown-menu");
        if (dropdown && !dropdown.classList.contains("hidden")) {
          dropdown.classList.add("hidden");
        }
        this.navLogo.classList.remove("dropdown-open");
      }
    });

    // 2. Header Navigation Tabs
    if (this.headerNav) {
      this.headerNav.querySelectorAll(".nav-link").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          const targetView = btn.getAttribute("data-view");
          if (targetView === "about") {
            if (this.currentView === "home" && this.isAboutExpanded()) {
              this.collapseAbout();
            } else {
              this.showAbout();
            }
          } else if (targetView) {
            this.navigateTo(targetView);
          }
        });
      });
    }

    // 2b. In-Hero About Links (... more / Less buttons)
    if (this.heroAboutMoreBtn) {
      this.heroAboutMoreBtn.addEventListener("click", (e) => {
        e.preventDefault();
        this.showAbout();
      });
    }

    if (this.btnHeroAboutCollapse) {
      this.btnHeroAboutCollapse.addEventListener("click", (e) => {
        e.preventDefault();
        this.collapseAbout();
      });
    }

    // 2c. Start Screen Shuffle Button
    const btnHeroShuffle = document.getElementById("btn-hero-shuffle");
    if (btnHeroShuffle) {
      btnHeroShuffle.addEventListener("click", (e) => {
        e.preventDefault();
        this.shuffleHomeTalks();
      });
    }

    // 2d. Events View Navigation Steppers (Prev / Next Event)
    if (this.btnEventNavPrev) {
      this.btnEventNavPrev.addEventListener("click", (e) => {
        e.preventDefault();
        this.navigateEventStep(-1);
      });
    }
    if (this.btnEventNavNext) {
      this.btnEventNavNext.addEventListener("click", (e) => {
        e.preventDefault();
        this.navigateEventStep(1);
      });
    }

    // 3. Header Global Search (Flows into Explore view)
    if (this.searchInput) {
      this.searchInput.addEventListener("input", (e) => {
        this.searchQuery = e.target.value;
        this.exploreFilters.query = this.searchQuery;
        this.exploreCurrentPage = 1;
        if (this.searchClearBtn) {
          this.searchClearBtn.classList.toggle("hidden", !this.searchQuery);
        }
        if (this.currentView !== "explore") {
          this.showExplore();
        } else {
          this.renderExploreResults();
        }
      });

      this.searchInput.addEventListener("focus", () => {
        if (this.searchQuery && this.currentView !== "explore") {
          this.showExplore();
        }
      });
    }

    if (this.searchClearBtn) {
      this.searchClearBtn.addEventListener("click", () => {
        this.searchInput.value = "";
        this.searchQuery = "";
        this.exploreFilters.query = "";
        this.exploreCurrentPage = 1;
        this.searchClearBtn.classList.add("hidden");
        if (this.currentView === "explore") {
          this.renderExploreResults();
        }
      });
    }

    // 4. Explore Faceted Filters
    if (this.filterEventSelect) {
      this.filterEventSelect.addEventListener("change", (e) => {
        this.exploreFilters.eventId = e.target.value;
        this.exploreCurrentPage = 1;
        this.renderExploreResults();
      });
    }
    if (this.filterLangSelect) {
      this.filterLangSelect.addEventListener("change", (e) => {
        this.exploreFilters.language = e.target.value;
        this.exploreCurrentPage = 1;
        this.renderExploreResults();
      });
    }
    if (this.filterLocSelect) {
      this.filterLocSelect.addEventListener("change", (e) => {
        this.exploreFilters.location = e.target.value;
        this.exploreCurrentPage = 1;
        this.renderExploreResults();
      });
    }
    if (this.filterYearSelect) {
      this.filterYearSelect.addEventListener("change", (e) => {
        this.exploreFilters.year = e.target.value;
        this.exploreCurrentPage = 1;
        this.renderExploreResults();
      });
    }
    if (this.btnExploreReset) {
      this.btnExploreReset.addEventListener("click", () => {
        this.resetExploreFilters();
      });
    }
    if (this.btnClearSearchEmpty) {
      this.btnClearSearchEmpty.addEventListener("click", () => {
        this.resetExploreFilters();
        this.showAllTalks();
      });
    }

    // 4.5. Theme Mode Toggle Button
    const btnThemeToggle = document.getElementById("btn-theme-toggle");
    if (btnThemeToggle) {
      btnThemeToggle.addEventListener("click", () => {
        this.toggleThemeMode();
      });
    }

    // 5. Universal Fullscreen Buttons
    const btnGlobalFullscreen = document.getElementById("btn-global-fullscreen");
    if (btnGlobalFullscreen) {
      btnGlobalFullscreen.addEventListener("click", () => {
        this.toggleUniversalFullscreen();
      });
    }
    const btnPlayerFullscreen = document.getElementById("player-btn-fullscreen");
    if (btnPlayerFullscreen) {
      btnPlayerFullscreen.addEventListener("click", () => {
        this.toggleUniversalFullscreen();
      });
    }

    // Listen to native browser fullscreen change events
    this._nativeFullscreenActive = false;
    const onFullscreenChange = () => {
      const isFull = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
      if (isFull) {
        this._nativeFullscreenActive = true;
        this._applyAppFullscreen(true);
      } else if (this._nativeFullscreenActive) {
        this._nativeFullscreenActive = false;
        this._applyAppFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    document.addEventListener("mozfullscreenchange", onFullscreenChange);
    document.addEventListener("MSFullscreenChange", onFullscreenChange);

    // 6. Shortcuts Modal Toggle
    const btnShortcutsHelp = document.getElementById("btn-shortcuts-help");
    if (btnShortcutsHelp) {
      btnShortcutsHelp.addEventListener("click", () => this.toggleShortcutsModal(true));
    }
    const playerBtnShortcuts = document.getElementById("player-btn-shortcuts");
    if (playerBtnShortcuts) {
      playerBtnShortcuts.addEventListener("click", () => this.toggleShortcutsModal(true));
    }
    const btnCloseShortcuts = document.getElementById("btn-close-shortcuts");
    if (btnCloseShortcuts) {
      btnCloseShortcuts.addEventListener("click", () => this.toggleShortcutsModal(false));
    }
    if (this.modalShortcuts) {
      this.modalShortcuts.addEventListener("click", (e) => {
        if (e.target === this.modalShortcuts) this.toggleShortcutsModal(false);
      });
    }

    // 7. Compliance Links & Modals (Footer, Top-Bar, Splash)
    if (this.footerLinkImpressum) {
      this.footerLinkImpressum.addEventListener("click", () => this.openPageView("impressum"));
    }
    if (this.footerLinkPrivacy) {
      this.footerLinkPrivacy.addEventListener("click", () => this.openPageView("privacy"));
    }
    if (this.footerLinkContact) {
      this.footerLinkContact.addEventListener("click", () => this.openPageView("contact"));
    }
    document.querySelectorAll("[data-page]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const pageKey = btn.getAttribute("data-page");
        if (pageKey) this.openPageView(pageKey);
      });
    });
    const btnClosePage = document.getElementById("btn-close-page");
    if (btnClosePage) {
      btnClosePage.addEventListener("click", () => this.closePageView());
    }
    if (this.modalPageViewer) {
      this.modalPageViewer.addEventListener("click", (e) => {
        if (e.target === this.modalPageViewer) this.closePageView();
      });
    }

    // 8. Player View Controls
    const btnPlayerBack = document.getElementById("player-btn-back");
    if (btnPlayerBack) {
      btnPlayerBack.addEventListener("click", () => {
        this.navigateTo(this.lastListView || "home");
      });
    }

    const splashPlayBtn = document.getElementById("splash-play-btn");
    if (splashPlayBtn) {
      splashPlayBtn.addEventListener("click", (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (window.talkPlayer && window.talkPlayer.audioEngine) {
          window.talkPlayer.audioEngine.unlockAudio();
        }
        window.talkPlayer.togglePlay();
      });
    }

    const btnSkipIntro = document.getElementById("splash-skip-intro-btn");
    if (btnSkipIntro) {
      btnSkipIntro.addEventListener("click", (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (window.talkPlayer && window.talkPlayer.audioEngine) {
          window.talkPlayer.audioEngine.unlockAudio();
        }
        window.talkPlayer.skipIntro();
      });
    }

    const btnPlayPause = document.getElementById("btn-play-pause");
    if (btnPlayPause) {
      btnPlayPause.addEventListener("click", (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (window.talkPlayer && window.talkPlayer.audioEngine) {
          window.talkPlayer.audioEngine.unlockAudio();
        }
        window.talkPlayer.togglePlay();
      });
    }

    const btnFirstSlide = document.getElementById("btn-first-slide");
    if (btnFirstSlide) {
      btnFirstSlide.addEventListener("click", () => {
        window.talkPlayer.jumpToBeginning();
      });
    }

    const btnPrevSlide = document.getElementById("btn-prev-slide");
    if (btnPrevSlide) {
      btnPrevSlide.addEventListener("click", () => {
        window.talkPlayer.prevSlide();
      });
    }

    const btnNextSlide = document.getElementById("btn-next-slide");
    if (btnNextSlide) {
      btnNextSlide.addEventListener("click", () => {
        window.talkPlayer.nextSlide();
      });
    }

    const btnLastSlide = document.getElementById("btn-last-slide");
    if (btnLastSlide) {
      btnLastSlide.addEventListener("click", () => {
        window.talkPlayer.jumpToEnd();
      });
    }

    // Speed Controls
    const btnSpeed = document.getElementById("btn-speed");
    const speedMenu = document.getElementById("speed-menu");
    if (btnSpeed && speedMenu) {
      btnSpeed.addEventListener("click", (e) => {
        e.stopPropagation();
        speedMenu.classList.toggle("hidden");
      });

      speedMenu.querySelectorAll("button").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const speed = parseFloat(btn.dataset.speed);
          window.talkPlayer.setSpeed(speed);
          speedMenu.querySelectorAll("button").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          speedMenu.classList.add("hidden");
        });
      });

      document.addEventListener("click", () => {
        speedMenu.classList.add("hidden");
      });
    }

    // Volume Slider & Mute
    const volSlider = document.getElementById("volume-slider");
    const btnVol = document.getElementById("btn-volume");
    if (volSlider) {
      volSlider.addEventListener("input", (e) => {
        window.talkPlayer.setVolume(parseFloat(e.target.value));
      });
    }
    if (btnVol) {
      btnVol.addEventListener("click", () => {
        window.talkPlayer.toggleMute();
      });
    }

    // Autoplay Toggle
    const btnAutoplay = document.getElementById("btn-autoplay-toggle");
    if (btnAutoplay) {
      btnAutoplay.classList.add("active");
      btnAutoplay.addEventListener("click", () => {
        window.talkPlayer.autoplayNext = !window.talkPlayer.autoplayNext;
        btnAutoplay.classList.toggle("active", window.talkPlayer.autoplayNext);
      });
    }
  }

  /**
   * Initializes theme, branding, stats, and navigation structure after DataStore loads.
   */
  initCatalogUI() {
    const themeStyle = window.dataStore.getTheme ? window.dataStore.getTheme() : "standard";
    const colorScheme = window.dataStore.getColorScheme();
    const configuredMode = window.dataStore.getThemeMode ? window.dataStore.getThemeMode() : "dark";

    const localUserMode = localStorage.getItem("pk_archive_theme_mode");
    const effectiveModeSetting = localUserMode || configuredMode;
    const resolvedMode = (effectiveModeSetting === "auto")
      ? (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
      : effectiveModeSetting;

    this._applyThemeState(resolvedMode, effectiveModeSetting, themeStyle, colorScheme);

    const siteName = window.dataStore.getSiteName();
    const brandTitleEl = document.getElementById("brand-title");
    if (brandTitleEl && siteName) {
      brandTitleEl.textContent = siteName;
    }
    if (siteName) {
      document.title = `${siteName} - PechaKucha 20×20`;
    }

    const archiveTitle = window.dataStore.getArchiveTitle();
    const heroTitleEl = document.getElementById("archive-hero-title");
    if (heroTitleEl && archiveTitle) {
      heroTitleEl.textContent = archiveTitle;
    }

    const archiveDesc = window.dataStore.getArchiveDescription();
    const heroDescText = this.heroDescText || document.getElementById("hero-desc-text");
    if (heroDescText && archiveDesc) {
      heroDescText.textContent = archiveDesc;
    }

    const stats = window.dataStore.getStats();
    const statEventsCount = document.getElementById("stat-events-count");
    const statTalksCount = document.getElementById("stat-talks-count");
    const statSlidesCount = document.getElementById("stat-slides-count");
    if (statEventsCount) statEventsCount.textContent = stats.eventsCount;
    if (statTalksCount) statTalksCount.textContent = stats.talksCount;
    if (statSlidesCount) statSlidesCount.textContent = stats.slidesCount;

    // Apply Top Navigation Links Configuration
    this._applyNavigationConfig();

    // If single talk site, set up compliance buttons and launch player directly
    if (window.dataStore && window.dataStore.isSingleTalk && window.dataStore.isSingleTalk()) {
      this._updateFooterCompliance();
      const talks = window.dataStore.getAllTalks ? window.dataStore.getAllTalks() : [];
      if (talks && talks.length > 0) {
        this.showPlayer(talks[0].id);
      }
      return;
    }

    // Initialize views
    this._populateExploreFilterDropdowns();
    this.renderHomeView();
    this.renderAllTalks();
    this.renderEventsView();
    this.renderExploreResults();
    this.renderPartnerSitesView();
    this.renderAboutView();
    this._updateFooterCompliance();

    // Check initial hash route
    this._handleHashRouting();
  }

  onLanguageChanged(lang) {
    const siteName = window.dataStore.getSiteName();
    const brandTitleEl = document.getElementById("brand-title");
    if (brandTitleEl && siteName) {
      brandTitleEl.textContent = siteName;
    }
    if (siteName) {
      document.title = `${siteName} - PechaKucha 20×20`;
    }

    const archiveTitle = window.dataStore.getArchiveTitle();
    const heroTitleEl = document.getElementById("archive-hero-title");
    if (heroTitleEl && archiveTitle) {
      heroTitleEl.textContent = archiveTitle;
    }

    const archiveDesc = window.dataStore.getArchiveDescription();
    const heroDescText = this.heroDescText || document.getElementById("hero-desc-text");
    if (heroDescText && archiveDesc) {
      heroDescText.textContent = archiveDesc;
    }

    // Update more button text
    if (this.heroAboutMoreBtn && window.i18n) {
      this.heroAboutMoreBtn.textContent = window.i18n.t("readMore");
    }
    if (this.btnHeroAboutCollapse && window.i18n) {
      this.btnHeroAboutCollapse.querySelector("span").textContent = window.i18n.t("showLess");
    }

    const btnShuffle = document.getElementById("btn-hero-shuffle");
    if (btnShuffle && window.i18n) {
      const span = btnShuffle.querySelector("span");
      if (span) span.textContent = window.i18n.t("shuffle");
      btnShuffle.title = window.i18n.t("shuffleTooltip");
    }

    if (window.dataStore && window.dataStore.isSingleTalk && window.dataStore.isSingleTalk()) {
      this._updateFooterCompliance();
      if (this.isPageViewerOpen() && this.activePageKey) {
        this.openPageView(this.activePageKey);
      }
      return;
    }

    this._populateExploreFilterDropdowns();
    this.renderHomeView();
    this.renderAllTalks();
    this.renderEventsView();
    this.renderExploreResults();
    this.renderPartnerSitesView();
    this.renderAboutView();
    this._updateFooterCompliance();
    this._applyNavigationConfig();

    if (this.isPageViewerOpen() && this.activePageKey) {
      this.openPageView(this.activePageKey);
    }
  }

  _applyNavigationConfig() {
    const navConfig = window.dataStore && window.dataStore.getNavigationConfig
      ? window.dataStore.getNavigationConfig()
      : { talks: true, events: true, explore: true };

    const events = window.dataStore ? window.dataStore.getEvents() : [];

    if (this.navItemTalks) {
      this.navItemTalks.classList.toggle("hidden", navConfig.talks === false);
    }
    if (this.navItemEvents) {
      // Hide if navigation configured false OR if archive has <= 1 event
      const showEvents = (navConfig.events !== false) && (events.length > 1);
      this.navItemEvents.classList.toggle("hidden", !showEvents);
    }
    if (this.navItemExplore) {
      this.navItemExplore.classList.toggle("hidden", navConfig.explore === false);
    }

    // Check "Partners" nav item visibility
    const partnersNavEnabled = window.dataStore && window.dataStore.isPartnersNavEnabled ? window.dataStore.isPartnersNavEnabled() : false;
    if (this.navItemPartners) {
      this.navItemPartners.classList.toggle("hidden", !partnersNavEnabled);
    }

    // Check "About" nav item & more link visibility: show if enabled in settings
    const pages = window.dataStore && window.dataStore.getPages ? window.dataStore.getPages() : {};
    const aboutEnabled = pages.about && pages.about.enabled !== false;
    if (this.navItemAbout) {
      this.navItemAbout.classList.toggle("hidden", !aboutEnabled);
    }
    if (this.heroAboutMoreBtn) {
      this.heroAboutMoreBtn.classList.toggle("hidden", !aboutEnabled);
    }

    // Hide the navigation pill bar if all navigation links are disabled
    if (this.headerNav) {
      const showTalks = navConfig.talks !== false;
      const showEvents = (navConfig.events !== false) && (events.length > 1);
      const showExplore = navConfig.explore !== false;
      const hasAnyNav = showTalks || showEvents || showExplore || partnersNavEnabled || aboutEnabled;
      this.headerNav.classList.toggle("hidden", !hasAnyNav);
    }

    // Render / update Site Title Dropdown
    this._renderSiteTitleDropdown();
  }

  // ==========================================
  // VIEW NAVIGATION & ROUTING
  // ==========================================

  navigateTo(viewName) {
    switch (viewName) {
      case "home":
        this.showHome();
        break;
      case "talks":
        this.showAllTalks();
        break;
      case "events":
        this.showEvents();
        break;
      case "explore":
        this.showExplore();
        break;
      case "partners":
        this.showPartners();
        break;
      case "about":
        this.showAbout();
        break;
      default:
        this.showHome();
        break;
    }
  }

  _handleHashRouting() {
    if (this._ignoreHashChange) return;
    const hash = window.location.hash || "";
    if (hash.startsWith("#/talk/")) {
      const talkId = hash.replace("#/talk/", "").trim();
      if (talkId) this.showPlayer(talkId);
    } else if (hash === "#/talks") {
      this.showAllTalks(false);
    } else if (hash === "#/events") {
      this.showEvents(false);
    } else if (hash === "#/explore") {
      this.showExplore(false);
    } else if (hash === "#/partners") {
      this.showPartners(false);
    } else if (hash === "#/about") {
      this.showAbout(false);
    } else {
      if (window.dataStore && window.dataStore.isSingleTalk && window.dataStore.isSingleTalk()) {
        const talks = window.dataStore.getAllTalks ? window.dataStore.getAllTalks() : [];
        if (talks && talks.length > 0) {
          this.showPlayer(talks[0].id);
          return;
        }
      }
      this.showHome(false);
    }
  }

  _setActiveNav(viewName) {
    if (this.headerNav) {
      this.headerNav.querySelectorAll(".nav-link").forEach(btn => {
        btn.classList.toggle("active", btn.getAttribute("data-view") === viewName);
      });
    }
  }

  _switchAppView(targetSection) {
    document.body.classList.remove("player-open");
    document.documentElement.classList.remove("player-open");

    // If navigating back to catalog from player, clean up fallback app fullscreen
    if (this.currentView === "player" || targetSection !== this.viewPlayer) {
      if (document.body.classList.contains("is-fullscreen") && !document.fullscreenElement && !document.webkitFullscreenElement) {
        this._applyAppFullscreen(false);
      }
    }

    document.querySelectorAll(".app-view").forEach(sec => {
      sec.classList.add("hidden");
      sec.classList.remove("active");
    });
    if (targetSection) {
      targetSection.classList.remove("hidden");
      targetSection.classList.add("active");
    }
    if (this.header) {
      this.header.classList.remove("hidden");
    }
    if (this.appFooter) {
      this.appFooter.classList.remove("hidden");
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  showHome(updateHash = true) {
    this.currentView = "home";
    this.lastListView = "home";
    window.talkPlayer.reset();

    this._setActiveNav("home");
    this._switchAppView(this.viewHome);
    this.renderHomeView();

    const startConfig = window.dataStore ? window.dataStore.getStartPageConfig() : null;
    if (startConfig && !startConfig.showFeatured && !startConfig.showTalks) {
      this.expandAboutDrawer(false);
    } else {
      this.collapseAbout(false);
    }

    if (updateHash) window.location.hash = "#/";
  }

  showAllTalks(updateHash = true) {
    this.currentView = "talks";
    this.lastListView = "talks";
    window.talkPlayer.reset();

    this._setActiveNav("talks");
    this._switchAppView(this.viewTalks);
    this.renderAllTalks();

    if (updateHash) window.location.hash = "#/talks";
  }

  showEvents(updateHash = true) {
    // If only 1 or 0 events, redirect to home
    const events = window.dataStore.getEvents();
    if (events.length <= 1) {
      this.showHome(updateHash);
      return;
    }

    this.currentView = "events";
    this.lastListView = "events";
    window.talkPlayer.reset();

    this._setActiveNav("events");
    this._switchAppView(this.viewEvents);
    this.renderEventsView();

    if (updateHash) window.location.hash = "#/events";
  }

  showExplore(updateHash = true) {
    this.currentView = "explore";
    this.lastListView = "explore";
    window.talkPlayer.reset();

    this._setActiveNav("explore");
    this._switchAppView(this.viewExplore);
    this.renderExploreResults();

    if (updateHash) window.location.hash = "#/explore";
  }

  /**
   * Expands the About page inside the archive description box on the Start Page.
   */
  showAbout(updateHash = true) {
    const pages = window.dataStore.getPages ? window.dataStore.getPages() : {};
    if (pages.about && pages.about.enabled === false) {
      this.showHome(updateHash);
      return;
    }

    this.currentView = "home";
    this.lastListView = "home";
    window.talkPlayer.reset();

    this._setActiveNav("about");
    this._switchAppView(this.viewHome);
    this.renderHomeView();
    this.expandAboutDrawer(true);

    if (updateHash) window.location.hash = "#/about";
  }

  isAboutExpanded() {
    const drawer = this.heroAboutDrawer || document.getElementById("hero-about-drawer");
    return drawer && !drawer.classList.contains("hidden");
  }

  expandAboutDrawer(scrollToTop = true) {
    const drawer = this.heroAboutDrawer || document.getElementById("hero-about-drawer");
    const moreBtn = this.heroAboutMoreBtn || document.getElementById("hero-about-more-btn");
    if (drawer) {
      drawer.classList.remove("hidden");
      this.renderAboutView();
    }
    if (moreBtn) {
      moreBtn.classList.add("hidden");
    }
    if (this.navItemAbout) {
      this.navItemAbout.classList.add("active");
    }
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  collapseAbout(updateHash = true) {
    const drawer = this.heroAboutDrawer || document.getElementById("hero-about-drawer");
    const moreBtn = this.heroAboutMoreBtn || document.getElementById("hero-about-more-btn");
    if (drawer) {
      drawer.classList.add("hidden");
    }
    if (moreBtn) {
      const pages = window.dataStore.getPages ? window.dataStore.getPages() : {};
      if (pages.about && pages.about.enabled !== false) {
        moreBtn.classList.remove("hidden");
      }
    }
    if (this.navItemAbout) {
      this.navItemAbout.classList.remove("active");
    }
    if (updateHash && window.location.hash === "#/about") {
      window.location.hash = "#/";
    }
  }

  showPartners(updateHash = true) {
    const isPartnersEnabled = window.dataStore && window.dataStore.isPartnersNavEnabled ? window.dataStore.isPartnersNavEnabled() : false;
    const partners = window.dataStore && window.dataStore.getPartnerSites ? window.dataStore.getPartnerSites() : [];
    if (!isPartnersEnabled && partners.length === 0) {
      this.showHome(updateHash);
      return;
    }

    this.currentView = "partners";
    this.lastListView = "partners";
    window.talkPlayer.reset();

    this._setActiveNav("partners");
    this._switchAppView(this.viewPartners);
    this.renderPartnerSitesView();

    if (updateHash) window.location.hash = "#/partners";
  }

  shuffleHomeTalks() {
    const talks = [...window.dataStore.getAllTalks()];
    for (let i = talks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [talks[i], talks[j]] = [talks[j], talks[i]];
    }
    this._cachedRandomTalks = talks;
    this.homeDisplayMode = "random";
    this.homeCurrentPage = 1;

    // Trigger icon spin animation
    const icon = document.querySelector("#btn-hero-shuffle .shuffle-icon");
    if (icon) {
      icon.style.transform = "rotate(360deg)";
      setTimeout(() => {
        icon.style.transform = "";
      }, 450);
    }

    if (this.currentView !== "home") {
      this.showHome();
    } else {
      this.renderHomeView();
    }
  }

  showPlayer(talkId) {
    const talk = window.dataStore.getTalkById(talkId);
    if (!talk) return;

    this.currentView = "player";
    document.body.classList.add("player-open");
    document.documentElement.classList.add("player-open");
    document.querySelectorAll(".app-view").forEach(sec => {
      sec.classList.add("hidden");
      sec.classList.remove("active");
    });

    if (this.viewPlayer) {
      this.viewPlayer.classList.remove("hidden");
      this.viewPlayer.classList.add("active");
    }
    if (this.header) {
      this.header.classList.add("hidden");
    }
    if (this.appFooter) {
      this.appFooter.classList.add("hidden");
    }

    if (!window.talkPlayer.currentTalk || window.talkPlayer.currentTalk.id !== talk.id) {
      window.talkPlayer.loadTalk(talk);
    }

    if (window.location.hash !== `#/talk/${talkId}`) {
      this._ignoreHashChange = true;
      window.location.hash = `#/talk/${talkId}`;
      setTimeout(() => { this._ignoreHashChange = false; }, 60);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  showCatalog(updateHash = true) {
    this.showHome(updateHash);
  }

  setEventFilter(eventId) {
    this.activeEventFilter = eventId || "ALL";
    this.eventsCurrentPage = 1;
    this.renderEventsView();
  }

  // ==========================================
  // EVENT-AWARE PAGINATION ENGINE
  // ==========================================

  /**
   * Clusters events into pages based on target talk capacity per page.
   * Crucial Rule: An event is NEVER cut across pages.
   * If adding an event brings the accumulated talks on the page >= targetPageSize,
   * that entire event is included on the current page, and the page ends.
   * Next page starts with the next event.
   */
  paginateEventsByTalkCapacity(events, targetPageSize) {
    if (!events || events.length === 0) return [];
    if (targetPageSize === "all" || !targetPageSize) {
      return [events];
    }

    const pages = [];
    let currentPageEvents = [];
    let currentTalkCount = 0;

    for (const ev of events) {
      const talkCount = (ev.talks || []).length;
      currentPageEvents.push(ev);
      currentTalkCount += talkCount;

      if (currentTalkCount >= targetPageSize) {
        pages.push(currentPageEvents);
        currentPageEvents = [];
        currentTalkCount = 0;
      }
    }

    if (currentPageEvents.length > 0) {
      pages.push(currentPageEvents);
    }

    return pages;
  }

  _scrollToTopAfterPagination(containerEl) {
    const doScroll = () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (document.documentElement) {
        document.documentElement.scrollTo({ top: 0, behavior: "smooth" });
      }
      if (document.body) {
        document.body.scrollTo({ top: 0, behavior: "smooth" });
      }
    };

    doScroll();
    requestAnimationFrame(doScroll);
    setTimeout(doScroll, 50);
  }

  /**
   * Universal Pagination Controls Renderer.
   * Handles button generation, ellipsis dots, and page-size toggling.
   */
  renderPaginationDock({
    containerEl,
    infoEl,
    pagesEl,
    sizeSelectorEl,
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    currentSize,
    onPageChange,
    onSizeChange
  }) {
    if (!containerEl) return;

    // Check if pagination is disabled globally for this archive
    const isEnabled = window.dataStore.isPaginationEnabled ? window.dataStore.isPaginationEnabled() : true;
    if (!isEnabled || totalItems === 0) {
      containerEl.classList.add("hidden");
      return;
    }

    containerEl.classList.remove("hidden");

    // Update Info Text
    if (infoEl) {
      infoEl.textContent = `Showing ${startIndex + 1}–${endIndex} of ${totalItems} talks`;
    }

    // Render Page Buttons
    if (pagesEl) {
      pagesEl.innerHTML = "";

      if (totalPages > 1) {
        // Prev Button
        const prevBtn = document.createElement("button");
        prevBtn.type = "button";
        prevBtn.className = `page-btn ${currentPage === 1 ? "disabled" : ""}`;
        prevBtn.innerHTML = `&larr; ${window.i18n ? window.i18n.t("previousPage") : "Previous"}`;
        prevBtn.disabled = (currentPage === 1);
        prevBtn.addEventListener("click", () => {
          if (currentPage > 1) {
            onPageChange(currentPage - 1);
            this._scrollToTopAfterPagination(containerEl);
          }
        });
        pagesEl.appendChild(prevBtn);

        // Page Number Buttons with smart ellipsis
        for (let p = 1; p <= totalPages; p++) {
          if (totalPages > 7 && Math.abs(p - currentPage) > 2 && p !== 1 && p !== totalPages) {
            if (p === 2 || p === totalPages - 1) {
              const dots = document.createElement("span");
              dots.className = "page-dots";
              dots.textContent = "...";
              pagesEl.appendChild(dots);
            }
            continue;
          }

          const pageBtn = document.createElement("button");
          pageBtn.type = "button";
          pageBtn.className = `page-btn ${p === currentPage ? "active" : ""}`;
          pageBtn.textContent = p;
          pageBtn.addEventListener("click", () => {
            onPageChange(p);
            this._scrollToTopAfterPagination(containerEl);
          });
          pagesEl.appendChild(pageBtn);
        }

        // Next Button
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = `page-btn ${currentPage === totalPages ? "disabled" : ""}`;
        nextBtn.innerHTML = `${window.i18n ? window.i18n.t("nextPage") : "Next"} &rarr;`;
        nextBtn.disabled = (currentPage === totalPages);
        nextBtn.addEventListener("click", () => {
          if (currentPage < totalPages) {
            onPageChange(currentPage + 1);
            this._scrollToTopAfterPagination(containerEl);
          }
        });
        pagesEl.appendChild(nextBtn);
      }
    }

    // Configure Page Size Buttons
    if (sizeSelectorEl) {
      sizeSelectorEl.querySelectorAll(".page-size-btn").forEach(btn => {
        const sizeVal = btn.getAttribute("data-size");
        const match = (currentSize === "all" && sizeVal === "all") || (parseInt(sizeVal, 10) === currentSize);
        btn.classList.toggle("active", match);

        btn.onclick = (e) => {
          e.preventDefault();
          const newSize = (sizeVal === "all") ? "all" : parseInt(sizeVal, 10);
          onSizeChange(newSize);
          this._scrollToTopAfterPagination(containerEl);
        };
      });
    }
  }

  isFeaturedTalkVisible() {
    const startConfig = window.dataStore ? window.dataStore.getStartPageConfig() : null;
    const featuredTalk = window.dataStore ? window.dataStore.getFeaturedTalk() : null;
    if (!startConfig || !startConfig.showFeatured || !featuredTalk) return false;
    if (this.isFeaturedTalkClosed) return false;
    if (this.homeCurrentPage && this.homeCurrentPage > 1) return false;
    return true;
  }

  // ==========================================
  // VIEW 1: START PAGE / HOME
  // ==========================================

  _getMultilingualText(textVal) {
    if (!textVal) return "";
    if (typeof textVal === "string") return textVal.trim();
    if (typeof textVal !== "object") return "";

    const currentLang = window.i18n ? (window.i18n.getCurrentLanguage ? window.i18n.getCurrentLanguage() : (window.i18n.getLanguage ? window.i18n.getLanguage() : (window.i18n.currentLang || "en"))) : "en";
    const defaultLang = window.dataStore && window.dataStore.getDefaultLanguage ? window.dataStore.getDefaultLanguage() : "en";

    if (textVal[currentLang] && typeof textVal[currentLang] === "string" && textVal[currentLang].trim()) {
      return textVal[currentLang].trim();
    }
    if (textVal[defaultLang] && typeof textVal[defaultLang] === "string" && textVal[defaultLang].trim()) {
      return textVal[defaultLang].trim();
    }
    if (textVal["en"] && typeof textVal["en"] === "string" && textVal["en"].trim()) {
      return textVal["en"].trim();
    }
    if (textVal["de"] && typeof textVal["de"] === "string" && textVal["de"].trim()) {
      return textVal["de"].trim();
    }
    const firstNonEmpty = Object.values(textVal).find(v => typeof v === "string" && v.trim());
    return firstNonEmpty ? firstNonEmpty.trim() : "";
  }

  renderFeaturedTalk() {
    const section = document.getElementById("featured-talk-section");
    if (!section) return;

    if (!this.isFeaturedTalkVisible()) {
      section.classList.add("hidden");
      section.innerHTML = "";
      return;
    }

    const startConfig = window.dataStore ? window.dataStore.getStartPageConfig() : null;
    const featuredTalk = window.dataStore ? window.dataStore.getFeaturedTalk() : null;
    if (!featuredTalk) {
      section.classList.add("hidden");
      section.innerHTML = "";
      return;
    }

    section.classList.remove("hidden");
    const event = window.dataStore.getEventById(featuredTalk.eventId) || {};
    const thumbUrl = featuredTalk.thumbnail || (featuredTalk.slides && featuredTalk.slides.length > 0 ? featuredTalk.slides[0] : 'assets/placeholder-talk.jpg');
    const speaker = this._escapeHtml(featuredTalk.speaker || 'Featured Speaker');
    const title = this._escapeHtml(featuredTalk.title || 'Spotlight Presentation');
    const eventTitle = this._escapeHtml(featuredTalk.eventTitle || event.title || event.id || '');
    const date = this._escapeHtml(featuredTalk.date || event.date || '');
    const slideCount = featuredTalk.slideCount || (featuredTalk.slides ? featuredTalk.slides.length : 20);
    const featuredTitle = startConfig ? this._getMultilingualText(startConfig.featuredTitle) : '';
    const tagline = startConfig ? this._getMultilingualText(startConfig.featuredText) : '';

    section.innerHTML = `
      <div class="featured-talk-card" role="region" aria-label="Featured Talk">
        <button type="button" class="featured-close-btn" aria-label="Close Featured Talk" title="Close">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
        ${featuredTitle ? `<h2 class="featured-box-title">${this._escapeHtml(featuredTitle)}</h2>` : ''}
        ${tagline ? `<div class="featured-tagline">${this._escapeHtml(tagline)}</div>` : ''}
        <div class="featured-talk-body">
          <div class="featured-thumb-col">
            <div class="featured-thumb-wrap" role="button" tabindex="0" title="Play Talk: ${speaker} - ${title}">
              <img src="${thumbUrl}" alt="${speaker}" class="featured-thumb-img" loading="lazy">
              <div class="card-play-overlay">
                <div class="play-circle">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                  </svg>
                </div>
              </div>
            </div>
          </div>
          <div class="featured-info-col">
            <div class="featured-meta-row">
              <span class="featured-event-tag">${eventTitle}</span>
              ${date ? `<span class="featured-date-tag">${date}</span>` : ''}
              <span class="featured-slides-tag">${slideCount} slides &bull; 6:40</span>
            </div>
            <h2 class="featured-speaker-name" role="button" tabindex="0" title="Play Talk: ${speaker} - ${title}">${speaker}</h2>
            <h3 class="featured-talk-title" role="button" tabindex="0" title="Play Talk: ${speaker} - ${title}">${title}</h3>
          </div>
        </div>
      </div>
    `;

    const onPlay = (e) => {
      e.preventDefault();
      this.showPlayer(featuredTalk.id);
    };

    const closeBtn = section.querySelector(".featured-close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.isFeaturedTalkClosed = true;
        this.renderHomeView();
      });
    }

    const thumbWrap = section.querySelector(".featured-thumb-wrap");
    const speakerEl = section.querySelector(".featured-speaker-name");
    const titleEl = section.querySelector(".featured-talk-title");

    if (thumbWrap) {
      thumbWrap.addEventListener("click", onPlay);
      thumbWrap.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") onPlay(e); });
    }
    if (speakerEl) {
      speakerEl.addEventListener("click", onPlay);
      speakerEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") onPlay(e); });
    }
    if (titleEl) {
      titleEl.addEventListener("click", onPlay);
      titleEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") onPlay(e); });
    }
  }

  renderHomeView() {
    this.renderFeaturedTalk();

    if (!this.homeContent) return;
    this.homeContent.innerHTML = "";

    const startConfig = window.dataStore ? window.dataStore.getStartPageConfig() : { order: 'chronological', showFeatured: false, showTalks: true, talksMode: 'all' };
    const isPaginationOn = window.dataStore.isPaginationEnabled ? window.dataStore.isPaginationEnabled() : true;

    // Check if talks are disabled on the start page
    if (!startConfig.showTalks) {
      if (this.homePagination) this.homePagination.classList.add("hidden");
      // If both featured and talks are turned off, auto-expand About drawer
      if (!startConfig.showFeatured) {
        this.expandAboutDrawer(false);
      }
      return;
    }

    const startOrder = this.homeDisplayMode || startConfig.order || 'chronological';

    if (startOrder === "random") {
      // Randomized Order: Flat list of talks shuffled on load
      let baseTalks = window.dataStore.getStartPageTalks ? window.dataStore.getStartPageTalks() : window.dataStore.getAllTalks();

      if (!this._cachedRandomTalks) {
        const talks = [...baseTalks];
        for (let i = talks.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [talks[i], talks[j]] = [talks[j], talks[i]];
        }
        this._cachedRandomTalks = talks;
      }

      const featuredTalk = window.dataStore ? window.dataStore.getFeaturedTalk() : null;
      let allTalks = this._cachedRandomTalks;
      if (this.isFeaturedTalkVisible() && featuredTalk) {
        allTalks = allTalks.filter(t => t.id !== featuredTalk.id);
      }

      const totalCount = allTalks.length;

      if (totalCount === 0) {
        if (!this.isFeaturedTalkVisible()) {
          this.homeContent.innerHTML = '<p class="text-secondary" style="padding: 24px;">No talks available.</p>';
        }
        if (this.homePagination) this.homePagination.classList.add("hidden");
        return;
      }

      const pageSize = (!isPaginationOn || this.homePageSize === "all") ? totalCount : this.homePageSize;
      const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

      if (this.homeCurrentPage > totalPages) this.homeCurrentPage = totalPages;

      const startIndex = (this.homeCurrentPage - 1) * pageSize;
      const endIndex = Math.min(startIndex + pageSize, totalCount);
      const pagedTalks = allTalks.slice(startIndex, endIndex);

      const grid = document.createElement("div");
      grid.className = "talk-grid";
      pagedTalks.forEach(talk => {
        grid.appendChild(this._createTalkCard(talk, { showSlot: false }));
      });
      this.homeContent.appendChild(grid);

      // Render Pagination
      this.renderPaginationDock({
        containerEl: this.homePagination,
        infoEl: this.homePaginationInfo,
        pagesEl: this.homePaginationPages,
        sizeSelectorEl: this.homePageSizeSelector,
        currentPage: this.homeCurrentPage,
        totalPages: totalPages,
        totalItems: totalCount,
        startIndex: startIndex,
        endIndex: endIndex,
        currentSize: this.homePageSize,
        onPageChange: (newPage) => {
          this.homeCurrentPage = newPage;
          this.renderHomeView();
        },
        onSizeChange: (newSize) => {
          this.homePageSize = newSize;
          this.homeCurrentPage = 1;
          this.renderHomeView();
        }
      });
    } else if (startConfig.clusterByEvent !== false) {
      // Chronological Order: Clustered by Event (Sorted Newest Event Date First)
      let events = window.dataStore.getEventsSorted ? window.dataStore.getEventsSorted('newest') : window.dataStore.getEvents();
      const featuredTalk = window.dataStore ? window.dataStore.getFeaturedTalk() : null;
      const hideFeaturedFromList = this.isFeaturedTalkVisible() && !!featuredTalk;

      if (startConfig.talksMode === 'selected') {
        // Filter each event's talks to only selected talks
        events = events.map(ev => {
          let selectedTalks = (ev.talks || []).filter(t => t.selectedForStartPage === true || t.startPageSelected === true);
          if (hideFeaturedFromList) {
            selectedTalks = selectedTalks.filter(t => t.id !== featuredTalk.id);
          }
          return { ...ev, talks: selectedTalks };
        }).filter(ev => ev.talks.length > 0);
      } else {
        events = events.map(ev => {
          let eventTalks = ev.talks || [];
          if (hideFeaturedFromList) {
            eventTalks = eventTalks.filter(t => t.id !== featuredTalk.id);
          }
          return { ...ev, talks: eventTalks };
        }).filter(e => (e.talks || []).length > 0);
      }

      const totalTalksCount = events.reduce((sum, e) => sum + (e.talks || []).length, 0);

      if (totalTalksCount === 0) {
        if (!this.isFeaturedTalkVisible()) {
          this.homeContent.innerHTML = '<p class="text-secondary" style="padding: 24px;">No events available.</p>';
        }
        if (this.homePagination) this.homePagination.classList.add("hidden");
        return;
      }

      let pagedEvents = events;
      let totalPages = 1;
      let startIndex = 0;
      let endIndex = totalTalksCount;

      if (isPaginationOn && this.homePageSize !== "all") {
        const pagesOfEvents = this.paginateEventsByTalkCapacity(events, this.homePageSize);
        totalPages = pagesOfEvents.length;

        if (this.homeCurrentPage > totalPages) this.homeCurrentPage = totalPages;

        pagedEvents = pagesOfEvents[this.homeCurrentPage - 1] || [];

        // Compute talk slice range for display
        let talksBefore = 0;
        for (let i = 0; i < this.homeCurrentPage - 1; i++) {
          for (const ev of pagesOfEvents[i]) {
            talksBefore += (ev.talks || []).length;
          }
        }
        const talksOnCurrentPage = pagedEvents.reduce((s, e) => s + (e.talks || []).length, 0);
        startIndex = talksBefore;
        endIndex = talksBefore + talksOnCurrentPage;
      }

      pagedEvents.forEach(event => {
        const section = document.createElement("section");
        section.className = "event-section";

        const eventTalks = event.talks || [];
        const talksBadgeText = window.i18n ? window.i18n.t("talksCount", { count: eventTalks.length }) : `${eventTalks.length} Talks`;

        const header = document.createElement("div");
        header.className = "event-header";
        header.innerHTML = `
          <div class="event-title-group">
            <div class="event-title">
              <span>${this._escapeHtml(event.title)}</span>
              <span class="event-tag-badge">${talksBadgeText}</span>
            </div>
            <div class="event-meta">
              <span>${this._escapeHtml(event.location || "PechaKucha Venue")}</span>
              <span class="meta-sep">&bull;</span>
              <span>${this._escapeHtml(event.date || "")}</span>
            </div>
          </div>
        `;

        const grid = document.createElement("div");
        grid.className = "talk-grid";
        eventTalks.forEach(talk => {
          grid.appendChild(this._createTalkCard(talk, { showSlot: true }));
        });

        section.appendChild(header);
        section.appendChild(grid);
        this.homeContent.appendChild(section);
      });

      // Render Pagination
      this.renderPaginationDock({
        containerEl: this.homePagination,
        infoEl: this.homePaginationInfo,
        pagesEl: this.homePaginationPages,
        sizeSelectorEl: this.homePageSizeSelector,
        currentPage: this.homeCurrentPage,
        totalPages: totalPages,
        totalItems: totalTalksCount,
        startIndex: startIndex,
        endIndex: endIndex,
        currentSize: this.homePageSize,
        onPageChange: (newPage) => {
          this.homeCurrentPage = newPage;
          this.renderHomeView();
        },
        onSizeChange: (newSize) => {
          this.homePageSize = newSize;
          this.homeCurrentPage = 1;
          this.renderHomeView();
        }
      });
    } else {
      // Chronological Order: Continuous Flat Grid (Sorted Newest First without event clustering)
      let allTalks = window.dataStore.getStartPageTalksSorted ? window.dataStore.getStartPageTalksSorted('newest') : (window.dataStore.getAllTalksSorted ? window.dataStore.getAllTalksSorted('newest') : window.dataStore.getAllTalks());
      const featuredTalk = window.dataStore ? window.dataStore.getFeaturedTalk() : null;
      if (this.isFeaturedTalkVisible() && featuredTalk) {
        allTalks = allTalks.filter(t => t.id !== featuredTalk.id);
      }

      const totalCount = allTalks.length;

      if (totalCount === 0) {
        if (!this.isFeaturedTalkVisible()) {
          this.homeContent.innerHTML = '<p class="text-secondary" style="padding: 24px;">No talks available.</p>';
        }
        if (this.homePagination) this.homePagination.classList.add("hidden");
        return;
      }

      const pageSize = (!isPaginationOn || this.homePageSize === "all") ? totalCount : this.homePageSize;
      const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

      if (this.homeCurrentPage > totalPages) this.homeCurrentPage = totalPages;

      const startIndex = (this.homeCurrentPage - 1) * pageSize;
      const endIndex = Math.min(startIndex + pageSize, totalCount);
      const pagedTalks = allTalks.slice(startIndex, endIndex);

      const grid = document.createElement("div");
      grid.className = "talk-grid";
      pagedTalks.forEach(talk => {
        grid.appendChild(this._createTalkCard(talk, { showSlot: false }));
      });
      this.homeContent.appendChild(grid);

      // Render Pagination
      this.renderPaginationDock({
        containerEl: this.homePagination,
        infoEl: this.homePaginationInfo,
        pagesEl: this.homePaginationPages,
        sizeSelectorEl: this.homePageSizeSelector,
        currentPage: this.homeCurrentPage,
        totalPages: totalPages,
        totalItems: totalCount,
        startIndex: startIndex,
        endIndex: endIndex,
        currentSize: this.homePageSize,
        onPageChange: (newPage) => {
          this.homeCurrentPage = newPage;
          this.renderHomeView();
        },
        onSizeChange: (newSize) => {
          this.homePageSize = newSize;
          this.homeCurrentPage = 1;
          this.renderHomeView();
        }
      });
    }
  }

  // ==========================================
  // VIEW 2: ALL TALKS (Flat List Sorted Newest First)
  // ==========================================

  renderAllTalks() {
    if (!this.allTalksGrid) return;
    this.allTalksGrid.innerHTML = "";

    const allTalksSorted = window.dataStore.getAllTalksSorted("newest");
    const totalCount = allTalksSorted.length;
    const isPaginationOn = window.dataStore.isPaginationEnabled ? window.dataStore.isPaginationEnabled() : true;

    if (this.talksTotalBadge) {
      this.talksTotalBadge.textContent = window.i18n 
        ? window.i18n.t("talksCount", { count: totalCount }) 
        : `${totalCount} Talks`;
    }

    if (totalCount === 0) {
      this.allTalksGrid.innerHTML = '<p class="text-secondary" style="padding: 24px;">No talks available.</p>';
      if (this.talksPagination) this.talksPagination.classList.add("hidden");
      return;
    }

    const pageSize = (!isPaginationOn || this.talksPageSize === "all") ? totalCount : this.talksPageSize;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    if (this.talksCurrentPage > totalPages) {
      this.talksCurrentPage = totalPages;
    }

    const startIndex = (this.talksCurrentPage - 1) * pageSize;
    const endIndex = Math.min(startIndex + pageSize, totalCount);
    const pagedTalks = allTalksSorted.slice(startIndex, endIndex);

    pagedTalks.forEach(talk => {
      this.allTalksGrid.appendChild(this._createTalkCard(talk, { showSlot: false }));
    });

    // Render Pagination
    this.renderPaginationDock({
      containerEl: this.talksPagination,
      infoEl: this.paginationInfoText,
      pagesEl: this.paginationPagesList,
      sizeSelectorEl: this.pageSizeSelector,
      currentPage: this.talksCurrentPage,
      totalPages: totalPages,
      totalItems: totalCount,
      startIndex: startIndex,
      endIndex: endIndex,
      currentSize: this.talksPageSize,
      onPageChange: (newPage) => {
        this.talksCurrentPage = newPage;
        this.renderAllTalks();
      },
      onSizeChange: (newSize) => {
        this.talksPageSize = newSize;
        this.talksCurrentPage = 1;
        this.renderAllTalks();
      }
    });
  }

  // ==========================================
  // VIEW 3: EVENTS VIEW (Event Clustered with Event-Preserving Pagination)
  // ==========================================

  renderEventsView() {
    if (!this.eventsContent) return;
    this.eventsContent.innerHTML = "";

    this._renderEventFilterPills();

    const isPaginationOn = window.dataStore.isPaginationEnabled ? window.dataStore.isPaginationEnabled() : true;
    const allEvents = window.dataStore.getEventsSorted ? window.dataStore.getEventsSorted('newest') : window.dataStore.getEvents();
    let events = allEvents.filter(e => (e.talks || []).length > 0);

    if (this.activeEventFilter !== "ALL") {
      events = events.filter(e => e.id === this.activeEventFilter);
    }

    const totalTalksCount = events.reduce((sum, e) => sum + (e.talks || []).length, 0);

    if (events.length === 0) {
      this.eventsContent.innerHTML = '<p class="text-secondary" style="padding: 24px;">No events match the selection.</p>';
      if (this.eventsPagination) this.eventsPagination.classList.add("hidden");
      return;
    }

    let pagedEvents = events;
    let totalPages = 1;
    let startIndex = 0;
    let endIndex = totalTalksCount;

    if (isPaginationOn && this.eventsPageSize !== "all") {
      const pagesOfEvents = this.paginateEventsByTalkCapacity(events, this.eventsPageSize);
      totalPages = pagesOfEvents.length;

      if (this.eventsCurrentPage > totalPages) this.eventsCurrentPage = totalPages;

      pagedEvents = pagesOfEvents[this.eventsCurrentPage - 1] || [];

      // Compute talk slice range
      let talksBefore = 0;
      for (let i = 0; i < this.eventsCurrentPage - 1; i++) {
        for (const ev of pagesOfEvents[i]) {
          talksBefore += (ev.talks || []).length;
        }
      }
      const talksOnCurrentPage = pagedEvents.reduce((s, e) => s + (e.talks || []).length, 0);
      startIndex = talksBefore;
      endIndex = talksBefore + talksOnCurrentPage;
    }

    pagedEvents.forEach(event => {
      const section = document.createElement("section");
      section.className = "event-section";

      const eventTalks = event.talks || [];
      const talksBadgeText = window.i18n ? window.i18n.t("talksCount", { count: eventTalks.length }) : `${eventTalks.length} Talks`;

      const header = document.createElement("div");
      header.className = "event-header";
      header.innerHTML = `
        <div class="event-title-group">
          <div class="event-title">
            <span>${this._escapeHtml(event.title)}</span>
            <span class="event-tag-badge">${talksBadgeText}</span>
          </div>
          <div class="event-meta">
            <span>${this._escapeHtml(event.location || "PechaKucha Venue")}</span>
            <span class="meta-sep">&bull;</span>
            <span>${this._escapeHtml(event.date || "")}</span>
          </div>
        </div>
      `;

      const grid = document.createElement("div");
      grid.className = "talk-grid";
      eventTalks.forEach(talk => {
        grid.appendChild(this._createTalkCard(talk, { showSlot: true }));
      });

      section.appendChild(header);
      section.appendChild(grid);
      this.eventsContent.appendChild(section);
    });

    // Render Pagination
    this.renderPaginationDock({
      containerEl: this.eventsPagination,
      infoEl: this.eventsPaginationInfo,
      pagesEl: this.eventsPaginationPages,
      sizeSelectorEl: this.eventsPageSizeSelector,
      currentPage: this.eventsCurrentPage,
      totalPages: totalPages,
      totalItems: totalTalksCount,
      startIndex: startIndex,
      endIndex: endIndex,
      currentSize: this.eventsPageSize,
      onPageChange: (newPage) => {
        this.eventsCurrentPage = newPage;
        this.renderEventsView();
      },
      onSizeChange: (newSize) => {
        this.eventsPageSize = newSize;
        this.eventsCurrentPage = 1;
        this.renderEventsView();
      }
    });
  }

  navigateEventStep(direction) {
    const allEvents = window.dataStore.getEventsSorted ? window.dataStore.getEventsSorted('newest') : window.dataStore.getEvents();
    const events = allEvents.filter(e => (e.talks || []).length > 0);
    if (events.length === 0) return;

    if (this.activeEventFilter === "ALL") {
      if (direction > 0) {
        // Forward from ALL -> First event
        this.activeEventFilter = events[0].id;
      } else {
        // Backward from ALL -> Last event
        this.activeEventFilter = events[events.length - 1].id;
      }
    } else {
      const curIdx = events.findIndex(e => e.id === this.activeEventFilter);
      if (curIdx === -1) {
        this.activeEventFilter = "ALL";
      } else {
        const nextIdx = curIdx + direction;
        if (nextIdx < 0) {
          this.activeEventFilter = "ALL";
        } else if (nextIdx >= events.length) {
          this.activeEventFilter = "ALL";
        } else {
          this.activeEventFilter = events[nextIdx].id;
        }
      }
    }

    this.eventsCurrentPage = 1;
    this.renderEventsView();

    // Smooth scroll to events content
    if (this.eventsContent) {
      const topOffset = this.eventsContent.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: Math.max(0, topOffset), behavior: "smooth" });
    }
  }

  _updateEventNavControls(events, allTalks) {
    if (!this.btnEventNavPrev || !this.btnEventNavNext) return;

    if (events.length <= 1) {
      this.btnEventNavPrev.disabled = true;
      this.btnEventNavNext.disabled = true;
    } else {
      this.btnEventNavPrev.disabled = false;
      this.btnEventNavNext.disabled = false;
    }

    if (this.eventNavSummary) {
      const allLabel = window.i18n ? window.i18n.t("allEvents") : "All Events";
      if (this.activeEventFilter === "ALL") {
        this.eventNavSummary.innerHTML = `<span class="event-nav-current-label">${allLabel} (${events.length} Events • ${allTalks.length} Talks)</span>`;
      } else {
        const curIdx = events.findIndex(e => e.id === this.activeEventFilter);
        if (curIdx !== -1) {
          const ev = events[curIdx];
          this.eventNavSummary.innerHTML = `
            <span>Event <strong>${curIdx + 1}</strong> of <strong>${events.length}</strong>:</span>
            <span class="highlight-title">${this._escapeHtml(ev.title)}</span>
          `;
        }
      }
    }
  }

  _renderEventFilterPills() {
    if (!this.eventFilters) return;
    this.eventFilters.innerHTML = "";

    const allEvents = window.dataStore.getEventsSorted ? window.dataStore.getEventsSorted('newest') : window.dataStore.getEvents();
    const events = allEvents.filter(e => (e.talks || []).length > 0);
    const allTalks = window.dataStore.getAllTalks();
    const allLabel = window.i18n ? window.i18n.t("allEvents") : "All Events";

    // Update navigation steppers and summary indicator
    this._updateEventNavControls(events, allTalks);

    // "All" Pill
    const allPill = document.createElement("button");
    allPill.className = `filter-pill ${this.activeEventFilter === "ALL" ? "active" : ""}`;
    allPill.innerHTML = `${allLabel} <span class="filter-pill-count">(${allTalks.length})</span>`;
    allPill.addEventListener("click", () => {
      this.activeEventFilter = "ALL";
      this.eventsCurrentPage = 1;
      this.renderEventsView();
    });
    this.eventFilters.appendChild(allPill);

    // Individual Event Pills (Multi-line wrap enabled)
    events.forEach(event => {
      const pill = document.createElement("button");
      pill.className = `filter-pill ${this.activeEventFilter === event.id ? "active" : ""}`;
      pill.innerHTML = `${this._escapeHtml(event.title)} <span class="filter-pill-count">(${event.talks.length})</span>`;
      pill.addEventListener("click", () => {
        this.activeEventFilter = event.id;
        this.eventsCurrentPage = 1;
        this.renderEventsView();
      });
      this.eventFilters.appendChild(pill);
    });
  }

  // ==========================================
  // VIEW 4: EXPLORE (Faceted Search & Filters with Pagination)
  // ==========================================

  _populateExploreFilterDropdowns() {
    const events = window.dataStore.getEventsSorted ? window.dataStore.getEventsSorted('newest') : window.dataStore.getEvents();
    const years = window.dataStore.getUniqueYears();
    const locations = window.dataStore.getUniqueLocations();
    const languages = window.dataStore.getUniqueLanguages();

    // 1. Events Dropdown
    if (this.filterEventSelect) {
      const curVal = this.exploreFilters.eventId;
      this.filterEventSelect.innerHTML = `<option value="ALL">${window.i18n ? window.i18n.t("allEvents") : "All Events"}</option>`;
      events.forEach(e => {
        const opt = document.createElement("option");
        opt.value = e.id;
        opt.textContent = `${e.title} (${e.talks ? e.talks.length : 0})`;
        if (e.id === curVal) opt.selected = true;
        this.filterEventSelect.appendChild(opt);
      });
    }

    // 2. Language Dropdown
    if (this.filterLangSelect) {
      const curVal = this.exploreFilters.language;
      this.filterLangSelect.innerHTML = `<option value="ALL">${window.i18n ? window.i18n.t("allLanguages") : "All Languages"}</option>`;
      languages.forEach(l => {
        const opt = document.createElement("option");
        opt.value = l;
        opt.textContent = l.toUpperCase();
        if (l === curVal) opt.selected = true;
        this.filterLangSelect.appendChild(opt);
      });
    }

    // 3. Location Dropdown
    if (this.filterLocSelect) {
      const curVal = this.exploreFilters.location;
      this.filterLocSelect.innerHTML = `<option value="ALL">${window.i18n ? window.i18n.t("allLocations") : "All Locations"}</option>`;
      locations.forEach(loc => {
        const opt = document.createElement("option");
        opt.value = loc;
        opt.textContent = loc;
        if (loc === curVal) opt.selected = true;
        this.filterLocSelect.appendChild(opt);
      });
    }

    // 4. Year Dropdown
    if (this.filterYearSelect) {
      const curVal = this.exploreFilters.year;
      this.filterYearSelect.innerHTML = `<option value="ALL">${window.i18n ? window.i18n.t("allYears") : "All Years"}</option>`;
      years.forEach(y => {
        const opt = document.createElement("option");
        opt.value = y;
        opt.textContent = y;
        if (y === curVal) opt.selected = true;
        this.filterYearSelect.appendChild(opt);
      });
    }
  }

  renderExploreResults() {
    if (!this.exploreContent) return;
    this.exploreContent.innerHTML = "";

    const results = window.dataStore.searchTalksFaceted(this.exploreFilters);
    const totalCount = results.length;
    const isPaginationOn = window.dataStore.isPaginationEnabled ? window.dataStore.isPaginationEnabled() : true;

    // Update count indicator
    if (this.exploreStatusCount) {
      this.exploreStatusCount.textContent = window.i18n
        ? window.i18n.t("matchingTalksFound", { count: totalCount })
        : `${totalCount} talks found`;
    }

    // Render active filter chips
    this._renderExploreFilterChips();

    if (totalCount === 0) {
      if (this.emptyState) this.emptyState.classList.remove("hidden");
      if (this.explorePagination) this.explorePagination.classList.add("hidden");
      return;
    }
    if (this.emptyState) this.emptyState.classList.add("hidden");

    const pageSize = (!isPaginationOn || this.explorePageSize === "all") ? totalCount : this.explorePageSize;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    if (this.exploreCurrentPage > totalPages) {
      this.exploreCurrentPage = totalPages;
    }

    const startIndex = (this.exploreCurrentPage - 1) * pageSize;
    const endIndex = Math.min(startIndex + pageSize, totalCount);
    const pagedTalks = results.slice(startIndex, endIndex);

    pagedTalks.forEach(talk => {
      this.exploreContent.appendChild(this._createTalkCard(talk, { showSlot: false }));
    });

    // Render Pagination
    this.renderPaginationDock({
      containerEl: this.explorePagination,
      infoEl: this.explorePaginationInfo,
      pagesEl: this.explorePaginationPages,
      sizeSelectorEl: this.explorePageSizeSelector,
      currentPage: this.exploreCurrentPage,
      totalPages: totalPages,
      totalItems: totalCount,
      startIndex: startIndex,
      endIndex: endIndex,
      currentSize: this.explorePageSize,
      onPageChange: (newPage) => {
        this.exploreCurrentPage = newPage;
        this.renderExploreResults();
      },
      onSizeChange: (newSize) => {
        this.explorePageSize = newSize;
        this.exploreCurrentPage = 1;
        this.renderExploreResults();
      }
    });
  }

  _renderExploreFilterChips() {
    if (!this.exploreActiveChips) return;
    this.exploreActiveChips.innerHTML = "";

    const addChip = (label, onRemove) => {
      const chip = document.createElement("span");
      chip.className = "filter-chip";
      chip.innerHTML = `<span>${this._escapeHtml(label)}</span><button type="button" class="chip-remove" aria-label="Remove filter">&times;</button>`;
      chip.querySelector(".chip-remove").addEventListener("click", onRemove);
      this.exploreActiveChips.appendChild(chip);
    };

    if (this.exploreFilters.query) {
      addChip(`Search: "${this.exploreFilters.query}"`, () => {
        this.exploreFilters.query = "";
        this.searchQuery = "";
        this.exploreCurrentPage = 1;
        if (this.searchInput) this.searchInput.value = "";
        if (this.searchClearBtn) this.searchClearBtn.classList.add("hidden");
        this.renderExploreResults();
      });
    }

    if (this.exploreFilters.eventId !== "ALL") {
      const ev = window.dataStore.getEventById(this.exploreFilters.eventId);
      addChip(`Event: ${ev ? ev.title : this.exploreFilters.eventId}`, () => {
        this.exploreFilters.eventId = "ALL";
        this.exploreCurrentPage = 1;
        if (this.filterEventSelect) this.filterEventSelect.value = "ALL";
        this.renderExploreResults();
      });
    }

    if (this.exploreFilters.language !== "ALL") {
      addChip(`Language: ${this.exploreFilters.language.toUpperCase()}`, () => {
        this.exploreFilters.language = "ALL";
        this.exploreCurrentPage = 1;
        if (this.filterLangSelect) this.filterLangSelect.value = "ALL";
        this.renderExploreResults();
      });
    }

    if (this.exploreFilters.location !== "ALL") {
      addChip(`Location: ${this.exploreFilters.location}`, () => {
        this.exploreFilters.location = "ALL";
        this.exploreCurrentPage = 1;
        if (this.filterLocSelect) this.filterLocSelect.value = "ALL";
        this.renderExploreResults();
      });
    }

    if (this.exploreFilters.year !== "ALL") {
      addChip(`Year: ${this.exploreFilters.year}`, () => {
        this.exploreFilters.year = "ALL";
        this.exploreCurrentPage = 1;
        if (this.filterYearSelect) this.filterYearSelect.value = "ALL";
        this.renderExploreResults();
      });
    }
  }

  resetExploreFilters() {
    this.exploreFilters = {
      query: "",
      eventId: "ALL",
      language: "ALL",
      location: "ALL",
      year: "ALL"
    };
    this.searchQuery = "";
    this.exploreCurrentPage = 1;
    if (this.searchInput) this.searchInput.value = "";
    if (this.searchClearBtn) this.searchClearBtn.classList.add("hidden");

    if (this.filterEventSelect) this.filterEventSelect.value = "ALL";
    if (this.filterLangSelect) this.filterLangSelect.value = "ALL";
    if (this.filterLocSelect) this.filterLocSelect.value = "ALL";
    if (this.filterYearSelect) this.filterYearSelect.value = "ALL";

    this.renderExploreResults();
  }

  // ==========================================
  // ABOUT PAGE RENDERING (Inside Hero Box)
  // ==========================================

  renderAboutView() {
    const targetContentEl = this.heroAboutContent || document.getElementById("hero-about-content");
    if (!targetContentEl) return;

    const pages = window.dataStore.getPages ? window.dataStore.getPages() : {};
    const pageConfig = pages.about || {};
    const currentLang = window.i18n ? (window.i18n.getCurrentLanguage ? window.i18n.getCurrentLanguage() : (window.i18n.getLanguage ? window.i18n.getLanguage() : (window.i18n.currentLang || "en"))) : "en";
    const defaultLang = window.dataStore.getDefaultLanguage ? window.dataStore.getDefaultLanguage() : "en";

    let markdownContent = "";
    if (pageConfig.customText) {
      const ct = pageConfig.customText;
      if (ct[currentLang] && typeof ct[currentLang] === "string" && ct[currentLang].trim()) {
        markdownContent = ct[currentLang];
      } else if (ct[defaultLang] && typeof ct[defaultLang] === "string" && ct[defaultLang].trim()) {
        markdownContent = ct[defaultLang];
      } else if (ct["en"] && typeof ct["en"] === "string" && ct["en"].trim()) {
        markdownContent = ct["en"];
      } else if (ct["de"] && typeof ct["de"] === "string" && ct["de"].trim()) {
        markdownContent = ct["de"];
      } else {
        const firstNonEmpty = Object.values(ct).find(v => typeof v === "string" && v.trim());
        if (firstNonEmpty) markdownContent = firstNonEmpty;
      }
    }

    if (!markdownContent || !markdownContent.trim()) {
      markdownContent = this._getDefaultPageContent("about", currentLang, pageConfig);
    }

    targetContentEl.innerHTML = this._renderMarkdown(markdownContent);
  }

  // ==========================================
  // PARTNER SITES VIEW & SITE TITLE DROPDOWN
  // ==========================================

  renderPartnerSitesView() {
    const grid = this.partnerSitesGrid || document.getElementById("partner-sites-grid");
    if (!grid) return;

    grid.innerHTML = "";
    const partnerConfig = window.dataStore && window.dataStore.getPartnerConfig ? window.dataStore.getPartnerConfig() : {};
    const partners = window.dataStore && window.dataStore.getPartnerSites ? window.dataStore.getPartnerSites() : [];
    const globalOpenNewTab = partnerConfig.openInNewTab !== false;

    if (!partners || partners.length === 0) {
      const emptyCard = document.createElement("div");
      emptyCard.className = "empty-state";
      emptyCard.style.gridColumn = "1 / -1";
      emptyCard.innerHTML = `
        <div class="empty-icon">🌐</div>
        <h3 data-i18n="noPartnerSites">${window.i18n ? window.i18n.t("noPartnerSites") : "No partner sites available"}</h3>
        <p data-i18n="partnerSitesDesc">${window.i18n ? window.i18n.t("partnerSitesDesc") : "Explore related PechaKucha sites, partner archives, and sister communities."}</p>
      `;
      grid.appendChild(emptyCard);
      return;
    }

    partners.forEach(partner => {
      const card = document.createElement("article");
      card.className = "partner-card";

      const title = window.dataStore.getLocalizedText ? window.dataStore.getLocalizedText(partner.title) : (partner.title || "Partner Site");
      const desc = window.dataStore.getLocalizedText ? window.dataStore.getLocalizedText(partner.description) : (partner.description || "");
      const url = partner.url || "#";

      let openNewTab = globalOpenNewTab;
      if (partner.openInNewTab === true) openNewTab = true;
      else if (partner.openInNewTab === false) openNewTab = false;

      const targetAttr = openNewTab ? 'target="_blank" rel="noopener noreferrer"' : 'target="_self"';
      const visitText = window.i18n ? window.i18n.t("visitSite") : "Visit Site";

      let hostname = "";
      try {
        if (url && (url.startsWith("http://") || url.startsWith("https://"))) {
          hostname = new URL(url).hostname;
        }
      } catch (e) {}

      card.innerHTML = `
        <div class="partner-card-body">
          <div class="partner-card-header">
            <div class="partner-icon-badge">🌐</div>
            <div class="partner-card-title-group">
              <h3 class="partner-card-title">${this._escapeHtml(title)}</h3>
              ${hostname ? `<span class="partner-hostname-badge">${this._escapeHtml(hostname)}</span>` : ""}
            </div>
          </div>
          ${desc ? `<p class="partner-card-desc">${this._escapeHtml(desc)}</p>` : ""}
        </div>
        <div class="partner-card-footer">
          <a href="${this._escapeHtml(url)}" class="btn btn-primary partner-visit-btn" ${targetAttr}>
            <span>${this._escapeHtml(visitText)}</span>
            <svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </a>
        </div>
      `;

      grid.appendChild(card);
    });
  }

  _renderSiteTitleDropdown() {
    if (!this.navLogo) return;

    const isDropdownEnabled = window.dataStore && window.dataStore.isPartnersDropdownEnabled ? window.dataStore.isPartnersDropdownEnabled() : false;
    const partnerSites = window.dataStore && window.dataStore.getPartnerSites ? window.dataStore.getPartnerSites() : [];
    const siteName = window.dataStore && window.dataStore.getSiteName ? window.dataStore.getSiteName() : "PechaKucha Archive";

    // Remove existing dropdown menu and caret if present
    const existingMenu = this.navLogo.querySelector(".site-title-dropdown-menu");
    if (existingMenu) existingMenu.remove();
    const existingCaret = this.navLogo.querySelector(".brand-title-caret");
    if (existingCaret) existingCaret.remove();

    if (!isDropdownEnabled || partnerSites.length === 0) {
      this.navLogo.classList.remove("has-dropdown", "dropdown-open");
      return;
    }

    this.navLogo.classList.add("has-dropdown");

    // Add caret next to title inside logo-text
    const logoText = this.navLogo.querySelector(".logo-text");
    if (logoText) {
      const caret = document.createElement("span");
      caret.className = "brand-title-caret";
      caret.innerHTML = `
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      `;
      logoText.appendChild(caret);
    }

    // Create dropdown menu
    const menu = document.createElement("div");
    menu.className = "site-title-dropdown-menu hidden";

    const currentSiteLabel = window.i18n ? window.i18n.t("currentSite") : "Current Archive";
    const relatedSitesLabel = window.i18n ? window.i18n.t("relatedSites") : "Partner Sites";

    let partnerItemsHtml = "";
    partnerSites.forEach(p => {
      const pTitle = window.dataStore.getLocalizedText ? window.dataStore.getLocalizedText(p.title) : (p.title || "Partner Site");
      const pDesc = window.dataStore.getLocalizedText ? window.dataStore.getLocalizedText(p.description) : (p.description || "");
      const pUrl = p.url || "#";
      partnerItemsHtml += `
        <a href="${this._escapeHtml(pUrl)}" class="site-title-dropdown-item dropdown-partner-item" target="_self">
          <span class="dropdown-item-icon">🌐</span>
          <div class="dropdown-item-info">
            <span class="dropdown-item-title">${this._escapeHtml(pTitle)}</span>
            ${pDesc ? `<span class="dropdown-item-sub">${this._escapeHtml(pDesc)}</span>` : ""}
          </div>
          <span class="dropdown-item-arrow">→</span>
        </a>
      `;
    });

    menu.innerHTML = `
      <div class="site-title-dropdown-section">
        <div class="site-title-dropdown-item current-site-item">
          <span class="dropdown-item-icon">📍</span>
          <div class="dropdown-item-info">
            <span class="dropdown-item-title">${this._escapeHtml(siteName)}</span>
            <span class="dropdown-item-sub">${this._escapeHtml(currentSiteLabel)}</span>
          </div>
          <span class="dropdown-item-check">✓</span>
        </div>
      </div>
      <div class="site-title-dropdown-divider"></div>
      <div class="site-title-dropdown-section">
        <div class="site-title-dropdown-heading">${this._escapeHtml(relatedSitesLabel)}</div>
        ${partnerItemsHtml}
      </div>
    `;

    this.navLogo.appendChild(menu);
  }

  // ==========================================
  // CARD FACTORY
  // ==========================================

  _createTalkCard(talk, options = {}) {
    const showSlot = options.showSlot === true;
    const card = document.createElement("div");
    card.className = "talk-card";

    const thumbHtml = talk.thumbnail
      ? `<img class="card-thumb-img" src="${talk.thumbnail}" alt="${this._escapeHtml(talk.speaker)}" loading="lazy">`
      : `<div class="card-thumb-placeholder">${this._escapeHtml((showSlot && talk.slot) ? talk.slot : "PK")}</div>`;

    const showMissingAudioBadge = window.dataStore.showMissingAudioIndicator() && !talk.hasAudio;
    const noAudioText = window.i18n ? window.i18n.t("noAudio") : "No Audio";
    const noAudioBadge = showMissingAudioBadge
      ? `<div class="card-badge-no-audio" title="${noAudioText}">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="1" y1="1" x2="23" y2="23"></line>
            <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path>
            <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"></path>
            <line x1="12" y1="19" x2="12" y2="23"></line>
            <line x1="8" y1="23" x2="16" y2="23"></line>
          </svg>
          <span>${noAudioText}</span>
        </div>`
      : "";

    const langBadge = (talk.language && talk.language.trim() !== "")
      ? `<span class="card-badge-lang" title="Talk Language">${this._escapeHtml(talk.language)}</span>`
      : "";

    const slideCountText = window.i18n 
      ? window.i18n.t("slideCount", { count: talk.slideCount || 20 })
      : `${talk.slideCount || 20} slides`;

    const slotBadge = showSlot
      ? `<div class="card-badge-slot">#${talk.slot || "01"}</div>`
      : "";

    card.innerHTML = `
      <div class="card-thumbnail-wrapper" role="button" tabindex="0">
        ${thumbHtml}
        ${slotBadge}
        ${noAudioBadge}
        <div class="card-play-overlay">
          <div class="play-circle">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
          </div>
        </div>
      </div>
      <div class="card-body">
        <h3 class="card-speaker">${this._escapeHtml(talk.speaker)}</h3>
        <p class="card-title" title="${this._escapeHtml(talk.title)}">${this._escapeHtml(talk.title)}</p>
        <div class="card-footer">
          <span class="card-meta-time">${slideCountText} &bull; 6m 40s</span>
          ${langBadge}
        </div>
      </div>
    `;

    // Click triggers
    card.querySelector(".card-thumbnail-wrapper").addEventListener("click", () => {
      this.showPlayer(talk.id);
    });
    card.querySelector(".card-body").addEventListener("click", () => {
      this.showPlayer(talk.id);
    });

    return card;
  }

  // ==========================================
  // SHORTCUTS & FULLSCREEN HELPERS
  // ==========================================

  toggleShortcutsModal(show) {
    if (!this.modalShortcuts) {
      this.modalShortcuts = document.getElementById("modal-shortcuts") || document.getElementById("modal-shortcuts-help");
    }
    if (this.modalShortcuts) {
      if (typeof show === "boolean") {
        this.modalShortcuts.classList.toggle("hidden", !show);
      } else {
        this.modalShortcuts.classList.toggle("hidden");
      }
    }
  }

  isShortcutsModalOpen() {
    const modal = this.modalShortcuts || document.getElementById("modal-shortcuts") || document.getElementById("modal-shortcuts-help");
    return modal && !modal.classList.contains("hidden");
  }

  toggleUniversalFullscreen() {
    const docEl = document.documentElement;
    const isW3CFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
    const isAppFullscreen = document.body.classList.contains("is-fullscreen");

    if (!isW3CFullscreen && !isAppFullscreen) {
      // 1. Try standard W3C Fullscreen (Desktop & Android Chrome)
      let requestPromise = null;
      try {
        if (docEl.requestFullscreen) {
          requestPromise = docEl.requestFullscreen({ navigationUI: "hide" });
        } else if (docEl.webkitRequestFullscreen) {
          // WebKit requires NO arguments (passing options throws TypeError in Safari)
          requestPromise = docEl.webkitRequestFullscreen();
        } else if (docEl.mozRequestFullScreen) {
          requestPromise = docEl.mozRequestFullScreen();
        } else if (docEl.msRequestFullscreen) {
          requestPromise = docEl.msRequestFullscreen();
        }
      } catch (err) {
        // Fallback gracefully on mobile browsers like iOS iPhone Safari/Chrome
      }

      if (requestPromise && typeof requestPromise.catch === "function") {
        requestPromise.catch(() => {
          // Native fullscreen rejected or unsupported (e.g. iPhone Safari) - fallback to App Fullscreen
          this._applyAppFullscreen(true);
        });
      }

      // Always apply App Fullscreen CSS class & collapse mobile address bar
      this._applyAppFullscreen(true);
    } else {
      // Exit fullscreen
      try {
        if (document.exitFullscreen) {
          const p = document.exitFullscreen();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          document.msExitFullscreen();
        }
      } catch (err) {}
      this._applyAppFullscreen(false);
    }
  }

  _applyAppFullscreen(enable) {
    document.body.classList.toggle("is-fullscreen", enable);
    document.documentElement.classList.toggle("is-fullscreen", enable);

    // Update Fullscreen icon state (Maximize vs Minimize icon)
    this._updateFullscreenIcons(enable);

    // On mobile, trigger scroll to collapse address bar
    if (enable) {
      try {
        window.scrollTo(0, 0);
        setTimeout(() => window.scrollTo(0, 1), 60);
      } catch (e) {}
    }

    // Trigger player stage resize so slide fills screen cleanly
    if (window.talkPlayer && window.talkPlayer.currentTalk) {
      setTimeout(() => {
        window.talkPlayer._setSlide(window.talkPlayer.currentSlideIndex);
      }, 100);
    }
  }

  _updateFullscreenIcons(isFullscreen) {
    const maximizeSvg = `<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>`;
    const minimizeSvg = `<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"></path></svg>`;

    const globalBtn = document.getElementById("btn-global-fullscreen");
    if (globalBtn) {
      globalBtn.innerHTML = isFullscreen ? minimizeSvg : maximizeSvg;
      globalBtn.title = isFullscreen ? "Exit Fullscreen" : "Toggle Fullscreen (F)";
    }

    const playerBtn = document.getElementById("player-btn-fullscreen");
    if (playerBtn) {
      playerBtn.innerHTML = isFullscreen ? minimizeSvg : maximizeSvg;
      playerBtn.title = isFullscreen ? "Exit Fullscreen" : "Toggle Fullscreen (F)";
    }
  }

  // ==========================================
  // THEME MODE TOGGLE METHODS
  // ==========================================

  _applyThemeState(resolvedMode, effectiveModeSetting, themeStyle, colorScheme) {
    const isLight = (resolvedMode === "light");
    const style = themeStyle || (window.dataStore && window.dataStore.getTheme ? window.dataStore.getTheme() : (document.documentElement.getAttribute("data-theme-style") || "standard"));
    const scheme = colorScheme || (window.dataStore && window.dataStore.getColorScheme ? window.dataStore.getColorScheme() : (document.documentElement.getAttribute("data-color") || "red"));
    const effectiveTheme = (style === "retro") ? `retro-${scheme}` : scheme;
    const modeSetting = effectiveModeSetting || resolvedMode;

    // Synchronize documentElement (<html>)
    if (document.documentElement) {
      document.documentElement.setAttribute("data-theme", effectiveTheme);
      document.documentElement.setAttribute("data-theme-style", style);
      document.documentElement.setAttribute("data-color", scheme);
      document.documentElement.setAttribute("data-mode", resolvedMode);
      document.documentElement.setAttribute("data-theme-mode", modeSetting);
      document.documentElement.classList.toggle("theme-light", isLight);
      document.documentElement.classList.toggle("theme-dark", !isLight);
    }

    // Synchronize document.body
    if (document.body) {
      document.body.setAttribute("data-theme", effectiveTheme);
      document.body.setAttribute("data-theme-style", style);
      document.body.setAttribute("data-color", scheme);
      document.body.setAttribute("data-mode", resolvedMode);
      document.body.setAttribute("data-theme-mode", modeSetting);
      document.body.classList.toggle("theme-light", isLight);
      document.body.classList.toggle("theme-dark", !isLight);
    }

    this._updateThemeToggleIcon();
  }

  toggleThemeMode() {
    const curMode = document.documentElement.getAttribute("data-mode") || "dark";
    const newMode = (curMode === "dark") ? "light" : "dark";
    const themeStyle = (window.dataStore && window.dataStore.getTheme) ? window.dataStore.getTheme() : (document.documentElement.getAttribute("data-theme-style") || "standard");
    const colorScheme = (window.dataStore && window.dataStore.getColorScheme) ? window.dataStore.getColorScheme() : (document.documentElement.getAttribute("data-color") || "red");

    this._applyThemeState(newMode, newMode, themeStyle, colorScheme);

    try {
      localStorage.setItem("pk_archive_theme_mode", newMode);
    } catch (e) {}
  }

  _updateThemeToggleIcon() {
    const btn = document.getElementById("btn-theme-toggle");
    if (!btn) return;
    const curMode = document.documentElement.getAttribute("data-mode") || "dark";
    const iconSpan = btn.querySelector(".theme-mode-icon");
    if (iconSpan) {
      iconSpan.textContent = (curMode === "dark") ? "☀️" : "🌙";
    }
    btn.setAttribute("title", (curMode === "dark") ? "Switch to Light Mode" : "Switch to Dark Mode");
  }

  // ==========================================
  // FOOTER COMPLIANCE & LEGAL MODALS
  // ==========================================

  _updateFooterCompliance() {
    const siteName = window.dataStore.getSiteName();
    if (this.footerBrandName && siteName) {
      this.footerBrandName.textContent = siteName;
    }
    if (this.footerYear) {
      this.footerYear.textContent = new Date().getFullYear();
    }

    const pages = window.dataStore.getPages ? window.dataStore.getPages() : {};
    const impEnabled = !!(pages.impressum && pages.impressum.enabled !== false);
    const privEnabled = !!(pages.privacy && pages.privacy.enabled !== false);
    const contactEnabled = !!(pages.contact && pages.contact.enabled !== false);

    if (this.footerLinkImpressum) {
      this.footerLinkImpressum.style.display = impEnabled ? "" : "none";
    }
    if (this.footerLinkPrivacy) {
      this.footerLinkPrivacy.style.display = privEnabled ? "" : "none";
    }
    if (this.footerLinkContact) {
      this.footerLinkContact.style.display = contactEnabled ? "" : "none";
    }

    document.querySelectorAll("[data-page='impressum']").forEach(el => {
      el.classList.toggle("hidden", !impEnabled);
    });
    document.querySelectorAll("[data-page='privacy']").forEach(el => {
      el.classList.toggle("hidden", !privEnabled);
    });
    document.querySelectorAll("[data-page='contact']").forEach(el => {
      el.classList.toggle("hidden", !contactEnabled);
    });
  }

  openPageView(pageKey) {
    const modalEl = this.modalPageViewer || document.getElementById("modal-page-viewer");
    if (!modalEl) return;

    const pages = window.dataStore.getPages ? window.dataStore.getPages() : {};
    const pageConfig = pages[pageKey] || {};

    this.activePageKey = pageKey;
    modalEl.classList.remove("hidden");

    // 1. Render tab buttons in header for enabled compliance pages (Impressum, Datenschutz, Kontakt)
    const tabsContainer = this.pageModalTabs || document.getElementById("page-modal-tabs");
    if (tabsContainer) {
      tabsContainer.innerHTML = "";
      const complianceKeys = [];
      if (pages.impressum && pages.impressum.enabled !== false) complianceKeys.push("impressum");
      if (pages.privacy && pages.privacy.enabled !== false) complianceKeys.push("privacy");
      if (pages.contact && pages.contact.enabled !== false) complianceKeys.push("contact");

      const labels = {
        impressum: window.i18n ? window.i18n.t("legalNotice") : "Legal Notice",
        privacy: window.i18n ? window.i18n.t("privacyPolicy") : "Privacy Policy",
        contact: window.i18n ? window.i18n.t("contact") : "Contact"
      };

      complianceKeys.forEach(k => {
        const tabBtn = document.createElement("button");
        tabBtn.type = "button";
        tabBtn.className = `page-modal-tab ${k === pageKey ? "active" : ""}`;
        tabBtn.textContent = labels[k] || k;
        tabBtn.addEventListener("click", () => {
          this.openPageView(k);
        });
        tabsContainer.appendChild(tabBtn);
      });
    }

    const contentEl = this.pageModalContent || document.getElementById("page-modal-content");
    if (!contentEl) return;

    const currentLang = window.i18n ? (window.i18n.getCurrentLanguage ? window.i18n.getCurrentLanguage() : (window.i18n.getLanguage ? window.i18n.getLanguage() : (window.i18n.currentLang || "en"))) : "en";
    const defaultLang = window.dataStore.getDefaultLanguage ? window.dataStore.getDefaultLanguage() : "en";

    // If contact page, render interactive contact form
    if (pageKey === "contact") {
      this._renderContactPageView(pageConfig, currentLang, defaultLang, contentEl);
      return;
    }

    // 2. Resolve markdown content for active language
    let markdownContent = "";
    if (pageConfig.customText) {
      const ct = pageConfig.customText;
      if (ct[currentLang] && typeof ct[currentLang] === "string" && ct[currentLang].trim()) {
        markdownContent = ct[currentLang];
      } else if (ct[defaultLang] && typeof ct[defaultLang] === "string" && ct[defaultLang].trim()) {
        markdownContent = ct[defaultLang];
      } else if (ct["en"] && typeof ct["en"] === "string" && ct["en"].trim()) {
        markdownContent = ct["en"];
      } else if (ct["de"] && typeof ct["de"] === "string" && ct["de"].trim()) {
        markdownContent = ct["de"];
      } else {
        const firstNonEmpty = Object.values(ct).find(v => typeof v === "string" && v.trim());
        if (firstNonEmpty) markdownContent = firstNonEmpty;
      }
    }

    if (!markdownContent || !markdownContent.trim()) {
      markdownContent = this._getDefaultPageContent(pageKey, currentLang, pageConfig);
    }

    contentEl.innerHTML = this._renderMarkdown(markdownContent);
  }

  _resolveContactText(i18nObj, key, lang, defaultLang, fallbackText) {
    if (i18nObj && i18nObj[key]) {
      const val = i18nObj[key];
      if (typeof val === "object" && val !== null) {
        if (val[lang] && typeof val[lang] === "string" && val[lang].trim()) return val[lang].trim();
        if (val[defaultLang] && typeof val[defaultLang] === "string" && val[defaultLang].trim()) return val[defaultLang].trim();
        if (val["en"] && typeof val["en"] === "string" && val["en"].trim()) return val["en"].trim();
        if (val["de"] && typeof val["de"] === "string" && val["de"].trim()) return val["de"].trim();
        const anyVal = Object.values(val).find(v => typeof v === "string" && v.trim());
        if (anyVal) return anyVal.trim();
      } else if (typeof val === "string" && val.trim()) {
        return val.trim();
      }
    }
    return fallbackText;
  }

  _resolveContactTopics(fieldsCfg, i18nObj, lang, defaultLang) {
    const topicCfg = (fieldsCfg && fieldsCfg.topic) ? fieldsCfg.topic : {};
    const optionsMap = topicCfg.options || (i18nObj && i18nObj.topics) || {};
    let list = optionsMap[lang] || optionsMap[defaultLang] || optionsMap["en"] || optionsMap["de"];
    if (Array.isArray(list) && list.length > 0) {
      return list;
    }
    const defaultTopics = {
      de: ["Allgemeine Anfrage", "Vortrag halten / Sprecher", "Mithilfe / Organisation", "Partnerschaft & Sponsoring", "Sonstiges"],
      en: ["General Inquiry", "Speaking / Presenting", "Volunteering", "Partnership & Sponsoring", "Other"],
      fr: ["Demande générale", "Présentation / Intervenant", "Bénévolat", "Partenariat & Sponsoring", "Autre"],
      es: ["Consulta general", "Ser ponente / Presentación", "Voluntariado", "Patrocinio y colaboración", "Otro"]
    };
    return defaultTopics[lang] || defaultTopics[defaultLang] || defaultTopics["en"] || [];
  }

  _renderContactPageView(pageConfig, currentLang, defaultLang, contentEl) {
    const i18nData = pageConfig.i18n || {};
    const fields = pageConfig.fields || {
      name: { enabled: true, required: true },
      email: { enabled: true, required: true },
      phone: { enabled: true, required: false },
      topic: { enabled: true, required: true },
      subject: { enabled: true, required: true },
      message: { enabled: true, required: true }
    };

    const title = this._resolveContactText(i18nData, "title", currentLang, defaultLang, window.i18n ? window.i18n.t("contactUs") : "Contact Us");
    const desc = this._resolveContactText(i18nData, "description", currentLang, defaultLang, "");
    const submitLabel = this._resolveContactText(i18nData, "submitButton", currentLang, defaultLang, window.i18n ? window.i18n.t("contactSend") : "Send Message");
    const topics = this._resolveContactTopics(fields, i18nData, currentLang, defaultLang);

    let fieldsHtml = "";
    const reqStar = `<span class="contact-required-indicator" title="${window.i18n ? window.i18n.t("contactRequired") : "Required"}">*</span>`;

    // 1. Name & Email Row
    const isNameEnabled = fields.name && fields.name.enabled !== false;
    const isEmailEnabled = fields.email && fields.email.enabled !== false;
    if (isNameEnabled || isEmailEnabled) {
      fieldsHtml += `<div class="contact-form-row">`;
      if (isNameEnabled) {
        const isReq = fields.name.required !== false;
        fieldsHtml += `
          <div class="contact-form-group">
            <label for="contact-field-name" class="contact-form-label">
              ${window.i18n ? window.i18n.t("contactName") : "Name"} ${isReq ? reqStar : ""}
            </label>
            <input type="text" id="contact-field-name" name="name" class="contact-form-input" ${isReq ? "required" : ""} placeholder="${window.i18n ? window.i18n.t("contactName") : "Name"}">
          </div>
        `;
      }
      if (isEmailEnabled) {
        const isReq = fields.email.required !== false;
        fieldsHtml += `
          <div class="contact-form-group">
            <label for="contact-field-email" class="contact-form-label">
              ${window.i18n ? window.i18n.t("contactEmail") : "Email Address"} ${isReq ? reqStar : ""}
            </label>
            <input type="email" id="contact-field-email" name="email" class="contact-form-input" ${isReq ? "required" : ""} placeholder="name@example.com">
          </div>
        `;
      }
      fieldsHtml += `</div>`;
    }

    // 2. Phone & Topic Row
    const isPhoneEnabled = fields.phone && fields.phone.enabled !== false;
    const isTopicEnabled = fields.topic && fields.topic.enabled !== false;
    if (isPhoneEnabled || isTopicEnabled) {
      fieldsHtml += `<div class="contact-form-row">`;
      if (isPhoneEnabled) {
        const isReq = fields.phone.required === true;
        fieldsHtml += `
          <div class="contact-form-group">
            <label for="contact-field-phone" class="contact-form-label">
              ${window.i18n ? window.i18n.t("contactPhone") : "Phone Number"} ${isReq ? reqStar : ""}
            </label>
            <input type="tel" id="contact-field-phone" name="phone" class="contact-form-input" ${isReq ? "required" : ""} placeholder="+1 234 567 890">
          </div>
        `;
      }
      if (isTopicEnabled) {
        const isReq = fields.topic.required !== false;
        const selectTopicPrompt = window.i18n ? window.i18n.t("contactSelectTopic") : "-- Select a topic --";
        const topicOptionsHtml = (topics || []).map(opt => `<option value="${this._escapeHtml(opt)}">${this._escapeHtml(opt)}</option>`).join("");
        fieldsHtml += `
          <div class="contact-form-group">
            <label for="contact-field-topic" class="contact-form-label">
              ${window.i18n ? window.i18n.t("contactTopic") : "Topic"} ${isReq ? reqStar : ""}
            </label>
            <select id="contact-field-topic" name="topic" class="contact-form-select" ${isReq ? "required" : ""}>
              <option value="" disabled selected>${this._escapeHtml(selectTopicPrompt)}</option>
              ${topicOptionsHtml}
            </select>
          </div>
        `;
      }
      fieldsHtml += `</div>`;
    }

    // 3. Subject (Full width)
    const isSubjectEnabled = fields.subject && fields.subject.enabled !== false;
    if (isSubjectEnabled) {
      const isReq = fields.subject.required !== false;
      fieldsHtml += `
        <div class="contact-form-group contact-form-full">
          <label for="contact-field-subject" class="contact-form-label">
            ${window.i18n ? window.i18n.t("contactSubject") : "Subject"} ${isReq ? reqStar : ""}
          </label>
          <input type="text" id="contact-field-subject" name="subject" class="contact-form-input" ${isReq ? "required" : ""} placeholder="${window.i18n ? window.i18n.t("contactSubject") : "Subject"}">
        </div>
      `;
    }

    // 4. Message (Full width textarea)
    const isMessageEnabled = fields.message && fields.message.enabled !== false;
    if (isMessageEnabled) {
      const isReq = fields.message.required !== false;
      fieldsHtml += `
        <div class="contact-form-group contact-form-full">
          <label for="contact-field-message" class="contact-form-label">
            ${window.i18n ? window.i18n.t("contactMessage") : "Message"} ${isReq ? reqStar : ""}
          </label>
          <textarea id="contact-field-message" name="message" class="contact-form-textarea" rows="5" ${isReq ? "required" : ""} placeholder="${window.i18n ? window.i18n.t("contactMessage") : "Message"}"></textarea>
        </div>
      `;
    }

    contentEl.innerHTML = `
      <div class="contact-page-container">
        <div class="contact-page-header">
          <h2 class="contact-page-title">${this._escapeHtml(title)}</h2>
          ${desc ? `<p class="contact-page-description">${this._escapeHtml(desc)}</p>` : ""}
        </div>
        <div id="contact-error-alert" class="contact-error-alert hidden" role="alert"></div>
        <form id="contact-page-form" class="contact-form" novalidate>
          <div class="contact-form-fields">
            ${fieldsHtml}
          </div>
          <div class="contact-form-actions">
            <button type="submit" id="contact-btn-submit" class="btn btn-primary contact-btn-submit">
              <span>${this._escapeHtml(submitLabel)}</span>
            </button>
          </div>
        </form>
      </div>
    `;

    const formEl = document.getElementById("contact-page-form");
    if (formEl) {
      formEl.addEventListener("submit", (e) => {
        this._handleContactSubmit(e, pageConfig, currentLang, defaultLang, contentEl);
      });
    }
  }

  async _handleContactSubmit(e, pageConfig, currentLang, defaultLang, contentEl) {
    e.preventDefault();
    const formEl = document.getElementById("contact-page-form");
    const submitBtn = document.getElementById("contact-btn-submit");
    const errorAlert = document.getElementById("contact-error-alert");
    if (!formEl || !submitBtn) return;

    if (errorAlert) {
      errorAlert.classList.add("hidden");
      errorAlert.textContent = "";
    }

    if (!formEl.checkValidity()) {
      formEl.reportValidity();
      return;
    }

    const fields = pageConfig.fields || {};
    const formData = {
      timestamp: new Date().toISOString(),
      language: currentLang
    };

    if (fields.name && fields.name.enabled !== false) {
      const el = document.getElementById("contact-field-name");
      formData.name = el ? el.value.trim() : "";
    }
    if (fields.email && fields.email.enabled !== false) {
      const el = document.getElementById("contact-field-email");
      formData.email = el ? el.value.trim() : "";
    }
    if (fields.phone && fields.phone.enabled !== false) {
      const el = document.getElementById("contact-field-phone");
      formData.phone = el ? el.value.trim() : "";
    }
    if (fields.topic && fields.topic.enabled !== false) {
      const el = document.getElementById("contact-field-topic");
      formData.topic = el ? el.value : "";
    }
    if (fields.subject && fields.subject.enabled !== false) {
      const el = document.getElementById("contact-field-subject");
      formData.subject = el ? el.value.trim() : "";
    }
    if (fields.message && fields.message.enabled !== false) {
      const el = document.getElementById("contact-field-message");
      formData.message = el ? el.value.trim() : "";
    }

    const origBtnContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span>⏳ ${window.i18n ? window.i18n.t("contactSending") : "Sending..."}</span>`;

    const i18nData = pageConfig.i18n || {};
    const endpoint = (pageConfig.endpoint || "").trim();
    const method = (pageConfig.method || "POST").trim().toUpperCase();
    const headers = Object.assign({
      "Content-Type": "application/json",
      "Accept": "application/json"
    }, pageConfig.headers || {});

    try {
      if (endpoint) {
        let reqBody = undefined;
        const fetchHeaders = Object.assign({}, headers);

        if (method !== "GET" && method !== "HEAD") {
          const ct = (fetchHeaders["Content-Type"] || fetchHeaders["content-type"] || "").toLowerCase();
          if (ct.includes("application/x-www-form-urlencoded")) {
            reqBody = new URLSearchParams(formData).toString();
          } else if (ct.includes("multipart/form-data")) {
            const fd = new FormData();
            Object.keys(formData).forEach(k => fd.append(k, formData[k]));
            reqBody = fd;
            delete fetchHeaders["Content-Type"];
            delete fetchHeaders["content-type"];
          } else {
            if (!ct) fetchHeaders["Content-Type"] = "application/json";
            reqBody = JSON.stringify(formData);
          }
        }

        let fetchUrl = endpoint;
        if ((method === "GET" || method === "HEAD") && Object.keys(formData).length > 0) {
          const urlObj = new URL(endpoint, window.location.href);
          Object.keys(formData).forEach(k => urlObj.searchParams.set(k, formData[k]));
          fetchUrl = urlObj.toString();
        }

        const response = await fetch(fetchUrl, {
          method: method,
          headers: fetchHeaders,
          body: reqBody
        });

        if (!response.ok) {
          throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
        }
      } else {
        await new Promise(r => setTimeout(r, 600));
      }

      const succTitle = this._resolveContactText(i18nData, "successTitle", currentLang, defaultLang, window.i18n ? window.i18n.t("contactSentTitle") : "Message Sent!");
      const succMsg = this._resolveContactText(i18nData, "successMessage", currentLang, defaultLang, window.i18n ? window.i18n.t("contactSentDesc") : "Thank you for reaching out. We will get back to you as soon as possible.");
      const resetBtnLabel = this._resolveContactText(i18nData, "resetButton", currentLang, defaultLang, window.i18n ? window.i18n.t("contactSendAnother") : "Send another message");

      contentEl.innerHTML = `
        <div class="contact-success-card">
          <div class="contact-success-icon" aria-hidden="true">✓</div>
          <h3 class="contact-success-title">${this._escapeHtml(succTitle)}</h3>
          <p class="contact-success-message">${this._escapeHtml(succMsg)}</p>
          <div class="contact-success-actions">
            <button type="button" id="contact-btn-reset" class="btn btn-primary">
              <span>${this._escapeHtml(resetBtnLabel)}</span>
            </button>
          </div>
        </div>
      `;

      const resetBtn = document.getElementById("contact-btn-reset");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          this._renderContactPageView(pageConfig, currentLang, defaultLang, contentEl);
        });
      }

    } catch (err) {
      console.error("Failed to dispatch contact form:", err);
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtnContent;
      if (errorAlert) {
        const errMsg = this._resolveContactText(i18nData, "errorMessage", currentLang, defaultLang, window.i18n ? window.i18n.t("contactError") : "An error occurred while sending your message. Please try again.");
        errorAlert.textContent = errMsg;
        errorAlert.classList.remove("hidden");
      }
    }
  }

  closePageView() {
    if (this.modalPageViewer) {
      this.modalPageViewer.classList.add("hidden");
    }
  }

  isPageViewerOpen() {
    return this.modalPageViewer && !this.modalPageViewer.classList.contains("hidden");
  }

  _getDefaultPageContent(pageKey, lang, pageConfig = {}) {
    const siteName = window.dataStore.getSiteName ? window.dataStore.getSiteName() : "PechaKucha Archive";
    const c = pageConfig.contact || {};
    const name = c.name || "PechaKucha Organizer";
    const org = c.organization ? c.organization + "\n" : "";
    const addr = c.address ? c.address + "\n" : "";
    const email = c.email || "";
    const phone = c.phone || "";
    const web = c.website || "";

    if (pageKey === "impressum") {
      if (lang === "de") {
        return `### Angaben gemäß § 5 DDG\n\n` +
          `**${name}**\n${org}${addr}\n` +
          `**Kontakt:**\n` +
          `${email ? "- E-Mail: " + email + "\n" : ""}` +
          `${phone ? "- Telefon: " + phone + "\n" : ""}` +
          `${web ? "- Website: [" + web + "](" + web + ")\n" : ""}\n` +
          `---\n\n` +
          `### Haftungsausschluss (Disclaimer)\n\n` +
          `#### Haftung für Inhalte\n` +
          `Die Inhalte dieser Seiten wurden mit größter Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte können wir jedoch keine Gewähr übernehmen.\n\n` +
          `#### Urheberrecht\n` +
          `Die Urheberrechte der gezeigten Vorträge, Audioaufnahmen und Folien liegen bei den jeweiligen Vortragenden und Urhebern.`;
      } else if (lang === "fr") {
        return `### Mentions Légales\n\n` +
          `**${name}**\n${org}${addr}\n` +
          `**Contact :**\n` +
          `${email ? "- E-mail : " + email + "\n" : ""}` +
          `${phone ? "- Téléphone : " + phone + "\n" : ""}` +
          `${web ? "- Site web : [" + web + "](" + web + ")\n" : ""}\n` +
          `---\n\n` +
          `### Avis de non-responsabilité\n\n` +
          `Les droits sur les présentations, enregistrements sonores et photographies restent la propriété exclusive de leurs auteurs respectifs.`;
      } else if (lang === "es") {
        return `### Aviso Legal\n\n` +
          `**${name}**\n${org}${addr}\n` +
          `**Contacto:**\n` +
          `${email ? "- Correo electrónico: " + email + "\n" : ""}` +
          `${phone ? "- Teléfono: " + phone + "\n" : ""}` +
          `${web ? "- Sitio web : [" + web + "](" + web + ")\n" : ""}\n` +
          `---\n\n` +
          `### Descargo de responsabilidad\n\n` +
          `Los derechos de las presentaciones, audios e imágenes pertenecen a sus respectivos ponentes y autores.`;
      } else {
        return `### Legal Notice (Information pursuant to Section 5 DDG)\n\n` +
          `**${name}**\n${org}${addr}\n` +
          `**Contact:**\n` +
          `${email ? "- Email: " + email + "\n" : ""}` +
          `${phone ? "- Phone: " + phone + "\n" : ""}` +
          `${web ? "- Website: [" + web + "](" + web + ")\n" : ""}\n` +
          `---\n\n` +
          `### Disclaimer\n\n` +
          `The contents of our pages have been created with the greatest care. The copyright for presentations, audio recordings, and slide imagery remains with the respective speakers and creators.`;
      }
    }

    if (pageKey === "privacy") {
      if (lang === "de") {
        return `### Datenschutzerklärung\n\n` +
          `Wir nehmen den Schutz Ihrer persönlichen Daten sehr ernst. Nachfolgend informieren wir Sie über die Datenverarbeitung bei der Nutzung dieses PechaKucha-Archivs.\n\n` +
          `#### 1. Verantwortliche Stelle\n` +
          `Verantwortlich für die Datenverarbeitung auf dieser Website ist ${name} gemäß den Angaben im Impressum.\n\n` +
          `#### 2. Bereitstellung der Website und Server-Logfiles\n` +
          `Beim Aufrufen dieser statischen Website werden durch den Webserver temporär technische Verbindungsinformationen erhoben (Art. 6 Abs. 1 lit. f DSGVO).\n\n` +
          `#### 3. Keine Tracking-Cookies & kein Nutzertracking\n` +
          `Diese Website verwendet **keine** Tracking-Cookies, Werbecookies oder Analysewerkzeuge (wie Google Analytics).\n\n` +
          `#### 4. Lokaler Speicher (Local Storage)\n` +
          `Zur Speicherung Ihrer bevorzugten Spracheinstellung wird der lokale Speicher Ihres Browsers (\`localStorage\`) verwendet.\n\n` +
          `#### 5. Ihre Rechte\n` +
          `Sie haben nach der DSGVO (Art. 15–21 DSGVO) das Recht auf Auskunft, Berichtigung, Löschung oder Einschränkung der Verarbeitung Ihrer Daten.`;
      } else if (lang === "fr") {
        return `### Politique de Confidentialité\n\n` +
          `La protection de vos données personnelles est une priorité.\n\n` +
          `#### 1. Absence de cookies de suivi\n` +
          `Ce site n'utilise **aucun cookie de suivi**, ni outil d'analyse publicitaire.\n\n` +
          `#### 2. Stockage local (localStorage)\n` +
          `Le choix de la langue d'affichage est conservé localement dans votre navigateur (\`localStorage\`).\n\n` +
          `#### 3. Vos droits\n` +
          `Conformément au RGPD (articles 15 à 21), vous disposez d'un droit d'accès, de rectification et d'effacement de vos données personnelles.`;
      } else if (lang === "es") {
        return `### Política de Privacidad\n\n` +
          `La protection de sus datos personales es fundamental para nosotros.\n\n` +
          `#### 1. Sin cookies de seguimiento\n` +
          `Este sitio web **no utiliza cookies de seguimiento**, publicidad ni herramientas analíticas como Google Analytics.\n\n` +
          `#### 2. Almacenamiento local (localStorage)\n` +
          `Para recordar su preferencia de idioma, se utiliza el almacenamiento local del navegador (\`localStorage\`).\n\n` +
          `#### 3. Derechos del usuario\n` +
          `De conformidad con el RGPD (artículos 15 a 21), usted tiene derecho a solicitar el acceso y rectificación de sus datos personales.`;
      } else {
        return `### Privacy Policy\n\n` +
          `We take the protection of your personal data very seriously.\n\n` +
          `#### 1. Data Controller\n` +
          `The responsible party for data processing on this website is indicated in the Legal Notice (Impressum).\n\n` +
          `#### 2. No Tracking Cookies & No User Tracking\n` +
          `This website uses **zero tracking cookies**, advertising cookies, or analytics services.\n\n` +
          `#### 3. Client-side Local Storage\n` +
          `To remember your preferred language selection, your browser's \`localStorage\` is used.\n\n` +
          `#### 4. Your Rights\n` +
          `You have the right under the GDPR (Articles 15–21) to request access to, rectification, erasure, or restriction of processing of your personal data.`;
      }
    }

    if (pageKey === "about") {
      if (lang === "de") {
        return `### Über ${siteName}\n\n` +
          `Willkommen im PechaKucha-Vortragsarchiv!\n\n` +
          `PechaKucha (japanisch für „Geplauder“) ist ein weltweites Präsentationsformat: **20 Bilder × 20 Sekunden**. Jeder Vortragende zeigt 20 Folien, die jeweils exakt 20 Sekunden lang automatisch wechseln (Gesamtlänge: 6 Minuten und 40 Sekunden).\n\n` +
          `Dieses Archiv bewahrt die kreativen, inspirierenden und vielfältigen Vorträge unserer lokalen PechaKucha-Nächte und macht sie jederzeit abrufbar.\n\n` +
          `#### Mitwirkende & Credits\n` +
          `- **Veranstalter & Kuration:** PechaKucha Team\n` +
          `- **Aufnahmen & Medien:** Mit freundlicher Genehmigung der Vortragenden und Fotografen.`;
      } else if (lang === "fr") {
        return `### À propos de ${siteName}\n\n` +
          `Bienvenue dans les archives de présentations PechaKucha !\n\n` +
          `PechaKucha est un format de présentation dynamique : **20 images × 20 secondes**. Chaque intervenant dispose de 20 diapositives qui défilent automatiquement toutes les 20 secondes (durée totale : 6 minutes et 40 secondes).\n\n` +
          `Cette archive rassemble les présentations inspirantes présentées lors de nos soirées PechaKucha.\n\n` +
          `#### Crédits\n` +
          `- **Organisation & Curation :** Équipe PechaKucha\n` +
          `- **Enregistrements :** Avec l'aimable autorisation des intervenants.`;
      } else if (lang === "es") {
        return `### Acerca de ${siteName}\n\n` +
          `¡Bienvenido al archivo de presentaciones PechaKucha!\n\n` +
          `PechaKucha es un formato de presentación dinámico: **20 imágenes × 20 segundos**. Cada ponente expone 20 diapositivas que avanzan automáticamente cada 20 segundos (duración total: 6 minutos y 40 segundos).\n\n` +
          `Este archivo recopila las charlas creativas e inspiradoras de nuestros eventos PechaKucha para disfrutarlas en cualquier momento.\n\n` +
          `#### Créditos\n` +
          `- **Organización y Comisariado:** Equipo PechaKucha\n` +
          `- **Grabaciones y Fotografías:** Cortesía de los ponentes y autores.`;
      } else {
        return `### About ${siteName}\n\n` +
          `Welcome to the PechaKucha Presentation Archive!\n\n` +
          `PechaKucha (Japanese for "chit-chat") is a global presentation format: **20 images × 20 seconds**. Each presenter shows 20 slides, advancing automatically every 20 seconds (total duration: 6 minutes 40 seconds).\n\n` +
          `This archive preserves the creative, inspiring, and diverse talks presented at our local PechaKucha events, making them accessible to audiences everywhere.\n\n` +
          `#### Credits & Acknowledgements\n` +
          `- **Organizers & Curation:** PechaKucha Team\n` +
          `- **Recordings & Media:** Courtesy of the respective presenters and creators.`;
      }
    }

    return "";
  }

  _renderMarkdown(md) {
    if (!md) return "";

    const text = String(md).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    const lines = escaped.split("\n");
    const output = [];
    let inUl = false;
    let inOl = false;
    let inBlockquote = false;
    let currentP = [];

    const flushP = () => {
      if (currentP.length > 0) {
        const pText = currentP.join("<br>");
        output.push(`<p>${pText}</p>`);
        currentP = [];
      }
    };

    const flushLists = () => {
      if (inUl) {
        output.push("</ul>");
        inUl = false;
      }
      if (inOl) {
        output.push("</ol>");
        inOl = false;
      }
    };

    const flushBlockquote = () => {
      if (inBlockquote) {
        output.push("</blockquote>");
        inBlockquote = false;
      }
    };

    const parseInline = (s) => {
      if (!s) return "";
      s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
      s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
      s = s.replace(/\*\*\*(.*?)\*\*\*/g, "<strong><em>$1</em></strong>");
      s = s.replace(/___(.*?)___/g, "<strong><em>$1</em></strong>");
      s = s.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
      s = s.replace(/__(.*?)__/g, "<strong>$1</strong>");
      s = s.replace(/\*([^\*]+)\*/g, "<em>$1</em>");
      s = s.replace(/\b_([^_]+)_\b/g, "<em>$1</em>");
      return s;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const stripped = line.trim();

      if (!stripped) {
        flushP();
        flushLists();
        flushBlockquote();
        continue;
      }

      if (/^(?:---+|\*\*\*+|___+)$/.test(stripped)) {
        flushP();
        flushLists();
        flushBlockquote();
        output.push("<hr>");
        continue;
      }

      const hMatch = stripped.match(/^(#{1,6})\s+(.*)$/);
      if (hMatch) {
        flushP();
        flushLists();
        flushBlockquote();
        const level = hMatch[1].length;
        const hText = parseInline(hMatch[2]);
        output.push(`<h${level}>${hText}</h${level}>`);
        continue;
      }

      if (stripped.startsWith("&gt; ") || stripped.startsWith("> ")) {
        flushP();
        flushLists();
        const bqText = parseInline(stripped.replace(/^(&gt;|>)\s*/, ""));
        if (!inBlockquote) {
          output.push("<blockquote>");
          inBlockquote = true;
        }
        output.push(`<p>${bqText}</p>`);
        continue;
      } else if (inBlockquote) {
        flushBlockquote();
      }

      const ulMatch = stripped.match(/^[\*\-]\s+(.*)$/);
      if (ulMatch) {
        flushP();
        if (inOl) flushLists();
        if (!inUl) {
          output.push("<ul>");
          inUl = true;
        }
        const liText = parseInline(ulMatch[1]);
        output.push(`<li>${liText}</li>`);
        continue;
      }

      const olMatch = stripped.match(/^\d+\.\s+(.*)$/);
      if (olMatch) {
        flushP();
        if (inUl) flushLists();
        if (!inOl) {
          output.push("<ol>");
          inOl = true;
        }
        const liText = parseInline(olMatch[1]);
        output.push(`<li>${liText}</li>`);
        continue;
      }

      flushLists();
      currentP.push(parseInline(stripped));
    }

    flushP();
    flushLists();
    flushBlockquote();

    return output.join("\n");
  }

  _escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
}

// Global instance
window.uiManager = new UIManager();
window.ui = window.uiManager;
