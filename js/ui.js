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

    // Cache DOM Elements
    this.header = document.getElementById("app-header");
    this.navLogo = document.getElementById("nav-logo");
    this.headerNav = document.getElementById("header-nav");
    this.navItemTalks = document.getElementById("nav-item-talks");
    this.navItemEvents = document.getElementById("nav-item-events");
    this.navItemExplore = document.getElementById("nav-item-explore");
    this.navItemAbout = document.getElementById("nav-item-about");

    // Views
    this.viewHome = document.getElementById("view-home");
    this.viewTalks = document.getElementById("view-talks");
    this.viewEvents = document.getElementById("view-events");
    this.viewExplore = document.getElementById("view-explore");
    this.viewPlayer = document.getElementById("view-player");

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
    this.modalShortcuts = document.getElementById("modal-shortcuts");
    this.modalPageViewer = document.getElementById("modal-page-viewer");
    this.pageModalTabs = document.getElementById("page-modal-tabs");
    this.pageModalContent = document.getElementById("page-modal-content");

    // Footer
    this.appFooter = document.getElementById("app-footer");
    this.footerPagesLinks = document.getElementById("footer-pages-links");
    this.footerLinkImpressum = document.getElementById("footer-link-impressum");
    this.footerLinkPrivacy = document.getElementById("footer-link-privacy");
    this.footerBrandName = document.getElementById("footer-brand-name");
    this.footerYear = document.getElementById("footer-year");

    this._bindEvents();
  }

  _bindEvents() {
    // 1. Logo Click -> Return to Start Page (Home)
    if (this.navLogo) {
      this.navLogo.addEventListener("click", (e) => {
        e.preventDefault();
        this.showHome();
      });
    }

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

    // 7. Footer Links & Compliance Modals
    if (this.footerLinkImpressum) {
      this.footerLinkImpressum.addEventListener("click", () => this.openPageView("impressum"));
    }
    if (this.footerLinkPrivacy) {
      this.footerLinkPrivacy.addEventListener("click", () => this.openPageView("privacy"));
    }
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
      splashPlayBtn.addEventListener("click", () => {
        window.talkPlayer.togglePlay();
      });
    }

    const btnSkipIntro = document.getElementById("splash-skip-intro-btn");
    if (btnSkipIntro) {
      btnSkipIntro.addEventListener("click", () => {
        window.talkPlayer.skipIntro();
      });
    }

    const btnPlayPause = document.getElementById("btn-play-pause");
    if (btnPlayPause) {
      btnPlayPause.addEventListener("click", () => {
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

    // 9. Hash Routing Listener
    window.addEventListener("hashchange", () => {
      this._handleHashRouting();
    });
  }

  /**
   * Initializes theme, branding, stats, and navigation structure after DataStore loads.
   */
  initCatalogUI() {
    const themeStyle = window.dataStore.getTheme ? window.dataStore.getTheme() : "standard";
    const colorScheme = window.dataStore.getColorScheme();
    const effectiveTheme = (themeStyle === "retro") ? `retro-${colorScheme}` : colorScheme;
    document.documentElement.setAttribute("data-theme", effectiveTheme);
    document.documentElement.setAttribute("data-theme-style", themeStyle);
    document.documentElement.setAttribute("data-color", colorScheme);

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

    // Check "Events" nav item visibility: hide if 1 or 0 events exist
    const events = window.dataStore.getEvents();
    if (this.navItemEvents) {
      if (events.length <= 1) {
        this.navItemEvents.classList.add("hidden");
      } else {
        this.navItemEvents.classList.remove("hidden");
      }
    }

    // Check "About" nav item & more link visibility: show if enabled in settings
    const pages = window.dataStore.getPages ? window.dataStore.getPages() : {};
    const aboutEnabled = pages.about && pages.about.enabled !== false;
    if (this.navItemAbout) {
      this.navItemAbout.classList.toggle("hidden", !aboutEnabled);
    }
    if (this.heroAboutMoreBtn) {
      this.heroAboutMoreBtn.classList.toggle("hidden", !aboutEnabled);
    }

    // Initialize views
    this._populateExploreFilterDropdowns();
    this.renderHomeView();
    this.renderAllTalks();
    this.renderEventsView();
    this.renderExploreResults();
    this.renderAboutView();
    this._updateFooterCompliance();

    // Check initial hash route
    this._handleHashRouting();
  }

  onLanguageChanged(lang) {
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

    this._populateExploreFilterDropdowns();
    this.renderHomeView();
    this.renderAllTalks();
    this.renderEventsView();
    this.renderExploreResults();
    this.renderAboutView();
    this._updateFooterCompliance();

    if (this.isPageViewerOpen() && this.activePageKey) {
      this.openPageView(this.activePageKey);
    }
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
      case "about":
        this.showAbout();
        break;
      default:
        this.showHome();
        break;
    }
  }

  _handleHashRouting() {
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
    } else if (hash === "#/about") {
      this.showAbout(false);
    } else {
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
    this.collapseAbout(false);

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

    window.talkPlayer.loadTalk(talk);
    window.location.hash = `#/talk/${talkId}`;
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
            window.scrollTo({ top: 0, behavior: "smooth" });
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
            window.scrollTo({ top: 0, behavior: "smooth" });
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
            window.scrollTo({ top: 0, behavior: "smooth" });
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
        };
      });
    }
  }

  // ==========================================
  // VIEW 1: START PAGE / HOME
  // ==========================================

  renderHomeView() {
    if (!this.homeContent) return;
    this.homeContent.innerHTML = "";

    const startOrder = this.homeDisplayMode || window.dataStore.getStartPageOrder();
    const isPaginationOn = window.dataStore.isPaginationEnabled ? window.dataStore.isPaginationEnabled() : true;

    if (startOrder === "random") {
      // Randomized Order: Flat list of talks shuffled on load
      if (!this._cachedRandomTalks) {
        const talks = [...window.dataStore.getAllTalks()];
        for (let i = talks.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [talks[i], talks[j]] = [talks[j], talks[i]];
        }
        this._cachedRandomTalks = talks;
      }

      const allTalks = this._cachedRandomTalks;
      const totalCount = allTalks.length;

      if (totalCount === 0) {
        this.homeContent.innerHTML = '<p class="text-secondary" style="padding: 24px;">No talks available.</p>';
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
        grid.appendChild(this._createTalkCard(talk));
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
    } else {
      // Chronological Order: Event-clustered list
      const events = window.dataStore.getEvents().filter(e => (e.talks || []).length > 0);
      const totalTalksCount = events.reduce((sum, e) => sum + (e.talks || []).length, 0);

      if (events.length === 0) {
        this.homeContent.innerHTML = '<p class="text-secondary" style="padding: 24px;">No events available.</p>';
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
          grid.appendChild(this._createTalkCard(talk));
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
      this.allTalksGrid.appendChild(this._createTalkCard(talk));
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
    let events = window.dataStore.getEvents().filter(e => (e.talks || []).length > 0);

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
        grid.appendChild(this._createTalkCard(talk));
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
    const events = window.dataStore.getEvents().filter(e => (e.talks || []).length > 0);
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

    const events = window.dataStore.getEvents().filter(e => (e.talks || []).length > 0);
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
    const events = window.dataStore.getEvents();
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
      this.exploreContent.appendChild(this._createTalkCard(talk));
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
  // CARD FACTORY
  // ==========================================

  _createTalkCard(talk) {
    const card = document.createElement("div");
    card.className = "talk-card";

    const thumbHtml = talk.thumbnail
      ? `<img class="card-thumb-img" src="${talk.thumbnail}" alt="${this._escapeHtml(talk.speaker)}" loading="lazy">`
      : `<div class="card-thumb-placeholder">${this._escapeHtml(talk.slot || "PK")}</div>`;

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

    card.innerHTML = `
      <div class="card-thumbnail-wrapper" role="button" tabindex="0">
        ${thumbHtml}
        <div class="card-badge-slot">#${talk.slot || "01"}</div>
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
    if (this.modalShortcuts) {
      if (typeof show === "boolean") {
        this.modalShortcuts.classList.toggle("hidden", !show);
      } else {
        this.modalShortcuts.classList.toggle("hidden");
      }
    }
  }

  isShortcutsModalOpen() {
    return this.modalShortcuts && !this.modalShortcuts.classList.contains("hidden");
  }

  toggleUniversalFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement && !document.mozFullScreenElement && !document.msFullscreenElement) {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen();
      } else if (docEl.mozRequestFullScreen) {
        docEl.mozRequestFullScreen();
      } else if (docEl.msRequestFullscreen) {
        docEl.msRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.mozCancelFullScreen) {
        document.mozCancelFullScreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      }
    }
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
    if (this.footerLinkImpressum) {
      this.footerLinkImpressum.style.display = (pages.impressum && pages.impressum.enabled !== false) ? "" : "none";
    }
    if (this.footerLinkPrivacy) {
      this.footerLinkPrivacy.style.display = (pages.privacy && pages.privacy.enabled !== false) ? "" : "none";
    }
  }

  openPageView(pageKey) {
    const modalEl = this.modalPageViewer || document.getElementById("modal-page-viewer");
    if (!modalEl) return;

    const pages = window.dataStore.getPages ? window.dataStore.getPages() : {};
    const pageConfig = pages[pageKey] || {};

    this.activePageKey = pageKey;
    modalEl.classList.remove("hidden");

    // 1. Render tab buttons in header for enabled compliance pages (Impressum, Datenschutz)
    const tabsContainer = this.pageModalTabs || document.getElementById("page-modal-tabs");
    if (tabsContainer) {
      tabsContainer.innerHTML = "";
      const complianceKeys = [];
      if (pages.impressum && pages.impressum.enabled !== false) complianceKeys.push("impressum");
      if (pages.privacy && pages.privacy.enabled !== false) complianceKeys.push("privacy");

      const labels = {
        impressum: window.i18n ? window.i18n.t("legalNotice") : "Legal Notice",
        privacy: window.i18n ? window.i18n.t("privacyPolicy") : "Privacy Policy"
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

    // 2. Resolve content for active language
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
      markdownContent = this._getDefaultPageContent(pageKey, currentLang, pageConfig);
    }

    const contentEl = this.pageModalContent || document.getElementById("page-modal-content");
    if (contentEl) {
      contentEl.innerHTML = this._renderMarkdown(markdownContent);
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
