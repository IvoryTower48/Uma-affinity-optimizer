# -*- coding: utf-8 -*-
"""
Server locale Flask per la UI del Uma Legacy Loop Optimizer.
Riusa i moduli di calcolo --
nessuna logica di dominio duplicata qui, solo caricamento dati + routing.

Uso:
    python3 app.py
    poi apri http://localhost:5000 nel browser

Costo: zero. Gira solo sul PC di chi lo lancia, nessun hosting.
"""
from flask import Flask, render_template, request, jsonify, Response, send_file, abort
import argparse
import json
import os
import sys
import threading
import time
import webbrowser
from datetime import datetime, timedelta, timezone

import pdf_export

from affinity import base_affinity
from config import (
    META_PARENTS, MIN_APTITUDE, RACE_SHARED_WIN_POINTS, app_dir, validate_min_aptitude,
    validate_independent_training_threshold, validate_aptitude_override,
)
from independent_training import compute_race_probabilities
from naming import base_character, resolve_character_input
from display_names import format_character_name, format_race_name
from data_loader import (
    load_base_affinity_data, load_aptitudes, load_races,
    load_mandatory_races, load_character_info, build_character_calendar,
    apply_global_filter,
)
from loop_search import (
    build_score_matrix, top_n_by_field, best_loop,
    best_loop_with_fixed, recompute_character_row,
)
from cycle_analysis import (
    one_hop_exploration, first_cycle_shared_races, all_cycles_shared_races,
    one_hop_exploration_with_sparks, find_best_substitution, best_anchor_loop, best_auto_anchor_loops,
    best_veteran_anchor_loops, veteran_fixed_wins,
    suggest_anchor_grandparents, suggest_anchor_grandparent_pairs,
    anchor_signature_spark_plan, apply_anchor_spark_plan,
)
from ace_planner import ALL_ROLES as ACE_ROLES, plan_ace_group
from timeline import build_calendar_matrix
import data_updater
import veterans as veterans_store
import veterans_gametora
import veterans_umadump
import veterans_umamoe
from check_affinity_umamoe import compare_with_umamoe

def resource_path(*parts):
    """
    Percorso di una risorsa BUNDLATA in sola lettura (templates/static): dentro
    l'eseguibile impacchettato (PyInstaller estrae in sys._MEIPASS) se il
    programma gira "frozen", altrimenti la cartella di questo file sorgente.
    Diversa da config.app_dir() (quella e' per 'data/', che deve restare
    scrivibile accanto all'exe, mai dentro sys._MEIPASS).
    """
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, *parts)


app = Flask(
    __name__,
    template_folder=resource_path("templates"),
    static_folder=resource_path("static"),
)
# Il template si rilegge se cambia su disco, come gia' succede per script.js:
# senza, un server avviato prima di una modifica a index.html serviva il
# template vecchio con lo script nuovo (elementi mancanti, script fermo).
app.config["TEMPLATES_AUTO_RELOAD"] = True

DATA_DIR = os.path.join(app_dir(), "data")

# --- flag opzionali da riga di comando per abilitare/disabilitare
# l'aggiornamento automatico dal PROSSIMO avvio in poi (persistito, vedi
# data_updater.is_auto_update_enabled/set_auto_update_enabled). Puramente
# additivi: non richiesti per l'uso normale, `python3 app.py` da solo
# continua a funzionare come sempre (aggiornamento abilitato di default).
_arg_parser = argparse.ArgumentParser(add_help=False)
_arg_group = _arg_parser.add_mutually_exclusive_group()
_arg_group.add_argument(
    "--disable-auto-update", action="store_true",
    help="Disattiva l'aggiornamento automatico dei dati (da questo avvio in poi).",
)
_arg_group.add_argument(
    "--enable-auto-update", action="store_true",
    help="Riattiva l'aggiornamento automatico dei dati (se era stato disattivato).",
)
_arg_parser.add_argument(
    "--no-browser", action="store_true",
    help="Non aprire automaticamente il browser all'avvio (utile per lo sviluppo).",
)
_cli_args, _ = _arg_parser.parse_known_args()
if _cli_args.disable_auto_update:
    data_updater.set_auto_update_enabled(DATA_DIR, False)
    print("[data_updater] Aggiornamento automatico DISATTIVATO (resta cosi' anche ai prossimi avvii).")
elif _cli_args.enable_auto_update:
    data_updater.set_auto_update_enabled(DATA_DIR, True)
    print("[data_updater] Aggiornamento automatico RIATTIVATO.")

# --- aggiornamento automatico dei dati da internet, al massimo ogni 24 ore ---
# (nuovi ID di affinita'/pesi, nuovi personaggi, date di rilascio Global, nuove
# varianti/costumi -- vedi data_updater.py). Non richiede alcun input
# dell'utente; un problema di rete non blocca l'avvio (si usano i dati gia'
# presenti), e un budget di tempo complessivo (MAX_UPDATE_SECONDS) protegge
# anche da una rete molto lenta. Il report completo viene comunque scritto in
# data/last_update_report.json ad ogni esecuzione, per controllo. Puo' essere
# disattivato con --disable-auto-update (vedi sopra).
_update_report = data_updater.maybe_run_update(DATA_DIR)
if _update_report is not None:
    print("[data_updater] Aggiornamento dati eseguito, vedi data/last_update_report.json")
    if _update_report.get("errors"):
        print(f"[data_updater] Attenzione, errori: {_update_report['errors']}")
    if _update_report.get("stopped_early"):
        print(f"[data_updater] Attenzione, budget di tempo ({data_updater.MAX_UPDATE_SECONDS}s) "
              f"esaurito: alcuni controlli sono stati rimandati al prossimo avvio.")

# --- caricamento dati una sola volta all'avvio ---
character_ids, id_weights = load_base_affinity_data(DATA_DIR)
aptitudes = load_aptitudes(DATA_DIR)
races = load_races(DATA_DIR)
mandatory_races = load_mandatory_races(DATA_DIR)
calendar = build_character_calendar(mandatory_races, races)
name_map, releases = load_character_info(DATA_DIR)

ALL_CHARACTERS = sorted(aptitudes.keys())
BASE_NAMES = sorted(set(base_character(c) for c in ALL_CHARACTERS))

# matrici precalcolate per entrambe le modalita' con le soglie di default
# (dataset piccolo, costo trascurabile). Se una richiesta porta soglie
# min_aptitude diverse dal default, get_matrix() la ricostruisce al volo per
# quella singola richiesta -- nessuna cache, il tool e' locale a singolo
# utente e il caso "soglie modificate" scatta solo quando l'utente le tocca
# di proposito.
MATRICES = {
    mode: build_score_matrix(
        ALL_CHARACTERS, name_map, character_ids, id_weights,
        calendar, races, aptitudes, MIN_APTITUDE, mode=mode,
    )
    for mode in ("career", "mant")
}


def get_matrix(mode, min_aptitude):
    if min_aptitude == MIN_APTITUDE:
        return MATRICES[mode]
    return build_score_matrix(
        ALL_CHARACTERS, name_map, character_ids, id_weights,
        calendar, races, aptitudes, min_aptitude, mode=mode,
    )


def get_universe(global_only):
    """
    Ritorna (personaggi, avviso_o_None) -- se
    global_only e' attivo, filtra PRIMA di tutto il resto (target compreso),
    cosi' un personaggio non ancora uscito su Global non e' ne' interrogabile
    ne' proponibile come compagno/loop.
    """
    if not global_only:
        return ALL_CHARACTERS, None
    return apply_global_filter(ALL_CHARACTERS, releases)


def request_filters(payload):
    """Filtri comuni a tutte le ricerche: (mode, global_only, owned,
    min_aptitude, matrix, universe, warning). ValueError se min_aptitude non
    e' valido."""
    mode = payload.get("mode", "career")
    global_only = bool(payload.get("global_only", False))
    min_aptitude = validate_min_aptitude(payload.get("min_aptitude"))
    universe, warning = get_universe(global_only)
    return (mode, global_only, payload.get("owned", []), min_aptitude,
            get_matrix(mode, min_aptitude), universe, warning)


def restrict_to_owned(characters, owned):
    """Se 'owned' e' una lista non vuota, restringe 'characters' alla loro intersezione."""
    if not owned:
        return characters
    owned_set = set(owned)
    return [c for c in characters if c in owned_set]


def independent_training_for(child, mode, it_threshold, aptitudes_source=None):
    """Wrapper di compute_race_probabilities che aggiunge l'etichetta di
    visualizzazione della gara (display_names.format_race_name) -- il modulo
    independent_training resta puro/agnostico sul formato testuale, stesso
    principio per cui affinity.py/cycle_analysis.py non formattano nomi.
    aptitudes_source: dict alternativo (es. con l'override temporaneo del
    personaggio selezionato in Top-4 applicato) -- default il dict globale
    caricato all'avvio, se non specificato."""
    entries = compute_race_probabilities(
        child, races, aptitudes_source if aptitudes_source is not None else aptitudes,
        calendar, mode, it_threshold,
    )
    for entry in entries:
        entry["race_label"] = format_race_name(entry["race"])
    return entries


