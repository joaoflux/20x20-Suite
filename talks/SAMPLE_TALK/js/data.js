/**
 * PechaKucha Archive - Data Layer
 * Handles loading, caching, querying, and filtering archive data.
 */

class ArchiveDataStore {
  constructor() {
    this.archiveData = null;
    this.allTalks = [];
    this.eventsMap = new Map();
    this.talksMap = new Map();
    this.isLoaded = false;
  }

  /**
   * Fetches data/archive.json and indexes events and talks.
   */
  async loadArchive(jsonPath = 'data/archive.json') {
    try {
      const url = jsonPath.includes('?') ? jsonPath : `${jsonPath}?t=${Date.now()}`;
      const response = await fetch(url, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (!response.ok) {
        throw new Error(`Failed to load ${jsonPath}: ${response.status} ${response.statusText}`);
      }
      this.archiveData = await response.json();
      this._indexData();
      this.isLoaded = true;
      return this.archiveData;
    } catch (err) {
      console.error('DataStore load error:', err);
      throw err;
    }
  }

  _indexData() {
    this.allTalks = [];
    this.eventsMap.clear();
    this.talksMap.clear();

    if (!this.archiveData || !this.archiveData.events) return;

    for (const event of this.archiveData.events) {
      if (event.hidden === true || event.included === false) {
        continue;
      }

      const visibleTalks = (event.talks || []).filter(t => t.hidden !== true && t.included !== false);
      if (visibleTalks.length === 0) {
        continue;
      }

      const eventCopy = {
        ...event,
        talks: visibleTalks,
        talkCount: visibleTalks.length
      };

      this.eventsMap.set(event.id, eventCopy);
      for (const talk of visibleTalks) {
        if (!talk.eventId) talk.eventId = event.id;
        if (!talk.eventTitle) talk.eventTitle = event.title;
        this.allTalks.push(talk);
        this.talksMap.set(talk.id, talk);
      }
    }
  }

  getSiteName() {
    if (!this.archiveData) return 'PechaKucha Archive';
    const raw = this.archiveData.siteName || this.archiveData.archiveTitle || 'PechaKucha Archive';
    if (typeof raw === 'object' && raw !== null) {
      const curLang = (window.i18n && window.i18n.getLanguage) ? window.i18n.getLanguage() : 'en';
      const defLang = this.getDefaultLanguage() || 'en';
      return (raw[curLang] && typeof raw[curLang] === 'string' && raw[curLang].trim())
        ? raw[curLang].trim()
        : ((raw[defLang] && typeof raw[defLang] === 'string' && raw[defLang].trim())
          ? raw[defLang].trim()
          : ((raw['en'] && typeof raw['en'] === 'string' && raw['en'].trim())
            ? raw['en'].trim()
            : ((raw['de'] && typeof raw['de'] === 'string' && raw['de'].trim())
              ? raw['de'].trim()
              : (Object.values(raw).find(v => typeof v === 'string' && v.trim()) || 'PechaKucha Archive'))));
    }
    return typeof raw === 'string' ? raw : 'PechaKucha Archive';
  }

  getArchiveTitle() {
    if (!this.archiveData) return (window.i18n ? window.i18n.t('siteDefaultTitle') : 'PechaKucha Presentation Archive');
    const raw = this.archiveData.archiveTitle;
    if (!raw) {
      return window.i18n ? window.i18n.t('siteDefaultTitle') : 'PechaKucha Presentation Archive';
    }
    if (typeof raw === 'object' && raw !== null) {
      const curLang = (window.i18n && window.i18n.getLanguage) ? window.i18n.getLanguage() : 'en';
      const defLang = this.getDefaultLanguage() || 'en';
      const localized = (raw[curLang] && typeof raw[curLang] === 'string' && raw[curLang].trim())
        ? raw[curLang].trim()
        : ((raw[defLang] && typeof raw[defLang] === 'string' && raw[defLang].trim())
          ? raw[defLang].trim()
          : ((raw['en'] && typeof raw['en'] === 'string' && raw['en'].trim())
            ? raw['en'].trim()
            : ((raw['de'] && typeof raw['de'] === 'string' && raw['de'].trim())
              ? raw['de'].trim()
              : (Object.values(raw).find(v => typeof v === 'string' && v.trim()) || ''))));
      if (localized) return localized;
    }
    const defaultTitles = [
      'PechaKucha Presentation Archive',
      'PechaKucha Vortragsarchiv',
      'Archives des Présentations PechaKucha',
      'Archivo de Presentaciones PechaKucha'
    ];
    if (typeof raw === 'string' && defaultTitles.includes(raw.trim())) {
      return window.i18n ? window.i18n.t('siteDefaultTitle') : raw;
    }
    return typeof raw === 'string' ? raw : 'PechaKucha Presentation Archive';
  }

  getArchiveDescription() {
    if (!this.archiveData) return (window.i18n ? window.i18n.t('siteDefaultDesc') : '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.');
    const raw = this.archiveData.archiveDescription;
    if (!raw) {
      return window.i18n ? window.i18n.t('siteDefaultDesc') : '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.';
    }
    if (typeof raw === 'object' && raw !== null) {
      const curLang = (window.i18n && window.i18n.getLanguage) ? window.i18n.getLanguage() : 'en';
      const defLang = this.getDefaultLanguage() || 'en';
      const localized = (raw[curLang] && typeof raw[curLang] === 'string' && raw[curLang].trim())
        ? raw[curLang].trim()
        : ((raw[defLang] && typeof raw[defLang] === 'string' && raw[defLang].trim())
          ? raw[defLang].trim()
          : ((raw['en'] && typeof raw['en'] === 'string' && raw['en'].trim())
            ? raw['en'].trim()
            : ((raw['de'] && typeof raw['de'] === 'string' && raw['de'].trim())
              ? raw['de'].trim()
              : (Object.values(raw).find(v => typeof v === 'string' && v.trim()) || ''))));
      if (localized) return localized;
    }
    const defaultDescs = [
      '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.',
      '20 images &times; 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.',
      '20 Bilder × 20 Sekunden. Vorträge aus dem PechaKucha-Archiv entdecken und anhören.',
      '20 images × 20 secondes. Découvrez et écoutez les présentations des archives PechaKucha.',
      '20 imágenes × 20 segundos. Explora y escucha charlas grabadas del archivo PechaKucha.'
    ];
    if (typeof raw === 'string' && defaultDescs.includes(raw.trim())) {
      return window.i18n ? window.i18n.t('siteDefaultDesc') : raw;
    }
    return typeof raw === 'string' ? raw : '';
  }

  getTheme() {
    if (!this.archiveData) return 'standard';
    if (this.archiveData.theme) return this.archiveData.theme;
    if (this.archiveData.colorScheme && this.archiveData.colorScheme.startsWith('retro')) return 'retro';
    return 'standard';
  }

  getColorScheme() {
    if (!this.archiveData) return 'red';
    let scheme = this.archiveData.colorScheme || 'red';
    if (scheme === 'retro-green' || scheme === 'retro-emerald') return 'emerald';
    if (scheme === 'retro-amber') return 'amber';
    if (scheme.startsWith('retro-')) return scheme.replace('retro-', '');
    return scheme;
  }

  getThemeMode() {
    if (!this.archiveData) return 'dark';
    return this.archiveData.themeMode || this.archiveData.mode || 'dark';
  }

  getLanguages() {
    return this.archiveData && Array.isArray(this.archiveData.languages) 
      ? this.archiveData.languages 
      : ['en', 'de', 'fr', 'es'];
  }

  getDefaultLanguage() {
    return this.archiveData ? (this.archiveData.defaultLanguage || 'en') : 'en';
  }

  showMissingAudioIndicator() {
    return this.archiveData ? (this.archiveData.showMissingAudioIndicator !== false) : true;
  }

  isSingleTalk() {
    if (!this.archiveData) return false;
    if (this.archiveData.isSingleTalk === true || this.archiveData.singleTalk === true) return true;
    return this.allTalks.length === 1 && (!this.archiveData.startPage || this.archiveData.startPage.showTalks === false);
  }

  getContentProtection() {
    if (!this.archiveData) return { enabled: false, canvasRendering: true, blobAudio: true, preventContextMenu: true, watermark: "" };
    const cp = this.archiveData.contentProtection;
    if (typeof cp === "boolean") {
      return { enabled: cp, canvasRendering: true, blobAudio: true, preventContextMenu: true, watermark: "" };
    }
    if (typeof cp === "object" && cp !== null) {
      return {
        enabled: cp.enabled === true,
        canvasRendering: cp.canvasRendering !== false,
        blobAudio: cp.blobAudio !== false,
        preventContextMenu: cp.preventContextMenu !== false,
        watermark: cp.watermark || ""
      };
    }
    return { enabled: false, canvasRendering: true, blobAudio: true, preventContextMenu: true, watermark: "" };
  }

  isContentProtectionEnabled() {
    const cp = this.getContentProtection();
    return cp && cp.enabled === true;
  }

  getPasswordProtection() {
    if (!this.archiveData) return { enabled: false, hash: '', hint: '' };
    const pp = this.archiveData.passwordProtection;
    if (typeof pp === 'object' && pp !== null) {
      return {
        enabled: pp.enabled === true,
        hash: pp.hash || '',
        hint: pp.hint || ''
      };
    }
    return { enabled: false, hash: '', hint: '' };
  }

  isPasswordProtected() {
    const pp = this.getPasswordProtection();
    return pp && pp.enabled === true && Boolean(pp.hash);
  }

  async verifyPassword(inputPassword, salt = 'pk_archive_salt') {
    const pp = this.getPasswordProtection();
    if (!pp.enabled || !pp.hash) return true;
    if (!inputPassword) return false;
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(inputPassword + ':' + salt);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const computedHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      return computedHash.toLowerCase() === pp.hash.toLowerCase();
    } catch (e) {
      console.error('Password verification error:', e);
      return false;
    }
  }

