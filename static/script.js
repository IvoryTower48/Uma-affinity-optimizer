// Modalita' e vincolo di calendario correnti: li scrivono i tab (vedi setMode).
const MODES = ["top4", "loop", "rental", "ace", "veterans"];
const CALENDARS = ["career", "mant"];
let currentMode = "top4";
let currentCalendar = "career";
const modeTabs = document.getElementById("mode-tabs");
const characterField = document.getElementById("character-field");
const characterSelect = document.getElementById("character-select");
const calendarTabs = document.getElementById("calendar-tabs");
const globalOnlyCheckbox = document.getElementById("global-only-checkbox");
const minAptitudeSelects = Array.from(document.querySelectorAll(".min-aptitude-select"));
const independentTrainingThresholdInput = document.getElementById("independent-training-threshold");
const infoAptitudeTable = document.getElementById("info-aptitude-table");
// GRADE_ORDER/GRADE_RANK sono dichiarate piu' sotto (gia' esistenti per la logica
// spark): populateMinAptitudeSelects()/renderMinAptitudeTable() vengono quindi
// invocate solo dopo quel punto, vedi in fondo al file vicino a GRADE_RANK.
const autoUpdateCheckbox = document.getElementById("auto-update-checkbox");
const debugCheckbox = document.getElementById("debug-checkbox");
const ownedList = document.getElementById("owned-list");
const ownedSortSelect = document.getElementById("owned-sort-select");
const ownedSortDirectionButton = document.getElementById("owned-sort-direction-button");
const selectAllButton = document.getElementById("select-all-button");
const selectNoneButton = document.getElementById("select-none-button");
const gametoraExportButton = document.getElementById("gametora-export-button");
const gametoraRestoreButton = document.getElementById("gametora-restore-button");
const gametoraImportButton = document.getElementById("gametora-import-button");
const gametoraImportFileInput = document.getElementById("gametora-import-file-input");
const gametoraImportStatus = document.getElementById("gametora-import-status");
const gametoraImportSkipped = document.getElementById("gametora-import-skipped");
const gametoraImportSkippedList = document.getElementById("gametora-import-skipped-list");
const loopField = document.getElementById("loop-field");
const mustIncludeSelects = Array.from(document.querySelectorAll(".must-include-select"));
const rentalField = document.getElementById("rental-field");
const rentalAnchorSelect = document.getElementById("rental-anchor-select");
const rentalGpASelect = document.getElementById("rental-gp-a-select");
const rentalGpBSelect = document.getElementById("rental-gp-b-select");
const rentalFixedSelects = Array.from(document.querySelectorAll(".rental-fixed-select"));
const aceField = document.getElementById("ace-field");
const veteransField = document.getElementById("veterans-field");
const aceCharacterSelects = Array.from(document.querySelectorAll(".ace-character-select"));
const aceSlotSelects = Array.from(document.querySelectorAll(".ace-slot-select"));
const runButton = document.getElementById("run-button");
const saveButton = document.getElementById("save-button");
const loadButton = document.getElementById("load-button");
const loadFileInput = document.getElementById("load-file-input");
const pdfButton = document.getElementById("pdf-button");
const pdfStatus = document.getElementById("pdf-status");
const settingsToggle = document.getElementById("settings-toggle");
const settingsPanel = document.getElementById("settings-panel");
const themeSwitch = document.getElementById("theme-switch");
const layoutSwitch = document.getElementById("layout-switch");
const results = document.getElementById("results");
const debugPanel = document.getElementById("debug-panel");
const timelinePanel = document.getElementById("timeline-panel");
const langSwitch = document.getElementById("lang-switch");
const metaParentsOpenButton = document.getElementById("meta-parents-open-button");
const metaParentsModal = document.getElementById("meta-parents-modal");
const metaParentsList = document.getElementById("meta-parents-list");
const metaParentsSelectAllButton = document.getElementById("meta-parents-select-all");
const metaParentsSelectNoneButton = document.getElementById("meta-parents-select-none");
const metaParentsCancelButton = document.getElementById("meta-parents-cancel-button");
const metaParentsSaveButton = document.getElementById("meta-parents-save-button");
const metaParentsError = document.getElementById("meta-parents-error");
const veteransOpenButton = document.getElementById("veterans-open-button");
const veteransModal = document.getElementById("veterans-modal");
const veteransCloseButton = document.getElementById("veterans-close-button");
const veteransListEl = document.getElementById("veterans-list");
const veteranDetailEl = document.getElementById("veteran-detail");
const veteransGametoraExportButton = document.getElementById("veterans-gametora-export-button");
const veteransGametoraImportButton = document.getElementById("veterans-gametora-import-button");
const veteransGametoraImportFileInput = document.getElementById("veterans-gametora-import-file-input");
const veteransGametoraStatus = document.getElementById("veterans-gametora-status");
const veteransUmadumpImportButton = document.getElementById("veterans-umadump-import-button");
const veteransUmadumpImportFileInput = document.getElementById("veterans-umadump-import-file-input");
const veteransSearchInput = document.getElementById("veterans-search-input");
const veteransSortSelect = document.getElementById("veterans-sort-select");
const aceSlotVeteranImportButtons = Array.from(document.querySelectorAll(".ace-slot-veteran-import-button"));
const aceTabButtons = Array.from(document.querySelectorAll(".ace-tab-button"));
// Piano ace: per slot "ace|ruolo", cio' che il <select> del genitore non sa
// (veterano importato con le sue spark, nonni portati dal veterano). Vedi
// la sezione "Piano ace: stato degli slot" piu' sotto.
const aceSlotData = {};
let aceResult = null;  // ultima risposta di /api/ace_plan, azzerata a ogni cambio dell'input
let aceRenderQueued = false;
const veteranImportModal = document.getElementById("veteran-import-modal");
const veteranImportListEl = document.getElementById("veteran-import-list");
const veteranImportTitle = document.getElementById("veteran-import-title");
const veteranFilterCategory = document.getElementById("veteran-filter-category");
const veteranFilterSpark = document.getElementById("veteran-filter-spark");
const veteranFilterStars = document.getElementById("veteran-filter-stars");
const veteranFilterScope = document.getElementById("veteran-filter-scope");
const veteranFilterAddButton = document.getElementById("veteran-filter-add-button");
const veteranFilterListEl = document.getElementById("veteran-filter-list");
const veteranPickerCount = document.getElementById("veteran-picker-count");
const veteranPickerOpenButton = document.getElementById("veteran-picker-open-button");
const veteranPickerSort = document.getElementById("veteran-picker-sort");
const veteranImportCancelButton = document.getElementById("veteran-import-cancel-button");

// Tiene aperta una connessione verso il server per tutta la vita di QUESTA
// scheda (vedi app.py, /api/heartbeat): quando la scheda si chiude il
// browser interrompe la connessione, e il server -- se l'ha aperta lui
// stesso all'avvio -- chiude il programma da solo dopo un breve periodo di
// grazia. Nessuna azione da fare qui: EventSource si riconnette da solo su
// problemi di rete transitori, e non fa nulla se il browser non la supporta
// (il programma resta semplicemente aperto finche' non lo si chiude a mano).
if (window.EventSource) new EventSource("/api/heartbeat");

let pdfContext = null;  // { oneHop, target, resultBox } dell'ultimo pannello spark renderizzato (mode top4 only)
let allCharactersData = [];   // [{character, global_release_date}], caricato una volta
let ownedSelection = new Set();  // stato persistente: sopravvive a filtri/ordinamenti
let ownedSortDescending = false;  // false = ascendente (default, "come e' adesso")

// --- i18n (IT/EN) -----------------------------------------------------------
// Ogni stringa visibile nella UI passa da qui: le etichette statiche in
// index.html hanno un attributo data-i18n (chiave in questo dizionario) e
// vengono applicate da applyStaticTranslations(); il testo generato in JS usa
// t(key, vars) allo stesso modo. I messaggi di errore/avviso che arrivano dal
// server (app.py e i moduli di calcolo) restano in italiano lato backend --
// tradurli davvero richiederebbe passare la lingua a tutta la catena di
// validazione Python, fuori scopo per questa feature -- percio' vengono
// tradotti qui via translateServerMessage() con un elenco esplicito dei
// messaggi noti (fallback: mostrati in italiano se un messaggio nuovo non e'
// ancora stato aggiunto all'elenco).
const I18N = {
  it: {
    label_auto_update: "Aggiorna automaticamente i dati da internet (nuovi personaggi/gare, una volta al giorno)",
    note_auto_update: "Disattivato di default: attivalo solo se vuoi che il programma si connetta a internet da solo. La modifica ha effetto dal prossimo avvio.",
    label_mode: "Modalità di utilizzo",
    opt_mode_top4: "Top-4 compatibili con un personaggio (candidati posseduti)",
    opt_mode_loop: "Miglior loop a 5 (solo posseduti)",
    label_calendar: "Vincolo di calendario",
    opt_calendar_career: "Con vincoli di carriera normale",
    opt_calendar_mant: "Nessun vincolo (Make A New Track)",
    label_global_only: "Solo personaggi già usciti su Global",
    label_debug: "Modalità debug",
    label_min_aptitude: "Soglie minime di aptitude per considerare una gara vincibile (solo per questa sessione)",
    label_apt_turf: "Turf",
    label_apt_dirt: "Dirt",
    label_apt_sprint: "Sprint",
    label_apt_mile: "Mile",
    label_apt_medium: "Medium",
    label_apt_long: "Long",
    label_character_variant: "Variante",
    label_it_threshold: "Soglia consigliata independent training:",
    it_section_title: "Independent training — probabilità di vittoria",
    it_cycle_heading: "Ciclo {cycle} — Figlio: {name}",
    th_year: "Anno",
    th_streak: "Posizione in serie",
    th_win_probability: "Probabilità di vittoria",
    it_mandatory_badge: "obbligatoria",
    label_owned_title: "Personaggi posseduti",
    label_owned_intro: "Vuoto = verranno considerati tutti i personaggi.",
    owned_summary_none: "nessuno selezionato: tutti i personaggi",
    owned_summary_count: "selezionati: {count}",
    btn_select_all: "Seleziona tutti",
    btn_select_none: "Deseleziona tutti",
    label_owned_sort: "Ordina per",
    opt_sort_alpha: "Ordine alfabetico",
    opt_sort_release: "Data di rilascio",
    btn_sort_direction_title: "Inverti ordine",
    sort_ascending: "↑ Ascendente",
    sort_descending: "↓ Discendente",
    btn_gametora_export: "Esporta collezione per Gametora",
    btn_gametora_import: "Importa collezione da Gametora",
    btn_gametora_restore: "Ripristina collezione Gametora",
    gametora_restore_none: "Nessuna collezione importata o esportata con Gametora finora.",
    gametora_restore_import: "Ripristinata l'ultima collezione importata da Gametora ({date}): {count} personaggi.",
    gametora_restore_export: "Ripristinata l'ultima collezione esportata per Gametora ({date}): {count} personaggi.",
    gametora_import_error: "Import fallito: {message}",
    gametora_import_success: "{count} personaggi posseduti importati da Gametora ({unmatched} non riconosciuti, ignorati).",
    gametora_skipped_note: "Nella maggior parte dei casi si tratta di varianti che questo tool non traccia separatamente, perché condividono le stesse aptitude e la stessa carriera del personaggio base ai fini del looping:",
    label_character: "Personaggio",
    label_loop_include: "Personaggi da includere nel loop (solo posseduti, fino a 5, opzionale)",
    owned_only_removed: "Rimossi {count} personaggi non più posseduti.",
    opt_none: "-- nessuno --",
    opt_mode_rental: "Loop con genitore in prestito (solo posseduti)",
    rental_section_title: "Loop con genitore in prestito",
    rental_intro: "Il genitore viene utilizzato in ogni step del ciclo: lascialo su (automatico) per far scegliere al tool il migliore, oppure sceglilo tu. I nonni sono opzionali ma aiutano a calcolare correttamente l'affinità massima.",
    rental_auto_note: "Con il genitore automatico nonni e pink spark sono disattivati: si impostano dopo aver scelto un genitore preciso.",
    rental_auto_chosen: "Genitore scelto in automatico tra i 15 più promettenti di tutti i personaggi (non solo i posseduti).",
    rental_use_anchor: "Usa {name} come genitore",
    rental_alternatives_label: "Altri genitori possibili",
    th_rental_anchor: "Genitore",
    th_rental_rotation: "Rotazione",
    rental_show_loop: "Mostra loop",
    rental_calc_auto: "Ricerca del miglior genitore in corso (fino a 20 secondi)...",
    rental_calc_veterans: "Ricerca del miglior veterano in corso (fino a un minuto)...",
    rental_conditions_intro: "Il tool cerca il genitore tra i tuoi veterani: il miglior veterano posseduto e il miglior veterano in prestito da uma.moe, ciascuno con i suoi nonni, le sue G1 vinte e le sue pink spark. Condizioni facoltative che ogni veterano deve rispettare:",
    rental_tab_owned: "Veterano posseduto",
    rental_tab_borrowed: "Veterano in prestito (uma.moe)",
    rental_no_owned: "Nessun veterano posseduto rispetta i filtri (Global, condizioni spark, personaggi fissi).",
    rental_no_borrowed: "Nessun veterano in prestito rispetta i filtri. Per aggiungerne uno usa \"Importa veterano da uma.moe\".",
    rental_veteran_line: "Veterano: {name} · Nonni: {gps}",
    rental_veteran_ranking_label: "Veterani migliori",
    th_rental_veteran: "Veterano",
    rental_veteran_shown: "mostrato",
    label_rental_anchor: "Genitore preso in prestito",
    label_rental_gp_a: "Nonno/a 1 (opzionale)",
    label_rental_gp_b: "Nonno/a 2 (opzionale)",
    label_rental_fixed: "Personaggi posseduti gia' scelti per la rotazione (fino a 3, opzionale)",
    rental_spark_title: "Pink spark del genitore preso in prestito (opzionale)",
    rental_spark_intro: "Sempre la stessa in ogni step della rotazione. Conta doppio per il genitore (è sia genitore diretto che nonno, tramite il membro precedente).",
    label_rental_spark_anchor: "Genitore",
    label_rental_spark_gp_a: "Nonno/a 1",
    label_rental_spark_gp_b: "Nonno/a 2",
    rental_spark_preview_title: "Anteprima aptitude (personaggi già scelti per la rotazione)",
    rental_spark_no_preview: "Scegli almeno un personaggio nella rotazione per vedere l'anteprima.",
    unknown_ancestor: "N/D",
    rental_heading: "Rental loop con {name}",
    rental_total_label: "Total Loop Affinity",
    opt_mode_ace: "Pianifica ace (PvP)",
    opt_mode_veterans: "Confronto veterani",
    veterans_section_title: "Confronto veterani",
    white_sets_title: "Set di white critiche",
    white_sets_intro: "Le white che un loop non deve perdere. I set predefiniti per stile non si modificano: duplicali per crearne uno tuo.",
    white_sets_group_presets: "Predefiniti",
    white_sets_group_user: "I tuoi set",
    btn_white_set_new: "Nuovo",
    btn_white_set_duplicate: "Duplica",
    btn_white_set_rename: "Rinomina",
    btn_white_set_delete: "Elimina",
    btn_white_set_add: "Aggiungi al set",
    white_set_preset_note: "Set predefinito, solo lettura: usa Duplica per modificarlo.",
    white_set_empty: "Nessuna white in questo set.",
    white_set_name_prompt: "Nome del set:",
    white_set_new_name: "Nuovo set",
    white_set_copy_name: "{name} (copia)",
    white_set_delete_confirm: "Eliminare il set {name}?",
    white_set_name_taken: "Esiste già un tuo set con questo nome.",
    white_set_save_error: "Salvataggio dei set non riuscito: {error}",
    btn_veteran_compare_pick: "Scegli veterani…",
    btn_veteran_compare_done: "Confronta",
    veteran_compare_pick_title: "Scegli da 2 a 8 veterani da confrontare",
    veteran_compare_empty: "Scegli almeno 2 veterani da confrontare.",
    compare_show_other_whites: "Mostra le altre white",
    veterans_tab_compare: "Confronto",
    veterans_tab_history: "Cronologia",
    veterans_tab_inventory: "Inventario",
    inventory_keep: "Tieni",
    inventory_unsure: "?",
    inventory_discard: "Scarta",
    inventory_col_veteran: "Veterano",
    inventory_col_blue: "Blu",
    inventory_col_pink: "Rosa",
    inventory_col_white: "White critiche · {name}",
    inventory_col_state: "Stato",
    inventory_summary: "{total} veterani · Tieni {keep} · ? {unsure} · Scarta {discard}",
    inventory_save_error: "Stato non salvato: {error}",
    history_search_placeholder: "Cerca veterano…",
    btn_history_fit: "Adatta",
    history_generation: "Generazione {n}",
    history_show_loops: "Colora i loop",
    btn_history_save_tree: "Salva albero",
    history_show_descendants: "Mostra anche i discendenti",
    history_select_mode: "Modalità selezione",
    history_select_title: "Clic = aggiungi/togli dal confronto (senza la spunta: doppio clic)",
    history_select_max: "Al massimo {max} veterani nel confronto.",
    history_select_deleted: "Un veterano cancellato non si può confrontare.",
    history_purge_mode: "Modalità eliminazione",
    history_purge_title: "Clic = segna/togli i veterani da eliminare definitivamente",
    btn_history_purge: "Elimina definitivamente",
    history_purge_confirm: "Eliminare DEFINITIVAMENTE {n} veterani?\n\n{names}\n\nNon si può annullare: spariscono anche dalla cronologia e i loro figli vedranno quel genitore come fuori account.",
    btn_history_prune: "Pulisci cancellati",
    history_prune_title: "Rimuove i veterani cancellati che non hanno nessun discendente vivo",
    history_prune_none: "Nessun veterano cancellato da rimuovere: tutti hanno discendenti vivi.",
    history_prune_confirm: "Rimuovere DEFINITIVAMENTE {n} veterani cancellati senza discendenti vivi?\n\n{names}\n\nNon si può annullare.",
    history_purge_done: "{n} veterani eliminati.",
    history_filter_count: "{n} veterani con queste spark",
    history_tree_name_prompt: "Nome dell'albero:",
    history_tree_name_empty: "Il nome dell'albero non può essere vuoto.",
    history_tree_name_taken: "Esiste già un albero con questo nome.",
    history_tree_delete_confirm: "Eliminare l'albero {name}?",
    history_tree_missing: "veterano non più presente",
    history_tree_save_error: "Salvataggio degli alberi non riuscito: {error}",
    history_tree_toggle: "Mostra sulla mappa",
    history_tree_color: "Colore",
    history_tree_open: "Apri: centra ed evidenzia",
    history_tree_delete: "Elimina albero",
    compare_section_white_set: "White critiche · {name}",
    compare_section_white_other: "Altre white",
    compare_set_complete: "set completo",
    compare_set_missing: "mancano {count}",
    compare_plus_note: "non generabile",
    compare_plus_title: "Versione +: in ispirazione dà la stessa skill (è inclusa nella % della riga sopra), ma non si genera sul futuro veterano e non aumenta la sua probabilità di avere la spark.",
    compare_base_rate_title: "Probabilità di ottenere la skill in ispirazione: include anche la versione +.",
    compare_legend_title: "Legenda",
    compare_mode_inspiration: "Ispirazione",
    compare_mode_career: "Fine carriera",
    compare_legend_career: "<b>Fine carriera</b> (white e gare): probabilità di generare la spark sul nuovo veterano comprando la skill bianca (20%), ◎ (25%) o dorata (40%), o vincendo la gara (20%), × 1,1 per ogni portatore della spark tra genitori e nonni. <b>solo</b> = contano solo questo veterano e i suoi 2 genitori; <b>+1/+2/+3</b> = l'altro genitore e i suoi 2 genitori la portano 1, 2 o 3 volte. Le stelle non contano, le versioni + nemmeno.",
    compare_gen_solo: "solo",
    compare_level_white: "bianca",
    compare_level_gold: "oro",
    compare_level_race: "vinta",
    compare_gen_title: "{level}, portatori {count}: {rate}",
    compare_legend_cell: "<b>3★ 2/3</b>: stelle totali della spark (veterano + i suoi 2 genitori) e quanti dei 3 la portano.",
    compare_legend_rate: "<b>%</b>: probabilità di ottenerla, per carriera o per ispirazione secondo l'interruttore. Per le blu: numero atteso di spark.",
    compare_legend_ia: "<b>IA</b>: affinità interna del veterano con i suoi genitori. <span class=\"legend-best\">Verde</span>: valore migliore della riga. <b>—</b>: spark assente.",
    compare_legend_ui: "Clic sull'intestazione di una sezione per chiuderla o aprirla; trascina sezioni e colonne per riordinarle.",
    compare_remove: "Togli dal confronto",
    compare_drag_column: "Trascina per spostare la colonna",
    compare_drag_section: "Clic per chiudere/aprire, trascina per spostare",
    white_group_core: "Core loop",
    white_group_general: "Nice to have generali",
    white_group_niche: "Nice to have di nicchia",
    white_group_none: "Senza gruppo",
    white_group_move: "Gruppo della spark",
    ace_section_title: "Pianifica ace (PvP)",
    ace_intro: "Fino a 3 ace (i veterani schierabili in PvP), uno per tab. Per ogni genitore scegli un personaggio, aggiungi un veterano o lascia \"(automatico)\": il calcolo ci mette il personaggio o il veterano migliore, secondo l'interruttore qui sotto. I nonni non si scelgono: sono i genitori del veterano, altrimenti li suggerisce il calcolo.",
    label_ace_suggest: "Suggerisci",
    opt_ace_suggest_characters: "Personaggi",
    opt_ace_suggest_veterans: "Veterani",
    ace_conditions_intro: "Condizioni facoltative che ogni veterano suggerito deve rispettare. Senza un veterano adatto viene suggerito un personaggio.",
    opt_condition_none: "-- nessuna --",
    spark_search_placeholder: "Cerca spark…",
    ace_condition_scope_whole: "Con nonni",
    ace_tree_fallback: "nessun veterano adatto",
    ace_tree_suggested_veteran: "{name} (suggerito)",
    label_ace_parent1: "Genitore 1",
    label_ace_parent2: "Genitore 2",
    label_ace_gp1a: "Nonno/a 1a",
    label_ace_gp1b: "Nonno/a 1b",
    label_ace_gp2a: "Nonno/a 2a",
    label_ace_gp2b: "Nonno/a 2b",
    label_ace_child: "Ace",
    ace_tree_grandparents: "Nonni",
    ace_tree_auto: "automatico",
    ace_tree_unknown: "ignoto",
    ace_tree_suggested: "suggerito",
    ace_spark_summary_title: "Spark degli antenati",
    ace_spark_summary_empty: "Nessuna spark nota: aggiungi un veterano come genitore.",
    spark_view_inh: "Per ispirazione",
    spark_view_run: "Per carriera",
    spark_view_stars: "★ Stelle",
    spark_view_carriers: "× Portatori",
    spark_view_rates_disabled: "Calcola il piano per vedere le probabilità",
    veteran_spark_summary_title: "Spark della linea",
    ace_results_hint: "Albero e affinità di ogni ace nella sua tab.",
    opt_auto: "(automatico)",
    ace_heading: "Piano ace",
    ace_total_label: "Affinità totale",
    rental_partial_note: "Nonni ignoti: alcuni termini non sono calcolati (mostrati come N/D), il totale copre solo quelli noti.",
    rental_gp_suggestions_label: "Nonni suggeriti, in ordine di affinità potenziale massima",
    rental_gp_pairs_label: "Migliori coppie di nonni per affinità aggiunta al loop (Δ per step)",
    th_gp_affinity_steps: "Affinità (1/2/3)",
    th_gp_pair: "Coppia",
    th_gp_deltas: "Δ per step (1/2/3)",
    th_gp_total: "Totale",
    btn_run: "Esegui",
    btn_save: "Salva",
    btn_cancel: "Annulla",
    btn_manage_meta_parents: "Gestisci genitori meta…",
    meta_parents_modal_title: "Genitori meta",
    meta_parents_modal_intro: "Personaggi mostrati con il badge \"META\" nei risultati. La modifica ha effetto subito, su tutti i risultati futuri.",
    btn_manage_veterans: "Gestisci veterani…",
    veterans_modal_title: "Veterani",
    veterans_modal_intro: "Genitori/nonni già allevati, con le loro spark: si riusano su più piani. Permanenti, salvati sul tuo PC.",
    opt_spark_picker_placeholder: "-- scegli una spark --",
    btn_close: "Chiudi",
    veterans_empty: "Nessun veterano salvato ancora.",
    btn_import_veteran: "Aggiungi veterano",
    label_owned_io_collection: "Collezione (Gametora)",
    label_owned_io_veterans: "Veterani (umadump, uma.moe)",
    btn_veterans_topbar: "Veterani",
    btn_veteran_add_to_ace: "Aggiungi all'ace",
    ace_conflict_self: "Non può essere genitore di se stesso (Ace {ace}, varianti comprese).",
    ace_conflict_both_parents: "È già l'altro genitore di Ace {ace} (varianti comprese).",
    btn_veteran_delete: "Cancella dal tool il veterano selezionato",
    veteran_stat_character: "Personaggio",
    veteran_stat_score: "Punteggio",
    veteran_stat_affinity: "Affinità (senza ace)",
    veteran_delete_confirm: "Cancellare {name}? Sparisce dai menu ma resta nella cronologia dei loop.",
    opt_veterans_sort_affinity: "Affinità",
    veteran_affinity_short: "· aff. {total}",
    veteran_won_races: "G1 vinte",
    veteran_lineage_total: "Affinità (senza ace): {total}",
    veteran_lineage_gp: "Affinità (senza ace): {total} (base {base} + G1 in comune {bonus})",
    veteran_picker_title_browse: "Veterani",
    veteran_filter_cat_white: "Bianca (abilità/gara)",
    veteran_filter_scope_parent: "Solo genitore",
    veteran_filter_scope_whole: "Intero veterano (con nonni)",
    btn_veteran_filter_add: "Aggiungi filtro",
    veteran_picker_count: "{shown} di {total} veterani",
    veteran_picker_none: "Nessun veterano rispetta tutti i filtri.",
    veteran_import_modal_title: "Aggiungi veterano",
    ace_slot_spark_remove_title: "Rimuovi",
    veteran_parents_title: "Genitori del veterano (diventeranno i nonni, una volta importato come genitore)",
    btn_veterans_gametora_export: "Esporta veterani per Gametora",
    btn_veterans_gametora_import: "Importa veterani da Gametora",
    veterans_gametora_export_empty: "Nessun veterano da esportare.",
    veterans_gametora_export_success: "{count} veterani esportati ({skipped} saltati: personaggio non ancora abbinabile a Gametora).",
    veterans_gametora_import_success: "{count} veterani importati ({skipped} saltati: personaggio non riconosciuto).",
    veterans_gametora_import_error: "Import fallito: {message}",
    btn_veterans_umadump_import: "Importa veterani da umadump",
    btn_veterans_file_import: "Importa collezione veterani da file (umadump)",
    btn_veteran_single_file_import: "Importa veterano singolo da file (umadump)",
    veterans_umadump_import_success: "Import da umadump: {added} aggiunti, {unchanged} già presenti, {removed} segnati come cancellati (non più nel file), {skipped} saltati (personaggio non riconosciuto).",
    veterans_search_placeholder: "Cerca per nome…",
    veterans_umamoe_placeholder: "Codice allenatore (12 cifre)",
    btn_veterans_umamoe_import: "Importa veterano da uma.moe",
    umamoe_import_title: "Importa veterano da uma.moe",
    umamoe_import_intro: "Inserisci il codice allenatore del giocatore: viene importato il genitore che presta, con i suoi nonni. Lo stesso codice aggiorna il veterano già importato.",
    btn_umamoe_import_confirm: "Importa",
    btn_veteran_umamoe_refresh: "Aggiorna da uma.moe",
    btn_veterans_umamoe_refresh_all: "Aggiorna tutti da uma.moe",
    veterans_umamoe_refreshing_all: "Aggiorno {count} veterani da uma.moe…",
    veterans_umamoe_refresh_all_done: "Aggiornati {updated} veterani da uma.moe.",
    veterans_umamoe_refresh_all_failed: "Non aggiornati: {list}",
    settings_umamoe_key: "Chiave API uma.moe (veterani in prestito)",
    btn_umamoe_key_save: "Salva",
    btn_umamoe_key_remove: "Rimuovi",
    note_umamoe_key: "Si crea dal tuo account uma.moe, in",
    note_umamoe_key_local: "Resta solo sul tuo PC.",
    umamoe_key_none: "Nessuna chiave salvata: senza chiave non si importano veterani da uma.moe.",
    umamoe_key_saved: "Chiave salvata (…{last4}).",
    umamoe_key_verified: "Chiave verificata e salvata (…{last4}).",
    umamoe_key_checking: "Verifico la chiave…",
    umamoe_key_remove_confirm: "Rimuovere la chiave API di uma.moe da questo PC?",
    veterans_umamoe_loading: "Scarico da uma.moe…",
    veterans_umamoe_added: "Aggiunto {name}, in prestito da {trainer}.",
    veterans_umamoe_replaced: "Aggiornato {name}, in prestito da {trainer}.",
    veteran_info_borrowed: "In prestito da {trainer} ({id})",
    veteran_info_fetched: "Aggiornato nel tool il {date}",
    opt_veterans_sort_added: "Ordine di inserimento",
    opt_veterans_sort_name: "Nome",
    opt_veterans_sort_created: "Più recenti",
    opt_veterans_sort_score: "Punteggio",
    veteran_info_score: "Punteggio {score}",
    veteran_info_created: "Creato il {date}",
    veteran_info_locked: "Bloccato",
    veteran_won_races_none: "nessuna",
    veteran_sparks_blue: "Blu",
    veteran_sparks_pink: "Rosa",
    veteran_sparks_green: "Verde",
    affinity_check_diff: "Affinità: {count} differenze rispetto a uma.moe (soprattutto {names}). I risultati restano comunque simili.",
    affinity_check_same: "Affinità: nessuna differenza rispetto a uma.moe.",
    affinity_check_running: "Confronto in corso…",
    btn_affinity_check: "Confronta affinità con uma.moe",
    note_affinity_check: "Non aggiorna i dati: serve solo ad avvisare se i risultati di questo tool possono differire da quelli di uma.moe.",
    btn_load: "Carica",
    save_filename_prompt: "Nome del file di salvataggio (lascia vuoto per il nome predefinito):",
    load_error: "Impossibile caricare il file: {message}",
    placeholder_results: "Scegli la modalità e il personaggio, poi premi Esegui: i risultati compariranno qui.",
    heading_timeline: "Timeline delle carriere",
    placeholder_timeline: "Esegui una ricerca per vedere il calendario del gruppo.",
    info_aptitude_title: "Quando una gara è vincibile?",
    info_aptitude_text: "Vincibile solo se l'aptitude soddisfa ENTRAMBE le soglie minime (superficie e distanza):",
    info_aptitude_note: "Voto minimo o migliore (scala S migliore di A, ..., G peggiore).",
    info_inspiration_title: "Probabilità di ispirazione",
    info_inspiration_text: "i = % di ereditare una spark almeno una volta (2 eventi di Inspiration in carriera), secondo l'Affinità Individuale",
    spark_color_blue: "Blu",
    spark_color_pink: "Rosa",
    spark_color_green: "Verde",
    spark_color_white: "Bianca",
    spark_color_race: "Gara",

    table_header_character: "Personaggio",
    table_header_value: "Valore",
    table_header_term: "Termine",
    overall_formula_title: "Formula Overall Affinity (per ciclo)",
    overall_formula_text: "Overall Affinity = bAff(figlio,genitore1) + bAff(figlio,genitore2) + bAff(genitore1,genitore2) + bAff(figlio,genitore,nonno) [x4] + Bonus(genitore1,genitore2) + Bonus(genitore,nonno) [x4] — ogni termine contato una sola volta.",
    overall_formula_cycle_heading: "Ciclo {n}: {name}",
    overall_formula_total_label: "Totale (Overall Affinity)",
    first_cycle_races_title: "Gare vinte in comune — solo primo ciclo",
    table_header_pair: "Coppia",
    table_header_shared_races: "Gare in comune",
    races_none: "(nessuna)",

    spark_a_intro: "<strong>Modalità A</strong> — stelle totali per categoria, per ciclo " +
      "(max 4 categorie e 18★ per ciclo). Un ciclo lasciato vuoto equivale a nessuna spark.",
    spark_cycle_title: "Ciclo {cycle} — Figlio: {name}",
    spark_summary: "{stars}★ su {categories} categorie",
    spark_b_intro: "<strong>Modalità B</strong> — assegna la spark che un personaggio ottiene " +
      "a fine carriera: si propaga da sola agli altri cicli in cui quel personaggio compare come " +
      "genitore o nonno (contata una volta per ogni slot che occupa). Aiuta a capire quali spark " +
      "conviene avere su una carta, invece di pianificare a tavolino un fabbisogno per un punto del loop.",
    btn_add: "Aggiungi",
    btn_remove: "Rimuovi",
    substitution_none: "Nessuna sostituzione nel pool disponibile migliora il punteggio con questo piano spark.",
    substitution_found: "Sostituire <strong>{oldName}</strong> con <strong>{newName}</strong> porterebbe " +
      "la Total Loop Affinity da {baseline} a <strong>{total}</strong> (+{delta}).",
    calc_in_progress: "Calcolo in corso...",
    error_unknown: "Errore sconosciuto",
    total_loop_affinity: "Total Loop Affinity: {value}",
    spark_panel_title: "Piano spark (Aptitude Inheritance)",
    spark_mode_a_title: "Modalità A",
    spark_mode_b_title: "Modalità B",
    breakdown_base_affinity: "Affinità di base",
    breakdown_race_bonus: "Affinità bonus gare",
    btn_calc_spark: "Calcola con queste spark",
    btn_generate_pdf: "Genera PDF",
    pdf_generating: "Generazione PDF in corso...",
    pdf_error: "Errore nella generazione del PDF: {message}",

    th_child: "Figlio",
    th_parent1: "Genitore 1",
    th_parent2: "Genitore 2",
    th_gp1a: "Nonno 1 di G1",
    th_gp1b: "Nonno 2 di G1",
    th_gp2a: "Nonno 1 di G2",
    th_gp2b: "Nonno 2 di G2",
    th_overall_affinity: "Overall Affinity",

    one_hop_heading: "Esplorazione a un salto — rotazione a 5 cicli",
    timeline_no_calendar: "Nessun calendario disponibile per questo risultato.",
    timeline_race_col: "Gara (turno)",

    status_obbligatoria: "Obbligatoria",
    status_obbligatoria_non_vincibile: "Obbligatoria (aptitude insufficiente, non vincibile)",
    status_impossibile: "Impossibile (slot occupato da un'altra obbligatoria)",
    status_raggiungibile_condivisa: "Raggiungibile e condivisa con altri",
    status_raggiungibile: "Raggiungibile (nessun altro la raggiunge)",
    status_aptitude: "Raggiungibile solo migliorando l'aptitude",

    legend_obbligatoria: "● Obbligatoria",
    legend_obbligatoria_non_vincibile: "○ Obbligatoria, non vincibile (aptitude)",
    legend_impossibile: "– Impossibile (slot occupato)",
    legend_condivisa: "★ Raggiungibile e condivisa",
    legend_raggiungibile: "✓ Raggiungibile (non condivisa)",
    legend_aptitude: "△ Solo migliorando l'aptitude",

    tab_original: "Originale",
    tab_with_spark: "Con spark",

    top4_heading: "Top-4 compatibili con {name}",
    th_total: "Totale",
    th_base: "Base",
    th_race: "Gara",
    meta_tag: "META",
    debug_details_title: "Dettagli modalità debug",
    top10_base_title: "Top-10 affinità di base con {name}",
    top10_race_title: "Top-10 affinità di calendario con {name}",
    top10_total_title: "Top-10 affinità totale (base + calendario) con {name}",

    loop_heading: "Miglior loop trovato (punteggio totale: {value})",
    meta_suffix: " (META)",

    error_prefix: "Errore: {message}",

    settings_title: "Impostazioni",
    settings_language: "Lingua",
    settings_theme: "Tema",
    settings_theme_light: "Chiaro",
    settings_theme_dark: "Scuro",
    settings_layout: "Aspetto",
    settings_layout_modern: "Nuovo",
    settings_layout_classic: "Classico",
    genealogy_label_grandparents: "Nonni",
    genealogy_label_parents: "Genitori",
    genealogy_label_child: "Figlio",
    credits_footer: "Codice: Claude (Anthropic). Idea e design: IvoryTower.",
  },
  en: {
    label_auto_update: "Automatically update data from the internet (new characters/races, once a day)",
    note_auto_update: "Off by default: turn it on only if you want the program to connect to the internet on its own. The change takes effect from the next launch.",
    label_mode: "Usage mode",
    opt_mode_top4: "Top-4 compatible with a character (owned candidates)",
    opt_mode_loop: "Best 5-loop (owned only)",
    label_calendar: "Calendar constraint",
    opt_calendar_career: "With normal career constraints",
    opt_calendar_mant: "No constraints (Make A New Track)",
    label_global_only: "Only characters already released on Global",
    label_debug: "Debug mode",
    label_min_aptitude: "Minimum aptitude thresholds to consider a race winnable (this session only)",
    label_apt_turf: "Turf",
    label_apt_dirt: "Dirt",
    label_apt_sprint: "Sprint",
    label_apt_mile: "Mile",
    label_apt_medium: "Medium",
    label_apt_long: "Long",
    label_character_variant: "Variant",
    label_it_threshold: "Independent training recommendation threshold:",
    it_section_title: "Independent training — win probability",
    it_cycle_heading: "Cycle {cycle} — Child: {name}",
    th_year: "Year",
    th_streak: "Streak position",
    th_win_probability: "Win probability",
    it_mandatory_badge: "mandatory",
    label_owned_title: "Owned characters",
    label_owned_intro: "Empty = every character will be considered.",
    owned_summary_none: "none selected: every character",
    owned_summary_count: "selected: {count}",
    btn_select_all: "Select all",
    btn_select_none: "Deselect all",
    label_owned_sort: "Sort by",
    opt_sort_alpha: "Alphabetical order",
    opt_sort_release: "Release date",
    btn_sort_direction_title: "Reverse order",
    sort_ascending: "↑ Ascending",
    sort_descending: "↓ Descending",
    btn_gametora_export: "Export collection to Gametora",
    btn_gametora_import: "Import collection from Gametora",
    btn_gametora_restore: "Restore Gametora collection",
    gametora_restore_none: "No collection imported from or exported to Gametora yet.",
    gametora_restore_import: "Restored the last collection imported from Gametora ({date}): {count} characters.",
    gametora_restore_export: "Restored the last collection exported for Gametora ({date}): {count} characters.",
    gametora_import_error: "Import failed: {message}",
    gametora_import_success: "{count} owned characters imported from Gametora ({unmatched} unrecognized, skipped).",
    gametora_skipped_note: "Most of the time these are variants this tool doesn't track separately, since they share the same aptitudes and career as the base character for looping purposes:",
    label_character: "Character",
    label_loop_include: "Characters to include in the loop (owned only, up to 5, optional)",
    owned_only_removed: "Removed {count} characters no longer owned.",
    opt_none: "-- none --",
    opt_mode_rental: "Loop with rental parent (owned only)",
    rental_section_title: "Loop with a rental parent",
    rental_intro: "The parent is used in every step of the cycle: leave it on (auto) to let the tool pick the best one, or choose it yourself. The grandparents are optional but help compute the maximum affinity correctly.",
    rental_auto_note: "With the automatic parent, grandparents and pink sparks are disabled: set them after choosing a specific parent.",
    rental_auto_chosen: "Parent picked automatically among the 15 most promising of all characters (not only owned ones).",
    rental_use_anchor: "Use {name} as parent",
    rental_alternatives_label: "Other possible parents",
    th_rental_anchor: "Parent",
    th_rental_rotation: "Rotation",
    rental_show_loop: "Show loop",
    rental_calc_auto: "Searching for the best parent (up to 20 seconds)...",
    rental_calc_veterans: "Searching for the best veteran (up to a minute)...",
    rental_conditions_intro: "The tool picks the parent among your veterans: the best owned veteran and the best veteran borrowed from uma.moe, each with its own grandparents, won G1s and pink sparks. Optional conditions every veteran must meet:",
    rental_tab_owned: "Owned veteran",
    rental_tab_borrowed: "Borrowed veteran (uma.moe)",
    rental_no_owned: "No owned veteran matches the filters (Global, spark conditions, fixed characters).",
    rental_no_borrowed: "No borrowed veteran matches the filters. To add one use \"Import veteran from uma.moe\".",
    rental_veteran_line: "Veteran: {name} · Grandparents: {gps}",
    rental_veteran_ranking_label: "Best veterans",
    th_rental_veteran: "Veteran",
    rental_veteran_shown: "shown",
    label_rental_anchor: "Rental parent",
    label_rental_gp_a: "Grandparent 1 (optional)",
    label_rental_gp_b: "Grandparent 2 (optional)",
    label_rental_fixed: "Owned characters already chosen for the rotation (up to 3, optional)",
    rental_spark_title: "Rented parent's pink spark (optional)",
    rental_spark_intro: "Always the same at every step of the rotation. Counts double for the parent (it's both the direct parent and a grandparent, via the previous member).",
    label_rental_spark_anchor: "Parent",
    label_rental_spark_gp_a: "Grandparent 1",
    label_rental_spark_gp_b: "Grandparent 2",
    rental_spark_preview_title: "Aptitude preview (characters already chosen for the rotation)",
    rental_spark_no_preview: "Pick at least one character in the rotation to see the preview.",
    unknown_ancestor: "N/A",
    rental_heading: "Rental loop with {name}",
    rental_total_label: "Total Loop Affinity",
    opt_mode_ace: "Plan aces (PvP)",
    opt_mode_veterans: "Compare veterans",
    veterans_section_title: "Compare veterans",
    white_sets_title: "Critical white sets",
    white_sets_intro: "The whites a loop must not lose. The built-in sets per running style can't be edited: duplicate one to make your own.",
    white_sets_group_presets: "Built-in",
    white_sets_group_user: "Your sets",
    btn_white_set_new: "New",
    btn_white_set_duplicate: "Duplicate",
    btn_white_set_rename: "Rename",
    btn_white_set_delete: "Delete",
    btn_white_set_add: "Add to set",
    white_set_preset_note: "Built-in set, read-only: use Duplicate to edit it.",
    white_set_empty: "No whites in this set.",
    white_set_name_prompt: "Set name:",
    white_set_new_name: "New set",
    white_set_copy_name: "{name} (copy)",
    white_set_delete_confirm: "Delete the set {name}?",
    white_set_name_taken: "You already have a set with this name.",
    white_set_save_error: "Could not save the sets: {error}",
    btn_veteran_compare_pick: "Pick veterans…",
    btn_veteran_compare_done: "Compare",
    veteran_compare_pick_title: "Pick 2 to 8 veterans to compare",
    veteran_compare_empty: "Pick at least 2 veterans to compare.",
    compare_show_other_whites: "Show the other whites",
    veterans_tab_compare: "Compare",
    veterans_tab_history: "History",
    veterans_tab_inventory: "Inventory",
    inventory_keep: "Keep",
    inventory_unsure: "?",
    inventory_discard: "Discard",
    inventory_col_veteran: "Veteran",
    inventory_col_blue: "Blue",
    inventory_col_pink: "Pink",
    inventory_col_white: "Critical whites · {name}",
    inventory_col_state: "State",
    inventory_summary: "{total} veterans · Keep {keep} · ? {unsure} · Discard {discard}",
    inventory_save_error: "State not saved: {error}",
    history_search_placeholder: "Search veteran…",
    btn_history_fit: "Fit",
    history_generation: "Generation {n}",
    history_show_loops: "Color the loops",
    btn_history_save_tree: "Save tree",
    history_show_descendants: "Also show descendants",
    history_select_mode: "Selection mode",
    history_select_title: "Click = add/remove from the comparison (without this box: double click)",
    history_select_max: "At most {max} veterans in the comparison.",
    history_select_deleted: "A deleted veteran cannot be compared.",
    history_purge_mode: "Removal mode",
    history_purge_title: "Click = mark/unmark veterans to remove permanently",
    btn_history_purge: "Remove permanently",
    history_purge_confirm: "PERMANENTLY remove {n} veterans?\n\n{names}\n\nThis cannot be undone: they also disappear from the history and their children will see that parent as outside the account.",
    btn_history_prune: "Clean up deleted",
    history_prune_title: "Removes deleted veterans that have no living descendant",
    history_prune_none: "No deleted veteran to remove: all have living descendants.",
    history_prune_confirm: "PERMANENTLY remove {n} deleted veterans with no living descendants?\n\n{names}\n\nThis cannot be undone.",
    history_purge_done: "{n} veterans removed.",
    history_filter_count: "{n} veterans with these sparks",
    history_tree_name_prompt: "Tree name:",
    history_tree_name_empty: "The tree name cannot be empty.",
    history_tree_name_taken: "A tree with this name already exists.",
    history_tree_delete_confirm: "Delete the tree {name}?",
    history_tree_missing: "veteran no longer present",
    history_tree_save_error: "Saving the trees failed: {error}",
    history_tree_toggle: "Show on the map",
    history_tree_color: "Color",
    history_tree_open: "Open: center and highlight",
    history_tree_delete: "Delete tree",
    compare_section_white_set: "Critical whites · {name}",
    compare_section_white_other: "Other whites",
    compare_set_complete: "set complete",
    compare_set_missing: "{count} missing",
    compare_plus_note: "not generated",
    compare_plus_title: "+ version: gives the same skill on inspiration (it is included in the % of the row above), but it is never generated on the future veteran and does not raise its chance of getting the spark.",
    compare_base_rate_title: "Chance of getting the skill on inspiration: includes the + version too.",
    compare_legend_title: "Legend",
    compare_mode_inspiration: "Inspiration",
    compare_mode_career: "End of career",
    compare_legend_career: "<b>End of career</b> (whites and races): chance of generating the spark on the new veteran by buying the white skill (20%), ◎ (25%) or gold (40%), or by winning the race (20%), × 1.1 for each carrier of the spark among parents and grandparents. <b>solo</b> = only this veteran and its 2 parents count; <b>+1/+2/+3</b> = the other parent and its 2 parents carry it 1, 2 or 3 times. Stars do not count, nor do the + versions.",
    compare_gen_solo: "solo",
    compare_level_white: "white",
    compare_level_gold: "gold",
    compare_level_race: "won",
    compare_gen_title: "{level}, carriers {count}: {rate}",
    compare_legend_cell: "<b>3★ 2/3</b>: total stars of the spark (veteran + its 2 parents) and how many of the 3 carry it.",
    compare_legend_rate: "<b>%</b>: chance of getting it, per career or per inspiration depending on the switch. For blues: expected number of sparks.",
    compare_legend_ia: "<b>IA</b>: internal affinity of the veteran with its parents. <span class=\"legend-best\">Green</span>: best value of the row. <b>—</b>: spark missing.",
    compare_legend_ui: "Click a section header to collapse or expand it; drag sections and columns to reorder them.",
    compare_remove: "Remove from the comparison",
    compare_drag_column: "Drag to move the column",
    compare_drag_section: "Click to collapse/expand, drag to move",
    white_group_core: "Core loop",
    white_group_general: "General nice to have",
    white_group_niche: "Niche nice to have",
    white_group_none: "No group",
    white_group_move: "Spark group",
    ace_section_title: "Plan aces (PvP)",
    ace_intro: "Up to 3 aces (the veterans you can field in PvP), one per tab. For each parent pick a character, add a veteran or leave \"(auto)\": the calculation fills in the best character or veteran, depending on the switch below. Grandparents are not picked: they are the veteran's parents, otherwise the calculation suggests them.",
    label_ace_suggest: "Suggest",
    opt_ace_suggest_characters: "Characters",
    opt_ace_suggest_veterans: "Veterans",
    ace_conditions_intro: "Optional conditions every suggested veteran must meet. Without a suitable veteran a character is suggested.",
    opt_condition_none: "-- none --",
    spark_search_placeholder: "Search spark…",
    ace_condition_scope_whole: "With grandparents",
    ace_tree_fallback: "no suitable veteran",
    ace_tree_suggested_veteran: "{name} (suggested)",
    label_ace_parent1: "Parent 1",
    label_ace_parent2: "Parent 2",
    label_ace_gp1a: "Grandparent 1a",
    label_ace_gp1b: "Grandparent 1b",
    label_ace_gp2a: "Grandparent 2a",
    label_ace_gp2b: "Grandparent 2b",
    label_ace_child: "Ace",
    ace_tree_grandparents: "Grandparents",
    ace_tree_auto: "auto",
    ace_tree_unknown: "unknown",
    ace_tree_suggested: "suggested",
    ace_spark_summary_title: "Ancestors' sparks",
    ace_spark_summary_empty: "No known sparks: add a veteran as a parent.",
    spark_view_inh: "Per inspiration",
    spark_view_run: "Per run",
    spark_view_stars: "★ Stars",
    spark_view_carriers: "× Carriers",
    spark_view_rates_disabled: "Run the plan to see the chances",
    veteran_spark_summary_title: "Lineage sparks",
    ace_results_hint: "Each ace's tree and affinity are in its tab.",
    opt_auto: "(auto)",
    ace_heading: "Ace plan",
    ace_total_label: "Total affinity",
    rental_partial_note: "Grandparents unknown: some terms aren't computed (shown as N/A), the total only covers the known ones.",
    rental_gp_suggestions_label: "Suggested grandparents, ordered by potential maximum affinity",
    rental_gp_pairs_label: "Best grandparent pairs by affinity added to the loop (Δ per step)",
    th_gp_affinity_steps: "Affinity (1/2/3)",
    th_gp_pair: "Pair",
    th_gp_deltas: "Δ per step (1/2/3)",
    th_gp_total: "Total",
    btn_run: "Run",
    btn_save: "Save",
    btn_cancel: "Cancel",
    btn_manage_meta_parents: "Manage meta parents…",
    meta_parents_modal_title: "Meta parents",
    meta_parents_modal_intro: "Characters shown with the \"META\" badge in results. The change takes effect immediately, on all future results.",
    btn_manage_veterans: "Manage veterans…",
    veterans_modal_title: "Veterans",
    veterans_modal_intro: "Already-bred parents/grandparents, with their sparks: reused across multiple plans. Permanent, saved on your PC.",
    opt_spark_picker_placeholder: "-- choose a spark --",
    btn_close: "Close",
    veterans_empty: "No veterans saved yet.",
    btn_import_veteran: "Add veteran",
    label_owned_io_collection: "Collection (Gametora)",
    label_owned_io_veterans: "Veterans (umadump, uma.moe)",
    btn_veterans_topbar: "Veterans",
    btn_veteran_add_to_ace: "Add to ace",
    ace_conflict_self: "Cannot be its own parent (Ace {ace}, variants included).",
    ace_conflict_both_parents: "Already the other parent of Ace {ace} (variants included).",
    btn_veteran_delete: "Delete selected veteran from tool",
    veteran_stat_character: "Character",
    veteran_stat_score: "Score",
    veteran_stat_affinity: "Affinity (without ace)",
    veteran_delete_confirm: "Delete {name}? It disappears from the menus but stays in the loop history.",
    opt_veterans_sort_affinity: "Affinity",
    veteran_affinity_short: "· aff. {total}",
    veteran_won_races: "G1 wins",
    veteran_lineage_total: "Affinity (without ace): {total}",
    veteran_lineage_gp: "Affinity (without ace): {total} (base {base} + shared G1 {bonus})",
    veteran_picker_title_browse: "Veterans",
    veteran_filter_cat_white: "White (skill/race)",
    veteran_filter_scope_parent: "Parent only",
    veteran_filter_scope_whole: "Whole veteran (incl. grandparents)",
    btn_veteran_filter_add: "Add filter",
    veteran_picker_count: "{shown} of {total} veterans",
    veteran_picker_none: "No veteran matches all filters.",
    veteran_import_modal_title: "Add veteran",
    ace_slot_spark_remove_title: "Remove",
    veteran_parents_title: "Veteran's parents (become grandparents once imported as a parent)",
    btn_veterans_gametora_export: "Export veterans for Gametora",
    btn_veterans_gametora_import: "Import veterans from Gametora",
    veterans_gametora_export_empty: "No veterans to export.",
    veterans_gametora_export_success: "{count} veterans exported ({skipped} skipped: character not yet matchable to Gametora).",
    veterans_gametora_import_success: "{count} veterans imported ({skipped} skipped: character not recognized).",
    veterans_gametora_import_error: "Import failed: {message}",
    btn_veterans_umadump_import: "Import veterans from umadump",
    btn_veterans_file_import: "Import veteran collection from file (umadump)",
    btn_veteran_single_file_import: "Import single veteran from file (umadump)",
    veterans_umadump_import_success: "umadump import: {added} added, {unchanged} already present, {removed} marked as deleted (no longer in the file), {skipped} skipped (character not recognized).",
    veterans_search_placeholder: "Search by name…",
    veterans_umamoe_placeholder: "Trainer ID (12 digits)",
    btn_veterans_umamoe_import: "Import veteran from uma.moe",
    umamoe_import_title: "Import veteran from uma.moe",
    umamoe_import_intro: "Enter the player's trainer ID: the parent they lend is imported, with its grandparents. The same ID updates the veteran already imported.",
    btn_umamoe_import_confirm: "Import",
    btn_veteran_umamoe_refresh: "Update from uma.moe",
    btn_veterans_umamoe_refresh_all: "Update all from uma.moe",
    veterans_umamoe_refreshing_all: "Updating {count} veterans from uma.moe…",
    veterans_umamoe_refresh_all_done: "Updated {updated} veterans from uma.moe.",
    veterans_umamoe_refresh_all_failed: "Not updated: {list}",
    settings_umamoe_key: "uma.moe API key (borrowed veterans)",
    btn_umamoe_key_save: "Save",
    btn_umamoe_key_remove: "Remove",
    note_umamoe_key: "Create it from your uma.moe account, in",
    note_umamoe_key_local: "It stays on your PC only.",
    umamoe_key_none: "No key saved: without a key you can't import veterans from uma.moe.",
    umamoe_key_saved: "Key saved (…{last4}).",
    umamoe_key_verified: "Key verified and saved (…{last4}).",
    umamoe_key_checking: "Checking the key…",
    umamoe_key_remove_confirm: "Remove the uma.moe API key from this PC?",
    veterans_umamoe_loading: "Downloading from uma.moe…",
    veterans_umamoe_added: "Added {name}, borrowed from {trainer}.",
    veterans_umamoe_replaced: "Updated {name}, borrowed from {trainer}.",
    veteran_info_borrowed: "Borrowed from {trainer} ({id})",
    veteran_info_fetched: "Updated in the tool on {date}",
    opt_veterans_sort_added: "Order added",
    opt_veterans_sort_name: "Name",
    opt_veterans_sort_created: "Most recent",
    opt_veterans_sort_score: "Score",
    veteran_info_score: "Score {score}",
    veteran_info_created: "Created {date}",
    veteran_info_locked: "Locked",
    veteran_won_races_none: "none",
    veteran_sparks_blue: "Blue",
    veteran_sparks_pink: "Pink",
    veteran_sparks_green: "Green",
    affinity_check_diff: "Affinity: {count} differences from uma.moe (mostly {names}). Results are still similar.",
    affinity_check_same: "Affinity: no differences from uma.moe.",
    affinity_check_running: "Comparing…",
    btn_affinity_check: "Compare affinity with uma.moe",
    note_affinity_check: "Does not update any data: it only warns you when this tool's results may differ from uma.moe's.",
    btn_load: "Load",
    save_filename_prompt: "Save file name (leave empty for the default name):",
    load_error: "Could not load the file: {message}",
    placeholder_results: "Pick a mode and a character, then press Run: results will appear here.",
    heading_timeline: "Career timeline",
    placeholder_timeline: "Run a search to see the group's calendar.",
    info_aptitude_title: "When is a race winnable?",
    info_aptitude_text: "Winnable only if aptitude meets BOTH minimum thresholds (surface and distance):",
    info_aptitude_note: "Minimum grade or better (scale: S best, ..., G worst).",
    info_inspiration_title: "Inspiration chance",
    info_inspiration_text: "i = % of inheriting a spark at least once (2 Inspiration events per career), based on Individual Affinity",
    spark_color_blue: "Blue",
    spark_color_pink: "Pink",
    spark_color_green: "Green",
    spark_color_white: "White",
    spark_color_race: "Race",

    table_header_character: "Character",
    table_header_value: "Value",
    table_header_term: "Term",
    overall_formula_title: "Overall Affinity formula (per cycle)",
    overall_formula_text: "Overall Affinity = bAff(child,parent1) + bAff(child,parent2) + bAff(parent1,parent2) + bAff(child,parent,grandparent) [x4] + Bonus(parent1,parent2) + Bonus(parent,grandparent) [x4] — each term counted once.",
    overall_formula_cycle_heading: "Cycle {n}: {name}",
    overall_formula_total_label: "Total (Overall Affinity)",
    first_cycle_races_title: "Races won in common — first cycle only",
    table_header_pair: "Pair",
    table_header_shared_races: "Shared races",
    races_none: "(none)",

    spark_a_intro: "<strong>Mode A</strong> — total stars per category, per cycle " +
      "(max 4 categories and 18★ per cycle). A cycle left empty means no spark.",
    spark_cycle_title: "Cycle {cycle} — Child: {name}",
    spark_summary: "{stars}★ across {categories} categories",
    spark_b_intro: "<strong>Mode B</strong> — assign the spark a character gets " +
      "at the end of its career: it propagates on its own to every other cycle where that " +
      "character appears as a parent or grandparent (counted once per slot it occupies). Helps " +
      "figure out which sparks are worth having on a card, instead of planning a need for one " +
      "spot in the loop from scratch.",
    btn_add: "Add",
    btn_remove: "Remove",
    substitution_none: "No substitution in the available pool improves the score with this spark plan.",
    substitution_found: "Replacing <strong>{oldName}</strong> with <strong>{newName}</strong> would raise " +
      "the Total Loop Affinity from {baseline} to <strong>{total}</strong> (+{delta}).",
    calc_in_progress: "Calculating...",
    error_unknown: "Unknown error",
    total_loop_affinity: "Total Loop Affinity: {value}",
    spark_panel_title: "Spark plan (Aptitude Inheritance)",
    spark_mode_a_title: "Mode A",
    spark_mode_b_title: "Mode B",
    breakdown_base_affinity: "Base affinity",
    breakdown_race_bonus: "Race bonus affinity",
    btn_calc_spark: "Calculate with these sparks",
    btn_generate_pdf: "Generate PDF",
    pdf_generating: "Generating PDF...",
    pdf_error: "Error generating PDF: {message}",

    th_child: "Child",
    th_parent1: "Parent 1",
    th_parent2: "Parent 2",
    th_gp1a: "Grandparent 1 of P1",
    th_gp1b: "Grandparent 2 of P1",
    th_gp2a: "Grandparent 1 of P2",
    th_gp2b: "Grandparent 2 of P2",
    th_overall_affinity: "Overall Affinity",

    one_hop_heading: "One-hop exploration — 5-cycle rotation",
    timeline_no_calendar: "No calendar available for this result.",
    timeline_race_col: "Race (turn)",

    status_obbligatoria: "Mandatory",
    status_obbligatoria_non_vincibile: "Mandatory (aptitude too low, not winnable)",
    status_impossibile: "Impossible (slot taken by another mandatory race)",
    status_raggiungibile_condivisa: "Reachable and shared with others",
    status_raggiungibile: "Reachable (no one else reaches it)",
    status_aptitude: "Reachable only by improving aptitude",

    legend_obbligatoria: "● Mandatory",
    legend_obbligatoria_non_vincibile: "○ Mandatory, not winnable (aptitude)",
    legend_impossibile: "– Impossible (slot taken)",
    legend_condivisa: "★ Reachable and shared",
    legend_raggiungibile: "✓ Reachable (not shared)",
    legend_aptitude: "△ Only by improving aptitude",

    tab_original: "Original",
    tab_with_spark: "With sparks",

    top4_heading: "Top-4 compatible with {name}",
    th_total: "Total",
    th_base: "Base",
    th_race: "Race",
    meta_tag: "META",
    debug_details_title: "Debug mode details",
    top10_base_title: "Top-10 base affinity with {name}",
    top10_race_title: "Top-10 calendar affinity with {name}",
    top10_total_title: "Top-10 total affinity (base + calendar) with {name}",

    loop_heading: "Best loop found (total score: {value})",
    meta_suffix: " (META)",

    error_prefix: "Error: {message}",

    settings_title: "Settings",
    settings_language: "Language",
    settings_theme: "Theme",
    settings_theme_light: "Light",
    settings_theme_dark: "Dark",
    settings_layout: "Look",
    settings_layout_modern: "New",
    settings_layout_classic: "Classic",
    genealogy_label_grandparents: "Grandparents",
    genealogy_label_parents: "Parents",
    genealogy_label_child: "Child",
    credits_footer: "Code: Claude (Anthropic). Idea and design: IvoryTower.",
  },
};

const LANG_STORAGE_KEY = "uma_tool_lang";
const THEME_STORAGE_KEY = "uma_tool_theme";
const LAYOUT_STORAGE_KEY = "uma_tool_layout";
let currentLang = "en";
let currentTheme = "light";
let layoutMode = "modern";  // "modern" (default, card/ritratti) | "classic" (tabelle di sempre)

function t(key, vars) {
  const dict = I18N[currentLang] || I18N.it;
  let text = dict[key] !== undefined ? dict[key] : (I18N.it[key] !== undefined ? I18N.it[key] : key);
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${name}\\}`, "g"), value);
    }
  }
  return text;
}

// Elenco esplicito dei messaggi noti che arrivano dal server (in italiano):
// ogni voce e' [regex, (match) => testo inglese]. Se un messaggio nuovo non e'
// ancora in elenco, viene mostrato in italiano anche con lingua EN attiva
// (fallback sicuro, non un errore silente: il testo resta sempre leggibile).
const SERVER_MESSAGE_TRANSLATIONS = [
  [/^Un ace non puo' essere genitore di se stesso: '(.+?)' \/ '(.+?)'\.$/,
    m => `An ace cannot be its own parent: '${m[1]}' / '${m[2]}'.`],
  [/^Lo stesso personaggio non puo' essere genitore 1 e 2 dello stesso ace: '(.+?)' \/ '(.+?)'\.$/,
    m => `The same character cannot be both parent 1 and 2 of the same ace: '${m[1]}' / '${m[2]}'.`],
  [/^Il file contiene (\d+) veterani: /,
    m => `The file contains ${m[1]} veterans: for a full inventory use "Import veteran collection from file".`],
  [/^Il codice allenatore deve avere 12 cifre\.$/, () => "The trainer ID must have 12 digits."],
  [/^Nessun veterano prestabile trovato per questo codice allenatore\.$/,
    () => "No borrowable veteran found for this trainer ID."],
  [/^Manca la chiave API di uma\.moe/,
    () => "The uma.moe API key is missing: enter it in Settings (gear at the top)."],
  [/^Chiave API di uma\.moe non valida o revocata\.$/, () => "The uma.moe API key is invalid or revoked."],
  [/^uma\.moe: troppe richieste/, () => "uma.moe: too many requests, try again later."],
  [/^uma\.moe non raggiungibile/, () => "uma.moe is unreachable."],
  [/^Il file non sembra un export di umadump/,
    () => "The file doesn't look like a umadump export (trained_chara_data.json)."],
  [/^Personaggio '(.+?)' non trovato( \(con il filtro Global attivo\))?\.$/,
    m => `Character '${m[1]}' not found${m[2] ? " (with the Global filter active)" : ""}.`],
  [/^'(.+?)' e' ambiguo tra le varianti: (.+?)\. Specifica quale con il nome completo\.$/,
    m => `'${m[1]}' is ambiguous between variants: ${m[2]}. Specify which one using the full name.`],
  [/^Servono esattamente 4 personaggi trovati per l'esplorazione a un salto \(trovati: (\d+)\)\.$/,
    m => `Exactly 4 characters must be found for the one-hop exploration (found: ${m[1]}).`],
  [/^Servono esattamente 4 personaggi trovati per il piano spark \(trovati: (\d+)\)\. Controlla i filtri posseduti\/Global attivi\.$/,
    m => `Exactly 4 characters must be found for the spark plan (found: ${m[1]}). Check the owned/Global filters.`],
  [/^Le chiavi di 'spark_plan' devono essere numeri di ciclo \(1-5\)\.$/,
    () => `'spark_plan' keys must be cycle numbers (1-5).`],
  [/^'character_spark_plan' contiene personaggi non presenti nel gruppo attuale: (.+?)\.$/,
    m => `'character_spark_plan' contains characters not present in the current group: ${m[1]}.`],
  [/^Servono almeno 5 personaggi posseduti \(dopo i filtri attivi\) per cercare un loop\.$/,
    () => `At least 5 owned characters (after active filters) are required to search for a loop.`],
  [/^Puoi includere al massimo 5 personaggi\.$/,
    () => `You can include at most 5 characters.`],
  [/^'(.+?)' non trovato tra i personaggi disponibili \(dopo i filtri Global\/posseduti attivi\)\.$/,
    m => `'${m[1]}' not found among the available characters (after the active Global/owned filters).`],
  [/^Non e' stato possibile trovare un loop completo con questi vincoli \(pool troppo ristretto dopo aver escluso basi duplicate\)\.$/,
    () => `It was not possible to find a complete loop with these constraints (pool too small after excluding duplicate bases).`],
  [/^Massimo (\d+) tipi di aptitude diversi per ciclo \(un ciclo coinvolge solo \d+ personaggi distinti\), ricevuti (\d+)\.$/,
    m => `Maximum ${m[1]} different aptitude types per cycle (a cycle only involves ${m[1]} distinct characters), received ${m[2]}.`],
  [/^Massimo (\d+) stelle totali per ciclo \(6 slot antenato x 3 stelle\), ricevute (\d+)\.$/,
    m => `Maximum ${m[1]} total stars per cycle (6 ancestor slots x 3 stars), received ${m[2]}.`],
  [/^Stelle negative non valide per '(.+?)': (-?\d+)\.$/,
    m => `Invalid negative stars for '${m[1]}': ${m[2]}.`],
  [/^La spark 'firma' di un personaggio riguarda una sola categoria di aptitude \(ricevute (\d+)\)\.$/,
    m => `A character's 'signature' spark covers only one aptitude category (received ${m[1]}).`],
  [/^Le stelle di una spark 'firma' devono essere tra 1 e (\d+) \(ricevute (\d+) per '(.+?)'\)\.$/,
    m => `A signature spark's stars must be between 1 and ${m[1]} (received ${m[2]} for '${m[3]}').`],
  [/^Piano difficilmente sostenibile nella pratica \((\d+) stelle totali su (\d+) aptitude diverse\): probabilmente irrealistico da ottenere facendo grinding con le carte a disposizione\.$/,
    m => `Plan hard to sustain in practice (${m[1]} total stars across ${m[2]} different aptitudes): probably unrealistic to achieve by grinding with the available cards.`],
  [/^Servono esattamente 4 personaggi \(i top-4 trovati\)\.$/,
    () => `Exactly 4 characters are required (the top-4 found).`],
  [/^Numero di ciclo non valido: (\d+) \(atteso 1-5\)\.$/,
    m => `Invalid cycle number: ${m[1]} (expected 1-5).`],
  [/^Troppi personaggi fissi \((\d+)\): il loop ha spazio per al massimo (\d+)\.$/,
    m => `Too many fixed characters (${m[1]}): the loop has room for at most ${m[2]}.`],
  [/^I personaggi fissi includono due varianti dello stesso nome base \(stessa identita' genealogica\) -- non possono coesistere nello stesso loop\.$/,
    () => `The fixed characters include two variants of the same base name (same genealogical identity) — they can't coexist in the same loop.`],
  [/^character_info\.csv assente: filtro Global ignorato\.$/,
    () => `character_info.csv missing: Global filter ignored.`],
];

function translateServerMessage(msg) {
  if (!msg || currentLang === "it") return msg;
  for (const [regex, build] of SERVER_MESSAGE_TRANSLATIONS) {
    const m = msg.match(regex);
    if (m) return build(m);
  }
  return msg;  // messaggio non ancora mappato: fallback in italiano, sempre leggibile
}

function applyStaticTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (key === "sort_ascending") return;  // gestito a parte, dipende dallo stato corrente
    el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    el.title = t(el.dataset.i18nTitle);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  ownedSortDirectionButton.textContent = t(ownedSortDescending ? "sort_descending" : "sort_ascending");
  // bottoni "Confronta (N)": il conteggio resta, cambia solo l'etichetta
  document.querySelectorAll("[data-compare-count]").forEach(b => setCompareButton(b, +b.dataset.compareCount));
  langToggle.applyButtons(currentLang);
}

function setCompareButton(button, count) {
  button.dataset.compareCount = count;
  button.textContent = `${t("btn_veteran_compare_done")} (${count})`;
  button.disabled = count < COMPARE_MIN;
}

let lastRun = null;  // { type: "top4"|"loop", data } -- per ri-renderizzare al cambio lingua/aspetto

function rerenderLastRun() {
  if (!lastRun) return;
  if (lastRun.type === "top4") renderTop4(lastRun.data);
  else if (lastRun.type === "loop") renderLoop(lastRun.data);
  else if (lastRun.type === "rental") renderRentalResult(lastRun.data);
  else if (lastRun.type === "ace") renderAcePlan(lastRun.data);
}

// I tre toggle delle Impostazioni (lingua/tema/aspetto) condividono lo stesso
// schema: valida il valore, applica l'effetto, salva in localStorage (se non
// disponibile non e' bloccante, la scelta semplicemente non sopravvive al
// reload), aggiorna lo stato attivo dei bottoni.
function makeToggleControl(switchEl, buttonSelector, choiceAttr, activeClass, storageKey, validValues, onSet) {
  function applyButtons(current) {
    switchEl.querySelectorAll(buttonSelector).forEach(btn => {
      btn.classList.toggle(activeClass, btn.dataset[choiceAttr] === current);
    });
  }
  function set(value) {
    if (!validValues.includes(value)) return;
    onSet(value);
    try {
      localStorage.setItem(storageKey, value);
    } catch (err) {
      // localStorage non disponibile: non bloccante, la scelta non sopravvive al reload.
    }
    applyButtons(value);
  }
  switchEl.querySelectorAll(buttonSelector).forEach(btn => {
    btn.addEventListener("click", () => set(btn.dataset[choiceAttr]));
  });
  return { set, applyButtons };
}

const langToggle = makeToggleControl(
  langSwitch, ".lang-button", "lang", "lang-button-active", LANG_STORAGE_KEY, ["it", "en"],
  (lang) => {
    currentLang = lang;
    applyStaticTranslations();
    populateMustIncludeSelects();
    buildRentalSparkPanel();
    populateSuggestConditions();
    updateOwnedSummary();
    renderWhiteSets();
    rerenderLastRun();
    if (lastUmamoeKeyState) showUmamoeKeyState(...lastUmamoeKeyState);
  },
);

const themeToggle = makeToggleControl(
  themeSwitch, ".theme-button", "themeChoice", "theme-button-active", THEME_STORAGE_KEY, ["light", "dark"],
  (theme) => {
    currentTheme = theme;
    document.documentElement.dataset.theme = theme;
  },
);
const applyThemeButtons = () => themeToggle.applyButtons(currentTheme);

const layoutToggle = makeToggleControl(
  layoutSwitch, ".layout-button", "layoutChoice", "layout-button-active", LAYOUT_STORAGE_KEY, ["modern", "classic"],
  (mode) => {
    layoutMode = mode;
    document.documentElement.dataset.layout = mode;
    // Top-4/genealogia hanno markup DIVERSO tra i due layout (card vs tabella):
    // ri-renderizza l'ultimo risultato per riflettere subito il cambio. Stessa
    // cosa per i posseduti (griglia ritratti vs lista checkbox).
    rerenderLastRun();
    renderOwnedList();
    // Cambio layout = colonne dell'ace-field di larghezza diversa: ricalcola
    // (vedi lo stesso ragionamento in updateFieldVisibility sopra).
    if (currentMode === "ace") [...aceCharacterSelects, ...aceSlotSelects].forEach(fitSelectFont);
  },
);
const applyLayoutButtons = () => layoutToggle.applyButtons(layoutMode);

// --- Pannello Impostazioni (icona ingranaggio nell'header) -----------------
function openSettingsPanel() {
  settingsPanel.hidden = false;
  settingsToggle.setAttribute("aria-expanded", "true");
}
function closeSettingsPanel() {
  settingsPanel.hidden = true;
  settingsToggle.setAttribute("aria-expanded", "false");
}
settingsToggle.addEventListener("click", () => {
  if (settingsPanel.hidden) openSettingsPanel();
  else closeSettingsPanel();
});
document.addEventListener("click", (event) => {
  if (settingsPanel.hidden) return;
  if (event.target === settingsToggle || settingsToggle.contains(event.target)) return;
  if (settingsPanel.contains(event.target)) return;
  closeSettingsPanel();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !settingsPanel.hidden) closeSettingsPanel();
});

// --- Persistenza tra sessioni (2026-07-30) ---------------------------------
// Filtro Global, modalita' debug, ordinamento/direzione dei posseduti, e la
// selezione dei posseduti stessa: salvati in localStorage (locale al
// browser dell'utente, non un artifact Claude.ai -- questo e' un progetto
// Flask standalone, localStorage funziona normalmente) cosi' da restare
// invariati tra un avvio e l'altro del programma. Un problema con
// localStorage (privacy mode restrittiva, quota, ecc.) non deve MAI
// bloccare l'uso del programma: fallisce in silenzio, si usano i default.
const SETTINGS_STORAGE_KEY = "uma_tool_settings_v1";

function loadPersistedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function savePersistedSettings() {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({
      global_only: globalOnlyCheckbox.checked,
      debug: debugCheckbox.checked,
      owned_sort: ownedSortSelect.value,
      owned_sort_descending: ownedSortDescending,
      owned: Array.from(ownedSelection),
    }));
  } catch (err) {
    // localStorage non disponibile: non bloccante, si continua senza persistenza.
  }
}

// Legge una scelta validata da localStorage, o il fallback se assente/non
// disponibile (privacy mode restrittiva, quota, ecc. -- mai bloccante).
function restoreChoice(storageKey, validValues, fallback) {
  try {
    const stored = localStorage.getItem(storageKey);
    if (validValues.includes(stored)) return stored;
  } catch (err) {
    // localStorage non disponibile: si resta sul default.
  }
  return typeof fallback === "function" ? fallback() : fallback;
}

currentLang = restoreChoice(LANG_STORAGE_KEY, ["it", "en"], currentLang);

currentTheme = restoreChoice(THEME_STORAGE_KEY, ["light", "dark"], () =>
  // primo avvio, nessuna preferenza salvata: segue il tema di sistema
  (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light"
);
document.documentElement.dataset.theme = currentTheme;

layoutMode = restoreChoice(LAYOUT_STORAGE_KEY, ["modern", "classic"], layoutMode);
document.documentElement.dataset.layout = layoutMode;
applyThemeButtons();
applyLayoutButtons();

const persistedSettings = loadPersistedSettings();
if (persistedSettings) {
  if (typeof persistedSettings.global_only === "boolean") {
    globalOnlyCheckbox.checked = persistedSettings.global_only;
  }
  if (typeof persistedSettings.debug === "boolean") {
    debugCheckbox.checked = persistedSettings.debug;
  }
  if (persistedSettings.owned_sort) {
    ownedSortSelect.value = persistedSettings.owned_sort;
  }
  if (typeof persistedSettings.owned_sort_descending === "boolean") {
    ownedSortDescending = persistedSettings.owned_sort_descending;
  }
  if (Array.isArray(persistedSettings.owned)) {
    ownedSelection = new Set(persistedSettings.owned);
  }
}

applyStaticTranslations();

// --- Nomi dei personaggi: formattati lato server (display_names.py) ---
// {id: [nome mostrato, nome base]}. Usati SOLO per il testo mostrato e per
// riconoscere varianti della stessa umamusume; gli ID grezzi restano invariati.
function characterNameEntry(id) {
  characterNameEntry.map ||= JSON.parse(document.getElementById("character-names").textContent);
  return characterNameEntry.map[id];
}
function baseCharacter(id) { return characterNameEntry(id)?.[1] ?? id; }
function formatCharacterName(id) { return characterNameEntry(id)?.[0] ?? id; }

// Le <select> dei blocchi "Pianifica ace" sono strette (colonna fissa a
// 220px, condivisa fra genitore/nonno: ~100px a testa nella griglia 2
// colonne), quindi il nome scelto puo' non starci ed essere tagliato dal
// browser senza nessun avviso. Si riduce il font-size finche' il testo
// attualmente selezionato non ci sta piu' nella larghezza disponibile
// (misurata con canvas, stesso font della select), fino a una soglia
// leggibile; oltre quella soglia (nomi molto lunghi in colonna strettissima,
// nessun font ragionevole ci basterebbe) resta il fallback nativo -- title
// per il nome intero al passaggio del mouse, ellipsis invece del taglio
// a meta' parola (vedi regola CSS abbinata su .ace-slot-select).
const ACE_SELECT_BASE_FONT_PX = 15.2; // = var(--fs-base) = 0.95rem
const ACE_SELECT_MIN_FONT_PX = 10;
function fitSelectFont(select) {
  const style = getComputedStyle(select);
  const available = select.clientWidth
    - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    - 18; // spazio riservato alla freccia nativa della select
  const text = select.options[select.selectedIndex]?.textContent || "";
  select.title = text;
  if (!text || available <= 0) return;
  const canvas = fitSelectFont._canvas || (fitSelectFont._canvas = document.createElement("canvas"));
  const ctx = canvas.getContext("2d");
  let size = ACE_SELECT_BASE_FONT_PX;
  while (true) {
    ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    if (ctx.measureText(text).width <= available || size <= ACE_SELECT_MIN_FONT_PX) break;
    size -= 0.5;
  }
  select.style.fontSize = Math.max(size, ACE_SELECT_MIN_FONT_PX) + "px";
}

// --- Ritratti personaggio (layout moderno, vedi /api/portrait in app.py) ---
// Riusati da card Top-4 e alberi genealogici. Fallback sempre presente sotto
// l'<img> (cerchio con iniziali): se il ritratto non e' disponibile (rete
// assente, personaggio non trovato su Gametora -> 404) si nasconde solo
// l'<img>, il fallback resta visibile -- mai un'icona di immagine rotta.
function characterInitials(character) {
  const words = formatCharacterName(character).replace(/[()]/g, "").split(" ").filter(Boolean);
  return words.slice(0, 2).map(w => w[0].toUpperCase()).join("");
}

// cardId (facoltativo): costume esatto di un veterano. Se la sua miniatura
// non si carica, si ripiega sul ritratto base del personaggio.
function buildPortraitWrap(character, cardId) {
  const wrap = document.createElement("div");
  wrap.className = "portrait-wrap";
  const fallback = document.createElement("span");
  fallback.className = "portrait-fallback";
  fallback.setAttribute("aria-hidden", "true");
  fallback.textContent = characterInitials(character);
  wrap.appendChild(fallback);
  const img = document.createElement("img");
  img.className = "portrait-img";
  const baseSrc = `/api/portrait/${encodeURIComponent(character)}`;
  img.src = cardId ? `/api/portrait/card/${cardId}` : baseSrc;
  img.alt = "";
  img.loading = "lazy";
  img.addEventListener("error", () => {
    if (cardId && !img.src.endsWith(baseSrc)) img.src = baseSrc;
    else img.style.display = "none";
  });
  wrap.appendChild(img);
  return wrap;
}

function updateFieldVisibility() {
  // "" (non "block") per mostrare: rimuove lo style inline e lascia vincere
  // il display:flex di .control-card in style.css -- un inline style
  // "block" avrebbe priorita' sulla classe e romperebbe l'impilamento
  // verticale label/select dei campi con piu' coppie (es. #rental-field).
  const mode = currentMode;
  characterField.style.display = mode === "top4" ? "" : "none";
  loopField.style.display = mode === "loop" ? "" : "none";
  rentalField.style.display = mode === "rental" ? "" : "none";
  aceField.style.display = mode === "ace" ? "" : "none";
  veteransField.style.display = mode === "veterans" ? "" : "none";
  document.body.dataset.mode = mode;  // CSS: .hide-in-veterans
  if (mode === "veterans") enterVeteransMode();
  applyModeTabButtons();
  // Mentre #ace-field era display:none le sue select avevano clientWidth 0,
  // quindi fitSelectFont (chiamata al popolamento) non poteva calcolare
  // niente -- va rifatta ora che tornano visibili e misurabili.
  if (mode === "ace") [...aceCharacterSelects, ...aceSlotSelects].forEach(fitSelectFont);
  if (mode === "loop") mustIncludeSelects.forEach(fitSelectFont);
  if (mode === "rental") rentalFixedSelects.forEach(fitSelectFont);
}

function setMode(mode) {
  currentMode = mode;
  updateFieldVisibility();
}

// Tab della modalita' d'uso: specchiano currentMode (non persistito).
function applyModeTabButtons() {
  modeTabs.querySelectorAll(".mode-tab-button").forEach(btn => {
    btn.classList.toggle("mode-tab-active", btn.dataset.modeChoice === currentMode);
  });
}
modeTabs.querySelectorAll(".mode-tab-button").forEach(btn => {
  btn.addEventListener("click", () => {
    if (btn.dataset.modeChoice !== currentMode) setMode(btn.dataset.modeChoice);
  });
});
updateFieldVisibility();

// Tab del vincolo di calendario: stesso schema dei tab di modalita' (stessa
// classe .mode-tab-button/-active); currentCalendar si legge solo al bisogno.
function applyCalendarTabButtons() {
  calendarTabs.querySelectorAll(".mode-tab-button").forEach(btn => {
    btn.classList.toggle("mode-tab-active", btn.dataset.calendarChoice === currentCalendar);
  });
}
calendarTabs.querySelectorAll(".mode-tab-button").forEach(btn => {
  btn.addEventListener("click", () => {
    currentCalendar = btn.dataset.calendarChoice;
    applyCalendarTabButtons();
  });
});
applyCalendarTabButtons();

function populateMinAptitudeSelects() {
  const defaultsEl = document.getElementById("min-aptitude-default");
  const defaults = defaultsEl ? JSON.parse(defaultsEl.textContent) : {};
  minAptitudeSelects.forEach(select => {
    select.innerHTML = "";
    GRADE_ORDER.forEach(grade => {
      const opt = document.createElement("option");
      opt.value = grade;
      opt.textContent = grade;
      select.appendChild(opt);
    });
    select.value = defaults[select.dataset.category] || "C";
  });
}

function getMinAptitude() {
  const result = {};
  minAptitudeSelects.forEach(select => { result[select.dataset.category] = select.value; });
  return result;
}

// Multiplo di 5 piu' vicino, limitato a [10, 110] (stessa regola di
// config.normalize_independent_training_threshold).
function getIndependentTrainingThreshold() {
  const value = Number(independentTrainingThresholdInput.value);
  if (independentTrainingThresholdInput.value === "" || !Number.isFinite(value)) return 70;
  return Math.max(10, Math.min(110, Math.round(value / 5) * 5));
}
// Il campo mostra subito il valore corretto quando l'utente esce dal campo.
independentTrainingThresholdInput.addEventListener("change", () => {
  independentTrainingThresholdInput.value = getIndependentTrainingThreshold();
});

function renderMinAptitudeTable() {
  if (!infoAptitudeTable) return;
  const values = getMinAptitude();
  infoAptitudeTable.innerHTML = Object.entries(values)
    .map(([key, grade]) => `<tr><td>${key.charAt(0).toUpperCase()}${key.slice(1)}</td><td><strong>${grade}</strong></td></tr>`)
    .join("");
}

// Nome base per il filtro "solo Global" -- riusato ovunque un personaggio
// possa essere scelto, VETERANI COMPRESI (bug segnalato dall'utente,
// 2026-08-14: un veterano creato con un personaggio non-Global mentre il
// filtro era attivo su ALTRI menu restava comunque selezionabile per il
// veterano stesso, ma poi lo slot ace corrispondente -- gia' filtrato --
// non aveva quell'opzione: il <select> risultava vuoto invece di mostrare
// il personaggio importato).
function characterPassesGlobalFilter(character) {
  if (!globalOnlyCheckbox.checked) return true;
  const info = allCharactersData.find(c => c.character === character);
  return !!(info && info.global_release_date);
}

function globalFilteredCharacterNames() {
  return allCharactersData
    .filter(c => characterPassesGlobalFilter(c.character))
    .map(c => c.character)
    .sort((a, b) => a.localeCompare(b));
}

// Posseduti (con il filtro Global); nessun posseduto = tutti, come lato server
// (app.restrict_to_owned).
function ownedFilteredCharacterNames() {
  const names = globalFilteredCharacterNames();
  return ownedSelection.size ? names.filter(n => ownedSelection.has(n)) : names;
}

// I menu che il server accetta SOLO con personaggi posseduti (2026-11-22):
// i 5 "da includere" del loop e i 3 "gia' scelti" del rental. Gli altri
// (Top-4, genitore in prestito e nonni, ace) restano sull'elenco completo.
// Un personaggio scelto che non e' piu' posseduto viene tolto, con una nota.
function populateOwnedOnlySelects() {
  const names = ownedFilteredCharacterNames();
  [[mustIncludeSelects, ".must-include-selects"], [rentalFixedSelects, ".rental-fixed-selects"]]
    .forEach(([selects, containerSelector]) => {
      let removed = 0;
      selects.forEach(select => {
        const current = select.value;
        select.innerHTML = `<option value="">${t("opt_none")}</option>`;
        names.forEach(name => {
          const opt = document.createElement("option");
          opt.value = name;
          opt.textContent = formatCharacterName(name);
          select.appendChild(opt);
        });
        if (current && !names.includes(current)) removed++;
        select.value = names.includes(current) ? current : "";
        fitSelectFont(select);
      });
      const container = document.querySelector(containerSelector);
      let note = container.nextElementSibling;
      if (!note || !note.classList.contains("owned-only-note")) {
        note = document.createElement("p");
        note.className = "warning owned-only-note";
        note.setAttribute("role", "status");
        container.after(note);
      }
      note.textContent = removed ? t("owned_only_removed", { count: removed }) : "";
      note.hidden = !removed;
    });
}

// Ogni cambio della selezione dei posseduti: salva e riallinea i menu sopra.
function ownedSelectionChanged() {
  updateOwnedSummary();
  savePersistedSettings();
  populateOwnedOnlySelects();
}

// Un veterano e' selezionabile per l'import solo se TUTTI i personaggi che
// porta con se' (se stesso + i suoi genitori noti, che diventerebbero nonni)
// passano il filtro -- altrimenti l'import cadrebbe nello stesso bug per lo
// slot nonno anche quando il veterano stesso e' Global.
function veteranPassesGlobalFilter(veteran) {
  const characters = [veteran.character, veteran.parent1 && veteran.parent1.character,
    veteran.parent2 && veteran.parent2.character].filter(Boolean);
  return characters.every(characterPassesGlobalFilter);
}

function populateMustIncludeSelects() {
  const sortedNames = globalFilteredCharacterNames();

  const fillWithNone = select => {
    const current = select.value;
    select.innerHTML = `<option value="">${t("opt_none")}</option>`;
    sortedNames.forEach(name => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = formatCharacterName(name);
      select.appendChild(opt);
    });
    select.value = current;
    if (select.selectedIndex < 0) select.value = "";  // 'current' sparito (filtro Global): "nessuno"
  };

  populateOwnedOnlySelects();
  fillWithNone(rentalGpASelect);
  fillWithNone(rentalGpBSelect);

  // anchor: "(automatico)" (valore vuoto, default) o un personaggio, stesso universo degli altri
  const currentAnchor = rentalAnchorSelect.value;
  rentalAnchorSelect.innerHTML = `<option value="">${t("opt_auto")}</option>`;
  sortedNames.forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = formatCharacterName(name);
    rentalAnchorSelect.appendChild(opt);
  });
  rentalAnchorSelect.value = sortedNames.includes(currentAnchor) ? currentAnchor : "";
  updateRentalAutoState();

  // Ace: il primo e' obbligatorio (stesso schema dell'anchor sopra), gli
  // altri due opzionali. Gli slot genitore/nonno sono TUTTI opzionali, ma
  // con "(automatico)" invece di "-- nessuno --": un valore vuoto significa
  // "lascialo suggerire", non "nessuno" in senso assoluto (vedi ace_planner.py).
  const [ace1Select, ace2Select, ace3Select] = aceCharacterSelects;
  fillWithNone(ace2Select);
  fillWithNone(ace3Select);
  const currentAce1 = ace1Select.value;
  ace1Select.innerHTML = "";
  sortedNames.forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = formatCharacterName(name);
    ace1Select.appendChild(opt);
  });
  ace1Select.value = sortedNames.includes(currentAce1) ? currentAce1 : (sortedNames[0] || "");

  aceSlotSelects.forEach(select => {
    const current = select.value;
    select.innerHTML = `<option value="">${t("opt_auto")}</option>`;
    sortedNames.forEach(name => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = formatCharacterName(name);
      select.appendChild(opt);
    });
    select.value = current;
    if (select.selectedIndex < 0) select.value = "";  // 'current' sparito: "automatico"
  });

  [...aceCharacterSelects, ...aceSlotSelects].forEach(fitSelectFont);
  scheduleAceRender();
}

function renderCharacterSelect() {
  const globalOnly = globalOnlyCheckbox.checked;
  const current = characterSelect.value;
  const baseNames = [...new Set(
    allCharactersData
      .filter(c => !globalOnly || !!c.global_release_date)
      .map(c => c.base)
  )].sort((a, b) => a.localeCompare(b));

  characterSelect.innerHTML = "";
  baseNames.forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = formatCharacterName(name);
    characterSelect.appendChild(opt);
  });
  characterSelect.value = current;
  // 'current' non piu' disponibile (filtro Global): il primo, mai un menu vuoto
  if (characterSelect.selectedIndex < 0) characterSelect.selectedIndex = 0;
  buildAptitudeOverridePanel();
}

function getMustInclude() {
  return mustIncludeSelects.map(s => s.value).filter(v => v);
}

function getRentalFixedMembers() {
  return rentalFixedSelects.map(s => s.value).filter(v => v);
}

// Costruisce il payload di /api/ace_plan dai controlli #ace-field: aces (1-3
// personaggi) e slots (dict[ace] -> dict[ruolo] -> personaggio o null, vedi
// ace_planner.plan_ace_group). Gli slot si riferiscono all'INDICE del blocco
// (1/2/3), tradotto qui nel personaggio effettivo scelto in quella posizione.
function getAcePayload() {
  const [ace1, ace2, ace3] = aceCharacterSelects.map(s => s.value);
  const indexToCharacter = { 1: ace1 || null, 2: ace2 || null, 3: ace3 || null };
  const aces = [ace1, ace2, ace3].filter(v => v);

  const slots = {};
  aces.forEach(ace => { slots[ace] = {}; });
  // Solo i genitori si scelgono; i nonni partono solo da un veterano importato
  // (<ruolo>_veteran: nonni fissi, un nonno ignoto non viene suggerito).
  aceSlotSelects.forEach(select => {
    const { aceIndex, role } = select.dataset;
    const character = indexToCharacter[Number(aceIndex)];
    if (!character || !slots[character]) return;
    slots[character][role] = select.value || null;
    if (!select.value || !getSlotData(aceIndex, role).veteran) return;
    slots[character][`${role}_veteran`] = getSlotData(aceIndex, role).veteran_id || true;
    BRANCH_GP_ROLES[role].forEach(gp => { slots[character][gp] = getSlotData(aceIndex, gp).character || null; });
  });

  return { aces, slots };
}

function visibleItems() {
  const globalOnly = globalOnlyCheckbox.checked;
  const sortMode = ownedSortSelect.value;

  let items = allCharactersData;
  if (globalOnly) {
    items = items.filter(c => !!c.global_release_date);
  }

  if (sortMode === "alpha") {
    items = [...items].sort((a, b) => a.character.localeCompare(b.character));
  } else {
    // ordine di rilascio: chi ha una data va per data crescente, chi non
    // ce l'ha va dopo, in ordine alfabetico tra loro (rilevante solo quando
    // global-only e' spento, perche' altrimenti tutti hanno una data).
    const withDate = items.filter(c => !!c.global_release_date)
      .sort((a, b) => a.global_release_date.localeCompare(b.global_release_date));
    const withoutDate = items.filter(c => !c.global_release_date)
      .sort((a, b) => a.character.localeCompare(b.character));
    items = [...withDate, ...withoutDate];
  }

  if (ownedSortDescending) {
    items = [...items].reverse();
  }
  return items;
}

function renderOwnedList() {
  if (layoutMode === "classic") renderOwnedListClassic();
  else renderOwnedListModern();
  updateOwnedSummary();
}

// Riassunto nell'intestazione ripiegabile dei posseduti: conta la selezione
// intera (anche i nascosti dal filtro Global), cioe' quello che va al calcolo.
function updateOwnedSummary() {
  const n = ownedSelection.size;
  document.getElementById("owned-summary").textContent =
    n ? t("owned_summary_count", { count: n }) : t("owned_summary_none");
}

// Apri/chiudi dei posseduti, ricordato tra un avvio e l'altro (aperti di default).
const OWNED_COLLAPSED_KEY = "uma_tool_owned_collapsed";
const ownedToggle = document.getElementById("owned-toggle");
const ownedBody = document.getElementById("owned-body");
function setOwnedCollapsed(collapsed) {
  ownedBody.hidden = collapsed;
  ownedToggle.setAttribute("aria-expanded", String(!collapsed));
}
try { setOwnedCollapsed(localStorage.getItem(OWNED_COLLAPSED_KEY) === "1"); } catch (err) { /* default: aperti */ }
ownedToggle.addEventListener("click", () => {
  const collapsed = !ownedBody.hidden;
  setOwnedCollapsed(collapsed);
  try { localStorage.setItem(OWNED_COLLAPSED_KEY, collapsed ? "1" : "0"); } catch (err) { /* non bloccante */ }
});

function renderOwnedListClassic() {
  const items = visibleItems();
  ownedList.innerHTML = "";
  items.forEach(c => {
    const id = `owned-cb-${c.character}`;
    const wrapper = document.createElement("label");
    wrapper.setAttribute("for", id);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = id;
    checkbox.value = c.character;
    checkbox.checked = ownedSelection.has(c.character);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) ownedSelection.add(c.character);
      else ownedSelection.delete(c.character);
      ownedSelectionChanged();
    });

    wrapper.appendChild(checkbox);
    wrapper.appendChild(document.createTextNode(
      c.global_release_date
        ? `${formatCharacterName(c.character)} (${c.global_release_date})`
        : formatCharacterName(c.character)
    ));
    ownedList.appendChild(wrapper);
  });
}

// Griglia di ritratti selezionabili (layout moderno) -- riusa buildPortraitWrap
// (stesso ritratto/fallback delle card Top-4 e degli alberi genealogici, vedi
// sopra) invece di una lista testuale a checkbox. Ogni chip resta una <label>
// con la checkbox reale nascosta dentro (per submit/stato nativi), cliccabile
// per intero; lo stato selezionato e' riflesso da una classe sul chip stesso.
function renderOwnedListModern() {
  const items = visibleItems();
  ownedList.innerHTML = "";
  items.forEach(c => {
    const id = `owned-cb-${c.character}`;
    const selected = ownedSelection.has(c.character);

    const chip = document.createElement("label");
    chip.className = "owned-chip" + (selected ? " owned-chip-selected" : "");
    chip.setAttribute("for", id);
    chip.title = c.global_release_date
      ? `${formatCharacterName(c.character)} (${c.global_release_date})`
      : formatCharacterName(c.character);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = id;
    checkbox.value = c.character;
    checkbox.hidden = true;
    checkbox.checked = selected;
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) ownedSelection.add(c.character);
      else ownedSelection.delete(c.character);
      chip.classList.toggle("owned-chip-selected", checkbox.checked);
      ownedSelectionChanged();
    });

    const portrait = buildPortraitWrap(c.character);
    portrait.classList.add("owned-chip-portrait");

    const name = document.createElement("span");
    name.className = "owned-chip-name";
    name.textContent = formatCharacterName(c.character);

    chip.appendChild(checkbox);
    chip.appendChild(portrait);
    chip.appendChild(name);
    ownedList.appendChild(chip);
  });
}

function selectAllOwned() {
  // come se l'utente spuntasse ogni checkbox attualmente visibile
  visibleItems().forEach(c => ownedSelection.add(c.character));
  renderOwnedList();
  ownedSelectionChanged();
}

function selectNoneOwned() {
  // come se l'utente togliesse la spunta da ogni checkbox attualmente visibile
  visibleItems().forEach(c => ownedSelection.delete(c.character));
  renderOwnedList();
  ownedSelectionChanged();
}

selectAllButton.addEventListener("click", selectAllOwned);
selectNoneButton.addEventListener("click", selectNoneOwned);

gametoraExportButton.addEventListener("click", handleGametoraExportClick);
gametoraRestoreButton.addEventListener("click", restoreGametoraCollection);
gametoraImportButton.addEventListener("click", () => gametoraImportFileInput.click());
gametoraImportFileInput.addEventListener("change", () => {
  const file = gametoraImportFileInput.files[0];
  if (file) handleGametoraImportFile(file);
  gametoraImportFileInput.value = "";  // permette di reimportare lo stesso file una seconda volta
});

globalOnlyCheckbox.addEventListener("change", () => {
  renderOwnedList();
  populateMustIncludeSelects();
  renderCharacterSelect();
  buildRentalSparkPanel();
  savePersistedSettings();
});
debugCheckbox.addEventListener("change", savePersistedSettings);
ownedSortSelect.addEventListener("change", () => {
  renderOwnedList();
  savePersistedSettings();
});
ownedSortDirectionButton.addEventListener("click", () => {
  ownedSortDescending = !ownedSortDescending;
  ownedSortDirectionButton.textContent = t(ownedSortDescending ? "sort_descending" : "sort_ascending");
  renderOwnedList();
  savePersistedSettings();
});

async function loadCharacters() {
  const resp = await fetch("/api/characters");
  const data = await resp.json();
  allCharactersData = data.characters;
  renderOwnedList();
  populateMustIncludeSelects();
  renderCharacterSelect();
  buildRentalSparkPanel();
  await initAceSlotAuxiliaryUI();
}
const charactersLoadedPromise = loadCharacters();  // await-abile dal ripristino di un salvataggio (vedi restoreFromSave)

function getOwnedSelection() {
  return Array.from(ownedSelection);
}

function renderWarning(warning) {
  if (!warning) return "";
  return `<p class="warning">⚠ ${translateServerMessage(warning)}</p>`;
}

// Scaffold condiviso dalle liste nascondibili (<details><summary>+tabella):
// top-10, top-10 col dettaglio, formule Overall Affinity, gare del primo
// ciclo -- stessa struttura, cambiano solo intestazioni/righe.
function makeCollapsibleSection(title, container = results) {
  const details = document.createElement("details");
  details.className = "collapsible-list";
  const summary = document.createElement("summary");
  summary.textContent = title;
  details.appendChild(summary);
  container.appendChild(details);
  return details;
}

function appendTable(details, headers, rows, className) {
  const table = document.createElement("table");
  if (className) table.className = className;
  table.innerHTML = `<thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody></tbody>`;
  const tbody = table.querySelector("tbody");
  rows.forEach(cells => {
    const tr = document.createElement("tr");
    tr.innerHTML = cells.map(c => `<td>${c}</td>`).join("");
    tbody.appendChild(tr);
  });
  details.appendChild(table);
  return table;
}

function renderTop10List(title, items, container = results) {
  const details = makeCollapsibleSection(title, container);
  appendTable(
    details, [t("table_header_character"), t("table_header_value")],
    items.map(row => [formatCharacterName(row.character), `<strong>${row.value}</strong>`]),
  );
}

// Modalita' debug: formula dell'Overall Affinity (vedi cycle_analysis.py,
// docstring del modulo) + valori EFFETTIVI di ogni termine per ciascuno dei
// 5 cicli, in tabella -- una sola sezione nascondibile con un click (come
// le altre liste debug), con una sotto-tabella per ciclo. Riusa
// cycle.overall_breakdown (server-side, cycle_analysis.build_cycle_details):
// stessi termini che sommati danno cycle.overall_affinity, ciascuno UNA
// sola volta (a differenza di cycle.breakdown, usato per i tooltip
// dell'Individual Affinity, dove alcuni termini compaiono due volte).
function renderOverallAffinityFormulas(cycles, container = results) {
  const details = makeCollapsibleSection(t("overall_formula_title"), container);

  const formula = document.createElement("p");
  formula.className = "spark-intro";
  formula.textContent = t("overall_formula_text");
  details.appendChild(formula);

  cycles.forEach((c, i) => {
    const heading = document.createElement("div");
    heading.className = "spark-cycle-title";
    heading.textContent = t("overall_formula_cycle_heading", { n: i + 1, name: formatCharacterName(c.child) });
    details.appendChild(heading);

    const rows = c.overall_breakdown.map(([label, value]) => [label, value]);
    rows.push([`<strong>${t("overall_formula_total_label")}</strong>`, `<strong>${c.overall_affinity}</strong>`]);
    appendTable(details, [t("table_header_term"), t("table_header_value")], rows);
  });
}

function renderTop10TotalList(title, items, container = results) {
  const details = makeCollapsibleSection(title, container);
  appendTable(
    details, [t("table_header_character"), t("th_base"), t("th_race"), t("table_header_value")],
    items.map(row => [formatCharacterName(row.character), row.base, row.race, `<strong>${row.value}</strong>`]),
  );
}

// Le label del breakdown arrivano dal server in notazione a formula (es.
// "bAff(child,p1,gp1a)", "Bonus(p1,p2)") -- utile per il debug (vedi
// renderOverallAffinityFormulas, che la mostra cosi' apposta) ma opaca nel
// tooltip al hover sui personaggi: qui viene tradotta in etichette leggibili
// (nomi formattati, "bAff" -> affinita' di base, "Bonus" -> bonus da gare).
function humanizeBreakdownLabel(label) {
  let m = label.match(/^bAff\(([^,]+),([^,]+),([^)]+)\)$/);
  if (m) return `${t("breakdown_base_affinity")}: ${formatCharacterName(m[1])} – ${formatCharacterName(m[2])} – ${formatCharacterName(m[3])}`;
  m = label.match(/^bAff\(([^,]+),([^)]+)\)$/);
  if (m) return `${t("breakdown_base_affinity")}: ${formatCharacterName(m[1])} – ${formatCharacterName(m[2])}`;
  m = label.match(/^Bonus\(([^,]+),([^)]+)\)$/);
  if (m) return `${t("breakdown_race_bonus")}: ${formatCharacterName(m[1])} – ${formatCharacterName(m[2])}`;
  return label;
}

function formatBreakdownTooltip(terms) {
  // "label: valore" uno per riga, per il title (tooltip nativo al hover)
  return terms.map(([label, value]) => `${humanizeBreakdownLabel(label)} = ${value}`).join("\n");
}

function characterWithAffinity(name, value, breakdownTerms) {
  if (name == null) return `<span class="affinity-unknown">${t("unknown_ancestor")}</span>`;
  const tooltip = formatBreakdownTooltip(breakdownTerms);
  return `${formatCharacterName(name)} (<span class="affinity-value" title="${tooltip}">${value}</span>${buildInspirationPopover(value)})`;
}

function renderFirstCycleRaces(firstCycleRaces, container = results) {
  const details = makeCollapsibleSection(t("first_cycle_races_title"), container);
  appendTable(
    details, [t("table_header_pair"), t("table_header_shared_races")],
    firstCycleRaces.map(row => [row.label, row.races.length ? row.races.join(", ") : t("races_none")]),
    "shared-races-table",
  );
}

// --- v3: Piano spark (Aptitude Inheritance / "pink spark") ----------------
// Disponibile SOLO dentro il pannello "Esplorazione a un salto" (serve gia'
// il gruppo di 5 trovato). Modalita' A: stelle totali per categoria, per
// ciclo -- max 4 categorie e 18 stelle per ciclo (vedi
// aptitude_inheritance.py). Il server valida i limiti hard; qui si mostra
// solo un riepilogo informativo (non bloccante) mentre si compila.

// Le categorie di aptitude (Turf/Dirt/Sprint/...) sono termini di gioco
// identici in IT ed EN nel client Global -- non tradotte.
const SPARK_CATEGORY_OPTIONS = [
  { value: "turf", label: "Turf" }, { value: "dirt", label: "Dirt" },
  { value: "sprint", label: "Sprint" }, { value: "mile", label: "Mile" },
  { value: "medium", label: "Medium" }, { value: "long", label: "Long" },
  { value: "front", label: "Front" }, { value: "pace", label: "Pace" },
  { value: "late", label: "Late" }, { value: "end", label: "End" },
];
const SPARK_MAX_CATEGORIES_PER_CYCLE = 4;
const SPARK_MAX_STARS_PER_CYCLE = 18;
const SPARK_WARNING_STARS = 11;
const SPARK_WARNING_CATEGORIES = 3;

// Porting puro di aptitude_inheritance.py (stessa tabella soglie, stesso
// cap ad "A"), usato SOLO per l'anteprima live lato client -- il calcolo
// autoritativo resta sempre quello del server in /api/pink_spark.
const GRADE_ORDER = ["S", "A", "B", "C", "D", "E", "F", "G"];
const GRADE_RANK = Object.fromEntries(GRADE_ORDER.map((g, i) => [g, i]));

populateMinAptitudeSelects();
renderMinAptitudeTable();
minAptitudeSelects.forEach(select => select.addEventListener("change", renderMinAptitudeTable));

const APTITUDE_CATEGORIES = ["turf", "dirt", "sprint", "mile", "medium", "long"];

// Override temporaneo (mai persistito, mai incluso in salvataggio/ripristino
// JSON) delle aptitude del SOLO personaggio selezionato in Top-4 -- diverso
// dal piano pink spark v3 (per posizione nel ciclo, sull'intero loop): qui
// riguarda un singolo personaggio, editabile solo in meglio e mai oltre 'A'
// (stesso tetto del piano spark).
//
// Un nome base puo' avere piu' varianti (es. Oguri Cap): SOLO UNA alla
// volta va davvero eseguita (mai entrambe, mai una scelta arbitraria e
// silenziosa dal server) -- se le varianti disponibili (dopo il filtro
// Global, se attivo) hanno aptitude DIVERSE in almeno una delle 6 mostrate
// (quelle che contano per le gare, non lo stile di corsa), si mostra un
// selettore esplicito e l'utente scegie quale usare; altrimenti (una sola
// variante disponibile, o piu' varianti ma aptitude-equivalenti per le
// gare) si usa senza chiedere nulla. getResolvedCharacter() e' la fonte di
// verita' su QUALE id esatto verra' davvero inviato al server.
function selectedVariantsForBase(baseName) {
  const globalOnly = globalOnlyCheckbox.checked;
  return allCharactersData
    .filter(c => c.base === baseName && (!globalOnly || !!c.global_release_date))
    .sort((a, b) => a.character.localeCompare(b.character));
}

function raceAptitudesDiffer(variants) {
  if (variants.length < 2) return false;
  const first = variants[0].aptitudes || {};
  return variants.some(v => {
    const apt = v.aptitudes || {};
    return APTITUDE_CATEGORIES.some(cat => apt[cat] !== first[cat]);
  });
}

function getResolvedCharacter() {
  const variantSelect = document.getElementById("character-variant-select");
  if (variantSelect) return variantSelect.value;
  const variants = selectedVariantsForBase(characterSelect.value);
  return variants.length ? variants[0].character : characterSelect.value;
}

function buildAptitudeBlock(variant) {
  const block = document.createElement("div");
  block.className = "aptitude-override-block";
  block.dataset.character = variant.character;

  const grid = document.createElement("div");
  grid.className = "aptitude-override-grid";
  APTITUDE_CATEGORIES.forEach(category => {
    const baseGrade = (variant.aptitudes || {})[category];
    if (!baseGrade) return;
    const row = document.createElement("div");
    row.className = "aptitude-override-row";
    const label = document.createElement("span");
    label.textContent = t(`label_apt_${category}`);
    row.appendChild(label);

    if (GRADE_RANK[baseGrade] <= GRADE_RANK["A"]) {
      // gia' 'A' (o 'S'): nessun margine di miglioramento, testo statico.
      const value = document.createElement("span");
      value.className = "aptitude-override-static";
      value.textContent = baseGrade;
      row.appendChild(value);
    } else {
      const select = document.createElement("select");
      select.className = "aptitude-override-select";
      select.dataset.category = category;
      select.dataset.baseGrade = baseGrade;
      for (let i = GRADE_RANK[baseGrade]; i >= GRADE_RANK["A"]; i--) {
        const opt = document.createElement("option");
        opt.value = GRADE_ORDER[i];
        opt.textContent = GRADE_ORDER[i];
        select.appendChild(opt);
      }
      select.value = baseGrade;
      row.appendChild(select);
    }
    grid.appendChild(row);
  });
  block.appendChild(grid);
  return block;
}

// Ricostruisce SOLO il blocco aptitude (non il selettore variante) in base
// al personaggio attualmente risolto -- cosi' cambiare la variante nel
// selettore non lo ricostruisce da capo (che ne resetterebbe il valore
// appena scelto al default, bug preso durante il testing).
function refreshAptitudeBlockForVariant(container, variants) {
  const existing = container.querySelector(".aptitude-override-block");
  if (existing) existing.remove();
  const resolvedCharacter = getResolvedCharacter();
  const variant = variants.find(v => v.character === resolvedCharacter) || variants[0];
  container.appendChild(buildAptitudeBlock(variant));
}

function buildAptitudeOverridePanel() {
  const container = document.getElementById("aptitude-override-panel");
  if (!container) return;
  container.innerHTML = "";
  const selectedBase = characterSelect.value;
  if (!selectedBase) return;

  const variants = selectedVariantsForBase(selectedBase);
  if (!variants.length) return;  // tutte le varianti escluse dal filtro Global

  if (raceAptitudesDiffer(variants)) {
    const pickerRow = document.createElement("div");
    pickerRow.className = "character-variant-row";
    const label = document.createElement("label");
    label.setAttribute("for", "character-variant-select");
    label.textContent = t("label_character_variant");
    pickerRow.appendChild(label);
    const select = document.createElement("select");
    select.id = "character-variant-select";
    variants.forEach(v => {
      const opt = document.createElement("option");
      opt.value = v.character;
      opt.textContent = formatCharacterName(v.character);
      select.appendChild(opt);
    });
    select.addEventListener("change", () => refreshAptitudeBlockForVariant(container, variants));
    pickerRow.appendChild(select);
    container.appendChild(pickerRow);
  }

  refreshAptitudeBlockForVariant(container, variants);
}

function getAptitudeOverride() {
  const override = {};
  document.querySelectorAll("#aptitude-override-panel .aptitude-override-block").forEach(block => {
    const changes = {};
    block.querySelectorAll(".aptitude-override-select").forEach(select => {
      if (select.value !== select.dataset.baseGrade) changes[select.dataset.category] = select.value;
    });
    if (Object.keys(changes).length) override[block.dataset.character] = changes;
  });
  return override;
}

characterSelect.addEventListener("change", buildAptitudeOverridePanel);

// --- Rental loop: pink spark "firma" del genitore preso in prestito -------
// (2026-08-12) -- simile alla Modalita' B del loop a 5 (personaggio +
// categoria + stelle, 1-3), ma qui il conteggio e' FISSO (il genitore vale
// sempre doppio, i nonni sempre singolo) invece di dipendere dal ciclo,
// perche' l'anchor e' sempre lo stesso in ogni step della rotazione --
// vedi cycle_analysis.anchor_signature_spark_plan, stessa logica qui
// duplicata in JS SOLO per l'anteprima locale (il calcolo autoritativo
// resta quello del server in /api/rental_loop). Solo le 6 categorie
// superficie/distanza (mai lo stile, ininfluente per le gare/l'affinita').
const RACE_APTITUDE_CATEGORY_OPTIONS = SPARK_CATEGORY_OPTIONS.filter(o => APTITUDE_CATEGORIES.includes(o.value));
const RENTAL_SPARK_SLOT_MULTIPLIER = { anchor: 2, gp_a: 1, gp_b: 1 };

function collectRentalSparkRowValues(container) {
  // Valori delle righe ATTUALMENTE nel DOM prima di un rebuild -- cosi'
  // cambiare quale nonno e' selezionato (che fa apparire/scomparire righe)
  // non perde l'input gia' inserito per le righe che restano, stesso bug
  // preso e corretto per il selettore di variante Top-4.
  const values = {};
  if (!container) return values;
  container.querySelectorAll(".rental-spark-row").forEach(row => {
    const category = row.querySelector(".rental-spark-category-select").value;
    const stars = Number(row.querySelector(".rental-spark-star-input").value);
    if (category && stars >= 1) values[row.dataset.slot] = { category, stars };
  });
  return values;
}

function buildRentalSparkRow(slot, previousValues) {
  const row = document.createElement("div");
  row.className = "spark-row rental-spark-row";  // spark-row: riusa lo stile esistente (allineamento select/input)
  row.dataset.slot = slot;

  const label = document.createElement("label");
  label.textContent = t(`label_rental_spark_${slot}`);
  row.appendChild(label);

  const categorySelect = document.createElement("select");
  categorySelect.className = "rental-spark-category-select";
  const emptyOpt = document.createElement("option");
  emptyOpt.value = "";
  emptyOpt.textContent = t("opt_none");
  categorySelect.appendChild(emptyOpt);
  RACE_APTITUDE_CATEGORY_OPTIONS.forEach(({ value, label: catLabel }) => {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = catLabel;
    categorySelect.appendChild(opt);
  });

  const starInput = document.createElement("input");
  starInput.type = "number";
  starInput.className = "rental-spark-star-input";
  starInput.min = "1";
  starInput.max = "3";
  starInput.disabled = true;

  const previous = previousValues[slot];
  if (previous) {
    categorySelect.value = previous.category;
    starInput.value = previous.stars;
    starInput.disabled = false;
  }

  categorySelect.addEventListener("change", () => {
    starInput.disabled = !categorySelect.value;
    starInput.value = categorySelect.value ? (starInput.value || "1") : "";
    refreshRentalSparkPreview();
  });
  starInput.addEventListener("input", refreshRentalSparkPreview);

  row.appendChild(categorySelect);
  row.appendChild(starInput);
  const starSuffix = document.createElement("span");
  starSuffix.className = "spark-star-suffix";
  starSuffix.textContent = "★";
  row.appendChild(starSuffix);
  return row;
}

function buildRentalSparkPanel() {
  const container = document.getElementById("rental-spark-panel");
  if (!container) return;
  const previousValues = collectRentalSparkRowValues(container);
  container.innerHTML = "";

  const title = document.createElement("p");
  title.className = "field-section-title";
  title.textContent = t("rental_spark_title");
  container.appendChild(title);
  const intro = document.createElement("p");
  intro.className = "field-intro";
  intro.textContent = t("rental_spark_intro");
  container.appendChild(intro);

  const rows = document.createElement("div");
  rows.className = "spark-rows";
  rows.appendChild(buildRentalSparkRow("anchor", previousValues));
  if (rentalGpASelect.value) rows.appendChild(buildRentalSparkRow("gp_a", previousValues));
  if (rentalGpBSelect.value) rows.appendChild(buildRentalSparkRow("gp_b", previousValues));
  container.appendChild(rows);

  const preview = document.createElement("div");
  preview.id = "rental-spark-preview";
  container.appendChild(preview);

  refreshRentalSparkPreview();
  updateRentalAutoState();
}

// Anchor "(automatico)": nonni e pink spark disattivati (valori tenuti, il
// server li ignora), tornano attivi scegliendo un genitore preciso.
function updateRentalAutoState() {
  const auto = !rentalAnchorSelect.value;
  document.getElementById("rental-auto-note").hidden = !auto;
  rentalGpASelect.disabled = auto;
  rentalGpBSelect.disabled = auto;
  document.querySelectorAll("#rental-spark-panel select, #rental-spark-panel input")
    .forEach(el => { el.disabled = auto; });
}

function getRentalSparkPlan() {
  const plan = {};
  document.querySelectorAll("#rental-spark-panel .rental-spark-row").forEach(row => {
    const category = row.querySelector(".rental-spark-category-select").value;
    const stars = Number(row.querySelector(".rental-spark-star-input").value);
    if (!category || !stars) return;
    plan[category] = (plan[category] || 0) + stars * RENTAL_SPARK_SLOT_MULTIPLIER[row.dataset.slot];
  });
  return plan;
}

// {slot: {categoria: stelle}} -- shape atteso dal payload /api/rental_loop
// (anchor_spark_plan), stesso formato della spark "firma" di Modalita' B
// (character -> {categoria: stelle}), solo indicizzato per slot invece che
// per nome.
function getRentalSparkInput() {
  const input = {};
  document.querySelectorAll("#rental-spark-panel .rental-spark-row").forEach(row => {
    const category = row.querySelector(".rental-spark-category-select").value;
    const stars = Number(row.querySelector(".rental-spark-star-input").value);
    if (category && stars >= 1) input[row.dataset.slot] = { [category]: stars };
  });
  return input;
}

function refreshRentalSparkPreview() {
  const preview = document.getElementById("rental-spark-preview");
  if (!preview) return;
  const plan = getRentalSparkPlan();
  const fixedCharacters = getRentalFixedMembers();
  preview.innerHTML = "";
  if (!Object.keys(plan).length) return;  // nessuna spark scelta: niente da mostrare

  if (!fixedCharacters.length) {
    const note = document.createElement("p");
    note.className = "rental-spark-preview-note";
    note.textContent = t("rental_spark_no_preview");
    preview.appendChild(note);
    return;
  }

  const title = document.createElement("p");
  title.className = "rental-spark-preview-title";
  title.textContent = t("rental_spark_preview_title");
  preview.appendChild(title);
  fixedCharacters.forEach(character => {
    const data = allCharactersData.find(c => c.character === character);
    if (!data || !data.aptitudes) return;
    const line = document.createElement("p");
    line.className = "rental-spark-preview-line";
    line.innerHTML = `<strong>${formatCharacterName(character)}</strong>: ` +
      renderAptitudePreviewLine(data.aptitudes, plan, RACE_APTITUDE_CATEGORY_OPTIONS);
    preview.appendChild(line);
  });
}

rentalAnchorSelect.addEventListener("change", buildRentalSparkPanel);
rentalGpASelect.addEventListener("change", buildRentalSparkPanel);
rentalGpBSelect.addEventListener("change", buildRentalSparkPanel);
rentalFixedSelects.forEach(select => select.addEventListener("change", refreshRentalSparkPreview));

// Un personaggio sta in un solo posto del gruppo (richiesta utente
// 2026-12-04): sceglierlo in un menu svuota gli altri menu dove c'era lui o
// una sua variante (stessa identita' genealogica, il server le rifiuta).
// Il "change" sul menu svuotato aggiorna pannello spark, anteprima ecc.
function keepUniqueAcross(selects) {
  selects.forEach(select => select.addEventListener("change", () => {
    if (!select.value) return;
    const base = baseCharacter(select.value);
    selects.forEach(other => {
      if (other !== select && other.value && baseCharacter(other.value) === base) {
        other.value = "";
        other.dispatchEvent(new Event("change"));
      }
    });
  }));
}
keepUniqueAcross([rentalAnchorSelect, rentalGpASelect, rentalGpBSelect, ...rentalFixedSelects]);
keepUniqueAcross(mustIncludeSelects);

// Ri-adatta il font-size al nome appena scelto (vedi fitSelectFont sopra):
// una select stretta puo' far stare un nome corto a piena taglia e uno
// lungo no, quindi va ricalcolato ad ogni cambio, non solo al popolamento.
[...aceCharacterSelects, ...aceSlotSelects, ...mustIncludeSelects, ...rentalFixedSelects].forEach(select => {
  select.addEventListener("change", () => fitSelectFont(select));
});

function starsToLevelsJs(totalStars) {
  if (totalStars >= 10) return 4;
  if (totalStars >= 7) return 3;
  if (totalStars >= 4) return 2;
  if (totalStars >= 1) return 1;
  return 0;
}

function applyPinkSparksJs(baseAptitudes, starsByCategory) {
  const result = { ...baseAptitudes };
  const capRank = GRADE_RANK["A"];
  for (const [category, stars] of Object.entries(starsByCategory)) {
    if (!(category in result) || !stars) continue;
    const levels = starsToLevelsJs(stars);
    if (levels <= 0) continue;
    const currentRank = GRADE_RANK[result[category]];
    const newRank = Math.max(capRank, currentRank - levels);
    result[category] = GRADE_ORDER[newRank];
  }
  return result;
}

// Porting puro di inspiration.py (stessa formula, stesso cap al 100% prima
// di combinare i 2 eventi di Inspiration in carriera) -- usato SOLO per il
// popover informativo sui nodi genitore/nonno: nessun input utente, l'unico
// dato che varia e' l'Individual Affinity gia' presente nel payload del
// server (pura/rientrante, aggiorna da sola quando cambia il risultato
// mostrato, incluso dopo un piano spark).
const INSPIRATION_BASE_RATES = {
  blue: { 1: 70, 2: 80, 3: 90 },
  pink: { 1: 1, 2: 3, 3: 5 },
  green: { 1: 5, 2: 10, 3: 15 },
  white: { 1: 3, 2: 6, 3: 9 },
  race: { 1: 1, 2: 2, 3: 3 },
};
const INSPIRATION_CATEGORY_ORDER = ["blue", "pink", "green", "white", "race"];

function inspirationChanceJs(category, stars, individualAffinity) {
  return INSPIRATION_BASE_RATES[category][stars] * (1 + individualAffinity / 100);
}

function combinedChanceJs(chancesPercent) {
  const product = chancesPercent.reduce((acc, p) => acc * (1 - p / 100), 1);
  return (1 - product) * 100;
}

function inspirationTableJs(individualAffinity) {
  const table = {};
  INSPIRATION_CATEGORY_ORDER.forEach(category => {
    table[category] = {};
    [1, 2, 3].forEach(stars => {
      const p = Math.min(inspirationChanceJs(category, stars, individualAffinity), 100);
      table[category][stars] = combinedChanceJs([p, p]);
    });
  });
  return table;
}

// Popover "i" riusato dal pattern gia' esistente (.info-popover/.info-icon/
// .info-popover-panel, vedi index.html per la soglia aptitude) -- qui
// costruito come stringa HTML perche' va inserito sia in nodi DOM (layout
// moderno, buildGenealogyNode) sia in celle di tabella costruite via
// innerHTML (layout classico, characterWithAffinity): il CSS hover funziona
// identico in entrambi i casi, nessun event listener da agganciare.
function buildInspirationPopover(individualAffinity) {
  const table = inspirationTableJs(individualAffinity);
  const rows = INSPIRATION_CATEGORY_ORDER.map(category => `
    <tr>
      <td>${t(`spark_color_${category}`)}</td>
      <td>${table[category][1].toFixed(2)}%</td>
      <td>${table[category][2].toFixed(2)}%</td>
      <td>${table[category][3].toFixed(2)}%</td>
    </tr>
  `).join("");
  // Niente testo introduttivo qui (spiegato una sola volta dalla legenda
  // "i = ..." accanto al titolo della sezione, vedi buildInspirationLegend):
  // popup piu' piccolo, meno rischio di eccedere i margini del contenitore.
  return `
    <span class="info-popover info-popover-inline">
      <button type="button" class="info-icon info-icon-sm" title="${t("info_inspiration_title")}">i</button>
      <span class="info-popover-panel info-popover-panel-inspiration">
        <table class="info-aptitude-table info-inspiration-table">
          <thead><tr><th></th><th>1★</th><th>2★</th><th>3★</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </span>
    </span>
  `;
}

// Etichetta statica e sempre visibile (niente hover) accanto al titolo di
// ogni sezione che mostra nodi genitore/nonno con popover di ispirazione --
// sostituisce il testo lungo che prima stava dentro OGNI singolo popup
// (spiegato una volta sola qui, popup ridotti alla sola tabella numerica).
function buildInspirationLegend() {
  // <span> (non <p>): deve poter stare sulla stessa riga del titolo sia
  // dentro un <summary> nativo (contenuto fraseggiato, un blocco lo
  // spezzerebbe su una riga nuova) sia dentro .section-heading-row (flex).
  // Icona "i" con il testo nel popover (prima testo sempre visibile, tagliato
  // a destra sulle finestre strette): pannello fixed come quello di
  // ispirazione, quindi posizionato e tenuto nel viewport da
  // positionInspirationPopover anche dentro contenitori con overflow.
  const wrap = document.createElement("span");
  wrap.className = "info-popover info-popover-inline inspiration-legend";
  const icon = document.createElement("button");
  icon.type = "button";
  icon.className = "info-icon";
  icon.textContent = "i";
  icon.setAttribute("aria-label", t("info_inspiration_title"));
  // Dentro un <summary> il click aprirebbe/chiuderebbe la sezione.
  icon.addEventListener("click", e => e.preventDefault());
  const panel = document.createElement("span");
  panel.className = "info-popover-panel info-popover-panel-inspiration";
  panel.textContent = t("info_inspiration_text");
  wrap.append(icon, panel);
  return wrap;
}

// Il popover di ispirazione e' position:fixed (vedi .info-popover-panel-inspiration
// in style.css): le coordinate non seguono automaticamente l'icona come con
// position:absolute, vanno calcolate qui ad ogni hover sul getBoundingClientRect()
// dell'icona e clampate dentro il viewport -- garantisce che non esca MAI dallo
// schermo (ne' a destra ne' in basso), quindi non puo' mai causare barre di
// scorrimento ne' venire clippato da un antenato con overflow:hidden/auto.
// Delega su document (mouseover/focusin, capture) invece di un listener per
// icona: funziona anche per i popover creati dopo la prima ricerca, senza
// dover reagganciare nulla a ogni render.
function positionInspirationPopover(event) {
  const icon = event.target.closest(".info-popover-inline > .info-icon");
  if (!icon) return;
  const panel = icon.nextElementSibling;
  if (!panel || !panel.classList.contains("info-popover-panel-inspiration")) return;
  const margin = 8;
  const iconRect = icon.getBoundingClientRect();
  // offsetWidth/Height: il browser applica lo stato :hover (quindi
  // display:block sul pannello) PRIMA di eseguire i listener su questo
  // stesso evento, quindi qui il pannello e' gia' quello vero (width:max-content).
  const panelWidth = panel.offsetWidth || 200;
  const panelHeight = panel.offsetHeight || 120;

  let left = Math.min(iconRect.left, window.innerWidth - margin - panelWidth);
  left = Math.max(margin, left);

  let top = iconRect.bottom + 6;
  if (top + panelHeight > window.innerHeight - margin) {
    top = iconRect.top - panelHeight - 6;  // niente spazio sotto: apri sopra l'icona
  }
  top = Math.max(margin, top);

  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;
}
document.addEventListener("mouseover", positionInspirationPopover, true);
document.addEventListener("focusin", positionInspirationPopover, true);

function buildSparkCategorySelect() {
  const select = document.createElement("select");
  select.className = "spark-category-select";
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = t("opt_none");
  select.appendChild(empty);
  SPARK_CATEGORY_OPTIONS.forEach(({ value, label }) => {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = label;
    select.appendChild(opt);
  });
  return select;
}

function collectCycleSparkStars(cycleBox) {
  const categories = {};
  cycleBox.querySelectorAll(".spark-row").forEach(row => {
    const select = row.querySelector(".spark-category-select");
    const input = row.querySelector(".spark-star-input");
    const stars = Number(input.value);
    if (select.value && stars > 0) {
      categories[select.value] = (categories[select.value] || 0) + stars;
    }
  });
  return categories;
}

function renderAptitudePreviewLine(baseAptitudes, starsByCategory, categoryOptions = SPARK_CATEGORY_OPTIONS) {
  const modified = applyPinkSparksJs(baseAptitudes, starsByCategory);
  return categoryOptions.map(({ value, label }) => {
    const before = baseAptitudes[value];
    const after = modified[value];
    const text = before === after ? before : `${before} → <strong>${after}</strong>`;
    return `<span class="spark-aptitude-item">${label}: ${text}</span>`;
  }).join(" ");
}

function mergeStarDicts(a, b) {
  const merged = { ...a };
  for (const [category, stars] of Object.entries(b)) {
    merged[category] = (merged[category] || 0) + stars;
  }
  return merged;
}

function updateSparkCycleSummary(cycleBox, baseAptitudes, extraStars = {}) {
  const combined = mergeStarDicts(collectCycleSparkStars(cycleBox), extraStars);
  let totalStars = 0;
  let categoriesUsed = 0;
  Object.values(combined).forEach(stars => {
    if (stars > 0) {
      totalStars += stars;
      categoriesUsed += 1;
    }
  });
  const summary = cycleBox.querySelector(".spark-cycle-summary");
  const overLimit = totalStars > SPARK_MAX_STARS_PER_CYCLE || categoriesUsed > SPARK_MAX_CATEGORIES_PER_CYCLE;
  const overWarning = totalStars > SPARK_WARNING_STARS || categoriesUsed > SPARK_WARNING_CATEGORIES;
  summary.textContent = t("spark_summary", { stars: totalStars, categories: categoriesUsed });
  summary.classList.toggle("spark-summary-error", overLimit);
  summary.classList.toggle("spark-summary-warning", !overLimit && overWarning);

  const preview = cycleBox.querySelector(".spark-aptitude-preview");
  if (preview && baseAptitudes) {
    preview.innerHTML = renderAptitudePreviewLine(baseAptitudes, combined);
  }
}

function buildSparkCycleBox(cycleNumber, childName, baseAptitudes, getExtraStars) {
  const box = document.createElement("div");
  box.className = "spark-cycle";
  box.dataset.cycle = String(cycleNumber);
  const extra = getExtraStars || (() => ({}));

  const title = document.createElement("div");
  title.className = "spark-cycle-title";
  title.textContent = t("spark_cycle_title", { cycle: cycleNumber, name: formatCharacterName(childName) });
  box.appendChild(title);

  const preview = document.createElement("div");
  preview.className = "spark-aptitude-preview";
  preview.innerHTML = renderAptitudePreviewLine(baseAptitudes, {});
  box.appendChild(preview);

  const rowsContainer = document.createElement("div");
  rowsContainer.className = "spark-rows";
  for (let i = 0; i < SPARK_MAX_CATEGORIES_PER_CYCLE; i++) {
    const row = document.createElement("div");
    row.className = "spark-row";

    const select = buildSparkCategorySelect();
    const input = document.createElement("input");
    input.type = "number";
    input.className = "spark-star-input";
    input.min = "0";
    input.max = String(SPARK_MAX_STARS_PER_CYCLE);
    input.value = "0";
    input.disabled = true;

    select.addEventListener("change", () => {
      input.disabled = !select.value;
      if (!select.value) input.value = "0";
      updateSparkCycleSummary(box, baseAptitudes, extra());
    });
    input.addEventListener("input", () => updateSparkCycleSummary(box, baseAptitudes, extra()));

    row.appendChild(select);
    row.appendChild(input);
    const star = document.createElement("span");
    star.className = "spark-star-suffix";
    star.textContent = "★";
    row.appendChild(star);
    rowsContainer.appendChild(row);
  }
  box.appendChild(rowsContainer);

  const summary = document.createElement("div");
  summary.className = "spark-cycle-summary";
  summary.textContent = t("spark_summary", { stars: 0, categories: 0 });
  box.appendChild(summary);

  return box;
}

function collectSparkPlan(panel) {
  const plan = {};
  panel.querySelectorAll(".spark-cycle[data-cycle]").forEach(cycleBox => {
    const categories = collectCycleSparkStars(cycleBox);
    if (Object.keys(categories).length > 0) {
      plan[cycleBox.dataset.cycle] = categories;
    }
  });
  return plan;
}

// --- Modalita' B (corretta, 2026-07-30): ogni personaggio del gruppo puo'
// avere UNA SOLA "spark firma" (quella che ottiene a fine carriera). Quando
// viene riusato come genitore/nonno in cicli successivi, la spark si
// eredita AL VALORE PIENO per ciascuno slot antenato che occupa in quel
// ciclo (se occupa 2 slot, conta 2 volte -- schema confermato dall'utente
// con l'esempio X=2★ Dirt: 2★ nel Ciclo2 (1 slot), 4★ nei Cicli 3/4 (2
// slot ciascuno)). Le assegnazioni si ACCUMULANO per personaggi diversi
// (assegnarne una nuova non cancella le altre); riassegnare lo STESSO
// personaggio sovrascrive solo la SUA spark (ne ha una sola per volta).
// Qui serve solo aggiornare le anteprime aptitude dei box Modalita' A
// (mai i loro input) -- il conteggio slot usa i dati gia' presenti in
// oneHop.cycles (parent1/parent2/gp_parent1/gp_parent2), nessuna chiamata
// al server per l'anteprima.

function countAncestorSlotOccurrences(cycle, character) {
  const slots = [
    cycle.parent1, cycle.parent2,
    cycle.gp_parent1[0], cycle.gp_parent1[1],
    cycle.gp_parent2[0], cycle.gp_parent2[1],
  ];
  return slots.filter(s => s === character).length;
}

function deriveCycleSparkFromSignatures(cycle, signatureSparks) {
  const aggregated = {};
  for (const [character, plan] of Object.entries(signatureSparks)) {
    const count = countAncestorSlotOccurrences(cycle, character);
    if (count === 0) continue;
    for (const [category, stars] of Object.entries(plan)) {
      aggregated[category] = (aggregated[category] || 0) + stars * count;
    }
  }
  return aggregated;
}

function buildSignatureSparkSection(oneHop, groupMembers, groupAptitudes, panel, signatureSparks) {
  const section = document.createElement("details");
  section.className = "collapsible-list spark-mode-b";
  section.open = true;
  const summary = document.createElement("summary");
  summary.textContent = t("spark_mode_b_title");
  section.appendChild(summary);

  const intro = document.createElement("p");
  intro.className = "spark-intro";
  intro.innerHTML = t("spark_b_intro");
  section.appendChild(intro);

  const picker = document.createElement("div");
  picker.className = "spark-b-picker";

  const characterSelect = document.createElement("select");
  characterSelect.className = "spark-b-character-select";
  groupMembers.forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = formatCharacterName(name);
    characterSelect.appendChild(opt);
  });
  picker.appendChild(characterSelect);

  const categorySelect = document.createElement("select");
  categorySelect.className = "spark-b-category-select";
  SPARK_CATEGORY_OPTIONS.forEach(({ value, label }) => {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = label;
    categorySelect.appendChild(opt);
  });
  picker.appendChild(categorySelect);

  const starInput = document.createElement("input");
  starInput.type = "number";
  starInput.className = "spark-b-star-input";
  starInput.min = "1";
  starInput.max = "3";
  starInput.value = "1";
  picker.appendChild(starInput);

  const starSuffix = document.createElement("span");
  starSuffix.className = "spark-star-suffix";
  starSuffix.textContent = "★";
  picker.appendChild(starSuffix);

  const addButton = document.createElement("button");
  addButton.type = "button";
  addButton.className = "spark-b-add-button";
  addButton.textContent = t("btn_add");
  picker.appendChild(addButton);

  section.appendChild(picker);

  const list = document.createElement("ul");
  list.className = "spark-b-assignment-list";
  section.appendChild(list);

  function refreshAllCyclePreviews() {
    panel.querySelectorAll(".spark-cycle[data-cycle]").forEach(cycleBox => {
      const cycleIndex = Number(cycleBox.dataset.cycle) - 1;
      const cycle = oneHop.cycles[cycleIndex];
      const extra = deriveCycleSparkFromSignatures(cycle, signatureSparks);
      updateSparkCycleSummary(cycleBox, groupAptitudes[cycle.child], extra);
    });
  }

  function renderList() {
    list.innerHTML = "";
    Object.entries(signatureSparks).forEach(([character, plan]) => {
      const [category, stars] = Object.entries(plan)[0];
      const label = SPARK_CATEGORY_OPTIONS.find(o => o.value === category)?.label || category;
      const li = document.createElement("li");
      // dataset = fonte di verita' per il salvataggio JSON (evita di esporre
      // lo stato interno signatureSparks fuori dalla closure, vedi
      // collectSparkPanelState in fondo al file).
      li.dataset.character = character;
      li.dataset.category = category;
      li.dataset.stars = String(stars);
      li.innerHTML = `${formatCharacterName(character)}: ${label} ${stars}★ `;
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.textContent = t("btn_remove");
      removeButton.className = "spark-b-remove-button";
      removeButton.addEventListener("click", () => {
        delete signatureSparks[character];
        renderList();
        refreshAllCyclePreviews();
      });
      li.appendChild(removeButton);
      list.appendChild(li);
    });
  }

  addButton.addEventListener("click", () => {
    const character = characterSelect.value;
    const category = categorySelect.value;
    const stars = Number(starInput.value);
    if (!stars || stars < 1 || stars > 3) return;
    signatureSparks[character] = { [category]: stars };  // una sola spark per personaggio: sovrascrive solo la sua
    renderList();
    refreshAllCyclePreviews();
  });

  return section;
}

function renderSubstitutionBox(substitution, container) {
  const box = document.createElement("div");
  const best = substitution.best_substitution;
  if (!best) {
    box.className = "substitution-box substitution-none";
    box.textContent = t("substitution_none");
  } else {
    box.className = "substitution-box substitution-found";
    box.innerHTML = t("substitution_found", {
      oldName: formatCharacterName(best.old_character),
      newName: formatCharacterName(best.new_character),
      baseline: substitution.baseline_total_loop_affinity,
      total: best.total_loop_affinity,
      delta: best.delta,
    });
  }
  container.appendChild(box);
}

// Disegna il risultato di /api/pink_spark dentro resultBox. Estratta da
// runSparkPlan cosi' da poter essere riusata TALE E QUALE dal ripristino di
// un salvataggio JSON (stessi identici dati "congelati", nessuna nuova
// chiamata al server -- vedi restoreSparkPanels). activateTimeline=false
// aggiunge la scheda "Con spark" alla timeline senza attivarla subito (il
// ripristino decide alla fine quale scheda era attiva al momento del
// salvataggio, vedi restoreFromSave).
function renderSparkResultData(resultBox, data, { activateTimeline = true } = {}) {
  resultBox._sparkResultData = data;  // stashato sul nodo DOM: fonte di verita' per il salvataggio JSON
  resultBox.innerHTML = "";
  if (data.warning) resultBox.innerHTML += renderWarning(data.warning);

  Object.values(data.spark_warnings || {}).forEach(msg => {
    const p = document.createElement("p");
    p.className = "warning";
    p.textContent = `⚠ ${translateServerMessage(msg)}`;
    resultBox.appendChild(p);
  });

  const totalLine = document.createElement("p");
  totalLine.className = "total-loop-affinity";
  totalLine.innerHTML = t("total_loop_affinity", { value: `<strong>${data.total_loop_affinity}</strong>` });
  resultBox.appendChild(totalLine);

  resultBox.appendChild(
    layoutMode === "classic" ? buildCycleTable(data.cycles) : buildGenealogyCards(data.cycles),
  );
  if (data.first_cycle_races) renderFirstCycleRaces(data.first_cycle_races, resultBox);
  if (data.substitution) renderSubstitutionBox(data.substitution, resultBox);
  if (data.calendar_matrix) {
    setTimelineTab("spark", t("tab_with_spark"), data.calendar_matrix, [data.target, ...data.top4], activateTimeline);
  }
}

async function runSparkPlan(panel, target, signatureSparks) {
  const resultBox = panel.querySelector(".spark-result");
  resultBox.innerHTML = `<p class="placeholder">${t("calc_in_progress")}</p>`;

  const sparkPlan = collectSparkPlan(panel);
  try {
    const resp = await fetch("/api/pink_spark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        character: target,
        mode: currentCalendar,
        global_only: globalOnlyCheckbox.checked,
        owned: getOwnedSelection(),
        min_aptitude: getMinAptitude(),
        spark_plan: sparkPlan,
        character_spark_plan: signatureSparks,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(translateServerMessage(data.error) || t("error_unknown"));
    // per il PDF (vedi handlePdfClick): il piano EFFETTIVAMENTE inviato al
    // server, non ricostruibile a posteriori dalla sola risposta.
    data.spark_plan = sparkPlan;
    data.character_spark_plan = signatureSparks;
    renderSparkResultData(resultBox, data, { activateTimeline: true });
  } catch (err) {
    resultBox.innerHTML = `<p class="placeholder">${t("error_prefix", { message: err.message })}</p>`;
  }
}

// Genera il documento PDF illustrato del loop (ultima feature del modulo v3
// -- vedi HANDOFF.md). Bottone SEPARATO da Salva/Carica (genera un file a
// parte, non lo stato dell'intera schermata): usa il piano spark GIA'
// calcolato (resultBox._sparkResultData) se presente, altrimenti il
// risultato "puro" di /api/top4 (oneHop, nessuna spark applicata) -- stessa
// distinzione concettuale del salvataggio JSON.
async function handleGeneratePdf(oneHop, target, resultBox, statusEl) {
  const sparkResult = resultBox._sparkResultData;
  const payload = sparkResult
    ? {
        target: sparkResult.target,
        mode: currentCalendar,
        cycles: sparkResult.cycles,
        all_cycle_races: sparkResult.all_cycle_races,
        total_loop_affinity: sparkResult.total_loop_affinity,
        spark_plan: sparkResult.spark_plan,
        character_spark_plan: sparkResult.character_spark_plan,
        spark_warnings: sparkResult.spark_warnings,
        substitution: sparkResult.substitution,
      }
    : {
        target,
        mode: currentCalendar,
        cycles: oneHop.cycles,
        all_cycle_races: oneHop.all_cycle_races,
        total_loop_affinity: oneHop.total_loop_affinity,
      };
  payload.calendar_matrix = resultBox._originalCalendarMatrix;  // timeline "senza spark", sempre disponibile
  if (sparkResult && sparkResult.calendar_matrix) {
    payload.calendar_matrix_spark = sparkResult.calendar_matrix;  // timeline "con spark", solo se gia' calcolata
  }
  payload.generated_at = new Date().toISOString();
  payload.lang = currentLang;

  statusEl.textContent = t("pdf_generating");
  try {
    const resp = await fetch("/api/export_pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(translateServerMessage(data.error) || t("error_unknown"));
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Loop_${target}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    statusEl.textContent = "";
  } catch (err) {
    statusEl.textContent = t("pdf_error", { message: err.message });
  }
}

function renderPinkSparkPanel(oneHop, target, groupAptitudes, calendarMatrix, container) {
  const panel = document.createElement("details");
  panel.className = "debug-box spark-panel";
  panel.dataset.target = target;  // usato dal salvataggio/ripristino JSON per ritrovare il pannello
  panel.open = true;
  const summary = document.createElement("summary");
  summary.textContent = t("spark_panel_title");
  // niente .section-heading-row qui: <summary> e' display:list-item nativo
  // (marker/triangolo di <details>), un flex lo romperebbe -- la legenda
  // resta contenuto fraseggiato in coda, stessa riga se c'e' spazio.
  summary.appendChild(document.createTextNode(" "));
  summary.appendChild(buildInspirationLegend());
  panel.appendChild(summary);

  const modeA = document.createElement("details");
  modeA.className = "collapsible-list spark-mode-a";
  modeA.open = true;
  const modeASummary = document.createElement("summary");
  modeASummary.textContent = t("spark_mode_a_title");
  modeA.appendChild(modeASummary);

  const intro = document.createElement("p");
  intro.className = "spark-intro";
  intro.innerHTML = t("spark_a_intro");
  modeA.appendChild(intro);

  // stato condiviso con la sezione Modalita' B sotto: dict[personaggio] ->
  // {categoria: stelle}, referenziato per closure dai box Modalita' A cosi'
  // che la loro anteprima aptitude rifletta SEMPRE anche il contributo B
  // corrente per il proprio ciclo, senza bisogno di ricostruire i box.
  const signatureSparks = {};

  oneHop.cycles.forEach((c, i) => {
    modeA.appendChild(buildSparkCycleBox(
      i + 1, c.child, groupAptitudes[c.child],
      () => deriveCycleSparkFromSignatures(oneHop.cycles[i], signatureSparks),
    ));
  });
  panel.appendChild(modeA);

  const groupMembers = oneHop.cycles.map(c => c.child);
  panel.appendChild(buildSignatureSparkSection(oneHop, groupMembers, groupAptitudes, panel, signatureSparks));

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = t("btn_calc_spark");
  button.addEventListener("click", () => runSparkPlan(panel, target, signatureSparks));
  panel.appendChild(button);

  const resultBox = document.createElement("div");
  resultBox.className = "spark-result";
  resultBox._originalCalendarMatrix = calendarMatrix;  // per il PDF (vedi handleGeneratePdf): timeline "senza spark"
  panel.appendChild(resultBox);

  container.appendChild(panel);

  // Bottone PDF spostato accanto a Salva/Carica (statico in index.html):
  // qui aggiorniamo solo a quale risultato deve puntare il prossimo click.
  pdfContext = { oneHop, target, resultBox };
  pdfButton.disabled = false;
  pdfStatus.textContent = "";
}

function buildCycleTable(cycles) {
  const table = document.createElement("table");
  table.className = "cycle-table";
  table.innerHTML = `
    <thead>
      <tr>
        <th>${t("th_child")}</th><th>${t("th_parent1")}</th><th>${t("th_parent2")}</th>
        <th>${t("th_gp1a")}</th><th>${t("th_gp1b")}</th>
        <th>${t("th_gp2a")}</th><th>${t("th_gp2b")}</th>
        <th>${t("th_overall_affinity")}</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector("tbody");
  cycles.forEach(c => {
    const ia = c.individual_affinity;
    const bd = c.breakdown;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatCharacterName(c.child)}</td>
      <td>${characterWithAffinity(c.parent1, ia.parent1, bd.parent1)}</td>
      <td>${characterWithAffinity(c.parent2, ia.parent2, bd.parent2)}</td>
      <td>${characterWithAffinity(c.gp_parent1[0], ia.gp1a, bd.gp1a)}</td>
      <td>${characterWithAffinity(c.gp_parent1[1], ia.gp1b, bd.gp1b)}</td>
      <td>${characterWithAffinity(c.gp_parent2[0], ia.gp2a, bd.gp2a)}</td>
      <td>${characterWithAffinity(c.gp_parent2[1], ia.gp2b, bd.gp2b)}</td>
      <td><strong>${c.overall_affinity}</strong></td>
    `;
    tbody.appendChild(tr);
  });
  return table;
}

// Nodo di un albero genealogico (layout moderno): ritratto + nome, con
// l'Individual Affinity sotto e lo stesso tooltip di dettaglio (breakdown)
// gia' usato da characterWithAffinity nella tabella classica. 'ia'/'terms'
// omessi per il figlio (non ha una sua Individual Affinity, e' il centro
// dell'albero -- stesso motivo per cui la tabella classica non gliene
// mostra una).
function buildGenealogyNode(character, ia, breakdownTerms, cardId) {
  const node = document.createElement("div");
  if (character == null) {
    node.className = "genealogy-node genealogy-node-unknown";
    node.textContent = t("unknown_ancestor");
    return node;
  }
  node.className = "genealogy-node";
  node.title = breakdownTerms ? formatBreakdownTooltip(breakdownTerms) : formatCharacterName(character);
  node.appendChild(buildPortraitWrap(character, cardId));
  const name = document.createElement("div");
  name.className = "genealogy-node-name";
  name.textContent = formatCharacterName(character);
  node.appendChild(name);
  if (ia !== undefined) {
    const iaEl = document.createElement("div");
    iaEl.className = "genealogy-node-ia";
    iaEl.innerHTML = `${ia}${buildInspirationPopover(ia)}`;
    node.appendChild(iaEl);
  }
  return node;
}

// dividerIndex: indice del nodo prima del quale disegnare una linea
// verticale leggera -- segna dove finisce un ramo dell'albero (un
// genitore/coppia di nonni) e comincia l'altro, per distinguerli a colpo
// d'occhio (non sono interscambiabili tra loro).
function buildGenealogyTier(labelKey, className, entries, dividerIndex = null) {
  const wrap = document.createElement("div");
  const label = document.createElement("div");
  label.className = "genealogy-tier-label";
  label.textContent = t(labelKey);
  wrap.appendChild(label);
  const tier = document.createElement("div");
  tier.className = `genealogy-tier ${className}`;
  entries.forEach(([character, ia, terms], i) => {
    const node = buildGenealogyNode(character, ia, terms);
    if (i === dividerIndex) node.classList.add("genealogy-branch-divider");
    tier.appendChild(node);
  });
  wrap.appendChild(tier);
  return wrap;
}

// Albero genealogico dei 5 cicli (layout moderno) -- alternativa alla
// tabella classica di buildCycleTable: stessa gerarchia gia' disegnata per
// il PDF (vedi pdf_export._draw_cycle_tree), qui in HTML/CSS invece che
// canvas. Nonni in alto, genitori al centro, figlio in basso.
function buildGenealogyCards(cycles) {
  const row = document.createElement("div");
  row.className = "genealogy-row";
  cycles.forEach(c => {
    const ia = c.individual_affinity;
    const bd = c.breakdown;
    const card = document.createElement("div");
    card.className = "genealogy-card";

    const title = document.createElement("div");
    title.className = "genealogy-card-title";
    title.textContent = formatCharacterName(c.child);
    card.appendChild(title);

    card.appendChild(buildGenealogyTier("genealogy_label_grandparents", "genealogy-tier-gp", [
      [c.gp_parent1[0], ia.gp1a, bd.gp1a],
      [c.gp_parent1[1], ia.gp1b, bd.gp1b],
      [c.gp_parent2[0], ia.gp2a, bd.gp2a],
      [c.gp_parent2[1], ia.gp2b, bd.gp2b],
    ], 2));
    card.appendChild(buildGenealogyTier("genealogy_label_parents", "genealogy-tier-parents", [
      [c.parent1, ia.parent1, bd.parent1],
      [c.parent2, ia.parent2, bd.parent2],
    ], 1));
    card.appendChild(buildGenealogyTier("genealogy_label_child", "genealogy-tier-child", [
      [c.child],
    ]));

    const overall = document.createElement("div");
    overall.className = "genealogy-overall";
    overall.innerHTML = `${t("th_overall_affinity")}: <strong>${c.overall_affinity}</strong>`;
    card.appendChild(overall);

    row.appendChild(card);
  });
  return row;
}

function renderOneHop(oneHop, container) {
  const headingRow = document.createElement("div");
  headingRow.className = "section-heading-row";
  const h3 = document.createElement("h3");
  h3.textContent = t("one_hop_heading");
  headingRow.appendChild(h3);
  headingRow.appendChild(buildInspirationLegend());
  container.appendChild(headingRow);
  container.appendChild(
    layoutMode === "classic" ? buildCycleTable(oneHop.cycles) : buildGenealogyCards(oneHop.cycles),
  );
  buildIndependentTrainingSection(oneHop.cycles, container);
}

// Independent training (2026-08-10): calcolo AGGIUNTIVO e SEPARATO
// dall'affinita'/bonus di cui sopra (mai usato per calcolare quelle) -- una
// tabella per ciclo con la probabilita' REALE di vincere ciascuna gara del
// figlio (aptitude + fatica da turni consecutivi), invece della soglia
// binaria si'/no del resto del tool. Riga verde/rossa (CSS, non nuovi colori
// hardcoded) secondo `recommended` (gia' deciso dal server in base alla
// soglia corrente), numero esatto sempre visibile in cella.
function buildIndependentTrainingTable(entries) {
  const table = document.createElement("table");
  table.className = "independent-training-table";
  table.innerHTML = `
    <thead>
      <tr>
        <th>${t("th_race")}</th><th>${t("th_year")}</th>
        <th>${t("th_streak")}</th><th>${t("th_win_probability")}</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector("tbody");
  entries.forEach(entry => {
    const tr = document.createElement("tr");
    tr.className = entry.recommended ? "it-recommended" : "it-not-recommended";
    const yearLabel = entry.year != null ? `Y${entry.year}` : "–";
    const mandatoryBadge = entry.is_mandatory
      ? ` <span class="it-mandatory-badge">${t("it_mandatory_badge")}</span>` : "";
    tr.innerHTML = `
      <td>${entry.race_label}${mandatoryBadge}</td>
      <td>${yearLabel}</td>
      <td>${entry.streak_position}</td>
      <td><strong>${Math.round(entry.probability)}%</strong></td>
    `;
    tbody.appendChild(tr);
  });
  return table;
}

function buildIndependentTrainingSection(cycles, container) {
  if (!cycles.some(c => c.independent_training)) return null;
  const details = makeCollapsibleSection(t("it_section_title"), container);
  details.classList.add("independent-training-section");
  details.open = true;  // sezione esterna aperta di default...
  cycles.forEach((cycle, i) => {
    if (!cycle.independent_training) return;
    // ...ma ogni singolo ciclo collassato di default (details.open = false,
    // default nativo): con 5 cicli x ~25-30 righe ciascuno la tabella
    // intera sarebbe troppo lunga da scorrere, meglio aprirne uno alla volta.
    const cycleDetails = makeCollapsibleSection(
      t("it_cycle_heading", { cycle: i + 1, name: formatCharacterName(cycle.child) }),
      details,
    );
    cycleDetails.classList.add("independent-training-cycle");
    cycleDetails.appendChild(buildIndependentTrainingTable(cycle.independent_training));
  });
  return details;
}

// --- Timeline delle carriere: gestione a schede (2026-07-30) -------------
// Una scheda "Originale" (aptitude base, sempre presente quando c'e' un
// calendario) e una scheda "Con spark" che appare SOLO dopo aver calcolato
// un piano spark (Modalita' A o B) — non sovrascrive mai la prima, e si
// attiva automaticamente quando viene (ri)calcolata. Ricalcolare le spark
// piu' volte SOSTITUISCE la stessa scheda "Con spark" (non ne crea altre).

let timelineTabs = [];  // [{id, label, calendarMatrix, groupMembers}]
let activeTimelineTabId = null;

function resetTimelineTabs() {
  timelineTabs = [];
  activeTimelineTabId = null;
  renderTimelinePanel();
}

function setTimelineTab(id, label, calendarMatrix, groupMembers, activate = false, separatorIndex = null) {
  const tab = { id, label, calendarMatrix, groupMembers, separatorIndex };
  const existingIndex = timelineTabs.findIndex(t => t.id === id);
  if (existingIndex >= 0) timelineTabs[existingIndex] = tab;
  else timelineTabs.push(tab);
  if (activate || activeTimelineTabId === null) activeTimelineTabId = id;
  renderTimelinePanel();
}

function buildTimelineContent(calendarMatrix, groupMembers, separatorIndex = null) {
  const fragment = document.createDocumentFragment();
  if (!calendarMatrix) {
    const p = document.createElement("p");
    p.className = "placeholder";
    p.textContent = t("timeline_no_calendar");
    fragment.appendChild(p);
    return fragment;
  }

  const table = document.createElement("table");
  table.className = "timeline-table";

  const theadRow = document.createElement("tr");
  theadRow.innerHTML = `<th class="race-col">${t("timeline_race_col")}</th>` +
    groupMembers.map((c, i) => `<th class="char-col${i === separatorIndex ? " col-separator" : ""}">${formatCharacterName(c)}</th>`).join("");
  const thead = document.createElement("thead");
  thead.appendChild(theadRow);
  table.appendChild(thead);

  const symbolFor = (cell) => {
    if (cell.status === "obbligatoria") return cell.winnable ? "●" : "○";
    if (cell.status === "impossibile") return "–";
    if (cell.status === "raggiungibile") return cell.shared ? "★" : "✓";
    return "△";  // aptitude
  };
  const classFor = (cell) => {
    if (cell.status === "obbligatoria") return cell.winnable ? "cal-obbligatoria" : "cal-obbligatoria-non-vincibile";
    if (cell.status === "impossibile") return "cal-impossibile";
    if (cell.status === "raggiungibile") return cell.shared ? "cal-condivisa" : "cal-raggiungibile";
    return "cal-aptitude";
  };
  const titleFor = (char, cell) => {
    const labels = {
      obbligatoria: cell.winnable ? t("status_obbligatoria") : t("status_obbligatoria_non_vincibile"),
      impossibile: t("status_impossibile"),
      raggiungibile: cell.shared ? t("status_raggiungibile_condivisa") : t("status_raggiungibile"),
      aptitude: t("status_aptitude"),
    };
    return `${formatCharacterName(char)}: ${labels[cell.status]}`;
  };

  const tbody = document.createElement("tbody");
  calendarMatrix.forEach(row => {
    const tr = document.createElement("tr");
    const raceCell = document.createElement("td");
    raceCell.className = "race-col";
    raceCell.textContent = row.label;
    raceCell.title = row.label;
    tr.appendChild(raceCell);

    groupMembers.forEach((char, i) => {
      const cell = row.cells[char];
      const td = document.createElement("td");
      td.className = `cell ${classFor(cell)}${i === separatorIndex ? " col-separator" : ""}`;
      td.textContent = symbolFor(cell);
      td.title = titleFor(char, cell);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  fragment.appendChild(table);

  const legend = document.createElement("div");
  legend.className = "timeline-legend";
  legend.innerHTML = `
    <div><span class="swatch cal-obbligatoria"></span>${t("legend_obbligatoria")}</div>
    <div><span class="swatch cal-obbligatoria-non-vincibile"></span>${t("legend_obbligatoria_non_vincibile")}</div>
    <div><span class="swatch cal-impossibile"></span>${t("legend_impossibile")}</div>
    <div><span class="swatch cal-condivisa"></span>${t("legend_condivisa")}</div>
    <div><span class="swatch cal-raggiungibile"></span>${t("legend_raggiungibile")}</div>
    <div><span class="swatch cal-aptitude"></span>${t("legend_aptitude")}</div>
  `;
  fragment.appendChild(legend);
  return fragment;
}

function renderTimelinePanel() {
  timelinePanel.innerHTML = "";
  if (timelineTabs.length === 0) {
    timelinePanel.innerHTML = `<p class="placeholder">${t("placeholder_timeline")}</p>`;
    return;
  }
  if (timelineTabs.length > 1) {
    const tabBar = document.createElement("div");
    tabBar.className = "timeline-tab-bar";
    timelineTabs.forEach(tab => {
      const tabButton = document.createElement("button");
      tabButton.type = "button";
      tabButton.className = "timeline-tab" + (tab.id === activeTimelineTabId ? " timeline-tab-active" : "");
      tabButton.textContent = tab.label;
      tabButton.addEventListener("click", () => {
        activeTimelineTabId = tab.id;
        renderTimelinePanel();
      });
      tabBar.appendChild(tabButton);
    });
    timelinePanel.appendChild(tabBar);
  }
  const activeTab = timelineTabs.find(t => t.id === activeTimelineTabId) || timelineTabs[0];
  timelinePanel.appendChild(buildTimelineContent(activeTab.calendarMatrix, activeTab.groupMembers, activeTab.separatorIndex));
}

function disablePdfButton() {
  pdfContext = null;
  pdfButton.disabled = true;
  pdfStatus.textContent = "";
}

// Card candidato Top-4 (layout moderno) -- alternativa alla tabella classica
// costruita in renderTop4 in modalita' "classic": stessi dati, ritratto +
// nome + punteggi invece di righe di tabella.
function buildCandidateCards(top4) {
  const row = document.createElement("div");
  row.className = "candidate-row";
  top4.forEach(entry => {
    const card = document.createElement("div");
    card.className = "candidate-card";
    card.appendChild(buildPortraitWrap(entry.character));

    const info = document.createElement("div");
    info.className = "candidate-info";

    const name = document.createElement("div");
    name.className = "candidate-name";
    name.appendChild(document.createTextNode(formatCharacterName(entry.character)));
    if (entry.is_meta_parent) {
      const badge = document.createElement("span");
      badge.className = "meta-tag";
      badge.textContent = t("meta_tag");
      name.appendChild(badge);
    }
    info.appendChild(name);

    const scores = document.createElement("div");
    scores.className = "candidate-scores";
    scores.innerHTML = `
      <span class="candidate-score-total">${t("th_total")}: <strong>${entry.total}</strong></span>
      <span>${t("th_base")}: <strong>${entry.base}</strong></span>
      <span>${t("th_race")}: <strong>${entry.race}</strong></span>
    `;
    info.appendChild(scores);

    card.appendChild(info);
    row.appendChild(card);
  });
  return row;
}

function renderTop4(data) {
  lastRun = { type: "top4", data };
  disablePdfButton();  // riabilitato da renderPinkSparkPanel se un one_hop produce un pannello
  results.innerHTML = renderWarning(data.warning);
  debugPanel.innerHTML = "";
  resetTimelineTabs();
  let timelineRendered = false;
  data.results.forEach(({
    target, top4, top10_base, top10_race, top10_total, one_hop, one_hop_error,
    calendar_matrix, group_aptitudes,
  }) => {
    const h2 = document.createElement("h2");
    h2.textContent = t("top4_heading", { name: formatCharacterName(target) });
    results.appendChild(h2);

    if (layoutMode === "classic") {
      const table = document.createElement("table");
      table.innerHTML = `
        <thead>
          <tr><th>${t("table_header_character")}</th><th>${t("th_total")}</th><th>${t("th_base")}</th><th>${t("th_race")}</th><th></th></tr>
        </thead>
        <tbody></tbody>
      `;
      const tbody = table.querySelector("tbody");
      top4.forEach(row => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${formatCharacterName(row.character)}</td>
          <td><strong>${row.total}</strong></td>
          <td><strong>${row.base}</strong></td>
          <td><strong>${row.race}</strong></td>
          <td>${row.is_meta_parent ? `<span class="meta-tag">${t("meta_tag")}</span>` : ""}</td>
        `;
        tbody.appendChild(tr);
      });
      results.appendChild(table);
    } else {
      results.appendChild(buildCandidateCards(top4));
    }

    // Esplorazione a un salto + piano spark: SEMPRE visibili (non solo in
    // modalita' debug), perche' non sono dettagli diagnostici ma la feature
    // principale per pianificare il loop.
    if (one_hop) {
      renderOneHop(one_hop, results);
      if (one_hop.first_cycle_races) renderFirstCycleRaces(one_hop.first_cycle_races, results);
      renderPinkSparkPanel(one_hop, target, group_aptitudes, calendar_matrix, results);
    }
    if (one_hop_error) {
      const p = document.createElement("p");
      p.className = "warning";
      p.textContent = translateServerMessage(one_hop_error);
      results.appendChild(p);
    }

    // modalita' debug: le liste top-10 aggiuntive vanno in #debug-panel, NON
    // in #results -- cosi' i risultati restano leggibili anche con debug
    // attivo invece di allungarsi con le tabelle diagnostiche in mezzo (vedi
    // il tag <section id="debug-panel"> in index.html).
    if (top10_base || top10_race || top10_total) {
      if (data.results.length > 1) {
        const targetHeading = document.createElement("h3");
        targetHeading.textContent = formatCharacterName(target);
        debugPanel.appendChild(targetHeading);
      }
      const debugBox = document.createElement("details");
      debugBox.className = "debug-box";
      debugBox.open = true;
      const debugSummary = document.createElement("summary");
      debugSummary.textContent = t("debug_details_title");
      debugBox.appendChild(debugSummary);

      if (one_hop) renderOverallAffinityFormulas(one_hop.cycles, debugBox);
      if (top10_total) renderTop10TotalList(t("top10_total_title", { name: formatCharacterName(target) }), top10_total, debugBox);
      if (top10_base) renderTop10List(t("top10_base_title", { name: formatCharacterName(target) }), top10_base, debugBox);
      if (top10_race) renderTop10List(t("top10_race_title", { name: formatCharacterName(target) }), top10_race, debugBox);

      debugPanel.appendChild(debugBox);
    }

    if (!timelineRendered && calendar_matrix) {
      setTimelineTab("original", t("tab_original"), calendar_matrix, [target, ...top4.map(r => r.character)], true);
      timelineRendered = true;
    }
  });
  debugPanel.hidden = debugPanel.childElementCount === 0;
}

function renderLoop(data) {
  lastRun = { type: "loop", data };
  disablePdfButton();  // modalita' "Miglior loop a 5" non produce la struttura cycles richiesta dal PDF
  results.innerHTML = renderWarning(data.warning);
  debugPanel.innerHTML = "";
  debugPanel.hidden = true;
  const h2 = document.createElement("h2");
  h2.textContent = t("loop_heading", { value: data.total_score });
  results.appendChild(h2);

  const ul = document.createElement("ul");
  data.group.forEach(member => {
    const li = document.createElement("li");
    li.textContent = formatCharacterName(member.character) + (member.is_meta_parent ? t("meta_suffix") : "");
    ul.appendChild(li);
  });
  results.appendChild(ul);

  // Salvataggi precedenti alla rotazione nel loop non hanno one_hop.
  if (data.one_hop) {
    renderOneHop(data.one_hop, results);
    if (data.one_hop.first_cycle_races) renderFirstCycleRaces(data.one_hop.first_cycle_races, results);
  }

  resetTimelineTabs();
  setTimelineTab("original", t("tab_original"), data.calendar_matrix, data.group.map(m => m.character), true);
}

// Intestazione comune alle due tabelle sotto: due blocchi affiancati, ogni
// blocco ripete le stesse colonne (la colonna rank/# non ha un'intestazione,
// e' implicita). 'labels' = [nomeColonna2, nomeColonna3, nomeColonna4] (la
// prima colonna di ogni blocco e' sempre il rank, senza header).
function buildGpTableHead(labels) {
  const thead = document.createElement("thead");
  const tr = document.createElement("tr");
  const cells = labels.map(l => `<th>${l}</th>`).join("");
  tr.innerHTML = `<th></th>${cells}<th class="gp-divider"></th>${cells}`;
  thead.appendChild(tr);
  return thead;
}

// Tabella compatta per i suggerimenti nonni: sfrutta lo spazio orizzontale
// mostrando due blocchi (#, nome, affinita' per step, totale) affiancati
// invece di una lista verticale lunga -- prima meta' a sinistra, seconda
// meta' a destra, ordinate per somma decrescente, righe allineate per
// indice (non intrecciate 1,3,5.../2,4,6...).
function buildGpSuggestionsTable(suggestions) {
  const half = Math.ceil(suggestions.length / 2);
  const left = suggestions.slice(0, half);
  const right = suggestions.slice(half);
  const table = document.createElement("table");
  table.className = "gp-suggestions-table";
  table.appendChild(buildGpTableHead([t("table_header_character"), t("th_gp_affinity_steps"), t("th_gp_total")]));
  const tbody = document.createElement("tbody");
  const stepsText = s => s ? s.affinities.join(" / ") : "";
  const totalText = s => s ? s.affinities.reduce((a, b) => a + b, 0) : "";
  left.forEach((l, i) => {
    const r = right[i];
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="gp-rank">${i + 1}</td>
      <td>${formatCharacterName(l.character)}</td>
      <td class="gp-affinity">${stepsText(l)}</td>
      <td class="gp-affinity">${totalText(l)}</td>
      <td class="gp-rank gp-divider">${r ? half + i + 1 : ""}</td>
      <td>${r ? formatCharacterName(r.character) : ""}</td>
      <td class="gp-affinity">${stepsText(r)}</td>
      <td class="gp-affinity">${totalText(r)}</td>
    `;
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  return table;
}

// Tabella delle migliori COPPIE di nonni: quanto aggiungono all'Overall
// Affinity di ciascuno dei 3 step se inserite ENTRAMBE (diverso dalla
// tabella sopra, che valuta un candidato alla volta) -- stesso layout a due
// blocchi affiancati (5+5, ordinate per somma decrescente) della tabella
// sopra.
function buildGpPairSuggestionsTable(pairs) {
  const half = Math.ceil(pairs.length / 2);
  const left = pairs.slice(0, half);
  const right = pairs.slice(half);
  const table = document.createElement("table");
  table.className = "gp-suggestions-table";
  table.appendChild(buildGpTableHead([t("th_gp_pair"), t("th_gp_deltas"), t("th_gp_total")]));
  const tbody = document.createElement("tbody");
  const pairName = p => p ? `${formatCharacterName(p.gp_a)}<br>${formatCharacterName(p.gp_b)}` : "";
  const pairDelta = p => p ? p.deltas.map(d => (d >= 0 ? "+" : "") + d).join(" / ") : "";
  const pairTotal = p => p ? (p.total_delta >= 0 ? "+" : "") + p.total_delta : "";
  left.forEach((l, i) => {
    const r = right[i];
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="gp-rank">${i + 1}</td>
      <td>${pairName(l)}</td>
      <td class="gp-affinity">${pairDelta(l)}</td>
      <td class="gp-affinity">${pairTotal(l)}</td>
      <td class="gp-rank gp-divider">${r ? half + i + 1 : ""}</td>
      <td>${pairName(r)}</td>
      <td class="gp-affinity">${pairDelta(r)}</td>
      <td class="gp-affinity">${pairTotal(r)}</td>
    `;
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  return table;
}

// Anchor automatico: nota + bottone per fissare il genitore scelto (per poi
// aggiungere nonni/spark) + tabella delle alternative, ognuna rilanciabile.
function setRentalAnchor(anchor, rerun) {
  rentalAnchorSelect.value = anchor;
  buildRentalSparkPanel();
  if (rerun) runQuery();
  else document.getElementById("rental-field").scrollIntoView({ behavior: "smooth", block: "start" });
}

function buildRentalAutoBox(data) {
  const box = document.createElement("div");
  box.className = "rental-auto-box";
  const note = document.createElement("p");
  note.className = "field-intro";
  note.textContent = t("rental_auto_chosen");
  box.appendChild(note);
  const useBtn = document.createElement("button");
  useBtn.type = "button";
  useBtn.textContent = t("rental_use_anchor", { name: formatCharacterName(data.anchor) });
  useBtn.addEventListener("click", () => setRentalAnchor(data.anchor, false));
  box.appendChild(useBtn);
  return box;
}

function buildRentalAlternatives(data) {
  const box = document.createElement("div");
  box.className = "rental-alternatives";
  if ((data.anchor_alternatives || []).length) {
    const label = document.createElement("p");
    label.textContent = t("rental_alternatives_label");
    box.appendChild(label);
    const table = document.createElement("table");
    table.className = "gp-suggestions-table";
    table.createTHead().innerHTML = `<tr><th></th><th>${t("th_rental_anchor")}</th>` +
      `<th>${t("th_rental_rotation")}</th><th>${t("rental_total_label")}</th><th></th></tr>`;
    const tbody = document.createElement("tbody");
    data.anchor_alternatives.forEach((alt, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="gp-rank">${i + 2}</td>
        <td>${formatCharacterName(alt.anchor)}</td>
        <td>${alt.members.map(formatCharacterName).join(", ")}</td>
        <td class="gp-affinity">${alt.total_loop_affinity}</td>
        <td></td>`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = t("rental_show_loop");
      btn.addEventListener("click", () => setRentalAnchor(alt.anchor, true));
      tr.lastElementChild.appendChild(btn);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    box.appendChild(table);
  }
  return box;
}

function renderRentalResult(data) {
  if (data.veteran_mode) return renderRentalVeteranResult(data);
  lastRun = { type: "rental", data };
  disablePdfButton();  // il rental loop non produce la struttura richiesta dal PDF (fuori scope)
  results.innerHTML = renderWarning(data.warning);
  debugPanel.innerHTML = "";
  debugPanel.hidden = true;

  const headingRow = document.createElement("div");
  headingRow.className = "section-heading-row";
  const h2 = document.createElement("h2");
  h2.textContent = t("rental_heading", { name: formatCharacterName(data.anchor) });
  headingRow.appendChild(h2);
  headingRow.appendChild(buildInspirationLegend());
  results.appendChild(headingRow);

  if (data.anchor_auto) results.appendChild(buildRentalAutoBox(data));

  if (!data.gp_known) {
    const note = document.createElement("p");
    note.className = "warning";
    note.textContent = t("rental_partial_note");
    results.appendChild(note);
  }

  const totalLine = document.createElement("p");
  totalLine.className = "total-loop-affinity";
  totalLine.innerHTML = `${t("rental_total_label")}: <strong>${data.total_loop_affinity}</strong>`;
  results.appendChild(totalLine);

  results.appendChild(
    layoutMode === "classic" ? buildCycleTable(data.cycles) : buildGenealogyCards(data.cycles),
  );
  buildIndependentTrainingSection(data.cycles, results);

  const hasSingle = data.gp_suggestions && data.gp_suggestions.length;
  const hasPairs = data.gp_pair_suggestions && data.gp_pair_suggestions.length;
  if (hasSingle || hasPairs) {
    const row = document.createElement("div");
    row.className = "gp-suggestions-row";
    if (hasSingle) {
      const box = document.createElement("div");
      const label = document.createElement("p");
      label.textContent = t("rental_gp_suggestions_label");
      box.appendChild(label);
      box.appendChild(buildGpSuggestionsTable(data.gp_suggestions));
      row.appendChild(box);
    }
    if (hasPairs) {
      const box2 = document.createElement("div");
      const label2 = document.createElement("p");
      label2.textContent = t("rental_gp_pairs_label");
      box2.appendChild(label2);
      box2.appendChild(buildGpPairSuggestionsTable(data.gp_pair_suggestions));
      row.appendChild(box2);
    }
    results.appendChild(row);
  }
  if (data.anchor_auto) results.appendChild(buildRentalAlternatives(data));

  resetTimelineTabs();
  // colonne: i 3 posseduti della rotazione, poi l'anchor per ultimo con un
  // separatore visivo (vedi setTimelineTab/buildTimelineContent, col-separator)
  const timelineMembers = [...data.members, data.anchor];
  setTimelineTab("original", t("tab_original"), data.calendar_matrix, timelineMembers, true, timelineMembers.length - 1);
}

// --- Rental modalita' Veterani (fase 6, 2026-12-04) -----------------------
// Due tab: miglior veterano posseduto e miglior prestito (uma.moe), ognuno col
// suo loop, la classifica dei veterani migliori e il calendario. "Mostra
// loop" ricalcola solo quel veterano (veteran_ids = [id]) e tiene la
// classifica e l'altro tab del calcolo completo.
let rentalVeteranTab = "owned";
let rentalVeteranOverride = null;  // {group, id}: prossimo runQuery = un solo veterano

function veteranNameById(id) {
  const v = veteransCache.find(x => x.id === id);
  return v ? v.name : id;
}

function renderRentalVeteranResult(data) {
  lastRun = { type: "rental", data };
  disablePdfButton();
  results.innerHTML = renderWarning(data.warning);
  debugPanel.innerHTML = "";
  debugPanel.hidden = true;

  const tabs = document.createElement("div");
  tabs.className = "ace-tabs rental-veteran-tabs";
  tabs.setAttribute("role", "tablist");
  const content = document.createElement("div");
  ["owned", "borrowed"].forEach(group => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ace-tab-button";
    btn.setAttribute("role", "tab");
    btn.dataset.group = group;
    btn.textContent = t(`rental_tab_${group}`);
    btn.addEventListener("click", () => {
      rentalVeteranTab = group;
      showTab();
    });
    tabs.appendChild(btn);
  });
  function showTab() {
    tabs.querySelectorAll("button").forEach(b => {
      const on = b.dataset.group === rentalVeteranTab;
      b.classList.toggle("mode-tab-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderRentalVeteranGroup(data, rentalVeteranTab, content);
  }
  results.appendChild(tabs);
  results.appendChild(content);
  showTab();
}

function renderRentalVeteranGroup(data, group, container) {
  container.innerHTML = "";
  resetTimelineTabs();
  const block = data[group];
  if (!block) {
    const note = document.createElement("p");
    note.className = "warning";
    note.textContent = t(`rental_no_${group}`);
    container.appendChild(note);
    return;
  }
  // classifica del calcolo completo: migliore + alternative (tenuta da "Mostra loop")
  if (!block.ranking) {
    block.ranking = [block, ...(block.alternatives || [])].map(r => ({
      veteran_id: r.veteran_id, anchor: r.anchor, members: r.members, total_loop_affinity: r.total_loop_affinity,
    }));
  }

  const headingRow = document.createElement("div");
  headingRow.className = "section-heading-row";
  const h2 = document.createElement("h2");
  h2.textContent = t("rental_heading", { name: formatCharacterName(block.anchor) });
  headingRow.appendChild(h2);
  headingRow.appendChild(buildInspirationLegend());
  container.appendChild(headingRow);

  const vetLine = document.createElement("p");
  vetLine.className = "field-intro";
  const gps = [block.anchor_gp_a, block.anchor_gp_b].filter(Boolean).map(formatCharacterName).join(", ");
  vetLine.textContent = t("rental_veteran_line", { name: veteranNameById(block.veteran_id), gps: gps || "—" });
  container.appendChild(vetLine);

  const totalLine = document.createElement("p");
  totalLine.className = "total-loop-affinity";
  totalLine.innerHTML = `${t("rental_total_label")}: <strong>${block.total_loop_affinity}</strong>`;
  container.appendChild(totalLine);

  container.appendChild(
    layoutMode === "classic" ? buildCycleTable(block.cycles) : buildGenealogyCards(block.cycles),
  );
  buildIndependentTrainingSection(block.cycles, container);
  container.appendChild(buildRentalVeteranRanking(block, group));

  const timelineMembers = [...block.members, block.anchor];
  setTimelineTab("original", t("tab_original"), block.calendar_matrix, timelineMembers, true, timelineMembers.length - 1);
}

function buildRentalVeteranRanking(block, group) {
  const box = document.createElement("div");
  box.className = "rental-alternatives";
  if (block.ranking.length < 2) return box;
  const label = document.createElement("p");
  label.textContent = t("rental_veteran_ranking_label");
  box.appendChild(label);
  const table = document.createElement("table");
  table.className = "gp-suggestions-table";
  table.createTHead().innerHTML = `<tr><th></th><th>${t("th_rental_veteran")}</th>` +
    `<th>${t("th_rental_rotation")}</th><th>${t("rental_total_label")}</th><th></th></tr>`;
  const tbody = document.createElement("tbody");
  block.ranking.forEach((row, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="gp-rank">${i + 1}</td>
      <td></td>
      <td>${row.members.map(formatCharacterName).join(", ")}</td>
      <td class="gp-affinity">${row.total_loop_affinity}</td>
      <td></td>`;
    tr.children[1].textContent = veteranNameById(row.veteran_id);  // nome scelto dall'utente: testo, non HTML
    if (row.veteran_id === block.veteran_id) {
      tr.lastElementChild.textContent = t("rental_veteran_shown");
    } else {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = t("rental_show_loop");
      btn.addEventListener("click", () => {
        rentalVeteranOverride = { group, id: row.veteran_id };
        runQuery();
      });
      tr.lastElementChild.appendChild(btn);
    }
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  box.appendChild(table);
  return box;
}

// Levetta del rental: con Veterani genitore, nonni e pink spark vengono dal
// veterano, quindi si nascondono (valori tenuti); restano i fissi.
function updateRentalVeteranState() {
  const veterans = rentalSuggest.mode === "veterans";
  document.getElementById("rental-character-inputs").hidden = veterans;
  document.getElementById("rental-spark-panel").hidden = veterans;
  rentalField.querySelector('[data-i18n="rental_intro"]').hidden = veterans;
}

// Un ace + i suoi 6 antenati e' esattamente un "ciclo" (vedi ace_planner.py):
// data.cycles ha lo STESSO formato di quelli di /api/top4 e /api/rental_loop,
// quindi si riusano buildCycleTable/buildGenealogyCards senza modifiche.
function renderAcePlan(data) {
  lastRun = { type: "ace", data };
  disablePdfButton();  // il piano ace non produce la struttura richiesta dal PDF (fuori scope, come loop/rental)
  results.innerHTML = renderWarning(data.warning);
  debugPanel.innerHTML = "";
  debugPanel.hidden = true;

  const h2 = document.createElement("h2");
  h2.textContent = t("ace_heading");
  results.appendChild(h2);

  const totalLine = document.createElement("p");
  totalLine.className = "total-loop-affinity";
  totalLine.innerHTML = `${t("ace_total_label")}: <strong>${data.total_affinity}</strong>`;
  results.appendChild(totalLine);

  // Alberi e affinita' stanno nelle tab degli ace (renderAceTree); nel layout
  // classico resta anche la tabella dei cicli.
  if (layoutMode === "classic") results.appendChild(buildCycleTable(data.cycles));
  const hint = document.createElement("p");
  hint.className = "field-intro";
  hint.textContent = t("ace_results_hint");
  results.appendChild(hint);
  scheduleAceRender();

  resetTimelineTabs();  // nessun calendario per il piano ace (v1): pannello a placeholder
}

async function runQuery() {
  const mode = currentMode;
  const calendarMode = currentCalendar;
  const globalOnly = globalOnlyCheckbox.checked;
  const owned = getOwnedSelection();
  const minAptitude = getMinAptitude();
  const itThreshold = getIndependentTrainingThreshold();
  const override = mode === "rental" ? rentalVeteranOverride : null;
  rentalVeteranOverride = null;
  const veteranIds = override ? [override.id] : (mode === "rental" ? rentalSuggest.getIds() : null);
  let waitKey = "calc_in_progress";
  if (mode === "rental" && !override) {
    if (veteranIds) waitKey = "rental_calc_veterans";
    else if (!rentalAnchorSelect.value) waitKey = "rental_calc_auto";
  }
  results.innerHTML = `<p class="placeholder">${t(waitKey)}</p>`;
  // Niente doppio invio durante il calcolo; aria-busy per gli screen reader.
  runButton.disabled = true;
  results.setAttribute("aria-busy", "true");

  try {
    if (mode === "top4") {
      // ID esatto della variante risolta (mai il nome base, che il server
      // potrebbe risolvere ad ambiguita' su piu' varianti -- vedi
      // getResolvedCharacter/buildAptitudeOverridePanel): garantisce che
      // venga eseguita SOLO la variante scelta dall'utente, mai entrambe.
      const character = getResolvedCharacter();
      const resp = await fetch("/api/top4", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          character, mode: calendarMode, global_only: globalOnly, owned,
          min_aptitude: minAptitude, debug: debugCheckbox.checked,
          independent_training_threshold: itThreshold,
          aptitude_override: getAptitudeOverride(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(translateServerMessage(data.error) || t("error_unknown"));
      renderTop4(data);
    } else if (mode === "loop") {
      const mustInclude = getMustInclude();
      const resp = await fetch("/api/loop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: calendarMode, global_only: globalOnly, owned, min_aptitude: minAptitude,
          must_include: mustInclude,
          independent_training_threshold: itThreshold,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(translateServerMessage(data.error) || t("error_unknown"));
      renderLoop(data);
    } else if (mode === "rental") {
      const resp = await fetch("/api/rental_loop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: calendarMode, global_only: globalOnly, owned, min_aptitude: minAptitude,
          anchor: rentalAnchorSelect.value,
          anchor_gp_a: rentalGpASelect.value, anchor_gp_b: rentalGpBSelect.value,
          fixed_members: getRentalFixedMembers(),
          independent_training_threshold: itThreshold,
          anchor_spark_plan: getRentalSparkInput(),
          veteran_ids: veteranIds,
        }),
      });
      let data = await resp.json();
      if (!resp.ok) throw new Error(translateServerMessage(data.error) || t("error_unknown"));
      if (override && lastRun && lastRun.type === "rental" && lastRun.data.veteran_mode) {
        // un solo veterano: l'altro tab e la classifica restano quelli del calcolo completo
        const previous = lastRun.data[override.group];
        const block = data[override.group];
        data = { ...lastRun.data, [override.group]: block && { ...block, ranking: previous && previous.ranking } };
        rentalVeteranTab = override.group;
      } else if (data.veteran_mode) {
        rentalVeteranTab = data.owned || !data.borrowed ? "owned" : "borrowed";
      }
      renderRentalResult(data);
    } else if (mode === "ace") {
      const { aces, slots } = getAcePayload();
      const resp = await fetch("/api/ace_plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aces, mode: calendarMode, global_only: globalOnly, owned, min_aptitude: minAptitude,
          slots, veteran_ids: aceSuggest.getIds(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(translateServerMessage(data.error) || t("error_unknown"));
      aceResult = data;
      renderAcePlan(data);
    }
  } catch (err) {
    // Stile d'errore distinto dal placeholder vuoto (prima erano identici).
    results.innerHTML = `<p class="error-message" role="alert">${t("error_prefix", { message: err.message })}</p>`;
  } finally {
    runButton.disabled = false;
    results.removeAttribute("aria-busy");
  }
}

runButton.addEventListener("click", runQuery);

// --- Salvataggio/caricamento JSON (2026-08-01) -----------------------------
// Obiettivo: al caricamento la schermata deve apparire ESATTAMENTE come al
// momento del salvataggio. Approccio: invece di duplicare la logica di
// rendering in un secondo "motore di ripristino" parallelo, il caricamento
// RIUSA le stesse funzioni di rendering gia' esistenti:
//   - controlli (mode/calendario/filtri/posseduti/lingua) -> riassegnati
//     direttamente agli elementi del form.
//   - risultati principali (top4/loop) -> renderTop4(data)/renderLoop(data),
//     le stesse funzioni gia' usate per il cambio lingua (vedi langToggle):
//     data e' l'intera risposta "congelata" del server al momento della
//     ricerca, quindi il rendering e' bit-per-bit identico.
//   - pannello spark (Modalita' A/B, se presenti): l'input dell'utente viene
//     riletto direttamente dal DOM al salvataggio (collectSparkPanelState) e
//     ririempito simulando le stesse interazioni che l'utente farebbe
//     (dispatchEvent di change/input, click sul bottone "Aggiungi") --
//     nessuna duplicazione della logica interna di buildSparkCycleBox/
//     buildSignatureSparkSection. Il risultato calcolato di /api/pink_spark
//     (se presente) e' anch'esso "congelato" e ridisegnato con la stessa
//     renderSparkResultData usata dal calcolo live, senza richiamare il
//     server (cosi' il salvataggio resta valido anche se i dati di gioco
//     cambiano nel frattempo).

function defaultSaveName() {
  const d = new Date();
  const pad = n => String(n).padStart(2, "0");
  return `Save_${d.getFullYear()}_${pad(d.getMonth() + 1)}_${pad(d.getDate())}`;
}

function collectSparkPanelState(panel) {
  const modeAPlan = collectSparkPlan(panel);  // {cicloStr: {categoria: stelle}}
  const modeBPlan = {};
  panel.querySelectorAll(".spark-b-assignment-list li").forEach(li => {
    modeBPlan[li.dataset.character] = { [li.dataset.category]: Number(li.dataset.stars) };
  });
  const resultBox = panel.querySelector(".spark-result");
  return {
    target: panel.dataset.target,
    mode_a_plan: modeAPlan,
    mode_b_plan: modeBPlan,
    result: resultBox ? (resultBox._sparkResultData || null) : null,
  };
}

function collectAllSparkPanels() {
  return Array.from(document.querySelectorAll(".spark-panel")).map(collectSparkPanelState);
}

function buildSaveData() {
  return {
    app: "uma_legacy_loop_tool_save",
    version: 1,
    saved_at: new Date().toISOString(),
    lang: currentLang,
    controls: {
      mode: currentMode,
      calendar_mode: currentCalendar,
      global_only: globalOnlyCheckbox.checked,
      debug: debugCheckbox.checked,
      owned: getOwnedSelection(),
      owned_sort: ownedSortSelect.value,
      owned_sort_descending: ownedSortDescending,
      character: characterSelect.value,
      must_include: getMustInclude(),
      min_aptitude: getMinAptitude(),
      independent_training_threshold: independentTrainingThresholdInput.value,
      rental_anchor: rentalAnchorSelect.value,
      rental_gp_a: rentalGpASelect.value,
      rental_gp_b: rentalGpBSelect.value,
      rental_fixed_members: getRentalFixedMembers(),
      ace_suggest: aceSuggest.getSave(),
      rental_suggest: rentalSuggest.getSave(),
    },
    last_run: lastRun,  // { type: "top4"|"loop", data } congelato, o null se nessuna ricerca ancora fatta
    spark_panels: collectAllSparkPanels(),
    active_timeline_tab: activeTimelineTabId,
  };
}

async function handleSaveClick() {
  const suggested = defaultSaveName();
  const input = window.prompt(t("save_filename_prompt"), suggested);
  if (input === null) return;  // annullato esplicitamente: nessun salvataggio
  const name = input.trim() || suggested;
  const filename = name.toLowerCase().endsWith(".json") ? name : `${name}.json`;

  const payload = buildSaveData();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function restoreSparkPanels(sparkPanelsState) {
  if (!Array.isArray(sparkPanelsState)) return;
  sparkPanelsState.forEach(state => {
    if (!state || !state.target) return;
    const panel = document.querySelector(`.spark-panel[data-target="${state.target}"]`);
    if (!panel) return;

    // Modalita' A: per ogni ciclo salvato, riempie le righe libere e simula
    // gli stessi eventi change/input che l'utente scatenerebbe a mano, cosi'
    // i listener gia' presenti (validazione, anteprima aptitude) fanno il
    // resto senza duplicare logica qui.
    Object.entries(state.mode_a_plan || {}).forEach(([cycleNum, plan]) => {
      const cycleBox = panel.querySelector(`.spark-cycle[data-cycle="${cycleNum}"]`);
      if (!cycleBox) return;
      const rows = Array.from(cycleBox.querySelectorAll(".spark-row"));
      Object.entries(plan).forEach(([category, stars], idx) => {
        const row = rows[idx];
        if (!row) return;
        const select = row.querySelector(".spark-category-select");
        const input = row.querySelector(".spark-star-input");
        select.value = category;
        select.dispatchEvent(new Event("change"));
        input.value = String(stars);
        input.dispatchEvent(new Event("input"));
      });
    });

    // Modalita' B: simula un click su "Aggiungi" per ogni spark firma
    // salvata -- stesso identico codice del click reale (vedi addButton in
    // buildSignatureSparkSection), nessuno stato interno riscritto a mano.
    const charSelect = panel.querySelector(".spark-b-character-select");
    const catSelect = panel.querySelector(".spark-b-category-select");
    const starInput = panel.querySelector(".spark-b-star-input");
    const addButton = panel.querySelector(".spark-b-add-button");
    if (charSelect && catSelect && starInput && addButton) {
      Object.entries(state.mode_b_plan || {}).forEach(([character, plan]) => {
        const [category, stars] = Object.entries(plan)[0];
        charSelect.value = character;
        catSelect.value = category;
        starInput.value = String(stars);
        addButton.click();
      });
    }

    if (state.result) {
      const resultBox = panel.querySelector(".spark-result");
      renderSparkResultData(resultBox, state.result, { activateTimeline: false });
    }
  });
}

async function restoreFromSave(save) {
  if (!save || typeof save !== "object") {
    throw new Error(t("load_error", { message: "JSON non valido" }));
  }

  if (save.lang === "it" || save.lang === "en") {
    currentLang = save.lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch (err) {
      // localStorage non disponibile: non bloccante.
    }
  }

  const controls = save.controls || {};
  if (MODES.includes(controls.mode)) currentMode = controls.mode;
  if (CALENDARS.includes(controls.calendar_mode)) currentCalendar = controls.calendar_mode;
  if (typeof controls.global_only === "boolean") globalOnlyCheckbox.checked = controls.global_only;
  if (typeof controls.debug === "boolean") debugCheckbox.checked = controls.debug;
  if (typeof controls.owned_sort_descending === "boolean") ownedSortDescending = controls.owned_sort_descending;
  if (controls.owned_sort) ownedSortSelect.value = controls.owned_sort;
  if (Array.isArray(controls.owned)) ownedSelection = new Set(controls.owned);

  await charactersLoadedPromise;  // le select dei personaggi devono essere popolate prima di assegnare i loro valori

  updateFieldVisibility();
  applyCalendarTabButtons();
  applyStaticTranslations();
  renderOwnedList();
  populateMustIncludeSelects();
  renderCharacterSelect();
  savePersistedSettings();

  if (controls.character) characterSelect.value = controls.character;
  buildAptitudeOverridePanel();  // override mai salvato/ripristinato (temporaneo per definizione): riparte vuoto per il personaggio ripristinato
  if (Array.isArray(controls.must_include)) {
    controls.must_include.forEach((name, i) => {
      if (mustIncludeSelects[i]) mustIncludeSelects[i].value = name;
    });
  }
  if (controls.min_aptitude) {
    minAptitudeSelects.forEach(select => {
      if (controls.min_aptitude[select.dataset.category]) {
        select.value = controls.min_aptitude[select.dataset.category];
      }
    });
    renderMinAptitudeTable();
  }
  if (controls.independent_training_threshold != null) {  // assente nei salvataggi vecchi: invariata
    independentTrainingThresholdInput.value = controls.independent_training_threshold;
  }
  // stringa vuota = "(automatico)"; campo assente (salvataggi vecchi) = invariato
  if (typeof controls.rental_anchor === "string") rentalAnchorSelect.value = controls.rental_anchor;
  if (controls.rental_gp_a) rentalGpASelect.value = controls.rental_gp_a;
  if (controls.rental_gp_b) rentalGpBSelect.value = controls.rental_gp_b;
  if (Array.isArray(controls.rental_fixed_members)) {
    controls.rental_fixed_members.forEach((name, i) => {
      if (rentalFixedSelects[i]) rentalFixedSelects[i].value = name;
    });
  }
  [...mustIncludeSelects, ...rentalFixedSelects].forEach(fitSelectFont);
  buildRentalSparkPanel();  // piano spark mai salvato/ripristinato (temporaneo per definizione): riparte vuoto
  await aceSuggest.restore(controls.ace_suggest);
  await rentalSuggest.restore(controls.rental_suggest);

  if (save.last_run && save.last_run.type === "top4") {
    renderTop4(save.last_run.data);
    restoreSparkPanels(save.spark_panels);
  } else if (save.last_run && save.last_run.type === "loop") {
    renderLoop(save.last_run.data);
  } else if (save.last_run && save.last_run.type === "rental") {
    renderRentalResult(save.last_run.data);
  } else {
    lastRun = null;
    disablePdfButton();
    results.innerHTML = `<p class="placeholder">${t("placeholder_results")}</p>`;
    resetTimelineTabs();
  }

  if (save.active_timeline_tab && timelineTabs.some(tab => tab.id === save.active_timeline_tab)) {
    activeTimelineTabId = save.active_timeline_tab;
    renderTimelinePanel();
  }
}

function handleLoadFile(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const save = JSON.parse(reader.result);
      await restoreFromSave(save);
    } catch (err) {
      results.innerHTML = `<p class="placeholder">${t("load_error", { message: err.message })}</p>`;
    }
  };
  reader.onerror = () => {
    results.innerHTML = `<p class="placeholder">${t("load_error", { message: reader.error })}</p>`;
  };
  reader.readAsText(file);
}

// Import/export della selezione posseduti compatibile col Collection
// Tracker di Gametora (gametora.com/umamusume/collection-tracker, "Backup" >
// Export/Import, formato verificato dal vivo il 2026-08-12). Le mappe
// tid <-> nostro ID interno arrivano da data_updater (Fonte 5), rigenerate
// insieme al resto dei dati ogni 24 ore -- crescono da sole man mano che il
// tool traccia piu' personaggi/varianti.
// gametoraTidMap: abbinamento ESATTO (stessa variante/costume tracciata).
// gametoraTidFallbackMap: SOLO per tid assenti da gametoraTidMap ma il cui
//   personaggio e' comunque tracciato sotto un'altra variante -- caso reale
//   segnalato dall'utente: possedere su Gametora solo "Rice Shower
//   Halloween" (non tracciata separatamente da questo tool) non faceva
//   risultare posseduta nemmeno "Rice Shower" base, pur essendo la STESSA
//   umamusume ai fini di aptitude/carriera del looping.
// gametoraTidNames: nome leggibile per OGNI tid conosciuto, usato solo per
//   mostrare all'utente le carte rimaste comunque irrisolte (vedi
//   handleGametoraImportFile).
let gametoraTidMap = {};
let gametoraTidFallbackMap = {};
let gametoraTidNames = {};
let gametoraIdToTid = {};   // inverso di gametoraTidMap, per l'export

async function loadGametoraTidMap() {
  try {
    const [mapResp, fallbackResp, namesResp] = await Promise.all([
      fetch("/api/data/gametora_tid_map"),
      fetch("/api/data/gametora_tid_fallback_map"),
      fetch("/api/data/gametora_tid_names"),
    ]);
    gametoraTidMap = await mapResp.json();
    gametoraTidFallbackMap = await fallbackResp.json();
    gametoraTidNames = await namesResp.json();
  } catch (err) {
    // rete assente: import/export restano no-op, mai un errore bloccante all'avvio
    gametoraTidMap = {};
    gametoraTidFallbackMap = {};
    gametoraTidNames = {};
  }
  gametoraIdToTid = {};
  Object.entries(gametoraTidMap).forEach(([tid, id]) => { gametoraIdToTid[id] = tid; });
}
const gametoraTidMapLoadedPromise = loadGametoraTidMap();

// Ultima collezione importata da / esportata per Gametora (2026-11-22), nel
// browser come i posseduti: "Ripristina" preferisce l'import, altrimenti l'export.
const GAMETORA_SNAPSHOT_KEY = "uma_tool_gametora_collection_v1";

function readGametoraSnapshots() {
  try {
    return JSON.parse(localStorage.getItem(GAMETORA_SNAPSHOT_KEY)) || {};
  } catch (err) {
    return {};
  }
}

function saveGametoraSnapshot(kind) {
  const snapshots = readGametoraSnapshots();
  snapshots[kind] = { owned: Array.from(ownedSelection), at: new Date().toISOString() };
  try {
    localStorage.setItem(GAMETORA_SNAPSHOT_KEY, JSON.stringify(snapshots));
  } catch (err) {
    // localStorage non disponibile: non bloccante, come savePersistedSettings.
  }
}

function restoreGametoraCollection() {
  const snapshots = readGametoraSnapshots();
  const kind = snapshots.import ? "import" : (snapshots.export ? "export" : null);
  if (!kind) {
    showGametoraImportStatus(t("gametora_restore_none"));
    return;
  }
  const { owned, at } = snapshots[kind];
  ownedSelection = new Set(owned);  // SOSTITUISCE la selezione attuale, come l'import
  renderOwnedList();
  ownedSelectionChanged();
  renderGametoraSkippedList([]);
  showGametoraImportStatus(t(`gametora_restore_${kind}`, {
    date: new Date(at).toLocaleString(currentLang === "it" ? "it-IT" : "en-GB"), count: owned.length,
  }));
}

function handleGametoraExportClick() {
  saveGametoraSnapshot("export");
  const charCards = {};
  ownedSelection.forEach(id => {
    const tid = gametoraIdToTid[id];
    // Le stelle (limit break) non sono un concetto tracciato da questo tool:
    // valore fisso, ignorato sia da noi in lettura sia (verificato) da
    // Gametora per un import "Trainees" -- conta solo la presenza della chiave.
    if (tid) charCards[tid] = 3;
  });
  const payload = {
    app: "gametora", game: "umamusume", type: "collection", version: 4,
    timestamp: new Date().toISOString(),
    servers: { en: { charCards } },
  };
  const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "gametora_collection_export.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function showGametoraImportStatus(message) {
  gametoraImportStatus.textContent = message;
  gametoraImportStatus.hidden = false;
}

// Elenco puntato multicolonna delle carte Gametora rimaste irrisolte anche
// dopo il fallback (nessuna riga tracciata, nemmeno di un'altra variante,
// per quel personaggio) -- richiesto dall'utente per capire A COLPO D'OCCHIO
// cosa e' stato ignorato, invece di un semplice conteggio.
function renderGametoraSkippedList(skippedTids) {
  if (skippedTids.length === 0) {
    gametoraImportSkipped.hidden = true;
    gametoraImportSkippedList.innerHTML = "";
    return;
  }
  gametoraImportSkippedList.innerHTML = "";
  skippedTids.forEach(tid => {
    const li = document.createElement("li");
    li.textContent = gametoraTidNames[tid] || tid;
    gametoraImportSkippedList.appendChild(li);
  });
  gametoraImportSkipped.hidden = false;
}

async function handleGametoraImportFile(file) {
  await gametoraTidMapLoadedPromise;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      const charCards = data && data.servers && data.servers.en && data.servers.en.charCards;
      if (!charCards || typeof charCards !== "object") {
        throw new Error("formato non riconosciuto (atteso un export \"Trainees\" del Collection Tracker di Gametora)");
      }
      const tids = Object.keys(charCards);
      const matched = new Set();
      const skippedTids = [];
      tids.forEach(tid => {
        // abbinamento esatto prima, poi il fallback (stessa umamusume sotto
        // un'altra variante non tracciata separatamente) -- solo se nessuno
        // dei due risolve, la carta resta davvero irrisolta.
        const id = gametoraTidMap[tid] || gametoraTidFallbackMap[tid];
        if (id) matched.add(id);
        else skippedTids.push(tid);
      });
      ownedSelection = matched;  // SOSTITUISCE la selezione attuale (scelta confermata dall'utente)
      renderOwnedList();
      ownedSelectionChanged();
      saveGametoraSnapshot("import");
      renderGametoraSkippedList(skippedTids);
      showGametoraImportStatus(t("gametora_import_success", { count: matched.size, unmatched: skippedTids.length }));
    } catch (err) {
      showGametoraImportStatus(t("gametora_import_error", { message: err.message }));
      renderGametoraSkippedList([]);
    }
  };
  reader.onerror = () => {
    showGametoraImportStatus(t("gametora_import_error", { message: reader.error }));
  };
  reader.readAsText(file);
}

saveButton.addEventListener("click", handleSaveClick);
loadButton.addEventListener("click", () => loadFileInput.click());
pdfButton.addEventListener("click", () => {
  if (pdfContext) handleGeneratePdf(pdfContext.oneHop, pdfContext.target, pdfContext.resultBox, pdfStatus);
});

autoUpdateCheckbox.addEventListener("change", () => {
  fetch("/api/auto_update_setting", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ enabled: autoUpdateCheckbox.checked }),
  });
});

// Chiave API uma.moe (Impostazioni): il server la verifica prima di salvarla e
// non la rimanda mai intera, solo le ultime 4 cifre.
const umamoeKeyInput = document.getElementById("umamoe-key-input");
const umamoeKeySaveButton = document.getElementById("umamoe-key-save-button");
const umamoeKeyRemoveButton = document.getElementById("umamoe-key-remove-button");
const umamoeKeyStatus = document.getElementById("umamoe-key-status");

var lastUmamoeKeyState = null;  // var: letta dal cambio lingua, definito prima di questa riga

function showUmamoeKeyState(data, verified = false) {
  lastUmamoeKeyState = [data, verified];
  umamoeKeyStatus.textContent = data.has_key
    ? t(verified ? "umamoe_key_verified" : "umamoe_key_saved", { last4: data.last4 }) : t("umamoe_key_none");
  umamoeKeyRemoveButton.hidden = !data.has_key;
}

async function saveUmamoeKey(key) {
  umamoeKeySaveButton.disabled = true;
  umamoeKeyStatus.textContent = t("umamoe_key_checking");
  try {
    const resp = await fetch("/api/umamoe_key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      umamoeKeyStatus.textContent = translateServerMessage(data.error) || t("error_unknown");
      return;
    }
    umamoeKeyInput.value = "";
    showUmamoeKeyState(data, true);
  } finally {
    umamoeKeySaveButton.disabled = false;
  }
}

fetch("/api/umamoe_key").then(r => r.json()).then(showUmamoeKeyState).catch(() => {});
umamoeKeySaveButton.addEventListener("click", () => {
  if (umamoeKeyInput.value.trim()) saveUmamoeKey(umamoeKeyInput.value.trim());
});
umamoeKeyInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && umamoeKeyInput.value.trim()) saveUmamoeKey(umamoeKeyInput.value.trim());
});
umamoeKeyRemoveButton.addEventListener("click", () => {
  if (confirm(t("umamoe_key_remove_confirm"))) saveUmamoeKey("");
});

// --- Modal genitori meta (personalizzabile da UI, persistito sul server) --
// Stato di lavoro separato da qualunque altra cosa: si ricarica da
// /api/meta_parents ogni volta che il modal si apre, cosi' Annulla scarta
// davvero le modifiche non salvate (basta non richiamare renderMetaParentsList
// dopo una chiusura senza salvare).
let metaParentsSelection = new Set();

function renderMetaParentsList() {
  const sorted = [...allCharactersData].sort((a, b) => a.character.localeCompare(b.character));
  metaParentsList.innerHTML = "";
  sorted.forEach(c => {
    const id = `meta-parent-cb-${c.character}`;
    const wrapper = document.createElement("label");
    wrapper.setAttribute("for", id);
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = id;
    checkbox.value = c.character;
    checkbox.checked = metaParentsSelection.has(c.character);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) metaParentsSelection.add(c.character);
      else metaParentsSelection.delete(c.character);
    });
    wrapper.appendChild(checkbox);
    wrapper.appendChild(document.createTextNode(formatCharacterName(c.character)));
    metaParentsList.appendChild(wrapper);
  });
}

async function openMetaParentsModal() {
  metaParentsError.hidden = true;
  await charactersLoadedPromise;
  const resp = await fetch("/api/meta_parents");
  const data = await resp.json();
  metaParentsSelection = new Set(data.characters || []);
  renderMetaParentsList();
  metaParentsModal.hidden = false;
}

function closeMetaParentsModal() {
  metaParentsModal.hidden = true;
}

metaParentsOpenButton.addEventListener("click", openMetaParentsModal);
metaParentsCancelButton.addEventListener("click", closeMetaParentsModal);
metaParentsSelectAllButton.addEventListener("click", () => {
  allCharactersData.forEach(c => metaParentsSelection.add(c.character));
  renderMetaParentsList();
});
metaParentsSelectNoneButton.addEventListener("click", () => {
  metaParentsSelection.clear();
  renderMetaParentsList();
});
metaParentsSaveButton.addEventListener("click", async () => {
  const resp = await fetch("/api/meta_parents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ characters: Array.from(metaParentsSelection) }),
  });
  const data = await resp.json();
  if (!resp.ok) {
    metaParentsError.textContent = translateServerMessage(data.error) || t("error_unknown");
    metaParentsError.hidden = false;
    return;
  }
  closeMetaParentsModal();
});
metaParentsModal.addEventListener("click", event => {
  if (event.target === metaParentsModal) closeMetaParentsModal();  // click fuori dal box chiude, come i popover
});

// --- Veterani (2026-08-14): libreria PERMANENTE di genitori/nonni con le
// proprie spark (persistita server-side in data/veterans.json, vedi
// veterans.py/app.py), riusabile su più piani ace/loop diversi -- diversa
// dal piano spark v3 (aptitude_inheritance.py), che è per-ciclo e transiente.
// Flusso di selezione spark richiesto esplicitamente dall'utente: si sceglie
// la spark UNA volta (menu diviso race/white, alfabetico), poi si applica a
// più veterani insieme, con le stelle scelte per ciascuno -- non una
// selezione ripetuta per veterano.
let veteransCache = [];
const sparkCatalog = { race: [], white: [] };
let sparkCatalogLoaded = false;

let raceLabels = {};  // race_id -> nome leggibile, per le G1 vinte dei veterani importati
let raceOrder = {};   // race_id -> posizione nel calendario (anno, mese, turno)

async function loadSparkCatalog() {
  if (sparkCatalogLoaded) return;
  const [race, white] = await Promise.all([
    fetch("/api/data/spark_race").then(r => r.json()),
    fetch("/api/data/spark_skill").then(r => r.json()),
  ]);
  sparkCatalog.race = [...race].sort((a, b) => a.name_en.localeCompare(b.name_en));
  sparkCatalog.white = [...white].sort((a, b) => a.name_en.localeCompare(b.name_en));
  const labels = await fetch("/api/race_labels").then(r => r.json());
  raceLabels = Object.fromEntries(labels);
  raceOrder = Object.fromEntries(labels.map(([id], i) => [id, i]));
  sparkCatalogLoaded = true;
}

async function saveVeteranName(veteranId, name) {
  const resp = await fetch(`/api/veterans/${veteranId}/name`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!resp.ok) return;
  veteransCache = await resp.json();
  renderVeteransList();
}

// Un genitore del veterano (= futuro nonno dell'ace): personaggio, spark e
// la sua affinita' col veterano (vedi _veteran_lineage_affinity in app.py).
function buildVeteranParentInfo(veteran, slot) {
  const parent = veteran[slot];
  const wrap = document.createElement("div");
  wrap.className = "veteran-parent-editor";
  const label = document.createElement("span");
  label.className = "veteran-parent-label";
  label.textContent = slot === "parent1" ? t("label_ace_parent1") : t("label_ace_parent2");
  wrap.appendChild(label);
  const name = document.createElement("p");
  name.className = "veteran-parent-name";
  name.textContent = parent ? formatCharacterName(parent.character) : t("opt_none");
  wrap.appendChild(name);
  if (parent) {
    const g = veteran.affinity && veteran.affinity.grandparents[slot];
    if (g) {
      const line = document.createElement("p");
      line.className = "veteran-lineage-line";
      line.textContent = t("veteran_lineage_gp", g);
      wrap.appendChild(line);
    }
  }
  return wrap;
}

// Quale veterano e' mostrato nel pannello di dettaglio (mai piu' di uno --
// bug segnalato dall'utente 2026-08-15: prima ogni veterano ripeteva
// l'intera struttura di editing in fila, illeggibile con piu' di 2-3
// salvati). null = nessuno selezionato (lista vuota).
let selectedVeteranId = null;

// Lista laterale compatta (icona + nome, click per selezionare) -- il
// dettaglio vero e proprio e' in renderVeteranDetail, chiamata alla fine.
function renderVeteransList() {
  veteransListEl.innerHTML = "";
  if (veteransCache.length === 0) {
    const p = document.createElement("p");
    p.className = "placeholder";
    p.textContent = t("veterans_empty");
    veteransListEl.appendChild(p);
    selectedVeteranId = null;
    renderVeteranDetail();
    return;
  }
  const shown = visibleVeterans();
  if (!shown.some(v => v.id === selectedVeteranId)) {
    selectedVeteranId = shown.length ? shown[0].id : null;  // selezione assente/filtrata: il primo visibile
  }
  shown.forEach(v => {
    const item = document.createElement("div");
    item.className = "veteran-list-item" + (v.id === selectedVeteranId ? " selected" : "");
    item.appendChild(buildPortraitWrap(v.character, v.card_id));
    const nameSpan = document.createElement("span");
    nameSpan.className = "veteran-list-item-name";
    nameSpan.textContent = v.name;
    nameSpan.title = v.name;  // nomi lunghi troncati con ellissi
    item.appendChild(nameSpan);
    const costumeTag = buildCostumeTag(v.card_id);
    if (costumeTag) item.appendChild(costumeTag);
    item.appendChild(buildVeteranScore(v));
    item.addEventListener("click", () => {
      selectedVeteranId = v.id;
      renderVeteransList();
    });
    veteransListEl.appendChild(item);
  });
  renderVeteranDetail();
}

// Ricerca per nome e ordinamento (2026-11-21: con l'inventario importato da
// umadump i veterani sono centinaia). Senza data/punteggio (veterani creati
// a mano) si finisce in fondo.
function visibleVeterans() {
  const query = veteransSearchInput.value.trim().toLowerCase();
  const list = veteransCache.filter(v => !query || v.name.toLowerCase().includes(query));
  const sort = veteransSortSelect.value;
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "created") list.sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
  sortVeterans(list, sort);
  return list;
}

veteransSearchInput.addEventListener("input", () => renderVeteransList());
veteransSortSelect.addEventListener("change", () => renderVeteransList());

// Ordinamenti numerici condivisi da lista e griglia: dal valore piu' alto.
function sortVeterans(list, sort) {
  if (sort === "score") list.sort((a, b) => (b.rank_score ?? -1) - (a.rank_score ?? -1));
  if (sort === "affinity") list.sort((a, b) => b.affinity.total - a.affinity.total);
  return list;
}

// Rank del gioco (1 = G ... 18 = SS+), ricavato dal punteggio dei veterani
// reali; oltre SS+ (ranghi UG e successivi) si mostra solo "UG".
const VETERAN_RANK_LABELS = ["G", "G+", "F", "F+", "E", "E+", "D", "D+", "C", "C+",
  "B", "B+", "A", "A+", "S", "S+", "SS", "SS+"];

function veteranRankLabel(rank) {
  if (!rank) return "";
  return VETERAN_RANK_LABELS[rank - 1] || "UG";
}

// Rango + punteggio, usato sia nella lista sia nell'intestazione del dettaglio.
function buildVeteranScore(v) {
  const el = document.createElement("span");
  el.className = "veteran-score";
  el.title = t("veteran_info_score", { score: v.rank_score });
  if (v.rank_score != null) {
    const rank = document.createElement("strong");
    rank.textContent = veteranRankLabel(v.rank);
    el.append(rank, ` ${v.rank_score}`);
  }
  if (v.affinity) {
    const aff = document.createElement("span");
    aff.className = "veteran-affinity";
    aff.title = t("veteran_lineage_total", { total: v.affinity.total });
    aff.textContent = t("veteran_affinity_short", { total: v.affinity.total });
    el.append(aff);
  }
  return el;
}

// Dettaglio del veterano selezionato, in sola lettura (salvo il nome, che
// distingue le copie): "Aggiungi all'ace" (lo carica come genitore dello
// slot scelto, i suoi genitori diventano i nonni) accanto a "Cancella veterano".
function renderVeteranDetail() {
  veteranDetailEl.innerHTML = "";
  const v = veteransCache.find(x => x.id === selectedVeteranId);
  document.getElementById("veteran-delete-selected-button").disabled = !v;
  if (!v) return;

  const row = document.createElement("div");
  row.className = "veteran-row";
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.className = "veteran-row-name-input";
  nameInput.value = v.name;
  nameInput.addEventListener("change", () => saveVeteranName(v.id, nameInput.value));
  row.append(nameInput);
  veteranDetailEl.appendChild(row);

  // Personaggio, punteggio e affinita' sotto il nome, come etichetta + valore.
  const stats = document.createElement("div");
  stats.className = "veteran-stats";
  const addStat = (labelKey, value, extraClass) => {
    const stat = document.createElement("div");
    stat.className = "veteran-stat";
    const label = document.createElement("span");
    label.className = "veteran-stat-label";
    label.textContent = t(labelKey);
    const val = document.createElement("span");
    val.className = "veteran-stat-value" + (extraClass ? ` ${extraClass}` : "");
    if (value instanceof Node) val.append(value); else val.textContent = value;
    stat.append(label, val);
    stats.appendChild(stat);
  };
  addStat("veteran_stat_character", formatCharacterName(v.character));
  if (v.rank_score != null) addStat("veteran_stat_score", `${veteranRankLabel(v.rank)} ${v.rank_score}`);
  if (v.affinity) addStat("veteran_stat_affinity", String(v.affinity.total), "is-affinity");
  veteranDetailEl.appendChild(stats);

  const actions = document.createElement("div");
  actions.className = "veteran-actions";
  const targetSelect = document.createElement("select");
  targetSelect.className = "veteran-ace-target";
  ["1", "2", "3"].forEach(ace => ["parent1", "parent2"].forEach(role => {
    const opt = document.createElement("option");
    opt.value = `${ace}:${role}`;
    opt.textContent = `Ace ${ace} · ${t(role === "parent1" ? "label_ace_parent1" : "label_ace_parent2")}`;
    targetSelect.appendChild(opt);
  }));
  targetSelect.value = defaultAceTarget();
  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.textContent = t("btn_veteran_add_to_ace");
  addBtn.addEventListener("click", () => {
    const [aceIndex, role] = targetSelect.value.split(":");
    addVeteranToAce(v, aceIndex, role);
  });
  actions.append(targetSelect, addBtn);
  if (v.source && v.source.type === "umamoe") {
    const refreshBtn = document.createElement("button");
    refreshBtn.type = "button";
    refreshBtn.className = "modal-button-secondary";
    refreshBtn.textContent = t("btn_veteran_umamoe_refresh");
    refreshBtn.addEventListener("click", () => refreshUmamoeVeteran(v.source.trainer_id, refreshBtn));
    const refreshAllBtn = document.createElement("button");
    refreshAllBtn.type = "button";
    refreshAllBtn.className = "modal-button-secondary";
    refreshAllBtn.textContent = t("btn_veterans_umamoe_refresh_all");
    refreshAllBtn.addEventListener("click", () => refreshAllUmamoeVeterans(refreshAllBtn));
    actions.append(refreshBtn, refreshAllBtn);
  }
  veteranDetailEl.appendChild(actions);

  const borrowed = v.source && v.source.type === "umamoe" ? v.source : null;
  if (v.created_at || v.is_locked || borrowed) {
    const info = document.createElement("div");
    info.className = "veteran-info-lines";
    const parts = [];
    if (borrowed) {
      parts.push(t("veteran_info_borrowed", { trainer: borrowed.trainer_name || "?", id: borrowed.trainer_id }));
      if (borrowed.fetched_at) parts.push(t("veteran_info_fetched", { date: borrowed.fetched_at.slice(0, 10) }));
    }
    if (v.created_at) parts.push(t("veteran_info_created", { date: v.created_at.slice(0, 10) }));
    if (v.is_locked) parts.push(t("veteran_info_locked"));
    parts.forEach(text => {  // una riga per informazione
      const line = document.createElement("p");
      line.className = "veteran-info-line";
      line.textContent = text;
      info.appendChild(line);
    });
    veteranDetailEl.appendChild(info);
  }

  const sparkBox = document.createElement("div");
  sparkBox.className = "ace-spark-summary";
  sparkBox.appendChild(buildVeteranSparkSummary(v));
  veteranDetailEl.appendChild(sparkBox);

  // G1 vinte: una volta sola, sul veterano (= futuro genitore). Tendina
  // chiusa = solo il totale; aperta = elenco in ordine di calendario.
  if (v.won_races) {
    const wins = document.createElement("details");
    wins.className = "veteran-info-line veteran-wins";
    const summary = document.createElement("summary");
    summary.textContent = `${t("veteran_won_races")}: ${v.won_races.length}`;
    wins.appendChild(summary);
    const list = document.createElement("p");
    list.textContent = v.won_races.length
      ? [...v.won_races].sort((a, b) => (raceOrder[a] ?? 1e9) - (raceOrder[b] ?? 1e9))
          .map(r => raceLabels[r] || r).join(", ")
      : t("veteran_won_races_none");
    wins.appendChild(list);
    veteranDetailEl.appendChild(wins);
  }
  const parentsTitle = document.createElement("p");
  parentsTitle.className = "veteran-parents-title";
  parentsTitle.textContent = t("veteran_parents_title");
  veteranDetailEl.appendChild(parentsTitle);

  const parentsRow = document.createElement("div");
  parentsRow.className = "veteran-parents-row";
  parentsRow.append(buildVeteranParentInfo(v, "parent1"), buildVeteranParentInfo(v, "parent2"));
  veteranDetailEl.appendChild(parentsRow);
}

function showVeteranActionWarning(message) {
  let warning = veteranDetailEl.querySelector(".veteran-action-warning");
  if (!warning) {
    warning = document.createElement("p");
    warning.className = "warning veteran-action-warning";
    warning.setAttribute("role", "alert");
    veteranDetailEl.querySelector(".veteran-actions").after(warning);
  }
  warning.textContent = message;
}

// Slot proposto per "Aggiungi all'ace": quello da cui si e' aperto il popup
// "Importa", altrimenti il primo genitore ancora vuoto (Ace 1 · Genitore 1).
let lastAceTarget = null;
function defaultAceTarget() {
  if (lastAceTarget) return lastAceTarget;
  for (const ace of ["1", "2", "3"]) {
    for (const role of ["parent1", "parent2"]) {
      if (!slotSelect(ace, role).value) return `${ace}:${role}`;
    }
  }
  return "1:parent1";
}

function addVeteranToAce(v, aceIndex, role) {
  const conflict = parentSlotConflict(v.character, aceIndex, role);
  if (conflict) {
    showVeteranActionWarning(conflict);
    return;
  }
  importVeteranIntoSlot(aceIndex, role, v);
  closeVeteransModal();
  closeVeteranImportModal();
  if (currentMode !== "ace") setMode("ace");
  setAceTab(aceIndex);
  slotSelect(aceIndex, role).closest(".ace-slot-block").scrollIntoView({ behavior: "smooth", block: "start" });
}

// Costume di ogni carta (data/card_costumes.json): {card_id: {char_id,
// costume}}, costume "" = originale. Solo per ritratti ed etichette dei
// veterani; i calcoli usano sempre 'character'.
let cardCostumes = null;

// Nomi scelti dall'utente (2026-11-22) dove quello automatico e' sbagliato;
// gli altri costumi, anche futuri, usano il codice Gametora leggibile.
const COSTUME_LABELS = {
  uaf: "UAF", gff: "GFF", larc: "L'Arc", five_point_five_anni: "5.5th Anniversary", tracen_ken: "Tracen-ken",
};

function costumeLabel(cardId) {
  const costume = cardCostumes && cardCostumes[cardId] && cardCostumes[cardId].costume;
  if (!costume) return "";
  return COSTUME_LABELS[costume] || costume.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function buildCostumeTag(cardId) {
  const label = costumeLabel(cardId);
  if (!label) return null;  // costume originale o sconosciuto: basta il ritratto
  const el = document.createElement("span");
  el.className = "costume-tag";
  el.textContent = label;
  return el;
}

async function loadVeterans() {
  if (!cardCostumes) cardCostumes = await fetch("/api/data/card_costumes").then(r => r.json()).catch(() => ({}));
  veteransCache = await fetch("/api/veterans").then(r => r.json());
  renderVeteransList();
  populateSuggestConditions();
}

async function openVeteransModal() {
  await charactersLoadedPromise;
  await loadSparkCatalog();
  await loadVeterans();
  veteransModal.hidden = false;
}

function closeVeteransModal() {
  veteransModal.hidden = true;
}

async function deleteVeteran(id) {
  await fetch(`/api/veterans/${id}`, { method: "DELETE" });
  await loadVeterans();
}

// "Cancella dal tool il veterano selezionato" (riga dei bottoni import/export).
const veteranDeleteSelectedButton = document.getElementById("veteran-delete-selected-button");
veteranDeleteSelectedButton.addEventListener("click", () => {
  const v = veteransCache.find(x => x.id === selectedVeteranId);
  if (v && confirm(t("veteran_delete_confirm", { name: v.name }))) deleteVeteran(v.id);
});

veteransOpenButton.addEventListener("click", openVeteransModal);
veteransCloseButton.addEventListener("click", closeVeteransModal);
veteransModal.addEventListener("click", event => {
  if (event.target === veteransModal) closeVeteransModal();  // click fuori dal box chiude, come i popover
});

function showVeteransGametoraStatus(message) {
  veteransGametoraStatus.textContent = message;
  veteransGametoraStatus.hidden = false;
}

// Export/import veterani compatibile col formato di backup di Gametora
// (Backup > Veterans > Export/Import sul loro sito, vedi
// veterans_gametora.py per il formato decodificato) -- a differenza
// dell'export/import dei posseduti (client-side, tid gia' in mano), qui la
// conversione gira lato server (array posizionali non banali da
// replicare in JS senza duplicare la stessa logica).
veteransGametoraExportButton.addEventListener("click", async () => {
  const resp = await fetch("/api/veterans/export_gametora");
  const data = await resp.json();
  const count = Object.keys(data.payload.servers.en.veterans).length;
  if (count === 0) {
    showVeteransGametoraStatus(t("veterans_gametora_export_empty"));
    return;
  }
  const blob = new Blob([JSON.stringify(data.payload)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "gametora_veterans_export.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showVeteransGametoraStatus(t("veterans_gametora_export_success", { count, skipped: data.skipped.length }));
});

veteransGametoraImportButton.addEventListener("click", () => veteransGametoraImportFileInput.click());

veteransGametoraImportFileInput.addEventListener("change", () => {
  const file = veteransGametoraImportFileInput.files[0];
  veteransGametoraImportFileInput.value = "";  // permette di reimportare lo stesso file una seconda volta
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    let payload;
    try {
      payload = JSON.parse(reader.result);
    } catch (err) {
      showVeteransGametoraStatus(t("veterans_gametora_import_error", { message: err.message }));
      return;
    }
    const resp = await fetch("/api/veterans/import_gametora", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) {
      showVeteransGametoraStatus(t("veterans_gametora_import_error", { message: translateServerMessage(data.error) || t("error_unknown") }));
      return;
    }
    veteransCache = data.veterans;
    renderVeteransList();
    populateSuggestConditions();
    showVeteransGametoraStatus(t("veterans_gametora_import_success", { count: data.imported_count, skipped: data.skipped_count }));
  };
  reader.readAsText(file);
});

// Veterano in prestito da uma.moe: codice allenatore -> genitore prestabile
// (vedi /api/veterans/import_umamoe). Dialogo aperto dai bottoni accanto agli
// altri import veterani; dopo l'import mostra il dettaglio del veterano.
const umamoeImportModal = document.getElementById("umamoe-import-modal");
const umamoeImportStatus = document.getElementById("umamoe-import-status");
const veteransUmamoeInput = document.getElementById("veterans-umamoe-trainer-input");
const veteransUmamoeButton = document.getElementById("veterans-umamoe-import-button");

function showUmamoeImportStatus(message) {
  umamoeImportStatus.textContent = message;
  umamoeImportStatus.hidden = !message;
}

function closeUmamoeImportModal() {
  umamoeImportModal.hidden = true;
}

document.querySelectorAll(".umamoe-import-open-button").forEach(btn => btn.addEventListener("click", () => {
  veteransUmamoeInput.value = "";
  showUmamoeImportStatus("");
  umamoeImportModal.hidden = false;
  veteransUmamoeInput.focus();
}));
document.getElementById("umamoe-import-cancel-button").addEventListener("click", closeUmamoeImportModal);
umamoeImportModal.addEventListener("click", event => {
  if (event.target === umamoeImportModal) closeUmamoeImportModal();
});

// POST import_umamoe; ritorna la risposta o lancia Error col messaggio gia' tradotto.
async function postUmamoeImport(trainerId) {
  const resp = await fetch("/api/veterans/import_umamoe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trainer_id: trainerId }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(translateServerMessage(data.error) || t("error_unknown"));
  veteransCache = data.veterans;
  populateSuggestConditions();
  return data;
}

function umamoeImportMessage(data) {
  const v = veteransCache.find(x => x.id === data.veteran_id);
  return t(data.replaced ? "veterans_umamoe_replaced" : "veterans_umamoe_added",
    { name: v.name, trainer: v.source.trainer_name || v.source.trainer_id });
}

async function importUmamoeVeteran() {
  const trainerId = veteransUmamoeInput.value.trim();
  if (!trainerId) return;
  veteransUmamoeButton.disabled = true;
  showUmamoeImportStatus(t("veterans_umamoe_loading"));
  try {
    const data = await postUmamoeImport(trainerId);
    closeUmamoeImportModal();
    selectedVeteranId = data.veteran_id;
    veteransSearchInput.value = "";
    await openVeteransModal();
    const selectedItem = veteransListEl.querySelector(".veteran-list-item.selected");
    if (selectedItem) selectedItem.scrollIntoView({ block: "nearest" });
    showVeteransGametoraStatus(umamoeImportMessage(data));
  } catch (err) {
    showUmamoeImportStatus(err.message);
  } finally {
    veteransUmamoeButton.disabled = false;
  }
}

veteransUmamoeButton.addEventListener("click", importUmamoeVeteran);
veteransUmamoeInput.addEventListener("keydown", e => { if (e.key === "Enter") importUmamoeVeteran(); });

// Dal dettaglio del veterano in prestito: aggiorna lui solo o tutti i prestiti.
async function refreshUmamoeVeteran(trainerId, button) {
  button.disabled = true;
  showVeteransGametoraStatus(t("veterans_umamoe_loading"));
  try {
    const data = await postUmamoeImport(trainerId);
    renderVeteransList();
    showVeteransGametoraStatus(umamoeImportMessage(data));
  } catch (err) {
    showVeteransGametoraStatus(err.message);
    button.disabled = false;
  }
}

async function refreshAllUmamoeVeterans(button) {
  const count = veteransCache.filter(v => v.source && v.source.type === "umamoe").length;
  button.disabled = true;
  showVeteransGametoraStatus(t("veterans_umamoe_refreshing_all", { count }));
  try {
    const resp = await fetch("/api/veterans/refresh_umamoe", { method: "POST" });
    const data = await resp.json();
    veteransCache = data.veterans;
    populateSuggestConditions();
    renderVeteransList();
    let message = t("veterans_umamoe_refresh_all_done", { updated: data.updated });
    if (data.failed.length) {
      message += " " + t("veterans_umamoe_refresh_all_failed", {
        list: data.failed.map(f => `${f.name} (${translateServerMessage(f.error)})`).join("; "),
      });
    }
    showVeteransGametoraStatus(message);
  } catch (err) {
    showVeteransGametoraStatus(t("veterans_gametora_import_error", { message: err.message }));
    button.disabled = false;
  }
}

// Import da umadump (trained_chara_data.json): inventario completo
// (sincronizzato) o un singolo veterano -- la differenza la fa il server dal
// contenuto del file (lista o oggetto), vedi veterans_umadump.py.
veteransUmadumpImportButton.addEventListener("click", () => veteransUmadumpImportFileInput.click());

veteransUmadumpImportFileInput.addEventListener("change", () => {
  const file = veteransUmadumpImportFileInput.files[0];
  veteransUmadumpImportFileInput.value = "";  // permette di reimportare lo stesso file
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      JSON.parse(reader.result);  // errore leggibile se non e' JSON, prima di inviarlo
    } catch (err) {
      showVeteransGametoraStatus(t("veterans_gametora_import_error", { message: err.message }));
      return;
    }
    const resp = await fetch("/api/veterans/import_umadump", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: reader.result,
    });
    const data = await resp.json();
    if (!resp.ok) {
      showVeteransGametoraStatus(t("veterans_gametora_import_error", { message: translateServerMessage(data.error) || t("error_unknown") }));
      return;
    }
    veteransCache = data.veterans;
    renderVeteransList();
    populateSuggestConditions();
    showVeteransGametoraStatus(t("veterans_umadump_import_success", {
      added: data.added, unchanged: data.unchanged, removed: data.removed, skipped: data.skipped_count,
    }));
  };
  reader.readAsText(file);
});

// Pulsante "Importa veterani da file…" (piano ace e popup di scelta del
// veterano, 2026-11-21): un solo pulsante per entrambi i formati, riconosciuti
// dal contenuto -- umadump (veterani con trained_chara_id, lista o singolo)
// oppure backup veterani di Gametora.
const veteransAnyImportFileInput = document.getElementById("veterans-any-import-file-input");
const veteransFileImportStatusEls = Array.from(document.querySelectorAll(".veterans-file-import-status"));

function showVeteransFileImportStatus(message) {
  veteransFileImportStatusEls.forEach(el => { el.textContent = message; el.hidden = false; });
}

function isUmadumpPayload(payload) {
  const first = Array.isArray(payload) ? payload[0] : payload;
  return !!first && typeof first === "object" && "trained_chara_id" in first;
}

// Il pulsante "veterano singolo" (data-single) aggiunge il veterano senza
// mai sincronizzare: il server rifiuta un file con piu' veterani.
let veteranFileImportSingle = false;

document.querySelectorAll(".veterans-file-import-button").forEach(btn => {
  btn.addEventListener("click", () => {
    veteranFileImportSingle = btn.dataset.single === "1";
    veteransAnyImportFileInput.click();
  });
});

veteransAnyImportFileInput.addEventListener("change", () => {
  const file = veteransAnyImportFileInput.files[0];
  veteransAnyImportFileInput.value = "";
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    let payload;
    try {
      payload = JSON.parse(reader.result);
    } catch (err) {
      showVeteransFileImportStatus(t("veterans_gametora_import_error", { message: err.message }));
      return;
    }
    const umadump = veteranFileImportSingle || isUmadumpPayload(payload);
    const umadumpUrl = "/api/veterans/import_umadump" + (veteranFileImportSingle ? "?single=1" : "");
    const resp = await fetch(umadump ? umadumpUrl : "/api/veterans/import_gametora", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: reader.result,
    });
    const data = await resp.json();
    if (!resp.ok) {
      showVeteransFileImportStatus(t("veterans_gametora_import_error", { message: translateServerMessage(data.error) || t("error_unknown") }));
      return;
    }
    veteransCache = data.veterans;
    populateSuggestConditions();
    if (!veteranImportModal.hidden) renderVeteranImportList();
    showVeteransFileImportStatus(umadump
      ? t("veterans_umadump_import_success", { added: data.added, unchanged: data.unchanged, removed: data.removed, skipped: data.skipped_count })
      : t("veterans_gametora_import_success", { count: data.imported_count, skipped: data.skipped_count }));
  };
  reader.readAsText(file);
});


// --- Piano ace: stato degli slot, albero a tab, riepilogo spark (2026-11-22) --
// Un ace alla volta, a tab. I genitori si scelgono nel loro <select> o
// importando un veterano; i nonni NON si scelgono (decisione dell'utente):
// sono i genitori del veterano importato come genitore, altrimenti li
// suggerisce /api/ace_plan. aceSlotData (in cima al file) tiene per slot cio'
// che il <select> non sa: il veterano importato (nome + spark di tutte le
// categorie) e i nonni che porta con se' ({character, spark} o {unknown}).
// Nessuna spark manuale: i veterani si importano gia' finiti, un genitore non
// importato e' ancora da allevare e le sue spark non si conoscono.
const SPARK_CATEGORIES = ["blue", "pink", "green", "white", "race"];
const ANCESTOR_ROLES = ["parent1", "parent2", "gp1a", "gp1b", "gp2a", "gp2b"];
const BRANCH_GP_ROLES = { parent1: ["gp1a", "gp1b"], parent2: ["gp2a", "gp2b"] };

function aceSlotKey(aceIndex, role) {
  return `${aceIndex}|${role}`;
}

function getSlotData(aceIndex, role) {
  return aceSlotData[aceSlotKey(aceIndex, role)] || {};
}

function copySparks(entity) {
  const out = {};
  SPARK_CATEGORIES.forEach(c => { out[`${c}_sparks`] = (entity[`${c}_sparks`] || []).map(s => ({ ...s })); });
  return out;
}

// Svuota un ramo: il genitore e i 2 nonni che il suo veterano portava.
function clearBranch(aceIndex, parentRole) {
  [parentRole, ...BRANCH_GP_ROLES[parentRole]].forEach(r => { delete aceSlotData[aceSlotKey(aceIndex, r)]; });
}

async function initAceSlotAuxiliaryUI() {
  await loadSparkCatalog();
  await loadVeterans();  // veteransCache pronta per il popup "importa da veterano" (vedi openVeteranImportModal)
}

// Veterano nello slot genitore (aceIndex, role): i suoi genitori diventano i
// 2 nonni del ramo (un genitore ignoto resta "ignoto", mai suggerito). I dati
// vanno messi PRIMA del "change": le regole e il ridisegno che innesca li leggono.
// Dati di un ramo da veterano: [genitore, nonno a, nonno b] nel formato di aceSlotData.
function veteranBranchData(veteran) {
  return [
    { veteran: veteran.name, veteran_id: veteran.id, card_id: veteran.card_id, ...copySparks(veteran) },
    ...[veteran.parent1, veteran.parent2].map(gp => gp
      ? { character: gp.character, card_id: gp.card_id, ...copySparks(gp) }
      : { unknown: true }),
  ];
}

function importVeteranIntoSlot(aceIndex, role, veteran) {
  veteranBranchData(veteran).forEach((data, i) => {
    aceSlotData[aceSlotKey(aceIndex, i === 0 ? role : BRANCH_GP_ROLES[role][i - 1])] = data;
  });
  const select = slotSelect(aceIndex, role);
  select.value = veteran.character;
  select.dispatchEvent(new Event("change"));  // innesca enforceNoSelfParent/ridisegno
}

// Chi occupa uno slot: scelto o importato, altrimenti il suggerimento
// dell'ultimo calcolo (aceResult, azzerato a ogni cambio dell'input).
function aceAncestor(aceIndex, role) {
  const data = getSlotData(aceIndex, role);
  const chosen = role in BRANCH_GP_ROLES ? slotSelect(aceIndex, role).value : data.character;
  if (chosen) return { character: chosen, data };
  if (data.unknown) return { character: null, unknown: true, data };
  const aceChar = aceCharSelect(aceIndex).value;
  const suggested = aceResult && aceResult.slots[aceChar] && aceResult.slots[aceChar][role];
  const vetData = suggestedVeteranData(aceChar, role);
  if (vetData && vetData.unknown) return { character: null, unknown: true, data: vetData };
  return { character: suggested || null, suggested: !!suggested, data: vetData || data };
}

// Modalita' "veterani": il ramo di un genitore suggerito viene dal veterano
// scelto dal server (aceResult.picks[ace][genitore] = id), con i suoi nonni;
// id null = nessun veterano adatto, ripiego su un personaggio ({fallback}).
function suggestedVeteranData(aceChar, role) {
  const picks = aceResult && aceResult.picks && aceResult.picks[aceChar];
  if (!picks) return null;
  const parentRole = role in BRANCH_GP_ROLES ? role
    : Object.keys(BRANCH_GP_ROLES).find(p => BRANCH_GP_ROLES[p].includes(role));
  if (!(parentRole in picks)) return null;
  if (picks[parentRole] === null) return role === parentRole ? { fallback: true } : null;
  const veteran = veteransCache.find(v => v.id === picks[parentRole]);
  if (!veteran) return null;
  return veteranBranchData(veteran)[role === parentRole ? 0 : 1 + BRANCH_GP_ROLES[parentRole].indexOf(role)];
}

function aceCycle(aceIndex) {
  const aceChar = aceCharSelect(aceIndex).value;
  return (aceResult && aceResult.cycles.find(c => c.child === aceChar)) || null;
}

function buildAceNode(aceIndex, role) {
  const anc = aceAncestor(aceIndex, role);
  if (!anc.character) {
    const node = document.createElement("div");
    node.className = "genealogy-node genealogy-node-unknown";
    node.textContent = t(anc.unknown ? "ace_tree_unknown" : "ace_tree_auto");
    return node;
  }
  const cycle = aceCycle(aceIndex);
  const node = buildGenealogyNode(
    anc.character, cycle ? cycle.individual_affinity[role] : undefined, cycle ? cycle.breakdown[role] : undefined,
    anc.data.card_id,
  );
  const costumeTag = buildCostumeTag(anc.data.card_id);
  if (costumeTag) node.appendChild(costumeTag);
  let tag = anc.data.veteran || (anc.suggested ? t("ace_tree_suggested") : "");
  if (anc.data.veteran && anc.suggested) tag = t("ace_tree_suggested_veteran", { name: anc.data.veteran });
  if (tag) {
    const el = document.createElement("div");
    el.className = anc.suggested ? "ace-node-tag ace-node-tag-suggested" : "ace-node-tag";
    el.textContent = tag;
    node.appendChild(el);
  }
  if (anc.data.fallback) {
    const el = document.createElement("div");
    el.className = "ace-node-tag ace-node-tag-fallback";
    el.textContent = t("ace_tree_fallback");
    node.appendChild(el);
  }
  return node;
}

// Riepilogo stile uma.moe: per categoria, ogni spark con le stelle SOMMATE
// sui 6 antenati (come conta l'eredita') e chi la porta.
// Spark unite per nome (stile uma.moe), per il piano ace e per il popup
// veterani. ancestors: [{character, cardId, label, affinity, data}], data con
// <cat>_sparks; affinity undefined = non nota (piano non calcolato): solo conteggi.
// Due toggle condivisi: % per ispirazione / per carriera (2 ispirazioni,
// almeno una volta) e stelle sommate / numero di portatori. Blu = numero
// atteso di attivazioni (quasi sempre 100%, la % non direbbe nulla).
let sparkRateView = "run";     // "run" | "inh"
let sparkCountView = "stars";  // "stars" | "carriers"

// Numero (blu: spark attese; altre: % di ottenerla almeno una volta), null
// se manca l'affinita'. Unica formula per riepiloghi e confronto veterani.
function sparkRateValue(cat, carriers) {
  if (carriers.some(c => c.affinity === undefined)) return null;
  const ps = carriers.map(c => Math.min(inspirationChanceJs(cat, c.stars, c.affinity), 100) / 100);
  const events = sparkRateView === "run" ? 2 : 1;
  if (cat === "blue") return ps.reduce((a, p) => a + p, 0) * events;
  return (1 - ps.reduce((a, p) => a * (1 - p), 1) ** events) * 100;
}

function formatSparkRate(cat, value) {
  return cat === "blue" ? `${value.toFixed(2)}x` : `${value.toFixed(2)}%`;
}

function sparkRate(cat, carriers) {
  const value = sparkRateValue(cat, carriers);
  return value === null ? null : formatSparkRate(cat, value);
}

function rerenderSparkViews() {
  ["1", "2", "3"].forEach(renderAceTree);
  renderVeteranDetail();
  renderVeteranCompare();
}

function buildSparkViewSwitch(options, current, disabled, onPick) {
  const wrap = document.createElement("span");
  wrap.className = "spark-view-switch";
  options.forEach(([value, labelKey]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "spark-view-button" + (value === current && !disabled ? " spark-view-button-active" : "");
    btn.textContent = t(labelKey);
    btn.disabled = disabled;
    btn.addEventListener("click", () => { onPick(value); rerenderSparkViews(); });
    wrap.appendChild(btn);
  });
  return wrap;
}

function buildSparkSummary(titleText, ancestors, emptyText) {
  const box = document.createElement("div");
  const title = document.createElement("div");
  title.className = "ace-spark-summary-title";
  const titleSpan = document.createElement("span");
  titleSpan.textContent = titleText;
  const hasRates = ancestors.length > 0 && ancestors.every(a => a.affinity !== undefined);
  const rateSwitch = buildSparkViewSwitch([["inh", "spark_view_inh"], ["run", "spark_view_run"]], sparkRateView,
    !hasRates, v => { sparkRateView = v; });
  if (!hasRates) rateSwitch.title = t("spark_view_rates_disabled");
  title.append(titleSpan, rateSwitch,
    buildSparkViewSwitch([["stars", "spark_view_stars"], ["carriers", "spark_view_carriers"]], sparkCountView,
      false, v => { sparkCountView = v; }));
  box.appendChild(title);

  const byCat = {};
  ancestors.forEach(anc => SPARK_CATEGORIES.forEach(cat => (anc.data[`${cat}_sparks`] || []).forEach(s => {
    const entries = byCat[cat] = byCat[cat] || {};
    const e = entries[s.name_en] = entries[s.name_en] || { name: s.name_en, total: 0, carriers: [] };
    e.total += s.stars;
    e.carriers.push({ ...anc, stars: s.stars });
  })));

  const cats = SPARK_CATEGORIES.filter(c => byCat[c]);
  if (!cats.length) {
    const p = document.createElement("p");
    p.className = "placeholder";
    p.textContent = emptyText;
    box.appendChild(p);
    return box;
  }
  cats.forEach(cat => {
    const row = document.createElement("div");
    row.className = "ace-spark-row";
    const label = document.createElement("span");
    label.className = "ace-spark-row-label";
    label.textContent = t(`spark_color_${cat}`);
    row.appendChild(label);
    const list = document.createElement("div");
    list.className = "ace-spark-row-items";
    Object.values(byCat[cat])
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
      .forEach(e => {
        const item = document.createElement("span");
        item.className = "ace-slot-spark-chip ace-spark-item";
        item.dataset.cat = cat;
        item.textContent = sparkCountView === "stars" ? `${e.total}★ ${e.name}` : `${e.carriers.length}× ${e.name}`;
        const rate = sparkRate(cat, e.carriers);
        if (rate) {
          const badge = document.createElement("span");
          badge.className = "spark-rate";
          badge.textContent = rate;
          item.appendChild(badge);
        }
        e.carriers.forEach(c => {
          const portrait = buildPortraitWrap(c.character, c.cardId);
          portrait.classList.add("ace-spark-carrier");
          const costume = costumeLabel(c.cardId);
          portrait.title = `${c.label}: ${formatCharacterName(c.character)}${costume ? ` (${costume})` : ""} ${"★".repeat(c.stars)}${c.affinity !== undefined ? ` · IA ${c.affinity}` : ""}`;
          item.appendChild(portrait);
        });
        list.appendChild(item);
      });
    row.appendChild(list);
    box.appendChild(row);
  });
  return box;
}

function buildAceSparkSummary(aceIndex) {
  const cycle = aceCycle(aceIndex);
  const ancestors = ANCESTOR_ROLES.map(role => {
    const anc = aceAncestor(aceIndex, role);
    return {
      character: anc.character, cardId: anc.data.card_id, label: t(`label_ace_${role}`), data: anc.data,
      affinity: cycle ? cycle.individual_affinity[role] : undefined,
    };
  }).filter(a => a.character);
  return buildSparkSummary(t("ace_spark_summary_title"), ancestors, t("ace_spark_summary_empty"));
}

// Linea di un veterano senza ace (come uma.moe): il veterano con la sua
// affinita' totale, ogni genitore con la propria (vedi _veteran_lineage_affinity).
function buildVeteranSparkSummary(v) {
  return buildSparkSummary(t("veteran_spark_summary_title"), veteranAncestors(v), t("ace_spark_summary_empty"));
}

function veteranAncestors(v) {
  const aff = v.affinity || { total: 0, grandparents: {} };
  const ancestors = [{ character: v.character, cardId: v.card_id, label: v.name, data: v, affinity: aff.total }];
  ["parent1", "parent2"].forEach(slot => {
    const gp = v[slot];
    if (!gp) return;
    ancestors.push({
      character: gp.character, cardId: gp.card_id, label: t(`label_ace_${slot}`), data: gp,
      affinity: aff.grandparents[slot] ? aff.grandparents[slot].total : 0,
    });
  });
  return ancestors;
}

function renderAceTree(aceIndex) {
  const aceChar = aceCharSelect(aceIndex).value;
  const tab = aceTabButtons.find(b => b.dataset.aceIndex === aceIndex);
  tab.textContent = aceChar ? `Ace ${aceIndex} · ${formatCharacterName(aceChar)}` : `Ace ${aceIndex}`;

  const gpTier = document.querySelector(`.ace-tree-gp[data-ace-index="${aceIndex}"]`);
  gpTier.innerHTML = "";
  const gpLabel = document.createElement("div");
  gpLabel.className = "genealogy-tier-label";
  gpLabel.textContent = t("ace_tree_grandparents");
  const gpRow = document.createElement("div");
  gpRow.className = "ace-tree-gp-row";
  ["gp1a", "gp1b", "gp2a", "gp2b"].forEach((role, i) => {
    const node = buildAceNode(aceIndex, role);
    if (i === 2) node.classList.add("genealogy-branch-divider");
    gpRow.appendChild(node);
  });
  gpTier.append(gpLabel, gpRow);

  ["parent1", "parent2"].forEach(role => {
    const slot = document.querySelector(`.ace-node-slot[data-ace-index="${aceIndex}"][data-role="${role}"]`);
    slot.innerHTML = "";
    slot.appendChild(buildAceNode(aceIndex, role));
  });

  const aceSlot = document.querySelector(`.ace-node-slot[data-ace-index="${aceIndex}"][data-role="ace"]`);
  aceSlot.innerHTML = "";
  if (aceChar) aceSlot.appendChild(buildGenealogyNode(aceChar));

  const cycle = aceCycle(aceIndex);
  document.querySelector(`.ace-overall[data-ace-index="${aceIndex}"]`).innerHTML = cycle
    ? `${t("th_overall_affinity")}: <strong>${cycle.overall_affinity}</strong>` : "";

  const summary = document.querySelector(`.ace-spark-summary[data-ace-index="${aceIndex}"]`);
  summary.innerHTML = "";
  summary.appendChild(buildAceSparkSummary(aceIndex));
}

// Un solo ridisegno per raffica di eventi (import, enforceNoSelfParent
// ne scatenano diversi di fila).
function scheduleAceRender() {
  if (aceRenderQueued) return;
  aceRenderQueued = true;
  queueMicrotask(() => {
    aceRenderQueued = false;
    ["1", "2", "3"].forEach(renderAceTree);
  });
}

function aceInputChanged() {
  aceResult = null;
  scheduleAceRender();
}

function setAceTab(aceIndex) {
  const active = String(aceIndex);
  aceTabButtons.forEach(b => {
    const on = b.dataset.aceIndex === active;
    b.classList.toggle("mode-tab-active", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
  });
  document.querySelectorAll(".ace-slot-block").forEach(block => { block.hidden = block.dataset.aceIndex !== active; });
  [...aceCharacterSelects, ...aceSlotSelects].forEach(fitSelectFont);  // erano nascoste: misurabili solo ora
}

aceTabButtons.forEach(b => b.addEventListener("click", () => setAceTab(b.dataset.aceIndex)));

// Popup di selezione veterano (sostituisce il vecchio select inline + bottone
// "Importa" ridondanti, 2026-08-15): il bottone apre un popup con l'elenco
// dei veterani (gia' filtrati per il flag Global, vedi veteranPassesGlobalFilter),
// click su una riga importa e chiude. 'veteranImportTarget' ricorda quale
// slot ha aperto il popup, azzerato alla chiusura.
let veteranImportTarget = null;

// Motivo per cui 'character' non puo' andare nello slot genitore (aceIndex,
// role); null se puo'.
function parentSlotConflict(character, aceIndex, role) {
  const other = role === "parent1" ? "parent2" : "parent1";
  if (sameBase(character, aceCharSelect(aceIndex).value)) return t("ace_conflict_self", { ace: aceIndex });
  if (sameBase(character, slotSelect(aceIndex, other).value)) return t("ace_conflict_both_parents", { ace: aceIndex });
  return null;
}

// --- Popup veterani: griglia + filtri spark (2026-11-22) --------------------
// Griglia di ritratti (come i posseduti) con rango e pink spark sotto
// l'icona, per distinguere i veterani senza aprirli uno per uno. Filtri spark
// tutti in AND: ognuno ha categoria (pink/blue/green/white, con le white che
// includono le spark di gara), spark, stelle minime e ambito -- "parent" =
// solo le spark del veterano stesso (il futuro genitore), "whole" = veterano
// + i suoi 2 genitori (i futuri nonni), con le stelle SOMMATE come conta
// l'eredita'. Filtri incompatibili -> nessun veterano, nessuna eccezione.
// Senza slot di destinazione (aperto dalla topbar) e' in consultazione: il
// click apre il veterano in "Gestisci veterani".
let veteranFilters = [];

function entitySparks(entity, category) {
  if (!entity) return [];
  const tag = (list, type) => (list || []).map(s => ({ ...s, key: `${type}:${s.spark_id}` }));
  if (category === "white") return [...tag(entity.white_sparks, "white"), ...tag(entity.race_sparks, "race")];
  return tag(entity[`${category}_sparks`], category);
}

function veteranSparkStars(veteran, filter) {
  const holders = filter.scope === "whole" ? [veteran, veteran.parent1, veteran.parent2] : [veteran];
  return holders.reduce((sum, h) => sum + entitySparks(h, filter.category)
    .filter(s => s.key === filter.key).reduce((acc, s) => acc + s.stars, 0), 0);
}

function veteranMatchesFilters(veteran, filters = veteranFilters) {
  return filters.every(f => veteranSparkStars(veteran, f) >= f.minStars);
}

// Spark proponibili = quelle presenti davvero tra veterani e loro genitori.
// Pink e blu nell'ordine del gioco (richiesta utente, 2026-11-24), per
// spark_id: Turf, Dirt, Sprint, Mile, Medium, Long, Front, Pace, Late, End;
// Speed, Stamina, Power, Guts, Wit. Le altre categorie in ordine alfabetico.
const SPARK_GAME_ORDER = {
  pink: ["11", "12", "31", "32", "33", "34", "21", "22", "23", "24"],
  blue: ["1", "2", "3", "4", "5"],
};

function veteranSparkOptions(category, list = veteransCache) {
  const byKey = new Map();
  list.forEach(v => [v, v.parent1, v.parent2].forEach(h =>
    entitySparks(h, category).forEach(s => byKey.set(s.key, s.name_en))));
  const order = SPARK_GAME_ORDER[category];
  if (!order) return [...byKey].sort((a, b) => a[1].localeCompare(b[1]));
  const rank = key => { const i = order.indexOf(key.split(":")[1]); return i < 0 ? order.length : i; };
  return [...byKey].sort((a, b) => rank(a[0]) - rank(b[0]) || a[1].localeCompare(b[1]));
}

// Riempie un menu spark con le sole voci che contengono 'query' (ricerca
// accanto al menu, 2026-11-24: le white sono centinaia). La scelta corrente
// resta se ancora presente; altrimenti, con una ricerca attiva, si seleziona
// la prima corrispondenza (scrivere basta, senza riaprire il menu).
// Ritorna true se il valore e' cambiato.
function fillSparkSelect(select, options, placeholder, query = "") {
  const previous = select.value;
  const q = query.trim().toLowerCase();
  const shown = q ? options.filter(([, name]) => name.toLowerCase().includes(q)) : options;
  select.innerHTML = `<option value="">${placeholder}</option>`;
  shown.forEach(([key, name]) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = name;
    select.appendChild(opt);
  });
  const keep = shown.some(([key]) => key === previous);
  select.value = keep ? previous : (q && shown.length ? shown[0][0] : "");
  return select.value !== previous;
}

const veteranFilterSearch = document.getElementById("veteran-filter-search");

function populateVeteranFilterSparks() {
  fillSparkSelect(veteranFilterSpark, veteranSparkOptions(veteranFilterCategory.value),
    t("opt_spark_picker_placeholder"), veteranFilterSearch.value);
}

// Con "intero veterano" le stelle si sommano su 3 portatori: fino a 9.
// Stelle minime come fila di stelle cliccabili (2026-12-04): la prima sempre
// piena, le altre si riempiono da sinistra fino a quella scelta. Il <select>
// resta, nascosto, come valore: il resto del codice lo legge come prima.
function populateStarsSelect(starsSelect, scope) {
  const max = scope === "whole" ? 9 : 3;
  const previous = Number(starsSelect.value) || 1;
  starsSelect.innerHTML = "";
  for (let n = 1; n <= max; n++) {
    const opt = document.createElement("option");
    opt.value = String(n);
    opt.textContent = `≥ ${n}★`;
    starsSelect.appendChild(opt);
  }
  starsSelect.value = String(Math.min(previous, max));
  starsSelect.hidden = true;
  let picker = starsSelect.nextElementSibling;
  if (!picker || !picker.classList.contains("star-picker")) {
    picker = document.createElement("span");
    picker.className = "star-picker";
    starsSelect.after(picker);
  }
  picker.innerHTML = "";
  for (let n = 1; n <= max; n++) {
    const star = document.createElement("button");
    star.type = "button";
    star.textContent = "★";
    star.title = `≥ ${n}★`;
    star.setAttribute("aria-label", `≥ ${n}★`);
    star.addEventListener("click", () => {
      starsSelect.value = String(n);
      syncStarPicker(starsSelect);
      starsSelect.dispatchEvent(new Event("change"));
    });
    picker.appendChild(star);
  }
  syncStarPicker(starsSelect);
}

function syncStarPicker(starsSelect) {
  const value = Number(starsSelect.value) || 1;
  const picker = starsSelect.nextElementSibling;
  if (!picker || !picker.classList.contains("star-picker")) return;
  [...picker.children].forEach((star, i) => {
    star.classList.toggle("filled", i < value);
    star.setAttribute("aria-pressed", i + 1 === value ? "true" : "false");
  });
}

function populateVeteranFilterStars() {
  populateStarsSelect(veteranFilterStars, veteranFilterScope.value);
}

// --- Levetta "Suggerisci" Personaggi/Veterani e condizioni spark ---------
// Piano ace (2026-11-23) e rental (fase 6, 2026-12-04) usano lo stesso blocco
// (macro veteran_suggest in index.html). Con "Veterani" il server cerca SOLO
// tra i veterani qui ammessi: filtro Global (come il popup) e tutte le
// condizioni impostate (pink/white/blu, stessa logica dei filtri del popup:
// stelle minime, solo genitore o sommate coi suoi genitori).
function makeVeteranSuggest(prefix, onChange) {
  const switchEl = document.getElementById(`${prefix}-suggest-switch`);
  const conditionsEl = document.getElementById(`${prefix}-veteran-conditions`);
  const rows = Array.from(conditionsEl.querySelectorAll(".ace-condition-row"));
  const controls = row => ({
    category: row.dataset.cat,
    spark: row.querySelector(".ace-condition-spark"),
    search: row.querySelector(".ace-condition-search"),
    stars: row.querySelector(".ace-condition-stars"),
    scope: row.querySelector(".ace-condition-scope"),
    add: row.querySelector(".ace-condition-add"),
    list: row.querySelector(".ace-condition-list"),
  });
  const fillSpark = c => fillSparkSelect(c.spark, veteranSparkOptions(c.category), t("opt_condition_none"),
    c.search ? c.search.value : "");
  // White (2026-12-04): piu' di una, aggiunte con "Aggiungi filtro" come chip,
  // tutte richieste (AND). Blu e pink restano una per riga, valide appena scelte.
  const white = controls(rows.find(r => r.dataset.cat === "white"));
  const singles = rows.filter(r => r.dataset.cat !== "white").map(controls);
  let whiteList = [];  // {key, name, minStars, scope}
  const renderWhite = () => {
    white.list.innerHTML = "";
    whiteList.forEach((f, idx) => white.list.appendChild(buildSparkFilterChip(
      { ...f, category: "white" }, "ace_condition_scope_whole",
      () => { whiteList.splice(idx, 1); renderWhite(); onChange(); })));
  };
  const api = {
    mode: "characters",
    populate() {
      rows.map(controls).forEach(c => { fillSpark(c); populateStarsSelect(c.stars, c.scope.value); });
      renderWhite();  // anche al cambio lingua (testo dell'ambito)
    },
    setMode(mode) {
      api.mode = mode === "veterans" ? "veterans" : "characters";
      switchEl.setAttribute("aria-checked", api.mode === "veterans" ? "true" : "false");
      conditionsEl.hidden = api.mode !== "veterans";
      onChange();
    },
    // null = modalita' Personaggi; lista (anche vuota) = modalita' Veterani
    getIds() {
      if (api.mode !== "veterans") return null;
      const conditions = [
        ...singles.filter(c => c.spark.value).map(c => ({
          category: c.category, key: c.spark.value, minStars: Number(c.stars.value) || 1, scope: c.scope.value,
        })),
        ...whiteList.map(f => ({ category: "white", key: f.key, minStars: f.minStars, scope: f.scope })),
      ];
      return veteransCache
        .filter(veteranPassesGlobalFilter)
        .filter(v => conditions.every(f => veteranSparkStars(v, f) >= f.minStars))
        .map(v => v.id);
    },
    // Salva/Carica (2026-11-26): levetta + condizioni (spark, stelle, ambito)
    // + white_list. La ricerca testuale e la white non ancora aggiunta non si
    // salvano. I vecchi salvataggi (conditions.white singola) diventano un chip.
    getSave() {
      const conditions = {};
      singles.forEach(c => {
        conditions[c.category] = { spark: c.spark.value, stars: Number(c.stars.value) || 1, scope: c.scope.value };
      });
      return { mode: api.mode, conditions,
        white_list: whiteList.map(({ key, minStars, scope }) => ({ key, minStars, scope })) };
    },
    async restore(saved) {
      if (!saved || typeof saved !== "object") return;
      if (!veteransCache.length) await loadVeterans();  // i menu spark nascono dai veterani
      const conds = saved.conditions || {};
      rows.map(controls).forEach(c => {
        const cond = (c.category === "white" ? {} : conds[c.category]) || {};
        if (c.search) c.search.value = "";
        c.scope.value = cond.scope === "whole" ? "whole" : "parent";
        c.stars.value = "1";
        fillSpark(c);
        populateStarsSelect(c.stars, c.scope.value);
        if ([...c.spark.options].some(o => o.value === cond.spark)) c.spark.value = cond.spark;
        if ([...c.stars.options].some(o => o.value === String(cond.stars))) c.stars.value = String(cond.stars);
        syncStarPicker(c.stars);
      });
      const oldWhite = conds.white && conds.white.spark
        ? [{ key: conds.white.spark, minStars: conds.white.stars, scope: conds.white.scope }] : [];
      const names = new Map(veteranSparkOptions("white"));
      whiteList = (Array.isArray(saved.white_list) ? saved.white_list : oldWhite)
        .filter(f => f && names.has(f.key))
        .map(f => {
          const scope = f.scope === "whole" ? "whole" : "parent";
          const minStars = Math.min(Math.max(Number(f.minStars) || 1, 1), scope === "whole" ? 9 : 3);
          return { key: f.key, name: names.get(f.key), minStars, scope };
        });
      renderWhite();
      api.setMode(saved.mode);
    },
  };
  switchEl.addEventListener("click", () => api.setMode(api.mode === "veterans" ? "characters" : "veterans"));
  singles.forEach(c => {
    c.scope.addEventListener("change", () => { populateStarsSelect(c.stars, c.scope.value); onChange(); });
    [c.spark, c.stars].forEach(sel => sel.addEventListener("change", onChange));
  });
  white.scope.addEventListener("change", () => populateStarsSelect(white.stars, white.scope.value));
  white.search.addEventListener("input", () => fillSpark(white));
  white.add.addEventListener("click", () => {
    const key = white.spark.value;
    if (!key) return;
    const f = { key, name: white.spark.selectedOptions[0].textContent,
      minStars: Number(white.stars.value) || 1, scope: white.scope.value };
    whiteList = [...whiteList.filter(x => x.key !== key), f];  // stessa spark: vale l'ultima
    renderWhite();
    onChange();
  });
  return api;
}

// ---- Set di white critiche (confronto tra veterani, fase 2, 2026-12-07) ----
// Predefiniti (data/critical_white_presets.json, sola lettura) + set
// dell'utente (data/critical_white_sets.json, salvati a ogni modifica con la
// lista intera). Il set scelto si ricorda in localStorage; la matrice di
// confronto (fase 3) lo legge con getCriticalWhiteSet().
const WHITE_SET_STORAGE_KEY = "uma-critical-white-set";
const whiteSetSelect = document.getElementById("white-set-select");
const whiteSetSearch = document.getElementById("white-set-search");
const whiteSetSpark = document.getElementById("white-set-spark");
const whiteSetSparksEl = document.getElementById("white-set-sparks");
const whiteSetError = document.getElementById("white-set-error");
let whiteSets = null;  // { presets: [{name, sparks, groups?}], sets: [...] }, null = non ancora caricati
// Gruppi delle white critiche (3b.h, 2026-12-11): set.groups = {spark_id:
// "core"|"general"|"niche"}; assente = senza gruppo. sparks resta la lista
// piatta (inventario e conteggi "mancano N" la usano cosi').
const WHITE_GROUPS = ["core", "general", "niche"];
const whiteSetGroup = document.getElementById("white-set-group");

function whiteGroupOf(set, id) {
  const g = set.groups && set.groups[id];
  return WHITE_GROUPS.includes(g) ? g : "none";
}

// [[gruppo, ids]] non vuoti, in ordine core, general, niche, senza gruppo
function groupedSetSparks(set) {
  return [...WHITE_GROUPS, "none"].map(g => [g, set.sparks.filter(id => whiteGroupOf(set, id) === g)])
    .filter(([, ids]) => ids.length);
}

async function loadWhiteSets() {
  if (whiteSets) return;
  await loadSparkCatalog();
  whiteSets = await fetch("/api/white_sets").then(r => r.json());
  let stored = null;
  try { stored = localStorage.getItem(WHITE_SET_STORAGE_KEY); } catch (err) { /* resta il primo */ }
  renderWhiteSets(stored);
}

// "p:0" = primo predefinito, "u:2" = terzo set dell'utente
function currentWhiteSetRef() {
  const [kind, index] = (whiteSetSelect.value || "").split(":");
  const list = kind === "u" ? whiteSets.sets : whiteSets.presets;
  return { kind, index: Number(index), set: list[Number(index)] };
}

function getCriticalWhiteSet() {
  return whiteSets && whiteSetSelect.value ? currentWhiteSetRef().set : null;
}

function renderWhiteSets(selectValue = whiteSetSelect.value) {
  if (!whiteSets) return;
  whiteSetSelect.innerHTML = "";
  [["p", "white_sets_group_presets", whiteSets.presets], ["u", "white_sets_group_user", whiteSets.sets]]
    .forEach(([kind, labelKey, list]) => {
      if (!list.length) return;
      const group = document.createElement("optgroup");
      group.label = t(labelKey);
      list.forEach((set, i) => group.appendChild(new Option(set.name, `${kind}:${i}`)));
      whiteSetSelect.appendChild(group);
    });
  const values = [...whiteSetSelect.options].map(o => o.value);
  whiteSetSelect.value = values.includes(selectValue) ? selectValue : (values[0] || "");
  try { localStorage.setItem(WHITE_SET_STORAGE_KEY, whiteSetSelect.value); } catch (err) { /* non bloccante */ }

  const { kind, set } = whiteSetSelect.value ? currentWhiteSetRef() : {};
  const editable = kind === "u";
  document.getElementById("white-set-duplicate").disabled = !set;
  document.getElementById("white-set-rename").disabled = !editable;
  document.getElementById("white-set-delete").disabled = !editable;
  document.getElementById("white-set-preset-note").hidden = kind !== "p";
  document.querySelector(".white-set-add-row").hidden = !editable;
  document.getElementById("white-set-empty").hidden = !set || set.sparks.length > 0;

  const names = new Map(sparkCatalog.white.map(s => [s.id, s.name_en]));
  whiteSetSparksEl.innerHTML = "";
  [...whiteSetGroup.options].forEach(o => { o.textContent = t(`white_group_${o.value}`); });
  (set ? groupedSetSparks(set) : []).forEach(([group, ids]) => {
    const row = document.createElement("div");
    row.className = "white-set-group";
    const label = document.createElement("span");
    label.className = "white-set-group-label";
    label.textContent = t(`white_group_${group}`);
    const chips = document.createElement("div");
    chips.className = "ace-slot-sparks";
    row.append(label, chips);
    ids.forEach(id => {
      const chip = document.createElement("span");
      chip.className = "ace-slot-spark-chip";
      chip.dataset.cat = "white";
      chip.textContent = names.get(id) || id;
      if (editable) {
        const move = document.createElement("select");
        move.className = "white-set-chip-group";
        move.title = t("white_group_move");
        [...WHITE_GROUPS, "none"].forEach(g => move.appendChild(new Option(t(`white_group_${g}`), g)));
        move.value = group;
        move.addEventListener("change", () => {
          set.groups = { ...set.groups, [id]: move.value };
          if (move.value === "none") delete set.groups[id];
          saveWhiteSets();
        });
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.title = t("ace_slot_spark_remove_title");
        removeBtn.textContent = "×";
        removeBtn.addEventListener("click", () => {
          set.sparks.splice(set.sparks.indexOf(id), 1);
          if (set.groups) delete set.groups[id];
          saveWhiteSets();
        });
        chip.append(move, removeBtn);
      }
      chips.appendChild(chip);
    });
    whiteSetSparksEl.appendChild(row);
  });
  populateWhiteSetSparkSelect();
  renderVeteranCompare();
  if (inventoryStates) renderInventory();
}

function populateWhiteSetSparkSelect() {
  const set = getCriticalWhiteSet();
  const options = sparkCatalog.white.filter(s => !(set && set.sparks.includes(s.id))).map(s => [s.id, s.name_en]);
  fillSparkSelect(whiteSetSpark, options, t("opt_spark_picker_placeholder"), whiteSetSearch.value);
}

async function saveWhiteSets(selectValue) {
  renderWhiteSets(selectValue);
  whiteSetError.hidden = true;
  try {
    const resp = await fetch("/api/white_sets", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sets: whiteSets.sets }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || resp.status);
  } catch (err) {
    whiteSetError.textContent = t("white_set_save_error", { error: err.message });
    whiteSetError.hidden = false;
  }
}

// Nome dal prompt: vuoto/Annulla = nessuna azione, doppione = avviso.
function askWhiteSetName(initial, ownIndex = -1) {
  const name = (prompt(t("white_set_name_prompt"), initial) || "").trim();
  if (!name) return null;
  if (whiteSets.sets.some((x, i) => i !== ownIndex && x.name === name)) {
    alert(t("white_set_name_taken"));
    return null;
  }
  return name;
}

function addWhiteSet(name, sparks, groups = {}) {
  whiteSets.sets.push({ name, sparks, groups });
  saveWhiteSets(`u:${whiteSets.sets.length - 1}`);
}

whiteSetSelect.addEventListener("change", () => { whiteSetSearch.value = ""; renderWhiteSets(); });
whiteSetSearch.addEventListener("input", populateWhiteSetSparkSelect);
document.getElementById("white-set-new").addEventListener("click", () => {
  const name = askWhiteSetName(t("white_set_new_name"));
  if (name) addWhiteSet(name, []);
});
document.getElementById("white-set-duplicate").addEventListener("click", () => {
  const { set } = currentWhiteSetRef();
  const name = askWhiteSetName(t("white_set_copy_name", { name: set.name }));
  if (name) addWhiteSet(name, [...set.sparks], { ...set.groups });
});
document.getElementById("white-set-rename").addEventListener("click", () => {
  const { index, set } = currentWhiteSetRef();
  const name = askWhiteSetName(set.name, index);
  if (name) { set.name = name; saveWhiteSets(); }
});
document.getElementById("white-set-delete").addEventListener("click", () => {
  const { index, set } = currentWhiteSetRef();
  if (!confirm(t("white_set_delete_confirm", { name: set.name }))) return;
  whiteSets.sets.splice(index, 1);
  saveWhiteSets("");
});
document.getElementById("white-set-add").addEventListener("click", () => {
  const { set } = currentWhiteSetRef();
  if (!whiteSetSpark.value || set.sparks.includes(whiteSetSpark.value)) return;
  set.sparks.push(whiteSetSpark.value);
  if (whiteSetGroup.value !== "none") set.groups = { ...set.groups, [whiteSetSpark.value]: whiteSetGroup.value };
  whiteSetSearch.value = "";
  saveWhiteSets();
});

// ---- Confronto tra veterani (fase 3, 2026-12-07) ----------------------------
// Colonne = veterani scelti (2-8, dal popup, dalla mappa o dall'inventario;
// trascinabili, x per toglierle),
// righe = spark in ordine di gioco: blu, rosa, verdi, white del set critico
// (sempre tutte, lineetta se assenti; ordinate e con sottotitolo per gruppo), altre white (dietro la casella), gare.
// Cella = stelle totali e portatori su 3 (veterano + 2 genitori) + probabilita'
// (sparkRateValue, stessa formula del riepilogo in "Gestisci veterani").
// Spark di scenario "+" (decisione utente 2026-12-07): riga separata sotto la
// base. Danno la stessa skill in ispirazione (la % della riga base le
// include), ma non si generano sul futuro veterano e non aumentano la sua
// probabilita' di avere la spark: "manca" e "completo" contano solo la base.
const COMPARE_MIN = 2;
const COMPARE_MAX = 8;
const COMPARE_STORAGE_KEY = "uma-veteran-compare";
const SCENARIO_PLUS_VARIANT = {
  21001: "21021", 21002: "21022", 21003: "21023", 21004: "21024", 21005: "21025",
  21008: "21014", 21009: "21015", 21010: "21016", 21011: "21017", 21012: "21018", 21013: "21019",
};
const veteranImportDoneButton = document.getElementById("veteran-import-done-button");
const veteranCompareTable = document.getElementById("veteran-compare-table");
const veteranCompareOtherWhites = document.getElementById("veteran-compare-other-whites");
let veteranCompareSelection = null;  // ids in scelta mentre il popup e' aperto in modalita' confronto
let veteranCompareIds = [];
try { veteranCompareIds = JSON.parse(localStorage.getItem(COMPARE_STORAGE_KEY)) || []; } catch (err) { /* nessuna scelta */ }

function setVeteranCompareIds(ids) {
  veteranCompareIds = [...ids];
  try { localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(veteranCompareIds)); } catch (err) { /* non bloccante */ }
  if (historyData) renderHistorySelection();
  if (inventoryStates) renderInventory();
}

async function enterVeteransMode() {
  await loadWhiteSets();
  if (!veteransCache.length) await loadVeterans();
  renderVeteranCompare();
  showVeteransTab(veteransTab);
}

function compareCell(ancestors, cat, ids) {
  const carriers = [];
  ancestors.forEach(anc => (anc.data[`${cat}_sparks`] || []).forEach(s => {
    if (ids.includes(String(s.spark_id))) carriers.push({ ...anc, stars: s.stars });
  }));
  return { carriers, stars: carriers.reduce((a, c) => a + c.stars, 0), holders: new Set(carriers.map(c => c.label)).size };
}

// Sezioni: [chiave, categoria, titolo, righe]. La chiave serve per l'ordine
// trascinato e per le sezioni chiuse (localStorage).
function compareRows(cols) {
  const names = {};
  const present = {};  // cat -> Set(id) presenti in almeno un veterano/genitore
  cols.forEach(c => c.ancestors.forEach(anc => SPARK_CATEGORIES.forEach(cat =>
    (anc.data[`${cat}_sparks`] || []).forEach(s => {
      const id = String(s.spark_id);
      (present[cat] = present[cat] || new Set()).add(id);
      names[`${cat}:${id}`] = s.name_en;
    }))));
  sparkCatalog.white.forEach(s => { names[`white:${s.id}`] = names[`white:${s.id}`] || s.name_en; });
  const plain = (cat, ids) => ids.map(id => ({ cat, label: names[`${cat}:${id}`], ids: [id], rateIds: [id] }));
  const sorted = cat => {
    const ids = [...(present[cat] || [])];
    const order = SPARK_GAME_ORDER[cat];
    const rank = id => { const i = order ? order.indexOf(id) : -1; return i < 0 ? 99 : i; };
    return ids.sort((a, b) => rank(a) - rank(b) || names[`${cat}:${a}`].localeCompare(names[`${cat}:${b}`]));
  };
  const set = getCriticalWhiteSet();
  const groups = set ? groupedSetSparks(set) : [];
  const showGroups = groups.some(([g]) => g !== "none");  // nessun gruppo = nessun sottotitolo
  const setRows = [];
  groups.forEach(([group, ids]) => {
    if (showGroups) setRows.push({ group });
    ids.forEach(id => {
      const plus = SCENARIO_PLUS_VARIANT[id];
      setRows.push({ cat: "white", label: names[`white:${id}`] || id, ids: [id], rateIds: plus ? [id, plus] : [id], critical: true, hasPlus: !!plus });
      if (plus && present.white && present.white.has(plus)) {
        setRows.push({ cat: "white", label: names[`white:${plus}`] || plus, ids: [plus], rateIds: null, plus: true });
      }
    });
  });
  const setIds = set ? set.sparks : [];
  const inSet = new Set(setIds.flatMap(id => [id, SCENARIO_PLUS_VARIANT[id]].filter(Boolean)));
  const sections = [
    ["blue", "blue", t("spark_color_blue"), plain("blue", sorted("blue"))],
    ["pink", "pink", t("spark_color_pink"), plain("pink", sorted("pink"))],
    ["green", "green", t("spark_color_green"), plain("green", sorted("green"))],
    ["white_set", "white", t("compare_section_white_set", { name: set ? set.name : "—" }), setRows],
  ];
  if (veteranCompareOtherWhites.checked) {
    sections.push(["white_other", "white", t("compare_section_white_other"), plain("white", sorted("white").filter(id => !inSet.has(id)))]);
  }
  sections.push(["race", "race", t("spark_color_race"), plain("race", sorted("race"))]);
  const order = readStoredList(COMPARE_SECTION_ORDER_KEY);
  const rank = key => { const i = order.indexOf(key); return i < 0 ? 99 : i; };
  return sections.filter(([, , , rows]) => rows.length)
    .map((s, i) => [s, i]).sort((a, b) => rank(a[0][0]) - rank(b[0][0]) || a[1] - b[1]).map(([s]) => s);
}

const COMPARE_SECTION_ORDER_KEY = "uma-compare-section-order";
// Generazione a fine carriera (3b.f, regole dell'utente 2026-12-13), white e gare:
// base_rate * 1.1^lineage_count, base 20% bianca / 25% ◎ / 40% oro;
// lineage_count = portatori della spark base (stelle e versioni + escluse).
// Livelli disponibili da spark_skill.json ("mid"/"gold", vedi data_updater).
const COMPARE_MODE_KEY = "uma-compare-mode";
const GEN_BASE_RATES = [["white", 0.20], ["mid", 0.25], ["gold", 0.40]];
const GEN_EXTRA = [0, 1, 2, 3];  // 0 = solo il veterano, poi +1/+2/+3 dall'altro genitore
let compareMode = "inspiration";
try { compareMode = localStorage.getItem(COMPARE_MODE_KEY) || "inspiration"; } catch (err) { /* resta ispirazione */ }

// Gare (utente 2026-12-13): stessa base della white (20%), un solo livello.
function buildGenerationGrid(cat, sparkId, carriers) {
  const info = cat === "white" ? (sparkCatalog.white.find(s => s.id === sparkId) || {}) : {};
  const levels = GEN_BASE_RATES.filter(([lv]) => lv === "white" || info[lv])
    .map(([lv, base]) => [cat === "race" ? "race" : lv, base]);
  const grid = document.createElement("table");
  grid.className = "veteran-compare-gen";
  const head = grid.insertRow();
  head.insertCell();
  GEN_EXTRA.forEach(n => { head.insertCell().textContent = n ? `+${n}` : t("compare_gen_solo"); });
  levels.forEach(([lv, base]) => {
    const tr = grid.insertRow();
    const levelLabel = lv === "mid" ? "◎" : t(`compare_level_${lv}`);
    tr.insertCell().textContent = levelLabel;
    GEN_EXTRA.forEach(n => {
      const rate = Math.min(1, base * 1.1 ** (carriers + n));
      const td = tr.insertCell();
      td.textContent = `${Math.round(rate * 100)}%`;
      td.title = t("compare_gen_title", { level: levelLabel, count: carriers + n, rate: `${(rate * 100).toFixed(1)}%` });
    });
  });
  return grid;
}
const COMPARE_COLLAPSED_KEY = "uma-compare-collapsed";

function readStoredList(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; } catch (err) { return []; }
}

function writeStoredList(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch (err) { /* non bloccante */ }
}

// Sposta "from" al posto di "to" (prima se sale, dopo se scende).
function moveInList(list, from, to) {
  const out = list.filter(x => x !== from);
  out.splice(list.indexOf(to), 0, from);
  return out;
}

// Trascinamento nativo (HTML5 drag-and-drop) per colonne e sezioni del
// confronto: "kind" impedisce di lasciare una colonna su una sezione.
let compareDrag = null;
function makeReorderable(el, kind, key, onMove) {
  el.draggable = true;
  el.addEventListener("dragstart", e => {
    compareDrag = { kind, key };
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", key);
    el.classList.add("is-dragging");
  });
  el.addEventListener("dragend", () => { compareDrag = null; el.classList.remove("is-dragging"); });
  el.addEventListener("dragover", e => {
    if (!compareDrag || compareDrag.kind !== kind || compareDrag.key === key) return;
    e.preventDefault();
    el.classList.add("is-drop-target");
  });
  el.addEventListener("dragleave", () => el.classList.remove("is-drop-target"));
  el.addEventListener("drop", e => {
    e.preventDefault();
    el.classList.remove("is-drop-target");
    if (compareDrag && compareDrag.kind === kind && compareDrag.key !== key) onMove(compareDrag.key, key);
  });
}

function renderVeteranCompare() {
  if (!veteranCompareTable) return;
  const switchHost = document.getElementById("veteran-compare-rate-switch");
  switchHost.innerHTML = "";
  switchHost.appendChild(buildSparkViewSwitch([["inspiration", "compare_mode_inspiration"], ["career", "compare_mode_career"]],
    compareMode, false, v => {
      compareMode = v;
      try { localStorage.setItem(COMPARE_MODE_KEY, v); } catch (err) { /* non bloccante */ }
    }));
  switchHost.appendChild(buildSparkViewSwitch([["inh", "spark_view_inh"], ["run", "spark_view_run"]], sparkRateView,
    false, v => { sparkRateView = v; }));
  veteranCompareTable.innerHTML = "";
  const career = compareMode === "career";
  const legend = document.getElementById("veteran-compare-legend");
  legend.innerHTML = ["cell", "rate", "ia", ...(career ? ["career"] : []), "ui"].map(k => `<p>${t(`compare_legend_${k}`)}</p>`).join("");
  const cols = veteranCompareIds.map(id => veteransCache.find(v => v.id === id)).filter(Boolean)
    .map(v => ({ v, ancestors: veteranAncestors(v) }));
  legend.parentElement.hidden = cols.length < COMPARE_MIN || !whiteSets;
  if (cols.length < COMPARE_MIN || !whiteSets) {
    const p = document.createElement("p");
    p.className = "placeholder";
    p.textContent = t("veteran_compare_empty");
    veteranCompareTable.appendChild(p);
    return;
  }
  const sections = compareRows(cols);
  const collapsed = readStoredList(COMPARE_COLLAPSED_KEY);
  const table = document.createElement("table");
  table.className = "veteran-compare-matrix";
  table.style.setProperty("--compare-cols", cols.length);
  table.classList.toggle("is-career", career);
  const colgroup = document.createElement("colgroup");
  colgroup.innerHTML = `<col class="veteran-compare-label-col">` + `<col>`.repeat(cols.length);
  table.appendChild(colgroup);
  const head = table.createTHead().insertRow();
  head.appendChild(document.createElement("th"));
  cols.forEach(c => {
    const th = document.createElement("th");
    th.className = "veteran-compare-head";
    th.title = t("compare_drag_column");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "veteran-compare-remove";
    remove.title = t("compare_remove");
    remove.setAttribute("aria-label", `${t("compare_remove")}: ${c.v.name}`);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      setVeteranCompareIds(veteranCompareIds.filter(id => id !== c.v.id));
      renderVeteranCompare();
    });
    th.appendChild(remove);
    th.appendChild(buildPortraitWrap(c.v.character, c.v.card_id));
    th.querySelectorAll("img").forEach(img => { img.draggable = false; });
    const name = document.createElement("span");
    name.className = "veteran-compare-name";
    name.textContent = c.v.name;
    const ia = document.createElement("span");
    ia.className = "veteran-compare-ia";
    ia.textContent = `IA ${c.v.affinity ? c.v.affinity.total : 0}`;
    th.append(name, ia);
    makeReorderable(th, "column", c.v.id, (from, to) => {
      setVeteranCompareIds(moveInList(veteranCompareIds, from, to));
      renderVeteranCompare();
    });
    head.appendChild(th);
  });
  sections.forEach(([key, cat, title, rows]) => {
    const body = table.createTBody();
    body.className = "veteran-compare-body";
    body.dataset.cat = cat;
    body.classList.toggle("is-collapsed", collapsed.includes(key));
    const sectionRow = body.insertRow();
    sectionRow.className = "veteran-compare-section";
    sectionRow.title = t("compare_drag_section");
    const sc = sectionRow.insertCell();
    sc.colSpan = cols.length + 1;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "veteran-compare-section-toggle";
    toggle.setAttribute("aria-expanded", String(!collapsed.includes(key)));
    toggle.textContent = `${title} (${rows.filter(r => !r.group).length})`;
    sc.appendChild(toggle);
    sectionRow.addEventListener("click", () => {
      const now = readStoredList(COMPARE_COLLAPSED_KEY);
      writeStoredList(COMPARE_COLLAPSED_KEY, now.includes(key) ? now.filter(k => k !== key) : [...now, key]);
      renderVeteranCompare();
    });
    makeReorderable(sectionRow, "section", key, (from, to) => {
      writeStoredList(COMPARE_SECTION_ORDER_KEY, moveInList(sections.map(s => s[0]), from, to));
      renderVeteranCompare();
    });
    rows.forEach(r => {
      const tr = body.insertRow();
      if (r.group) {
        tr.className = "veteran-compare-group";
        const gc = tr.insertCell();
        gc.colSpan = cols.length + 1;
        const span = document.createElement("span");
        span.textContent = t(`white_group_${r.group}`);
        gc.appendChild(span);
        return;
      }
      const label = tr.insertCell();
      label.className = "veteran-compare-label";
      label.textContent = r.label;
      label.title = r.label;
      // rate = % mostrata (con le + per la riga base); il verde segue la %
      // mostrata, ma mai su una cella senza la spark della riga.
      const cells = cols.map(c => {
        const own = compareCell(c.ancestors, r.cat, r.ids);
        const shown = r.rateIds ? compareCell(c.ancestors, r.cat, r.rateIds).carriers : [];
        const rate = shown.length ? sparkRateValue(r.cat, shown) : null;
        const gen = career && (r.cat === "white" || r.cat === "race");
        return { own, rate, metric: own.stars === 0 ? 0 : gen ? own.holders : (rate ?? own.stars) };
      });
      if (r.plus) {
        const tag = document.createElement("span");
        tag.className = "veteran-compare-tag";
        tag.textContent = t("compare_plus_note");
        label.title = t("compare_plus_title");
        label.appendChild(tag);
      }
      const best = Math.max(...cells.map(x => x.metric));
      const allSame = cells.every(x => x.metric === best);
      cells.forEach(x => {
        const td = tr.insertCell();
        td.className = "veteran-compare-cell";
        if (best > 0 && !allSame && x.metric === best) td.classList.add("is-best");
        if (career && (r.cat === "white" || r.cat === "race") && !r.plus) {
          td.appendChild(buildGenerationGrid(r.cat, r.ids[0], x.own.holders));
          return;
        }
        const inner = document.createElement("span");
        inner.className = "veteran-compare-cell-inner";
        if (x.own.stars === 0) {
          inner.appendChild(document.createTextNode("—"));
        } else {
          const count = document.createElement("span");
          count.textContent = `${x.own.stars}★ ${x.own.holders}/3`;
          inner.appendChild(count);
        }
        if (x.rate !== null) {
          const rate = document.createElement("span");
          rate.className = "spark-rate";
          rate.textContent = formatSparkRate(r.cat, x.rate);
          if (r.hasPlus) rate.title = t("compare_base_rate_title");
          inner.appendChild(rate);
        }
        td.appendChild(inner);
      });
    });
  });
  veteranCompareTable.appendChild(table);
}

document.getElementById("veteran-compare-pick").addEventListener("click", () => {
  veteranCompareSelection = veteranCompareIds.filter(id => veteransCache.some(v => v.id === id));
  openVeteranImportModal();
});
veteranImportDoneButton.addEventListener("click", () => {
  setVeteranCompareIds(veteranCompareSelection);
  closeVeteranImportModal();
  renderVeteranCompare();
});
veteranCompareOtherWhites.addEventListener("change", renderVeteranCompare);

const aceSuggest = makeVeteranSuggest("ace", () => aceInputChanged());
const rentalSuggest = makeVeteranSuggest("rental", () => updateRentalVeteranState());

function populateSuggestConditions() {
  aceSuggest.populate();
  rentalSuggest.populate();
}

// Chip di un filtro spark (popup veterani e white di rental/piano ace).
function buildSparkFilterChip(f, wholeKey, onRemove) {
  const chip = document.createElement("span");
  chip.className = "ace-slot-spark-chip";
  chip.dataset.cat = f.category;
  const scope = wholeKey ? ` · ${t(f.scope === "whole" ? wholeKey : "veteran_filter_scope_parent")}` : "";
  chip.textContent = `${f.name} ≥ ${f.minStars}★${scope} `;
  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.title = t("ace_slot_spark_remove_title");
  removeBtn.textContent = "×";
  removeBtn.addEventListener("click", onRemove);
  chip.appendChild(removeBtn);
  return chip;
}

function renderVeteranFilterList() {
  veteranFilterListEl.innerHTML = "";
  veteranFilters.forEach((f, idx) => veteranFilterListEl.appendChild(
    buildSparkFilterChip(f, "veteran_filter_scope_whole", () => {
      veteranFilters.splice(idx, 1);
      renderVeteranImportList();
    })));
}

function buildVeteranPick(v) {
  const pick = document.createElement("button");
  pick.type = "button";
  pick.className = "veteran-pick";
  pick.title = v.name;  // il nome distingue le copie (vedi veterans.py)
  pick.appendChild(buildPortraitWrap(v.character, v.card_id));
  const costumeTag = buildCostumeTag(v.card_id);
  if (costumeTag) pick.appendChild(costumeTag);
  pick.appendChild(buildVeteranScore(v));
  (v.pink_sparks || []).forEach(s => {
    const pink = document.createElement("span");
    pink.className = "veteran-pick-pink";
    pink.textContent = `${s.name_en} ${"★".repeat(s.stars)}`;
    pick.appendChild(pink);
  });
  const conflict = veteranImportTarget
    && parentSlotConflict(v.character, veteranImportTarget.aceIndex, veteranImportTarget.role);
  if (conflict) {
    pick.disabled = true;
    pick.title = `${v.name} — ${conflict}`;
  }
  if (veteranCompareSelection) {
    const on = veteranCompareSelection.includes(v.id);
    pick.classList.toggle("veteran-pick-selected", on);
    pick.setAttribute("aria-pressed", on ? "true" : "false");
    pick.disabled = !on && veteranCompareSelection.length >= COMPARE_MAX;
  }
  pick.addEventListener("click", () => {
    if (veteranCompareSelection) {
      const i = veteranCompareSelection.indexOf(v.id);
      if (i >= 0) veteranCompareSelection.splice(i, 1);
      else if (veteranCompareSelection.length < COMPARE_MAX) veteranCompareSelection.push(v.id);
      renderVeteranImportList();
    } else if (veteranImportTarget) {
      importVeteranIntoSlot(veteranImportTarget.aceIndex, veteranImportTarget.role, v);
      closeVeteranImportModal();
    } else {
      selectedVeteranId = v.id;
      veteransSearchInput.value = "";
      closeVeteranImportModal();
      openVeteransModal();
    }
  });
  return pick;
}

function renderVeteranImportList() {
  renderVeteranFilterList();
  veteranImportListEl.innerHTML = "";
  const available = veteransCache.filter(veteranPassesGlobalFilter);
  const shown = sortVeterans(available.filter(v => veteranMatchesFilters(v)), veteranPickerSort.value);
  veteranPickerCount.textContent = t("veteran_picker_count", { shown: shown.length, total: available.length });
  if (shown.length === 0) {
    const p = document.createElement("p");
    p.className = "placeholder";
    p.textContent = t(available.length ? "veteran_picker_none" : "veterans_empty");
    veteranImportListEl.appendChild(p);
    return;
  }
  shown.forEach(v => veteranImportListEl.appendChild(buildVeteranPick(v)));
  if (veteranCompareSelection) {
    setCompareButton(veteranImportDoneButton, veteranCompareSelection.length);
  }
}

veteranFilterCategory.addEventListener("change", populateVeteranFilterSparks);
veteranFilterSearch.addEventListener("input", populateVeteranFilterSparks);
veteranFilterScope.addEventListener("change", populateVeteranFilterStars);
veteranPickerSort.addEventListener("change", renderVeteranImportList);
veteranFilterAddButton.addEventListener("click", () => {
  const key = veteranFilterSpark.value;
  if (!key) return;
  veteranFilters.push({
    category: veteranFilterCategory.value,
    key,
    name: veteranFilterSpark.selectedOptions[0].textContent,
    minStars: Number(veteranFilterStars.value),
    scope: veteranFilterScope.value,
  });
  renderVeteranImportList();
});

async function openVeteranImportModal(aceIndex, role) {
  veteranImportTarget = aceIndex ? { aceIndex, role } : null;
  if (veteranImportTarget) lastAceTarget = `${aceIndex}:${role}`;
  await charactersLoadedPromise;
  if (veteransCache.length === 0) await loadVeterans();
  veteranImportTitle.textContent = t(veteranCompareSelection ? "veteran_compare_pick_title"
    : veteranImportTarget ? "veteran_import_modal_title" : "veteran_picker_title_browse");
  veteranImportDoneButton.hidden = !veteranCompareSelection;
  populateVeteranFilterSparks();
  populateVeteranFilterStars();
  renderVeteranImportList();
  veteranImportModal.hidden = false;
}

veteranPickerOpenButton.addEventListener("click", () => openVeteranImportModal());

function closeVeteranImportModal() {
  veteranImportModal.hidden = true;
  veteranImportTarget = null;
  veteranCompareSelection = null;
}

aceSlotVeteranImportButtons.forEach(btn => {
  btn.addEventListener("click", () => openVeteranImportModal(btn.dataset.aceIndex, btn.dataset.role));
});

veteranImportCancelButton.addEventListener("click", closeVeteranImportModal);
veteranImportModal.addEventListener("click", event => {
  if (event.target === veteranImportModal) closeVeteranImportModal();  // click fuori dal box chiude, come gli altri modal
});

// --- Piano ace: regole sui genitori -----------------------------------------
function slotSelect(aceIndex, role) {
  return document.querySelector(`.ace-slot-select[data-ace-index="${aceIndex}"][data-role="${role}"]`);
}

function aceCharSelect(aceIndex) {
  return document.querySelector(`.ace-character-select[data-ace-index="${aceIndex}"]`);
}

// Mai un personaggio genitore di se' stesso, ne' lo stesso personaggio come
// genitore 1 e 2. Le regole usano il NOME BASE (varianti incluse, come nel
// gioco, 2026-11-22): niente Oguri Cap (Xmas) genitore di Oguri Cap, niente
// El Condor Pasa genitore 1 e El Condor Pasa (Og) genitore 2. Un cambio che
// crea un conflitto viene annullato subito (torna "automatico"). changedRole =
// lo slot appena cambiato: in un conflitto genitore1/genitore2 e' lui a essere
// svuotato. I nonni vengono dal veterano (in gioco gia' validi) o dal calcolo.
function sameBase(a, b) {
  return !!a && !!b && baseCharacter(a) === baseCharacter(b);
}

function clearSlot(aceIndex, role) {
  const sel = slotSelect(aceIndex, role);
  sel.value = "";
  clearBranch(aceIndex, role);
  sel.dispatchEvent(new Event("change"));
}

function enforceNoSelfParent(aceIndex, changedRole) {
  const aceChar = aceCharSelect(aceIndex).value;
  ["parent1", "parent2"].forEach(role => {
    if (sameBase(aceChar, slotSelect(aceIndex, role).value)) clearSlot(aceIndex, role);
  });
  if (sameBase(slotSelect(aceIndex, "parent1").value, slotSelect(aceIndex, "parent2").value)) {
    clearSlot(aceIndex, changedRole === "parent1" ? "parent1" : "parent2");
  }
}

aceCharacterSelects.forEach(select => {
  select.addEventListener("change", () => {
    enforceNoSelfParent(select.dataset.aceIndex);
    aceInputChanged();
  });
});

aceSlotSelects.forEach(select => {
  select.addEventListener("change", event => {
    const { aceIndex, role } = select.dataset;
    // Un cambio genuino dell'utente (event.isTrusted) toglie il veterano e i
    // suoi nonni; i dispatch programmatici (import, annullamento) hanno gia'
    // impostato i dati giusti prima del "change".
    if (event.isTrusted) clearBranch(aceIndex, role);
    enforceNoSelfParent(aceIndex, role);
    aceInputChanged();
  });
});

loadFileInput.addEventListener("change", () => {
  const file = loadFileInput.files[0];
  if (file) handleLoadFile(file);
  loadFileInput.value = "";  // permette di ricaricare lo stesso file una seconda volta
});

// Controllo manuale delle affinita' con uma.moe (pulsante nelle impostazioni,
// vedi check_affinity_umamoe.py): esito in un avviso a scomparsa.
const affinityCheckButton = document.getElementById("affinity-check-button");
const affinityCheckToast = document.getElementById("affinity-check-toast");
let affinityToastTimer;

function showAffinityToast(message) {
  clearTimeout(affinityToastTimer);
  affinityCheckToast.textContent = message;
  affinityCheckToast.hidden = true;
  void affinityCheckToast.offsetWidth;  // fa ripartire l'animazione di dissolvenza
  affinityCheckToast.hidden = false;
  affinityToastTimer = setTimeout(() => { affinityCheckToast.hidden = true; }, 8000);
}

affinityCheckButton.addEventListener("click", async () => {
  affinityCheckButton.disabled = true;
  affinityCheckButton.textContent = t("affinity_check_running");
  try {
    const resp = await fetch("/api/affinity_check", { method: "POST" });
    const data = await resp.json();
    if (!resp.ok) {
      showAffinityToast(data.error || t("error_unknown"));
    } else if (data.diffs > 0) {
      const names = data.by_character.slice(0, 3).map(([name]) => name).join(", ");
      showAffinityToast(t("affinity_check_diff", { count: data.diffs, names }));
    } else {
      showAffinityToast(t("affinity_check_same"));
    }
  } catch (err) {
    showAffinityToast(err.message);
  } finally {
    affinityCheckButton.disabled = false;
    affinityCheckButton.textContent = t("btn_affinity_check");
  }
});

// --- Cronologia dei veterani (mappa SVG, fase 4) ---
// Layout generico, calcolato da qualunque lista (/api/veterans/history),
// nessuna libreria. Fasce orizzontali = generazioni (1 + generazione del
// genitore piu' giovane), le piu' vecchie in alto. Dentro una fascia l'ordine
// orizzontale serve solo a contenere i rami: si parte dalla data e si
// riordina con qualche passata "baricentro" (media x di genitori, poi dei
// figli) per ridurre gli incroci. I vicini si sfalsano su HISTORY_STAGGER
// sotto-righe, cosi' i nomi non si sovrappongono.
const HISTORY_COL = 64, HISTORY_SUB = 64, HISTORY_STAGGER = 3, HISTORY_GAP = 48, HISTORY_R = 24;
const HISTORY_BAND = HISTORY_SUB * HISTORY_STAGGER + HISTORY_GAP;
const SVG_NS = "http://www.w3.org/2000/svg";
const historyMap = document.getElementById("history-map");
const historyViewport = document.getElementById("history-viewport");
const historyView = { x: 20, y: 20, k: 1 };
let historyData = null;  // {nodes: Map id -> {v, x, y, el}, bands, width, height}
let veteransTab = "compare";
let historyFocus = null;  // veterano evidenziato (radice dell'albero da salvare)
let historyTrees = [];    // [{name, root, color, on}], /api/history_trees

function showVeteransTab(tab) {
  veteransTab = tab;
  document.querySelectorAll("[data-veterans-tab]").forEach(b =>
    b.classList.toggle("mode-tab-active", b.dataset.veteransTab === tab));
  document.getElementById("veterans-compare-panel").hidden = tab !== "compare";
  document.getElementById("veterans-history-panel").hidden = tab !== "history";
  document.getElementById("veterans-inventory-panel").hidden = tab !== "inventory";
  document.getElementById("white-sets-block").hidden = tab === "history";
  if (tab === "history" && !historyData) loadHistoryMap();
  if (tab === "inventory") loadInventory();
}
document.querySelectorAll("[data-veterans-tab]").forEach(b =>
  b.addEventListener("click", () => showVeteransTab(b.dataset.veteransTab)));

function layoutHistory(list) {
  const vs = [...list].sort((a, b) => (a.created_at || "9").localeCompare(b.created_at || "9"));
  const byId = new Map(vs.map(v => [v.id, { v, parents: [], children: [] }]));
  byId.forEach(n => n.v.parents.forEach(p => {
    if (byId.has(p)) { n.parents.push(byId.get(p)); byId.get(p).children.push(n); }
  }));
  const gen = n => n.gen ?? (n.gen = 1 + Math.max(0, ...n.parents.map(gen)));
  const bands = [];
  byId.forEach(n => (bands[gen(n) - 1] = bands[gen(n) - 1] || []).push(n));  // gia' in ordine di data
  const loops = detectHistoryLoops(byId);
  // Posizioni in "slot" interi (x = slot * HISTORY_COL, 0 = centro). Ogni
  // loop ha al massimo un nodo per fascia (un percorso sale sempre di
  // generazione), quindi puo' avere una colonna fissa: i suoi nodi la
  // occupano in ogni fascia, gli altri riempiono gli slot liberi piu'
  // vicini al centro, nell'ordine dato dal baricentro di genitori/figli.
  const fill = (band, fixed) => {
    const free = band.filter(n => !fixed.has(n)).sort((a, c) => a.key - c.key);
    const taken = new Set(band.filter(n => fixed.has(n)).map(n => fixed.get(n)));
    const slots = [];
    for (let d = 0; slots.length < free.length; d++) {
      [-d, d].forEach(sl => { if (!taken.has(sl) && !slots.includes(sl) && slots.length < free.length) slots.push(sl); });
    }
    slots.sort((a, c) => a - c);
    free.forEach((n, k) => { n.slot = slots[k]; });
    band.forEach(n => { if (fixed.has(n)) n.slot = fixed.get(n); });
  };
  const mean = (ns, self) => ns.length ? ns.reduce((a, m) => a + m.slot, 0) / ns.length : self.slot;
  const passes = fixed => {
    for (let pass = 0; pass < 6; pass++) {
      bands.forEach(b => { b.forEach(n => { n.key = mean(n.parents, n); }); fill(b, fixed); });
      [...bands].reverse().forEach(b => { b.forEach(n => { n.key = mean(n.children, n); }); fill(b, fixed); });
    }
  };
  bands.forEach(b => b.forEach((n, k) => { n.key = k; }));
  bands.forEach(b => fill(b, new Map()));
  passes(new Map());
  // Colonna di ogni loop = media dei suoi slot, la piu' vicina libera.
  const fixed = new Map(), cols = new Set();
  loops.forEach(({ path }) => {
    let c = Math.round(path.reduce((a, n) => a + n.slot, 0) / path.length);
    for (let d = 0; ; d++) {
      const pick = [c - d, c + d].find(x => !cols.has(x));
      if (pick !== undefined) { c = pick; break; }
    }
    cols.add(c);
    path.forEach(n => fixed.set(n, c));
  });
  passes(fixed);
  const all = [...byId.values()];
  const left = Math.min(...all.map(n => n.slot));
  bands.forEach((b, g) => b.forEach(n => {
    n.x = (n.slot - left) * HISTORY_COL;
    n.y = g * HISTORY_BAND + ((n.slot % HISTORY_STAGGER) + HISTORY_STAGGER) % HISTORY_STAGGER * HISTORY_SUB;
  }));
  return { nodes: byId, loops, bands: bands.length,
    width: Math.max(...all.map(n => n.x)) + HISTORY_COL, height: bands.length * HISTORY_BAND };
}

// Loop individuati in automatico: il percorso genitore -> figlio piu' lungo
// (in generazioni) tra i veterani non ancora colorati e' il loop
// principale; si ripete sul resto finche' ci sono percorsi di almeno
// HISTORY_LOOP_MIN veterani. Un ramo che parte da un loop gia' colorato
// colora anche l'arco d'attacco (il nodo di partenza resta del suo loop).
// ponytail: euristica "percorso piu' lungo", non conosce le intenzioni del
// giocatore; se serve, loop scelti a mano con gli alberi salvati.
const HISTORY_LOOP_MIN = 3;
const HISTORY_LOOP_COLORS = ["#e8590c", "#1c7ed6", "#2f9e44", "#ae3ec9", "#f08c00", "#0ca678", "#e64980", "#4263eb"];

function detectHistoryLoops(nodes) {
  const order = [...nodes.values()].sort((a, b) => a.gen - b.gen);
  const loops = [];
  while (loops.length < HISTORY_LOOP_COLORS.length) {
    let best = null;
    order.forEach(n => {
      n.len = 0;
      if (n.loop !== undefined) return;
      n.prev = n.parents.filter(p => p.loop === undefined).sort((a, b) => b.len - a.len)[0] || null;
      n.len = 1 + (n.prev ? n.prev.len : 0);
      if (!best || n.len > best.len) best = n;
    });
    if (!best || best.len < HISTORY_LOOP_MIN) break;
    const path = [];
    for (let n = best; n; n = n.prev) path.unshift(n);
    const first = path[0];
    const attach = first.parents.sort((a, b) => b.gen - a.gen)[0] || null;  // genitore gia' colorato
    path.forEach(n => { n.loop = loops.length; });
    loops.push({ path, attach });
  }
  return loops;
}

function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs || {}).forEach(([k, val]) => el.setAttribute(k, val));
  return el;
}

async function loadHistoryMap() {
  const list = await fetch("/api/veterans/history").then(r => r.json());
  historyData = layoutHistory(list);
  historyViewport.replaceChildren();
  const defs = svgEl("defs");
  defs.appendChild(svgEl("clipPath", { id: "history-clip" })).appendChild(svgEl("circle", { r: HISTORY_R }));
  historyViewport.appendChild(defs);
  const bandsG = svgEl("g"), edges = svgEl("g"), dots = svgEl("g");
  historyViewport.append(bandsG, edges, dots);
  for (let g = 0; g < historyData.bands; g++) {
    const top = g * HISTORY_BAND - HISTORY_R - HISTORY_GAP / 2;
    bandsG.appendChild(svgEl("rect", { class: `history-band${g % 2 ? " is-odd" : ""}`,
      x: -HISTORY_COL * 2, y: top, width: historyData.width + HISTORY_COL * 3, height: HISTORY_BAND }));
    const label = svgEl("text", { class: "history-band-label", x: -HISTORY_COL * 2 + 8, y: top + 18 });
    label.textContent = t("history_generation", { n: g + 1 });
    bandsG.appendChild(label);
  }
  historyData.nodes.forEach(n => {
    n.v.parents.forEach(pid => {
      const p = historyData.nodes.get(pid);
      if (!p) return;
      const my = (p.y + n.y) / 2;
      const path = svgEl("path", { class: "history-edge", d: `M${p.x},${p.y} C${p.x},${my} ${n.x},${my} ${n.x},${n.y}` });
      path.dataset.child = n.v.id; path.dataset.parent = pid;
      edges.appendChild(path);
    });
    const g = svgEl("g", { class: "history-node", transform: `translate(${n.x},${n.y})` });
    if (n.v.deleted_at) g.classList.add("is-deleted");
    g.dataset.id = n.v.id;
    g.appendChild(svgEl("circle", { class: "history-halo", r: HISTORY_R + 12 }));  // filtri spark
    g.appendChild(svgEl("circle", { class: "history-dot", r: HISTORY_R }));
    const fallback = svgEl("text", { class: "history-initials", "text-anchor": "middle", dy: "0.35em" });
    fallback.textContent = characterInitials(n.v.character);
    g.appendChild(fallback);
    const base = `/api/portrait/${encodeURIComponent(n.v.character)}`;
    const img = svgEl("image", { x: -HISTORY_R, y: -HISTORY_R, width: 2 * HISTORY_R, height: 2 * HISTORY_R, "clip-path": "url(#history-clip)", href: n.v.card_id ? `/api/portrait/card/${n.v.card_id}` : base });
    img.addEventListener("error", () => { if (img.getAttribute("href") !== base) img.setAttribute("href", base); else img.remove(); });
    g.appendChild(img);
    const label = svgEl("text", { class: "history-label", "text-anchor": "middle", y: HISTORY_R + 12 });
    label.textContent = n.v.name;
    g.appendChild(label);
    const tip = svgEl("title"); tip.textContent = `${n.v.name} · ${n.v.created_at || ""}`;
    g.appendChild(tip);
    dots.appendChild(g);
    n.el = g;
  });
  historyData.loops.forEach(({ path, attach }, i) => {
    const color = HISTORY_LOOP_COLORS[i];
    const steps = attach ? [attach, ...path] : path;
    path.forEach(n => { n.el.classList.add("in-loop"); n.el.style.setProperty("--loop", color); });
    steps.slice(1).forEach((n, j) => {
      const e = historyViewport.querySelector(`.history-edge[data-child="${CSS.escape(n.v.id)}"][data-parent="${CSS.escape(steps[j].v.id)}"]`);
      if (e) { e.classList.add("in-loop"); e.style.setProperty("--loop", color); edges.appendChild(e); }  // sopra gli altri archi
    });
  });
  historyTrees = await fetch("/api/history_trees").then(r => r.json()).catch(() => []);
  renderHistoryTrees();
  populateHistoryFilterSparks();
  applyHistoryFilters();
  renderHistorySelection();
  renderHistoryPurge();
  document.getElementById("history-names").replaceChildren(...[...historyData.nodes.values()]
    .filter(n => !n.v.deleted_at).map(n => Object.assign(document.createElement("option"), { value: n.v.name })));
  fitHistory();
}

function applyHistoryView() {
  historyViewport.setAttribute("transform", `translate(${historyView.x},${historyView.y}) scale(${historyView.k})`);
}

function fitHistory() {
  // Stesso riquadro delle fasce disegnate in loadHistoryMap.
  const box = historyMap.getBoundingClientRect();
  const x0 = -HISTORY_COL * 2, y0 = -HISTORY_R - HISTORY_GAP / 2;
  const w = historyData.width + HISTORY_COL * 3, h = historyData.height;
  historyView.k = Math.min(box.width / w, box.height / h, 1.5);
  historyView.x = -x0 * historyView.k + (box.width - w * historyView.k) / 2;
  historyView.y = -y0 * historyView.k;
  applyHistoryView();
}

function zoomHistory(factor, cx, cy) {
  const k = Math.min(4, Math.max(0.05, historyView.k * factor));
  historyView.x = cx - (cx - historyView.x) * k / historyView.k;
  historyView.y = cy - (cy - historyView.y) * k / historyView.k;
  historyView.k = k;
  applyHistoryView();
}

function centerHistoryOn(n) {
  const box = historyMap.getBoundingClientRect();
  historyView.k = Math.max(historyView.k, 1);
  historyView.x = box.width / 2 - n.x * historyView.k;
  historyView.y = box.height / 2 - n.y * historyView.k;
  applyHistoryView();
}

// Evidenzia l'albero (antenati) di un veterano; null = nessuna evidenza.
function historyAncestors(id) {
  const keep = new Set();
  const stack = id ? [id] : [];
  while (stack.length) {
    const cur = stack.pop();
    if (keep.has(cur) || !historyData.nodes.has(cur)) continue;
    keep.add(cur);
    historyData.nodes.get(cur).v.parents.forEach(p => p && stack.push(p));
  }
  return keep;
}

function highlightHistory(id) {
  historyFocus = id;
  historySaveTreeButton.disabled = !id;
  const keep = historyAncestors(id);
  // Discendenti (spunta): solo evidenza, l'albero salvato resta lui + antenati.
  const stack = id && historyDescendantsBox.checked ? [historyData.nodes.get(id)] : [];
  while (stack.length) stack.pop().children.forEach(c => { if (!keep.has(c.v.id)) { keep.add(c.v.id); stack.push(c); } });
  historyMap.classList.toggle("has-focus", !!id);
  historyData.nodes.forEach((n, nid) => n.el.classList.toggle("is-focus", keep.has(nid)));
  historyViewport.querySelectorAll(".history-edge").forEach(e =>
    e.classList.toggle("is-focus", keep.has(e.dataset.child) && keep.has(e.dataset.parent)));
}

historyMap.addEventListener("wheel", e => {
  e.preventDefault();
  const box = historyMap.getBoundingClientRect();
  zoomHistory(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - box.left, e.clientY - box.top);
}, { passive: false });

// Trascinamento: oltre 4 px non e' un clic.
let historyDrag = null;
historyMap.addEventListener("pointerdown", e => {
  historyDrag = { sx: e.clientX, sy: e.clientY, x: historyView.x, y: historyView.y, moved: false };
  historyMap.setPointerCapture(e.pointerId);
});
historyMap.addEventListener("pointermove", e => {
  if (!historyDrag) return;
  const dx = e.clientX - historyDrag.sx, dy = e.clientY - historyDrag.sy;
  if (Math.abs(dx) + Math.abs(dy) > 4) historyDrag.moved = true;
  if (!historyDrag.moved) return;
  historyView.x = historyDrag.x + dx; historyView.y = historyDrag.y + dy;
  applyHistoryView();
});
// Doppio clic sullo stesso veterano = aggiungi/togli dal confronto e
// l'evidenza torna com'era prima del primo clic. Con "Modalita' selezione"
// basta il clic semplice e l'evidenza non cambia.
let historyLastClick = { id: null, at: 0, focusBefore: null };
historyMap.addEventListener("pointerup", e => {
  const drag = historyDrag; historyDrag = null;
  if (!drag || drag.moved) return;
  const node = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.closest?.(".history-node"))?.closest(".history-node");
  const id = node ? node.dataset.id : null;
  if (id && historySelectBox.checked) return toggleHistorySelection(id);
  if (id && historyPurgeBox.checked) return toggleHistoryPurge(id);
  const last = historyLastClick;
  if (id && last.id === id && e.timeStamp - last.at < 400) {
    historyLastClick = { id: null, at: 0, focusBefore: null };
    highlightHistory(last.focusBefore);
    return toggleHistorySelection(id);
  }
  historyLastClick = { id, at: e.timeStamp, focusBefore: historyFocus };
  highlightHistory(id);
});

document.getElementById("history-zoom-in").addEventListener("click", () => {
  const b = historyMap.getBoundingClientRect(); zoomHistory(1.3, b.width / 2, b.height / 2);
});
document.getElementById("history-zoom-out").addEventListener("click", () => {
  const b = historyMap.getBoundingClientRect(); zoomHistory(1 / 1.3, b.width / 2, b.height / 2);
});
document.getElementById("history-fit").addEventListener("click", () => historyData && fitHistory());
document.getElementById("history-search").addEventListener("change", e => {
  const q = e.target.value.trim().toLowerCase();
  const n = historyData && [...historyData.nodes.values()].find(n => !n.v.deleted_at && n.v.name.toLowerCase() === q)
    || historyData && [...historyData.nodes.values()].find(n => n.v.name.toLowerCase().includes(q));
  if (!q || !n) return;
  centerHistoryOn(n);
  highlightHistory(n.v.id);
});
document.getElementById("history-loops").addEventListener("change", e =>
  historyMap.classList.toggle("hide-loops", !e.target.checked));

// --- Alberi salvati: radice + antenati (ricalcolati), anelli colorati ---
// Piu' alberi accesi sullo stesso veterano = anelli concentrici (fonte
// comune a piu' loop).
const historySaveTreeButton = document.getElementById("history-save-tree");
const historyTreeError = document.getElementById("history-tree-error");

function showHistoryTreeError(msg) {
  historyTreeError.textContent = msg || "";
  historyTreeError.hidden = !msg;
}

async function saveHistoryTrees() {
  renderHistoryTrees();
  try {
    const resp = await fetch("/api/history_trees", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trees: historyTrees }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || resp.status);
  } catch (err) {
    showHistoryTreeError(t("history_tree_save_error", { error: err.message }));
  }
}

function renderHistoryTrees() {
  historyViewport.querySelectorAll(".history-ring").forEach(r => r.remove());
  const rings = new Map();  // id veterano -> colori degli alberi accesi
  historyTrees.filter(tr => tr.on).forEach(tr => historyAncestors(tr.root).forEach(id =>
    rings.set(id, [...(rings.get(id) || []), tr.color])));
  rings.forEach((colors, id) => colors.forEach((color, i) => {
    const ring = svgEl("circle", { class: "history-ring", r: HISTORY_R + 5 + i * 5, stroke: color });
    historyData.nodes.get(id).el.querySelector(".history-halo").after(ring);  // sopra l'alone
  }));
  const bar = document.getElementById("history-trees");
  bar.replaceChildren(...historyTrees.map((tr, i) => {
    const chip = document.createElement("span");
    chip.className = "history-tree-chip";
    const on = Object.assign(document.createElement("input"), { type: "checkbox", checked: tr.on, title: t("history_tree_toggle") });
    on.addEventListener("change", () => { tr.on = on.checked; saveHistoryTrees(); });
    const color = Object.assign(document.createElement("input"), { type: "color", value: tr.color, title: t("history_tree_color") });
    color.addEventListener("change", () => { tr.color = color.value; saveHistoryTrees(); });
    const open = Object.assign(document.createElement("button"), { type: "button", className: "history-tree-open", textContent: tr.name });
    const root = historyData.nodes.get(tr.root);
    open.title = root ? t("history_tree_open") : t("history_tree_missing");
    open.disabled = !root;
    open.addEventListener("click", () => { centerHistoryOn(root); highlightHistory(tr.root); });
    const del = Object.assign(document.createElement("button"), { type: "button", className: "history-tree-open", textContent: "×", title: t("history_tree_delete") });
    del.addEventListener("click", () => {
      if (!confirm(t("history_tree_delete_confirm", { name: tr.name }))) return;
      historyTrees.splice(i, 1);
      saveHistoryTrees();
    });
    chip.append(on, color, open, del);
    return chip;
  }));
}

historySaveTreeButton.addEventListener("click", () => {
  if (!historyFocus) return;
  const name = prompt(t("history_tree_name_prompt"), historyData.nodes.get(historyFocus).v.name);
  if (name === null) return;
  if (!name.trim()) return showHistoryTreeError(t("history_tree_name_empty"));
  if (historyTrees.some(tr => tr.name === name.trim())) return showHistoryTreeError(t("history_tree_name_taken"));
  showHistoryTreeError(null);
  historyTrees.push({ name: name.trim(), root: historyFocus, on: true,
    color: HISTORY_LOOP_COLORS[historyTrees.length % HISTORY_LOOP_COLORS.length] });
  saveHistoryTrees();
});

const historyDescendantsBox = document.getElementById("history-descendants");
historyDescendantsBox.addEventListener("change", () => historyData && highlightHistory(historyFocus));

// --- Filtri spark sulla mappa (2026-12-08) ---
// Stesso costruttore del popup, stato separato; conta solo il veterano
// (scope "parent" fisso: i genitori si vedono gia' sulla mappa), cancellati
// compresi. Chi passa ha un alone; se sta in un loop anche sfondo col colore
// del loop, e gli archi del loop tra due veterani che passano si ispessiscono:
// si vede dove la spark resta lungo il loop e dove si perde.
const historyFilters = [];
const historyFilterCategory = document.getElementById("history-filter-category");
const historyFilterSearch = document.getElementById("history-filter-search");
const historyFilterSpark = document.getElementById("history-filter-spark");
const historyFilterStars = document.getElementById("history-filter-stars");

function populateHistoryFilterSparks() {
  const list = historyData ? [...historyData.nodes.values()].map(n => n.v) : [];
  fillSparkSelect(historyFilterSpark, veteranSparkOptions(historyFilterCategory.value, list),
    t("opt_spark_picker_placeholder"), historyFilterSearch.value);
}

function applyHistoryFilters() {
  const list = document.getElementById("history-filter-list");
  list.replaceChildren(...historyFilters.map((f, i) => buildSparkFilterChip(f, null, () => {
    historyFilters.splice(i, 1);
    applyHistoryFilters();
  })));
  const on = historyFilters.length > 0;
  const match = new Set();
  if (historyData) historyData.nodes.forEach((n, id) => {
    const ok = on && veteranMatchesFilters(n.v, historyFilters);
    if (ok) match.add(id);
    n.el.classList.toggle("spark-match", ok);
  });
  historyViewport.querySelectorAll(".history-edge.in-loop").forEach(e =>
    e.classList.toggle("spark-match", match.has(e.dataset.child) && match.has(e.dataset.parent)));
  document.getElementById("history-filter-count").textContent = on ? t("history_filter_count", { n: match.size }) : "";
}

historyFilterCategory.addEventListener("change", populateHistoryFilterSparks);
historyFilterSearch.addEventListener("input", populateHistoryFilterSparks);
document.getElementById("history-filter-add").addEventListener("click", () => {
  const key = historyFilterSpark.value;
  if (!key) return;
  historyFilters.push({ category: historyFilterCategory.value, key, scope: "parent",
    name: historyFilterSpark.selectedOptions[0].textContent, minStars: Number(historyFilterStars.value) });
  applyHistoryFilters();
});
populateStarsSelect(historyFilterStars, "parent");

// --- Selezione per il confronto dalla mappa (2026-12-08) ---
// Stessa lista del popup (veteranCompareIds, localStorage). Cancellati
// esclusi: niente affinita' in /history e non piu' usabili.
const historySelectBox = document.getElementById("history-select-mode");
const historyCompareButton = document.getElementById("history-compare");

function toggleHistorySelection(id) {
  const n = historyData.nodes.get(id);
  const ids = veteranCompareIds.filter(x => x !== id);
  if (ids.length === veteranCompareIds.length) {
    if (n.v.deleted_at) return showHistoryTreeError(t("history_select_deleted"));
    if (ids.length >= COMPARE_MAX) return showHistoryTreeError(t("history_select_max", { max: COMPARE_MAX }));
    ids.push(id);
  }
  showHistoryTreeError(null);
  setVeteranCompareIds(ids);
}

function renderHistorySelection() {
  historyData.nodes.forEach((n, id) => {
    const on = veteranCompareIds.includes(id);
    n.el.classList.toggle("is-selected", on);
    let check = n.el.querySelector(".history-check");
    if (on && !check) {
      check = svgEl("g", { class: "history-check", transform: `translate(${HISTORY_R * 0.75},${-HISTORY_R * 0.75})` });
      check.appendChild(svgEl("circle", { r: 9 }));
      const mark = svgEl("text", { "text-anchor": "middle", dy: "0.35em" });
      mark.textContent = "✓";
      check.appendChild(mark);
      n.el.appendChild(check);
    } else if (!on && check) check.remove();
  });
  const count = veteranCompareIds.filter(id => historyData.nodes.has(id)).length;
  setCompareButton(historyCompareButton, count);
}

historyCompareButton.addEventListener("click", () => {
  showVeteransTab("compare");
  renderVeteranCompare();
});
historySelectBox.addEventListener("change", () => {
  if (historySelectBox.checked) historyPurgeBox.checked = false;
  historyMap.classList.toggle("select-mode", historySelectBox.checked);
  historyMap.classList.remove("purge-mode");
});

// --- Cancellazione completa e pruning (2026-12-08) ---
// "Modalita' eliminazione": il clic segna/toglie (vivi o cancellati, nessun
// limite), "Elimina definitivamente (N)" chiede conferma con i nomi e
// chiama /api/veterans/purge. "Pulisci cancellati" = anteprima (GET
// /api/veterans/prune) + conferma + POST (che ricalcola lato server).
const historyPurgeBox = document.getElementById("history-purge-mode");
const historyPurgeButton = document.getElementById("history-purge");
const historyPurgeIds = new Set();

function toggleHistoryPurge(id) {
  if (!historyPurgeIds.delete(id)) historyPurgeIds.add(id);
  renderHistoryPurge();
}

function renderHistoryPurge() {
  historyData.nodes.forEach((n, id) => n.el.classList.toggle("is-purge", historyPurgeIds.has(id)));
  historyPurgeButton.textContent = `${t("btn_history_purge")} (${historyPurgeIds.size})`;
  historyPurgeButton.disabled = historyPurgeIds.size === 0;
}

const historyNamesList = vs => vs.slice(0, 15).map(v => `• ${v.name}`).join("\n") + (vs.length > 15 ? `\n… (+${vs.length - 15})` : "");

async function reloadHistoryAfterPurge(purged) {
  historyPurgeIds.clear();
  historyFocus = null;
  historyMap.classList.remove("has-focus");
  await loadVeterans();
  const alive = new Set(veteransCache.map(v => v.id));
  setVeteranCompareIds(veteranCompareIds.filter(id => alive.has(id)));
  await loadHistoryMap();
  highlightHistory(null);
  showHistoryTreeError(t("history_purge_done", { n: purged }));
}

historyPurgeBox.addEventListener("change", () => {
  if (historyPurgeBox.checked) historySelectBox.checked = false;
  historyMap.classList.toggle("purge-mode", historyPurgeBox.checked);
  historyMap.classList.remove("select-mode");
});

historyPurgeButton.addEventListener("click", async () => {
  const vs = [...historyPurgeIds].map(id => historyData.nodes.get(id).v);
  if (!vs.length || !confirm(t("history_purge_confirm", { n: vs.length, names: historyNamesList(vs) }))) return;
  const data = await fetch("/api/veterans/purge", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: vs.map(v => v.id) }),
  }).then(r => r.json());
  await reloadHistoryAfterPurge(data.purged);
});

document.getElementById("history-prune").addEventListener("click", async () => {
  const preview = await fetch("/api/veterans/prune").then(r => r.json());
  if (!preview.count) return showHistoryTreeError(t("history_prune_none"));
  if (!confirm(t("history_prune_confirm", { n: preview.count, names: historyNamesList(preview.veterans) }))) return;
  const data = await fetch("/api/veterans/prune", { method: "POST" }).then(r => r.json());
  await reloadHistoryAfterPurge(data.purged);
});

// --- Inventario Tieni/?/Scarta (fase 5, 2026-12-09) ---
// Una riga per veterano vivo (veteransCache). Stato = sola etichetta,
// salvato in data/veteran_keep.json ({id: keep|discard}, assente = "?",
// tutti "?" all'inizio: scelta utente). White critiche come l'intestazione
// del confronto: set corrente, veterano + 2 genitori, "manca" = 0 stelle
// sulla base. Spunta = stessa lista del confronto (max 4). Ordine: clic
// sull'intestazione (di nuovo = inverso).
const INVENTORY_STATES = ["keep", "unsure", "discard"];
let inventoryStates = null;
let inventorySort = { key: "name", dir: 1 };

async function loadInventory() {
  if (veteransCache.length === 0) await loadVeterans();
  if (!inventoryStates) inventoryStates = await fetch("/api/veteran_keep").then(r => r.json()).catch(() => ({}));
  renderInventory();
}

async function saveInventoryStates() {
  try {
    const resp = await fetch("/api/veteran_keep", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ states: inventoryStates }),
    });
    if (!resp.ok) throw new Error((await resp.json()).error || resp.status);
  } catch (err) {
    alert(t("inventory_save_error", { error: err.message }));
  }
}

function inventoryMissing(v, set) {
  if (!set || !set.sparks.length) return null;
  const ancestors = veteranAncestors(v);
  return set.sparks.filter(id => compareCell(ancestors, "white", [String(id)]).stars === 0).length;
}

function sparkListText(list) {
  return (list || []).map(s => `${s.name_en} ${"★".repeat(s.stars)}`).join(", ") || "—";
}

function renderInventory() {
  const host = document.getElementById("inventory-table");
  const set = getCriticalWhiteSet();
  const state = v => inventoryStates[v.id] || "unsure";
  const rows = veteransCache.map(v => ({ v, missing: inventoryMissing(v, set) }));
  const keys = {
    name: r => r.v.name,
    blue: r => sparkListText(r.v.blue_sparks),
    pink: r => sparkListText(r.v.pink_sparks),
    white: r => r.missing ?? 999,
    state: r => INVENTORY_STATES.indexOf(state(r.v)),
  };
  const key = keys[inventorySort.key];
  const cmp = (x, y) => typeof x === "string" ? x.localeCompare(y, undefined, { numeric: true }) : x - y;  // #2 prima di #10
  rows.sort((a, b) => cmp(key(a), key(b)) * inventorySort.dir || cmp(a.v.name, b.v.name));
  const counts = { keep: 0, unsure: 0, discard: 0 };
  veteransCache.forEach(v => counts[state(v)]++);
  document.getElementById("inventory-summary").textContent = t("inventory_summary", { total: veteransCache.length, ...counts });
  const compareButton = document.getElementById("inventory-compare");
  const picked = veteranCompareIds.filter(id => veteransCache.some(v => v.id === id)).length;
  setCompareButton(compareButton, picked);

  const table = document.createElement("table");
  table.className = "veteran-inventory";
  const head = table.createTHead().insertRow();
  head.appendChild(document.createElement("th"));
  [["name", t("inventory_col_veteran")], ["blue", t("inventory_col_blue")], ["pink", t("inventory_col_pink")],
   ["white", t("inventory_col_white", { name: set ? set.name : "—" })], ["state", t("inventory_col_state")]]
    .forEach(([k, label]) => {
      const th = document.createElement("th");
      const btn = Object.assign(document.createElement("button"), { type: "button", className: "inventory-sort",
        textContent: label + (inventorySort.key === k ? (inventorySort.dir > 0 ? " ▲" : " ▼") : "") });
      btn.addEventListener("click", () => {
        inventorySort = { key: k, dir: inventorySort.key === k ? -inventorySort.dir : 1 };
        renderInventory();
      });
      th.appendChild(btn);
      head.appendChild(th);
    });
  const body = table.createTBody();
  rows.forEach(({ v, missing }) => {
    const tr = body.insertRow();
    tr.dataset.state = state(v);
    const pick = Object.assign(document.createElement("input"), { type: "checkbox", checked: veteranCompareIds.includes(v.id) });
    pick.disabled = !pick.checked && veteranCompareIds.length >= COMPARE_MAX;
    pick.addEventListener("change", () => setVeteranCompareIds(pick.checked
      ? [...veteranCompareIds, v.id] : veteranCompareIds.filter(id => id !== v.id)));
    tr.insertCell().appendChild(pick);
    const who = tr.insertCell();
    who.className = "inventory-who";
    who.appendChild(buildPortraitWrap(v.character, v.card_id));
    who.appendChild(Object.assign(document.createElement("span"), { textContent: v.name }));
    tr.insertCell().textContent = sparkListText(v.blue_sparks);
    tr.insertCell().textContent = sparkListText(v.pink_sparks);
    const white = tr.insertCell();
    if (missing !== null) {
      white.className = missing ? "is-missing" : "is-complete";
      white.textContent = missing ? t("compare_set_missing", { count: missing }) : t("compare_set_complete");
    } else white.textContent = "—";
    const stateCell = tr.insertCell();
    const group = document.createElement("span");
    group.className = "inventory-states";
    INVENTORY_STATES.forEach(st => {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: t(`inventory_${st}`) });
      b.dataset.state = st;
      b.setAttribute("aria-pressed", state(v) === st ? "true" : "false");
      b.addEventListener("click", () => {
        if (st === "unsure") delete inventoryStates[v.id]; else inventoryStates[v.id] = st;
        saveInventoryStates();
        renderInventory();
      });
      group.appendChild(b);
    });
    stateCell.appendChild(group);
  });
  host.replaceChildren(table);
}

document.getElementById("inventory-compare").addEventListener("click", () => {
  showVeteransTab("compare");
  renderVeteranCompare();
});
