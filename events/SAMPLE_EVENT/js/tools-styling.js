/**
 * PechaKucha Tools Suite - Universal Styling & Theme Controller
 * Provides universal styling button, dialog modal, and theme management
 * across all tools (Manager, Importer, Tools Hub, Event Player).
 */

(function ensureSafeLocalStorage() {
  if (typeof window === 'undefined') return;
  try {
    const testKey = '__pk_ls_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return;
  } catch (e) {
    // localStorage unavailable or disabled (e.g. WebKitGTK ephemeral/private mode)
  }
  try {
    const mem = Object.create(null);
    const fallback = {
      getItem(k) {
        const key = String(k);
        return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : null;
      },
      setItem(k, v) {
        mem[String(k)] = String(v);
      },
      removeItem(k) {
        delete mem[String(k)];
      },
      clear() {
        Object.keys(mem).forEach((k) => delete mem[k]);
      },
      key(i) {
        const keys = Object.keys(mem);
        return (i >= 0 && i < keys.length) ? keys[i] : null;
      },
      get length() {
        return Object.keys(mem).length;
      }
    };
    Object.defineProperty(window, 'localStorage', {
      value: fallback,
      configurable: true,
      writable: true
    });
  } catch (e) {
    // Ignore if window.localStorage cannot be redefined
  }
})();