  isSessionUnlocked(slug) {
    const targetSlug = slug || (this.archiveData ? (this.archiveData.siteSlug || this.archiveData.archiveSlug || 'default') : 'default');
    try {
      return sessionStorage.getItem(`pk_unlocked_${targetSlug}`) === '1';
    } catch (e) {
      return false;
    }
  }

  setSessionUnlocked(slug) {
    const targetSlug = slug || (this.archiveData ? (this.archiveData.siteSlug || this.archiveData.archiveSlug || 'default') : 'default');
    try {
      sessionStorage.setItem(`pk_unlocked_${targetSlug}`, '1');
    } catch (e) {}
  }

  getPages() {
    return (this.archiveData && this.archiveData.pages) ? this.archiveData.pages : {};
  }

  getPage(pageKey) {
    const pages = this.getPages();
    return pages[pageKey] || null;
  }

  getContactPageConfig() {
    const pages = this.getPages();
    return pages.contact || null;
  }

  isContactEnabled() {
    const contact = this.getContactPageConfig();
    return !!(contact && contact.enabled !== false);
  }

  getPartnerConfig() {
    if (!this.archiveData) return { enabled: false, showInNav: false, showInHeaderDropdown: false, openInNewTab: true, items: [] };
    const p = this.archiveData.partners;
    if (typeof p === 'object' && p !== null) {
      return {
        enabled: p.enabled === true,
        showInNav: p.showInNav === true,
        showInHeaderDropdown: p.showInHeaderDropdown === true,
        openInNewTab: p.openInNewTab !== false,
        items: Array.isArray(p.items) ? p.items : []
      };
    }
    return { enabled: false, showInNav: false, showInHeaderDropdown: false, openInNewTab: true, items: [] };
  }