def resolve_targets(name_input, universe):
    """Risolve l'input utente (nome base o variante) a una lista di varianti reali."""
    resolved, candidates = resolve_character_input(name_input, universe)
    if resolved is not None:
        return [resolved]
    return candidates or []


@app.route("/")
def index():
    base_names = [{"id": n, "display": format_character_name(n)} for n in BASE_NAMES]
    return render_template(
        "index.html", base_names=base_names,
        auto_update_enabled=data_updater.is_auto_update_enabled(DATA_DIR),
        min_aptitude=MIN_APTITUDE,
        # {id: [nome mostrato, nome base]}: la UI non riformatta i nomi da se'
        character_names={c: [format_character_name(c), base_character(c)] for c in {*ALL_CHARACTERS, *BASE_NAMES}},
    )


@app.route("/api/auto_update_setting", methods=["GET", "POST"])
def api_auto_update_setting():
    """
    Permette all'utente di attivare/disattivare l'aggiornamento automatico dei
    dati dalla UI (stessa impostazione persistita usata dai flag da riga di
    comando --disable-auto-update/--enable-auto-update). Ha effetto dal
    PROSSIMO avvio del server, non su quello in corso (i dati sono gia'
    stati caricati in memoria all'avvio, vedi maybe_run_update sopra).
    """
    if request.method == "POST":
        enabled = bool((request.get_json(silent=True) or {}).get("enabled"))
        data_updater.set_auto_update_enabled(DATA_DIR, enabled)
    return jsonify({"enabled": data_updater.is_auto_update_enabled(DATA_DIR)})


@app.route("/api/affinity_check", methods=["POST"])
def api_affinity_check():
    """
    Controllo MANUALE (pulsante nelle impostazioni) delle nostre affinita'
    contro quelle pubblicate da uma.moe, vedi check_affinity_umamoe.py. Non
    aggiorna nessun dato: serve solo ad avvisare se i risultati possono
    differire tra i due siti.
    """
    try:
        return jsonify(compare_with_umamoe(DATA_DIR))
    except Exception as e:
        return jsonify({"error": f"uma.moe non raggiungibile: {e}"}), 502


@app.route("/api/meta_parents", methods=["GET", "POST"])
def api_meta_parents():
    """
    Permette all'utente di personalizzare da UI l'elenco dei genitori 'meta'
    (badge "META" mostrato su top4/loop/rental), persistito in
    data/meta_parents.json (sostituisce per intero il default hardcoded di
    config.META_PARENTS, vedi commento li'). A differenza di
    /api/auto_update_setting, ha effetto SUBITO (non dal prossimo avvio):
    META_PARENTS[:] = ... muta la lista in-place, quindi tutti i moduli che
    l'hanno importata con 'from config import META_PARENTS' (questo file
    incluso) vedono il nuovo valore immediatamente, senza restart.
    """
    if request.method == "POST":
        characters = (request.get_json(silent=True) or {}).get("characters", [])
        if not isinstance(characters, list):
            return jsonify({"error": "'characters' deve essere una lista."}), 400
        unknown = [c for c in characters if c not in ALL_CHARACTERS]
        if unknown:
            return jsonify({"error": f"Personaggi non esistenti: {unknown}."}), 400
        data_updater.set_meta_parents(DATA_DIR, characters)
        META_PARENTS[:] = characters
    return jsonify({"characters": data_updater.get_meta_parents(DATA_DIR)})


# File JSON di data/ serviti cosi' come sono (generati da data_updater), col
# valore di default se non ancora generati: mappe tid Gametora <-> nostro id
# (import/export posseduti), nomi Gametora delle carte, costumi dei veterani,
# cataloghi race/white spark.
DATA_FILES = {"gametora_tid_map": {}, "gametora_tid_fallback_map": {}, "gametora_tid_names": {},
              "card_costumes": {}, "spark_race": [], "spark_skill": []}


@app.route("/api/data/<name>")
def api_data_file(name):
    if name not in DATA_FILES:
        abort(404)
    return jsonify(data_updater.get_data_json(DATA_DIR, f"{name}.json", DATA_FILES[name]))


def _veteran_lineage_affinity(veteran):
    """
    Affinita' "interna" di un veterano, SENZA figlio (l'ace qui non e' noto):
    per ciascun genitore del veterano (= futuro nonno) base(veterano, nonno)
    + RACE_SHARED_WIN_POINTS per ogni G1 vinta da entrambi -- il bonus gara
    vale solo genitore<->nonno, mai figlio<->genitore (vedi cycle_analysis).
    total = somma dei due: e' il valore mostrato/ordinabile per il veterano.
    """
    own_wins = set(veteran.get("won_races") or [])
    grandparents = {}
    for slot in ("parent1", "parent2"):
        gp = veteran.get(slot)
        if not gp:
            continue
        shared = own_wins & set(gp.get("won_races") or [])
        base = base_affinity(veteran["character"], gp["character"], name_map, character_ids, id_weights)
        bonus = len(shared) * RACE_SHARED_WIN_POINTS
        grandparents[slot] = {"base": base, "bonus": bonus, "total": base + bonus}
    return {"grandparents": grandparents, "total": sum(g["total"] for g in grandparents.values())}


def _with_affinity(veteran_list):
    """Copia dei veterani con il campo calcolato 'affinity' (mai salvato su disco)."""
    return [{**v, "affinity": _veteran_lineage_affinity(v)} for v in veteran_list]


@app.route("/api/veterans")
def api_veterans():
    """
    Libreria permanente dei veterani (veterans.py), ognuno con la propria
    affinita' interna calcolata. I veterani si importano gia' "finiti"
    (umadump/Gametora): niente creazione o modifica manuale (2026-11-22).
    """
    return jsonify(_with_affinity(veterans_store.get_veterans(DATA_DIR)))


@app.route("/api/veterans/<veteran_id>", methods=["DELETE"])
def api_veteran_delete(veteran_id):
    """Segna come cancellato (resta per la cronologia), vedi veterans.delete_veteran."""
    if not veterans_store.delete_veteran(DATA_DIR, veteran_id):
        return jsonify({"error": "Veterano non trovato."}), 404
    return jsonify({"deleted": veteran_id})


@app.route("/api/veterans/history")
def api_veterans_history():
    """Tutti i veterani, cancellati compresi, ognuno con 'parents' = [id|None,
    id|None] calcolati al volo (veterans.lineage): base della cronologia."""
    veterans = veterans_store.get_all_veterans(DATA_DIR)
    parents = veterans_store.lineage(veterans)
    return jsonify([{**v, "parents": parents[v["id"]]} for v in veterans])


@app.route("/api/veterans/purge", methods=["POST"])
def api_veterans_purge():
    """Cancellazione completa di una lista di veterani: {ids: [...]}."""
    ids = (request.get_json(silent=True) or {}).get("ids") or []
    return jsonify({"purged": veterans_store.purge_veterans(DATA_DIR, ids)})


@app.route("/api/veterans/prune", methods=["GET", "POST"])
def api_veterans_prune():
    """GET = anteprima dei cancellati senza discendenti vivi (veterans.
    prunable_veterans); POST = li rimuove. La POST ricalcola: rimuove solo
    quelli ancora rimovibili adesso, non una lista vecchia dal browser."""
    prunable = veterans_store.prunable_veterans(veterans_store.get_all_veterans(DATA_DIR))
    if request.method == "POST":
        return jsonify({"purged": veterans_store.purge_veterans(DATA_DIR, [v["id"] for v in prunable])})
    return jsonify({"count": len(prunable), "veterans": [{"id": v["id"], "name": v["name"]} for v in prunable]})


# Set di white critiche (confronto tra veterani, 2026-12-07): i predefiniti
# per stile (Front/Pace/Late/End) sono un file del progetto, quelli
# dell'utente un file personale gitignored. Il browser gestisce crea/
# rinomina/modifica/elimina e rimanda la lista intera.
WHITE_PRESETS_FILE = "critical_white_presets.json"
WHITE_SETS_FILE = "critical_white_sets.json"