(function(root, factory) {
  const instance = factory();
  if (typeof define === 'function' && define.amd) {
    define([], function() { return instance; });
  } else if (typeof module === 'object' && module.exports) {
    module.exports = instance;
  }
  if (typeof root !== 'undefined' && root) {
    root.PKToolsStyling = instance;
    root.Suite20x20Styling = instance;
  }
  if (typeof window !== 'undefined' && window) {
    window.PKToolsStyling = instance;
    window.Suite20x20Styling = instance;
  }
  if (typeof globalThis !== 'undefined' && globalThis) {
    globalThis.PKToolsStyling = instance;
    globalThis.Suite20x20Styling = instance;
  }
}(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this)), function() {
  'use strict';

  const STORAGE_GLOBAL_SCHEME = 'pk_global_color_scheme';
  const STORAGE_GLOBAL_STYLE = 'pk_global_theme_style';
  const STORAGE_GLOBAL_MODE = 'pk_global_theme_mode';
  const STORAGE_GLOBAL_SCOPE = 'pk_global_styling_scope';
  const KNOWN_TOOLS = ['manager', 'importer', 'hub', 'player'];

  class ToolsStylingManager {
    constructor() {
      this.toolId = 'tool';
      this.toolName = 'Tool';
      this.colorScheme = 'red';
      this.themeStyle = 'standard';
      this.themeMode = 'dark';
      this.scope = 'all'; // 'all' | 'current'
      this._initialized = false;
      this._mediaQueryListenerAttached = false;
      this._storageListenerAttached = false;
      this._delegationAttached = false;
      this._onTriggerClick = this._onTriggerClick.bind(this);
    }

    /**
     * Initializes styling for a specific tool.
     * @param {Object} options
     * @param {string} options.toolId - e.g. 'manager', 'importer', 'hub', 'player'
     * @param {string} options.toolName - e.g. 'Legacy Archive Importer'
     */
    init(options = {}) {
      this.toolId = options.toolId || this._detectToolId();
      if (this.toolId === 'standalone') {
        this._initialized = true;
        return this;
      }
      this.toolName = options.toolName || this._detectToolName(this.toolId);

      this._loadStoredSettings();
      this.applyTheme({
        colorScheme: this.colorScheme,
        themeStyle: this.themeStyle,
        themeMode: this.themeMode,
        scope: this.scope,
        showToast: false
      });

      this._setupAutoModeListener();
      this._setupStorageListener();

      // Setup universal document click delegation immediately
      this._setupDocumentDelegation();

      // Ensure DOM is ready before building UI
      if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', () => this._setupUI());
        } else {
          this._setupUI();
        }
      }

      this._initialized = true;
      return this;
    }

    _detectToolId() {
      const path = (typeof window !== 'undefined' && window.location && typeof window.location.pathname === 'string') ? window.location.pathname.toLowerCase() : '';
      if (path.includes('/events/') || path.includes('/sites/')) return 'standalone';
      if (path.includes('importer')) return 'importer';
      if (path.includes('eventmanager')) return 'eventManager';
      if (path.includes('manager')) return 'manager';
      if (path.includes('eventplayer') || path.includes('player')) return 'player';
      return 'hub';
    }

    _detectToolName(toolId) {
      switch (toolId) {
        case 'importer': return 'Legacy Archive Importer';
        case 'manager': return 'Site Manager';
        case 'player': return 'Event Player';
        case 'hub':
        default: return 'Tools Hub';
      }
    }

    _loadStoredSettings() {
      try {
        const globalScope = localStorage.getItem(STORAGE_GLOBAL_SCOPE) || 'all';
        const toolScope = localStorage.getItem(`pk_${this.toolId}_styling_scope`);
        this.scope = toolScope || globalScope || 'all';

        if (this.scope === 'current') {
          this.colorScheme = localStorage.getItem(`pk_${this.toolId}_color_scheme`) || 
                             localStorage.getItem(STORAGE_GLOBAL_SCHEME) || 
                             localStorage.getItem('pk_manager_color_scheme') || 'red';
          this.themeStyle = localStorage.getItem(`pk_${this.toolId}_theme_style`) || 
                            localStorage.getItem(STORAGE_GLOBAL_STYLE) || 
                            localStorage.getItem('pk_manager_theme_style') || 'standard';
          this.themeMode = localStorage.getItem(`pk_${this.toolId}_theme_mode`) || 
                           localStorage.getItem(STORAGE_GLOBAL_MODE) || 
                           localStorage.getItem('pk_manager_theme_mode') || 'dark';
        } else {
          // Global scope
          this.colorScheme = localStorage.getItem(STORAGE_GLOBAL_SCHEME) || 
                             localStorage.getItem(`pk_${this.toolId}_color_scheme`) || 
                             localStorage.getItem('pk_manager_color_scheme') || 'red';
          this.themeStyle = localStorage.getItem(STORAGE_GLOBAL_STYLE) || 
                            localStorage.getItem(`pk_${this.toolId}_theme_style`) || 
                            localStorage.getItem('pk_manager_theme_style') || 'standard';
          this.themeMode = localStorage.getItem(STORAGE_GLOBAL_MODE) || 
                           localStorage.getItem(`pk_${this.toolId}_theme_mode`) || 
                           localStorage.getItem('pk_manager_theme_mode') || 'dark';
        }
      } catch (e) {
        this.colorScheme = 'red';
        this.themeStyle = 'standard';
        this.themeMode = 'dark';
        this.scope = 'all';
      }
    }

    _setupAutoModeListener() {
      if (this._mediaQueryListenerAttached || typeof window === 'undefined' || !window.matchMedia) return;
      try {
        const mql = window.matchMedia('(prefers-color-scheme: light)');
        const handler = () => {
          if (this.themeMode === 'auto') {
            this.applyTheme({
              colorScheme: this.colorScheme,
              themeStyle: this.themeStyle,
              themeMode: 'auto',
              scope: this.scope,
              showToast: false
            });
          }
        };
        if (mql.addEventListener) {
          mql.addEventListener('change', handler);
        } else if (mql.addListener) {
          mql.addListener(handler);
        }
        this._mediaQueryListenerAttached = true;
      } catch (e) {}
    }

    _setupStorageListener() {
      if (this._storageListenerAttached || typeof window === 'undefined') return;
      try {
        window.addEventListener('storage', (e) => {
          if (e && e.key && (e.key.startsWith('pk_') || e.key.includes('theme') || e.key.includes('color'))) {
            this._loadStoredSettings();
            this.applyTheme({
              colorScheme: this.colorScheme,
              themeStyle: this.themeStyle,
              themeMode: this.themeMode,
              scope: this.scope,
              showToast: false
            });
            // Update open modal if visible
            const modal = document.getElementById('modal-tools-styling');
            if (modal && !modal.classList.contains('hidden')) {
              this.openModal();
            }
          }
        });
        this._storageListenerAttached = true;
      } catch (e) {}
    }

    /**
     * Applies theme attributes to HTML and Body elements, and persists settings.
     */
    applyTheme({ colorScheme, themeStyle, themeMode, scope, showToast = false } = {}) {
      if (colorScheme) this.colorScheme = colorScheme;
      if (themeStyle) this.themeStyle = themeStyle;
      if (themeMode) this.themeMode = themeMode;
      if (scope) this.scope = scope;

      const effectiveTheme = (this.themeStyle === 'retro')
        ? `retro-${this.colorScheme}`
        : this.colorScheme;

      let resolvedMode = this.themeMode;
      if (resolvedMode === 'auto') {
        resolvedMode = (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
      }

      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.setAttribute('data-theme', effectiveTheme);
        document.documentElement.setAttribute('data-theme-style', this.themeStyle);
        document.documentElement.setAttribute('data-color', this.colorScheme);
        document.documentElement.setAttribute('data-mode', resolvedMode);
        document.documentElement.setAttribute('data-theme-mode', this.themeMode);
        document.documentElement.classList.toggle('theme-light', resolvedMode === 'light');
        document.documentElement.classList.toggle('theme-dark', resolvedMode === 'dark');
      }

      if (typeof document !== 'undefined' && document.body) {
        document.body.setAttribute('data-theme', effectiveTheme);
        document.body.setAttribute('data-theme-style', this.themeStyle);
        document.body.setAttribute('data-color', this.colorScheme);
        document.body.setAttribute('data-mode', resolvedMode);
        document.body.setAttribute('data-theme-mode', this.themeMode);
        document.body.classList.toggle('theme-light', resolvedMode === 'light');
        document.body.classList.toggle('theme-dark', resolvedMode === 'dark');
      }

      if (typeof window !== 'undefined') {
        try {
          window.dispatchEvent(new CustomEvent('pk:themechange', {
            detail: {
              colorScheme: this.colorScheme,
              themeStyle: this.themeStyle,
              themeMode: this.themeMode,
              resolvedMode: resolvedMode,
              effectiveTheme: effectiveTheme
            }
          }));
        } catch (e) {}
      }

      // Save to localStorage
      try {
        localStorage.setItem(STORAGE_GLOBAL_SCOPE, this.scope);
        localStorage.setItem(`pk_${this.toolId}_styling_scope`, this.scope);

        if (this.scope === 'all') {
          localStorage.setItem(STORAGE_GLOBAL_SCHEME, this.colorScheme);
          localStorage.setItem(STORAGE_GLOBAL_STYLE, this.themeStyle);
          localStorage.setItem(STORAGE_GLOBAL_MODE, this.themeMode);

          // Overwrite all known tool-specific keys to synchronize everything across the entire suite
          KNOWN_TOOLS.forEach(tid => {
            localStorage.setItem(`pk_${tid}_styling_scope`, 'all');
            localStorage.setItem(`pk_${tid}_color_scheme`, this.colorScheme);
            localStorage.setItem(`pk_${tid}_theme_style`, this.themeStyle);
            localStorage.setItem(`pk_${tid}_theme_mode`, this.themeMode);
          });

          // Keep legacy manager keys in sync for backward compatibility
          localStorage.setItem('pk_manager_color_scheme', this.colorScheme);
          localStorage.setItem('pk_manager_theme_style', this.themeStyle);
          localStorage.setItem('pk_manager_theme_mode', this.themeMode);
        } else {
          localStorage.setItem(`pk_${this.toolId}_styling_scope`, 'current');
          localStorage.setItem(`pk_${this.toolId}_color_scheme`, this.colorScheme);
          localStorage.setItem(`pk_${this.toolId}_theme_style`, this.themeStyle);
          localStorage.setItem(`pk_${this.toolId}_theme_mode`, this.themeMode);
        }
      } catch (e) {}

      this._updateNavLabel();

      if (showToast) {
        const schemeName = this.colorScheme.charAt(0).toUpperCase() + this.colorScheme.slice(1);
        const styleName = (this.themeStyle === 'retro') ? 'Retro CRT' : 'Standard Modern';
        const modeName = (this.themeMode === 'auto') ? 'Auto' : (this.themeMode === 'light' ? 'Light' : 'Dark');
        const scopeText = (this.scope === 'all') ? 'All Tools' : this.toolName;
        this.showToast(`Applied ${schemeName} • ${modeName} (${styleName}) to ${scopeText}`);
      }
    }

    _updateNavLabel() {
      const stylingLabel = document.getElementById('styling-nav-label');
      if (stylingLabel) {
        const schemeName = this.colorScheme.charAt(0).toUpperCase() + this.colorScheme.slice(1);
        const modeName = (this.themeMode === 'auto') ? 'Auto' : (this.themeMode === 'light' ? 'Light' : 'Dark');
        const stylePrefix = (this.themeStyle === 'retro') ? 'Retro · ' : '';
        stylingLabel.textContent = `${stylePrefix}${modeName} · ${schemeName}`;
      }
    }

    _setupDocumentDelegation() {
      if (this._delegationAttached || typeof document === 'undefined') return;
      document.addEventListener('click', (e) => {
        const trigger = (e.target && e.target.closest) ? e.target.closest('#btn-tools-styling, #btn-manager-styling, #btn-importer-styling, [data-action="open-styling"]') : null;
        if (trigger) {
          e.preventDefault();
          this.openModal();
        }
      });
      this._delegationAttached = true;
    }

    _setupUI() {
      this._ensureModalExists();
      this._bindButtons();
      this._updateNavLabel();
    }

    _onTriggerClick(e) {
      if (e) e.preventDefault();
      this.openModal();
    }

    _bindButtons() {
      const triggers = document.querySelectorAll('#btn-tools-styling, #btn-manager-styling, #btn-importer-styling, [data-action="open-styling"]');
      triggers.forEach(btn => {
        btn.removeEventListener('click', this._onTriggerClick);
        btn.addEventListener('click', this._onTriggerClick);
      });
    }

    _ensureModalExists() {
      let modal = document.getElementById('modal-tools-styling');
      if (modal && modal.dataset.initialized === 'true') {
        if (!modal.parentNode && typeof document !== 'undefined' && document.body) {
          document.body.appendChild(modal);
        }
        return modal;
      }

      if (!modal) {
        // If legacy modal exists in manager.html, reuse/upgrade it
        const legacyModal = document.getElementById('modal-manager-styling');
        if (legacyModal) {
          legacyModal.id = 'modal-tools-styling';
          modal = legacyModal;
        } else {
          modal = document.createElement('div');
          modal.id = 'modal-tools-styling';
          modal.className = 'modal-overlay hidden';
          modal.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.8); backdrop-filter: blur(4px); display: none; align-items: center; justify-content: center; z-index: 99999;';
          if (typeof document !== 'undefined' && document.body) {
            document.body.appendChild(modal);
          } else if (typeof document !== 'undefined') {
            document.addEventListener('DOMContentLoaded', () => {
              if (!modal.parentNode && document.body) document.body.appendChild(modal);
            });
          }
        }
      }

      modal.innerHTML = `
        <div class="modal-card" style="background: var(--bg-surface); border: 1px solid var(--border-medium); border-radius: var(--radius-lg); width: 100%; max-width: 600px; box-shadow: 0 20px 40px rgba(0,0,0,0.6); overflow: hidden; margin: 20px;">
          
          <!-- Modal Header -->
          <div style="padding: 18px 24px; background: rgba(255, 255, 255, 0.02); border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="font-size: 20px;">🎨</span>
              <h3 style="margin: 0; color: var(--text-primary); font-size: 17px; font-weight: 700;">Styling &amp; Appearance Options</h3>
            </div>
            <button type="button" id="btn-close-tools-styling" style="background: none; border: none; color: var(--text-muted); font-size: 24px; cursor: pointer; padding: 0 4px; line-height: 1;">&times;</button>
          </div>

          <!-- Modal Body -->
          <div style="padding: 24px; max-height: 75vh; overflow-y: auto;">
            <p style="color: var(--text-secondary); font-size: 13.5px; line-height: 1.5; margin-top: 0; margin-bottom: 20px;">
              Customize the appearance, visual style, and accent color scheme of the tools suite.
            </p>

            <!-- 0. Scope Picker: All Tools vs Current Tool -->
            <div class="form-group" style="margin-bottom: 22px; padding: 14px; background: var(--bg-surface-raised, rgba(255,255,255,0.03)); border: 1px solid var(--border-subtle); border-radius: var(--radius-md);">
              <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; display: block;">
                Apply Styling To
              </label>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <label class="color-scheme-option">
                  <input type="radio" name="tools-styling-scope" value="all" ${this.scope === 'all' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 10px 12px;">
                    <span style="font-size: 18px;">🌐</span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name" style="font-size: 13px;">All Tools</span>
                      <span class="color-scheme-sub" style="font-size: 11px;">Manager, Importer, Player &amp; Hub</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-styling-scope" value="current" ${this.scope === 'current' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 10px 12px;">
                    <span style="font-size: 18px;">🎯</span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name" style="font-size: 13px;">Just This Tool</span>
                      <span class="color-scheme-sub" style="font-size: 11px;">${this.toolName} only</span>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <!-- 1. Accent Color Scheme Picker (with Mode Dropdown in Top Right) -->
            <div class="form-group" style="margin-bottom: 22px;">
              <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 10px;">
                <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin: 0;">
                  Accent Color Scheme
                </label>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <label for="tools-theme-mode-select" style="font-size: 11px; font-weight: 600; color: var(--text-muted); margin: 0; text-transform: none;">Mode:</label>
                  <select id="tools-theme-mode-select" class="form-input" style="width: auto; min-width: 140px; padding: 3px 8px; font-size: 12px; height: 28px;">
                    <option value="dark" ${this.themeMode === 'dark' ? 'selected' : ''}>🌙 Dark Mode</option>
                    <option value="light" ${this.themeMode === 'light' ? 'selected' : ''}>☀️ Light Mode</option>
                    <option value="auto" ${this.themeMode === 'auto' ? 'selected' : ''}>🔄 Auto (System)</option>
                  </select>
                </div>
              </div>
              <div class="color-scheme-picker" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(135px, 1fr)); gap: 10px;">
                
                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="red" ${this.colorScheme === 'red' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #e63946;"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Red</span>
                      <span class="color-scheme-sub">Classic PK</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="blue" ${this.colorScheme === 'blue' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #2563eb;"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Blue</span>
                      <span class="color-scheme-sub">Cobalt Ocean</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="emerald" ${this.colorScheme === 'emerald' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #00d68f; box-shadow: 0 0 8px rgba(0, 214, 143, 0.4);"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Emerald</span>
                      <span class="color-scheme-sub">Vibrant Green</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="amber" ${this.colorScheme === 'amber' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #ffb000; box-shadow: 0 0 8px rgba(255, 176, 0, 0.4);"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Amber</span>
                      <span class="color-scheme-sub">Warm Gold</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="purple" ${this.colorScheme === 'purple' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #8b5cf6;"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Purple</span>
                      <span class="color-scheme-sub">Modern Violet</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="slate" ${this.colorScheme === 'slate' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #64748b;"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Slate</span>
                      <span class="color-scheme-sub">Silver Gray</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="cyan" ${this.colorScheme === 'cyan' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #00bcd4; box-shadow: 0 0 8px rgba(0, 188, 212, 0.4);"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Cyan</span>
                      <span class="color-scheme-sub">Electric Teal</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="yellow" ${this.colorScheme === 'yellow' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #ffd600; box-shadow: 0 0 8px rgba(255, 214, 0, 0.4);"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Yellow</span>
                      <span class="color-scheme-sub">Solar Gold</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="pink" ${this.colorScheme === 'pink' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #ec4899; box-shadow: 0 0 8px rgba(236, 72, 153, 0.4);"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Pink</span>
                      <span class="color-scheme-sub">Cyber Neon</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-color-scheme" value="black" ${this.colorScheme === 'black' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 8px 10px;">
                    <span class="color-swatch" style="background: #18181b; border: 1.5px solid #ffffff; box-shadow: 0 0 8px rgba(255, 255, 255, 0.25);"></span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Black</span>
                      <span class="color-scheme-sub">Monochrome Noir</span>
                    </div>
                  </div>
                </label>

              </div>
            </div>

            <!-- 3. Theme Style Picker -->
            <div class="form-group">
              <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; display: block;">
                Theme Style
              </label>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                <label class="color-scheme-option">
                  <input type="radio" name="tools-theme-style" value="standard" ${this.themeStyle === 'standard' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 12px 14px;">
                    <span style="font-size: 20px;">✨</span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Standard Modern</span>
                      <span class="color-scheme-sub">Clean modern interface</span>
                    </div>
                  </div>
                </label>

                <label class="color-scheme-option">
                  <input type="radio" name="tools-theme-style" value="retro" ${this.themeStyle === 'retro' ? 'checked' : ''}>
                  <div class="color-scheme-card" style="padding: 12px 14px;">
                    <span style="font-size: 20px;">📟</span>
                    <div class="color-scheme-info">
                      <span class="color-scheme-name">Retro CRT</span>
                      <span class="color-scheme-sub">Phosphor terminal style</span>
                    </div>
                  </div>
                </label>
              </div>
            </div>

          </div>

          <!-- Modal Footer -->
          <div style="padding: 16px 24px; background: rgba(0, 0, 0, 0.2); border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end;">
            <button type="button" id="btn-done-tools-styling" class="btn btn-primary btn-sm">Done</button>
          </div>

        </div>
      `;

      // Attach event listeners inside the modal
      const closeBtn = modal.querySelector('#btn-close-tools-styling');
      if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal());

      const doneBtn = modal.querySelector('#btn-done-tools-styling');
      if (doneBtn) doneBtn.addEventListener('click', () => this.closeModal());

      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModal();
      });

      // Scope change
      modal.querySelectorAll('input[name="tools-styling-scope"]').forEach(r => {
        r.addEventListener('change', (e) => {
          if (e.target.checked) {
            this.scope = e.target.value;
            this.applyTheme({ scope: this.scope, showToast: true });
          }
        });
      });

      // Color scheme change
      modal.querySelectorAll('input[name="tools-color-scheme"]').forEach(r => {
        r.addEventListener('change', (e) => {
          if (e.target.checked) {
            this.colorScheme = e.target.value;
            this.applyTheme({ colorScheme: this.colorScheme, showToast: true });
          }
        });
      });

      // Color mode change (dropdown)
      const modeSelect = modal.querySelector('#tools-theme-mode-select');
      if (modeSelect) {
        modeSelect.addEventListener('change', (e) => {
          this.themeMode = e.target.value;
          this.applyTheme({ themeMode: this.themeMode, showToast: true });
        });
      }

      modal.querySelectorAll('input[name="tools-theme-mode"]').forEach(r => {
        r.addEventListener('change', (e) => {
          if (e.target.checked) {
            this.themeMode = e.target.value;
            this.applyTheme({ themeMode: this.themeMode, showToast: true });
          }
        });
      });

      // Theme style change
      modal.querySelectorAll('input[name="tools-theme-style"]').forEach(r => {
        r.addEventListener('change', (e) => {
          if (e.target.checked) {
            this.themeStyle = e.target.value;
            this.applyTheme({ themeStyle: this.themeStyle, showToast: true });
          }
        });
      });

      modal.dataset.initialized = 'true';
      return modal;
    }

    openModal() {
      this._loadStoredSettings();
      const modal = this._ensureModalExists();
      if (!modal) return;

      if (!modal.parentNode && typeof document !== 'undefined' && document.body) {
        document.body.appendChild(modal);
      }

      // Update active states
      const scopeRadio = modal.querySelector(`input[name="tools-styling-scope"][value="${this.scope}"]`);
      if (scopeRadio) scopeRadio.checked = true;

      const schemeRadio = modal.querySelector(`input[name="tools-color-scheme"][value="${this.colorScheme}"]`);
      if (schemeRadio) schemeRadio.checked = true;

      const modeSelect = modal.querySelector('#tools-theme-mode-select');
      if (modeSelect) modeSelect.value = this.themeMode;

      const modeRadio = modal.querySelector(`input[name="tools-theme-mode"][value="${this.themeMode}"]`);
      if (modeRadio) modeRadio.checked = true;

      const styleRadio = modal.querySelector(`input[name="tools-theme-style"][value="${this.themeStyle}"]`);
      if (styleRadio) styleRadio.checked = true;

      modal.classList.remove('hidden');
      modal.style.display = 'flex';
    }

    closeModal() {
      const modal = document.getElementById('modal-tools-styling');
      if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
      }
    }

    showToast(message) {
      let toast = document.getElementById('toast-styling-notification');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast-styling-notification';
        toast.className = 'toast-notification';
        toast.style.cssText = 'position: fixed; bottom: 24px; right: 24px; background: var(--bg-surface-elevated, #1a2334); color: #fff; padding: 12px 20px; border-radius: 8px; border: 1px solid var(--border-medium, rgba(255,255,255,0.16)); box-shadow: 0 8px 24px rgba(0,0,0,0.5); z-index: 100000; font-size: 13.5px; font-weight: 500; display: flex; align-items: center; gap: 10px; transition: opacity 0.3s ease, transform 0.3s ease;';
        document.body.appendChild(toast);
      }

      toast.innerHTML = `<span>✨</span> <span>${message}</span>`;
      toast.classList.remove('hidden');
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';

      if (this._toastTimer) clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        setTimeout(() => toast.classList.add('hidden'), 350);
      }, 3000);
    }
  }

  const instance = new ToolsStylingManager();

  // Auto-run theme immediately if in browser
  if (typeof window !== 'undefined') {
    instance.init();
  }

  return instance;
}));
