/**
 * PechaKucha Standalone Archive Manager & Editor
 * Allows browsing, launching, and comprehensive editing of compiled archives.
 */

class PKArchiveManagerApp {
  constructor() {
    this.archivesList = [];
    this.currentArchive = null;
    this.searchQuery = '';
    this.talksSearchQuery = '';
    this.talksFilter = 'all';
    this.isSaving = false;

    this.cacheDom();
    this.bindEvents();
    this.init();
  }

  cacheDom() {
    // Screens
    this.screenArchivesList = document.getElementById('screen-archives-list');
    this.screenArchiveEditor = document.getElementById('screen-archive-editor');

    // Stats
    this.statTotalArchives = document.getElementById('stat-total-archives');
    this.statTotalEvents = document.getElementById('stat-total-events');
    this.statTotalTalks = document.getElementById('stat-total-talks');

    // Search & Grid
    this.inputSearch = document.getElementById('input-search-archives');
    this.searchClearBtn = document.getElementById('search-clear-btn');
    this.archivesCountPill = document.getElementById('archives-count-pill');
    this.archivesGrid = document.getElementById('archives-grid');
    this.emptyState = document.getElementById('archives-empty-state');

    // Header buttons
    this.navHome = document.getElementById('nav-home');
    this.btnRefresh = document.getElementById('btn-refresh-archives');
    this.btnOpenImporter = document.getElementById('btn-open-importer');
    this.btnEmptyCreate = document.getElementById('btn-empty-create');

    // Editor View Elements
    this.editorSiteName = document.getElementById('editor-site-name');
    this.editorArchiveTitle = document.getElementById('editor-archive-title');
    this.editorArchiveDesc = document.getElementById('editor-archive-desc');
    this.editorArchiveDescDe = document.getElementById('editor-archive-desc-de');
    this.editorArchiveDescEn = document.getElementById('editor-archive-desc-en');
    this.editorArchiveDescFr = document.getElementById('editor-archive-desc-fr');
    this.editorArchiveDescEs = document.getElementById('editor-archive-desc-es');
    this.editorShowMissingAudio = document.getElementById('editor-show-missing-audio');
    this.editorSlugPath = document.getElementById('editor-slug-path');
    this.editorStatsSummary = document.getElementById('editor-stats-summary');
    this.editorSizeSummary = document.getElementById('editor-size-summary');
    this.editorStatsHeading = document.getElementById('editor-stats-heading');
    this.editorTotalBadge = document.getElementById('editor-total-badge');
    this.editorSearchMatchBadge = document.getElementById('editor-search-match-badge');
    this.inputSearchTalks = document.getElementById('input-search-talks');
    this.btnClearTalksSearch = document.getElementById('btn-clear-talks-search');
    this.editorSaveStatus = document.getElementById('editor-save-status');
    this.editorEventsContainer = document.getElementById('editor-events-container');

    // Navigation Configuration Elements
    this.editorNavTalks = document.getElementById('editor-nav-talks');
    this.editorNavEvents = document.getElementById('editor-nav-events');
    this.editorNavExplore = document.getElementById('editor-nav-explore');

    // Start Page Configuration Elements
    this.editorStartFeaturedSelect = document.getElementById('editor-start-featured-talk-select');
    this.editorFeaturedPickerGroup = document.getElementById('editor-featured-talk-picker-group');
    this.editorFeaturedTextGroup = document.getElementById('editor-featured-talk-text-group');
    this.editorStartFeaturedText = document.getElementById('editor-start-featured-text');

    // Settings Tabs & Collapsible Panel
    this.settingsTabsBar = document.getElementById('settings-tabs-bar');
    this.archiveSettingsCard = document.getElementById('archive-settings-card');
    this.isSettingsPanelCollapsed = false;

    // Partner Sites Configuration Elements
    this.editorPartnersEnable = document.getElementById('editor-partners-enable');
    this.editorPartnersShowNav = document.getElementById('editor-partners-show-nav');
    this.editorPartnersShowDropdown = document.getElementById('editor-partners-show-dropdown');
    this.editorPartnersOpenNewTab = document.getElementById('editor-partners-open-new-tab');
    this.partnersListContainer = document.getElementById('partners-list-container');
    this.btnAddPartnerSite = document.getElementById('btn-add-partner-site');

    // Editor Buttons & State
    this.btnEditorExpandAll = document.getElementById('btn-editor-expand-all');
    this.btnEditorCollapseAll = document.getElementById('btn-editor-collapse-all');
    this.btnEditorBack = document.getElementById('btn-editor-back');
    this.btnEditorLaunch = document.getElementById('btn-editor-launch');
    this.btnEditorSave = document.getElementById('btn-editor-save');
    this.talksFilter = 'all'; // 'all' | 'incomplete' | 'language-unknown'

    // Toast
    this.toastSave = document.getElementById('toast-save');
    this.toastMessage = document.getElementById('toast-message');

    // Language Detection Modal Elements
    this.modalDetect = document.getElementById('modal-detect-languages');
    this.btnDetectLanguages = document.getElementById('btn-detect-languages');
    this.btnCloseDetectModal = document.getElementById('btn-close-detect-modal');
    this.btnCancelDetectConfig = document.getElementById('btn-cancel-detect-config');
    this.btnStartDetection = document.getElementById('btn-start-detection');
    this.btnAbortDetection = document.getElementById('btn-abort-detection');
    this.btnDiscardDetection = document.getElementById('btn-discard-detection');
    this.btnApplyDetection = document.getElementById('btn-apply-detection');
    this.detectStepConfig = document.getElementById('detect-step-config');
    this.detectStepProgress = document.getElementById('detect-step-progress');
    this.detectStepComplete = document.getElementById('detect-step-complete');
    this.detectProgressBar = document.getElementById('detect-progress-bar');
    this.detectProgressCount = document.getElementById('detect-progress-count');
    this.detectProgressPercent = document.getElementById('detect-progress-percent');
    this.detectProgressTitle = document.getElementById('detect-progress-title');
    this.detectProgressSub = document.getElementById('detect-progress-sub');
    this.detectSummaryPills = document.getElementById('detect-summary-pills');
    this.detectResultsScroll = document.getElementById('detect-results-scroll');
    this.detectCompleteSummaryText = document.getElementById('detect-complete-summary-text');
    this.currentDetectJobId = null;
    this.detectPollTimer = null;
    this.latestDetectionResults = null;

    // Publish & SFTP Elements
    this.publishProtocol = document.getElementById('publish-protocol');
    this.publishSftpHost = document.getElementById('publish-sftp-host');
    this.publishSftpPort = document.getElementById('publish-sftp-port');
    this.publishRemotePath = document.getElementById('publish-remote-path');
    this.publishSftpUser = document.getElementById('publish-sftp-user');
    this.publishSftpPassword = document.getElementById('publish-sftp-password');
    this.publishSftpKey = document.getElementById('publish-sftp-key');
    this.publishPublicUrl = document.getElementById('publish-public-url');
    this.publishModeIncremental = document.getElementById('publish-mode-incremental');
    this.publishModeReplace = document.getElementById('publish-mode-replace');
    this.publishMirrorNo = document.getElementById('publish-mirror-no');
    this.publishMirrorYes = document.getElementById('publish-mirror-yes');
    this.publishIncApp = document.getElementById('publish-inc-app');
    this.publishIncData = document.getElementById('publish-inc-data');
    this.publishIncMedia = document.getElementById('publish-inc-media');
    this.publishRemoveHidden = document.getElementById('publish-remove-hidden');
    this.publishSanityNotice = document.getElementById('publish-sanity-notice');
    this.publishSanityNoticeText = document.getElementById('publish-sanity-notice-text');
    this.publishOptDryRun = document.getElementById('publish-opt-dryrun');
    this.btnPublishTestConn = document.getElementById('btn-publish-test-conn');
    this.btnPublishSanityCheck = document.getElementById('btn-publish-sanity-check');
    this.btnPublishSync = document.getElementById('btn-publish-sync');
    this.modalPublishSync = document.getElementById('modal-publish-sync');
    this.btnClosePublishModal = document.getElementById('btn-close-publish-modal');
    this.btnDonePublishModal = document.getElementById('btn-done-publish-modal');
    this.btnCancelPublishJob = document.getElementById('btn-cancel-publish-job');
    this.btnOpenPublishedUrl = document.getElementById('btn-open-published-url');
    this.publishProgressStatus = document.getElementById('publish-progress-status');
    this.publishProgressPercent = document.getElementById('publish-progress-percent');
    this.publishProgressBar = document.getElementById('publish-progress-bar');
    this.publishProgressDetail = document.getElementById('publish-progress-detail');
    this.publishProgressCount = document.getElementById('publish-progress-count');
    this.publishLogStream = document.getElementById('publish-log-stream');
    this.publishEnablePassword = document.getElementById('publish-enable-password');
    this.publishPasswordFieldsContainer = document.getElementById('publish-password-fields-container');
    this.publishPassword = document.getElementById('publish-password');
    this.publishPasswordHint = document.getElementById('publish-password-hint');
    this.btnTogglePublishPassword = document.getElementById('btn-toggle-publish-password');
    this.currentPublishJobId = null;
    this._publishPollTimer = null;
    this.btnManagerStyling = document.getElementById('btn-tools-styling') || document.getElementById('btn-manager-styling');
  }