  isPartnersNavEnabled() {
    const config = this.getPartnerConfig();
    return config.enabled && config.showInNav && config.items.length > 0;
  }

  isPartnersDropdownEnabled() {
    const config = this.getPartnerConfig();
    return config.enabled && config.showInHeaderDropdown && config.items.length > 0;
  }

  getPartnerSites() {
    const config = this.getPartnerConfig();
    if (!config.enabled || !Array.isArray(config.items)) return [];

    const curLang = (window.i18n && window.i18n.getLanguage) ? window.i18n.getLanguage() : 'en';
    const defLang = this.getDefaultLanguage() || 'en';

    return config.items.map(item => {
      let title = '';
      if (typeof item.title === 'object' && item.title !== null) {
        title = item.title[curLang] || item.title[defLang] || item.title['en'] || item.title['de'] || Object.values(item.title).find(v => v) || '';
      } else if (typeof item.title === 'string') {
        title = item.title;
      }

      let description = '';
      if (typeof item.description === 'object' && item.description !== null) {
        description = item.description[curLang] || item.description[defLang] || item.description['en'] || item.description['de'] || Object.values(item.description).find(v => v) || '';
      } else if (typeof item.description === 'string') {
        description = item.description;
      }

      let openInNewTab = config.openInNewTab;
      if (item.openInNewTab === true || item.openInNewTab === 'true') {
        openInNewTab = true;
      } else if (item.openInNewTab === false || item.openInNewTab === 'false') {
        openInNewTab = false;
      }

      return {
        ...item,
        title: title.trim(),
        description: description.trim(),
        url: (item.url || '').trim(),
        openInNewTab: openInNewTab
      };
    }).filter(item => item.title && item.url);
  }

