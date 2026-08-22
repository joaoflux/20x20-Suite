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
    return this.archiveData ? (this.archiveData.siteName || this.archiveData.archiveTitle || 'PechaKucha Archive') : 'PechaKucha Archive';
  }

  getArchiveTitle() {
    if (!this.archiveData) return (window.i18n ? window.i18n.t('siteDefaultTitle') : 'PechaKucha Presentation Archive');
    const raw = this.archiveData.archiveTitle;
    const defaultTitles = [
      'PechaKucha Presentation Archive',
      'PechaKucha Vortragsarchiv',
      'Archives des Présentations PechaKucha',
      'Archivo de Presentaciones PechaKucha'
    ];
    if (!raw || defaultTitles.includes(raw.trim())) {
      return window.i18n ? window.i18n.t('siteDefaultTitle') : (raw || 'PechaKucha Presentation Archive');
    }
    return raw;
  }

  getArchiveDescription() {
    if (!this.archiveData) return (window.i18n ? window.i18n.t('siteDefaultDesc') : '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.');
    const raw = this.archiveData.archiveDescription;
    const defaultDescs = [
      '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.',
      '20 images &times; 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.',
      '20 Bilder × 20 Sekunden. Vorträge aus dem PechaKucha-Archiv entdecken und anhören.',
      '20 images × 20 secondes. Découvrez et écoutez les présentations des archives PechaKucha.',
      '20 imágenes × 20 segundos. Explora y escucha charlas grabadas del archivo PechaKucha.'
    ];
    if (!raw || defaultDescs.includes(raw.trim())) {
      return window.i18n ? window.i18n.t('siteDefaultDesc') : (raw || '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.');
    }
    return raw;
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

  getPages() {
    return (this.archiveData && this.archiveData.pages) ? this.archiveData.pages : {};
  }

  getPage(pageKey) {
    const pages = this.getPages();
    return pages[pageKey] || null;
  }

  getEvents() {
    return Array.from(this.eventsMap.values());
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
    return this.archiveData ? (this.archiveData.startPageOrder || 'chronological') : 'chronological';
  }

  isPaginationEnabled() {
    return this.archiveData ? (this.archiveData.enablePagination !== false) : true;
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

