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
      featuredTalk: 'Featured Talk',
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
      shortcutControls: 'Toggle Controls',
      shortcutNotes: 'Toggle Speaker Notes',
      shortcutShortcuts: 'Toggle Keyboard Shortcuts',
      shortcutClose: 'Close Modal / Exit to Catalog',
      resetFilters: 'Reset Filters',
      showingTalksFrom: 'Showing talks from {event}',
      language: 'Language',
      about: 'About',
      partnerSites: 'Partner Sites',
      partnerSitesNav: 'Partner Sites',
      partnerSitesDesc: 'Explore related archives, partner communities, and sister events.',
      visitSite: 'Visit Site',
      currentSite: 'Current Site',
      relatedSites: 'Related Sites',
      noPartnerSites: 'No partner sites configured yet.',
      readMore: '... more',
      showLess: '↑ Less',
      collapse: 'Collapse',
      expand: 'Expand',
      shuffle: 'Shuffle',
      shuffleTooltip: 'Shuffle talks in random order',
      legalNotice: 'Legal Notice',
      privacyPolicy: 'Privacy Policy',
      pages: 'Pages',
      closePage: 'Close Page',
      contactInfo: 'Contact Information',
      allRightsReserved: 'All rights reserved.',
      passwordProtectedTitle: 'Password Protected',
      passwordPrompt: 'Please enter the password to access this archive.',
      passwordPlaceholder: 'Enter password...',
      passwordUnlockBtn: 'Unlock',
      passwordIncorrect: 'Incorrect password. Please try again.',
      contact: 'Contact',
      contactForm: 'Contact Form',
      contactUs: 'Contact Us',
      contactName: 'Name',
      contactEmail: 'Email Address',
      contactPhone: 'Phone Number',
      contactTopic: 'Topic',
      contactSubject: 'Subject',
      contactMessage: 'Message',
      contactSelectTopic: '-- Select a topic --',
      contactSend: 'Send Message',
      contactSending: 'Sending...',
      contactSentTitle: 'Message Sent!',
      contactSentDesc: 'Thank you for reaching out. We will get back to you as soon as possible.',
      contactSendAnother: 'Send another message',
      contactError: 'An error occurred while sending your message. Please try again.',
      contactRequired: 'Required',
      contactOptional: 'Optional'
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
      playTalkTooltip: 'Vortrag mit Ton und Folien ansehen',
      featuredTalk: 'Spotlight-Vortrag',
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
      shortcutControls: 'Bedienelemente ein-/ausblenden',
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
      partnerSites: 'Partner-Websites',
      partnerSitesNav: 'Partner-Websites',
      partnerSitesDesc: 'Entdecken Sie verwandte Archive, Partner-Communities und Schwester-Events.',
      visitSite: 'Website besuchen',
      currentSite: 'Aktuelle Website',
      relatedSites: 'Verwandte Websites',
      noPartnerSites: 'Noch keine Partner-Websites konfiguriert.',
      readMore: '... mehr',
      showLess: '↑ Weniger',
      collapse: 'Einklappen',
      expand: 'Ausklappen',
      shuffle: 'Mischen',
      shuffleTooltip: 'Vorträge in zufälliger Reihenfolge anzeigen',
      legalNotice: 'Impressum',
      privacyPolicy: 'Datenschutz',
      pages: 'Seiten',
      closePage: 'Seite schließen',
      contactInfo: 'Kontaktinformationen',
      allRightsReserved: 'Alle Rechte vorbehalten.',
      passwordProtectedTitle: 'Passwortgeschützt',
      passwordPrompt: 'Bitte geben Sie das Passwort ein, um auf dieses Archiv zuzugreifen.',
      passwordPlaceholder: 'Passwort eingeben...',
      passwordUnlockBtn: 'Entsperren',
      passwordIncorrect: 'Falsches Passwort. Bitte versuchen Sie es erneut.',
      contact: 'Kontakt',
      contactForm: 'Kontaktformular',
      contactUs: 'Kontaktieren Sie uns',
      contactName: 'Name',
      contactEmail: 'E-Mail-Adresse',
      contactPhone: 'Telefonnummer',
      contactTopic: 'Thema',
      contactSubject: 'Betreff',
      contactMessage: 'Ihre Nachricht',
      contactSelectTopic: '-- Bitte Thema auswählen --',
      contactSend: 'Nachricht senden',
      contactSending: 'Wird gesendet...',
      contactSentTitle: 'Nachricht gesendet!',
      contactSentDesc: 'Vielen Dank für Ihre Nachricht. Wir werden uns schnellstmöglich bei Ihnen melden.',
      contactSendAnother: 'Weitere Nachricht senden',
      contactError: 'Beim Senden Ihrer Nachricht ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.',
      contactRequired: 'Erforderlich',
      contactOptional: 'Optional'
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
      featuredTalk: 'Présentation à la Une',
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
      shortcutControls: 'Afficher / masquer les commandes',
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
      partnerSites: 'Sites Partenaires',
      partnerSitesNav: 'Sites Partenaires',
      partnerSitesDesc: 'Découvrez les archives associées, les communautés partenaires et les événements frères.',
      visitSite: 'Visiter le site',
      currentSite: 'Site actuel',
      relatedSites: 'Sites associés',
      noPartnerSites: 'Aucun site partenaire configuré pour le moment.',
      readMore: '... en savoir plus',
      showLess: '↑ Moins',
      collapse: 'Réduire',
      expand: 'Développer',
      shuffle: 'Mélanger',
      shuffleTooltip: 'Mélanger les présentations dans un ordre aléatoire',
      legalNotice: 'Mentions légales',
      privacyPolicy: 'Politique de confidentialité',
      pages: 'Pages',
      closePage: 'Fermer la page',
      contactInfo: 'Coordonnées',
      allRightsReserved: 'Tous droits réservés.',
      passwordProtectedTitle: 'Protégé par mot de passe',
      passwordPrompt: 'Veuillez entrer le mot de passe pour accéder à cette archive.',
      passwordPlaceholder: 'Entrez le mot de passe...',
      passwordUnlockBtn: 'Déverrouiller',
      passwordIncorrect: 'Mot de passe incorrect. Veuillez réessayer.',
      contact: 'Contact',
      contactForm: 'Formulaire de contact',
      contactUs: 'Contactez-nous',
      contactName: 'Nom',
      contactEmail: 'Adresse e-mail',
      contactPhone: 'Numéro de téléphone',
      contactTopic: 'Sujet',
      contactSubject: 'Objet',
      contactMessage: 'Votre message',
      contactSelectTopic: '-- Veuillez choisir un sujet --',
      contactSend: 'Envoyer le message',
      contactSending: 'Envoi en cours...',
      contactSentTitle: 'Message envoyé !',
      contactSentDesc: 'Merci pour votre message. Nous vous répondrons dans les plus brefs délais.',
      contactSendAnother: 'Envoyer un autre message',
      contactError: 'Une erreur s\'est produite lors de l\'envoi de votre message. Veuillez réessayer.',
      contactRequired: 'Obligatoire',
      contactOptional: 'Facultatif'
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
      featuredTalk: 'Presentación Destacada',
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
      shortcutControls: 'Mostrar / ocultar controles',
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
      partnerSites: 'Sitios Asociados',
      partnerSitesNav: 'Sitios Asociados',
      partnerSitesDesc: 'Explora archivos relacionados, comunidades asociadas y eventos hermanos.',
      visitSite: 'Visitar sitio',
      currentSite: 'Sitio actual',
      relatedSites: 'Sitios relacionados',
      noPartnerSites: 'Aún no hay sitios asociados configurados.',
      readMore: '... más',
      showLess: '↑ Menos',
      collapse: 'Plegar',
      expand: 'Desplegar',
      shuffle: 'Aleatorio',
      shuffleTooltip: 'Mezclar charlas en orden aleatorio',
      legalNotice: 'Aviso legal',
      privacyPolicy: 'Política de privacidad',
      pages: 'Páginas',
      closePage: 'Cerrar página',
      contactInfo: 'Información de contacto',
      allRightsReserved: 'Todos los derechos reservados.',
      passwordProtectedTitle: 'Protegido con contraseña',
      passwordPrompt: 'Por favor, introduzca la contraseña para acceder a este archivo.',
      passwordPlaceholder: 'Introducir contraseña...',
      passwordUnlockBtn: 'Desbloquear',
      passwordIncorrect: 'Contraseña incorrecta. Por favor, inténtelo de nuevo.',
      contact: 'Contacto',
      contactForm: 'Formulario de contacto',
      contactUs: 'Contáctanos',
      contactName: 'Nombre',
      contactEmail: 'Correo electrónico',
      contactPhone: 'Número de teléfono',
      contactTopic: 'Tema',
      contactSubject: 'Asunto',
      contactMessage: 'Tu mensaje',
      contactSelectTopic: '-- Seleccione un tema --',
      contactSend: 'Enviar mensaje',
      contactSending: 'Enviando...',
      contactSentTitle: '¡Mensaje enviado!',
      contactSentDesc: 'Gracias por contactarnos. Nos pondremos en contacto contigo lo antes posible.',
      contactSendAnother: 'Enviar otro mensaje',
      contactError: 'Ocurrió un error al enviar tu mensaje. Por favor intenta de nuevo.',
      contactRequired: 'Obligatorio',
      contactOptional: 'Opcional'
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
      const playerShortcutsBtn = document.getElementById('player-btn-shortcuts');
      const label = this.t('keyboardShortcuts');

      let formattedHtml = '';
      if (label.toLowerCase().startsWith('k')) {
        formattedHtml = `<span class="accesskey">${label.charAt(0)}</span>${label.slice(1)}`;
      } else {
        formattedHtml = `${label} (<span class="accesskey">k</span>)`;
      }

      if (shortcutsBtn) {
        shortcutsBtn.title = this.t('shortcutsTooltip');
        shortcutsBtn.setAttribute('aria-label', this.t('shortcutsTooltip'));
        const labelSpan = shortcutsBtn.querySelector('.btn-label');
        if (labelSpan) {
          labelSpan.innerHTML = formattedHtml;
        }
      }

      if (playerShortcutsBtn) {
        playerShortcutsBtn.title = this.t('shortcutsTooltip');
        playerShortcutsBtn.setAttribute('aria-label', this.t('shortcutsTooltip'));
        playerShortcutsBtn.innerHTML = `
          <svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="4" width="20" height="16" rx="2"></rect>
            <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 16h8"></path>
          </svg>
          <span class="btn-text">${formattedHtml}</span>
        `;
      }
    }
  }

  window.i18n = new I18nManager();
})(window);