  getEvents() {
    return Array.from(this.eventsMap.values());
  }

  /**
   * Returns all events sorted chronologically by event date.
   * @param {'newest'|'oldest'} order
   */
  getEventsSorted(order = 'newest') {
    const list = Array.from(this.eventsMap.values());
    list.sort((a, b) => {
      const timeA = this.parseDateToTimestamp(a.date);
      const timeB = this.parseDateToTimestamp(b.date);
      if (timeA === timeB) {
        return (a.title || a.id || '').localeCompare(b.title || b.id || '');
      }
      return order === 'newest' ? (timeB - timeA) : (timeA - timeB);
    });
    return list;
  }

  getEventById(eventId) {
    return this.eventsMap.get(eventId) || null;
  }

  getTalkById(talkId) {
    return this.talksMap.get(talkId) || null;
  }

  getAllTalks() {
    return this.allTalks;
  }

  getTalks() {
    return this.allTalks;
  }

  getStats() {
    const eventsCount = this.eventsMap.size;
    const talksCount = this.allTalks.length;
    let slidesCount = 0;
    for (const t of this.allTalks) {
      slidesCount += t.slideCount || (t.slides ? t.slides.length : 20);
    }
    return {
      eventsCount,
      talksCount,
      slidesCount
    };
  }

  /**
   * Finds the next talk in the same event.
   */
  getNextTalk(talkId) {
    const currentTalk = this.getTalkById(talkId);
    if (!currentTalk) return null;
    const event = this.getEventById(currentTalk.eventId);
    if (!event || !event.talks) return null;

    const idx = event.talks.findIndex(t => t.id === talkId);
    if (idx !== -1 && idx + 1 < event.talks.length) {
      return event.talks[idx + 1];
    }
    return null;
  }

  /**
   * Finds the previous talk in the same event.
   */
  getPrevTalk(talkId) {
    const currentTalk = this.getTalkById(talkId);
    if (!currentTalk) return null;
    const event = this.getEventById(currentTalk.eventId);
    if (!event || !event.talks) return null;

    const idx = event.talks.findIndex(t => t.id === talkId);
    if (idx > 0) {
      return event.talks[idx - 1];
    }
    return null;
  }

  getStartPageOrder() {
    const startPage = this.getStartPageConfig();
    return startPage.order || 'chronological';
  }

  getStartPageConfig() {
    const defaultStartPage = {
      order: 'chronological',
      clusterByEvent: true,
      featuredMode: 'none',
      showFeatured: false,
      featuredTalkId: null,
      featuredTitle: '',
      featuredText: '',
      showTalks: true,
      talksMode: 'all'
    };
    if (!this.archiveData) return defaultStartPage;

    const startPage = (typeof this.archiveData.startPage === 'object' && this.archiveData.startPage !== null)
      ? this.archiveData.startPage
      : {};

    const order = startPage.order || this.archiveData.startPageOrder || 'chronological';
    const clusterByEvent = (startPage.clusterByEvent !== false && this.archiveData.clusterByEvent !== false);
    let featuredTalkId = startPage.featuredTalkId || null;

    // Check if any talk is explicitly marked featured: true
    const allTalks = this.getAllTalks();
    const featTalk = allTalks.find(t => t.featured === true);
    if (featTalk) {
      featuredTalkId = featTalk.id;
    }

    let featuredMode = startPage.featuredMode;
    if (!featuredMode) {
      if (startPage.showFeatured === true || (startPage.showFeatured !== false && featTalk)) {
        featuredMode = 'handpicked';
      } else {
        featuredMode = 'none';
      }
    }

    const showFeatured = (featuredMode === 'handpicked' || featuredMode === 'random');
    const featuredTitle = startPage.featuredTitle || '';
    const featuredText = startPage.featuredText || startPage.featuredNote || '';
    const showTalks = (startPage.showTalks !== false);
    const talksMode = startPage.talksMode || 'all';

    return {
      order,
      clusterByEvent,
      featuredMode,
      showFeatured,
      featuredTalkId,
      featuredTitle,
      featuredText,
      showTalks,
      talksMode
    };
  }

