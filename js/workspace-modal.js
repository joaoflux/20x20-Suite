/**
 * 20×20 Suite — Universal Workspace & Content Directory Modal Controller.
 * Provides dynamic workspace switching, native OS folder browsing, path overrides,
 * and live content directory management across all suite applications.
 */

(function(root, factory) {
  const instance = factory();
  if (typeof define === 'function' && define.amd) {
    define([], function() { return instance; });
  } else if (typeof module === 'object' && module.exports) {
    module.exports = instance;
  }
  if (typeof root !== 'undefined' && root) {
    root.Suite20x20Workspace = instance;
  }
  if (typeof window !== 'undefined' && window) {
    window.Suite20x20Workspace = instance;
  }
}(typeof window !== 'undefined' ? window : this, function() {
  'use strict';

  class WorkspaceManager {
    constructor() {
      this.currentData = null;
      this.isDesktop = false;
      this._initialized = false;
      this._modal = null;
      this._browsing = false;
    }

    /**
     * Initializes workspace manager on page load.
     */
    async init() {
      if (this._initialized) return this;
      this._initialized = true;

      // Setup document click listener for open-workspace triggers
      this._setupDocumentDelegation();

      // Fetch active workspace state from local server
      const data = await this.refreshWorkspaceData(false);

      // Inject navbar pill
      this._injectNavbarButton();

      // Update any importer display element present on page load
      if (data && data.import_dir) {
        const displayImp = document.getElementById('display-import-dir');
        if (displayImp && (!displayImp.textContent || displayImp.textContent.includes('Loading'))) {
          displayImp.textContent = data.import_dir;
          displayImp.title = data.import_dir;
        }
      }

      return this;
    }

    /**
     * Fetches current workspace configuration from server.
     */
    async refreshWorkspaceData(showToast = false) {
      try {
        const res = await fetch(`/api/workspace/get?t=${Date.now()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.success) {
          this.currentData = data;
          this.isDesktop = !!data.is_desktop;
          this._updateNavbarLabel();
          const modeBadge = document.getElementById('ws-mode-badge');
          if (modeBadge) {
            modeBadge.textContent = this.isDesktop ? '🖥️ Desktop App' : '🌐 Browser Mode';
          }
          if (showToast) {
            this.showToast(`✓ Active Workspace: ${data.workspace_name}`);
          }
          return data;
        }
      } catch (err) {
        console.warn('[20x20 Workspace] Failed to fetch workspace info:', err);
      }
      return null;
    }

    /**
     * Injects or attaches the unified Settings dropdown into the top navbar.
     */
    _injectNavbarButton() {
      this._wireSettingsDropdown();
      if (document.getElementById('nav-settings-dropdown')) {
        this._updateNavbarLabel();
        return;
      }

      const headerActions = document.querySelector('.header-actions');
      if (!headerActions) return;

      const dropdown = document.createElement('div');
      dropdown.className = 'nav-dropdown';
      dropdown.id = 'nav-settings-dropdown';

      const wsName = (this.currentData && this.currentData.workspace_name) || 'Workspace';

      dropdown.innerHTML = `
        <button id="btn-suite-settings" class="btn btn-ghost btn-sm nav-dropdown-trigger" type="button" aria-expanded="false" aria-haspopup="true" title="Settings: Workspace &amp; Styling">
          <span>⚙️ Settings</span>
          <svg class="dropdown-caret" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <div class="nav-dropdown-menu" id="menu-suite-settings">
          <button type="button" class="nav-dropdown-item" data-action="open-workspace" id="btn-workspace-manager" title="Configure workspace and content directories">
            <span class="item-icon">📁</span>
            <div class="item-text">
              <div class="item-title">Active Workspace...</div>
              <div class="item-sub" id="workspace-nav-label">${this._escapeHtml(wsName)}</div>
            </div>
          </button>
          <div class="nav-dropdown-divider"></div>
          <button type="button" class="nav-dropdown-item" data-action="open-styling" id="btn-tools-styling" title="Theme, color schemes, and styles">
            <span class="item-icon">🎨</span>
            <div class="item-text">
              <div class="item-title">Theme &amp; Styling...</div>
              <div class="item-sub" id="styling-nav-label">Color scheme &amp; mode</div>
            </div>
          </button>
        </div>
      `;

      // Replace existing styling button or append
      const stylingBtn = document.getElementById('btn-tools-styling');
      const wsBtn = document.getElementById('btn-workspace-manager');
      if (wsBtn && wsBtn.parentNode === headerActions) {
        wsBtn.remove();
      }
      if (stylingBtn && stylingBtn.parentNode === headerActions) {
        headerActions.replaceChild(dropdown, stylingBtn);
      } else {
        headerActions.appendChild(dropdown);
      }

      this._wireSettingsDropdown();
    }

    /**
     * Wires click and keyboard events for the Settings dropdown.
     */
    _wireSettingsDropdown() {
      const dropdown = document.getElementById('nav-settings-dropdown');
      const trigger = document.getElementById('btn-suite-settings');
      if (!dropdown || !trigger || dropdown.dataset.dropdownWired === 'true') return;

      dropdown.dataset.dropdownWired = 'true';

      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle('open');
        trigger.setAttribute('aria-expanded', String(isOpen));
      });

      // Close on outside click
      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target)) {
          dropdown.classList.remove('open');
          trigger.setAttribute('aria-expanded', 'false');
        }
      });

      // Close on escape key
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && dropdown.classList.contains('open')) {
          dropdown.classList.remove('open');
          trigger.setAttribute('aria-expanded', 'false');
        }
      });

      // Close on clicking any item
      dropdown.querySelectorAll('.nav-dropdown-item').forEach(item => {
        item.addEventListener('click', () => {
          dropdown.classList.remove('open');
          trigger.setAttribute('aria-expanded', 'false');
        });
      });
    }

    /**
     * Updates the text label of the navbar button.
     */
    _updateNavbarLabel() {
      const label = document.getElementById('workspace-nav-label');
      if (label && this.currentData) {
        label.textContent = this.currentData.workspace_name || 'Workspace';
      }
      const emptySitesHint = document.getElementById('empty-sites-dir-hint');
      if (emptySitesHint && this.currentData && this.currentData.sites_dir) {
        emptySitesHint.textContent = `Currently scanning: ${this.currentData.sites_dir}`;
      }
    }

    /**
     * Click delegation for any element with data-action="open-workspace".
     */
    _setupDocumentDelegation() {
      document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-action="open-workspace"]') || e.target.closest('#btn-workspace-manager');
        if (trigger) {
          e.preventDefault();
          this.openModal();
        }
      });
    }

    /**
     * Builds and opens the Workspace Settings Modal.
     */
    async openModal() {
      const modal = this._ensureModalExists();
      this._populateModalValues();
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';

      const status = document.getElementById('ws-modal-status');
      if (!this.currentData && status) {
        status.textContent = 'Connecting to workspace service...';
      }

      await this.refreshWorkspaceData(false);
      this._populateModalValues();
    }

    /**
     * Closes the Workspace Settings Modal.
     */
    closeModal() {
      if (this._modal) {
        this._modal.classList.add('hidden');
      }
      document.body.style.overflow = '';
    }

    /**
     * Ensures modal HTML exists in DOM, creating it if needed.
     */
    _ensureModalExists() {
      let modal = document.getElementById('modal-workspace-settings');
      if (modal) {
        this._modal = modal;
        return modal;
      }

      modal = document.createElement('div');
      modal.id = 'modal-workspace-settings';
      modal.className = 'modal-overlay hidden';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'workspace-modal-title');

      modal.innerHTML = `
        <div class="modal-card workspace-modal-card">
          <div class="modal-header">
            <div>
              <h2 id="workspace-modal-title" style="margin: 0; font-size: 19px; display: flex; align-items: center; gap: 8px;">
                <span>📁</span>
                <span>Workspace &amp; Content Folders</span>
              </h2>
              <p style="margin: 4px 0 0; font-size: 13px; color: var(--text-secondary);">
                Decouple app assets from presentations, events, and compiled sites.
              </p>
            </div>
            <button type="button" class="btn-close" id="btn-close-workspace-modal" aria-label="Close">&times;</button>
          </div>

          <div class="modal-body" style="display: flex; flex-direction: column; gap: 20px; max-height: 70vh; overflow-y: auto; padding: 20px 24px;">
            
            <!-- MASTER WORKSPACE ROOT -->
            <div class="ws-section" style="background: var(--bg-surface-raised, rgba(255, 255, 255, 0.04)); border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08)); border-radius: var(--radius-md, 8px); padding: 16px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <label for="ws-root-input" style="font-weight: 700; font-size: 14px; margin: 0; color: var(--text-primary);">Master Workspace Directory</label>
                <span id="ws-mode-badge" class="badge" style="font-size: 11px; padding: 2px 8px; border-radius: 12px; background: var(--bg-surface, rgba(255,255,255,0.06)); color: var(--text-muted);">
                  ${this.isDesktop ? '🖥️ Desktop App' : '🌐 Browser Mode'}
                </span>
              </div>
              <p style="font-size: 12px; color: var(--text-secondary); margin: 0 0 12px 0;">
                All default content folders (<code>import/</code>, <code>events/</code>, <code>sites/</code>, <code>talks/</code>) live here.
              </p>

              <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                <input type="text" id="ws-root-input" class="form-input" style="flex: 1; min-width: 240px; font-family: var(--font-mono, monospace); font-size: 12px;" placeholder="/path/to/20x20-Suite" spellcheck="false">
                <button type="button" id="btn-browse-root" class="btn btn-secondary btn-sm" title="Choose Directory on Disk">
                  <span>Browse...</span>
                </button>
                <button type="button" id="btn-open-root" class="btn btn-ghost btn-sm" title="Reveal in Finder / Explorer">
                  <span>📂 Reveal</span>
                </button>
              </div>
            </div>

            <!-- DETECTED STATS -->
            <div class="ws-section" style="background: var(--bg-surface, rgba(255, 255, 255, 0.02)); border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.06)); border-radius: var(--radius-md, 8px); padding: 14px 16px;">
              <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted); display: block; margin-bottom: 10px;">
                Detected Library Items in Active Workspace
              </span>
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px;">
                <div class="ws-stat-card" style="background: var(--bg-surface-raised, rgba(255,255,255,0.04)); padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border-subtle, rgba(255,255,255,0.05));">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 12px; color: var(--text-secondary);">🗂️ Sites</span>
                    <button type="button" class="btn-link-mini" id="btn-open-sites-dir" title="Open sites folder" style="background: none; border: none; padding: 0; color: var(--primary, #3b82f6); cursor: pointer; font-size: 11px;">open</button>
                  </div>
                  <div id="ws-stat-sites" style="font-size: 20px; font-weight: 800; font-family: var(--font-display, sans-serif); color: var(--text-primary); margin-top: 4px;">0</div>
                </div>
                <div class="ws-stat-card" style="background: var(--bg-surface-raised, rgba(255,255,255,0.04)); padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border-subtle, rgba(255,255,255,0.05));">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 12px; color: var(--text-secondary);">🎤 Events</span>
                    <button type="button" class="btn-link-mini" id="btn-open-events-dir" title="Open events folder" style="background: none; border: none; padding: 0; color: var(--primary, #3b82f6); cursor: pointer; font-size: 11px;">open</button>
                  </div>
                  <div id="ws-stat-events" style="font-size: 20px; font-weight: 800; font-family: var(--font-display, sans-serif); color: var(--text-primary); margin-top: 4px;">0</div>
                </div>
                <div class="ws-stat-card" style="background: var(--bg-surface-raised, rgba(255,255,255,0.04)); padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border-subtle, rgba(255,255,255,0.05));">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 12px; color: var(--text-secondary);">🎙️ Talks</span>
                    <button type="button" class="btn-link-mini" id="btn-open-talks-dir" title="Open talks folder" style="background: none; border: none; padding: 0; color: var(--primary, #3b82f6); cursor: pointer; font-size: 11px;">open</button>
                  </div>
                  <div id="ws-stat-talks" style="font-size: 20px; font-weight: 800; font-family: var(--font-display, sans-serif); color: var(--text-primary); margin-top: 4px;">0</div>
                </div>
                <div class="ws-stat-card" style="background: var(--bg-surface-raised, rgba(255,255,255,0.04)); padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border-subtle, rgba(255,255,255,0.05));">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 12px; color: var(--text-secondary);">📥 Imports</span>
                    <button type="button" class="btn-link-mini" id="btn-open-import-dir" title="Open import folder" style="background: none; border: none; padding: 0; color: var(--primary, #3b82f6); cursor: pointer; font-size: 11px;">open</button>
                  </div>
                  <div id="ws-stat-import" style="font-size: 20px; font-weight: 800; font-family: var(--font-display, sans-serif); color: var(--text-primary); margin-top: 4px;">0</div>
                </div>
              </div>
            </div>

            <!-- INDIVIDUAL OVERRIDES (COLLAPSIBLE) -->
            <details style="background: var(--bg-surface, rgba(255, 255, 255, 0.02)); border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.06)); border-radius: var(--radius-md, 8px); padding: 12px 16px;">
              <summary style="font-size: 13px; font-weight: 600; color: var(--text-primary); cursor: pointer; user-select: none;">
                Advanced: Individual Folder Overrides (Optional)
              </summary>
              <div style="margin-top: 14px; display: flex; flex-direction: column; gap: 14px;">
                <p style="font-size: 12px; color: var(--text-muted); margin: 0;">
                  Leave blank to inherit from Master Workspace Root, or configure custom paths (e.g. store raw imports on an external SSD).
                </p>

                <!-- Import Dir -->
                <div class="override-group">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <label for="ws-override-import" style="font-size: 12px; font-weight: 600; color: var(--text-secondary); margin: 0;">Import Folder (Source Media)</label>
                    <button type="button" class="btn-clear-override" data-target="ws-override-import" style="background:none; border:none; font-size:11px; color:var(--text-muted); cursor:pointer;">Reset</button>
                  </div>
                  <div style="display: flex; gap: 8px;">
                    <input type="text" id="ws-override-import" class="form-input" style="flex:1; font-family: var(--font-mono); font-size: 11px;" placeholder="Inherit from Workspace (import/)">
                    <button type="button" class="btn btn-ghost btn-sm" id="btn-browse-import">Browse...</button>
                  </div>
                </div>

                <!-- Events Dir -->
                <div class="override-group">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <label for="ws-override-events" style="font-size: 12px; font-weight: 600; color: var(--text-secondary); margin: 0;">Events Folder (Multi-talk Live Events)</label>
                    <button type="button" class="btn-clear-override" data-target="ws-override-events" style="background:none; border:none; font-size:11px; color:var(--text-muted); cursor:pointer;">Reset</button>
                  </div>
                  <div style="display: flex; gap: 8px;">
                    <input type="text" id="ws-override-events" class="form-input" style="flex:1; font-family: var(--font-mono); font-size: 11px;" placeholder="Inherit from Workspace (events/)">
                    <button type="button" class="btn btn-ghost btn-sm" id="btn-browse-events">Browse...</button>
                  </div>
                </div>

                <!-- Sites Dir -->
                <div class="override-group">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <label for="ws-override-sites" style="font-size: 12px; font-weight: 600; color: var(--text-secondary); margin: 0;">Sites Folder (Standalone Catalogs)</label>
                    <button type="button" class="btn-clear-override" data-target="ws-override-sites" style="background:none; border:none; font-size:11px; color:var(--text-muted); cursor:pointer;">Reset</button>
                  </div>
                  <div style="display: flex; gap: 8px;">
                    <input type="text" id="ws-override-sites" class="form-input" style="flex:1; font-family: var(--font-mono); font-size: 11px;" placeholder="Inherit from Workspace (sites/)">
                    <button type="button" class="btn btn-ghost btn-sm" id="btn-browse-sites">Browse...</button>
                  </div>
                </div>

                <!-- Talks Dir -->
                <div class="override-group">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                    <label for="ws-override-talks" style="font-size: 12px; font-weight: 600; color: var(--text-secondary); margin: 0;">Talks Folder (Single-talk Micro-sites)</label>
                    <button type="button" class="btn-clear-override" data-target="ws-override-talks" style="background:none; border:none; font-size:11px; color:var(--text-muted); cursor:pointer;">Reset</button>
                  </div>
                  <div style="display: flex; gap: 8px;">
                    <input type="text" id="ws-override-talks" class="form-input" style="flex:1; font-family: var(--font-mono); font-size: 11px;" placeholder="Inherit from Workspace (talks/)">
                    <button type="button" class="btn btn-ghost btn-sm" id="btn-browse-talks">Browse...</button>
                  </div>
                </div>

              </div>
            </details>

            <div id="ws-modal-status" style="font-size: 12px; min-height: 18px; color: var(--text-secondary);"></div>

          </div>

          <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; border-top: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));">
            <span style="font-size: 11px; color: var(--text-muted);">Settings saved automatically per OS user.</span>
            <div style="display: flex; gap: 10px;">
              <button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-workspace-modal">Cancel</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-save-workspace-modal">
                <span>Save &amp; Switch Workspace</span>
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);
      this._modal = modal;

      // Event listeners
      document.getElementById('btn-close-workspace-modal').addEventListener('click', () => this.closeModal());
      document.getElementById('btn-cancel-workspace-modal').addEventListener('click', () => this.closeModal());
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModal();
      });

      // Browse Root Button
      document.getElementById('btn-browse-root').addEventListener('click', () => this.browseFolder('workspace', 'ws-root-input'));

      // Open Root in OS
      document.getElementById('btn-open-root').addEventListener('click', () => this.openFolderInOS('workspace'));

      // Open Subdirectory buttons
      document.getElementById('btn-open-sites-dir').addEventListener('click', () => this.openFolderInOS('sites'));
      document.getElementById('btn-open-events-dir').addEventListener('click', () => this.openFolderInOS('events'));
      document.getElementById('btn-open-talks-dir').addEventListener('click', () => this.openFolderInOS('talks'));
      document.getElementById('btn-open-import-dir').addEventListener('click', () => this.openFolderInOS('import'));

      // Browse Override buttons
      document.getElementById('btn-browse-import').addEventListener('click', () => this.browseFolder('import', 'ws-override-import'));
      document.getElementById('btn-browse-events').addEventListener('click', () => this.browseFolder('events', 'ws-override-events'));
      document.getElementById('btn-browse-sites').addEventListener('click', () => this.browseFolder('sites', 'ws-override-sites'));
      document.getElementById('btn-browse-talks').addEventListener('click', () => this.browseFolder('talks', 'ws-override-talks'));

      // Clear override buttons
      modal.querySelectorAll('.btn-clear-override').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const targetId = e.currentTarget.getAttribute('data-target');
          const input = document.getElementById(targetId);
          if (input) input.value = '';
        });
      });

      // Save button
      document.getElementById('btn-save-workspace-modal').addEventListener('click', () => this.saveModalValues());

      return modal;
    }

    /**
     * Populates modal input fields and stats with current server data.
     */
    /**
     * Populates modal input fields and stats with current server data.
     */
    _populateModalValues() {
      const status = document.getElementById('ws-modal-status');
      if (!this.currentData) {
        if (status) {
          status.innerHTML = `<span style="color:var(--pk-amber, #f59e0b);">⚠️ Loading workspace configuration from server...</span>`;
        }
        return;
      }
      if (status) status.textContent = '';

      const rootInput = document.getElementById('ws-root-input');
      if (rootInput) rootInput.value = this.currentData.workspace_root || '';

      const stats = this.currentData.stats || {};
      const statSites = document.getElementById('ws-stat-sites');
      if (statSites) statSites.textContent = stats.sites_count || 0;

      const statEvents = document.getElementById('ws-stat-events');
      if (statEvents) statEvents.textContent = stats.events_count || 0;

      const statTalks = document.getElementById('ws-stat-talks');
      if (statTalks) statTalks.textContent = stats.talks_count || 0;

      const statImport = document.getElementById('ws-stat-import');
      if (statImport) statImport.textContent = stats.import_count || 0;

      const overrides = this.currentData.overrides || {};
      const impInput = document.getElementById('ws-override-import');
      if (impInput) impInput.value = overrides.import_dir || '';

      const evInput = document.getElementById('ws-override-events');
      if (evInput) evInput.value = overrides.events_dir || '';

      const sitesInput = document.getElementById('ws-override-sites');
      if (sitesInput) sitesInput.value = overrides.sites_dir || '';

      const talksInput = document.getElementById('ws-override-talks');
      if (talksInput) talksInput.value = overrides.talks_dir || '';
    }

    /**
     * Triggers native OS folder browser dialog via API (desktop and browser mode) with prompt fallback.
     */
    async browseFolder(targetType, inputId = null, initialDir = null) {
      const status = document.getElementById('ws-modal-status');
      if (this._browsing) {
        const busyMsg = 'A folder picker is already open — check behind the window or type/paste the path directly.';
        if (status) status.textContent = busyMsg;
        else this.showToast(`⚠️ ${busyMsg}`);
        return null;
      }

      this._browsing = true;
      if (status) {
        status.textContent = 'Opening native folder browser... (you can also paste a path directly)';
      } else {
        this.showToast('Opening native folder browser...');
      }

      try {
        const payload = { target: targetType };
        if (initialDir) payload.initialDir = initialDir;

        const res = await fetch('/api/workspace/browse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await res.json();

        if (result.success && result.selected_path) {
          if (inputId) {
            const input = document.getElementById(inputId);
            if (input) input.value = result.selected_path;
          }
          if (status) {
            status.textContent = `Selected: ${result.selected_path}`;
          } else {
            this.showToast(`Selected: ${result.selected_path}`);
          }
          return result.selected_path;
        } else if (result.busy) {
          const busyMsg = result.error || 'A folder picker is already open.';
          if (status) status.textContent = `⚠️ ${busyMsg}`;
          else this.showToast(`⚠️ ${busyMsg}`);
          return null;
        } else if (result.cancelled) {
          if (status) status.textContent = 'Folder selection cancelled.';
          return null;
        } else if (result.requires_prompt || (!result.success && !result.is_desktop)) {
          // Browser mode fallback prompt when OS GUI is inaccessible
          const input = inputId ? document.getElementById(inputId) : null;
          const cur = (input && input.value) || initialDir || (this.currentData && this.currentData.workspace_root) || '';
          const targetLabels = {
            'workspace': 'Master Workspace directory',
            'import': 'Import / Source Media directory',
            'events': 'Events directory',
            'sites': 'Sites directory',
            'talks': 'Talks directory'
          };
          const promptLabel = targetLabels[targetType] || `${targetType} folder`;
          const custom = window.prompt(`Enter or paste full folder path for ${promptLabel}:`, cur);
          if (custom !== null && custom.trim()) {
            const chosen = custom.trim();
            if (input) input.value = chosen;
            if (status) status.textContent = `Path set: ${chosen}`;
            return chosen;
          }
          if (status) status.textContent = '';
        } else {
          const errMsg = result.error || 'Failed to select folder.';
          if (status) status.textContent = errMsg;
          else this.showToast(`⚠️ ${errMsg}`);
        }
      } catch (err) {
        console.error('Browse folder error:', err);
        const errMsg = `Browse error: ${err.message}`;
        if (status) status.textContent = errMsg;
        else this.showToast(`⚠️ ${errMsg}`);
      } finally {
        this._browsing = false;
      }
      return null;
    }

    /**
     * Reveals the specified directory in the native OS file explorer.
     */
    async openFolderInOS(targetType, customPath = null) {
      try {
        const res = await fetch('/api/workspace/open-folder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target: targetType, custom_path: customPath })
        });
        const data = await res.json();
        if (data.success) {
          this.showToast(`📂 Opened: ${data.opened_path}`);
        } else {
          this.showToast(`⚠️ ${data.error || 'Could not open folder'}`);
        }
      } catch (err) {
        this.showToast(`⚠️ Failed to open folder: ${err.message}`);
      }
    }

    /**
     * Saves user configuration to server and notifies the current tool to refresh.
     */
    async saveModalValues() {
      const rootInput = document.getElementById('ws-root-input');
      const impInput = document.getElementById('ws-override-import');
      const evInput = document.getElementById('ws-override-events');
      const sitesInput = document.getElementById('ws-override-sites');
      const talksInput = document.getElementById('ws-override-talks');
      const status = document.getElementById('ws-modal-status');

      const payload = {
        workspace_root: rootInput ? rootInput.value.trim() : null,
        import_dir: impInput ? impInput.value.trim() : null,
        events_dir: evInput ? evInput.value.trim() : null,
        sites_dir: sitesInput ? sitesInput.value.trim() : null,
        talks_dir: talksInput ? talksInput.value.trim() : null,
      };

      if (!payload.workspace_root) {
        if (status) status.textContent = '⚠️ Master Workspace Directory cannot be empty.';
        return;
      }

      if (status) status.textContent = 'Saving workspace settings...';

      try {
        const res = await fetch('/api/workspace/set', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const summary = await res.json();

        if (summary.success) {
          this.currentData = summary;
          this._updateNavbarLabel();
          this._populateModalValues();
          this.closeModal();
          if (summary.notice) {
            this.showToast(`✓ ${summary.notice}`);
          } else {
            this.showToast(`✓ Switched workspace to: ${summary.workspace_name}`);
          }

          // Dispatch event so any tool can react
          window.dispatchEvent(new CustomEvent('pk-workspace-changed', { detail: summary }));

          // Auto-refresh active tool if recognized
          if (window.managerApp && typeof window.managerApp.loadArchivesList === 'function') {
            window.managerApp.loadArchivesList(true);
          }
          if (window.eventManagerApp && typeof window.eventManagerApp.loadEventsList === 'function') {
            window.eventManagerApp.loadEventsList(true);
          }
          if (window.importerApp && typeof window.importerApp.loadImportFolders === 'function') {
            window.importerApp.loadImportFolders();
          }
          if (window.talkEditorApp && typeof window.talkEditorApp.loadTalksList === 'function') {
            window.talkEditorApp.loadTalksList(true);
          }
        } else {
          if (status) status.textContent = `⚠️ Error: ${summary.error || 'Failed to save settings'}`;
        }
      } catch (err) {
        if (status) status.textContent = `⚠️ Network error: ${err.message}`;
      }
    }

    /**
     * Displays a clean transient toast notification.
     */
    showToast(message, duration = 3500) {
      let toast = document.getElementById('pk-workspace-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'pk-workspace-toast';
        toast.style.cssText = `
          position: fixed;
          bottom: 24px;
          right: 24px;
          background: var(--bg-surface-raised, #1e293b);
          color: var(--text-primary, #ffffff);
          border: 1px solid var(--border-medium, rgba(255, 255, 255, 0.15));
          border-radius: 8px;
          padding: 10px 18px;
          font-size: 13px;
          font-weight: 600;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
          z-index: 99999;
          transition: opacity 0.25s ease, transform 0.25s ease;
          opacity: 0;
          transform: translateY(10px);
          pointer-events: none;
        `;
        document.body.appendChild(toast);
      }
      toast.textContent = message;
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';

      clearTimeout(this._toastTimeout);
      this._toastTimeout = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
      }, duration);
    }

    _escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  const manager = new WorkspaceManager();

  // Auto-init on DOMContentLoaded
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => manager.init());
    } else {
      manager.init();
    }
  }

  return manager;
}));