@app.route("/api/white_sets", methods=["GET", "PUT"])
def api_white_sets():
    """GET = {presets, sets}; PUT {sets: [{name, sparks: [spark_id], groups: {spark_id: gruppo}}]}."""
    path = os.path.join(DATA_DIR, WHITE_SETS_FILE)
    if request.method == "PUT":
        sets = (request.get_json(silent=True) or {}).get("sets")
        if not isinstance(sets, list) or not all(
                isinstance(x, dict) and str(x.get("name", "")).strip() and isinstance(x.get("sparks"), list)
                for x in sets):
            return jsonify({"error": "Set non validi."}), 400
        groups_ok = ("core", "general", "niche")
        sets = [{"name": str(x["name"]).strip(), "sparks": [str(i) for i in x["sparks"]],
                 "groups": {str(k): v for k, v in (x.get("groups") if isinstance(x.get("groups"), dict) else {}).items() if v in groups_ok}}
                for x in sets]
        with open(path, "w", encoding="utf-8") as f:
            json.dump(sets, f, ensure_ascii=False, indent=2)
    return jsonify({"presets": data_updater.get_data_json(DATA_DIR, WHITE_PRESETS_FILE, []),
                    "sets": data_updater.get_data_json(DATA_DIR, WHITE_SETS_FILE, [])})


# Alberi salvati della cronologia (2026-12-08): file personale gitignored.
# Un albero e' il veterano finale (root) + i suoi antenati, ricalcolati al
# volo dalla genealogia: si salva solo root, nome, colore, acceso/spento.
HISTORY_TREES_FILE = "history_trees.json"


@app.route("/api/history_trees", methods=["GET", "PUT"])
def api_history_trees():
    """GET = [{name, root, color, on}]; PUT {trees: [...]} = lista intera."""
    if request.method == "PUT":
        trees = (request.get_json(silent=True) or {}).get("trees")
        if not isinstance(trees, list) or not all(
                isinstance(x, dict) and str(x.get("name", "")).strip() and x.get("root") for x in trees):
            return jsonify({"error": "Alberi non validi."}), 400
        trees = [{"name": str(x["name"]).strip(), "root": str(x["root"]),
                  "color": str(x.get("color") or "#e8590c"), "on": bool(x.get("on", True))} for x in trees]
        with open(os.path.join(DATA_DIR, HISTORY_TREES_FILE), "w", encoding="utf-8") as f:
            json.dump(trees, f, ensure_ascii=False, indent=2)
    return jsonify(data_updater.get_data_json(DATA_DIR, HISTORY_TREES_FILE, []))


VETERAN_KEEP_FILE = "veteran_keep.json"
KEEP_STATES = ("keep", "discard")


@app.route("/api/veteran_keep", methods=["GET", "PUT"])
def api_veteran_keep():
    """Inventario: {id: "keep"|"discard"}; un id assente = "?". PUT {states}
    = mappa intera. Solo un'etichetta: non tocca i veterani."""
    if request.method == "PUT":
        states = (request.get_json(silent=True) or {}).get("states")
        if not isinstance(states, dict):
            return jsonify({"error": "Stati non validi."}), 400
        states = {str(k): v for k, v in states.items() if v in KEEP_STATES}
        with open(os.path.join(DATA_DIR, VETERAN_KEEP_FILE), "w", encoding="utf-8") as f:
            json.dump(states, f, ensure_ascii=False, indent=2)
    return jsonify(data_updater.get_data_json(DATA_DIR, VETERAN_KEEP_FILE, {}))


@app.route("/api/veterans/<veteran_id>/name", methods=["PUT"])
def api_veteran_rename(veteran_id):
    """Rinomina un veterano (vedi veterans.rename_veteran) -- distingue le
    "copie" dello stesso personaggio, che di default hanno gia' un nome
    numerato ma restano rinominabili in qualsiasi momento."""
    payload = request.get_json() or {}
    try:
        updated = veterans_store.rename_veteran(DATA_DIR, veteran_id, payload.get("name", ""))
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    return jsonify(_with_affinity(updated))


def _inverted_gametora_tid_map() -> dict:
    """dict[nostro_id] -> tid Gametora -- l'INVERSO di
    data/gametora_tid_map.json (che va tid -> nostro_id). Un nostro
    id puo' corrispondere a piu' tid (varianti Gametora diverse con la
    stessa data di rilascio non capita, ma in generale l'inversione tiene
    l'ULTIMO trovato) -- accettabile per l'export: basta un tid valido
    qualsiasi per quel personaggio, Gametora lo risolve comunque allo
    stesso personaggio in fase di import."""
    return {our_id: tid for tid, our_id in data_updater.get_data_json(DATA_DIR, "gametora_tid_map.json", {}).items()}


@app.route("/api/veterans/export_gametora")
def api_veterans_export_gametora():
    """
    Esporta TUTTI i veterani nel formato di backup Gametora (stesso "Copy
    JSON" di Backup > Veterans > Export sul loro sito, vedi
    veterans_gametora.build_gametora_export) -- cosi' l'utente puo'
    incollarlo/importarlo direttamente su gametora.com. I veterani il cui
    personaggio non ha un tid Gametora noto (es. non ancora uscito su
    Global) vengono saltati, mai un abbinamento indovinato -- riportati per
    nome in 'skipped'.
    """
    payload, skipped = veterans_gametora.build_gametora_export(
        veterans_store.get_veterans(DATA_DIR), _inverted_gametora_tid_map(),
        data_updater.get_data_json(DATA_DIR, "spark_race.json", []), data_updater.get_data_json(DATA_DIR, "spark_skill.json", []),
    )
    return jsonify({"payload": payload, "skipped": skipped})


@app.route("/api/veterans/import_gametora", methods=["POST"])
def api_veterans_import_gametora():
    """
    Importa veterani da un backup Gametora (payload incollato/caricato dal
    frontend, stesso formato di /api/veterans/export_gametora -- vedi
    veterans_gametora.parse_gametora_import). Ogni veterano importato
    riceve un id/nome nostri (numerato "<Personaggio> #N", vedi veterans.import_veterans), non
    tocca i veterani gia' esistenti. I veterani il cui personaggio non ha
    un abbinamento noto vengono saltati (mai un abbinamento indovinato),
    contati in 'skipped_count' (non per nome: a differenza dell'export, qui
    non sappiamo altro del personaggio scartato oltre al tid grezzo).
    """
    payload = request.get_json() or {}
    tid_map = data_updater.get_data_json(DATA_DIR, "gametora_tid_map.json", {})
    fallback_map = data_updater.get_data_json(DATA_DIR, "gametora_tid_fallback_map.json", {})
    char_id_by_tid = {**fallback_map, **tid_map}  # tid_map (abbinamento esatto) ha precedenza

    try:
        parsed, skipped_count = veterans_gametora.parse_gametora_import(
            payload, char_id_by_tid,
            data_updater.get_data_json(DATA_DIR, "spark_race.json", []), data_updater.get_data_json(DATA_DIR, "spark_skill.json", []),
        )
    except (KeyError, IndexError, TypeError) as e:
        return jsonify({"error": f"Formato del file non riconosciuto: {e}"}), 400

    updated = veterans_store.import_veterans(DATA_DIR, parsed)
    return jsonify({"veterans": _with_affinity(updated), "imported_count": len(parsed), "skipped_count": skipped_count})


@app.route("/api/race_labels")
def api_race_labels():
    """[[race_id, nome leggibile], ...] in ordine di calendario (primo turno
    in cui si corre; a parita' di turno alfabetico): lista e non dizionario
    perche' jsonify riordinerebbe le chiavi. Per le G1 vinte dei veterani."""
    def first_turn(race):
        return min((o["turn_number"] for o in race.get("occurrences") or []), default=race.get("turn_number", 999))
    ordered = sorted(races, key=lambda r: (first_turn(races[r]), format_race_name(r)))
    return jsonify([[race_id, format_race_name(race_id)] for race_id in ordered])


def _spark_catalogs() -> dict:
    """{kind: {spark_id: voce}} per i parser di umadump e uma.moe."""
    return {
        kind: {s["id"]: s for s in data_updater.get_data_json(DATA_DIR, f"spark_{name}.json", [])}
        for kind, name in (("white", "skill"), ("race", "race"), ("blue", "blue"), ("pink", "pink"), ("green", "green"))
    }


@app.route("/api/veterans/import_umamoe", methods=["POST"])
def api_veterans_import_umamoe():
    """Codice allenatore -> genitore prestabile di quel giocatore su uma.moe,
    aggiunto alla libreria (o sostituito, se il trainer c'era gia': vedi
    veterans.upsert_borrowed_veteran). Chiave API personale in
    data/update_settings.json (umamoe_api_key)."""
    payload = request.get_json(silent=True) or {}
    try:
        updated, veteran_id, replaced = _import_umamoe(payload.get("trainer_id", ""))
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    return jsonify({"veterans": _with_affinity(updated), "veteran_id": veteran_id, "replaced": replaced})


