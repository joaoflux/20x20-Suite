/**
 * PechaKucha 20x20 Archive - Internationalization (i18n) Module
 * Supports English (en), German (de), French (fr), Spanish (es)
 */

(function (window) {
  'use strict';

  const TRANSLATIONS = {
    en: {
      home: 'Home',
      siteDefaultTitle: 'PechaKucha Presentation Archive',
      siteDefaultDesc: '20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.',
      searchPlaceholder: 'Search by speaker, title, or event...',
      allEvents: 'All Events',
      allEventsNav: 'Events',
      prevEvent: 'Prev Event',
      nextEvent: 'Next Event',
      allTalks: 'All Talks',
      allTalksDesc: 'Browse all recorded PechaKucha presentations sorted by date.',
      explore: 'Explore',
      exploreDesc: 'Search talks by keyword, event, language, location, or year.',
      filterByEvent: 'Event',
      filterByLanguage: 'Language',
      filterByLocation: 'Location',
      filterByYear: 'Year',
      allLanguages: 'All Languages',
      allLocations: 'All Locations',
      allYears: 'All Years',
      perPage: 'Per page:',
      showAll: 'All',
      previousPage: 'Previous',
      nextPage: 'Next',
      pageOf: 'Page {current} of {total}',
      clearAllFilters: 'Clear Filters',
      matchingTalksFound: '{count} talks found',
      keyboardShortcuts: 'Keyboard Shortcuts',
      events: 'Events',
      talks: 'Talks',
      slides: 'Slides',
      talksCount: '{count} Talks',
      slideCount: '{count} slides',
      noAudio: 'No Audio',
      playTalk: 'Play Talk',
      playTalkTooltip: 'Play recorded talk',
      noTalksFound: 'No talks found',
      noTalksDesc: 'Try adjusting your search terms or clearing the active filters.',
      showAllTalks: 'Show All Talks',
      backToArchive: 'Archive',
      backToArchiveTooltip: 'Back to Archive (Esc)',
      returnToCatalogTooltip: 'Return to Start Page',
      clearSearch: 'Clear search',
      startTalk: 'Start Talk',
      resumeTalk: 'Resume Talk',
      introPlaying: 'Intro ({time})',
      resumeIntro: 'Resume Intro ({time})',
      skipIntro: 'Skip Intro →',
      skipIntroTooltip: 'Skip intro and jump directly to Slide 1',
      jumpToStartTooltip: 'Jump to Beginning (Home)',
      jumpToEndTooltip: 'Jump to End (End)',
      prevSlideTooltip: 'Previous Slide (←)',
      nextSlideTooltip: 'Next Slide (→)',
      playPauseTooltip: 'Play / Pause (Space)',
      play: 'Play',
      pause: 'Pause',
      fullscreenTooltip: 'Toggle Fullscreen (F)',
      notesTooltip: 'Speaker Notes (N)',
      notes: 'Notes',
      presenterNotes: 'Presenter Notes',
      noNotes: 'No notes available for this slide.',
      nextSlideLabel: 'Next Slide:',
      closeNotes: 'Close notes',
      closeShortcuts: 'Close shortcuts modal',
      slideIndicatorHtml: 'Slide <strong id="indicator-cur-slide">{current}</strong> of <strong>{total}</strong>',
      slideTooltip: 'Slide {slide} ({time})',
      playbackSpeedTooltip: 'Playback Speed',
      volumeTooltip: 'Mute / Unmute (M)',
      volumeSlider: 'Volume slider',
      autoplay: 'Autoplay',
      autoplayTooltip: 'Autoplay Next Talk',
      shortcutsTooltip: 'Keyboard Shortcuts (K or ?)',
      shortcutsModalTitle: 'Keyboard Shortcuts',
      shortcutsGroupPlayback: 'Playback & Navigation Controls',
      shortcutPlayPause: 'Play / Pause',
      shortcutBeginning: 'Jump to Beginning',
      shortcutPrevSlide: 'Previous Slide',
      shortcutNextSlide: 'Next Slide',
      shortcutEnd: 'Jump to End (Final Slide)',
      shortcutFullscreen: 'Toggle Fullscreen',
      shortcutMute: 'Toggle Mute / Audio',
      shortcutNotes: 'Toggle Speaker Notes',
      shortcutShortcuts: 'Toggle Keyboard Shortcuts',
      shortcutClose: 'Close Modal / Exit to Catalog',
      resetFilters: 'Reset Filters',
      showingTalksFrom: 'Showing talks from {event}',
      language: 'Language',
      about: 'About',
      readMore: '... more',
      showLess: '↑ Less',
      shuffle: 'Shuffle',
      shuffleTooltip: 'Shuffle talks in random order',
      legalNotice: 'Legal Notice',
      privacyPolicy: 'Privacy Policy',
      pages: 'Pages',
      closePage: 'Close Page',
      contactInfo: 'Contact Information',
      allRightsReserved: 'All rights reserved.'
    },
    de: {
      home: 'Start',
      siteDefaultTitle: 'PechaKucha Vortragsarchiv',
      siteDefaultDesc: '20 Bilder × 20 Sekunden. Vorträge aus dem PechaKucha-Archiv entdecken und anhören.',
      searchPlaceholder: 'Nach Sprecher, Titel oder Event suchen...',
      allEvents: 'Alle Events',
      allEventsNav: 'Events',
      prevEvent: 'Vorheriges Event',
      nextEvent: 'Nächstes Event',
      allTalks: 'Alle Vorträge',
      allTalksDesc: 'Alle aufgenommenen PechaKucha-Vorträge sortiert nach Datum entdecken.',
      explore: 'Erkunden',
      exploreDesc: 'Durchsuche Vorträge nach Begriff, Event, Sprache, Ort oder Jahr.',
      filterByEvent: 'Event',
      filterByLanguage: 'Sprache',
      filterByLocation: 'Ort',
      filterByYear: 'Jahr',
      allLanguages: 'Alle Sprachen',
      allLocations: 'Alle Orte',
      allYears: 'Alle Jahre',
      perPage: 'Pro Seite:',
      showAll: 'Alle',
      previousPage: 'Zurück',
      nextPage: 'Weiter',
      pageOf: 'Seite {current} von {total}',
      clearAllFilters: 'Filter löschen',
      matchingTalksFound: '{count} Vorträge gefunden',
      keyboardShortcuts: 'Tastaturkürzel',
      events: 'Events',
      talks: 'Vorträge',
      slides: 'Folien',
      talksCount: '{count} Vorträge',
      slideCount: '{count} Folien',
      noAudio: 'Ohne Audio',
      playTalk: 'Vortrag abspielen',
      playTalkTooltip: 'Aufgenommenen Vortrag abspielen',
      noTalksFound: 'Keine Vorträge gefunden',
      noTalksDesc: 'Versuche einen anderen Suchbegriff oder setze die Filter zurück.',
      showAllTalks: 'Alle Vorträge anzeigen',
      backToArchive: 'Archiv',
      backToArchiveTooltip: 'Zurück zum Archiv (Esc)',
      returnToCatalogTooltip: 'Zurück zur Startseite',
      clearSearch: 'Suche löschen',
      startTalk: 'Vortrag starten',
      resumeTalk: 'Vortrag fortsetzen',
      introPlaying: 'Intro ({time})',
      resumeIntro: 'Intro fortsetzen ({time})',
      skipIntro: 'Intro überspringen →',
      skipIntroTooltip: 'Intro überspringen und direkt zu Folie 1 springen',
      jumpToStartTooltip: 'Zum Anfang springen (Pos1)',
      jumpToEndTooltip: 'Zum Ende springen (Ende)',
      prevSlideTooltip: 'Vorherige Folie (←)',
      nextSlideTooltip: 'Nächste Folie (→)',
      playPauseTooltip: 'Abspielen / Pause (Leertaste)',
      play: 'Abspielen',
      pause: 'Pause',
      fullscreenTooltip: 'Vollbild umschalten (F)',
      notesTooltip: 'Sprechernotizen (N)',
      notes: 'Notizen',
      presenterNotes: 'Sprechernotizen',
      noNotes: 'Keine Notizen für diese Folie verfügbar.',
      nextSlideLabel: 'Nächste Folie:',
      closeNotes: 'Notizen schließen',
      closeShortcuts: 'Tastaturkürzel schließen',
      slideIndicatorHtml: 'Folie <strong id="indicator-cur-slide">{current}</strong> von <strong>{total}</strong>',
      slideTooltip: 'Folie {slide} ({time})',
      playbackSpeedTooltip: 'Wiedergabegeschwindigkeit',
      volumeTooltip: 'Stummschalten / Ton an (M)',
      volumeSlider: 'Lautstärkeregler',
      autoplay: 'Autoplay',
      autoplayTooltip: 'Nächsten Vortrag automatisch abspielen',
      shortcutsTooltip: 'Tastaturkürzel (K oder ?)',
      shortcutsModalTitle: 'Tastaturkürzel',
      shortcutsGroupPlayback: 'Wiedergabe- & Navigationssteuerung',
      shortcutPlayPause: 'Abspielen / Pause',
      shortcutBeginning: 'Zum Anfang springen',
      shortcutPrevSlide: 'Vorherige Folie',
      shortcutNextSlide: 'Nächste Folie',
      shortcutEnd: 'Zum Ende springen (Letzte Folie)',
      shortcutFullscreen: 'Vollbild umschalten',
      shortcutMute: 'Ton stummschalten / aktivieren',
      shortcutNotes: 'Sprechernotizen umschalten',
      shortcutShortcuts: 'Tastaturkürzel anzeigen',
      shortcutClose: 'Schließen / Zurück zum Archiv',
      resetFilters: 'Filter zurücksetzen',
      showingSearchResults: 'Suchergebnisse werden angezeigt',
      showingResultsFor: 'Suchergebnisse für „{query}“',
      showingResultsForIn: 'Ergebnisse für „{query}“ in {event}',
      showingTalksFrom: 'Vorträge aus {event}',
      language: 'Sprache',
      about: 'Über das Archiv',
      readMore: '... mehr',
      showLess: '↑ Weniger',
      shuffle: 'Mischen',
      shuffleTooltip: 'Vorträge in zufälliger Reihenfolge anzeigen',
      legalNotice: 'Impressum',
      privacyPolicy: 'Datenschutz',
      pages: 'Seiten',
      closePage: 'Seite schließen',
      contactInfo: 'Kontaktinformationen',
      allRightsReserved: 'Alle Rechte vorbehalten.'
    },
    fr: {
      home: 'Accueil',
      siteDefaultTitle: 'Archives des Présentations PechaKucha',
      siteDefaultDesc: '20 images × 20 secondes. Découvrez et écoutez les présentations des archives PechaKucha.',
      searchPlaceholder: 'Rechercher par intervenant, titre ou événement...',
      allEvents: 'Tous les événements',
      allEventsNav: 'Événements',
      prevEvent: 'Événement précédent',
      nextEvent: 'Événement suivant',
      allTalks: 'Toutes les présentations',
      allTalksDesc: 'Parcourez toutes les présentations PechaKucha enregistrées par date.',
      explore: 'Explorer',
      exploreDesc: 'Recherchez des présentations par mot-clé, événement, langue, lieu ou année.',
      filterByEvent: 'Événement',
      filterByLanguage: 'Langue',
      filterByLocation: 'Lieu',
      filterByYear: 'Année',
      allLanguages: 'Toutes les langues',
      allLocations: 'Tous les lieux',
      allYears: 'Toutes les années',
      perPage: 'Par page :',
      showAll: 'Tous',
      previousPage: 'Précédent',
      nextPage: 'Suivant',
      pageOf: 'Page {current} sur {total}',
      clearAllFilters: 'Effacer les filtres',
      matchingTalksFound: '{count} présentations trouvées',
      keyboardShortcuts: 'Raccourcis clavier',
      events: 'Événements',
      talks: 'Présentations',
      slides: 'Diapositives',
      talksCount: '{count} Présentations',
      slideCount: '{count} diapositives',
      noAudio: 'Sans audio',
      playTalk: 'Lancer la présentation',
      playTalkTooltip: 'Lancer la présentation enregistrée',
      noTalksFound: 'Aucune présentation trouvée',
      noTalksDesc: 'Modifiez vos termes de recherche ou réinitialisez les filtres.',
      showAllTalks: 'Afficher toutes les présentations',
      backToArchive: 'Archives',
      backToArchiveTooltip: 'Retour aux archives (Échap)',
      returnToCatalogTooltip: 'Retour à l’accueil',
      clearSearch: 'Effacer la recherche',
      startTalk: 'Démarrer la présentation',
      resumeTalk: 'Reprendre la présentation',
      introPlaying: 'Intro ({time})',
      resumeIntro: "Reprendre l'intro ({time})",
      skipIntro: "Passer l'intro →",
      skipIntroTooltip: "Passer l'intro et aller directement à la diapositive 1",
      jumpToStartTooltip: 'Aller au début (Début)',
      jumpToEndTooltip: 'Aller à la fin (Fin)',
      prevSlideTooltip: 'Diapositive précédente (←)',
      nextSlideTooltip: 'Diapositive suivante (→)',
      playPauseTooltip: 'Lecture / Pause (Espace)',
      play: 'Lecture',
      pause: 'Pause',
      fullscreenTooltip: 'Basculer en plein écran (F)',
      notesTooltip: 'Notes du présentateur (N)',
      notes: 'Notes',
      presenterNotes: 'Notes du présentateur',
      noNotes: 'Aucune note disponible pour cette diapositive.',
      nextSlideLabel: 'Diapositive suivante :',
      closeNotes: 'Fermer les notes',
      closeShortcuts: 'Fermer les raccourcis',
      slideIndicatorHtml: 'Diapositive <strong id="indicator-cur-slide">{current}</strong> sur <strong>{total}</strong>',
      slideTooltip: 'Diapositive {slide} ({time})',
      playbackSpeedTooltip: 'Vitesse de lecture',
      volumeTooltip: 'Couper / Activer le son (M)',
      volumeSlider: 'Curseur de volume',
      autoplay: 'Lecture auto',
      autoplayTooltip: 'Lire automatiquement la présentation suivante',
      shortcutsTooltip: 'Raccourcis clavier (K ou ?)',
      shortcutsModalTitle: 'Raccourcis clavier',
      shortcutsGroupPlayback: 'Commandes de lecture & navigation',
      shortcutPlayPause: 'Lecture / Pause',
      shortcutBeginning: 'Aller au début',
      shortcutPrevSlide: 'Diapositive précédente',
      shortcutNextSlide: 'Diapositive suivante',
      shortcutEnd: 'Aller à la fin (Dernière diapo)',
      shortcutFullscreen: 'Basculer en plein écran',
      shortcutMute: 'Couper / Réactiver le son',
      shortcutNotes: 'Afficher les notes',
      shortcutShortcuts: 'Afficher les raccourcis',
      shortcutClose: 'Fermer / Retour aux archives',
      resetFilters: 'Réinitialiser les filtres',
      showingSearchResults: 'Affichage des résultats de recherche',
      showingResultsFor: 'Résultats de recherche pour « {query} »',
      showingResultsForIn: 'Résultats pour « {query} » dans {event}',
      showingTalksFrom: 'Présentations de {event}',
      language: 'Langue',
      about: 'À propos',
      readMore: '... en savoir plus',
      showLess: '↑ Moins',
      shuffle: 'Mélanger',
      shuffleTooltip: 'Mélanger les présentations dans un ordre aléatoire',
      legalNotice: 'Mentions légales',
      privacyPolicy: 'Politique de confidentialité',
      pages: 'Pages',
      closePage: 'Fermer la page',
      contactInfo: 'Coordonnées',
      allRightsReserved: 'Tous droits réservés.'
    },
    es: {
      home: 'Inicio',
      siteDefaultTitle: 'Archivo de Presentaciones PechaKucha',
      siteDefaultDesc: '20 imágenes × 20 segundos. Explora y escucha charlas grabadas del archivo PechaKucha.',
      searchPlaceholder: 'Buscar por ponente, título o evento...',
      allEvents: 'Todos los eventos',
      allEventsNav: 'Eventos',
      prevEvent: 'Evento anterior',
      nextEvent: 'Evento siguiente',
      allTalks: 'Todas las charlas',
      allTalksDesc: 'Explora todas las presentaciones grabadas de PechaKucha ordenadas por fecha.',
      explore: 'Explorar',
      exploreDesc: 'Busca charlas por palabra clave, evento, idioma, ubicación o año.',
      filterByEvent: 'Evento',
      filterByLanguage: 'Idioma',
      filterByLocation: 'Ubicación',
      filterByYear: 'Año',
      allLanguages: 'Todos los idiomas',
      allLocations: 'Todas las ubicaciones',
      allYears: 'Todos los años',
      perPage: 'Por página:',
      showAll: 'Todos',
      previousPage: 'Anterior',
      nextPage: 'Siguiente',
      pageOf: 'Página {current} de {total}',
      clearAllFilters: 'Borrar filtros',
      matchingTalksFound: '{count} charlas encontradas',
      keyboardShortcuts: 'Atajos de teclado',
      events: 'Eventos',
      talks: 'Charlas',
      slides: 'Diapositivas',
      talksCount: '{count} Charlas',
      slideCount: '{count} diapositivas',
      noAudio: 'Sin audio',
      playTalk: 'Reproducir charla',
      playTalkTooltip: 'Reproducir charla grabada',
      noTalksFound: 'No se encontraron charlas',
      noTalksDesc: 'Prueba con otros términos de búsqueda o restablece los filtros.',
      showAllTalks: 'Mostrar todas las charlas',
      backToArchive: 'Archivo',
      backToArchiveTooltip: 'Volver al archivo (Esc)',
      returnToCatalogTooltip: 'Volver al inicio',
      clearSearch: 'Borrar búsqueda',
      startTalk: 'Iniciar charla',
      resumeTalk: 'Reanudar charla',
      introPlaying: 'Intro ({time})',
      resumeIntro: 'Reanudar intro ({time})',
      skipIntro: 'Saltar intro →',
      skipIntroTooltip: 'Saltar intro e ir directamente a la diapositiva 1',
      jumpToStartTooltip: 'Ir al principio (Inicio)',
      jumpToEndTooltip: 'Ir al final (Fin)',
      prevSlideTooltip: 'Diapositiva anterior (←)',
      nextSlideTooltip: 'Diapositive siguiente (→)',
      playPauseTooltip: 'Reproducir / Pausar (Espacio)',
      play: 'Reproducir',
      pause: 'Pausa',
      fullscreenTooltip: 'Alternar pantalla completa (F)',
      notesTooltip: 'Notas del orador (N)',
      notes: 'Notas',
      presenterNotes: 'Notas del orador',
      noNotes: 'No hay notas disponibles para esta diapositiva.',
      nextSlideLabel: 'Siguiente diapositiva:',
      closeNotes: 'Cerrar notas',
      closeShortcuts: 'Cerrar atajos',
      slideIndicatorHtml: 'Diapositiva <strong id="indicator-cur-slide">{current}</strong> de <strong>{total}</strong>',
      slideTooltip: 'Diapositiva {slide} ({time})',
      playbackSpeedTooltip: 'Velocidad de reproducción',
      volumeTooltip: 'Silenciar / Activar audio (M)',
      volumeSlider: 'Control de volumen',
      autoplay: 'Reproducción auto',
      autoplayTooltip: 'Reproducir siguiente charla automáticamente',
      shortcutsTooltip: 'Atajos de teclado (K o ?)',
      shortcutsModalTitle: 'Atajos de teclado',
      shortcutsGroupPlayback: 'Controles de reproducción y navegación',
      shortcutPlayPause: 'Reproducir / Pausar',
      shortcutBeginning: 'Ir al principio',
      shortcutPrevSlide: 'Diapositiva anterior',
      shortcutNextSlide: 'Diapositive siguiente',
      shortcutEnd: 'Ir al final (Última diapo)',
      shortcutFullscreen: 'Alternar pantalla completa',
      shortcutMute: 'Silenciar / Activar sonido',
      shortcutNotes: 'Alternar notas del orador',
      shortcutShortcuts: 'Alternar atajos de teclado',
      shortcutClose: 'Cerrar / Volver al catálogo',
      resetFilters: 'Restablecer filtros',
      showingSearchResults: 'Mostrando resultados de búsqueda',
      showingResultsFor: 'Resultados de búsqueda para "{query}"',
      showingResultsForIn: 'Resultados para "{query}" en {event}',
      showingTalksFrom: 'Charlas de {event}',
      language: 'Idioma',
      about: 'Acerca de',
      readMore: '... más',
      showLess: '↑ Menos',
      shuffle: 'Aleatorio',
      shuffleTooltip: 'Mezclar charlas en orden aleatorio',
      legalNotice: 'Aviso legal',
      privacyPolicy: 'Política de privacidad',
      pages: 'Páginas',
      closePage: 'Cerrar página',
      contactInfo: 'Información de contacto',
      allRightsReserved: 'Todos los derechos reservados.'
    }
  };

  const LANG_NAMES = {
    en: 'English',
    de: 'Deutsch',
    fr: 'Français',
    es: 'Español'
  };

  class I18nManager {
    constructor() {
      this.currentLang = 'en';
      this.enabledLangs = ['en', 'de', 'fr', 'es'];
      this.defaultLang = 'en';
    }

    /**
     * Initializes language manager based on archive configuration and user preference.
     * @param {Array<string>} enabledLangs List of enabled language codes
     * @param {string} defaultLang Default language code
     */
    init(enabledLangs, defaultLang) {
      if (Array.isArray(enabledLangs) && enabledLangs.length > 0) {
        this.enabledLangs = enabledLangs.filter(l => Boolean(TRANSLATIONS[l]));
      }
      if (this.enabledLangs.length === 0) {
        this.enabledLangs = ['en'];
      }

      this.defaultLang = (defaultLang && this.enabledLangs.includes(defaultLang)) 
        ? defaultLang 
        : this.enabledLangs[0];

      // Determine initial language:
      // 1. Saved user preference in localStorage
      const saved = localStorage.getItem('pk_archive_lang');
      if (saved && this.enabledLangs.includes(saved)) {
        this.currentLang = saved;
      } else {
        // 2. Browser language match
        const browserLangs = navigator.languages || [navigator.language || 'en'];
        let matched = null;
        for (const bl of browserLangs) {
          const code = bl.split('-')[0].toLowerCase();
          if (this.enabledLangs.includes(code)) {
            matched = code;
            break;
          }
        }
        this.currentLang = matched || this.defaultLang;
      }

      document.documentElement.lang = this.currentLang;
      this.renderLanguageSwitcher();
      this.updateDOM();
    }

    getLanguage() {
      return this.currentLang || 'en';
    }

    getCurrentLanguage() {
      return this.currentLang || 'en';
    }

    setLanguage(lang) {
      if (!this.enabledLangs.includes(lang) || !TRANSLATIONS[lang]) return;
      this.currentLang = lang;
      localStorage.setItem('pk_archive_lang', lang);
      document.documentElement.lang = lang;
      this.renderLanguageSwitcher();
      this.updateDOM();

      const ui = window.uiManager || window.ui;
      if (ui && typeof ui.onLanguageChanged === 'function') {
        ui.onLanguageChanged(lang);
      }

      const player = window.talkPlayer || window.player;
      if (player && typeof player.onLanguageChanged === 'function') {
        player.onLanguageChanged(lang);
      }
    }

    getEnabledLanguages() {
      return this.enabledLangs;
    }

    /**
     * Translate key with optional parameter substitution.
     * @param {string} key Translation key
     * @param {Object} [params] Parameters to replace, e.g. { count: 20 }
     */
    t(key, params) {
      const dict = TRANSLATIONS[this.currentLang] || TRANSLATIONS.en;
      let text = dict[key] || TRANSLATIONS.en[key] || key;
      if (params && typeof params === 'object') {
        for (const [k, v] of Object.entries(params)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
        }
      }
      return text;
    }

    /**
     * Renders or updates the compact short-code language switcher in the header.
     */
    renderLanguageSwitcher() {
      const wrapper = document.getElementById('lang-switcher-wrapper');
      if (!wrapper) return;

      if (this.enabledLangs.length <= 1) {
        wrapper.classList.add('hidden');
        return;
      }

      wrapper.classList.remove('hidden');
      wrapper.innerHTML = `
        <div class="lang-switcher-pills" role="group" aria-label="${this.t('language')}">
          ${this.enabledLangs.map(code => `
            <button type="button" class="lang-pill-btn ${code === this.currentLang ? 'active' : ''}" data-lang="${code}" title="${LANG_NAMES[code] || code}">
              ${code.toUpperCase()}
            </button>
          `).join('')}
        </div>
      `;

      wrapper.querySelectorAll('.lang-pill-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const langCode = btn.getAttribute('data-lang');
          if (langCode && langCode !== this.currentLang) {
            this.setLanguage(langCode);
          }
        });
      });
    }

    /**
     * Updates all elements in DOM with data-i18n attributes.
     */
    updateDOM() {
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (key) {
          el.textContent = this.t(key);
        }
      });

      document.querySelectorAll('[data-i18n-html]').forEach(el => {
        const key = el.getAttribute('data-i18n-html');
        if (key) {
          el.innerHTML = this.t(key);
        }
      });

      document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (key) {
          el.placeholder = this.t(key);
        }
      });

      document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.getAttribute('data-i18n-title');
        if (key) {
          el.title = this.t(key);
        }
      });

      document.querySelectorAll('[data-i18n-aria]').forEach(el => {
        const key = el.getAttribute('data-i18n-aria');
        if (key) {
          el.setAttribute('aria-label', this.t(key));
        }
      });

      // Update shortcuts button accesskey span
      const shortcutsBtn = document.getElementById('btn-shortcuts-help');
      if (shortcutsBtn) {
        const label = this.t('keyboardShortcuts');
        shortcutsBtn.title = this.t('shortcutsTooltip');
        shortcutsBtn.innerHTML = `
          <svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="4" width="20" height="16" rx="2"></rect>
            <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 16h8"></path>
          </svg>
          <span class="btn-label"><span class="accesskey">${label.charAt(0)}</span>${label.slice(1)}</span>
        `;
      }

      const playerShortcutsBtn = document.getElementById('player-btn-shortcuts');
      if (playerShortcutsBtn) {
        const label = this.t('keyboardShortcuts');
        playerShortcutsBtn.title = this.t('shortcutsTooltip');
        playerShortcutsBtn.innerHTML = `
          <svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="4" width="20" height="16" rx="2"></rect>
            <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 16h8"></path>
          </svg>
          <span class="btn-text"><span class="accesskey">${label.charAt(0)}</span>${label.slice(1)}</span>
        `;
      }
    }
  }

  window.i18n = new I18nManager();
})(window);