  getFeaturedTalk() {
    const config = this.getStartPageConfig();
    if (!config.showFeatured || config.featuredMode === 'none') return null;

    if (config.featuredMode === 'handpicked') {
      if (config.featuredTalkId) {
        const talk = this.getTalkById(config.featuredTalkId);
        if (talk) return talk;
      }
      const allTalks = this.getAllTalks();
      const featTalk = allTalks.find(t => t.featured === true);
      if (featTalk) return featTalk;
      return allTalks.length > 0 ? allTalks[0] : null;
    }

    if (config.featuredMode === 'random') {
      if (this._sessionRandomFeaturedTalk) {
        return this._sessionRandomFeaturedTalk;
      }
      let candidatePool = [];
      if (config.showTalks && config.talksMode === 'selected') {
        candidatePool = this.getStartPageTalks();
      }
      if (!candidatePool || candidatePool.length === 0) {
        candidatePool = this.getAllTalks();
      }
      if (candidatePool.length === 0) return null;

      const randIdx = Math.floor(Math.random() * candidatePool.length);
      this._sessionRandomFeaturedTalk = candidatePool[randIdx];
      return this._sessionRandomFeaturedTalk;
    }

    return null;
  }

  getStartPageTalks() {
    const config = this.getStartPageConfig();
    const allTalks = this.getAllTalks();
    if (!config.showTalks) return [];

    if (config.talksMode === 'selected') {
      const selected = allTalks.filter(t => t.selectedForStartPage === true || t.startPageSelected === true);
      return selected.length > 0 ? selected : allTalks;
    }
    return allTalks;
  }

  getStartPageTalksSorted(order = 'newest') {
    const list = [...this.getStartPageTalks()];
    list.sort((a, b) => {
      const timeA = this.parseDateToTimestamp(a.date);
      const timeB = this.parseDateToTimestamp(b.date);
      if (timeA === timeB) {
        return (a.id || '').localeCompare(b.id || '');
      }
      return order === 'newest' ? (timeB - timeA) : (timeA - timeB);
    });
    return list;
  }

  isPaginationEnabled() {
    return this.archiveData ? (this.archiveData.enablePagination !== false) : true;
  }

  getNavigationConfig() {
    const nav = this.archiveData ? this.archiveData.navigation : null;
    if (!nav) return { talks: true, events: true, explore: true };
    return {
      talks: nav.talks !== false,
      events: nav.events !== false,
      explore: nav.explore !== false
    };
  }

  isSearchEngineHidden() {
    return this.archiveData ? (this.archiveData.hideFromSearchEngines === true) : false;
  }