def _import_umamoe(trainer_id) -> tuple:
    data = veterans_umamoe.fetch_inheritance(trainer_id, data_updater.get_umamoe_api_key(DATA_DIR))
    parsed = veterans_umamoe.parse_umamoe(
        data, data_updater.get_data_json(DATA_DIR, "card_characters.json", {}), data_updater.get_data_json(DATA_DIR, "saddle_races.json", {}),
        _spark_catalogs(),
    )
    return veterans_store.upsert_borrowed_veteran(DATA_DIR, parsed)


def _refresh_borrowed(max_age=None) -> tuple:
    """Riscarica da uma.moe i veterani in prestito (tutti, o solo quelli letti
    da piu' di max_age), uno alla volta: una richiesta per trainer, mai in
    parallelo. Errori per veterano senza fermarsi al primo; chi fallisce
    resta con il vecchio fetched_at e si riprova al prossimo giro.
    Ritorna (aggiornati, [{name, error}])."""
    now = datetime.now(timezone.utc)
    trainers = []
    for v in veterans_store.get_veterans(DATA_DIR):
        source = v.get("source") or {}
        if source.get("type") != "umamoe":
            continue
        if max_age is not None:
            try:
                if now - datetime.fromisoformat(source.get("fetched_at", "")) < max_age:
                    continue
            except ValueError:
                pass  # data assente o illeggibile: aggiorna
        trainers.append((v["name"], source["trainer_id"]))
    failed = []
    for i, (name, trainer_id) in enumerate(trainers):
        if i:
            time.sleep(1)  # gentili con uma.moe
        try:
            _import_umamoe(trainer_id)
        except ValueError as e:
            failed.append({"name": name, "error": str(e)})
    return len(trainers) - len(failed), failed


# Aggiornamento periodico dei prestiti all'avvio, in background (fase 3).
# ponytail: costante e non impostazione, renderla regolabile se l'utente lo chiede.
UMAMOE_REFRESH_AGE = timedelta(days=7)


def _refresh_borrowed_in_background():
    """Thread all'avvio: aggiorna i prestiti piu' vecchi di
    UMAMOE_REFRESH_AGE. Senza chiave API non fa nulla. Non blocca l'avvio.
    ponytail: nessun lock su veterans.json; una modifica dell'utente nello
    stesso millisecondo di un salvataggio puo' perdersi (stesso limite delle
    richieste concorrenti di Flask). Lock nel modulo veterans se mai succede."""
    if not data_updater.get_umamoe_api_key(DATA_DIR):
        return
    updated, failed = _refresh_borrowed(UMAMOE_REFRESH_AGE)
    if updated or failed:
        print(f"[uma.moe] Prestiti aggiornati: {updated}, falliti: {len(failed)}", flush=True)
    for f in failed:
        print(f"[uma.moe]   {f['name']}: {f['error']}", flush=True)


@app.route("/api/veterans/refresh_umamoe", methods=["POST"])
def api_veterans_refresh_umamoe():
    """Bottone "Aggiorna tutti da uma.moe": tutti i prestiti, subito."""
    updated, failed = _refresh_borrowed()
    return jsonify({"veterans": _with_affinity(veterans_store.get_veterans(DATA_DIR)),
                    "updated": updated, "failed": failed})


@app.route("/api/umamoe_key", methods=["GET", "POST"])
def api_umamoe_key():
    """Chiave API di uma.moe dalle Impostazioni. Non viene MAI rimandata
    intera al browser: solo le ultime 4 cifre. POST {key}: verifica e salva
    (chiave non valida = non salvata); key vuota = rimuove."""
    if request.method == "POST":
        key = ((request.get_json(silent=True) or {}).get("key") or "").strip()
        if key:
            try:
                veterans_umamoe.verify_key(key)
            except ValueError as e:
                return jsonify({"error": str(e)}), 400
        data_updater.set_umamoe_api_key(DATA_DIR, key)
    key = data_updater.get_umamoe_api_key(DATA_DIR)
    return jsonify({"has_key": bool(key), "last4": key[-4:] if key else ""})


