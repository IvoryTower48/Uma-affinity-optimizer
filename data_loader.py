# -*- coding: utf-8 -*-
"""
Carica tutti i dataset dal filesystem e li normalizza in strutture Python semplici
(dict/set). CSV con il modulo csv, xlsx con openpyxl.
"""
import csv
import os
from datetime import date

import openpyxl


def read_csv_rows(path):
    """Righe di un CSV come dict (valori stringa, "" per le celle vuote)."""
    with open(path, encoding="utf-8-sig", newline="") as f:
        return [{k: v or "" for k, v in row.items()} for row in csv.DictReader(f)]


def write_csv_rows(path, rows):
    with open(path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def read_xlsx_table(path):
    """(intestazione, righe come tuple) del primo foglio, senza righe vuote."""
    rows = openpyxl.load_workbook(path, data_only=True).active.iter_rows(values_only=True)
    header = next(rows)
    return header, [r for r in rows if any(v is not None for v in r)]


def read_xlsx_rows(path):
    """Righe del primo foglio come dict per nome di colonna (None = vuota)."""
    header, rows = read_xlsx_table(path)
    return [dict(zip(header, r)) for r in rows]


def write_xlsx_rows(path, rows):
    wb = openpyxl.Workbook()
    header = list(rows[0])
    wb.active.append(header)
    for row in rows:
        wb.active.append([None if row.get(h) == "" else row.get(h) for h in header])
    wb.save(path)


def _lower_keys(row):
    return {str(k).strip().lower(): v for k, v in row.items()}


def load_base_affinity_data(data_dir):
    """
    Ritorna:
      character_ids: dict[str base_jp_name] -> set[int]  (chiavi in giapponese, come da fonte)
      id_weights: dict[int] -> int
    """
    character_ids = {}
    for row in read_csv_rows(os.path.join(data_dir, "character_ids.csv")):
        character_ids.setdefault(row["character"], set()).add(int(row["id"]))
    id_weights = {int(r["id"]): int(r["weight"]) for r in read_csv_rows(os.path.join(data_dir, "id_weights.csv"))}
    return character_ids, id_weights


def load_aptitudes(data_dir):
    """
    Ritorna dict[character] -> dict con chiavi:
      turf, dirt, sprint, mile, medium, long, front, pace, late, end (voti A-G)
    """
    aptitudes = {}
    for row in map(_lower_keys, read_xlsx_rows(os.path.join(data_dir, "aptitudes.xlsx"))):
        char = row["character"]
        aptitudes[char] = {
            col: str(row[col]).strip().upper()
            for col in ["turf", "dirt", "sprint", "mile", "medium", "long",
                        "front", "pace", "late", "end"]
        }
    return aptitudes


def load_races(data_dir):
    """
    Ritorna dict[race_id] -> dict con chiavi: surface, distance, turn, distance_type,
    season, occurrences, years, slot, turn_number. Legge per posizione di
    colonna, non per nome (l'header ha avuto in passato 'turn' duplicato).

    Alcune gare (es. arima_kinen) ricorrono su piu' anni con righe separate in
    races.xlsx (slot/turn_number diversi per anno). Queste vengono tenute TUTTE
    in 'occurrences' (lista di {year, slot, turn_number}), cosi' la logica di
    raggiungibilita' puo' verificare se ALMENO UN anno e' libero per quella gara,
    invece di perdere le altre occorrenze. 'slot'/'turn_number' a livello di
    gara restano come campi di comodo (la prima occorrenza, usata per
    ordinamento/visualizzazione quando non serve la lista completa); 'years'
    lista tutti gli anni in cui la gara ricorre (solo per visualizzazione, es.
    "arima_kinen (Y2, Y3)").
    """
    races = {}
    for row in read_xlsx_table(os.path.join(data_dir, "races.xlsx"))[1]:
        race_id = row[0]
        slot = str(row[6]).strip()
        year = int(slot[1]) if slot.startswith("y") else None
        turn_number = int(row[7])

        if race_id not in races:
            races[race_id] = {
                "surface": str(row[1]).strip().lower(),
                "distance": str(row[2]).strip().lower(),
                "turn": str(row[3]).strip().lower(),
                "distance_type": str(row[4]).strip().lower(),
                "season": str(row[5]).strip().lower(),
                "occurrences": [],
            }
        races[race_id]["occurrences"].append({
            "year": year, "slot": slot, "turn_number": turn_number,
        })

    for race_id, info in races.items():
        info["occurrences"].sort(key=lambda o: o["year"])
        info["years"] = [o["year"] for o in info["occurrences"]]
        # campi di comodo: prima occorrenza, per codice che non ha ancora
        # bisogno della lista completa (es. ordinamento per visualizzazione)
        info["slot"] = info["occurrences"][0]["slot"]
        info["turn_number"] = info["occurrences"][0]["turn_number"]
    return races


def load_mandatory_races(data_dir):
    """
    Ritorna dict[character] -> list of dict con chiavi: race, year, choice.
    Per le entry 'blocked:<slot>' lo slot e' estratto direttamente dal nome;
    per le gare reali, lo slot viene risolto tramite races.xlsx (passato a parte
    dal chiamante, vedi build_character_calendar).

    choice (colonna opzionale "Choice", 2026-11-21): None per un obiettivo
    fisso; un'etichetta (es. "4") condivisa dalle ALTERNATIVE di uno stesso
    obiettivo a scelta (es. Daiwa Scarlet: Japanese Oaks OPPURE Japanese
    Derby) -- in un gruppo valutato se ne sceglie UNA sola per personaggio,
    vedi affinity.resolve_achievable.
    """
    mandatory = {}
    for row in map(_lower_keys, read_xlsx_rows(os.path.join(data_dir, "mandatory_races.xlsx"))):
        char = row["character"]
        choice = row.get("choice")
        if isinstance(choice, float) and choice.is_integer():
            choice = int(choice)  # Excel rilegge "4" come 4.0: stessa etichetta
        mandatory.setdefault(char, []).append({
            "race": row["race"],
            "year": int(row["year"]),
            "choice": None if choice is None or str(choice).strip() == "" else str(choice).strip(),
        })
    return mandatory


def load_character_info(data_dir):
    """
    Legge data/character_info.csv (colonne: character, jp_name, global_release_date)
    e ritorna due dict separati per comodita' d'uso a valle:
      name_map: dict[character (con suffisso)] -> jp_name
      releases: dict[character (con suffisso)] -> global_release_date (str 'YYYY-MM-DD' o None)
    File opzionale/parziale: se assente ritorna ({}, {}); righe con celle vuote
    vengono gestite singolarmente (es. jp_name presente ma global_release_date vuota).
    """
    path = os.path.join(data_dir, "character_info.csv")
    if not os.path.exists(path):
        return {}, {}
    name_map = {}
    releases = {}
    for row in map(_lower_keys, read_csv_rows(path)):
        char = row["character"]
        if row.get("jp_name"):
            name_map[char] = row["jp_name"].strip()
        global_date = row.get("global_release_date")
        releases[char] = {"global_release_date": global_date.strip() if global_date else None}
    return name_map, releases


def build_character_calendar(mandatory_races, races):
    """
    Arricchisce mandatory_races con lo slot risolto per ogni entry:
      - se race == 'blocked:<slot>', lo slot e' quello embeddato nel nome
      - altrimenti lo slot viene cercato nell'OCCORRENZA di races[race] che
        corrisponde all'anno specifico di questa entry (una gara ricorrente
        come arima_kinen ha occorrenze diverse per anno 2 e anno 3, con slot
        diversi -- usare l'occorrenza sbagliata farebbe risultare occupato il
        turno sbagliato del calendario del personaggio).
    Ritorna dict[character] -> list of dict {race, year, slot, is_blocked, choice}
    Solleva un errore chiaro se una gara reale non e' trovata in races.xlsx
    (non dovrebbe succedere, dato che i due file sono stati validati incrociati).
    """
    calendar = {}
    for char, entries in mandatory_races.items():
        enriched = []
        for e in entries:
            race = e["race"]
            if race.startswith("blocked:"):
                slot = race.split("blocked:", 1)[1]
                is_blocked = True
            else:
                if race not in races:
                    raise ValueError(
                        f"Gara '{race}' (personaggio {char}) non trovata in races.xlsx"
                    )
                occurrence = next(
                    (o for o in races[race]["occurrences"] if o["year"] == e["year"]),
                    None,
                )
                if occurrence is None:
                    raise ValueError(
                        f"Gara '{race}' (personaggio {char}) non ha un'occorrenza per "
                        f"l'anno {e['year']} in races.xlsx"
                    )
                slot = occurrence["slot"]
                is_blocked = False
            enriched.append({
                "race": race,
                "year": e["year"],
                "slot": slot,
                "is_blocked": is_blocked,
                "choice": e.get("choice"),
            })
        calendar[char] = enriched
    return calendar


def apply_global_filter(characters, releases, reference_date=None):
    """
    Esclude i personaggi non ancora usciti su Global alla data di riferimento.
    Ritorna (personaggi_filtrati, avviso_o_None) -- il chiamante decide come
    mostrare l'eventuale avviso.
    """
    if not releases:
        return characters, "character_info.csv assente: filtro Global ignorato."
    ref = reference_date or date.today().isoformat()
    kept = [
        char for char in characters
        if releases.get(char) and releases[char].get("global_release_date")
        and releases[char]["global_release_date"] <= ref
        # se non c'e' data Global (o il personaggio non e' nel file), viene escluso
    ]
    return kept, None