  /**
   * Helper to parse date strings into timestamps for chronological sorting.
   * Supports 'DD.MM.YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY', 'YYYY', etc.
   */
  parseDateToTimestamp(dateStr) {
    if (!dateStr) return 0;
    const s = String(dateStr).trim();
    const deMatch = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (deMatch) {
      return new Date(parseInt(deMatch[3], 10), parseInt(deMatch[2], 10) - 1, parseInt(deMatch[1], 10)).getTime();
    }
    const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoMatch) {
      return new Date(parseInt(isoMatch[1], 10), parseInt(isoMatch[2], 10) - 1, parseInt(isoMatch[3], 10)).getTime();
    }
    const yearMatch = s.match(/^(\d{4})$/);
    if (yearMatch) {
      return new Date(parseInt(yearMatch[1], 10), 0, 1).getTime();
    }
    const parsed = Date.parse(s);
    return isNaN(parsed) ? 0 : parsed;
  }

  /**
   * Returns all talks sorted chronologically.
   * @param {'newest'|'oldest'} order
   */
  getAllTalksSorted(order = 'newest') {
    const list = [...this.allTalks];
    list.sort((a, b) => {
      const timeA = this.parseDateToTimestamp(a.date);
      const timeB = this.parseDateToTimestamp(b.date);
      if (timeA === timeB) {
        return (a.id || '').localeCompare(b.id || '');
      }
      return order === 'newest' ? (timeB - timeA) : (timeA - timeB);
    });
    return list;
  }

  /**
   * Extracts all unique years from event and talk dates, sorted descending.
   */
  getUniqueYears() {
    const yearsSet = new Set();
    for (const t of this.allTalks) {
      if (t.date) {
        const m = String(t.date).match(/\b(19\d\d|20\d\d)\b/);
        if (m) yearsSet.add(m[1]);
      }
    }
    for (const e of this.eventsMap.values()) {
      if (e.date) {
        const m = String(e.date).match(/\b(19\d\d|20\d\d)\b/);
        if (m) yearsSet.add(m[1]);
      }
    }
    return Array.from(yearsSet).sort((a, b) => parseInt(b, 10) - parseInt(a, 10));
  }

  /**
   * Extracts all unique location strings, sorted alphabetically.
   */
  getUniqueLocations() {
    const locsSet = new Set();
    for (const e of this.eventsMap.values()) {
      if (e.location && e.location.trim()) {
        locsSet.add(e.location.trim());
      }
    }
    return Array.from(locsSet).sort((a, b) => a.localeCompare(b));
  }

  /**
   * Extracts all unique languages declared in talks.
   */
  getUniqueLanguages() {
    const langSet = new Set();
    for (const t of this.allTalks) {
      if (t.language && t.language.trim()) {
        langSet.add(t.language.trim());
      }
    }
    return Array.from(langSet).sort((a, b) => a.localeCompare(b));
  }

  /**
   * Multi-faceted faceted search and filtering across all talks.
   * @param {Object} options { query, eventId, language, location, year }
   */
  searchTalksFaceted({ query = '', eventId = '', language = '', location = '', year = '' } = {}) {
    let results = this.allTalks;

    if (eventId && eventId !== 'ALL') {
      results = results.filter(talk => talk.eventId === eventId);
    }

    if (language && language !== 'ALL') {
      const targetLang = language.toLowerCase();
      results = results.filter(talk => (talk.language && talk.language.toLowerCase() === targetLang));
    }

    if (location && location !== 'ALL') {
      const targetLoc = location.toLowerCase();
      results = results.filter(talk => {
        const ev = this.getEventById(talk.eventId);
        return ev && ev.location && ev.location.toLowerCase() === targetLoc;
      });
    }

    if (year && year !== 'ALL') {
      results = results.filter(talk => {
        const talkDate = talk.date || '';
        const ev = this.getEventById(talk.eventId);
        const evDate = (ev && ev.date) ? ev.date : '';
        return talkDate.includes(year) || evDate.includes(year);
      });
    }

    if (query && query.trim() !== '') {
      const q = query.toLowerCase().trim();
      results = results.filter(talk => {
        const titleMatch = talk.title && talk.title.toLowerCase().includes(q);
        const speakerMatch = talk.speaker && talk.speaker.toLowerCase().includes(q);
        const eventMatch = talk.eventTitle && talk.eventTitle.toLowerCase().includes(q);
        const dateMatch = talk.date && talk.date.toLowerCase().includes(q);
        
        let notesMatch = false;
        if (talk.notes && Array.isArray(talk.notes)) {
          notesMatch = talk.notes.some(n => n.toLowerCase().includes(q));
        }

        return titleMatch || speakerMatch || eventMatch || dateMatch || notesMatch;
      });
    }

    return results;
  }

  /**
   * Performs search and filter across all talks.
   */
  searchTalks(query = '', eventFilter = null) {
    return this.searchTalksFaceted({ query, eventId: eventFilter });
  }
}

// Global instance
window.dataStore = new ArchiveDataStore();