@app.route("/api/veterans/import_umadump", methods=["POST"])
def api_veterans_import_umadump():
    """
    Importa veterani da un file di umadump (trained_chara_data.json, il
    contenuto JSON e' il payload): una lista = inventario completo,
    sincronizzato (aggiunti i nuovi, segnati come cancellati quelli importati
    da file che non ci sono piu', lucchetto aggiornato); un singolo veterano = solo aggiunto. Vedi
    veterans_umadump.parse_umadump e veterans.sync_imported_veterans.
    """
    payload = request.get_json(silent=True)
    try:
        parsed, skipped, full = veterans_umadump.parse_umadump(
            payload, data_updater.get_data_json(DATA_DIR, "card_characters.json", {}), data_updater.get_data_json(DATA_DIR, "saddle_races.json", {}),
            _spark_catalogs(),
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    if request.args.get("single"):
        # pulsante "veterano singolo": mai una sincronizzazione dell'inventario
        count = len(parsed) + len(skipped)
        if count != 1:
            return jsonify({"error": f"Il file contiene {count} veterani: per un inventario completo usa "
                                     "\"Importa collezione veterani da file\"."}), 400
        full = False
    updated, stats = veterans_store.sync_imported_veterans(DATA_DIR, parsed, full)
    return jsonify({"veterans": _with_affinity(updated), **stats, "skipped_count": len(skipped), "full": full})


@app.route("/api/portrait/<path:character>")
def api_portrait(character):
    """
    Ritratto Gametora del personaggio per la UI web (layout moderno) --
    riusa la stessa funzione/cache gia' usata dal PDF (pdf_export), nessuna
    logica duplicata. 404 se non disponibile (rete assente, personaggio non
    trovato su Gametora): il frontend mostra un segnaposto con le iniziali,
    mai un'icona di immagine rotta.
    """
    path = pdf_export.fetch_character_portrait_image(character, DATA_DIR)
    if path is None:
        abort(404)
    return send_file(path)


@app.route("/api/portrait/card/<int:card_id>")
def api_card_portrait(card_id):
    """Miniatura del costume esatto di un veterano (vedi
    pdf_export.fetch_card_portrait_image). 404 se non disponibile: il
    frontend ripiega sul ritratto base del personaggio."""
    path = pdf_export.fetch_card_portrait_image(card_id, DATA_DIR)
    if path is None:
        abort(404)
    return send_file(path)


@app.route("/api/characters")
def api_characters():
    """
    Elenco di tutti gli ID (varianti complete, non nomi base) con la relativa
    data di uscita Global (o null se non ancora uscito) e il nome base -- usato
    dal frontend per popolare/ordinare/filtrare tutte le picklist (posseduti,
    personaggio singolo, must-include) senza dover ricaricare la pagina.
    """
    data = [
        {
            "character": c,
            "base": base_character(c),
            "global_release_date": (releases.get(c) or {}).get("global_release_date"),
            "aptitudes": aptitudes.get(c, {}),
        }
        for c in ALL_CHARACTERS
    ]
    return jsonify({"characters": data})


@app.route("/api/top4", methods=["POST"])
def api_top4():
    payload = request.get_json()
    name_input = payload.get("character", "")
    debug = bool(payload.get("debug", False))
    aptitude_override_by_character = payload.get("aptitude_override") or {}
    try:
        mode, global_only, owned, min_aptitude, matrix, universe, warning = request_filters(payload)
        it_threshold = validate_independent_training_threshold(
            payload.get("independent_training_threshold"),
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    # il personaggio richiesto puo' anche non essere posseduto (si valuta un
    # target futuro); solo i CANDIDATI proposti vengono ristretti ai posseduti.
    targets = resolve_targets(name_input, universe)
    if not targets:
        msg = f"Personaggio '{name_input}' non trovato"
        msg += " (con il filtro Global attivo)." if global_only else "."
        return jsonify({"error": msg}), 404

    candidate_pool = restrict_to_owned(universe, owned)

    results = []
    for target in targets:
        # Override temporaneo (mai persistito) delle aptitude del SOLO
        # target -- "una volta selezionato il personaggio" in Top-4, diverso
        # dal piano pink spark v3 (per posizione nel ciclo, su tutto il
        # loop). Ricalcola SOLO la riga di matrice di questo personaggio
        # (recompute_character_row), non l'intera matrice globale condivisa
        # tra tutte le richieste, che resta invariata per le altre coppie.
        try:
            target_aptitude_values = validate_aptitude_override(
                aptitudes.get(target, {}), aptitude_override_by_character.get(target),
            )
        except ValueError as e:
            return jsonify({"error": str(e)}), 400
        if target_aptitude_values != aptitudes.get(target, {}):
            target_aptitudes = {**aptitudes, target: target_aptitude_values}
            target_matrix = {
                **matrix,
                **recompute_character_row(
                    target, candidate_pool, name_map, character_ids, id_weights,
                    calendar, races, target_aptitudes, min_aptitude, mode,
                ),
            }
        else:
            target_aptitudes = aptitudes
            target_matrix = matrix

        top4 = top_n_by_field(target, candidate_pool, target_matrix, n=4)
        entries = []
        for other, score in top4:
            key = (target, other) if target < other else (other, target)
            detail = target_matrix[key]
            entries.append({
                "character": other,
                "total": detail["total"],
                "base": detail["base"],
                "race": detail["race"],
                "is_meta_parent": other in META_PARENTS,
            })
        result = {"target": target, "top4": entries}

        # calcoli che richiedono il gruppo di 5 al completo (target + top4):
        # matrice calendario, aptitude di base del gruppo, esplorazione a un
        # salto -- SEMPRE, non solo in debug, perche' il pannello "Piano
        # spark" e' sempre visibile e ne ha bisogno (etichette dei cicli,
        # anteprima live delle aptitude).
        if len(entries) == 4:
            group_members = [target] + [e["character"] for e in entries]
            result["calendar_matrix"] = build_calendar_matrix(
                group_members, races, target_aptitudes, calendar, mode, min_aptitude,
            )
            result["group_aptitudes"] = {m: target_aptitudes[m] for m in group_members}
            one_hop = one_hop_exploration(
                target, [e["character"] for e in entries], target_matrix,
                name_map, character_ids, id_weights,
                calendar, races, target_aptitudes, mode, min_aptitude,
            )
            resolved_per_member = one_hop.pop("_resolved_per_member")
            one_hop["first_cycle_races"] = first_cycle_shared_races(
                one_hop["cycles"][0], races, resolved_per_member,
            )
            one_hop["all_cycle_races"] = all_cycles_shared_races(
                one_hop["cycles"], races, resolved_per_member,
            )
            # Independent training: calcolo AGGIUNTIVO, non sostituisce nulla
            # sopra (affinita'/bonus restano quelli deterministici gia'
            # calcolati) -- una probabilita' di vittoria per gara, per il
            # figlio di ciascuno dei 5 cicli.
            for cycle in one_hop["cycles"]:
                cycle["independent_training"] = independent_training_for(
                    cycle["child"], mode, it_threshold, target_aptitudes,
                )
            result["one_hop"] = one_hop
        else:
            result["one_hop_error"] = (
                f"Servono esattamente 4 personaggi trovati per l'esplorazione "
                f"a un salto (trovati: {len(entries)})."
            )

        # modalita' debug: SOLO le liste top-10 aggiuntive restano dietro il
        # flag (dettaglio diagnostico, non serve al piano spark).
        if debug:
            top10_base = top_n_by_field(target, candidate_pool, target_matrix, "base", n=10)
            top10_race = top_n_by_field(target, candidate_pool, target_matrix, "race", n=10)
            top10_total = top_n_by_field(target, candidate_pool, target_matrix, "total", n=10)
            result["top10_base"] = [
                {"character": c, "value": v} for c, v in top10_base
            ]
            result["top10_race"] = [
                {"character": c, "value": v} for c, v in top10_race
            ]
            result["top10_total"] = [
                {
                    "character": c,
                    "base": target_matrix[(target, c) if target < c else (c, target)]["base"],
                    "race": target_matrix[(target, c) if target < c else (c, target)]["race"],
                    "value": v,
                }
                for c, v in top10_total
            ]
        results.append(result)

    return jsonify({"results": results, "warning": warning})


@app.route("/api/pink_spark", methods=["POST"])
def api_pink_spark():
    """
    v3 -- Aptitude Inheritance ("pink spark"), Modalita' A (aggregata per
    categoria/ciclo). Disponibile SOLO per un personaggio con esattamente 4
    trovati (stesso presupposto dell'esplorazione a un salto in debug su
    /api/top4): applica un piano spark ai 5 cicli e ricalcola la Total Loop
    Affinity, poi cerca sull'intero pool posseduto/Global-filtrato se
    sostituire uno dei 4 compagni (mai il personaggio scelto) alzi il
    punteggio.

    Payload atteso:
      character: nome (base o variante) del personaggio scelto (mai sostituito)
      mode: "career" | "mant"
      global_only, owned: stessi filtri degli altri endpoint
      spark_plan: Modalita' A -- dict[str(numero ciclo 1-5)] -> dict
        [categoria] -> stelle totali (un ciclo assente equivale a "nessuna
        spark"). Pensata per pianificare "quante stelle mi servono in un
        punto del loop", senza sapere quale personaggio le portera'.
      character_spark_plan: Modalita' B (2026-07-30) -- dict[nome
        personaggio] -> dict[categoria] -> stelle totali. Il personaggio
        DEVE essere uno dei 5 del gruppo attuale (il target o uno dei suoi
        top-4); pensata per pianificare "questa carta reale ha/avrebbe
        queste spark" -- l'effetto si propaga automaticamente a ogni altro
        punto del loop in cui quel personaggio ricompare (come genitore o
        nonno), dato che l'aptitude e' un dict indicizzato per nome. Un
        personaggio con un piano qui non e' MAI sostituibile dalla ricerca
        di un sostituto (non avrebbe senso "sostituire" la carta che si sta
        proprio analizzando). Le due modalita' sono componibili nella stessa
        richiesta.
    """
    payload = request.get_json()
    name_input = payload.get("character", "")
    raw_spark_plan = payload.get("spark_plan", {})
    raw_character_spark_plan = payload.get("character_spark_plan", {})
    try:
        mode, global_only, owned, min_aptitude, matrix, universe, warning = request_filters(payload)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    targets = resolve_targets(name_input, universe)
    if not targets:
        msg = f"Personaggio '{name_input}' non trovato"
        msg += " (con il filtro Global attivo)." if global_only else "."
        return jsonify({"error": msg}), 404
    if len(targets) > 1:
        return jsonify({
            "error": f"'{name_input}' e' ambiguo tra le varianti: {targets}. "
                     f"Specifica quale con il nome completo."
        }), 400
    target = targets[0]

    candidate_pool = restrict_to_owned(universe, owned)
    top4 = top_n_by_field(target, candidate_pool, matrix, n=4)
    if len(top4) != 4:
        return jsonify({
            "error": f"Servono esattamente 4 personaggi trovati per il piano "
                     f"spark (trovati: {len(top4)}). Controlla i filtri "
                     f"posseduti/Global attivi."
        }), 400
    top4_ordered = [c for c, _ in top4]
    group_members_ordered = [target] + top4_ordered
    group_members_set = set(group_members_ordered)

    try:
        spark_plan = {int(k): v for k, v in raw_spark_plan.items()}
    except (TypeError, ValueError):
        return jsonify({
            "error": "Le chiavi di 'spark_plan' devono essere numeri di ciclo (1-5)."
        }), 400

    character_spark_plan = dict(raw_character_spark_plan)
    unknown = set(character_spark_plan) - group_members_set
    if unknown:
        return jsonify({
            "error": f"'character_spark_plan' contiene personaggi non presenti "
                     f"nel gruppo attuale: {sorted(unknown)}."
        }), 400

    try:
        result = one_hop_exploration_with_sparks(
            target, top4_ordered, spark_plan, matrix, name_map,
            character_ids, id_weights, calendar, races, aptitudes, mode, min_aptitude,
            character_spark_plan=character_spark_plan,
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    resolved_per_member = result.pop("_resolved_per_member")
    modified_aptitudes = result.pop("_modified_aptitudes")
    result["first_cycle_races"] = first_cycle_shared_races(
        result["cycles"][0], races, resolved_per_member,
    )
    result["all_cycle_races"] = all_cycles_shared_races(
        result["cycles"], races, resolved_per_member,
    )
    # timeline con le aptitude modificate dalle spark -- NON sostituisce
    # quella originale (calcolata a monte in /api/top4 con le aptitude base):
    # il frontend mostra le due come schede separate, la nuova si apre
    # automaticamente quando viene calcolato questo risultato. Stesso ordine
    # di colonne di /api/top4 ([target] + top4_ordered), per coerenza.
    result["calendar_matrix"] = build_calendar_matrix(
        group_members_ordered, races, modified_aptitudes, calendar, mode, min_aptitude,
    )

    substitution = find_best_substitution(
        target, top4_ordered, spark_plan, matrix, name_map,
        character_ids, id_weights, calendar, races, aptitudes, mode, min_aptitude, candidate_pool,
        character_spark_plan=character_spark_plan,
    )
    result["substitution"] = substitution

    return jsonify({"target": target, "top4": top4_ordered, **result, "warning": warning})


@app.route("/api/loop", methods=["POST"])
def api_loop():
    payload = request.get_json()
    must_include_input = [x for x in payload.get("must_include", []) if x]
    try:
        mode, global_only, owned, min_aptitude, matrix, universe, warning = request_filters(payload)
        it_threshold = validate_independent_training_threshold(
            payload.get("independent_training_threshold"),
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    # per il loop, l'INTERO gruppo deve venire dai posseduti (altrimenti il
    # loop non sarebbe realizzabile in pratica).
    universe = restrict_to_owned(universe, owned)
    if len(universe) < 5:
        return jsonify({
            "error": "Servono almeno 5 personaggi posseduti (dopo i filtri attivi) "
                     "per cercare un loop."
        }), 400

    # risolvi ciascun input 'must_include' (accetta nome base o variante,
    # stessa logica di --character) all'interno dell'universo consentito
    fixed_members = []
    if must_include_input:
        if len(must_include_input) > 5:
            return jsonify({"error": "Puoi includere al massimo 5 personaggi."}), 400
        for name_input in must_include_input:
            resolved, candidates = resolve_character_input(name_input, universe)
            if resolved is None:
                if candidates:
                    return jsonify({
                        "error": f"'{name_input}' e' ambiguo tra le varianti: "
                                 f"{candidates}. Specifica quale con il nome completo."
                    }), 400
                return jsonify({
                    "error": f"'{name_input}' non trovato tra i personaggi disponibili "
                             f"(dopo i filtri Global/posseduti attivi)."
                }), 404
            fixed_members.append(resolved)

    try:
        # ricerca esatta su TUTTI i posseduti, niente shortlist: con o senza
        # personaggi fissi, se il gruppo migliore li contiene esce lo stesso
        if fixed_members:
            group, score = best_loop_with_fixed(fixed_members, universe, matrix)
        else:
            group, score = best_loop(universe, matrix)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    if group is None:
        return jsonify({
            "error": "Non e' stato possibile trovare un loop completo con questi "
                     "vincoli (pool troppo ristretto dopo aver escluso basi duplicate)."
        }), 400

    members = [{"character": c, "is_meta_parent": c in META_PARENTS} for c in group]
    calendar_matrix = build_calendar_matrix(list(group), races, aptitudes, calendar, mode, min_aptitude)

    # Esplorazione a un salto sui 5 del loop, come in Top-4: mostra come
    # eseguire la rotazione. Chi parte per primo non conta (il loop e'
    # circolare): primo membro come "figlio", gli altri in ordine di
    # affinita' verso di lui.
    child, others = group[0], list(group[1:])
    others.sort(key=lambda o: matrix[(child, o) if child < o else (o, child)]["total"], reverse=True)
    one_hop = one_hop_exploration(
        child, others, matrix, name_map, character_ids, id_weights,
        calendar, races, aptitudes, mode, min_aptitude,
    )
    resolved_per_member = one_hop.pop("_resolved_per_member")
    one_hop["first_cycle_races"] = first_cycle_shared_races(
        one_hop["cycles"][0], races, resolved_per_member,
    )
    for cycle in one_hop["cycles"]:
        cycle["independent_training"] = independent_training_for(
            cycle["child"], mode, it_threshold, aptitudes,
        )
    return jsonify({
        "group": members, "total_score": score, "warning": warning,
        "calendar_matrix": calendar_matrix, "one_hop": one_hop,
    })


@app.route("/api/rental_loop", methods=["POST"])
def api_rental_loop():
    """
    "Rental loop": un genitore costante 'anchor' preso in prestito (mai
    posseduto, mai allevato) + una rotazione chiusa di 3 personaggi
    posseduti, ciascuno allevato da anchor + il precedente nella rotazione
    (vedi cycle_analysis.build_anchor_loop_schedule/best_anchor_loop).

    Payload:
      mode, global_only, owned, min_aptitude: stessi filtri degli altri endpoint.
      anchor: personaggio (base o variante), NON ristretto ai posseduti. Vuoto =
        automatico: miglior anchor (cycle_analysis.best_auto_anchor_loops), nonni e
        piano spark ignorati; risposta con anchor_auto e anchor_alternatives (5).
      anchor_gp_a, anchor_gp_b: nonne/nonni dell'anchor, opzionali, NON ristretti ai posseduti.
        Se forniti ENTRAMBI, i cicli includono i loro termini di affinita'; se
        anche uno solo manca, quei termini sono omessi (mai stimati a 0).
      fixed_members: 0-3 personaggi posseduti gia' scelti per la rotazione
        (il resto viene cercato per massimizzare l'affinita' congiunta con l'anchor).
      veteran_ids: assente/null = modalita' Personaggi (sopra). Lista di id =
        modalita' Veterani: anchor scelto tra QUESTI veterani (la UI li filtra),
        con nonni veri e pink reali (cycle_analysis.best_veteran_anchor_loops);
        anchor/nonni/piano spark dell'input ignorati. Risposta {veteran_mode,
        owned, borrowed, warning}: owned = miglior veterano posseduto, borrowed
        = miglior prestito uma.moe, ciascuno null o {anchor, anchor_gp_a,
        anchor_gp_b, members, cycles, gp_known, total_loop_affinity,
        calendar_matrix, meta_parents, veteran_id, spark_plan, alternatives (5)}.
    """
    payload = request.get_json()
    try:
        mode, global_only, owned, min_aptitude, matrix, universe, warning = request_filters(payload)
        it_threshold = validate_independent_training_threshold(
            payload.get("independent_training_threshold"),
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    def resolve_single(name_input, label):
        targets = resolve_targets(name_input, universe)
        if not targets:
            return None, (jsonify({
                "error": f"'{name_input}' ({label}) non trovato "
                         f"(con il filtro Global attivo)." if global_only else
                         f"'{name_input}' ({label}) non trovato."
            }), 404)
        if len(targets) > 1:
            return None, (jsonify({
                "error": f"'{name_input}' ({label}) e' ambiguo tra le varianti: "
                         f"{targets}. Specifica quale con il nome completo."
            }), 400)
        return targets[0], None

    # anchor vuoto = "(automatico)" (fase 4): cercato tra tutti i personaggi
    # (filtro Global compreso), senza nonni ne' piano spark (scelta utente).
    # veteran_ids (fase 5) = modalita' Veterani: anchor, nonni e pink dai
    # veterani, quindi l'input manuale e' ignorato come in automatico.
    veteran_mode = payload.get("veteran_ids") is not None
    auto_anchor = not payload.get("anchor") or veteran_mode
    anchor = gp_a = gp_b = None
    if not auto_anchor:
        anchor, error = resolve_single(payload["anchor"], "anchor")
        if error:
            return error

    if not auto_anchor and payload.get("anchor_gp_a"):
        gp_a, error = resolve_single(payload["anchor_gp_a"], "nonno/a dell'anchor")
        if error:
            return error
    if not auto_anchor and payload.get("anchor_gp_b"):
        gp_b, error = resolve_single(payload["anchor_gp_b"], "nonno/a dell'anchor")
        if error:
            return error
    gp_known = gp_a is not None and gp_b is not None

    # Pink spark "firma" del genitore preso in prestito (e dei suoi nonni,
    # se noti) -- COSTANTE per tutta la rotazione (vedi
    # cycle_analysis.anchor_signature_spark_plan), mai richiesta per una
    # gara/nonno non selezionato. Opzionale: payload assente o vuoto =
    # nessun cambiamento, stesso comportamento di sempre.
    spark_input = {} if auto_anchor else payload.get("anchor_spark_plan") or {}
    try:
        anchor_spark = spark_input.get("anchor")
        gp_a_spark = spark_input.get("gp_a") if gp_a is not None else None
        gp_b_spark = spark_input.get("gp_b") if gp_b is not None else None
        spark_plan = anchor_signature_spark_plan(anchor_spark, gp_a_spark, gp_b_spark)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    # Se un piano e' attivo, TUTTI i personaggi (tranne l'anchor e i suoi
    # nonni noti: la spark rappresenta cio' che la loro carta gia' finita
    # trasmette, non un cambiamento su se stessi) ricevono la stessa
    # aptitude potenziata -- qualunque candidato, se scelto per la
    # rotazione, la erediterebbe allo stesso modo. Richiede ricalcolare
    # l'intera matrice (non solo una riga come per l'override Top-4, qui
    # cambiano potenzialmente TUTTE le coppie) -- verificato: ~0.3s per il
    # dataset completo, costo accettabile e solo quando il piano e' attivo.
    if spark_plan:
        excluded = {anchor} | ({gp_a} if gp_a else set()) | ({gp_b} if gp_b else set())
        rental_aptitudes = apply_anchor_spark_plan(spark_plan, aptitudes, excluded)
        rental_matrix = build_score_matrix(
            list(rental_aptitudes.keys()), name_map, character_ids, id_weights,
            calendar, races, rental_aptitudes, min_aptitude, mode,
        )
    else:
        rental_aptitudes = aptitudes
        rental_matrix = matrix

    candidate_pool = restrict_to_owned(universe, owned)
    if len(candidate_pool) < 3:
        return jsonify({
            "error": "Servono almeno 3 personaggi posseduti (dopo i filtri attivi) "
                     "per cercare un rental loop."
        }), 400

    fixed_input = [x for x in payload.get("fixed_members", []) if x]
    if len(fixed_input) > 3:
        return jsonify({"error": "Puoi fissare al massimo 3 personaggi nella rotazione."}), 400
    fixed_members = []
    for name_input in fixed_input:
        resolved, candidates = resolve_character_input(name_input, candidate_pool)
        if resolved is None:
            if candidates:
                return jsonify({
                    "error": f"'{name_input}' e' ambiguo tra le varianti: "
                             f"{candidates}. Specifica quale con il nome completo."
                }), 400
            return jsonify({
                "error": f"'{name_input}' non trovato tra i personaggi posseduti "
                         f"(dopo i filtri Global attivi)."
            }), 404
        fixed_members.append(resolved)

    def loop_block(anchor, gp_a, gp_b, result, loop_aptitudes, fixed_wins=None):
        """Parte della risposta comune a tutte le modalita': il loop trovato
        con calendario e independent training (sulle aptitude del loop).
        fixed_wins: G1 vinte davvero dal veterano e dai suoi genitori."""
        members = result["members"]
        full_group = [anchor] + members + [g for g in (gp_a, gp_b) if g is not None]
        calendar_matrix = build_calendar_matrix(full_group, races, loop_aptitudes, calendar, mode, min_aptitude,
                                                fixed_wins)
        display_members = set(members) | {anchor}
        for row in calendar_matrix:
            row["cells"] = {c: v for c, v in row["cells"].items() if c in display_members}
        # Independent training: calcolo AGGIUNTIVO (vedi stesso commento in
        # /api/top4), una probabilita' di vittoria per gara per il figlio di
        # ciascuno dei 3 cicli del rental loop.
        for cycle in result["cycles"]:
            cycle["independent_training"] = independent_training_for(cycle["child"], mode, it_threshold, loop_aptitudes)
        return {
            "anchor": anchor, "anchor_gp_a": gp_a, "anchor_gp_b": gp_b,
            "members": members, "cycles": result["cycles"],
            "gp_known": gp_a is not None and gp_b is not None,
            "total_loop_affinity": result["total_loop_affinity"],
            "calendar_matrix": calendar_matrix,
            # coerenza con /api/top4 e /api/loop (is_meta_parent): qui solo
            # il dato, le card genealogiche non hanno un badge "META".
            "meta_parents": [c for c in [anchor, *members] if c in META_PARENTS],
        }

    if veteran_mode:
        # Due risultati separati: miglior veterano posseduto e miglior
        # veterano in prestito (uma.moe); null = nessun veterano utilizzabile.
        wanted, known = set(payload["veteran_ids"]), set(universe)
        chosen = [v for v in veterans_store.get_veterans(DATA_DIR) if v["id"] in wanted and v["character"] in known]
        groups = {}
        for group, borrowed in (("owned", False), ("borrowed", True)):
            pool = [v for v in chosen if ((v.get("source") or {}).get("type") == "umamoe") == borrowed]
            found = best_veteran_anchor_loops(
                pool, fixed_members, candidate_pool, matrix, name_map, character_ids, id_weights,
                races, aptitudes, calendar, mode, min_aptitude,
            )
            if not found:
                groups[group] = None
                continue
            best = found[0]
            loop_aptitudes = apply_anchor_spark_plan(
                best["spark_plan"], aptitudes, {best["anchor"], best["gp_a"], best["gp_b"]} - {None})
            groups[group] = {
                **loop_block(best["anchor"], best["gp_a"], best["gp_b"], best, loop_aptitudes, best["fixed_wins"]),
                "veteran_id": best["veteran_id"], "spark_plan": best["spark_plan"],
                "alternatives": [{"veteran_id": r["veteran_id"], "anchor": r["anchor"], "members": r["members"],
                                  "total_loop_affinity": r["total_loop_affinity"]} for r in found[1:6]],
            }
        return jsonify({"veteran_mode": True, **groups, "warning": warning})

    alternatives = None
    try:
        if auto_anchor:
            found = best_auto_anchor_loops(
                universe, fixed_members, candidate_pool, rental_matrix,
                name_map, character_ids, id_weights, races, rental_aptitudes, calendar, mode, min_aptitude,
            )
            result = found[0] if found else None
            if result:
                anchor = result["anchor"]
                alternatives = [{"anchor": r["anchor"], "members": r["members"],
                                 "total_loop_affinity": r["total_loop_affinity"]} for r in found[1:6]]
        else:
            result = best_anchor_loop(
                anchor, gp_a, gp_b, fixed_members, candidate_pool, rental_matrix,
                name_map, character_ids, id_weights, races, rental_aptitudes, calendar, mode, min_aptitude,
            )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    if result is None:
        return jsonify({
            "error": "Non e' stato possibile trovare un rental loop completo con questi "
                     "vincoli (pool troppo ristretto dopo aver escluso basi duplicate)."
        }), 400

    members = result["members"]
    gp_suggestions = None
    gp_pair_suggestions = None
    if not gp_known:
        used_bases = {base_character(c) for c in [anchor, *members] + ([gp_a] if gp_a else []) + ([gp_b] if gp_b else [])}
        ranked = suggest_anchor_grandparents(
            anchor, members, candidate_pool, rental_matrix, name_map, character_ids, id_weights, used_bases,
            races, rental_aptitudes, calendar, mode, min_aptitude,
        )
        gp_suggestions = [{"character": c, "affinities": steps} for c, steps in ranked]

        # le coppie hanno senso solo quando ENTRAMBI gli slot sono liberi --
        # con un nonno gia' scelto resta un solo slot da riempire, gia'
        # coperto da gp_suggestions sopra (una "coppia" con un lato fisso
        # non aggiungerebbe informazione, solo confusione).
        if gp_a is None and gp_b is None:
            pairs = suggest_anchor_grandparent_pairs(
                anchor, members, candidate_pool, rental_matrix, name_map, character_ids, id_weights, used_bases,
                races, rental_aptitudes, calendar, mode, min_aptitude, result["cycles"],
            )
            gp_pair_suggestions = [
                {"gp_a": p["gp_a"], "gp_b": p["gp_b"], "total_delta": p["total_delta"], "deltas": p["deltas"]}
                for p in pairs
            ]

    return jsonify({
        **loop_block(anchor, gp_a, gp_b, result, rental_aptitudes),
        "gp_suggestions": gp_suggestions, "gp_pair_suggestions": gp_pair_suggestions,
        "anchor_auto": auto_anchor, "anchor_alternatives": alternatives,
        "warning": warning,
    })


@app.route("/api/ace_plan", methods=["POST"])
def api_ace_plan():
    """
    Pianificazione di 1-3 "ace" (i veterani schierabili in PvP): per ciascuno,
    genitori+nonni scelti manualmente (per una spark verde/unica importante)
    o suggeriti per massimizzare l'affinita' -- vedi ace_planner.py. Un ace +
    i suoi 6 antenati e' esattamente un "ciclo" (stessa formula/Bonus del
    loop a 5), quindi la risposta usa lo STESSO formato di 'cycles' di
    /api/top4 e /api/rental_loop -- il frontend puo' riusare
    buildCycleTable/buildGenealogyCards senza modifiche.

    Payload:
      aces: 1-3 personaggi (base o variante), obbligatorio.
      mode, global_only, owned, min_aptitude: stessi filtri degli altri endpoint.
      slots: dict[ace] -> dict[ruolo] -> personaggio o null. Ruoli: parent1,
        parent2, gp1a, gp1b (nonni via parent1), gp2a, gp2b (via parent2). Un
        ruolo null/assente viene suggerito automaticamente. I nonni arrivano
        solo da un veterano aggiunto come genitore (la UI non li fa scegliere
        a mano): con parent1_veteran/parent2_veteran = id del veterano i nonni
        di quel ramo sono fissi e un null resta ignoto, mai suggerito; le G1
        del veterano e dei suoi genitori sono quelle vinte davvero. Ogni ace e' un
        albero indipendente: lo stesso personaggio puo' essere genitore di piu'
        ace, anche con nonni diversi.
      veteran_ids: assente/null = genitori suggeriti tra i personaggi; lista di
        id = genitori suggeriti tra QUESTI veterani (la UI li ha gia' filtrati
        per condizioni spark e Global), con ripiego sul personaggio se nessuno
        e' ammissibile. Risposta: picks[ace][ruolo] = id veterano o null.
    """
    payload = request.get_json()
    aces_input = payload.get("aces", [])
    raw_slots = payload.get("slots", {})
    try:
        mode, global_only, owned, min_aptitude, matrix, universe, warning = request_filters(payload)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    if not (1 <= len(aces_input) <= 3):
        return jsonify({"error": "Servono da 1 a 3 ace."}), 400

    aces = []
    for name_input in aces_input:
        resolved, candidates = resolve_character_input(name_input, universe)
        if resolved is None:
            if candidates:
                return jsonify({
                    "error": f"'{name_input}' e' ambiguo tra le varianti: "
                             f"{candidates}. Specifica quale con il nome completo."
                }), 400
            return jsonify({
                "error": f"'{name_input}' non trovato"
                         + (" (con il filtro Global attivo)." if global_only else ".")
            }), 404
        aces.append(resolved)
    if len(aces) != len({base_character(a) for a in aces}):
        return jsonify({"error": "Due ace non possono condividere lo stesso nome base."}), 400

    slots = {ace: {role: raw_slots.get(ace, {}).get(role) or None for role in ACE_ROLES} for ace in aces}
    fixed_branches = {
        ace: {role for role in ("parent1", "parent2") if raw_slots.get(ace, {}).get(f"{role}_veteran")}
        for ace in aces
    }
    candidate_pool = restrict_to_owned(universe, owned)
    library = {v["id"]: v for v in veterans_store.get_veterans(DATA_DIR)}

    # G1 vinte davvero dei veterani aggiunti a mano (<ruolo>_veteran = id;
    # true senza id = veterano non riconoscibile, G1 ipotetiche)
    fixed_wins = {ace: {} for ace in aces}
    for ace in aces:
        for role in ("parent1", "parent2"):
            vet = library.get(raw_slots.get(ace, {}).get(f"{role}_veteran"))
            if vet:
                fixed_wins[ace].update(veteran_fixed_wins(vet))

    veteran_pool = None
    if payload.get("veteran_ids") is not None:
        wanted, known = set(payload["veteran_ids"]), set(universe)
        veteran_pool = [
            {"id": v["id"], "character": v["character"],
             "gps": tuple((v.get(p) or {}).get("character") for p in ("parent1", "parent2")),
             "wins": veteran_fixed_wins(v)}
            for v in library.values()
            if v["id"] in wanted and v["character"] in known
        ]

    try:
        result = plan_ace_group(
            aces, slots, fixed_branches, candidate_pool, matrix, name_map, character_ids, id_weights,
            calendar, races, aptitudes, mode, min_aptitude, veteran_pool, fixed_wins,
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    return jsonify({
        "aces": aces,
        "slots": result["slots"],
        "picks": result["picks"],
        "cycles": result["cycles"],
        "total_affinity": result["total_affinity"],
        "warning": warning,
    })


@app.route("/api/export_pdf", methods=["POST"])
def api_export_pdf():
    """
    Documento PDF illustrato (1-2 pagine, ultima feature del modulo v3 --
    vedi HANDOFF.md) del loop attualmente mostrato in UI: stesso contenuto
    sostanziale del salvataggio JSON (target, mode, cycles, all_cycle_races,
    total_loop_affinity, spark_plan/spark_warnings/substitution se presenti),
    assemblato lato client da 'lastRun'/il risultato del piano spark gia'
    calcolato -- nessun ricalcolo qui, solo generazione del documento.
    Scarica le immagini (ritratti, targhe gara) al volo da Gametora/uma.guide
    -- se la rete non e' disponibile il PDF viene comunque generato, solo
    senza quelle immagini (vedi pdf_export.py).
    """
    payload = request.get_json()
    if not payload or "cycles" not in payload:
        return jsonify({"error": "Payload mancante o incompleto (serve almeno 'cycles')."}), 400
    try:
        pdf_bytes = pdf_export.build_loop_pdf(payload, data_dir=DATA_DIR)
    except Exception as e:
        return jsonify({"error": f"Errore nella generazione del PDF: {e}"}), 500

    filename = f"Loop_{payload.get('target', 'loop')}.pdf"
    return Response(
        pdf_bytes,
        mimetype="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# --- Chiusura automatica quando si chiude la scheda del browser ------------
# Richiesta esplicita dell'utente: chiudere SOLO la scheda aperta dal
# programma deve terminare anche il server (niente console/processo che
# resta acceso in background senza che l'utente se ne accorga). Il browser
# non notifica mai direttamente un server quando una scheda si chiude --
# l'approccio usato e' tenere aperta una connessione SSE per tutta la vita
# della pagina (script.js apre un EventSource verso /api/heartbeat all'avvio):
# finche' la scheda resta aperta la connessione resta aperta; quando si
# chiude (o si naviga altrove), il browser la interrompe e il generatore qui
# sotto se ne accorge al tentativo di invio successivo. Un refresh (F5) crea
# una nuova connessione quasi subito, quindi si aspetta un breve periodo di
# grazia (HEARTBEAT_GRACE_SECONDS) con ZERO connessioni attive prima di
# considerare il programma davvero chiuso e uscire.
HEARTBEAT_PING_SECONDS = 1.5
HEARTBEAT_GRACE_SECONDS = 4
_heartbeat_lock = threading.Lock()
_heartbeat_state = {"connections": 0, "zero_since": None, "ever_connected": False}


@app.route("/api/heartbeat")
def api_heartbeat():
    def stream():
        with _heartbeat_lock:
            _heartbeat_state["connections"] += 1
            _heartbeat_state["zero_since"] = None
            _heartbeat_state["ever_connected"] = True
        try:
            while True:
                yield "data: ping\n\n"
                time.sleep(HEARTBEAT_PING_SECONDS)
        finally:
            with _heartbeat_lock:
                _heartbeat_state["connections"] -= 1
                if _heartbeat_state["connections"] <= 0:
                    _heartbeat_state["connections"] = 0
                    _heartbeat_state["zero_since"] = time.time()

    return Response(stream(), mimetype="text/event-stream")


def _shutdown_when_no_tabs_left():
    """Gira su un thread daemon separato: chiude il processo quando nessuna
    scheda del programma e' rimasta aperta per piu' di HEARTBEAT_GRACE_SECONDS.
    Non fa nulla finche' non si e' MAI connessa una scheda (ever_connected),
    cosi' non chiude subito il server all'avvio prima che il browser abbia
    fatto in tempo ad aprirsi. os._exit() invece di sys.exit(): quest'ultimo
    termina solo il thread corrente, non l'intero processo."""
    while True:
        time.sleep(1)
        with _heartbeat_lock:
            ever_connected = _heartbeat_state["ever_connected"]
            zero_since = _heartbeat_state["zero_since"]
        if ever_connected and zero_since is not None:
            if time.time() - zero_since > HEARTBEAT_GRACE_SECONDS:
                print("[app] Nessuna scheda del programma piu' aperta: chiudo il server.")
                sys.stdout.flush()  # os._exit() salta il flush normale dell'interprete
                os._exit(0)


if __name__ == "__main__":
    # Apre il browser di sistema da solo (a meno di --no-browser, usato per lo
    # sviluppo/test): l'utente non deve aprire manualmente localhost:5000.
    # Ritardo breve su un thread separato perche' app.run() e' bloccante --
    # il server deve gia' essere in ascolto quando il browser prova a
    # connettersi. Fallisce in silenzio se non c'e' un browser disponibile
    # (es. ambiente headless): non deve mai impedire l'avvio del server.
    port = int(os.environ.get("PORT", 5000))  # PORT: server di sviluppo su porta diversa
    if not _cli_args.no_browser:
        threading.Timer(1.0, lambda: webbrowser.open(f"http://127.0.0.1:{port}")).start()
    # Watchdog di chiusura SEMPRE attivo (non solo quando apriamo noi il
    # browser): innocuo se nessuna scheda si connette mai a /api/heartbeat
    # (ever_connected resta False, non scatta mai). Se una scheda si
    # connette e poi si chiude senza che ne resti aperta un'altra, il
    # server esce da solo -- vale anche con --no-browser (scheda aperta a
    # mano durante lo sviluppo), scelta deliberata per restare un
    # comportamento unico e prevedibile invece di un caso speciale.
    threading.Thread(target=_shutdown_when_no_tabs_left, daemon=True).start()
    threading.Thread(target=_refresh_borrowed_in_background, daemon=True).start()
    # threaded=True: la connessione SSE di /api/heartbeat resta aperta per
    # tutta la vita della scheda -- senza thread multipli bloccherebbe ogni
    # altra richiesta (server di sviluppo Werkzeug, un thread per richiesta).
    app.run(port=port, threaded=True)