  bindEvents() {
    // Navigation
    if (this.btnEditorBack) {
      this.btnEditorBack.addEventListener('click', () => this.showArchivesList());
    }

    if (this.btnRefresh) {
      this.btnRefresh.addEventListener('click', async () => {
        const origContent = this.btnRefresh.innerHTML;
        this.btnRefresh.disabled = true;
        this.btnRefresh.innerHTML = '<span>⏳ Refreshing...</span>';
        try {
          await this.loadArchivesList(true);
        } finally {
          this.btnRefresh.disabled = false;
          this.btnRefresh.innerHTML = origContent;
        }
      });
    }

    // Styling Modal trigger
    if (this.btnManagerStyling) {
      this.btnManagerStyling.addEventListener('click', () => this.openStylingModal());
    }

    if (this.btnOpenImporter) {
      this.btnOpenImporter.addEventListener('click', () => {
        window.location.href = 'importer.html';
      });
    }

    if (this.btnEmptyCreate) {
      this.btnEmptyCreate.addEventListener('click', () => {
        window.location.href = 'importer.html';
      });
    }

    // Search
    if (this.inputSearch) {
      this.inputSearch.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase().trim();
        if (this.searchClearBtn) {
          this.searchClearBtn.classList.toggle('hidden', !this.searchQuery);
        }
        this.renderArchivesList();
      });
    }

    if (this.searchClearBtn) {
      this.searchClearBtn.addEventListener('click', () => {
        this.inputSearch.value = '';
        this.searchQuery = '';
        this.searchClearBtn.classList.add('hidden');
        this.renderArchivesList();
      });
    }

    // Editor Talk Search (Speaker & Title)
    if (this.inputSearchTalks) {
      this.inputSearchTalks.addEventListener('input', (e) => {
        this.talksSearchQuery = e.target.value.trim();
        if (this.btnClearTalksSearch) {
          this.btnClearTalksSearch.classList.toggle('hidden', !this.talksSearchQuery);
        }
        this.renderEditorTalks();
      });
      this.inputSearchTalks.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.talksSearchQuery) {
          e.preventDefault();
          this.clearTalksSearch();
        }
      });
    }

    if (this.btnClearTalksSearch) {
      this.btnClearTalksSearch.addEventListener('click', () => {
        this.clearTalksSearch();
        if (this.inputSearchTalks) this.inputSearchTalks.focus();
      });
    }

    // Expand & Collapse All
    if (this.btnEditorExpandAll) {
      this.btnEditorExpandAll.addEventListener('click', () => {
        document.querySelectorAll('#editor-events-container .review-event-card').forEach(c => c.classList.remove('collapsed'));
      });
    }

    if (this.btnEditorCollapseAll) {
      this.btnEditorCollapseAll.addEventListener('click', () => {
        document.querySelectorAll('#editor-events-container .review-event-card').forEach(c => c.classList.add('collapsed'));
      });
    }

    // List Filter Buttons
    document.querySelectorAll('.editor-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter') || 'all';
        this.setTalksFilter(filter);
      });
    });

    // Editor Actions
    if (this.btnEditorSave) {
      this.btnEditorSave.addEventListener('click', () => this.saveCurrentArchive());
    }

    // Auto-Detect Languages Modal
    if (this.btnDetectLanguages) {
      this.btnDetectLanguages.addEventListener('click', () => this.openDetectModal());
    }
    if (this.btnCloseDetectModal) {
      this.btnCloseDetectModal.addEventListener('click', () => this.closeDetectModal());
    }
    if (this.btnCancelDetectConfig) {
      this.btnCancelDetectConfig.addEventListener('click', () => this.closeDetectModal());
    }
    if (this.btnStartDetection) {
      this.btnStartDetection.addEventListener('click', () => this.startLanguageDetection());
    }
    if (this.btnAbortDetection) {
      this.btnAbortDetection.addEventListener('click', () => this.cancelDetection());
    }
    if (this.btnDiscardDetection) {
      this.btnDiscardDetection.addEventListener('click', () => this.closeDetectModal());
    }
    if (this.btnApplyDetection) {
      this.btnApplyDetection.addEventListener('click', () => this.applyDetectionResults());
    }

    // SFTP Publish & Sync Events
    if (this.btnPublishTestConn) {
      this.btnPublishTestConn.addEventListener('click', () => this.testPublishConnection());
    }
    if (this.btnPublishSanityCheck) {
      this.btnPublishSanityCheck.addEventListener('click', () => this.runPublishSanityCheck());
    }
    if (this.btnPublishSync) {
      this.btnPublishSync.addEventListener('click', () => this.startPublishSync());
    }
    if (this.btnClosePublishModal) {
      this.btnClosePublishModal.addEventListener('click', () => this.closePublishModal());
    }
    if (this.btnDonePublishModal) {
      this.btnDonePublishModal.addEventListener('click', () => this.closePublishModal());
    }
    if (this.btnCancelPublishJob) {
      this.btnCancelPublishJob.addEventListener('click', () => this.cancelPublishSync());
    }

    // Scope preset buttons (App Only, App+Data, All)
    const btnScopeApp = document.getElementById('btn-scope-app');
    const btnScopeAppData = document.getElementById('btn-scope-appdata');
    const btnScopeAll = document.getElementById('btn-scope-all');
    if (btnScopeApp) {
      btnScopeApp.addEventListener('click', () => {
        if (this.publishIncApp) this.publishIncApp.checked = true;
        if (this.publishIncData) this.publishIncData.checked = false;
        if (this.publishIncMedia) this.publishIncMedia.checked = false;
        this._updatePublishSanityNotice();
        this._savePublishConfig();
        this.showToast('Scope set to: Application Only (HTML, CSS, JS)');
      });
    }
    if (btnScopeAppData) {
      btnScopeAppData.addEventListener('click', () => {
        if (this.publishIncApp) this.publishIncApp.checked = true;
        if (this.publishIncData) this.publishIncData.checked = true;
        if (this.publishIncMedia) this.publishIncMedia.checked = false;
        this._updatePublishSanityNotice();
        this._savePublishConfig();
        this.showToast('Scope set to: App + Data & Configuration');
      });
    }
    if (btnScopeAll) {
      btnScopeAll.addEventListener('click', () => {
        if (this.publishIncApp) this.publishIncApp.checked = true;
        if (this.publishIncData) this.publishIncData.checked = true;
        if (this.publishIncMedia) this.publishIncMedia.checked = true;
        this._updatePublishSanityNotice();
        this._savePublishConfig();
        this.showToast('Scope set to: Full Archive (All Files)');
      });
    }
    
    // Auto-save SFTP & Publish inputs to localStorage & update real-time sanity notice
    const pubInputs = [
      this.publishProtocol, this.publishSftpHost, this.publishSftpPort, this.publishRemotePath,
      this.publishSftpUser, this.publishSftpPassword, this.publishSftpKey, this.publishPublicUrl,
      this.publishModeIncremental, this.publishModeReplace,
      this.publishMirrorNo, this.publishMirrorYes,
      this.publishIncApp, this.publishIncData, this.publishIncMedia,
      this.publishRemoveHidden,
      this.publishOptDryRun,
      this.publishEnablePassword, this.publishPassword, this.publishPasswordHint
    ];
    pubInputs.forEach(input => {
      if (input) {
        input.addEventListener('change', () => {
          this._updatePublishSanityNotice();
          this._savePublishConfig();
        });
        input.addEventListener('input', () => {
          this._updatePublishSanityNotice();
          this._savePublishConfig();
        });
      }
    });

    if (this.publishEnablePassword) {
      this.publishEnablePassword.addEventListener('change', () => {
        if (this.publishPasswordFieldsContainer) {
          this.publishPasswordFieldsContainer.classList.toggle('hidden', !this.publishEnablePassword.checked);
        }
        this._setDirtyState();
        this._savePublishConfig();
      });
    }

    if (this.btnTogglePublishPassword && this.publishPassword) {
      this.btnTogglePublishPassword.addEventListener('click', () => {
        const isPwd = this.publishPassword.type === 'password';
        this.publishPassword.type = isPwd ? 'text' : 'password';
        this.btnTogglePublishPassword.textContent = isPwd ? '🔒' : '👁️';
        this.btnTogglePublishPassword.title = isPwd ? 'Hide Password' : 'Show Password';
      });
    }

    if (this.publishProtocol) {
      this.publishProtocol.addEventListener('change', () => {
        const proto = this.publishProtocol.value;
        if (this.publishSftpPort) {
          if (proto === 'ftp' || proto === 'ftps') {
            if (this.publishSftpPort.value === '22' || !this.publishSftpPort.value) {
              this.publishSftpPort.value = '21';
            }
          } else if (proto === 'sftp') {
            if (this.publishSftpPort.value === '21' || !this.publishSftpPort.value) {
              this.publishSftpPort.value = '22';
            }
          }
        }
      });
    }

    const launchHandler = () => {
      const slug = this.currentArchive && (this.currentArchive.siteSlug || this.currentArchive.archiveSlug || this.currentArchive.slug);
      if (slug) {
        window.open(`sites/${slug}/index.html`, '_blank');
      }
    };

    if (this.btnEditorLaunch) {
      this.btnEditorLaunch.addEventListener('click', launchHandler);
    }

    const btnLaunchPublish = document.getElementById('btn-editor-launch-publish');
    if (btnLaunchPublish) {
      btnLaunchPublish.addEventListener('click', launchHandler);
    }

    if (this.editorSiteName) {
      this.editorSiteName.addEventListener('input', (e) => {
        if (this.currentArchive) {
          this.currentArchive.siteName = e.target.value;
          this._setDirtyState();
        }
      });
    }

    if (this.editorArchiveTitle) {
      this.editorArchiveTitle.addEventListener('input', (e) => {
        if (this.currentArchive) {
          this.currentArchive.archiveTitle = e.target.value;
          this._setDirtyState();
        }
      });
    }

    ['de', 'en', 'fr', 'es'].forEach(l => {
      const el = document.getElementById(`editor-archive-desc-${l}`);
      if (el) {
        el.addEventListener('input', (e) => {
          if (this.currentArchive) {
            if (typeof this.currentArchive.archiveDescription !== 'object' || this.currentArchive.archiveDescription === null) {
              this.currentArchive.archiveDescription = {};
            }
            this.currentArchive.archiveDescription[l] = e.target.value;
            this._setDirtyState();
          }
        });
      }
    });

    if (this.editorArchiveDesc) {
      this.editorArchiveDesc.addEventListener('input', (e) => {
        if (this.currentArchive) {
          this.currentArchive.archiveDescription = e.target.value;
          this._setDirtyState();
        }
      });
    }

    if (this.editorShowMissingAudio) {
      this.editorShowMissingAudio.addEventListener('change', () => {
        if (this.currentArchive) {
          this.currentArchive.showMissingAudioIndicator = this.editorShowMissingAudio.checked;
          this._setDirtyState();
        }
      });
    }

    document.querySelectorAll('input[name="editor-theme-style"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        if (this.currentArchive) {
          this.currentArchive.theme = e.target.value;
          this._setDirtyState();
        }
      });
    });

    document.querySelectorAll('.theme-style-option').forEach(opt => {
      opt.addEventListener('click', () => {
        const radio = opt.querySelector('input[name="editor-theme-style"]');
        if (radio) {
          radio.checked = true;
          if (this.currentArchive) {
            this.currentArchive.theme = radio.value;
            this._setDirtyState();
          }
        }
      });
    });

    document.querySelectorAll('input[name="editor-color-scheme"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        if (this.currentArchive) {
          this.currentArchive.colorScheme = e.target.value;
          this._setDirtyState();
        }
      });
    });

    document.querySelectorAll('.color-scheme-option').forEach(opt => {
      opt.addEventListener('click', () => {
        const radio = opt.querySelector('input[name="editor-color-scheme"]');
        if (radio) {
          radio.checked = true;
          if (this.currentArchive) {
            this.currentArchive.colorScheme = radio.value;
            this._setDirtyState();
          }
        }
      });
    });

    // Start Page - Featured Talk Mode binding (handpicked, random, none)
    document.querySelectorAll('input[name="editor-start-featured-mode"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const mode = radio.value; // 'handpicked' | 'random' | 'none'
        const isHandpicked = (mode === 'handpicked');
        const isRandom = (mode === 'random');
        const isShow = (mode !== 'none');

        if (this.editorFeaturedPickerGroup) {
          this.editorFeaturedPickerGroup.classList.toggle('hidden', !isHandpicked);
        }
        if (this.editorFeaturedTextGroup) {
          this.editorFeaturedTextGroup.classList.toggle('hidden', !isShow);
        }

        if (this.currentArchive) {
          if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
          this.currentArchive.startPage.featuredMode = mode;
          this.currentArchive.startPage.showFeatured = isShow;

          if (isHandpicked) {
            // Auto-select talk if none selected
            if (!this.currentArchive.startPage.featuredTalkId && this.editorStartFeaturedSelect && this.editorStartFeaturedSelect.options.length > 1) {
              this.editorStartFeaturedSelect.selectedIndex = 1;
              const autoTalkId = this.editorStartFeaturedSelect.value;
              this.currentArchive.startPage.featuredTalkId = autoTalkId;
              (this.currentArchive.events || []).forEach(ev => {
                (ev.talks || []).forEach(t => t.featured = (t.id === autoTalkId));
              });
              document.querySelectorAll('.talk-featured-radio').forEach(r => {
                r.checked = (r.value === autoTalkId);
              });
            }
          } else {
            // For 'random' or 'none', clear explicit featured talk ID from archive objects
            (this.currentArchive.events || []).forEach(ev => {
              (ev.talks || []).forEach(t => t.featured = false);
            });
            this.currentArchive.startPage.featuredTalkId = null;
            document.querySelectorAll('.talk-featured-radio').forEach(r => r.checked = false);
            if (this.editorStartFeaturedSelect) this.editorStartFeaturedSelect.value = '';
          }
        }
        this._updateFilterCounts();
        this._setDirtyState();
      });
    });

    // Start Page - Multilingual Featured Talk Custom Title & Text binding
    ['de', 'en', 'fr', 'es'].forEach(l => {
      const titleEl = document.getElementById(`editor-featured-title-${l}`);
      if (titleEl) {
        const onFeaturedTitleChange = () => {
          if (this.currentArchive) {
            if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
            if (typeof this.currentArchive.startPage.featuredTitle !== 'object' || this.currentArchive.startPage.featuredTitle === null) {
              this.currentArchive.startPage.featuredTitle = {};
            }
            this.currentArchive.startPage.featuredTitle[l] = titleEl.value.trim();
          }
          this._setDirtyState();
        };
        titleEl.addEventListener('input', onFeaturedTitleChange);
        titleEl.addEventListener('change', onFeaturedTitleChange);
      }

      const textEl = document.getElementById(`editor-featured-text-${l}`);
      if (textEl) {
        const onFeaturedTextChange = () => {
          if (this.currentArchive) {
            if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
            if (typeof this.currentArchive.startPage.featuredText !== 'object' || this.currentArchive.startPage.featuredText === null) {
              this.currentArchive.startPage.featuredText = {};
            }
            this.currentArchive.startPage.featuredText[l] = textEl.value.trim();
          }
          this._setDirtyState();
        };
        textEl.addEventListener('input', onFeaturedTextChange);
        textEl.addEventListener('change', onFeaturedTextChange);
      }
    });

    // Start Page - Featured Talk Select dropdown binding
    if (this.editorStartFeaturedSelect) {
      this.editorStartFeaturedSelect.addEventListener('change', (e) => {
        const talkId = e.target.value;
        if (this.currentArchive) {
          if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
          this.currentArchive.startPage.featuredTalkId = talkId || null;
          this.currentArchive.startPage.featuredMode = talkId ? 'handpicked' : 'none';
          (this.currentArchive.events || []).forEach(ev => {
            (ev.talks || []).forEach(t => {
              t.featured = (t.id === talkId);
            });
          });
          document.querySelectorAll('.talk-featured-radio').forEach(r => {
            r.checked = (r.value === talkId);
          });
        }
        this._updateFilterCounts();
        this._setDirtyState();
      });
    }

    // Start Page - Talks Selection Mode binding
    document.querySelectorAll('input[name="editor-start-talks-mode"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (this.currentArchive) {
          if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
          this.currentArchive.startPage.talksMode = radio.value;
          this.currentArchive.startPage.showTalks = (radio.value !== 'none');
        }
        this._setDirtyState();
      });
    });

    // Start Page Order binding
    document.querySelectorAll('input[name="editor-start-page-order"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (this.currentArchive) {
          if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
          this.currentArchive.startPage.order = radio.value;
          this.currentArchive.startPageOrder = radio.value;
        }
        this._setDirtyState();
      });
    });

    const clusterCheck = document.getElementById('editor-start-cluster-by-event');
    if (clusterCheck) {
      clusterCheck.addEventListener('change', () => {
        if (this.currentArchive) {
          if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
          this.currentArchive.startPage.clusterByEvent = clusterCheck.checked;
          this.currentArchive.clusterByEvent = clusterCheck.checked;
        }
        this._setDirtyState();
      });
    }

    // Pagination Mode binding
    document.querySelectorAll('input[name="editor-enable-pagination"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (this.currentArchive) {
          this.currentArchive.enablePagination = (radio.value !== 'false');
        }
        this._setDirtyState();
      });
    });

    // Navigation Configuration Checkboxes binding
    document.querySelectorAll('.editor-nav-check').forEach(chk => {
      chk.addEventListener('change', () => {
        const checkedCount = document.querySelectorAll('.editor-nav-check:checked').length;
        if (checkedCount === 0) {
          chk.checked = true;
          this.showToast('At least one navigation link must remain enabled.');
          return;
        }
        if (this.currentArchive) {
          this.currentArchive.navigation = {
            talks: this.editorNavTalks ? this.editorNavTalks.checked : true,
            events: this.editorNavEvents ? this.editorNavEvents.checked : true,
            explore: this.editorNavExplore ? this.editorNavExplore.checked : true
          };
        }
        this._setDirtyState();
      });
    });

    // Partner Sites global settings bindings
    if (this.editorPartnersEnable) {
      this.editorPartnersEnable.addEventListener('change', () => {
        if (this.currentArchive) {
          if (!this.currentArchive.partners) {
            this.currentArchive.partners = { enabled: true, showInNav: true, showInHeaderDropdown: false, openInNewTab: true, items: [] };
          }
          this.currentArchive.partners.enabled = this.editorPartnersEnable.checked;
          this._setDirtyState();
        }
      });
    }

    if (this.editorPartnersShowNav) {
      this.editorPartnersShowNav.addEventListener('change', () => {
        if (this.currentArchive) {
          if (!this.currentArchive.partners) {
            this.currentArchive.partners = { enabled: true, showInNav: true, showInHeaderDropdown: false, openInNewTab: true, items: [] };
          }
          this.currentArchive.partners.showInNav = this.editorPartnersShowNav.checked;
          this._setDirtyState();
        }
      });
    }

    if (this.editorPartnersShowDropdown) {
      this.editorPartnersShowDropdown.addEventListener('change', () => {
        if (this.currentArchive) {
          if (!this.currentArchive.partners) {
            this.currentArchive.partners = { enabled: true, showInNav: true, showInHeaderDropdown: false, openInNewTab: true, items: [] };
          }
          this.currentArchive.partners.showInHeaderDropdown = this.editorPartnersShowDropdown.checked;
          this._setDirtyState();
        }
      });
    }

    if (this.editorPartnersOpenNewTab) {
      this.editorPartnersOpenNewTab.addEventListener('change', () => {
        if (this.currentArchive) {
          if (!this.currentArchive.partners) {
            this.currentArchive.partners = { enabled: true, showInNav: true, showInHeaderDropdown: false, openInNewTab: true, items: [] };
          }
          this.currentArchive.partners.openInNewTab = this.editorPartnersOpenNewTab.checked;
          this._setDirtyState();
        }
      });
    }

    if (this.btnAddPartnerSite) {
      this.btnAddPartnerSite.addEventListener('click', () => {
        this._addPartnerSiteItem();
      });
    }

    // Search Engine Visibility binding
    document.querySelectorAll('input[name="editor-hide-search-engines"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (this.currentArchive) {
          this.currentArchive.hideFromSearchEngines = (radio.value === 'true');
        }
        this._setDirtyState();
      });
    });

    // Content Protection binding
    document.querySelectorAll('input[name="editor-content-protection"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const isEnabled = radio.value === 'true';
        const optPanel = document.getElementById('content-protection-options');
        if (optPanel) optPanel.classList.toggle('hidden', !isEnabled);
        this._setDirtyState();
      });
    });

    ['cp-opt-canvas', 'cp-opt-blob', 'cp-opt-contextmenu', 'cp-opt-watermark'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => this._setDirtyState());
        el.addEventListener('change', () => this._setDirtyState());
      }
    });

    // Language settings bindings
    document.querySelectorAll('.editor-lang-check').forEach(cb => {
      cb.addEventListener('change', () => {
        const checkedBoxes = document.querySelectorAll('.editor-lang-check:checked');
        if (checkedBoxes.length === 0) {
          cb.checked = true;
          alert('At least one language must remain enabled.');
          return;
        }

        // If the unchecked language was selected as default, shift default to an enabled language
        const defaultRadio = document.querySelector('input[name="editor-default-lang"]:checked');
        if (!cb.checked && defaultRadio && defaultRadio.value === cb.value) {
          const firstChecked = checkedBoxes[0];
          if (firstChecked) {
            const newDefRadio = document.querySelector(`input[name="editor-default-lang"][value="${firstChecked.value}"]`);
            if (newDefRadio) newDefRadio.checked = true;
          }
        }
        this._setDirtyState();
      });
    });

    document.querySelectorAll('input[name="editor-default-lang"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        const langCode = e.target.value;
        const correspondingCheck = document.querySelector(`.editor-lang-check[value="${langCode}"]`);
        if (correspondingCheck && !correspondingCheck.checked) {
          correspondingCheck.checked = true;
        }
        this._setDirtyState();
      });
    });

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

    // Pages Settings Tab Listeners
    document.querySelectorAll('.page-lang-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.getAttribute('data-page');
        const lang = btn.getAttribute('data-lang');

        document.querySelectorAll(`.page-lang-tab-btn[data-page="${page}"]`).forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        ['de', 'en', 'fr', 'es'].forEach(l => {
          const textarea = document.getElementById(`editor-${page}-text-${l}`)
            || document.getElementById(`editor-${page}-${l}`)
            || document.getElementById(`editor-archive-${page}-${l}`)
            || document.getElementById(`editor-archive-desc-${l}`)
            || document.getElementById(`editor-featured-text-${l}`)
            || document.getElementById(`editor-featured-title-${l}`);
          if (textarea) {
            textarea.classList.toggle('hidden', l !== lang);
          }
        });

        if (page === 'contact') {
          document.querySelectorAll('.contact-lang-pane').forEach(p => p.classList.add('hidden'));
          const targetPane = document.getElementById(`contact-lang-pane-${lang}`);
          if (targetPane) targetPane.classList.remove('hidden');
        }
      });
    });

    // Page Toggles
    ['impressum', 'privacy', 'about', 'contact'].forEach(page => {
      const toggle = document.getElementById(`editor-page-enable-${page}`);
      if (toggle) {
        toggle.addEventListener('change', () => {
          this._setDirtyState();
        });
      }
    });

    // Contact Form Backend & Field Settings Listeners
    ['endpoint', 'method', 'headers'].forEach(f => {
      const input = document.getElementById(`editor-contact-${f}`);
      if (input) {
        input.addEventListener('input', () => {
          this._setDirtyState();
        });
      }
    });

    ['name', 'email', 'phone', 'topic', 'subject', 'message'].forEach(f => {
      const elEnable = document.getElementById(`contact-field-${f}-enable`);
      const elReq = document.getElementById(`contact-field-${f}-required`);
      if (elEnable) elEnable.addEventListener('change', () => this._setDirtyState());
      if (elReq) elReq.addEventListener('change', () => this._setDirtyState());
    });

    ['title', 'desc', 'btn', 'topics', 'succ-title', 'succ-msg', 'reset-btn', 'err-msg'].forEach(f => {
      ['de', 'en', 'fr', 'es'].forEach(l => {
        const input = document.getElementById(`editor-contact-${f}-${l}`);
        if (input) {
          input.addEventListener('input', () => {
            this._setDirtyState();
          });
        }
      });
    });

    // Impressum Contact Inputs
    ['name', 'org', 'address', 'email', 'phone', 'web'].forEach(f => {
      const input = document.getElementById(`editor-impressum-${f}`);
      if (input) {
        input.addEventListener('input', () => {
          this._setDirtyState();
        });
      }
    });

    // Page Textareas
    ['impressum', 'privacy', 'about'].forEach(page => {
      ['de', 'en', 'fr', 'es'].forEach(l => {
        const ta = document.getElementById(`editor-${page}-text-${l}`);
        if (ta) {
          ta.addEventListener('input', () => {
            this._setDirtyState();
          });
        }
      });
    });

    // Impressum Generator Button
    const btnGenImp = document.getElementById('btn-generate-impressum');
    if (btnGenImp) {
      btnGenImp.addEventListener('click', () => {
        const contact = {
          name: (document.getElementById('editor-impressum-name') || {}).value || '',
          organization: (document.getElementById('editor-impressum-org') || {}).value || '',
          address: (document.getElementById('editor-impressum-address') || {}).value || '',
          email: (document.getElementById('editor-impressum-email') || {}).value || '',
          phone: (document.getElementById('editor-impressum-phone') || {}).value || '',
          website: (document.getElementById('editor-impressum-web') || {}).value || ''
        };
        const texts = this._generateImpressumTexts(contact);
        ['de', 'en', 'fr', 'es'].forEach(l => {
          const el = document.getElementById(`editor-impressum-text-${l}`);
          if (el) el.value = texts[l] || '';
        });
        this._setDirtyState();
        this.showToast('Generated compliant Impressum texts in 4 languages!');
      });
    }

    // Privacy Policy Generator Button
    const btnGenPriv = document.getElementById('btn-generate-privacy');
    if (btnGenPriv) {
      btnGenPriv.addEventListener('click', () => {
        const siteName = (this.editorSiteName ? this.editorSiteName.value.trim() : '') || (this.currentArchive ? (this.currentArchive.siteName || this.currentArchive.archiveSlug) : 'PechaKucha Archive');
        const contact = {
          name: (document.getElementById('editor-impressum-name') || {}).value || '',
          email: (document.getElementById('editor-impressum-email') || {}).value || ''
        };
        const texts = this._generatePrivacyTexts(siteName, contact);
        ['de', 'en', 'fr', 'es'].forEach(l => {
          const el = document.getElementById(`editor-privacy-text-${l}`);
          if (el) el.value = texts[l] || '';
        });
        this._setDirtyState();
        this.showToast('Generated compliant Data Protection statements in 4 languages!');
      });
    }

    // Contact Form Defaults Generator Button
    const btnGenContact = document.getElementById('btn-generate-contact');
    if (btnGenContact) {
      btnGenContact.addEventListener('click', () => {
        const defaultTexts = this._generateDefaultContactTexts();
        ['de', 'en', 'fr', 'es'].forEach(l => {
          const def = defaultTexts[l] || {};
          if (document.getElementById(`editor-contact-title-${l}`)) document.getElementById(`editor-contact-title-${l}`).value = def.title || '';
          if (document.getElementById(`editor-contact-desc-${l}`)) document.getElementById(`editor-contact-desc-${l}`).value = def.description || '';
          if (document.getElementById(`editor-contact-btn-${l}`)) document.getElementById(`editor-contact-btn-${l}`).value = def.submitButton || '';
          if (document.getElementById(`editor-contact-topics-${l}`)) document.getElementById(`editor-contact-topics-${l}`).value = (def.topics || []).join('\n');
          if (document.getElementById(`editor-contact-succ-title-${l}`)) document.getElementById(`editor-contact-succ-title-${l}`).value = def.successTitle || '';
          if (document.getElementById(`editor-contact-succ-msg-${l}`)) document.getElementById(`editor-contact-succ-msg-${l}`).value = def.successMessage || '';
          if (document.getElementById(`editor-contact-reset-btn-${l}`)) document.getElementById(`editor-contact-reset-btn-${l}`).value = def.resetButton || '';
          if (document.getElementById(`editor-contact-err-msg-${l}`)) document.getElementById(`editor-contact-err-msg-${l}`).value = def.errorMessage || '';
        });
        if (document.getElementById('editor-contact-headers')) {
          document.getElementById('editor-contact-headers').value = '{\n  "Content-Type": "application/json",\n  "Accept": "application/json"\n}';
        }
        this._setDirtyState();
        this.showToast('Reset Contact Form texts to standard defaults in 4 languages!');
      });
    }

    // Contact Form Auto-Translate / Fill Missing Languages Button
    const btnTranslateContact = document.getElementById('btn-translate-contact-langs');
    if (btnTranslateContact) {
      btnTranslateContact.addEventListener('click', async (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (this._isTranslatingContact) return;

        const activeTabBtn = document.querySelector('.page-lang-tab-btn.active[data-page="contact"]');
        const activeLang = activeTabBtn ? activeTabBtn.getAttribute('data-lang') : 'de';

        let srcLang = activeLang;
        const srcTitle = ((document.getElementById(`editor-contact-title-${srcLang}`) || {}).value || '').trim();
        const srcDesc = ((document.getElementById(`editor-contact-desc-${srcLang}`) || {}).value || '').trim();
        const srcBtn = ((document.getElementById(`editor-contact-btn-${srcLang}`) || {}).value || '').trim();
        const srcTopics = ((document.getElementById(`editor-contact-topics-${srcLang}`) || {}).value || '').trim();
        const srcSuccTitle = ((document.getElementById(`editor-contact-succ-title-${srcLang}`) || {}).value || '').trim();
        const srcSuccMsg = ((document.getElementById(`editor-contact-succ-msg-${srcLang}`) || {}).value || '').trim();
        const srcResetBtn = ((document.getElementById(`editor-contact-reset-btn-${srcLang}`) || {}).value || '').trim();
        const srcErrMsg = ((document.getElementById(`editor-contact-err-msg-${srcLang}`) || {}).value || '').trim();

        const labelSpan = btnTranslateContact.querySelector('span') || btnTranslateContact;
        const originalText = labelSpan.textContent;
        this._isTranslatingContact = true;
        labelSpan.textContent = '⏳ Translating / Populating...';

        try {
          const targetLangs = ['de', 'en', 'fr', 'es'];
          
          const [transTitle, transDesc, transBtn, transTopics, transSuccTitle, transSuccMsg, transResetBtn, transErrMsg] = await Promise.all([
            srcTitle ? this._autoTranslateText(srcTitle, srcLang, targetLangs) : Promise.resolve({}),
            srcDesc ? this._autoTranslateText(srcDesc, srcLang, targetLangs) : Promise.resolve({}),
            srcBtn ? this._autoTranslateText(srcBtn, srcLang, targetLangs) : Promise.resolve({}),
            srcTopics ? this._autoTranslateText(srcTopics, srcLang, targetLangs) : Promise.resolve({}),
            srcSuccTitle ? this._autoTranslateText(srcSuccTitle, srcLang, targetLangs) : Promise.resolve({}),
            srcSuccMsg ? this._autoTranslateText(srcSuccMsg, srcLang, targetLangs) : Promise.resolve({}),
            srcResetBtn ? this._autoTranslateText(srcResetBtn, srcLang, targetLangs) : Promise.resolve({}),
            srcErrMsg ? this._autoTranslateText(srcErrMsg, srcLang, targetLangs) : Promise.resolve({})
          ]);

          const defTexts = this._generateDefaultContactTexts();

          targetLangs.forEach(l => {
            if (l !== srcLang) {
              const elTitle = document.getElementById(`editor-contact-title-${l}`);
              if (elTitle && transTitle[l]) elTitle.value = transTitle[l];

              const elDesc = document.getElementById(`editor-contact-desc-${l}`);
              if (elDesc && transDesc[l]) elDesc.value = transDesc[l];

              const elBtn = document.getElementById(`editor-contact-btn-${l}`);
              if (elBtn && transBtn[l]) elBtn.value = transBtn[l];

              const elTopics = document.getElementById(`editor-contact-topics-${l}`);
              if (elTopics && transTopics[l]) elTopics.value = transTopics[l];

              const elSuccTitle = document.getElementById(`editor-contact-succ-title-${l}`);
              if (elSuccTitle && transSuccTitle[l]) elSuccTitle.value = transSuccTitle[l];

              const elSuccMsg = document.getElementById(`editor-contact-succ-msg-${l}`);
              if (elSuccMsg && transSuccMsg[l]) elSuccMsg.value = transSuccMsg[l];

              const elResetBtn = document.getElementById(`editor-contact-reset-btn-${l}`);
              if (elResetBtn && transResetBtn[l]) elResetBtn.value = transResetBtn[l];

              const elErrMsg = document.getElementById(`editor-contact-err-msg-${l}`);
              if (elErrMsg && transErrMsg[l]) elErrMsg.value = transErrMsg[l];
            }
          });

          this._setDirtyState();
          this.showToast('Auto-translated Contact Form texts into all languages!');
        } catch (err) {
          console.error('[AutoTranslate Contact] Error:', err);
          this.showToast('Could not auto-translate all fields, populated fallbacks.');
        } finally {
          this._isTranslatingContact = false;
          labelSpan.textContent = originalText;
        }
      });
    }

    // Site Description Auto-Translate / Fill Missing Languages Button
    const btnTranslateSiteDesc = document.getElementById('btn-translate-site-desc-langs');
    if (btnTranslateSiteDesc) {
      btnTranslateSiteDesc.addEventListener('click', async (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (this._isTranslatingSiteDesc) return;

        const activeTabBtn = document.querySelector('.page-lang-tab-btn.active[data-page="desc"]');
        let activeLang = activeTabBtn ? activeTabBtn.getAttribute('data-lang') : 'de';

        let srcLang = '';
        let srcText = '';

        const activeEl = document.getElementById(`editor-archive-desc-${activeLang}`);
        if (activeEl && activeEl.value.trim()) {
          srcLang = activeLang;
          srcText = activeEl.value.trim();
        } else {
          for (const l of ['de', 'en', 'fr', 'es']) {
            const el = document.getElementById(`editor-archive-desc-${l}`);
            if (el && el.value.trim()) {
              srcLang = l;
              srcText = el.value.trim();
              break;
            }
          }
        }

        const labelSpan = btnTranslateSiteDesc.querySelector('span') || btnTranslateSiteDesc;
        const originalText = labelSpan.textContent;
        this._isTranslatingSiteDesc = true;
        labelSpan.textContent = '⏳ Translating / Populating...';

        try {
          if (srcText) {
            const translations = await this._autoTranslateText(srcText, srcLang, ['de', 'en', 'fr', 'es']);
            for (const l of ['de', 'en', 'fr', 'es']) {
              const el = document.getElementById(`editor-archive-desc-${l}`);
              if (l === srcLang) {
                if (el) el.value = srcText;
              } else {
                const transVal = (translations && translations[l]) ? translations[l] : srcText;
                if (el) el.value = transVal;
              }
            }
            this._setDirtyState();
            this.showToast('Auto-translated Site Description into all languages!');
          } else {
            const defaultDescs = this._generateDefaultArchiveDescriptions();
            ['de', 'en', 'fr', 'es'].forEach(l => {
              const el = document.getElementById(`editor-archive-desc-${l}`);
              if (el) el.value = defaultDescs[l] || '';
            });
            this._setDirtyState();
            this.showToast('Populated Site Description templates in 4 languages!');
          }
        } catch (err) {
          console.error('Site description translation error:', err);
        } finally {
          this._isTranslatingSiteDesc = false;
          labelSpan.textContent = originalText;
        }
      });
    }

    // About Page Auto-Translate / Fill Missing Languages Button
    const btnCopyAbout = document.getElementById('btn-copy-about-langs');
    if (btnCopyAbout) {
      btnCopyAbout.addEventListener('click', async (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (this._isTranslatingAbout) return;

        const activeTabBtn = document.querySelector('.page-lang-tab-btn.active[data-page="about"]');
        let activeLang = activeTabBtn ? activeTabBtn.getAttribute('data-lang') : 'de';

        let srcLang = '';
        let srcText = '';

        const activeEl = document.getElementById(`editor-about-text-${activeLang}`);
        if (activeEl && activeEl.value.trim()) {
          srcLang = activeLang;
          srcText = activeEl.value.trim();
        } else {
          for (const l of ['de', 'en', 'fr', 'es']) {
            const el = document.getElementById(`editor-about-text-${l}`);
            if (el && el.value.trim()) {
              srcLang = l;
              srcText = el.value.trim();
              break;
            }
          }
        }

        const labelSpan = btnCopyAbout.querySelector('span') || btnCopyAbout;
        const originalText = labelSpan.textContent;
        this._isTranslatingAbout = true;
        labelSpan.textContent = '⏳ Translating / Populating...';

        try {
          if (srcText) {
            const translations = await this._autoTranslateText(srcText, srcLang, ['de', 'en', 'fr', 'es']);
            for (const l of ['de', 'en', 'fr', 'es']) {
              const el = document.getElementById(`editor-about-text-${l}`);
              if (l === srcLang) {
                if (el) el.value = srcText;
              } else {
                const transVal = (translations && translations[l]) ? translations[l] : srcText;
                if (el) el.value = transVal;
              }
            }
            this._setDirtyState();
            this.showToast('Auto-translated About text into all languages!');
          } else {
            const siteName = (this.editorSiteName ? this.editorSiteName.value.trim() : '') || (this.currentArchive ? (this.currentArchive.siteName || this.currentArchive.archiveSlug) : 'PechaKucha Archive');
            const texts = this._generateAboutTexts(siteName);
            ['de', 'en', 'fr', 'es'].forEach(l => {
              const el = document.getElementById(`editor-about-text-${l}`);
              if (el) el.value = texts[l] || '';
            });
            this._setDirtyState();
            this.showToast('Populated About page text templates!');
          }
        } catch (err) {
          console.error('About translation error:', err);
        } finally {
          this._isTranslatingAbout = false;
          labelSpan.textContent = originalText;
        }
      });
    }

    // Featured Talk Title Auto-Translate / Fill Missing Languages Button
    const btnTranslateFeaturedTitle = document.getElementById('btn-translate-featured-title-langs');
    if (btnTranslateFeaturedTitle) {
      btnTranslateFeaturedTitle.addEventListener('click', async (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (this._isTranslatingFeaturedTitle) return;

        const activeTabBtn = document.querySelector('.page-lang-tab-btn.active[data-page="featured-title"]');
        let activeLang = activeTabBtn ? activeTabBtn.getAttribute('data-lang') : 'en';

        let srcLang = '';
        let srcText = '';

        const activeEl = document.getElementById(`editor-featured-title-${activeLang}`);
        if (activeEl && activeEl.value.trim()) {
          srcLang = activeLang;
          srcText = activeEl.value.trim();
        } else {
          for (const l of ['en', 'de', 'fr', 'es']) {
            const el = document.getElementById(`editor-featured-title-${l}`);
            if (el && el.value.trim()) {
              srcLang = l;
              srcText = el.value.trim();
              break;
            }
          }
        }

        if (!srcText) {
          alert('Please enter a featured talk title / heading in at least one language first.');
          return;
        }

        const labelSpan = btnTranslateFeaturedTitle.querySelector('span') || btnTranslateFeaturedTitle;
        const originalText = labelSpan.textContent;
        this._isTranslatingFeaturedTitle = true;
        labelSpan.textContent = '⏳ Translating...';

        try {
          console.log(`[AutoTranslate Title] Translating from ${srcLang}: "${srcText}"`);
          const translations = await this._autoTranslateText(srcText, srcLang, ['de', 'en', 'fr', 'es']);
          console.log('[AutoTranslate Title] Received translations:', translations);

          if (!this.currentArchive) this.currentArchive = {};
          if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
          if (typeof this.currentArchive.startPage.featuredTitle !== 'object' || this.currentArchive.startPage.featuredTitle === null) {
            this.currentArchive.startPage.featuredTitle = {};
          }

          for (const l of ['de', 'en', 'fr', 'es']) {
            const el = document.getElementById(`editor-featured-title-${l}`);
            if (l === srcLang) {
              if (el) el.value = srcText;
              this.currentArchive.startPage.featuredTitle[l] = srcText;
            } else {
              const transVal = (translations && translations[l]) ? translations[l] : srcText;
              if (el) el.value = transVal;
              this.currentArchive.startPage.featuredTitle[l] = transVal;
            }
          }

          this._setDirtyState();
          this.showToast('Auto-translated featured talk title into all languages!');
        } catch (err) {
          console.error('[AutoTranslate Title] Error:', err);
          for (const l of ['de', 'en', 'fr', 'es']) {
            const el = document.getElementById(`editor-featured-title-${l}`);
            if (el && !el.value.trim()) el.value = srcText;
          }
          this._setDirtyState();
          this.showToast('Copied title text to missing languages!');
        } finally {
          this._isTranslatingFeaturedTitle = false;
          labelSpan.textContent = originalText;
        }
      });
    }

    // Featured Talk Tagline Auto-Translate / Fill Missing Languages Button
    const btnTranslateFeatured = document.getElementById('btn-translate-featured-text-langs') || document.getElementById('btn-copy-featured-text-langs');
    if (btnTranslateFeatured) {
      btnTranslateFeatured.addEventListener('click', async (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (this._isTranslatingFeatured) return;

        // 1. Check currently active language tab first
        const activeTabBtn = document.querySelector('.page-lang-tab-btn.active[data-page="featured"]')
          || document.querySelector('.page-lang-tab-btn.active[data-page="featured-text"]');
        let activeLang = activeTabBtn ? activeTabBtn.getAttribute('data-lang') : 'en';

        let srcLang = '';
        let srcText = '';

        const activeEl = document.getElementById(`editor-featured-text-${activeLang}`);
        if (activeEl && activeEl.value.trim()) {
          srcLang = activeLang;
          srcText = activeEl.value.trim();
        } else {
          for (const l of ['en', 'de', 'fr', 'es']) {
            const el = document.getElementById(`editor-featured-text-${l}`);
            if (el && el.value.trim()) {
              srcLang = l;
              srcText = el.value.trim();
              break;
            }
          }
        }

        if (!srcText) {
          alert('Please enter a tagline or note in at least one language first.');
          return;
        }

        const labelSpan = btnTranslateFeatured.querySelector('span') || btnTranslateFeatured;
        const originalText = labelSpan.textContent;
        this._isTranslatingFeatured = true;
        labelSpan.textContent = '⏳ Translating...';

        try {
          console.log(`[AutoTranslate] Translating from ${srcLang}: "${srcText}"`);
          const translations = await this._autoTranslateText(srcText, srcLang, ['de', 'en', 'fr', 'es']);
          console.log('[AutoTranslate] Received translations:', translations);

          if (!this.currentArchive) this.currentArchive = {};
          if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
          if (typeof this.currentArchive.startPage.featuredText !== 'object' || this.currentArchive.startPage.featuredText === null) {
            this.currentArchive.startPage.featuredText = {};
          }

          for (const l of ['de', 'en', 'fr', 'es']) {
            const el = document.getElementById(`editor-featured-text-${l}`);
            if (l === srcLang) {
              if (el) el.value = srcText;
              this.currentArchive.startPage.featuredText[l] = srcText;
            } else {
              const transVal = (translations && translations[l]) ? translations[l] : srcText;
              if (el) el.value = transVal;
              this.currentArchive.startPage.featuredText[l] = transVal;
            }
          }

          this._setDirtyState();
          this.showToast('Auto-translated tagline into all languages!');
        } catch (err) {
          console.error('[AutoTranslate] Error:', err);
          for (const l of ['de', 'en', 'fr', 'es']) {
            const el = document.getElementById(`editor-featured-text-${l}`);
            if (el && !el.value.trim()) el.value = srcText;
          }
          this._setDirtyState();
          this.showToast('Copied tagline text to missing languages!');
        } finally {
          this._isTranslatingFeatured = false;
          labelSpan.textContent = originalText;
        }
      });
    }
  }

  async init() {
    await this.loadArchivesList();
    try {
      if (typeof window !== 'undefined' && window.location && window.location.search) {
        const urlParams = new URLSearchParams(window.location.search);
        const editSlug = urlParams.get('edit') || urlParams.get('archive') || urlParams.get('slug');
        if (editSlug) {
          this.openEditor(editSlug);
        }
      }
    } catch (err) {
      console.warn('Could not parse editor URL params:', err);
    }
  }

  showArchivesList() {
    this.screenArchivesList.classList.remove('hidden');
    this.screenArchiveEditor.classList.add('hidden');
    this.currentArchive = null;
    this.loadArchivesList();
  }

  async loadArchivesList(showFeedback = false) {
    try {
      this.archivesGrid.innerHTML = `
        <div class="folder-card" style="grid-column: 1 / -1; text-align: center; padding: 40px;">
          <div style="font-size: 32px; margin-bottom: 12px;">⏳</div>
          <p style="color: var(--text-secondary);">Loading sites from server...</p>
        </div>
      `;

      const response = await fetch('/api/create-site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list-sites' })
      });
      const data = await response.json();
      const list = data && (data.sites || data.archives);

      if (data.success && Array.isArray(list)) {
        this.archivesList = list;
        this.updateHeaderStats();
        this.renderArchivesList();
        if (showFeedback) {
          const count = this.archivesList.length;
          this.showToast(`✓ Sites list refreshed (${count} site${count === 1 ? '' : 's'} loaded)`);
        }
      } else {
        throw new Error(data.error || 'Failed to fetch sites');
      }
    } catch (err) {
      console.error('Error fetching sites:', err);
      this.archivesGrid.innerHTML = `
        <div class="folder-card" style="grid-column: 1 / -1; text-align: center; padding: 40px;">
          <div style="font-size: 32px; margin-bottom: 12px;">⚠️</div>
          <p style="color: #ef4444; font-weight: 600; margin-bottom: 8px;">Error loading sites list</p>
          <p style="color: var(--text-secondary); font-size: 13px;">${this._escapeHtml(err.message)}</p>
          <button class="btn btn-secondary btn-sm" style="margin-top: 16px;" onclick="window.managerApp.loadArchivesList(true)">Try Again</button>
        </div>
      `;
      if (showFeedback) {
        this.showToast(`⚠️ Failed to refresh sites: ${err.message}`);
      }
    }
  }

  updateHeaderStats() {
    const totalArchives = this.archivesList.length;
    const totalEvents = this.archivesList.reduce((sum, a) => sum + (a.eventCount || 0), 0);
    const totalTalks = this.archivesList.reduce((sum, a) => sum + (a.talkCount || 0), 0);

    if (this.statTotalArchives) this.statTotalArchives.textContent = totalArchives;
    if (this.statTotalEvents) this.statTotalEvents.textContent = totalEvents;
    if (this.statTotalTalks) this.statTotalTalks.textContent = totalTalks;
  }

  renderArchivesList() {
    let filtered = this.archivesList;
    if (this.searchQuery) {
      filtered = filtered.filter(a => {
        const titleMatch = (a.title || '').toLowerCase().includes(this.searchQuery);
        const slugMatch = (a.slug || '').toLowerCase().includes(this.searchQuery);
        const eventMatch = (a.events || []).some(evId => evId.toLowerCase().includes(this.searchQuery));
        return titleMatch || slugMatch || eventMatch;
      });
    }

    if (this.archivesCountPill) {
      this.archivesCountPill.textContent = `${filtered.length} Site${filtered.length === 1 ? '' : 's'} Found`;
    }

    if (filtered.length === 0) {
      this.archivesGrid.innerHTML = '';
      this.emptyState.classList.remove('hidden');
      return;
    }

    this.emptyState.classList.add('hidden');
    this.archivesGrid.innerHTML = '';

    filtered.forEach(archive => {
      const card = document.createElement('div');
      card.className = 'archive-card';

      const eventsPills = (archive.events || []).map(ev => 
        `<span class="event-badge-pill">#${this._escapeHtml(ev)}</span>`
      ).join('');

      const isRetro = archive.theme === 'retro' || (archive.colorScheme && archive.colorScheme.startsWith('retro'));
      const themeLabel = isRetro ? '📺 Retro' : '✨ Standard';
      let schemeLabel = archive.colorScheme || 'red';
      if (schemeLabel.startsWith('retro-')) schemeLabel = schemeLabel.replace('retro-', '');
      if (schemeLabel === 'green') schemeLabel = 'emerald';
      const capitalizedScheme = schemeLabel.charAt(0).toUpperCase() + schemeLabel.slice(1);

      card.innerHTML = `
        <div>
          <div class="archive-card-header">
            <div>
              <h3 class="archive-card-title">${this._escapeHtml(archive.title || archive.slug)}</h3>
              <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px;">
                <span class="archive-card-slug">sites/${this._escapeHtml(archive.slug)}/</span>
                <span class="event-badge-pill" style="font-size: 10px; border-color: var(--border-medium);">${themeLabel} • ${capitalizedScheme}</span>
              </div>
            </div>
          </div>

          <div class="archive-card-stats">
            <div class="archive-stat-item">
              <span class="archive-stat-val">${archive.eventCount || 0}</span>
              <span class="archive-stat-lbl">Events</span>
            </div>
            <div class="archive-stat-item">
              <span class="archive-stat-val">${archive.talkCount || 0}</span>
              <span class="archive-stat-lbl">Talks</span>
            </div>
          </div>

          <div style="margin-bottom: 8px; font-size: 11px; color: var(--text-muted); text-transform: uppercase;">
            Contained Events:
          </div>
          <div class="archive-events-preview">
            ${eventsPills || '<span style="color: var(--text-muted); font-size: 12px;">No events</span>'}
          </div>
        </div>

        <div class="archive-card-actions">
          <button class="btn btn-primary btn-sm btn-launch" style="flex: 1;">
            <span>🚀 Launch ↗</span>
          </button>
          <button class="btn btn-secondary btn-sm btn-edit" style="flex: 1;">
            <span>✏️ Edit & Manage</span>
          </button>
          <button class="btn btn-ghost btn-sm btn-delete-archive" title="Delete Site from Disk" style="color: #f87171; border: 1px solid rgba(239, 68, 68, 0.25); padding: 6px 10px;">
            <span>🗑️</span>
          </button>
        </div>
      `;

      card.querySelector('.btn-launch').addEventListener('click', () => {
        window.open(`sites/${archive.slug}/index.html`, '_blank');
      });

      card.querySelector('.btn-edit').addEventListener('click', () => {
        this.openEditor(archive.slug);
      });

      card.querySelector('.btn-delete-archive').addEventListener('click', () => {
        this.deleteArchive(archive);
      });

      this.archivesGrid.appendChild(card);
    });
  }

  async deleteArchive(archive) {
    const archiveName = archive.title || archive.slug;
    const promptMsg = `Are you sure you want to permanently delete site "${archiveName}" (sites/${archive.slug}/)?\n\nThis will remove the site folder, media files, and standalone html bundle. This action cannot be undone.`;
    
    if (!confirm(promptMsg)) {
      return;
    }

    try {
      const response = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete-archive', slug: archive.slug })
      });

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'Failed to delete archive');
      }

      this.showToast(`Archive "${archiveName}" was deleted.`);
      await this.loadArchivesList();
    } catch (err) {
      console.error('Delete archive error:', err);
      alert(`Error deleting archive: ${err.message}`);
    }
  }

  async openEditor(slug) {
    try {
      this.screenArchivesList.classList.add('hidden');
      this.screenArchiveEditor.classList.remove('hidden');

      // Reset settings tabs to default first tab and ensure panel is expanded
      this.expandSettingsPanel();
      this.switchSettingsTab('tab-settings-identity');

      this.editorEventsContainer.innerHTML = `
        <div class="folder-card" style="text-align: center; padding: 40px;">
          <div style="font-size: 32px; margin-bottom: 12px;">⏳</div>
          <h3 style="color: var(--text-primary); margin-bottom: 8px;">Loading site details & inspecting media...</h3>
          <p style="color: var(--text-secondary); font-family: var(--font-mono); font-size: 13px;">sites/${this._escapeHtml(slug)}/data/archive.json</p>
        </div>
      `;

      const response = await fetch('/api/create-site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get-site-detail', slug: slug })
      });
      const result = await response.json();
      const siteObj = result.site || result.archive;

      if (!result.success || !siteObj) {
        throw new Error(result.error || 'Failed to load site details');
      }

      this.currentArchive = siteObj;
      this.talksFilter = 'all';
      this.talksSearchQuery = '';
      if (this.inputSearchTalks) this.inputSearchTalks.value = '';
      if (this.btnClearTalksSearch) this.btnClearTalksSearch.classList.add('hidden');
      document.querySelectorAll('.editor-filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-filter') === 'all');
      });
      this.renderEditor();
    } catch (err) {
      console.error('Error loading archive details:', err);
      alert(`Error loading archive: ${err.message}`);
      this.showArchivesList();
    }
  }

  setTalksFilter(filter) {
    this.talksFilter = filter || 'all';
    document.querySelectorAll('.editor-filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-filter') === this.talksFilter);
    });
    this.renderEditorTalks();
  }

  clearTalksSearch() {
    this.talksSearchQuery = '';
    if (this.inputSearchTalks) this.inputSearchTalks.value = '';
    if (this.btnClearTalksSearch) this.btnClearTalksSearch.classList.add('hidden');
    this.renderEditorTalks();
  }

  _matchesTalkSearch(talk, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return true;
    const speaker = (talk && typeof talk.speaker === 'string' ? talk.speaker : '').toLowerCase();
    const title = (talk && typeof talk.title === 'string' ? talk.title : '').toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    return tokens.every(tok => speaker.includes(tok) || title.includes(tok));
  }

  _populateFeaturedTalkDropdown(selectedId) {
    if (!this.editorStartFeaturedSelect) return;
    this.editorStartFeaturedSelect.innerHTML = '<option value="">-- Choose a talk to feature --</option>';

    if (!this.currentArchive || !this.currentArchive.events) return;

    this.currentArchive.events.forEach(ev => {
      const evLabel = ev.title || ev.id;
      (ev.talks || []).forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id;
        const spk = t.speaker ? t.speaker.trim() : 'Unknown';
        const ttl = t.title ? t.title.trim() : 'Untitled';
        opt.textContent = `${spk} - ${ttl} (${evLabel})`;
        if (selectedId && t.id === selectedId) {
          opt.selected = true;
        }
        this.editorStartFeaturedSelect.appendChild(opt);
      });
    });

    if (selectedId) {
      this.editorStartFeaturedSelect.value = selectedId;
    }
  }

  renderEditor() {
    if (!this.currentArchive) return;

    const arc = this.currentArchive;
    const events = arc.events || [];

    // Set Header
    if (this.editorSiteName) {
      this.editorSiteName.value = arc.siteName || arc.archiveTitle || arc.archiveSlug;
    }
    if (this.editorArchiveTitle) {
      this.editorArchiveTitle.value = arc.archiveTitle || 'PechaKucha Presentation Archive';
    }
    
    const descRaw = arc.archiveDescription;
    const defaultDescs = this._generateDefaultArchiveDescriptions();
    const descObj = (descRaw && typeof descRaw === 'object')
      ? descRaw
      : (typeof descRaw === 'string' && descRaw.trim()
        ? { de: descRaw, en: descRaw, fr: descRaw, es: descRaw }
        : defaultDescs);

    ['de', 'en', 'fr', 'es'].forEach(l => {
      const el = document.getElementById(`editor-archive-desc-${l}`);
      if (el) el.value = descObj[l] || defaultDescs[l] || '';
    });
    if (this.editorArchiveDesc) {
      this.editorArchiveDesc.value = descObj['de'] || descObj['en'] || defaultDescs['en'] || '';
    }

    if (this.editorShowMissingAudio) {
      this.editorShowMissingAudio.checked = (arc.showMissingAudioIndicator !== false);
    }
    
    // Set Theme & Color Scheme
    let themeStyle = arc.theme || (arc.colorScheme && arc.colorScheme.startsWith('retro') ? 'retro' : 'standard');
    let colorScheme = arc.colorScheme || 'red';
    if (colorScheme === 'retro-green' || colorScheme === 'retro-emerald') {
      themeStyle = 'retro';
      colorScheme = 'emerald';
    } else if (colorScheme === 'retro-amber') {
      themeStyle = 'retro';
      colorScheme = 'amber';
    } else if (colorScheme.startsWith('retro-')) {
      themeStyle = 'retro';
      colorScheme = colorScheme.replace('retro-', '');
    }

    const themeRadio = document.querySelector(`input[name="editor-theme-style"][value="${themeStyle}"]`);
    if (themeRadio) {
      themeRadio.checked = true;
    }
    const schemeRadio = document.querySelector(`input[name="editor-color-scheme"][value="${colorScheme}"]`);
    if (schemeRadio) {
      schemeRadio.checked = true;
    }
    const themeMode = arc.themeMode || arc.mode || 'dark';
    const themeModeSelect = document.getElementById('editor-theme-mode');
    if (themeModeSelect) {
      themeModeSelect.value = themeMode;
    }
    const themeModeRadio = document.querySelector(`input[name="editor-theme-mode"][value="${themeMode}"]`);
    if (themeModeRadio) {
      themeModeRadio.checked = true;
    }

    // Set Start Page Configuration
    const startPage = (typeof arc.startPage === 'object' && arc.startPage !== null)
      ? arc.startPage
      : {
          order: arc.startPageOrder || 'chronological',
          featuredMode: 'none',
          showFeatured: false,
          featuredTalkId: null,
          featuredText: '',
          showTalks: true,
          talksMode: 'all'
        };

    let foundFeaturedTalkId = startPage.featuredTalkId;
    (arc.events || []).forEach(ev => {
      (ev.talks || []).forEach(t => {
        if (t.featured === true) foundFeaturedTalkId = t.id;
      });
    });

    let featuredMode = startPage.featuredMode;
    if (!featuredMode) {
      if (startPage.showFeatured === true || !!foundFeaturedTalkId) {
        featuredMode = 'handpicked';
      } else {
        featuredMode = 'none';
      }
    }

    const featRadio = document.querySelector(`input[name="editor-start-featured-mode"][value="${featuredMode}"]`);
    if (featRadio) featRadio.checked = true;

    if (this.editorFeaturedPickerGroup) {
      this.editorFeaturedPickerGroup.classList.toggle('hidden', featuredMode !== 'handpicked');
    }
    if (this.editorFeaturedTextGroup) {
      this.editorFeaturedTextGroup.classList.toggle('hidden', featuredMode === 'none');
    }

    const featTitleObj = (startPage.featuredTitle && typeof startPage.featuredTitle === 'object')
      ? startPage.featuredTitle
      : (typeof startPage.featuredTitle === 'string' ? { de: startPage.featuredTitle, en: startPage.featuredTitle } : {});

    ['de', 'en', 'fr', 'es'].forEach(l => {
      const el = document.getElementById(`editor-featured-title-${l}`);
      if (el) el.value = featTitleObj[l] || '';
    });

    const featTextObj = (startPage.featuredText && typeof startPage.featuredText === 'object')
      ? startPage.featuredText
      : (typeof startPage.featuredText === 'string' ? { de: startPage.featuredText, en: startPage.featuredText } : {});

    ['de', 'en', 'fr', 'es'].forEach(l => {
      const el = document.getElementById(`editor-featured-text-${l}`);
      if (el) el.value = featTextObj[l] || '';
    });

    const talksMode = (startPage.showTalks === false) ? 'none' : (startPage.talksMode || 'all');
    const modeRadio = document.querySelector(`input[name="editor-start-talks-mode"][value="${talksMode}"]`);
    if (modeRadio) modeRadio.checked = true;

    const startOrder = startPage.order || arc.startPageOrder || 'chronological';
    const orderRadio = document.querySelector(`input[name="editor-start-page-order"][value="${startOrder}"]`);
    if (orderRadio) {
      orderRadio.checked = true;
    }

    const clusterCheck = document.getElementById('editor-start-cluster-by-event');
    if (clusterCheck) {
      clusterCheck.checked = (startPage.clusterByEvent !== false && arc.clusterByEvent !== false);
    }

    this._populateFeaturedTalkDropdown(foundFeaturedTalkId);

    // Set Pagination Mode
    const enablePag = (arc.enablePagination !== false).toString();
    const pagRadio = document.querySelector(`input[name="editor-enable-pagination"][value="${enablePag}"]`);
    if (pagRadio) {
      pagRadio.checked = true;
    }

    // Set Navigation Links
    const nav = (typeof arc.navigation === 'object' && arc.navigation !== null)
      ? arc.navigation
      : { talks: true, events: true, explore: true };
    if (this.editorNavTalks) this.editorNavTalks.checked = (nav.talks !== false);
    if (this.editorNavEvents) this.editorNavEvents.checked = (nav.events !== false);
    if (this.editorNavExplore) this.editorNavExplore.checked = (nav.explore !== false);

    // Set Search Engine Visibility
    const hideSearchEngines = (arc.hideFromSearchEngines === true).toString();
    const hideSearchRadio = document.querySelector(`input[name="editor-hide-search-engines"][value="${hideSearchEngines}"]`);
    if (hideSearchRadio) {
      hideSearchRadio.checked = true;
    }

    // Set Content Protection
    const cp = (typeof arc.contentProtection === "object" && arc.contentProtection !== null)
      ? arc.contentProtection
      : { enabled: (arc.contentProtection === true), canvasRendering: true, blobAudio: true, preventContextMenu: true, watermark: "" };
    
    const cpEnabled = (cp.enabled === true).toString();
    const cpRadio = document.querySelector(`input[name="editor-content-protection"][value="${cpEnabled}"]`);
    if (cpRadio) cpRadio.checked = true;

    const optPanel = document.getElementById('content-protection-options');
    if (optPanel) optPanel.classList.toggle('hidden', cp.enabled !== true);

    const cpCanvas = document.getElementById('cp-opt-canvas');
    if (cpCanvas) cpCanvas.checked = (cp.canvasRendering !== false);

    const cpBlob = document.getElementById('cp-opt-blob');
    if (cpBlob) cpBlob.checked = (cp.blobAudio !== false);

    const cpContext = document.getElementById('cp-opt-contextmenu');
    if (cpContext) cpContext.checked = (cp.preventContextMenu !== false);

    const cpWatermark = document.getElementById('cp-opt-watermark');
    if (cpWatermark) cpWatermark.value = cp.watermark || '';

    // Set Language Settings
    const languages = Array.isArray(arc.languages) && arc.languages.length > 0 ? arc.languages : ['en', 'de', 'fr', 'es'];
    document.querySelectorAll('.editor-lang-check').forEach(cb => {
      cb.checked = languages.includes(cb.value);
    });
    const defaultLang = arc.defaultLanguage || 'en';
    const defRadio = document.querySelector(`input[name="editor-default-lang"][value="${defaultLang}"]`);
    if (defRadio) {
      defRadio.checked = true;
    }

    // Set Pages Settings
    const pages = arc.pages || {};
    const impressum = pages.impressum || {};
    const privacy = pages.privacy || {};
    const about = pages.about || {};

    const enableImp = document.getElementById('editor-page-enable-impressum');
    if (enableImp) enableImp.checked = (impressum.enabled !== false);

    const impContact = impressum.contact || {};
    if (document.getElementById('editor-impressum-name')) document.getElementById('editor-impressum-name').value = impContact.name || '';
    if (document.getElementById('editor-impressum-org')) document.getElementById('editor-impressum-org').value = impContact.organization || '';
    if (document.getElementById('editor-impressum-address')) document.getElementById('editor-impressum-address').value = impContact.address || '';
    if (document.getElementById('editor-impressum-email')) document.getElementById('editor-impressum-email').value = impContact.email || '';
    if (document.getElementById('editor-impressum-phone')) document.getElementById('editor-impressum-phone').value = impContact.phone || '';
    if (document.getElementById('editor-impressum-web')) document.getElementById('editor-impressum-web').value = impContact.website || '';

    const defaultImpTexts = this._generateImpressumTexts(impContact);
    const impText = impressum.customText || {};
    ['de', 'en', 'fr', 'es'].forEach(l => {
      const el = document.getElementById(`editor-impressum-text-${l}`);
      if (el) el.value = (impText[l] && impText[l].trim()) ? impText[l] : (defaultImpTexts[l] || '');
    });

    const enablePriv = document.getElementById('editor-page-enable-privacy');
    if (enablePriv) enablePriv.checked = (privacy.enabled !== false);
    const defaultPrivTexts = this._generatePrivacyTexts(arc.siteName || arc.archiveTitle || arc.archiveSlug, impContact);
    const privText = privacy.customText || {};
    ['de', 'en', 'fr', 'es'].forEach(l => {
      const el = document.getElementById(`editor-privacy-text-${l}`);
      if (el) el.value = (privText[l] && privText[l].trim()) ? privText[l] : (defaultPrivTexts[l] || '');
    });

    const enableAbout = document.getElementById('editor-page-enable-about');
    if (enableAbout) enableAbout.checked = (about.enabled !== false);
    const defaultAboutTexts = this._generateAboutTexts(arc.siteName || arc.archiveTitle || arc.archiveSlug);
    const aboutText = about.customText || {};
    ['de', 'en', 'fr', 'es'].forEach(l => {
      const el = document.getElementById(`editor-about-text-${l}`);
      if (el) el.value = (aboutText[l] && aboutText[l].trim()) ? aboutText[l] : (defaultAboutTexts[l] || '');
    });

    // Set Contact Form Settings
    const contact = pages.contact || {};
    const enableContact = document.getElementById('editor-page-enable-contact');
    if (enableContact) enableContact.checked = (contact.enabled !== false);

    if (document.getElementById('editor-contact-endpoint')) {
      document.getElementById('editor-contact-endpoint').value = contact.endpoint || '';
    }
    if (document.getElementById('editor-contact-method')) {
      document.getElementById('editor-contact-method').value = contact.method || 'POST';
    }
    if (document.getElementById('editor-contact-headers')) {
      let hdrVal = contact.headers;
      if (typeof hdrVal === 'object' && hdrVal !== null) {
        hdrVal = JSON.stringify(hdrVal, null, 2);
      } else if (!hdrVal) {
        hdrVal = '{\n  "Content-Type": "application/json",\n  "Accept": "application/json"\n}';
      }
      document.getElementById('editor-contact-headers').value = hdrVal;
    }

    const contactFields = contact.fields || {};
    ['name', 'email', 'phone', 'topic', 'subject', 'message'].forEach(f => {
      const fCfg = contactFields[f] || {};
      const elEnable = document.getElementById(`contact-field-${f}-enable`);
      const elReq = document.getElementById(`contact-field-${f}-required`);
      if (elEnable) elEnable.checked = (fCfg.enabled !== false);
      if (elReq) elReq.checked = (fCfg.required !== false && (f !== 'phone' || fCfg.required === true));
    });

    const defaultContactTexts = this._generateDefaultContactTexts();
    const contactI18n = contact.i18n || {};

    ['de', 'en', 'fr', 'es'].forEach(l => {
      const def = defaultContactTexts[l] || {};
      const t = (contactI18n.title && contactI18n.title[l]) || (contact.title && contact.title[l]) || def.title;
      const d = (contactI18n.description && contactI18n.description[l]) || (contact.description && contact.description[l]) || def.description;
      const b = (contactI18n.submitButton && contactI18n.submitButton[l]) || (contact.submitButton && contact.submitButton[l]) || def.submitButton;
      
      let topList = (contactFields.topic && contactFields.topic.options && contactFields.topic.options[l]) || (contactI18n.topics && contactI18n.topics[l]) || def.topics;
      if (Array.isArray(topList)) topList = topList.join('\n');
      
      const st = (contactI18n.successTitle && contactI18n.successTitle[l]) || (contact.successTitle && contact.successTitle[l]) || def.successTitle;
      const sm = (contactI18n.successMessage && contactI18n.successMessage[l]) || (contact.successMessage && contact.successMessage[l]) || def.successMessage;
      const rb = (contactI18n.resetButton && contactI18n.resetButton[l]) || (contact.resetButton && contact.resetButton[l]) || def.resetButton;
      const em = (contactI18n.errorMessage && contactI18n.errorMessage[l]) || (contact.errorMessage && contact.errorMessage[l]) || def.errorMessage;

      if (document.getElementById(`editor-contact-title-${l}`)) document.getElementById(`editor-contact-title-${l}`).value = t || '';
      if (document.getElementById(`editor-contact-desc-${l}`)) document.getElementById(`editor-contact-desc-${l}`).value = d || '';
      if (document.getElementById(`editor-contact-btn-${l}`)) document.getElementById(`editor-contact-btn-${l}`).value = b || '';
      if (document.getElementById(`editor-contact-topics-${l}`)) document.getElementById(`editor-contact-topics-${l}`).value = topList || '';
      if (document.getElementById(`editor-contact-succ-title-${l}`)) document.getElementById(`editor-contact-succ-title-${l}`).value = st || '';
      if (document.getElementById(`editor-contact-succ-msg-${l}`)) document.getElementById(`editor-contact-succ-msg-${l}`).value = sm || '';
      if (document.getElementById(`editor-contact-reset-btn-${l}`)) document.getElementById(`editor-contact-reset-btn-${l}`).value = rb || '';
      if (document.getElementById(`editor-contact-err-msg-${l}`)) document.getElementById(`editor-contact-err-msg-${l}`).value = em || '';
    });

    // Reset all language selector tabs to active 'de' default
    ['desc', 'about', 'featured', 'featured-title', 'impressum', 'privacy', 'contact'].forEach(page => {
      document.querySelectorAll(`.page-lang-tab-btn[data-page="${page}"]`).forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-lang') === 'de');
      });
      ['de', 'en', 'fr', 'es'].forEach(l => {
        const textarea = document.getElementById(`editor-${page}-text-${l}`)
          || document.getElementById(`editor-${page}-${l}`)
          || document.getElementById(`editor-archive-${page}-${l}`)
          || document.getElementById(`editor-archive-desc-${l}`)
          || document.getElementById(`editor-featured-text-${l}`)
          || document.getElementById(`editor-featured-title-${l}`);
        if (textarea) {
          textarea.classList.toggle('hidden', l !== 'de');
        }
      });
    });

    document.querySelectorAll('.contact-lang-pane').forEach(p => p.classList.add('hidden'));
    const initContactPane = document.getElementById('contact-lang-pane-de');
    if (initContactPane) initContactPane.classList.remove('hidden');

    // Set Partner Sites Settings
    const partners = (typeof arc.partners === 'object' && arc.partners !== null)
      ? arc.partners
      : {
          enabled: true,
          showInNav: true,
          showInHeaderDropdown: false,
          openInNewTab: true,
          items: []
        };
    if (!Array.isArray(partners.items)) partners.items = [];
    arc.partners = partners;

    if (this.editorPartnersEnable) this.editorPartnersEnable.checked = (partners.enabled !== false);
    if (this.editorPartnersShowNav) this.editorPartnersShowNav.checked = (partners.showInNav !== false);
    if (this.editorPartnersShowDropdown) this.editorPartnersShowDropdown.checked = (partners.showInHeaderDropdown === true);
    if (this.editorPartnersOpenNewTab) this.editorPartnersOpenNewTab.checked = (partners.openInNewTab !== false);

    this._renderPartnerItemsList();

    const currentSlug = arc.siteSlug || arc.archiveSlug || arc.slug;
    this.editorSlugPath.textContent = `sites/${currentSlug}/`;
    this._loadPublishConfig(currentSlug);
    this._updateEditorStatsSummary();
    this.editorSaveStatus.innerHTML = `<span style="color: #10b981;">✓ All changes saved</span>`;

    if (this.editorStatsHeading) {
      this.editorStatsHeading.textContent = `Site: "${arc.siteName || arc.archiveTitle || currentSlug}"`;
    }

    this.renderEditorTalks();
  }

  _getVisibilityIconSvg(isVisible, size = 16) {
    if (isVisible) {
      return `
        <svg class="visibility-eye-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
      `;
    }
    return `
      <svg class="visibility-eye-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
        <line x1="1" y1="1" x2="23" y2="23"></line>
      </svg>
    `;
  }

  _isEventHidden(ev) {
    return Boolean(ev && (ev.hidden === true || ev.included === false));
  }

  _isTalkHidden(ev, talk) {
    return this._isEventHidden(ev) || Boolean(talk && (talk.hidden === true || talk.included === false));
  }

  _isTalkFeatured(talk, archive) {
    const arc = archive || this.currentArchive;
    return Boolean(
      (talk && talk.featured === true) ||
      (arc && arc.startPage && arc.startPage.featuredTalkId && talk && arc.startPage.featuredTalkId === talk.id)
    );
  }

  _isTalkStartPage(talk) {
    return Boolean(talk && (talk.selectedForStartPage === true || talk.startPageSelected === true));
  }

  _matchesTalkFilter(ev, talk, filter, archive) {
    const f = filter || 'all';
    if (f === 'all') return true;
    if (f === 'hidden') return this._isTalkHidden(ev, talk);
    if (f === 'visible') return !this._isTalkHidden(ev, talk);
    if (f === 'featured') return this._isTalkFeatured(talk, archive);
    if (f === 'start-page') return this._isTalkStartPage(talk);
    if (f === 'incomplete') return !talk.hasAudio || (talk.slideCount < 20);
    if (f === 'language-unknown') {
      const lang = (talk.language || '').trim().toLowerCase();
      return !lang || lang === 'unknown' || lang === 'unspecified';
    }
    if (f === 'language-inconclusive') {
      return talk.languageInconclusive === true || (typeof talk.languageConfidence === 'number' && talk.languageConfidence > 0 && talk.languageConfidence < 0.75);
    }
    return true;
  }

  _updateFilterCounts() {
    if (!this.currentArchive) return null;
    const arc = this.currentArchive;
    const events = arc.events || [];

    let totalTalksCount = 0;
    let totalVisibleCount = 0;
    let totalHiddenCount = 0;
    let totalFeaturedCount = 0;
    let totalStartPageCount = 0;
    let totalIncompleteCount = 0;
    let totalUnknownLangCount = 0;
    let totalInconclusiveCount = 0;

    events.forEach(ev => {
      (ev.talks || []).forEach(t => {
        totalTalksCount++;
        if (this._isTalkHidden(ev, t)) {
          totalHiddenCount++;
        } else {
          totalVisibleCount++;
        }
        if (this._isTalkFeatured(t, arc)) {
          totalFeaturedCount++;
        }
        if (this._isTalkStartPage(t)) {
          totalStartPageCount++;
        }
        if (!t.hasAudio || (t.slideCount < 20)) {
          totalIncompleteCount++;
        }
        const lang = (t.language || '').trim().toLowerCase();
        if (!lang || lang === 'unknown' || lang === 'unspecified') {
          totalUnknownLangCount++;
        }
        if (t.languageInconclusive === true || (typeof t.languageConfidence === 'number' && t.languageConfidence > 0 && t.languageConfidence < 0.75)) {
          totalInconclusiveCount++;
        }
      });
    });

    const setCount = (id, count) => {
      const el = document.getElementById(id);
      if (el) el.textContent = `(${count})`;
    };

    setCount('count-filter-all', totalTalksCount);
    setCount('count-filter-visible', totalVisibleCount);
    setCount('count-filter-hidden', totalHiddenCount);
    setCount('count-filter-featured', totalFeaturedCount);
    setCount('count-filter-start-page', totalStartPageCount);
    setCount('count-filter-incomplete', totalIncompleteCount);
    setCount('count-filter-lang-unknown', totalUnknownLangCount);
    setCount('count-filter-inconclusive', totalInconclusiveCount);

    const enrichmentLangSummary = document.getElementById('enrichment-lang-summary');
    if (enrichmentLangSummary) {
      const unkLabel = totalUnknownLangCount === 1 ? 'talk' : 'talks';
      enrichmentLangSummary.textContent = `${totalUnknownLangCount} ${unkLabel} with unknown language • ${totalInconclusiveCount} inconclusive`;
    }

    return {
      totalTalksCount,
      totalVisibleCount,
      totalHiddenCount,
      totalFeaturedCount,
      totalStartPageCount,
      totalIncompleteCount,
      totalUnknownLangCount,
      totalInconclusiveCount
    };
  }

  renderEditorTalks() {
    if (!this.currentArchive) return;

    const arc = this.currentArchive;
    const events = arc.events || [];
    const searchQuery = (this.talksSearchQuery || '').trim();
    const hasSearch = searchQuery.length > 0;

    // Calculate & render Global Filter Statistics
    const counts = this._updateFilterCounts();
    const totalTalksCount = counts ? counts.totalTalksCount : 0;

    if (this.editorTotalBadge) {
      this.editorTotalBadge.textContent = `${totalTalksCount} Talks in ${events.length} Events`;
    }

    this.editorEventsContainer.innerHTML = '';

    if (events.length === 0) {
      if (this.editorSearchMatchBadge) this.editorSearchMatchBadge.classList.add('hidden');
      this.editorEventsContainer.innerHTML = `
        <div class="empty-state">
          <p>No events found in this archive.</p>
        </div>
      `;
      return;
    }

    let renderedEventsCount = 0;
    let matchedTalksCount = 0;

    events.forEach((ev, evIdx) => {
      const isEventHidden = this._isEventHidden(ev);
      const totalTalks = (ev.talks || []).length;
      const visibleTalksCount = (ev.talks || []).filter(t => !this._isTalkHidden(ev, t)).length;
      const missingMediaTalks = (ev.talks || []).filter(t => !t.hasAudio || (t.slideCount < 20)).length;

      // Filter talks for this event based on active filter pill and search query
      let filteredTalksWithIndices = (ev.talks || []).map((talk, talkIdx) => ({ talk, talkIdx }));

      if (this.talksFilter !== 'all') {
        filteredTalksWithIndices = filteredTalksWithIndices.filter(({ talk }) =>
          this._matchesTalkFilter(ev, talk, this.talksFilter, arc)
        );
      }

      if (hasSearch) {
        filteredTalksWithIndices = filteredTalksWithIndices.filter(({ talk }) => this._matchesTalkSearch(talk, searchQuery));
      }

      // If filtering or searching is active and no talks in this event match, skip this event
      if ((this.talksFilter !== 'all' || hasSearch) && filteredTalksWithIndices.length === 0) {
        return;
      }

      renderedEventsCount++;
      matchedTalksCount += filteredTalksWithIndices.length;

      const eventCard = document.createElement('div');
      // When a specific filter or search is active, auto-expand so user can see & edit matching items immediately
      const isCollapsed = (this.talksFilter === 'all' && !hasSearch);
      eventCard.className = `review-event-card ${isCollapsed ? 'collapsed' : ''} ${isEventHidden ? 'event-hidden' : ''}`;

      const mediaBadgeHtml = (missingMediaTalks === 0)
        ? `<span class="badge-media ok" title="All ${totalTalks} talks have complete slides and audio">✓ Media Complete</span>`
        : `<span class="badge-media warning" title="${missingMediaTalks} of ${totalTalks} talks have missing audio or slides">⚠️ ${missingMediaTalks} Incomplete</span>`;

      const hiddenBadgeHtml = isEventHidden
        ? `<span class="badge-media" style="background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3);">Hidden</span>`
        : (visibleTalksCount < totalTalks)
          ? `<span class="badge-media" style="background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3);">${visibleTalksCount}/${totalTalks} Active</span>`
          : '';

      const countBadgeLabel = (this.talksFilter !== 'all' || hasSearch)
        ? `${filteredTalksWithIndices.length} / ${totalTalks} Talks`
        : `${totalTalks} Talks`;

      eventCard.innerHTML = `
        <div class="review-event-header" role="button" tabindex="0" title="Click to Expand / Collapse Event">
          <div class="event-check-group">
            <button class="event-accordion-toggle" type="button" aria-label="Toggle Event Accordion">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
            <input type="checkbox" id="check-event-${evIdx}" class="event-master-check" title="Toggle visibility of this entire event" ${!isEventHidden ? 'checked' : ''}>
            <label for="check-event-${evIdx}" style="font-weight: 700; color: var(--text-primary); font-size: 15px; cursor: pointer;">#${this._escapeHtml(ev.id)}</label>
            <span class="event-tag-badge" style="font-size: 11px;">${countBadgeLabel}</span>
            ${mediaBadgeHtml}
            ${hiddenBadgeHtml}
          </div>
          <div class="event-edit-inputs">
            <input type="text" class="table-input input-ev-title" value="${this._escapeHtml(ev.title)}" placeholder="Event Title" title="Event Title" style="flex: 2;">
            <input type="text" class="table-input input-ev-date" value="${this._escapeHtml(ev.date)}" placeholder="Date (e.g. 27.04.2010)" title="Event Date" style="flex: 1;">
            <input type="text" class="table-input input-ev-loc" value="${this._escapeHtml(ev.location)}" placeholder="Location (e.g. Berlin)" title="Location" style="flex: 1;">
            <button type="button" class="btn-remove-item btn-delete-event" title="Remove entire event from archive" style="flex-shrink: 0; margin-left: 4px;">
              <span>🗑️ Delete</span>
            </button>
          </div>
        </div>

        <div class="talks-table-wrapper">
          <table class="review-table">
            <thead>
              <tr>
                <th style="width: 58px; text-align: center;" title="Visible in Standalone Archive"><span class="th-icon-label">${this._getVisibilityIconSvg(true, 14)} Vis</span></th>
                <th style="width: 44px; text-align: center;" title="Spotlight Featured Talk (Only 1 talk across entire archive can be featured)">⭐ Feat.</th>
                <th style="width: 44px; text-align: center;" title="Handpicked for Start Page (Multiple talks can be selected)">📌 Start</th>
                <th style="width: 44px; text-align: center;">Slot</th>
                <th style="width: 170px;">Speaker</th>
                <th>Presentation Topic / Title</th>
                <th style="width: 120px;">Language</th>
                <th style="width: 140px;">Date</th>
                <th style="width: 115px;" title="Delay In (milliseconds)">Delay (ms)</th>
                <th style="width: 140px;">Link</th>
                <th style="width: 125px;">Media Status</th>
                <th style="width: 36px; text-align: center;" title="Delete talk"></th>
              </tr>
            </thead>
            <tbody id="editor-talks-tbody-${evIdx}">
            </tbody>
          </table>
        </div>
      `;

      // Accordion toggle click handler
      const headerEl = eventCard.querySelector('.review-event-header');
      headerEl.addEventListener('click', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'LABEL' || e.target.closest('input') || e.target.closest('.btn-remove-item')) {
          return;
        }
        eventCard.classList.toggle('collapsed');
      });

      eventCard.querySelectorAll('.event-edit-inputs input, .event-edit-inputs button, .event-master-check, .event-check-group label').forEach(el => {
        el.addEventListener('click', (e) => e.stopPropagation());
      });

      // Event Master Visibility Toggle
      const evCheck = eventCard.querySelector('.event-master-check');
      evCheck.addEventListener('change', (e) => {
        const isChecked = e.target.checked;
        ev.hidden = !isChecked;
        ev.included = isChecked;

        // Toggle all talks in this event
        (ev.talks || []).forEach(t => {
          t.hidden = !isChecked;
          t.included = isChecked;
        });

        this._setDirtyState();
        this._updateEditorStatsSummary();
        this.renderEditorTalks();
      });

      // Event Delete Action
      const btnDeleteEvent = eventCard.querySelector('.btn-delete-event');
      btnDeleteEvent.addEventListener('click', () => {
        const evName = ev.title || ev.id;
        const talkCount = (ev.talks || []).length;
        if (confirm(`Are you sure you want to permanently remove event "${evName}" (${talkCount} talks) from this archive?`)) {
          events.splice(evIdx, 1);
          this._setDirtyState();
          this.renderEditor();
        }
      });

      // Event Input Listeners
      eventCard.querySelector('.input-ev-title').addEventListener('input', (e) => {
        ev.title = e.target.value;
        this._setDirtyState();
      });

      eventCard.querySelector('.input-ev-date').addEventListener('input', (e) => {
        ev.date = e.target.value;
        this._setDirtyState();
      });

      eventCard.querySelector('.input-ev-loc').addEventListener('input', (e) => {
        ev.location = e.target.value;
        this._setDirtyState();
      });

      // Populate Talks
      const tbody = eventCard.querySelector(`#editor-talks-tbody-${evIdx}`);
      filteredTalksWithIndices.forEach(({ talk, talkIdx }) => {
        const tr = document.createElement('tr');
        const isTalkHidden = this._isTalkHidden(ev, talk);
        if (isTalkHidden) {
          tr.className = 'talk-row-hidden';
        }

        const isFeatured = this._isTalkFeatured(talk, arc);
        const isStartPageSelected = this._isTalkStartPage(talk);

        const slidesBadge = (talk.slideCount >= 20)
          ? `<span class="badge-media ok">✓ ${talk.slideCount} slides</span>`
          : (talk.slideCount > 0)
            ? `<span class="badge-media warning">⚠️ ${talk.slideCount}/20 slides</span>`
            : `<span class="badge-media warning">No slides</span>`;

        const audioBadge = talk.hasAudio
          ? `<span class="badge-media ok">✓ Audio</span>`
          : `<span class="badge-media warning">No audio</span>`;

        const isInconclusive = (talk.languageInconclusive === true || (typeof talk.languageConfidence === 'number' && talk.languageConfidence > 0 && talk.languageConfidence < 0.75));
        const inconcBadge = isInconclusive
          ? `<div class="btn-clear-inconclusive" title="Confidence: ${Math.round((talk.languageConfidence || 0.65)*100)}% - Click to clear warning" style="cursor: pointer; margin-top: 4px; font-size: 10px; background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 4px; padding: 2px 6px; display: inline-flex; align-items: center; gap: 4px; font-weight: 600;">
               <span>⚠️ Inconclusive</span>
               <span style="opacity: 0.7; font-size: 9px;">✕</span>
             </div>`
          : '';

        tr.innerHTML = `
          <td style="text-align: center;">
            <button type="button" class="talk-visibility-btn ${isTalkHidden ? 'is-hidden' : 'is-visible'}" data-visible="${!isTalkHidden}" aria-pressed="${!isTalkHidden}" aria-label="${isTalkHidden ? 'Hidden — click to make talk visible' : 'Visible — click to hide talk'}" title="${isTalkHidden ? 'Hidden — click to make talk visible' : 'Visible — click to hide talk'}">
              ${this._getVisibilityIconSvg(!isTalkHidden, 16)}
            </button>
          </td>
          <td style="text-align: center;">
            <input type="radio" name="editor-featured-talk-radio" class="talk-featured-radio" title="Set as Spotlight Featured Talk (Only one)" value="${talk.id}" ${isFeatured ? 'checked' : ''} style="cursor: pointer; accent-color: #fbbf24; width: 16px; height: 16px;">
          </td>
          <td style="text-align: center;">
            <input type="checkbox" class="talk-startpage-check" title="Include in Handpicked Start Page Selection" ${isStartPageSelected ? 'checked' : ''} style="cursor: pointer; accent-color: var(--primary); width: 16px; height: 16px;">
          </td>
          <td style="font-family: var(--font-mono); font-weight: 700; color: var(--text-muted);">
            #${talk.slot || '01'}
          </td>
          <td>
            <input type="text" class="table-input talk-speaker-input" value="${this._escapeHtml(talk.speaker)}">
          </td>
          <td>
            <input type="text" class="table-input talk-title-input" value="${this._escapeHtml(talk.title)}">
          </td>
          <td>
            <input type="text" class="table-input talk-lang-input" value="${this._escapeHtml(talk.language || '')}" placeholder="e.g. German">
            ${inconcBadge}
          </td>
          <td>
            <input type="text" class="table-input talk-date-input" value="${this._escapeHtml(talk.date)}">
          </td>
          <td>
            <input type="number" class="table-input talk-delay-input" value="${talk.delayMs || 0}" step="1000" title="${Math.round((talk.delayMs || 0) / 1000)} seconds">
          </td>
          <td>
            <input type="text" class="table-input talk-link-input" value="${this._escapeHtml(talk.link)}" placeholder="https://...">
          </td>
          <td>
            <div style="display: flex; flex-direction: column; gap: 4px;">
              ${slidesBadge}
              ${audioBadge}
            </div>
          </td>
          <td style="text-align: center;">
            <button type="button" class="btn-remove-item btn-delete-talk" title="Remove talk from archive">
              <span>🗑️</span>
            </button>
          </td>
        `;

        // Talk Visibility Toggle (Eye / Crossed-out Eye Button)
        const visBtn = tr.querySelector('.talk-visibility-btn');
        visBtn.addEventListener('click', () => {
          const currentlyHidden = this._isTalkHidden(ev, talk);
          const makeVisible = currentlyHidden;
          talk.hidden = !makeVisible;
          talk.included = makeVisible;

          // If unhiding a talk inside a hidden event, unhide the parent event while keeping other talks hidden
          if (makeVisible && this._isEventHidden(ev)) {
            ev.hidden = false;
            ev.included = true;
            const masterCheck = eventCard.querySelector('.event-master-check');
            if (masterCheck) masterCheck.checked = true;
            eventCard.classList.remove('event-hidden');
          }

          visBtn.classList.toggle('is-visible', makeVisible);
          visBtn.classList.toggle('is-hidden', !makeVisible);
          visBtn.setAttribute('data-visible', String(makeVisible));
          visBtn.setAttribute('aria-pressed', String(makeVisible));
          const label = makeVisible ? 'Visible — click to hide talk' : 'Hidden — click to make talk visible';
          visBtn.setAttribute('aria-label', label);
          visBtn.setAttribute('title', label);
          visBtn.innerHTML = this._getVisibilityIconSvg(makeVisible, 16);

          tr.classList.toggle('talk-row-hidden', !makeVisible);
          this._setDirtyState();
          this._updateEditorStatsSummary();
          this._updateFilterCounts();
        });

        // Featured Radio Toggle
        const featRadio = tr.querySelector('.talk-featured-radio');
        featRadio.addEventListener('change', () => {
          if (featRadio.checked) {
            // Unset featured on all other talks
            (this.currentArchive.events || []).forEach(otherEv => {
              (otherEv.talks || []).forEach(otherTalk => {
                otherTalk.featured = (otherTalk.id === talk.id);
              });
            });
            if (!this.currentArchive.startPage) this.currentArchive.startPage = {};
            this.currentArchive.startPage.featuredTalkId = talk.id;
            this.currentArchive.startPage.featuredMode = 'handpicked';
            this.currentArchive.startPage.showFeatured = true;

            // Update dropdown and featured mode radio
            const handpickedRadio = document.querySelector('input[name="editor-start-featured-mode"][value="handpicked"]');
            if (handpickedRadio) handpickedRadio.checked = true;
            if (this.editorFeaturedPickerGroup) this.editorFeaturedPickerGroup.classList.remove('hidden');
            if (this.editorFeaturedTextGroup) this.editorFeaturedTextGroup.classList.remove('hidden');
            if (this.editorStartFeaturedSelect) this.editorStartFeaturedSelect.value = talk.id;

            this._setDirtyState();
            this._updateFilterCounts();
          }
        });

        // Start Page Checkbox Toggle
        const startCheck = tr.querySelector('.talk-startpage-check');
        startCheck.addEventListener('change', (e) => {
          talk.selectedForStartPage = e.target.checked;
          talk.startPageSelected = e.target.checked;
          this._setDirtyState();
          this._updateFilterCounts();
        });

        // Talk Delete Action
        const btnDeleteTalk = tr.querySelector('.btn-delete-talk');
        btnDeleteTalk.addEventListener('click', () => {
          const talkName = talk.speaker || talk.title || `#${talk.slot || '01'}`;
          if (confirm(`Are you sure you want to remove talk "${talkName}" from event "${ev.title || ev.id}"?`)) {
            ev.talks.splice(talkIdx, 1);
            this._setDirtyState();
            this.renderEditor();
          }
        });

        // Clear Inconclusive Badge Action
        const clearInconcBtn = tr.querySelector('.btn-clear-inconclusive');
        if (clearInconcBtn) {
          clearInconcBtn.addEventListener('click', () => {
            talk.languageInconclusive = false;
            delete talk.languageConfidence;
            this._setDirtyState();
            this.renderEditor();
          });
        }

        // Talk Input Listeners
        tr.querySelector('.talk-speaker-input').addEventListener('input', (e) => {
          talk.speaker = e.target.value;
          this._setDirtyState();
        });

        tr.querySelector('.talk-title-input').addEventListener('input', (e) => {
          talk.title = e.target.value;
          this._setDirtyState();
        });

        tr.querySelector('.talk-lang-input').addEventListener('input', (e) => {
          talk.language = e.target.value.trim();
          talk.languageInconclusive = false;
          delete talk.languageConfidence;
          this._setDirtyState();
        });

        tr.querySelector('.talk-date-input').addEventListener('input', (e) => {
          talk.date = e.target.value;
          this._setDirtyState();
        });

        tr.querySelector('.talk-delay-input').addEventListener('input', (e) => {
          talk.delayMs = parseInt(e.target.value, 10) || 0;
          this._setDirtyState();
        });

        tr.querySelector('.talk-link-input').addEventListener('input', (e) => {
          talk.link = e.target.value;
          this._setDirtyState();
        });

        tbody.appendChild(tr);
      });

      this.editorEventsContainer.appendChild(eventCard);
    });

    if (this.editorSearchMatchBadge) {
      if (hasSearch) {
        this.editorSearchMatchBadge.textContent = `${matchedTalksCount} ${matchedTalksCount === 1 ? 'Match' : 'Matches'}`;
        this.editorSearchMatchBadge.classList.remove('hidden');
      } else {
        this.editorSearchMatchBadge.classList.add('hidden');
      }
    }

    if (renderedEventsCount === 0) {
      if (hasSearch) {
        const filterNote = this.talksFilter !== 'all' ? ' within the active filter' : '';
        this.editorEventsContainer.innerHTML = `
          <div class="folder-card" style="text-align: center; padding: 48px; border: 1px dashed var(--border-subtle); margin-top: 8px;">
            <div style="font-size: 36px; margin-bottom: 12px;">🔍</div>
            <h3 style="color: var(--text-primary); margin-bottom: 6px;">No Matching Talks Found</h3>
            <p style="color: var(--text-secondary); margin-bottom: 16px;">No talks matched "${this._escapeHtml(searchQuery)}" in speaker name or title${filterNote}.</p>
            <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp.clearTalksSearch()">Clear Search</button>
              ${this.talksFilter !== 'all' ? `<button type="button" class="btn btn-ghost btn-sm" onclick="window.managerApp.setTalksFilter('all')">Show All Talks</button>` : ''}
            </div>
          </div>
        `;
      } else if (this.talksFilter === 'hidden') {
        this.editorEventsContainer.innerHTML = `
          <div class="folder-card" style="text-align: center; padding: 48px; border: 1px dashed var(--border-subtle); margin-top: 8px;">
            <div style="font-size: 36px; margin-bottom: 12px;">👁️</div>
            <h3 style="color: var(--text-primary); margin-bottom: 6px;">No Hidden Talks</h3>
            <p style="color: var(--text-secondary); margin-bottom: 16px;">All talks in this archive are currently visible.</p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp.setTalksFilter('all')">Show All Talks</button>
          </div>
        `;
      } else if (this.talksFilter === 'visible') {
        this.editorEventsContainer.innerHTML = `
          <div class="folder-card" style="text-align: center; padding: 48px; border: 1px dashed var(--border-subtle); margin-top: 8px;">
            <div style="font-size: 36px; margin-bottom: 12px;">🙈</div>
            <h3 style="color: var(--text-primary); margin-bottom: 6px;">No Visible Talks</h3>
            <p style="color: var(--text-secondary); margin-bottom: 16px;">All talks in this archive are currently hidden.</p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp.setTalksFilter('all')">Show All Talks</button>
          </div>
        `;
      } else if (this.talksFilter === 'featured') {
        this.editorEventsContainer.innerHTML = `
          <div class="folder-card" style="text-align: center; padding: 48px; border: 1px dashed var(--border-subtle); margin-top: 8px;">
            <div style="font-size: 36px; margin-bottom: 12px;">⭐</div>
            <h3 style="color: var(--text-primary); margin-bottom: 6px;">No Featured Talk Selected</h3>
            <p style="color: var(--text-secondary); margin-bottom: 16px;">No talk is currently marked as the spotlight featured talk.</p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp.setTalksFilter('all')">Show All Talks</button>
          </div>
        `;
      } else if (this.talksFilter === 'start-page') {
        this.editorEventsContainer.innerHTML = `
          <div class="folder-card" style="text-align: center; padding: 48px; border: 1px dashed var(--border-subtle); margin-top: 8px;">
            <div style="font-size: 36px; margin-bottom: 12px;">📌</div>
            <h3 style="color: var(--text-primary); margin-bottom: 6px;">No Start Page Talks Selected</h3>
            <p style="color: var(--text-secondary); margin-bottom: 16px;">No talks are currently selected for the handpicked Start Page.</p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp.setTalksFilter('all')">Show All Talks</button>
          </div>
        `;
      } else if (this.talksFilter === 'incomplete') {
        this.editorEventsContainer.innerHTML = `
          <div class="folder-card" style="text-align: center; padding: 48px; border: 1px dashed var(--border-subtle); margin-top: 8px;">
            <div style="font-size: 36px; margin-bottom: 12px;">🎉</div>
            <h3 style="color: var(--text-primary); margin-bottom: 6px;">All Media Complete!</h3>
            <p style="color: var(--text-secondary); margin-bottom: 16px;">All talks in this archive have complete audio recordings and 20 slides.</p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp.setTalksFilter('all')">Show All Talks</button>
          </div>
        `;
      } else if (this.talksFilter === 'language-unknown') {
        this.editorEventsContainer.innerHTML = `
          <div class="folder-card" style="text-align: center; padding: 48px; border: 1px dashed var(--border-subtle); margin-top: 8px;">
            <div style="font-size: 36px; margin-bottom: 12px;">✓</div>
            <h3 style="color: var(--text-primary); margin-bottom: 6px;">All Languages Configured!</h3>
            <p style="color: var(--text-secondary); margin-bottom: 16px;">All talks in this archive have their language specified.</p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp.setTalksFilter('all')">Show All Talks</button>
          </div>
        `;
      } else if (this.talksFilter === 'language-inconclusive') {
        this.editorEventsContainer.innerHTML = `
          <div class="folder-card" style="text-align: center; padding: 48px; border: 1px dashed var(--border-subtle); margin-top: 8px;">
            <div style="font-size: 36px; margin-bottom: 12px;">✓</div>
            <h3 style="color: var(--text-primary); margin-bottom: 6px;">No Inconclusive Detections!</h3>
            <p style="color: var(--text-secondary); margin-bottom: 16px;">There are currently no talks marked with inconclusive language detection.</p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp.setTalksFilter('all')">Show All Talks</button>
          </div>
        `;
      }
    }
  }

  _setDirtyState() {
    if (this.editorSaveStatus) {
      this.editorSaveStatus.innerHTML = `<span style="color: #f59e0b;">● Unsaved changes</span>`;
    }
  }

  _updateEditorStatsSummary() {
    if (!this.currentArchive) return;
    const events = this.currentArchive.events || [];
    const totalEvents = events.length;
    const visibleEvents = events.filter(e => !e.hidden && e.included !== false).length;

    const allTalks = events.flatMap(e => e.talks || []);
    const visibleTalks = events.filter(e => !e.hidden && e.included !== false)
      .flatMap(e => (e.talks || []).filter(t => !t.hidden && t.included !== false));
    const totalSlides = visibleTalks.reduce((sum, t) => sum + (t.slideCount || 20), 0);
    const visibleTalksWithAudio = visibleTalks.filter(t => t.hasAudio || t.audio);

    let summaryText = `${totalEvents} Events • ${allTalks.length} Talks • ${totalSlides} Slides`;
    if (visibleEvents < totalEvents || visibleTalks.length < allTalks.length) {
      summaryText = `${visibleEvents}/${totalEvents} Events • ${visibleTalks.length}/${allTalks.length} Talks Active (${allTalks.length - visibleTalks.length} hidden) • ${totalSlides} Slides`;
    }

    if (this.editorStatsSummary) {
      this.editorStatsSummary.textContent = summaryText;
    }

    if (this.editorTotalBadge) {
      this.editorTotalBadge.textContent = (visibleTalks.length < allTalks.length)
        ? `${visibleTalks.length}/${allTalks.length} Talks (${totalEvents} Events)`
        : `${allTalks.length} Talks in ${totalEvents} Events`;
    }

    if (this.editorSizeSummary) {
      // Estimate: ~6.5 MB per audio recording, ~220 KB per slide image, ~0.6 MB code/styles/metadata
      const estAudioMb = visibleTalksWithAudio.length * 6.5;
      const estSlidesMb = (totalSlides * 0.22);
      const estTotalMb = (estAudioMb + estSlidesMb + 0.6).toFixed(1);
      
      let sizeInfo = `📦 Estimated transfer size: <strong style="color: var(--text-primary);">~${estTotalMb} MB</strong> (${visibleTalks.length} active talks • ~${estSlidesMb.toFixed(1)} MB slides • ~${estAudioMb.toFixed(1)} MB audio)`;
      if (this.currentArchive && this.currentArchive.diskSizeFormatted) {
        sizeInfo = `📦 On-disk size: <strong style="color: var(--text-primary);">${this.currentArchive.diskSizeFormatted}</strong> (${this.currentArchive.fileCount || 0} files) &bull; Estimated active: <strong style="color: var(--text-primary);">~${estTotalMb} MB</strong>`;
      }
      this.editorSizeSummary.innerHTML = sizeInfo;
    }
  }

  async saveCurrentArchive() {
    if (!this.currentArchive || this.isSaving) return;

    try {
      this.isSaving = true;
      if (this.btnEditorSave) {
        this.btnEditorSave.disabled = true;
        this.btnEditorSave.innerHTML = `<span>⏳ Saving...</span>`;
      }

      const siteName = this.editorSiteName ? (this.editorSiteName.value.trim() || this.currentArchive.archiveSlug) : this.currentArchive.archiveSlug;
      const archiveTitle = this.editorArchiveTitle ? (this.editorArchiveTitle.value.trim() || 'PechaKucha Presentation Archive') : 'PechaKucha Presentation Archive';
      
      const defaultDescs = this._generateDefaultArchiveDescriptions();
      const descTexts = {};
      ['de', 'en', 'fr', 'es'].forEach(l => {
        const el = document.getElementById(`editor-archive-desc-${l}`);
        const val = el ? el.value.trim() : '';
        descTexts[l] = val || defaultDescs[l] || '';
      });
      const archiveDesc = descTexts;

      const themeRadio = document.querySelector('input[name="editor-theme-style"]:checked');
      const themeStyle = themeRadio ? themeRadio.value : (this.currentArchive && this.currentArchive.theme ? this.currentArchive.theme : 'standard');
      const schemeRadio = document.querySelector('input[name="editor-color-scheme"]:checked');
      const colorScheme = schemeRadio ? schemeRadio.value : (this.currentArchive && this.currentArchive.colorScheme ? this.currentArchive.colorScheme : 'red');
      const modeSelect = document.getElementById('editor-theme-mode');
      const modeRadio = document.querySelector('input[name="editor-theme-mode"]:checked');
      const themeMode = modeSelect ? modeSelect.value : (modeRadio ? modeRadio.value : (this.currentArchive && this.currentArchive.themeMode ? this.currentArchive.themeMode : 'dark'));
      const enabledLangs = Array.from(document.querySelectorAll('.editor-lang-check:checked')).map(cb => cb.value);
      const defaultLang = (document.querySelector('input[name="editor-default-lang"]:checked') || {}).value || 'en';

      const impContact = {
        name: ((document.getElementById('editor-impressum-name') || {}).value || '').trim(),
        organization: ((document.getElementById('editor-impressum-org') || {}).value || '').trim(),
        address: ((document.getElementById('editor-impressum-address') || {}).value || '').trim(),
        email: ((document.getElementById('editor-impressum-email') || {}).value || '').trim(),
        phone: ((document.getElementById('editor-impressum-phone') || {}).value || '').trim(),
        website: ((document.getElementById('editor-impressum-web') || {}).value || '').trim()
      };

      const fallbackImp = this._generateImpressumTexts(impContact);
      const fallbackPriv = this._generatePrivacyTexts(siteName, impContact);
      const fallbackAbout = this._generateAboutTexts(siteName);

      const impTexts = {};
      const privTexts = {};
      const aboutTexts = {};
      const fallbackContact = this._generateDefaultContactTexts();

      const contactTopicsByLang = {};
      const contactTitles = {};
      const contactDescs = {};
      const contactBtns = {};
      const contactSuccTitles = {};
      const contactSuccMsgs = {};
      const contactResetBtns = {};
      const contactErrMsgs = {};

      ['de', 'en', 'fr', 'es'].forEach(l => {
        const valImp = ((document.getElementById(`editor-impressum-text-${l}`) || {}).value || '').trim();
        impTexts[l] = valImp || fallbackImp[l] || '';

        const valPriv = ((document.getElementById(`editor-privacy-text-${l}`) || {}).value || '').trim();
        privTexts[l] = valPriv || fallbackPriv[l] || '';

        const valAbout = ((document.getElementById(`editor-about-text-${l}`) || {}).value || '').trim();
        aboutTexts[l] = valAbout || fallbackAbout[l] || '';

        const defC = fallbackContact[l] || {};
        contactTitles[l] = ((document.getElementById(`editor-contact-title-${l}`) || {}).value || '').trim() || defC.title;
        contactDescs[l] = ((document.getElementById(`editor-contact-desc-${l}`) || {}).value || '').trim() || defC.description;
        contactBtns[l] = ((document.getElementById(`editor-contact-btn-${l}`) || {}).value || '').trim() || defC.submitButton;

        const rawTop = ((document.getElementById(`editor-contact-topics-${l}`) || {}).value || '').trim();
        contactTopicsByLang[l] = rawTop ? rawTop.split('\n').map(s => s.trim()).filter(Boolean) : defC.topics;

        contactSuccTitles[l] = ((document.getElementById(`editor-contact-succ-title-${l}`) || {}).value || '').trim() || defC.successTitle;
        contactSuccMsgs[l] = ((document.getElementById(`editor-contact-succ-msg-${l}`) || {}).value || '').trim() || defC.successMessage;
        contactResetBtns[l] = ((document.getElementById(`editor-contact-reset-btn-${l}`) || {}).value || '').trim() || defC.resetButton;
        contactErrMsgs[l] = ((document.getElementById(`editor-contact-err-msg-${l}`) || {}).value || '').trim() || defC.errorMessage;
      });

      let parsedHeaders = {
        "Content-Type": "application/json",
        "Accept": "application/json"
      };
      const rawHeaders = ((document.getElementById('editor-contact-headers') || {}).value || '').trim();
      if (rawHeaders) {
        try {
          parsedHeaders = JSON.parse(rawHeaders);
        } catch (e) {
          console.warn('Could not parse contact request headers as JSON:', e);
        }
      }

      const contactFieldsPayload = {};
      ['name', 'email', 'phone', 'topic', 'subject', 'message'].forEach(f => {
        const elEnable = document.getElementById(`contact-field-${f}-enable`);
        const elReq = document.getElementById(`contact-field-${f}-required`);
        contactFieldsPayload[f] = {
          enabled: elEnable ? elEnable.checked : true,
          required: elReq ? elReq.checked : (f !== 'phone')
        };
        if (f === 'topic') {
          contactFieldsPayload[f].options = contactTopicsByLang;
        }
      });

      const pagesPayload = {
        impressum: {
          enabled: (document.getElementById('editor-page-enable-impressum') || {}).checked !== false,
          contact: impContact,
          customText: impTexts
        },
        privacy: {
          enabled: (document.getElementById('editor-page-enable-privacy') || {}).checked !== false,
          customText: privTexts
        },
        about: {
          enabled: (document.getElementById('editor-page-enable-about') || {}).checked !== false,
          customText: aboutTexts
        },
        contact: {
          enabled: (document.getElementById('editor-page-enable-contact') || {}).checked !== false,
          endpoint: ((document.getElementById('editor-contact-endpoint') || {}).value || '').trim(),
          method: ((document.getElementById('editor-contact-method') || {}).value || 'POST').trim().toUpperCase(),
          headers: parsedHeaders,
          fields: contactFieldsPayload,
          i18n: {
            title: contactTitles,
            description: contactDescs,
            submitButton: contactBtns,
            successTitle: contactSuccTitles,
            successMessage: contactSuccMsgs,
            resetButton: contactResetBtns,
            errorMessage: contactErrMsgs
          }
        }
      };

      const featModeRadio = document.querySelector('input[name="editor-start-featured-mode"]:checked');
      const featuredMode = featModeRadio ? featModeRadio.value : 'none';
      const showFeatured = (featuredMode !== 'none');
      const featuredTalkId = (featuredMode === 'handpicked') ? (this.editorStartFeaturedSelect ? this.editorStartFeaturedSelect.value : null) : null;
      
      const featuredTitles = {};
      ['de', 'en', 'fr', 'es'].forEach(l => {
        const el = document.getElementById(`editor-featured-title-${l}`);
        if (el && el.value.trim()) {
          featuredTitles[l] = el.value.trim();
        }
      });

      const featuredTexts = {};
      ['de', 'en', 'fr', 'es'].forEach(l => {
        const el = document.getElementById(`editor-featured-text-${l}`);
        if (el && el.value.trim()) {
          featuredTexts[l] = el.value.trim();
        }
      });

      const talksModeRadio = document.querySelector('input[name="editor-start-talks-mode"]:checked');
      const talksModeVal = talksModeRadio ? talksModeRadio.value : 'all';
      const showTalks = (talksModeVal !== 'none');
      const talksMode = (talksModeVal === 'selected') ? 'selected' : 'all';

      const orderRadio = document.querySelector('input[name="editor-start-page-order"]:checked');
      const startPageOrder = orderRadio ? orderRadio.value : (this.currentArchive && this.currentArchive.startPageOrder ? this.currentArchive.startPageOrder : 'chronological');

      const clusterCheck = document.getElementById('editor-start-cluster-by-event');
      const clusterByEvent = clusterCheck ? clusterCheck.checked : (this.currentArchive && this.currentArchive.startPage && this.currentArchive.startPage.clusterByEvent !== false);

      const startPagePayload = {
        order: startPageOrder,
        clusterByEvent: clusterByEvent,
        featuredMode: featuredMode,
        showFeatured: showFeatured,
        featuredTalkId: featuredTalkId || null,
        featuredTitle: featuredTitles,
        featuredText: featuredTexts,
        showTalks: showTalks,
        talksMode: talksMode
      };

      const pagRadio = document.querySelector('input[name="editor-enable-pagination"]:checked');
      const enablePagination = pagRadio ? (pagRadio.value !== 'false') : (this.currentArchive && this.currentArchive.enablePagination !== false);

      const hideRadio = document.querySelector('input[name="editor-hide-search-engines"]:checked');
      const hideFromSearchEngines = hideRadio ? (hideRadio.value === 'true') : (this.currentArchive && this.currentArchive.hideFromSearchEngines === true);

      const cpRadio = document.querySelector('input[name="editor-content-protection"]:checked');
      const cpEnabled = cpRadio ? (cpRadio.value === 'true') : false;
      const cpCanvas = document.getElementById('cp-opt-canvas');
      const cpBlob = document.getElementById('cp-opt-blob');
      const cpContext = document.getElementById('cp-opt-contextmenu');
      const cpWatermark = document.getElementById('cp-opt-watermark');

      const contentProtectionPayload = {
        enabled: cpEnabled,
        canvasRendering: cpCanvas ? cpCanvas.checked : true,
        blobAudio: cpBlob ? cpBlob.checked : true,
        preventContextMenu: cpContext ? cpContext.checked : true,
        watermark: cpWatermark ? cpWatermark.value.trim() : ''
      };

      const navPayload = {
        talks: this.editorNavTalks ? this.editorNavTalks.checked : true,
        events: this.editorNavEvents ? this.editorNavEvents.checked : true,
        explore: this.editorNavExplore ? this.editorNavExplore.checked : true
      };

      const pwdEnabled = this.publishEnablePassword ? this.publishEnablePassword.checked : false;
      const pwdRaw = this.publishPassword ? this.publishPassword.value : '';
      const pwdHint = this.publishPasswordHint ? this.publishPasswordHint.value.trim() : '';
      let pwdHash = (this.currentArchive && this.currentArchive.passwordProtection && this.currentArchive.passwordProtection.hash) ? this.currentArchive.passwordProtection.hash : '';
      if (pwdRaw) {
        pwdHash = await this._computeSha256(pwdRaw);
      }
      const passwordProtectionPayload = {
        enabled: pwdEnabled,
        hash: pwdHash,
        hint: pwdHint
      };

      const partnersEnabled = this.editorPartnersEnable ? this.editorPartnersEnable.checked : true;
      const partnersShowNav = this.editorPartnersShowNav ? this.editorPartnersShowNav.checked : true;
      const partnersShowDropdown = this.editorPartnersShowDropdown ? this.editorPartnersShowDropdown.checked : false;
      const partnersOpenNewTab = this.editorPartnersOpenNewTab ? this.editorPartnersOpenNewTab.checked : true;
      const partnerItems = (this.currentArchive && this.currentArchive.partners && Array.isArray(this.currentArchive.partners.items))
        ? this.currentArchive.partners.items.map(p => ({
            id: p.id || `partner-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            title: (typeof p.title === 'object' && p.title !== null) ? p.title : { en: p.title || '' },
            description: (typeof p.description === 'object' && p.description !== null) ? p.description : { en: p.description || '' },
            url: (p.url || '').trim(),
            openInNewTab: (p.openInNewTab === true ? true : (p.openInNewTab === false ? false : null))
          }))
        : [];

      const partnersPayload = {
        enabled: partnersEnabled,
        showInNav: partnersShowNav,
        showInHeaderDropdown: partnersShowDropdown,
        openInNewTab: partnersOpenNewTab,
        items: partnerItems
      };

      const payload = {
        action: 'save-archive',
        slug: this.currentArchive.archiveSlug,
        siteName: siteName,
        archiveTitle: archiveTitle,
        archiveDescription: archiveDesc,
        theme: themeStyle,
        colorScheme: colorScheme,
        themeMode: themeMode,
        startPageOrder: startPageOrder,
        startPage: startPagePayload,
        enablePagination: enablePagination,
        navigation: navPayload,
        hideFromSearchEngines: hideFromSearchEngines,
        contentProtection: contentProtectionPayload,
        passwordProtection: passwordProtectionPayload,
        partners: partnersPayload,
        languages: (enabledLangs.length > 0 ? enabledLangs : ['en', 'de', 'fr', 'es']),
        defaultLanguage: defaultLang,
        showMissingAudioIndicator: this.editorShowMissingAudio ? this.editorShowMissingAudio.checked : true,
        pages: pagesPayload,
        events: this.currentArchive.events
      };

      const response = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result && result.diskSizeFormatted) {
        this.currentArchive.diskSizeFormatted = result.diskSizeFormatted;
        this.currentArchive.fileCount = result.fileCount;
      }
      this.currentArchive.theme = themeStyle;
      this.currentArchive.colorScheme = colorScheme;
      this.currentArchive.themeMode = themeMode;
      this.currentArchive.pages = pagesPayload;
      this.currentArchive.contentProtection = contentProtectionPayload;
      this.currentArchive.passwordProtection = passwordProtectionPayload;
      this.currentArchive.partners = partnersPayload;
      this.editorSaveStatus.innerHTML = `<span style="color: #10b981;">✓ All changes saved</span>`;
      this._updateEditorStatsSummary();
      this.showToast('Archive updated and synchronized successfully!');
    } catch (err) {
      console.error('Save error:', err);
      alert(`Error saving archive: ${err.message}`);
      this.editorSaveStatus.innerHTML = `<span style="color: #ef4444;">⚠️ Error saving</span>`;
    } finally {
      this.isSaving = false;
      if (this.btnEditorSave) {
        this.btnEditorSave.disabled = false;
        this.btnEditorSave.innerHTML = `<span>💾 Save Changes</span>`;
      }
    }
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
  // PARTNER SITES MANAGEMENT METHODS
  // ==========================================

  _renderPartnerItemsList() {
    if (!this.partnersListContainer) return;
    this.partnersListContainer.innerHTML = '';

    if (!this.currentArchive) return;
    if (!this.currentArchive.partners) {
      this.currentArchive.partners = {
        enabled: true,
        showInNav: true,
        showInHeaderDropdown: false,
        openInNewTab: true,
        items: []
      };
    }
    if (!Array.isArray(this.currentArchive.partners.items)) {
      this.currentArchive.partners.items = [];
    }

    const items = this.currentArchive.partners.items;

    if (items.length === 0) {
      this.partnersListContainer.innerHTML = `
        <div style="background: var(--bg-surface); border: 1px dashed var(--border-medium); border-radius: var(--radius-md); padding: 32px; text-align: center;">
          <div style="font-size: 32px; margin-bottom: 8px;">🌐</div>
          <p style="color: var(--text-secondary); font-size: 14px; margin: 0 0 12px 0;">No partner sites configured yet.</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.managerApp._addPartnerSiteItem()">➕ Add First Partner Site</button>
        </div>
      `;
      return;
    }

    items.forEach((partner, idx) => {
      const card = document.createElement('div');
      card.className = 'partner-editor-card';
      card.style.cssText = 'background: var(--bg-surface); border: 1px solid var(--border-medium); border-radius: var(--radius-md); padding: 18px 20px; display: flex; flex-direction: column; gap: 14px;';

      const titleObj = (typeof partner.title === 'object' && partner.title !== null)
        ? partner.title
        : { de: partner.title || '', en: partner.title || '', fr: partner.title || '', es: partner.title || '' };
      const descObj = (typeof partner.description === 'object' && partner.description !== null)
        ? partner.description
        : { de: partner.description || '', en: partner.description || '', fr: partner.description || '', es: partner.description || '' };

      const activeLang = partner._activeEditorLang || 'de';
      const openInNewTabVal = (partner.openInNewTab === true) ? 'true' : (partner.openInNewTab === false ? 'false' : 'default');

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-subtle); padding-bottom: 12px; flex-wrap: wrap; gap: 8px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 50%; background: var(--primary); color: #fff; font-size: 12px; font-weight: 700;">${idx + 1}</span>
            <span style="font-weight: 700; font-size: 14.5px; color: var(--text-primary);">${this._escapeHtml(titleObj.en || titleObj.de || partner.url || `Partner Site #${idx + 1}`)}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <button type="button" class="btn btn-ghost btn-sm btn-move-partner-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move Up" style="padding: 4px 8px;">⬆️</button>
            <button type="button" class="btn btn-ghost btn-sm btn-move-partner-down" data-idx="${idx}" ${idx === items.length - 1 ? 'disabled' : ''} title="Move Down" style="padding: 4px 8px;">⬇️</button>
            <button type="button" class="btn btn-secondary btn-sm btn-translate-partner" data-idx="${idx}" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; font-size: 12px;">
              <span>⚡ Auto-Translate</span>
            </button>
            <button type="button" class="btn btn-ghost btn-sm btn-delete-partner" data-idx="${idx}" title="Delete Partner" style="padding: 4px 8px; color: #ef4444;">🗑️</button>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 14px;">
          <div class="form-group" style="margin: 0;">
            <label style="font-size: 12px; font-weight: 600;">Website URL <span class="label-hint">(Target link address)</span></label>
            <input type="url" class="form-input partner-item-url" data-idx="${idx}" placeholder="https://pkcologne.de" value="${this._escapeHtml(partner.url || '')}" style="font-size: 13px; padding: 8px 12px;">
          </div>
          <div class="form-group" style="margin: 0;">
            <label style="font-size: 12px; font-weight: 600;">Link Target <span class="label-hint">(On Partner page)</span></label>
            <select class="form-input partner-item-target" data-idx="${idx}" style="font-size: 13px; padding: 8px 12px;">
              <option value="default" ${openInNewTabVal === 'default' ? 'selected' : ''}>Use Global Setting</option>
              <option value="true" ${openInNewTabVal === 'true' ? 'selected' : ''}>Always New Tab (_blank)</option>
              <option value="false" ${openInNewTabVal === 'false' ? 'selected' : ''}>Always Same Tab (_self)</option>
            </select>
          </div>
        </div>

        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <label style="font-size: 12px; font-weight: 600; color: var(--text-secondary); margin: 0;">Title &amp; Description <span class="label-hint">(Multilingual)</span></label>
            <div class="partner-lang-tabs" style="display: flex; gap: 4px;">
              <button type="button" class="btn btn-ghost btn-sm partner-lang-btn ${activeLang === 'de' ? 'active' : ''}" data-idx="${idx}" data-lang="de" style="padding: 2px 8px; font-size: 11px;">🇩🇪 DE</button>
              <button type="button" class="btn btn-ghost btn-sm partner-lang-btn ${activeLang === 'en' ? 'active' : ''}" data-idx="${idx}" data-lang="en" style="padding: 2px 8px; font-size: 11px;">🇬🇧 EN</button>
              <button type="button" class="btn btn-ghost btn-sm partner-lang-btn ${activeLang === 'fr' ? 'active' : ''}" data-idx="${idx}" data-lang="fr" style="padding: 2px 8px; font-size: 11px;">🇫🇷 FR</button>
              <button type="button" class="btn btn-ghost btn-sm partner-lang-btn ${activeLang === 'es' ? 'active' : ''}" data-idx="${idx}" data-lang="es" style="padding: 2px 8px; font-size: 11px;">🇪🇸 ES</button>
            </div>
          </div>

          <div style="display: flex; flex-direction: column; gap: 8px;">
            <input type="text" class="form-input partner-item-title ${activeLang !== 'de' ? 'hidden' : ''}" data-idx="${idx}" data-lang="de" placeholder="Titel der Partnerseite (Deutsch)..." value="${this._escapeHtml(titleObj.de || '')}" style="font-size: 13px; padding: 8px 12px;">
            <input type="text" class="form-input partner-item-title ${activeLang !== 'en' ? 'hidden' : ''}" data-idx="${idx}" data-lang="en" placeholder="Partner Site Title (English)..." value="${this._escapeHtml(titleObj.en || '')}" style="font-size: 13px; padding: 8px 12px;">
            <input type="text" class="form-input partner-item-title ${activeLang !== 'fr' ? 'hidden' : ''}" data-idx="${idx}" data-lang="fr" placeholder="Titre du site partenaire (Français)..." value="${this._escapeHtml(titleObj.fr || '')}" style="font-size: 13px; padding: 8px 12px;">
            <input type="text" class="form-input partner-item-title ${activeLang !== 'es' ? 'hidden' : ''}" data-idx="${idx}" data-lang="es" placeholder="Título del sitio asociado (Español)..." value="${this._escapeHtml(titleObj.es || '')}" style="font-size: 13px; padding: 8px 12px;">

            <textarea class="form-input partner-item-desc ${activeLang !== 'de' ? 'hidden' : ''}" data-idx="${idx}" data-lang="de" rows="2" placeholder="Beschreibung / Thema der Partnerseite (Deutsch)..." style="resize: vertical; font-size: 12.5px; padding: 8px 12px; line-height: 1.4;">${this._escapeHtml(descObj.de || '')}</textarea>
            <textarea class="form-input partner-item-desc ${activeLang !== 'en' ? 'hidden' : ''}" data-idx="${idx}" data-lang="en" rows="2" placeholder="Description / Theme of partner site (English)..." style="resize: vertical; font-size: 12.5px; padding: 8px 12px; line-height: 1.4;">${this._escapeHtml(descObj.en || '')}</textarea>
            <textarea class="form-input partner-item-desc ${activeLang !== 'fr' ? 'hidden' : ''}" data-idx="${idx}" data-lang="fr" rows="2" placeholder="Description du site partenaire (Français)..." style="resize: vertical; font-size: 12.5px; padding: 8px 12px; line-height: 1.4;">${this._escapeHtml(descObj.fr || '')}</textarea>
            <textarea class="form-input partner-item-desc ${activeLang !== 'es' ? 'hidden' : ''}" data-idx="${idx}" data-lang="es" rows="2" placeholder="Descripción del sitio asociado (Español)..." style="resize: vertical; font-size: 12.5px; padding: 8px 12px; line-height: 1.4;">${this._escapeHtml(descObj.es || '')}</textarea>
          </div>
        </div>
      `;

      this.partnersListContainer.appendChild(card);
    });

    this._bindPartnerCardEvents();
  }

  _bindPartnerCardEvents() {
    if (!this.partnersListContainer) return;

    // URL input
    this.partnersListContainer.querySelectorAll('.partner-item-url').forEach(input => {
      input.addEventListener('input', (e) => {
        const idx = parseInt(e.target.getAttribute('data-idx'), 10);
        if (this.currentArchive && this.currentArchive.partners && this.currentArchive.partners.items[idx]) {
          this.currentArchive.partners.items[idx].url = e.target.value.trim();
          this._setDirtyState();
        }
      });
    });

    // Link Target Select
    this.partnersListContainer.querySelectorAll('.partner-item-target').forEach(select => {
      select.addEventListener('change', (e) => {
        const idx = parseInt(e.target.getAttribute('data-idx'), 10);
        if (this.currentArchive && this.currentArchive.partners && this.currentArchive.partners.items[idx]) {
          const val = e.target.value;
          this.currentArchive.partners.items[idx].openInNewTab = (val === 'true' ? true : (val === 'false' ? false : null));
          this._setDirtyState();
        }
      });
    });

    // Language Tabs
    this.partnersListContainer.querySelectorAll('.partner-lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        const lang = btn.getAttribute('data-lang');
        if (this.currentArchive && this.currentArchive.partners && this.currentArchive.partners.items[idx]) {
          this.currentArchive.partners.items[idx]._activeEditorLang = lang;
        }
        const card = btn.closest('.partner-editor-card');
        if (card) {
          card.querySelectorAll('.partner-lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === lang));
          card.querySelectorAll('.partner-item-title').forEach(t => t.classList.toggle('hidden', t.getAttribute('data-lang') !== lang));
          card.querySelectorAll('.partner-item-desc').forEach(d => d.classList.toggle('hidden', d.getAttribute('data-lang') !== lang));
        }
      });
    });

    // Title inputs
    this.partnersListContainer.querySelectorAll('.partner-item-title').forEach(input => {
      input.addEventListener('input', (e) => {
        const idx = parseInt(e.target.getAttribute('data-idx'), 10);
        const lang = e.target.getAttribute('data-lang');
        if (this.currentArchive && this.currentArchive.partners && this.currentArchive.partners.items[idx]) {
          const item = this.currentArchive.partners.items[idx];
          if (typeof item.title !== 'object' || item.title === null) item.title = {};
          item.title[lang] = e.target.value;
          this._setDirtyState();
        }
      });
    });

    // Description inputs
    this.partnersListContainer.querySelectorAll('.partner-item-desc').forEach(textarea => {
      textarea.addEventListener('input', (e) => {
        const idx = parseInt(e.target.getAttribute('data-idx'), 10);
        const lang = e.target.getAttribute('data-lang');
        if (this.currentArchive && this.currentArchive.partners && this.currentArchive.partners.items[idx]) {
          const item = this.currentArchive.partners.items[idx];
          if (typeof item.description !== 'object' || item.description === null) item.description = {};
          item.description[lang] = e.target.value;
          this._setDirtyState();
        }
      });
    });

    // Delete button
    this.partnersListContainer.querySelectorAll('.btn-delete-partner').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        this._deletePartnerSiteItem(idx);
      });
    });

    // Move Up
    this.partnersListContainer.querySelectorAll('.btn-move-partner-up').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        this._movePartnerSiteItem(idx, -1);
      });
    });

    // Move Down
    this.partnersListContainer.querySelectorAll('.btn-move-partner-down').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        this._movePartnerSiteItem(idx, 1);
      });
    });

    // Translate button
    this.partnersListContainer.querySelectorAll('.btn-translate-partner').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        this._autoTranslatePartnerItem(idx);
      });
    });
  }

  _addPartnerSiteItem() {
    if (!this.currentArchive) return;
    if (!this.currentArchive.partners) {
      this.currentArchive.partners = {
        enabled: true,
        showInNav: true,
        showInHeaderDropdown: false,
        openInNewTab: true,
        items: []
      };
    }
    if (!Array.isArray(this.currentArchive.partners.items)) {
      this.currentArchive.partners.items = [];
    }
    this.currentArchive.partners.items.push({
      id: `partner-${Date.now()}`,
      title: { de: '', en: '', fr: '', es: '' },
      description: { de: '', en: '', fr: '', es: '' },
      url: '',
      openInNewTab: null,
      _activeEditorLang: 'de'
    });
    this._setDirtyState();
    this._renderPartnerItemsList();
  }

  _deletePartnerSiteItem(idx) {
    if (!this.currentArchive || !this.currentArchive.partners || !this.currentArchive.partners.items) return;
    this.currentArchive.partners.items.splice(idx, 1);
    this._setDirtyState();
    this._renderPartnerItemsList();
  }

  _movePartnerSiteItem(idx, dir) {
    if (!this.currentArchive || !this.currentArchive.partners || !this.currentArchive.partners.items) return;
    const items = this.currentArchive.partners.items;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const temp = items[idx];
    items[idx] = items[targetIdx];
    items[targetIdx] = temp;
    this._setDirtyState();
    this._renderPartnerItemsList();
  }

  async _autoTranslatePartnerItem(idx) {
    if (!this.currentArchive || !this.currentArchive.partners || !this.currentArchive.partners.items) return;
    const item = this.currentArchive.partners.items[idx];
    if (!item) return;

    const titleObj = (typeof item.title === 'object' && item.title !== null) ? item.title : { en: item.title || '' };
    const descObj = (typeof item.description === 'object' && item.description !== null) ? item.description : { en: item.description || '' };

    let srcTitleLang = '';
    let srcTitle = '';
    let srcDescLang = '';
    let srcDesc = '';

    for (const l of ['de', 'en', 'fr', 'es']) {
      if (!srcTitle && titleObj[l] && titleObj[l].trim()) {
        srcTitleLang = l;
        srcTitle = titleObj[l].trim();
      }
      if (!srcDesc && descObj[l] && descObj[l].trim()) {
        srcDescLang = l;
        srcDesc = descObj[l].trim();
      }
    }

    if (!srcTitle && !srcDesc) {
      alert('Please enter a Title or Description in at least one language first.');
      return;
    }

    const btn = document.querySelector(`.btn-translate-partner[data-idx="${idx}"]`);
    let originalBtnContent = '';
    if (btn) {
      originalBtnContent = btn.innerHTML;
      btn.innerHTML = '<span>⏳ Translating...</span>';
      btn.disabled = true;
    }

    try {
      const targetLangs = ['de', 'en', 'fr', 'es'];
      const [transTitles, transDescs] = await Promise.all([
        srcTitle ? this._autoTranslateText(srcTitle, srcTitleLang, targetLangs) : Promise.resolve({}),
        srcDesc ? this._autoTranslateText(srcDesc, srcDescLang, targetLangs) : Promise.resolve({})
      ]);

      if (typeof item.title !== 'object' || item.title === null) item.title = {};
      if (typeof item.description !== 'object' || item.description === null) item.description = {};

      targetLangs.forEach(l => {
        if (srcTitle) {
          item.title[l] = (l === srcTitleLang) ? srcTitle : (transTitles[l] || srcTitle);
        }
        if (srcDesc) {
          item.description[l] = (l === srcDescLang) ? srcDesc : (transDescs[l] || srcDesc);
        }
      });

      this._setDirtyState();
      this._renderPartnerItemsList();
      this.showToast('Auto-translated Partner Site into all languages!');
    } catch (err) {
      console.error('Partner site translation error:', err);
      const targetLangs = ['de', 'en', 'fr', 'es'];
      targetLangs.forEach(l => {
        if (srcTitle && !item.title[l]) item.title[l] = srcTitle;
        if (srcDesc && !item.description[l]) item.description[l] = srcDesc;
      });
      this._setDirtyState();
      this._renderPartnerItemsList();
      this.showToast('Copied Partner Site text to missing languages!');
    } finally {
      if (btn) {
        btn.innerHTML = originalBtnContent;
        btn.disabled = false;
      }
    }
  }

  // ==========================================
  // LANGUAGE DETECTION WORKFLOW
  // ==========================================

  openDetectModal() {
    if (!this.currentArchive) {
      alert('Please select or open an archive first.');
      return;
    }
    if (!this.modalDetect) return;

    // Reset steps
    this.detectStepConfig.classList.remove('hidden');
    this.detectStepProgress.classList.add('hidden');
    this.detectStepComplete.classList.add('hidden');
    this.modalDetect.classList.remove('hidden');
  }

  closeDetectModal() {
    if (!this.modalDetect) return;
    this.modalDetect.classList.add('hidden');
    if (this.detectPollTimer) {
      clearInterval(this.detectPollTimer);
      this.detectPollTimer = null;
    }
  }

  async startLanguageDetection() {
    if (!this.currentArchive) return;

    const scopeRadio = document.querySelector('input[name="detect-scope-option"]:checked');
    const scope = scopeRadio ? scopeRadio.value : 'only_missing';

    // Transition to progress step
    this.detectStepConfig.classList.add('hidden');
    this.detectStepProgress.classList.remove('hidden');
    this.detectStepComplete.classList.add('hidden');

    this.detectProgressBar.style.width = '0%';
    this.detectProgressPercent.textContent = '0%';
    this.detectProgressCount.textContent = 'Preparing audio analysis...';
    this.detectProgressTitle.textContent = 'Analyzing audio recordings...';
    this.detectProgressSub.textContent = 'Initializing local Whisper speech model...';

    try {
      const targetSlug = (this.currentArchive.archiveSlug || this.currentArchive.slug || this.currentArchive.fileName || '').replace(/\.html$/i, '');
      const response = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'detect-languages',
          slug: targetSlug,
          events: this.currentArchive.events,
          scope: scope,
          modelSize: 'tiny'
        })
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to start language detection');
      }

      this.currentDetectJobId = data.jobId;
      this.pollDetectionProgress(data.jobId);
    } catch (err) {
      console.error('Detection start error:', err);
      alert(`Could not start language detection: ${err.message}`);
      this.closeDetectModal();
    }
  }

  pollDetectionProgress(jobId) {
    if (this.detectPollTimer) clearInterval(this.detectPollTimer);

    this.detectPollTimer = setInterval(async () => {
      try {
        const res = await fetch('/api/create-archive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'detect-progress',
            jobId: jobId
          })
        });
        const data = await res.json();

        if (!data.success) {
          clearInterval(this.detectPollTimer);
          alert(`Error checking progress: ${data.error}`);
          this.closeDetectModal();
          return;
        }

        if (data.status === 'running') {
          const processed = data.processed || 0;
          const total = data.total || 1;
          const percent = Math.min(100, Math.round((processed / total) * 100));

          this.detectProgressBar.style.width = `${percent}%`;
          this.detectProgressPercent.textContent = `${percent}%`;
          this.detectProgressCount.textContent = `${processed} / ${total} talks analyzed`;

          if (data.currentTalk) {
            this.detectProgressSub.textContent = `[${data.currentTalk.eventId} #${data.currentTalk.slot}] ${data.currentTalk.speaker} — ${data.currentTalk.title}`;
          }
        } else if (data.status === 'done') {
          clearInterval(this.detectPollTimer);
          this.detectPollTimer = null;
          this.latestDetectionResults = data.results || [];
          this.showDetectionResults(data);
        } else if (data.status === 'cancelled') {
          clearInterval(this.detectPollTimer);
          this.detectPollTimer = null;
          this.closeDetectModal();
        } else if (data.status === 'error') {
          clearInterval(this.detectPollTimer);
          this.detectPollTimer = null;
          alert(`Language detection failed: ${data.error || 'Unknown error'}`);
          this.closeDetectModal();
        }
      } catch (e) {
        console.error('Progress poll error:', e);
      }
    }, 600);
  }

  async cancelDetection() {
    if (this.currentDetectJobId) {
      try {
        await fetch('/api/create-archive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'cancel-detect-languages',
            jobId: this.currentDetectJobId
          })
        });
      } catch (e) {
        console.error('Cancel error:', e);
      }
    }
    this.closeDetectModal();
  }

  showDetectionResults(data) {
    this.detectStepProgress.classList.add('hidden');
    this.detectStepComplete.classList.remove('hidden');

    const results = data.results || [];
    const summary = data.summary || {};
    const totalCount = results.length;

    this.detectCompleteSummaryText.textContent = `Successfully analyzed ${totalCount} talks across the archive.`;

    // Render summary pills
    let pillsHtml = '';
    const flagMap = {
      'German': '🇩🇪',
      'English': '🇬🇧',
      'French': '🇫🇷',
      'Spanish': '🇪🇸',
      'Italian': '🇮🇹',
      'Japanese': '🇯🇵',
      'Dutch': '🇳🇱',
      'Portuguese': '🇵🇹'
    };

    Object.entries(summary).sort((a, b) => b[1] - a[1]).forEach(([lang, count]) => {
      if (lang === '_inconclusive') return;
      const flag = flagMap[lang] || '🌐';
      pillsHtml += `<span style="background: rgba(255,255,255,0.06); border: 1px solid var(--border-medium); padding: 4px 10px; border-radius: 20px; font-weight: 600; color: var(--text-primary); font-size: 13px;">${flag} ${lang}: <strong>${count}</strong></span>`;
    });

    if (summary._inconclusive) {
      pillsHtml += `<span style="background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.4); padding: 4px 10px; border-radius: 20px; font-weight: 600; color: #f59e0b; font-size: 13px;">⚠️ Inconclusive: <strong>${summary._inconclusive}</strong></span>`;
    }

    if (!pillsHtml) {
      pillsHtml = `<span style="color: var(--text-muted); font-size: 13px;">No new languages detected.</span>`;
    }
    this.detectSummaryPills.innerHTML = pillsHtml;

    // Render scrollable item list
    let listHtml = '<div style="display: flex; flex-direction: column; gap: 8px;">';
    results.forEach(item => {
      const confPct = Math.round((item.confidence || 0) * 100);
      const flag = flagMap[item.detectedLanguage] || '🌐';
      let langBadge = '';
      if (item.detectedLanguage) {
        if (item.isInconclusive) {
          langBadge = `<span style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 11px;">${flag} ${item.detectedLanguage} (${confPct}% - ⚠️ Inconclusive)</span>`;
        } else {
          langBadge = `<span style="background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 11px;">${flag} ${item.detectedLanguage} (${confPct}%)</span>`;
        }
      } else if (item.hasAudio) {
        langBadge = `<span style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 11px;">⚠️ Inconclusive</span>`;
      } else {
        langBadge = `<span style="background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 11px;">No Audio</span>`;
      }

      listHtml += `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,0.04);">
          <div style="flex: 1; min-width: 0;">
            <div style="font-weight: 600; color: var(--text-primary); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              [${item.eventId} #${item.slot}] ${this._escapeHtml(item.speaker)}
            </div>
            <div style="font-size: 11px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${this._escapeHtml(item.title || 'Untitled')}
            </div>
          </div>
          <div>${langBadge}</div>
        </div>
      `;
    });
    listHtml += '</div>';
    this.detectResultsScroll.innerHTML = listHtml;
  }

  async applyDetectionResults() {
    if (!this.latestDetectionResults || !this.currentArchive) {
      this.closeDetectModal();
      return;
    }

    let updatedCount = 0;
    let inconclusiveCount = 0;
    this.latestDetectionResults.forEach(item => {
      const ev = (this.currentArchive.events || []).find(e => e.id === item.eventId);
      if (ev && ev.talks) {
        const talk = ev.talks[item.talkIndex] || ev.talks.find(t => t.slot === item.slot);
        if (talk) {
          if (item.detectedLanguage) {
            talk.language = item.detectedLanguage;
            updatedCount++;
          }
          talk.languageInconclusive = Boolean(item.isInconclusive);
          talk.languageConfidence = item.confidence;
          talk.languageSnippet = item.snippet;
          if (item.isInconclusive) {
            inconclusiveCount++;
          }
        }
      }
    });

    this.closeDetectModal();
    this.renderEditor();
    this._setDirtyState();
    await this.saveCurrentArchive();
    const extraMsg = inconclusiveCount > 0 ? ` (${inconclusiveCount} flagged as inconclusive)` : '';
    this.showToast(`Applied detected languages to ${updatedCount} talks${extraMsg}!`);
  }

  _generateImpressumTexts(contact) {
    const name = contact.name || 'PechaKucha Organizer';
    const org = contact.organization ? contact.organization + '\n' : '';
    const addr = contact.address ? contact.address + '\n' : '';
    const email = contact.email ? contact.email : '';
    const phone = contact.phone ? contact.phone : '';
    const web = contact.website ? contact.website : '';

    const de = `### Angaben gemäß § 5 DDG\n\n` +
      `**${name}**\n` +
      `${org}${addr}\n` +
      `**Kontakt:**\n` +
      `${email ? '- E-Mail: ' + email + '\n' : ''}` +
      `${phone ? '- Telefon: ' + phone + '\n' : ''}` +
      `${web ? '- Website: [' + web + '](' + web + ')\n' : ''}\n` +
      `---\n\n` +
      `### Haftungsausschluss (Disclaimer)\n\n` +
      `#### Haftung für Inhalte\n` +
      `Die Inhalte dieser Seiten wurden mit größter Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte können wir jedoch keine Gewähr übernehmen. Als Diensteanbieter sind wir gemäß § 7 Abs. 1 DDG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich.\n\n` +
      `#### Haftung für Links\n` +
      `Unser Angebot enthält ggf. Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der Seiten verantwortlich.\n\n` +
      `#### Urheberrecht\n` +
      `Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Die Urheberrechte der gezeigten Vorträge, Audioaufnahmen und Folien liegen bei den jeweiligen Vortragenden und Urhebern.`;

    const en = `### Legal Notice (Information pursuant to Section 5 DDG)\n\n` +
      `**${name}**\n` +
      `${org}${addr}\n` +
      `**Contact:**\n` +
      `${email ? '- Email: ' + email + '\n' : ''}` +
      `${phone ? '- Phone: ' + phone + '\n' : ''}` +
      `${web ? '- Website: [' + web + '](' + web + ')\n' : ''}\n` +
      `---\n\n` +
      `### Disclaimer\n\n` +
      `#### Liability for Content\n` +
      `The contents of our pages have been created with the greatest care. However, we cannot guarantee the accuracy, completeness, or topicality of the content. As a service provider, we are responsible for our own content on these pages under general statutory provisions.\n\n` +
      `#### Liability for External Links\n` +
      `Our website may contain links to external third-party websites over whose content we have no control. Therefore, we cannot accept any liability for such third-party content. The respective provider or operator of the linked pages is always responsible for their content.\n\n` +
      `#### Copyright\n` +
      `The content and works published on this website are subject to copyright law. The copyright for presentations, audio recordings, and slide imagery remains with the respective speakers and creators.`;

    const fr = `### Mentions Légales\n\n` +
      `**${name}**\n` +
      `${org}${addr}\n` +
      `**Contact :**\n` +
      `${email ? '- E-mail : ' + email + '\n' : ''}` +
      `${phone ? '- Téléphone : ' + phone + '\n' : ''}` +
      `${web ? '- Site web : [' + web + '](' + web + ')\n' : ''}\n` +
      `---\n\n` +
      `### Avis de non-responsabilité\n\n` +
      `#### Responsabilité relative aux contenus\n` +
      `Les contenus de notre site ont été élaborés avec le plus grand soin. Toutefois, nous ne pouvons garantir l'exactitude, l'exhaustivité ni l'actualité des contenus.\n\n` +
      `#### Droits d'auteur\n` +
      `Les droits sur les présentations, enregistrements sonores et photographies restent la propriété exclusive de leurs auteurs respectifs.`;

    const es = `### Aviso Legal\n\n` +
      `**${name}**\n` +
      `${org}${addr}\n` +
      `**Contacto:**\n` +
      `${email ? '- Correo electrónico: ' + email + '\n' : ''}` +
      `${phone ? '- Teléfono: ' + phone + '\n' : ''}` +
      `${web ? '- Sitio web : [' + web + '](' + web + ')\n' : ''}\n` +
      `---\n\n` +
      `### Descargo de responsabilidad\n\n` +
      `#### Responsabilidad de los contenidos\n` +
      `Los contenidos de este sitio web han sido elaborados con el máximo esmero. No obstante, no podemos garantizar su total exactitud, integridad o actualidad.\n\n` +
      `#### Propiedad intelectual\n` +
      `Los contenidos publicados en este sitio web están protegidos por derechos de autor. Los derechos de las presentaciones, audios e imágenes pertenecen a sus respectivos ponentes y autores.`;

    return { de, en, fr, es };
  }

  _generatePrivacyTexts(siteName, contact) {
    const name = contact.name || 'die im Impressum angegebene Person';
    const email = contact.email ? `(${contact.email})` : '';

    const de = `### Datenschutzerklärung\n\n` +
      `Wir nehmen den Schutz Ihrer persönlichen Daten sehr ernst. Nachfolgend informieren wir Sie über die Verarbeitung personenbezogener Daten bei der Nutzung dieses PechaKucha-Archivs.\n\n` +
      `#### 1. Verantwortliche Stelle\n` +
      `Verantwortlich für die Datenverarbeitung auf dieser Website ist ${name} ${email} gemäß den Angaben im Impressum.\n\n` +
      `#### 2. Bereitstellung der Website und Server-Logfiles\n` +
      `Beim Aufrufen dieser statischen Website werden durch den Webserver automatisch technische Verbindungsinformationen erhoben und temporär in Server-Logfiles gespeichert:\n` +
      `- IP-Adresse des anfragenden Rechners (in der Regel anonymisiert)\n` +
      `- Datum und Uhrzeit des Zugriffs\n` +
      `- Name und URL der abgerufenen Datei\n` +
      `- Übertragene Datenmenge und Zugriffsstatus (HTTP-Statuscode)\n` +
      `- Browsertyp und Betriebssystem\n\n` +
      `Die Verarbeitung erfolgt auf Grundlage unseres berechtigten Interesses an einem sicheren und stabilen Betrieb der Website (Art. 6 Abs. 1 lit. f DSGVO).\n\n` +
      `#### 3. Keine Tracking-Cookies & kein Nutzertracking\n` +
      `Diese Website verwendet **keine** Tracking-Cookies, Werbecookies oder Analysewerkzeuge (wie Google Analytics). Es werden keine Nutzungsprofile erstellt.\n\n` +
      `#### 4. Lokaler Speicher (Local Storage)\n` +
      `Zur Speicherung Ihrer bevorzugten Spracheinstellung wird der lokale Speicher Ihres Browsers (\`localStorage\`) verwendet. Hierbei werden keine personenbezogenen Daten übermittelt oder auf unseren Servern gespeichert.\n\n` +
      `#### 5. Externe Schriftarten (Google Fonts)\n` +
      `Zur typografischen Darstellung werden Google Fonts eingebunden. Beim Laden der Schriftarten wird eine technische Verbindung zu den Servern von Google hergestellt.\n\n` +
      `#### 6. Ihre Rechte\n` +
      `Sie haben nach der DSGVO (Art. 15–21 DSGVO) das Recht auf Auskunft über Ihre personenbezogenen Daten sowie auf Berichtigung, Löschung oder Einschränkung der Verarbeitung.`;

    const en = `### Privacy Policy\n\n` +
      `We take the protection of your personal data very seriously. Below, we inform you about the processing of personal data when browsing this PechaKucha Archive.\n\n` +
      `#### 1. Data Controller\n` +
      `The responsible party for data processing on this website is indicated in the Legal Notice (Impressum).\n\n` +
      `#### 2. Static Hosting & Server Log Files\n` +
      `When accessing this static website, the web server automatically collects and temporarily stores technical connection data in server log files:\n` +
      `- IP address (anonymized where applicable)\n` +
      `- Date and time of access\n` +
      `- Name and URL of the retrieved resource\n` +
      `- Data volume transmitted and HTTP status code\n` +
      `- Browser type and operating system\n\n` +
      `The legal basis for this processing is our legitimate interest in the secure and reliable operation of the website (Art. 6(1)(f) GDPR).\n\n` +
      `#### 3. No Tracking Cookies & No User Tracking\n` +
      `This website uses **zero tracking cookies**, advertising cookies, or analytics services (such as Google Analytics). No user behavior profiles are created.\n\n` +
      `#### 4. Client-side Local Storage\n` +
      `To remember your preferred language selection, your browser's \`localStorage\` is used. No personal identifiers are stored or transmitted to our servers.\n\n` +
      `#### 5. Web Fonts (Google Fonts)\n` +
      `Google Fonts are referenced for typography. Loading fonts establishes a technical connection to Google servers.\n\n` +
      `#### 6. Your Rights\n` +
      `You have the right under the GDPR (Articles 15–21) to request access to, rectification, erasure, or restriction of processing of your personal data.`;

    const fr = `### Politique de Confidentialité\n\n` +
      `La protection de vos données personnelles est une priorité. Voici les informations relatives au traitement des données lors de l'utilisation de cette archive PechaKucha.\n\n` +
      `#### 1. Responsable du traitement\n` +
      `Le responsable du traitement des données est la personne ou entité mentionnée dans les mentions légales.\n\n` +
      `#### 2. Hébergement statique et journaux de serveur\n` +
      `Lors de la consultation de ce site statique, le serveur enregistre automatiquement des données techniques de connexion (adresse IP anonymisée, date/heure, fichiers consultés). Base juridique : Art. 6(1)(f) RGPD.\n\n` +
      `#### 3. Absence de cookies de suivi\n` +
      `Ce site n'utilise **aucun cookie de suivi**, ni outil d'analyse publicitaire.\n\n` +
      `#### 4. Stockage local (localStorage)\n` +
      `Le choix de la langue d'affichage est conservé localement dans votre navigateur (\`localStorage\`) sans transfert de données personnelles vers nos serveurs.\n\n` +
      `#### 5. Vos droits\n` +
      `Conformément au RGPD (articles 15 à 21), vous disposez d'un droit d'accès, de rectification et d'effacement de vos données personnelles.`;

    const es = `### Política de Privacidad\n\n` +
      `La protección de sus datos personales es fundamental para nosotros. A continuación, le informamos sobre el tratamiento de datos en este archivo PechaKucha.\n\n` +
      `#### 1. Responsable del tratamiento\n` +
      `El responsable del tratamiento de los datos es la persona o entidad indicada en el Aviso Legal.\n\n` +
      `#### 2. Alojamiento estático y registros del servidor\n` +
      `Al acceder a este sitio web estático, el servidor registra de forma automática datos técnicos de conexión (dirección IP anonimizada, fecha y hora, archivos solicitados). Base legal: Art. 6(1)(f) RGPD.\n\n` +
      `#### 3. Sin cookies de seguimiento\n` +
      `Este sitio web **no utiliza cookies de seguimiento**, publicidad ni herramientas analíticas como Google Analytics.\n\n` +
      `#### 4. Almacenamiento local (localStorage)\n` +
      `Para recordar su preferencia de idioma, se utiliza el almacenamiento local del navegador (\`localStorage\`) sin almacenar datos personales en el servidor.\n\n` +
      `#### 5. Derechos del usuario\n` +
      `De conformidad con el RGPD (artículos 15 a 21), usted tiene derecho a solicitar el acceso, rectificación o supresión de sus datos personales.`;

    return { de, en, fr, es };
  }

  _generateDefaultArchiveDescriptions() {
    return {
      de: '20 Bilder × 20 Sekunden. Vorträge aus dem PechaKucha-Archiv entdecken und anhören.',
      en: '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.',
      fr: '20 images × 20 secondes. Découvrez et écoutez les présentations des archives PechaKucha.',
      es: '20 imágenes × 20 segundos. Explora y escucha charlas grabadas del archivo PechaKucha.'
    };
  }

  _generateAboutTexts(siteName) {
    const name = siteName || 'PechaKucha Archive';

    const de = `### Über ${name}\n\n` +
      `Willkommen im PechaKucha-Vortragsarchiv!\n\n` +
      `PechaKucha (japanisch für „Geplauder“) ist ein weltweites Präsentationsformat: **20 Bilder × 20 Sekunden**. Jeder Vortragende zeigt 20 Folien, die jeweils exakt 20 Sekunden lang automatisch wechseln (Gesamtlänge: 6 Minuten und 40 Sekunden).\n\n` +
      `Dieses Archiv bewahrt die kreativen, inspirierenden und vielfältigen Vorträge unserer lokalen PechaKucha-Nächte und macht sie jederzeit abrufbar.\n\n` +
      `#### Mitwirkende & Credits\n` +
      `- **Veranstalter & Kuration:** PechaKucha Team\n` +
      `- **Aufnahmen & Medien:** Mit freundlicher Genehmigung der Vortragenden und Fotografen.`;

    const en = `### About ${name}\n\n` +
      `Welcome to the PechaKucha Presentation Archive!\n\n` +
      `PechaKucha (Japanese for "chit-chat") is a global presentation format: **20 images × 20 seconds**. Each presenter shows 20 slides, advancing automatically every 20 seconds (total duration: 6 minutes 40 seconds).\n\n` +
      `This archive preserves the creative, inspiring, and diverse talks presented at our local PechaKucha events, making them accessible to audiences everywhere.\n\n` +
      `#### Credits & Acknowledgements\n` +
      `- **Organizers & Curation:** PechaKucha Team\n` +
      `- **Recordings & Media:** Courtesy of the respective presenters and creators.`;

    const fr = `### À propos de ${name}\n\n` +
      `Bienvenue dans les archives de présentations PechaKucha !\n\n` +
      `PechaKucha est un format de présentation dynamique : **20 images × 20 secondes**. Chaque intervenant dispose de 20 diapositives qui défilent automatiquement toutes les 20 secondes (durée totale : 6 minutes et 40 secondes).\n\n` +
      `Cette archive rassemble les présentations inspirantes présentées lors de nos soirées PechaKucha.\n\n` +
      `#### Crédits\n` +
      `- **Organisation & Curation :** Équipe PechaKucha\n` +
      `- **Enregistrements :** Avec l'aimable autorisation des intervenants.`;

    const es = `### Acerca de ${name}\n\n` +
      `¡Bienvenido al archivo de presentaciones PechaKucha!\n\n` +
      `PechaKucha es un formato de presentación dinámico: **20 imágenes × 20 segundos**. Cada ponente expone 20 diapositivas que avanzan automáticamente cada 20 segundos (duración total: 6 minutos y 40 segundos).\n\n` +
      `Este archivo recopila las charlas creativas e inspiradoras de nuestros eventos PechaKucha para disfrutarlas en cualquier momento.\n\n` +
      `#### Créditos\n` +
      `- **Organización y Comisariado:** Equipo PechaKucha\n` +
      `- **Grabaciones y Fotografías:** Cortesía de los ponentes y autores.`;

    return { de, en, fr, es };
  }

  _generateDefaultContactTexts() {
    return {
      de: {
        title: 'Kontaktieren Sie uns',
        description: 'Haben Sie Fragen, Feedback oder möchten Sie einen Vortrag halten? Schreiben Sie uns eine Nachricht.',
        submitButton: 'Nachricht senden',
        topics: [
          'Allgemeine Anfrage',
          'Vortrag halten / Sprecher',
          'Mithilfe / Organisation',
          'Partnerschaft & Sponsoring',
          'Sonstiges'
        ],
        successTitle: 'Nachricht gesendet!',
        successMessage: 'Vielen Dank für Ihre Nachricht. Wir werden uns schnellstmöglich bei Ihnen melden.',
        resetButton: 'Weitere Nachricht senden',
        errorMessage: 'Beim Senden Ihrer Nachricht ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.'
      },
      en: {
        title: 'Contact Us',
        description: 'Have a question, feedback, or want to give a presentation? Send us a message.',
        submitButton: 'Send Message',
        topics: [
          'General Inquiry',
          'Speaking / Presenting',
          'Volunteering',
          'Partnership & Sponsoring',
          'Other'
        ],
        successTitle: 'Message Sent!',
        successMessage: 'Thank you for reaching out. We will get back to you as soon as possible.',
        resetButton: 'Send another message',
        errorMessage: 'An error occurred while sending your message. Please try again.'
      },
      fr: {
        title: 'Contactez-nous',
        description: 'Vous avez une question, une remarque ou souhaitez faire une présentation ? Envoyez-nous un message.',
        submitButton: 'Envoyer le message',
        topics: [
          'Demande générale',
          'Présentation / Intervenant',
          'Bénévolat',
          'Partenariat & Sponsoring',
          'Autre'
        ],
        successTitle: 'Message envoyé !',
        successMessage: 'Merci pour votre message. Nous vous répondrons dans les plus brefs délais.',
        resetButton: 'Envoyer un autre message',
        errorMessage: 'Une erreur s\'est produite lors de l\'envoi de votre message. Veuillez réessayer.'
      },
      es: {
        title: 'Contáctanos',
        description: '¿Tienes alguna pregunta, comentario o quieres dar una charla? Envíanos un mensaje.',
        submitButton: 'Enviar mensaje',
        topics: [
          'Consulta general',
          'Ser ponente / Presentación',
          'Voluntariado',
          'Patrocinio y colaboración',
          'Otro'
        ],
        successTitle: '¡Mensaje enviado!',
        successMessage: 'Gracias por contactarnos. Nos pondremos en contacto contigo lo antes posible.',
        resetButton: 'Enviar otro mensaje',
        errorMessage: 'Ocurrió un error al enviar tu mensaje. Por favor intenta de nuevo.'
      }
    };
  }

  async _autoTranslateText(text, srcLang, targetLangs = ['de', 'en', 'fr', 'es']) {
    if (!text || !text.trim()) {
      return Array.isArray(targetLangs) ? {} : text;
    }
    const targets = Array.isArray(targetLangs) ? targetLangs : [targetLangs];
    try {
      const resp = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'auto-translate',
          text: text.trim(),
          sourceLang: srcLang,
          targetLangs: targets
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.success && data.translations) {
          if (!Array.isArray(targetLangs)) {
            return data.translations[targetLangs] || text;
          }
          return data.translations;
        }
      }
    } catch (err) {
      console.warn('Auto-translate request failed:', err);
    }

    // Fallback if translation fails
    if (!Array.isArray(targetLangs)) {
      return text;
    }
    const fallback = {};
    targets.forEach(l => { fallback[l] = text; });
    return fallback;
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
      btn.setAttribute('title', isActive 
        ? 'Settings panel collapsed — Click to expand' 
        : 'Switch to section and expand');
    }
  }

  showToast(msg) {
    if (!this.toastSave) return;
    this.toastMessage.textContent = msg;
    this.toastSave.classList.remove('hidden');

    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastSave.classList.add('hidden');
    }, 3500);
  }

  // ==========================================
  // MANAGER STYLING & THEME METHODS
  // ==========================================

  openStylingModal() {
    if (typeof window !== 'undefined' && window.PKToolsStyling) {
      window.PKToolsStyling.openModal();
      return;
    }
    if (!this.modalManagerStyling) return;

    const schemeRadio = document.querySelector(`input[name="manager-color-scheme"][value="${this.managerColorScheme}"]`);
    if (schemeRadio) schemeRadio.checked = true;

    const modeRadio = document.querySelector(`input[name="manager-theme-mode"][value="${this.managerThemeMode}"]`);
    if (modeRadio) modeRadio.checked = true;

    const styleRadio = document.querySelector(`input[name="manager-theme-style"][value="${this.managerThemeStyle}"]`);
    if (styleRadio) styleRadio.checked = true;

    this.modalManagerStyling.classList.remove('hidden');
  }

  closeStylingModal() {
    if (typeof window !== 'undefined' && window.PKToolsStyling) {
      window.PKToolsStyling.closeModal();
    }
    if (this.modalManagerStyling) {
      this.modalManagerStyling.classList.add('hidden');
    }
  }

  applyManagerTheme(colorScheme, themeStyle, themeMode, showToast = false) {
    if (typeof window !== 'undefined' && window.PKToolsStyling) {
      window.PKToolsStyling.applyTheme({
        colorScheme: colorScheme,
        themeStyle: themeStyle,
        themeMode: themeMode,
        showToast: showToast
      });
      return;
    }

    this.managerColorScheme = colorScheme || this.managerColorScheme || 'red';
    this.managerThemeStyle = themeStyle || this.managerThemeStyle || 'standard';
    this.managerThemeMode = themeMode || this.managerThemeMode || 'dark';

    const effectiveTheme = (this.managerThemeStyle === 'retro')
      ? `retro-${this.managerColorScheme}`
      : this.managerColorScheme;

    const resolvedMode = (this.managerThemeMode === 'auto')
      ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
      : this.managerThemeMode;

    document.documentElement.setAttribute('data-theme', effectiveTheme);
    document.documentElement.setAttribute('data-theme-style', this.managerThemeStyle);
    document.documentElement.setAttribute('data-color', this.managerColorScheme);
    document.documentElement.setAttribute('data-mode', resolvedMode);
    document.documentElement.setAttribute('data-theme-mode', this.managerThemeMode);
    document.body.classList.toggle('theme-light', resolvedMode === 'light');
    document.body.classList.toggle('theme-dark', resolvedMode === 'dark');

    try {
      localStorage.setItem('pk_manager_color_scheme', this.managerColorScheme);
      localStorage.setItem('pk_manager_theme_style', this.managerThemeStyle);
      localStorage.setItem('pk_manager_theme_mode', this.managerThemeMode);
    } catch (e) {}

    if (showToast) {
      const schemeName = this.managerColorScheme.charAt(0).toUpperCase() + this.managerColorScheme.slice(1);
      const styleName = (this.managerThemeStyle === 'retro') ? 'Retro CRT' : 'Standard Modern';
      const modeName = (this.managerThemeMode === 'auto') ? 'Auto' : (this.managerThemeMode === 'light' ? 'Light' : 'Dark');
      this.showToast(`Applied ${schemeName} • ${modeName} (${styleName}) styling to Manager`);
    }
  }

  // ==========================================
  // SFTP & REMOTE PUBLISH METHODS
  // ==========================================

  _parseConnectionUrl(rawUrl) {
    if (!rawUrl) return null;
    const str = rawUrl.trim();
    if (str.includes('://')) {
      try {
        const u = new URL(str);
        return {
          protocol: u.protocol.replace(':', '').toLowerCase(),
          host: u.hostname,
          port: u.port || (u.protocol.startsWith('ftp') ? '21' : '22'),
          username: decodeURIComponent(u.username || ''),
          password: decodeURIComponent(u.password || ''),
          remotePath: decodeURIComponent(u.pathname || '')
        };
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  _loadPublishConfig(slug) {
    if (!slug) return;
    let raw = null;
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        raw = localStorage.getItem(`pk_pub_cfg_${slug}`) || localStorage.getItem('pk_pub_cfg_default');
      }
    } catch (e) {
      console.warn('localStorage unavailable when loading publish config:', e);
    }
    if (!raw) {
      if (this.publishRemotePath) {
        this.publishRemotePath.value = `/var/www/html/sites/${slug}/`;
      }
      if (this.publishRemoveHidden) {
        this.publishRemoveHidden.checked = true;
      }
      this._updatePublishSanityNotice();
      return;
    }
    try {
      const cfg = JSON.parse(raw);
      if (this.publishProtocol && cfg.protocol) this.publishProtocol.value = cfg.protocol;
      if (this.publishSftpHost && cfg.host) this.publishSftpHost.value = cfg.host;
      if (this.publishSftpPort) this.publishSftpPort.value = cfg.port || (cfg.protocol === 'ftp' ? '21' : '22');
      if (this.publishRemotePath) this.publishRemotePath.value = cfg.remotePath || `/var/www/html/sites/${slug}/`;
      if (this.publishSftpUser && cfg.username) this.publishSftpUser.value = cfg.username;
      if (this.publishSftpPassword && cfg.password) this.publishSftpPassword.value = cfg.password;
      if (this.publishSftpKey && cfg.keyPath) this.publishSftpKey.value = cfg.keyPath;
      if (this.publishPublicUrl && cfg.publicUrl) this.publishPublicUrl.value = cfg.publicUrl;

      // 1. Sync Mode
      const isIncremental = (cfg.syncMode === 'incremental') || (cfg.incremental !== false);
      if (this.publishModeIncremental) this.publishModeIncremental.checked = isIncremental;
      if (this.publishModeReplace) this.publishModeReplace.checked = !isIncremental;

      // 2. Clean Mirror
      const cleanMirror = (cfg.cleanMirror === true || cfg.cleanMirror === 'yes' || cfg.deleteRemote === true);
      if (this.publishMirrorYes) this.publishMirrorYes.checked = cleanMirror;
      if (this.publishMirrorNo) this.publishMirrorNo.checked = !cleanMirror;

      // 3. Include Components
      if (this.publishIncApp && typeof cfg.includeApp === 'boolean') this.publishIncApp.checked = cfg.includeApp;
      if (this.publishIncData && typeof cfg.includeData === 'boolean') this.publishIncData.checked = cfg.includeData;
      if (this.publishIncMedia && typeof cfg.includeMedia === 'boolean') this.publishIncMedia.checked = cfg.includeMedia;

      // 3b. Remove Hidden Talks & Files from Server (default: true)
      if (this.publishRemoveHidden) {
        this.publishRemoveHidden.checked = (cfg.removeHiddenFromServer !== false);
      }

      // 4. Dry Run Mode
      if (this.publishOptDryRun && typeof cfg.dryRun === 'boolean') this.publishOptDryRun.checked = cfg.dryRun;

      // 5. Password Protection
      const arcPwd = this.currentArchive && this.currentArchive.passwordProtection;
      const isPwdEnabled = (typeof cfg.enablePassword === 'boolean') ? cfg.enablePassword : Boolean(arcPwd && arcPwd.enabled);
      if (this.publishEnablePassword) {
        this.publishEnablePassword.checked = isPwdEnabled;
      }
      if (this.publishPasswordFieldsContainer) {
        this.publishPasswordFieldsContainer.classList.toggle('hidden', !isPwdEnabled);
      }
      if (this.publishPassword) {
        this.publishPassword.value = cfg.password || '';
      }
      if (this.publishPasswordHint) {
        this.publishPasswordHint.value = cfg.passwordHint || (arcPwd && arcPwd.hint) || '';
      }

      this._updatePublishSanityNotice();
    } catch (e) {
      console.warn('Error loading publish config from localStorage:', e);
    }
  }

  _savePublishConfig() {
    if (!this.currentArchive) return;
    const slug = this.currentArchive.archiveSlug;
    let hostVal = this.publishSftpHost ? this.publishSftpHost.value.trim() : '';
    
    // Auto-parse URL if entered in host field
    const parsed = this._parseConnectionUrl(hostVal);
    if (parsed) {
      hostVal = parsed.host;
      if (this.publishSftpHost) this.publishSftpHost.value = parsed.host;
      if (this.publishProtocol && parsed.protocol) this.publishProtocol.value = parsed.protocol;
      if (this.publishSftpPort && parsed.port) this.publishSftpPort.value = parsed.port;
      if (this.publishSftpUser && parsed.username) this.publishSftpUser.value = parsed.username;
      if (this.publishSftpPassword && parsed.password) this.publishSftpPassword.value = parsed.password;
      if (this.publishRemotePath && parsed.remotePath && parsed.remotePath !== '/') this.publishRemotePath.value = parsed.remotePath;
    }

    const cfg = {
      protocol: this.publishProtocol ? this.publishProtocol.value : 'sftp',
      host: hostVal,
      port: this.publishSftpPort ? this.publishSftpPort.value.trim() : '22',
      remotePath: this.publishRemotePath ? this.publishRemotePath.value.trim() : '',
      username: this.publishSftpUser ? this.publishSftpUser.value.trim() : '',
      password: this.publishSftpPassword ? this.publishSftpPassword.value : '',
      keyPath: this.publishSftpKey ? this.publishSftpKey.value.trim() : '',
      publicUrl: this.publishPublicUrl ? this.publishPublicUrl.value.trim() : '',
      syncMode: this.publishModeReplace && this.publishModeReplace.checked ? 'replace_all' : 'incremental',
      incremental: this.publishModeIncremental ? this.publishModeIncremental.checked : true,
      cleanMirror: this.publishMirrorYes ? this.publishMirrorYes.checked : false,
      deleteRemote: this.publishMirrorYes ? this.publishMirrorYes.checked : false,
      includeApp: this.publishIncApp ? this.publishIncApp.checked : true,
      includeData: this.publishIncData ? this.publishIncData.checked : true,
      includeMedia: this.publishIncMedia ? this.publishIncMedia.checked : true,
      removeHiddenFromServer: this.publishRemoveHidden ? this.publishRemoveHidden.checked : true,
      dryRun: this.publishOptDryRun ? this.publishOptDryRun.checked : false,
      enablePassword: this.publishEnablePassword ? this.publishEnablePassword.checked : false,
      password: this.publishPassword ? this.publishPassword.value : '',
      passwordHint: this.publishPasswordHint ? this.publishPasswordHint.value.trim() : ''
    };
    try {
      localStorage.setItem(`pk_pub_cfg_${slug}`, JSON.stringify(cfg));
      // Save global default
      if (cfg.host || cfg.username) {
        localStorage.setItem('pk_pub_cfg_default', JSON.stringify({
          protocol: cfg.protocol,
          host: cfg.host,
          port: cfg.port,
          username: cfg.username,
          password: cfg.password,
          keyPath: cfg.keyPath
        }));
      }
    } catch (e) {
      console.warn('Error saving publish config to localStorage:', e);
    }
  }

  _updatePublishSanityNotice() {
    if (!this.publishSanityNotice || !this.publishSanityNoticeText) return;

    const isIncremental = this.publishModeIncremental ? this.publishModeIncremental.checked : true;
    const isCleanMirror = this.publishMirrorYes ? this.publishMirrorYes.checked : false;
    const incApp = this.publishIncApp ? this.publishIncApp.checked : true;
    const incData = this.publishIncData ? this.publishIncData.checked : true;
    const incMedia = this.publishIncMedia ? this.publishIncMedia.checked : true;
    const removeHidden = this.publishRemoveHidden ? this.publishRemoveHidden.checked : true;
    const isDryRun = this.publishOptDryRun ? this.publishOptDryRun.checked : false;

    // Update Dry Run button text
    if (this.btnPublishSync) {
      if (isDryRun) {
        this.btnPublishSync.innerHTML = '<span>🧪 Run Dry Run Simulation</span>';
      } else {
        this.btnPublishSync.innerHTML = '<span>⚡ Publish &amp; Sync to Remote</span>';
      }
    }

    if (!incApp && !incData && !incMedia) {
      this.publishSanityNotice.style.background = 'rgba(239, 68, 68, 0.15)';
      this.publishSanityNotice.style.borderColor = 'rgba(239, 68, 68, 0.4)';
      this.publishSanityNotice.style.color = '#fca5a5';
      this.publishSanityNoticeText.innerHTML = '<strong>Selection Required:</strong> At least one component (Application, Data &amp; Configuration, or Media) must be selected for synchronization.';
      if (this.btnPublishSync) this.btnPublishSync.disabled = true;
      return;
    }

    if (this.btnPublishSync) this.btnPublishSync.disabled = false;

    if (incData && !incMedia) {
      this.publishSanityNotice.style.background = 'rgba(245, 158, 11, 0.15)';
      this.publishSanityNotice.style.borderColor = 'rgba(245, 158, 11, 0.4)';
      this.publishSanityNotice.style.color = '#fcd34d';
      this.publishSanityNoticeText.innerHTML = '⚠️ <strong>Data &amp; Configuration without Media:</strong> Updating data and settings without media may cause missing slide images or audio files on the remote location if new talks or slides were added. Ensure media files are already present remotely.';
      return;
    }

    if (incApp && !incData && !incMedia) {
      this.publishSanityNotice.style.background = 'rgba(59, 130, 246, 0.15)';
      this.publishSanityNotice.style.borderColor = 'rgba(59, 130, 246, 0.35)';
      this.publishSanityNotice.style.color = '#93c5fd';
      this.publishSanityNoticeText.innerHTML = '⚡ <strong>Rapid App Update:</strong> Only HTML, CSS, JavaScript, and web assets will be updated. Remote data, configuration, and media will remain untouched.';
      return;
    }

    if (isCleanMirror && !incMedia) {
      this.publishSanityNotice.style.background = 'rgba(245, 158, 11, 0.15)';
      this.publishSanityNotice.style.borderColor = 'rgba(245, 158, 11, 0.4)';
      this.publishSanityNotice.style.color = '#fcd34d';
      this.publishSanityNoticeText.innerHTML = '🛡️ <strong>Selective Mirroring:</strong> Clean Remote Mirror will only prune files within selected components (Application/Data &amp; Configuration) to safely preserve remote media.';
      return;
    }

    if (!isIncremental) {
      this.publishSanityNotice.style.background = 'rgba(59, 130, 246, 0.15)';
      this.publishSanityNotice.style.borderColor = 'rgba(59, 130, 246, 0.35)';
      this.publishSanityNotice.style.color = '#93c5fd';
      this.publishSanityNoticeText.innerHTML = '⚡ <strong>Always Replace Remote:</strong> All files will be uploaded and overwritten, bypassing date/size checks.';
      return;
    }

    // Default clean notice
    this.publishSanityNotice.style.background = 'rgba(59, 130, 246, 0.1)';
    this.publishSanityNotice.style.borderColor = 'rgba(59, 130, 246, 0.25)';
    this.publishSanityNotice.style.color = '#93c5fd';
    const hiddenNote = removeHidden ? ' Hidden talks & their remote media will be removed from the server.' : ' Hidden talks & media files will remain on the server.';
    this.publishSanityNoticeText.innerHTML = `<strong>${isDryRun ? 'Dry Run Simulation:' : 'Full Synchronization:'}</strong> Application, Data, and Media are included with ${isIncremental ? 'Incremental transfer' : 'Full Overwrite'}${isCleanMirror ? ' and Clean Mirror pruning' : ''}.${hiddenNote}`;
  }

  async runPublishSanityCheck() {
    if (!this.currentArchive) {
      alert('Please open or load an archive first.');
      return;
    }
    const targetSlug = (this.currentArchive.archiveSlug || this.currentArchive.slug || this.currentArchive.fileName || '').replace(/\.html$/i, '');
    if (!targetSlug) {
      alert('Error: Could not identify the active archive slug.');
      return;
    }

    const btn = this.btnPublishSanityCheck;
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span>⏳ Checking...</span>`;
    }

    try {
      const resp = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish-sanity-check',
          archiveSlug: targetSlug
        })
      });
      const result = await resp.json();
      if (result.success) {
        alert(`🔍 Pre-Publish Sanity Check Results:\n\n${result.summary}`);
      } else {
        alert(`❌ Sanity Check Failed:\n\n${result.error || 'Unknown error'}`);
      }
    } catch (err) {
      alert(`❌ Error running sanity check:\n\n${err.message}`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

  async testPublishConnection() {
    this._savePublishConfig();
    const protocol = this.publishProtocol ? this.publishProtocol.value : 'sftp';
    const host = this.publishSftpHost ? this.publishSftpHost.value.trim() : '';
    const port = this.publishSftpPort ? parseInt(this.publishSftpPort.value, 10) || (protocol === 'ftp' ? 21 : 22) : (protocol === 'ftp' ? 21 : 22);
    const username = this.publishSftpUser ? this.publishSftpUser.value.trim() : '';
    const password = this.publishSftpPassword ? this.publishSftpPassword.value : '';
    const keyPath = this.publishSftpKey ? this.publishSftpKey.value.trim() : '';
    const remotePath = this.publishRemotePath ? this.publishRemotePath.value.trim() : '';

    if (!host) {
      alert('Please enter the Server Address / Host (e.g. sftp.yourserver.com).');
      if (this.publishSftpHost) this.publishSftpHost.focus();
      return;
    }

    const btn = this.btnPublishTestConn;
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span>⏳ Testing Connection...</span>`;
    }

    try {
      const resp = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish-test-connection',
          protocol,
          host,
          port,
          username,
          password,
          keyPath,
          remotePath
        })
      });
      const text = await resp.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch (parseErr) {
        throw new Error(`Server returned unexpected response (status ${resp.status}). If your python server was started before this update, please restart it with 'python3 scripts/serve.py'.`);
      }

      if (result.success) {
        this.showToast('✓ Connection Successful!');
        alert(`✓ Connection Succeeded!\n\n${result.message || 'Server is reachable and responding.'}`);
      } else {
        alert(`❌ Connection Test Failed:\n\n${result.error || 'Unknown error'}`);
      }
    } catch (err) {
      alert(`❌ Error while testing connection:\n\n${err.message}`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

  async startPublishSync() {
    if (this._publishPollTimer) {
      clearTimeout(this._publishPollTimer);
      this._publishPollTimer = null;
    }
    this.currentPublishJobId = null;

    if (!this.currentArchive) {
      alert('Please open or load an archive first.');
      return;
    }
    this._savePublishConfig();

    const targetSlug = (this.currentArchive.archiveSlug || this.currentArchive.slug || this.currentArchive.fileName || '').replace(/\.html$/i, '');
    if (!targetSlug) {
      alert('Error: Could not identify the active archive slug to publish.');
      return;
    }

    const protocol = this.publishProtocol ? this.publishProtocol.value : 'ftps';
    const host = this.publishSftpHost ? this.publishSftpHost.value.trim() : '';
    const port = this.publishSftpPort ? parseInt(this.publishSftpPort.value, 10) || (protocol === 'sftp' ? 22 : 21) : (protocol === 'sftp' ? 22 : 21);
    const username = this.publishSftpUser ? this.publishSftpUser.value.trim() : '';
    const password = this.publishSftpPassword ? this.publishSftpPassword.value : '';
    const keyPath = this.publishSftpKey ? this.publishSftpKey.value.trim() : '';
    const remotePath = this.publishRemotePath ? this.publishRemotePath.value.trim() : '';
    const publicUrl = this.publishPublicUrl ? this.publishPublicUrl.value.trim() : '';

    if (!host) {
      alert('Please enter the Server Address / Host in the Publish settings.');
      if (this.publishSftpHost) this.publishSftpHost.focus();
      return;
    }

    // Open Modal and reset UI
    if (this.modalPublishSync) {
      this.modalPublishSync.classList.remove('hidden');
    }
    if (this.publishProgressStatus) {
      this.publishProgressStatus.textContent = `Connecting to ${protocol.toUpperCase()} server...`;
      this.publishProgressStatus.style.color = '#fff';
    }
    if (this.publishProgressPercent) this.publishProgressPercent.textContent = '0%';
    if (this.publishProgressBar) {
      this.publishProgressBar.style.width = '0%';
      this.publishProgressBar.style.background = 'linear-gradient(90deg, #3b82f6, #60a5fa)';
    }
    if (this.publishProgressDetail) this.publishProgressDetail.textContent = `Deploying via ${protocol.toUpperCase()} to ${username ? username + '@' : ''}${host}:${port}/${remotePath}`;
    if (this.publishProgressCount) this.publishProgressCount.textContent = 'Preparing files...';
    if (this.publishLogStream) this.publishLogStream.textContent = `Starting ${protocol.toUpperCase()} deployment process for '${targetSlug}'...\n`;
    if (this.btnCancelPublishJob) this.btnCancelPublishJob.classList.remove('hidden');
    if (this.btnDonePublishModal) this.btnDonePublishModal.classList.add('hidden');
    if (this.btnOpenPublishedUrl) this.btnOpenPublishedUrl.classList.add('hidden');

    const incAppEl = document.getElementById('publish-inc-app') || this.publishIncApp;
    const incDataEl = document.getElementById('publish-inc-data') || this.publishIncData;
    const incMediaEl = document.getElementById('publish-inc-media') || this.publishIncMedia;
    const modeReplEl = document.getElementById('publish-mode-replace') || this.publishModeReplace;
    const modeIncrEl = document.getElementById('publish-mode-incremental') || this.publishModeIncremental;
    const mirrorYesEl = document.getElementById('publish-mirror-yes') || this.publishMirrorYes;
    const removeHiddenEl = document.getElementById('publish-remove-hidden') || this.publishRemoveHidden;
    const dryRunEl = document.getElementById('publish-opt-dryrun') || this.publishOptDryRun;

    const incApp = incAppEl ? !!incAppEl.checked : true;
    const incData = incDataEl ? !!incDataEl.checked : false;
    const incMedia = incMediaEl ? !!incMediaEl.checked : false;
    const syncMode = (modeReplEl && modeReplEl.checked) ? 'replace_all' : 'incremental';
    const isIncremental = (syncMode === 'incremental');
    const cleanMirror = mirrorYesEl ? !!mirrorYesEl.checked : false;
    const removeHiddenFromServer = removeHiddenEl ? !!removeHiddenEl.checked : true;
    const isDryRun = dryRunEl ? !!dryRunEl.checked : false;

    console.log(`[PK Publish] Starting sync for '${targetSlug}': App=${incApp}, Data=${incData}, Media=${incMedia}, Mode=${syncMode}, RemoveHidden=${removeHiddenFromServer}, DryRun=${isDryRun}`);

    try {
      const resp = await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish-sync',
          archiveSlug: targetSlug,
          host,
          port,
          username,
          password,
          keyPath,
          remotePath,
          options: {
            protocol,
            syncMode,
            incremental: isIncremental,
            cleanMirror,
            deleteRemote: cleanMirror,
            includeApp: incApp,
            includeData: incData,
            includeMedia: incMedia,
            removeHiddenFromServer,
            dryRun: isDryRun
          }
        })
      });

      const text = await resp.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch (parseErr) {
        throw new Error(`Server returned unexpected response (status ${resp.status}): ${text.substring(0, 100)}`);
      }

      if (!result.success) {
        throw new Error(result.error || 'Failed to initiate sync job');
      }

      this.currentPublishJobId = result.jobId;
      this._pollPublishProgress(result.jobId);

    } catch (err) {
      if (this.publishProgressStatus) {
        this.publishProgressStatus.textContent = 'Deployment Failed';
        this.publishProgressStatus.style.color = '#ef4444';
      }
      if (this.publishProgressDetail) {
        this.publishProgressDetail.textContent = err.message;
        this.publishProgressDetail.style.color = '#f87171';
      }
      if (this.publishLogStream) this.publishLogStream.textContent += `\n[ERROR] ${err.message}\n`;
      if (this.btnCancelPublishJob) this.btnCancelPublishJob.classList.add('hidden');
      if (this.btnDonePublishModal) this.btnDonePublishModal.classList.remove('hidden');
    }
  }

  _pollPublishProgress(jobId) {
    if (this._publishPollTimer) clearTimeout(this._publishPollTimer);

    const poll = async () => {
      try {
        const resp = await fetch('/api/create-archive', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'publish-status', jobId })
        });
        const text = await resp.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch (e) {
          this._publishPollTimer = setTimeout(poll, 1000);
          return;
        }

        if (!data.success || !data.job) {
          if (this.publishProgressStatus) {
            this.publishProgressStatus.textContent = '❌ Sync Error';
            this.publishProgressStatus.style.color = '#ef4444';
          }
          if (this.publishProgressDetail) {
            this.publishProgressDetail.textContent = data.error || 'Failed to get sync job status';
          }
          if (this.publishLogStream) {
            this.publishLogStream.textContent += `\n[ERROR] ${data.error || 'Job not found'}\n`;
          }
          if (this.btnCancelPublishJob) this.btnCancelPublishJob.classList.add('hidden');
          if (this.btnDonePublishModal) this.btnDonePublishModal.classList.remove('hidden');
          return;
        }

        const job = data.job;
        const pct = job.percent || 0;
        if (this.publishProgressPercent) this.publishProgressPercent.textContent = `${pct}%`;
        if (this.publishProgressBar) this.publishProgressBar.style.width = `${pct}%`;

        if (job.currentFile && this.publishProgressDetail) {
          this.publishProgressDetail.textContent = job.currentFile;
        }

        if (this.publishProgressCount) {
          const filesCount = `${job.filesTransferred || 0} / ${job.totalFiles || 0} files`;
          const mbTransferred = ((job.bytesTransferred || 0) / (1024 * 1024)).toFixed(1);
          const mbTotal = ((job.totalBytes || 0) / (1024 * 1024)).toFixed(1);
          this.publishProgressCount.textContent = `${filesCount} (${mbTransferred} / ${mbTotal} MB)`;
        }

        if (this.publishLogStream && Array.isArray(job.logs)) {
          this.publishLogStream.textContent = job.logs.join('\n');
          this.publishLogStream.scrollTop = this.publishLogStream.scrollHeight;
        }

        if (job.status === 'completed') {
          if (this.publishProgressStatus) {
            this.publishProgressStatus.textContent = '✓ Synchronization Complete!';
            this.publishProgressStatus.style.color = '#10b981';
          }
          if (this.publishProgressBar) {
            this.publishProgressBar.style.background = '#10b981';
          }
          if (this.publishProgressDetail) {
            this.publishProgressDetail.textContent = 'All files deployed successfully.';
          }
          if (this.btnCancelPublishJob) this.btnCancelPublishJob.classList.add('hidden');
          if (this.btnDonePublishModal) this.btnDonePublishModal.classList.remove('hidden');
          if (this.btnOpenPublishedUrl && this.publishPublicUrl && this.publishPublicUrl.value.trim()) {
            let pubUrl = this.publishPublicUrl.value.trim();
            this.btnOpenPublishedUrl.href = pubUrl;
            this.btnOpenPublishedUrl.classList.remove('hidden');
          }
          this.showToast('Archive published & synchronized successfully!');
          return;
        } else if (job.status === 'failed') {
          if (this.publishProgressStatus) {
            this.publishProgressStatus.textContent = '❌ Synchronization Failed';
            this.publishProgressStatus.style.color = '#ef4444';
          }
          if (this.publishProgressBar) {
            this.publishProgressBar.style.background = '#ef4444';
          }
          if (this.publishProgressDetail) {
            this.publishProgressDetail.textContent = job.error || 'Check the activity log below for error details.';
            this.publishProgressDetail.style.color = '#f87171';
          }
          if (this.btnOpenPublishedUrl) this.btnOpenPublishedUrl.classList.add('hidden');
          if (this.btnCancelPublishJob) this.btnCancelPublishJob.classList.add('hidden');
          if (this.btnDonePublishModal) this.btnDonePublishModal.classList.remove('hidden');
          return;
        }

        this._publishPollTimer = setTimeout(poll, 600);
      } catch (err) {
        console.error('Polling error:', err);
        this._publishPollTimer = setTimeout(poll, 1200);
      }
    };

    poll();
  }

  async cancelPublishSync() {
    if (!this.currentPublishJobId) {
      this.closePublishModal();
      return;
    }
    try {
      await fetch('/api/create-archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish-cancel', jobId: this.currentPublishJobId })
      });
      if (this.publishProgressStatus) this.publishProgressStatus.textContent = 'Cancelled';
      if (this.btnCancelPublishJob) this.btnCancelPublishJob.classList.add('hidden');
      if (this.btnDonePublishModal) this.btnDonePublishModal.classList.remove('hidden');
    } catch (err) {
      console.warn('Cancel error:', err);
    }
  }

  closePublishModal() {
    if (this._publishPollTimer) clearTimeout(this._publishPollTimer);
    if (this.modalPublishSync) this.modalPublishSync.classList.add('hidden');
  }

  _escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

// Global initialization
document.addEventListener('DOMContentLoaded', () => {
  window.managerApp = new PKArchiveManagerApp();
});
