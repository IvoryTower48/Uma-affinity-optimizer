# -*- coding: utf-8 -*-
"""
Veterani presi in prestito da uma.moe: trainer ID -> genitore prestabile
dell'utente, nel formato dei veterani del tool (lo stesso di
veterans_umadump.parse_umadump). Fase 1 del piano rental (HANDOFF.md).

Fonte: GET https://uma.moe/api/v3/search?search_type=inheritance&trainer_id=<id>
con header X-API-Key (chiave personale, in data/update_settings.json come
"umamoe_api_key" -- file gitignored, MAI nel repository). Senza chiave
uma.moe risponde 403 browser_proof_required (Turnstile: non va aggirato).

Record reale (verificato 2026-12-02, trainer 946033445733): items[0] =
{account_id, trainer_name, last_updated, inheritance: {...}}. Nel blocco
inheritance:
  main_parent_id / parent_left_id / parent_right_id   card_id genitore/nonni
  parent_rank, parent_rarity                           = rank_score, rank
  {main,left,right}_{blue,pink,green}_factors          un factor_id (int)
  {main,left,right}_white_factors                      lista di factor_id
  {main,left,right}_win_saddles                        selle vinte
factor_id codificato come in umadump (id spark * 100 + stelle), quindi si
riusa veterans_umadump._sparks. I campi aggregati (blue_sparks,
white_sparks, ...) sommano le tre posizioni e qui NON servono.
"""
import sys
import time
from datetime import datetime, timezone

import requests

from veterans_umadump import _sparks, _won_races

SEARCH_URL = "https://uma.moe/api/v3/search"
TIMEOUT = 20


def _factors(inh: dict, pos: str) -> list:
    ids = [inh.get(f"{pos}_{kind}_factors") for kind in ("blue", "pink", "green")]
    ids += inh.get(f"{pos}_white_factors") or []
    return [{"factor_id": f} for f in ids if isinstance(f, int) and f > 0]


def _member(inh: dict, pos: str, card_id, card_characters, saddle_races, catalogs):
    character = card_characters.get(str(card_id))
    if not character:
        return None
    return {
        "character": character, "card_id": card_id,
        "won_races": _won_races(inh.get(f"{pos}_win_saddles"), saddle_races),
        **_sparks(_factors(inh, pos), catalogs),
    }


def parse_umamoe(data: dict, card_characters: dict, saddle_races: dict, catalogs: dict) -> dict:
    """Risposta di /api/v3/search -> veterano (genitore + nonni), oppure
    ValueError se il trainer non ha un genitore prestabile o il personaggio
    non e' riconosciuto. Funzione pura."""
    items = (data or {}).get("items") or []
    item = items[0] if items else None
    inh = (item or {}).get("inheritance")
    if not inh:
        raise ValueError("Nessun veterano prestabile trovato per questo codice allenatore.")
    veteran = _member(inh, "main", inh.get("main_parent_id"), card_characters, saddle_races, catalogs)
    if not veteran:
        raise ValueError(f"Personaggio non riconosciuto (card_id {inh.get('main_parent_id')}): aggiorna i dati.")
    veteran.update({
        "memo": "",
        "source": {"type": "umamoe", "trainer_id": str(item.get("account_id")),
                   "trainer_name": item.get("trainer_name") or "",
                   "inheritance_id": inh.get("inheritance_id"),
                   "updated_at": item.get("last_updated"),
                   "fetched_at": datetime.now(timezone.utc).isoformat(timespec="seconds")},
        "rank_score": inh.get("parent_rank"), "rank": inh.get("parent_rarity"),
        "created_at": None, "is_locked": False,
        "parent1": _member(inh, "left", inh.get("parent_left_id"), card_characters, saddle_races, catalogs),
        "parent2": _member(inh, "right", inh.get("parent_right_id"), card_characters, saddle_races, catalogs),
    })
    return veteran


def normalize_trainer_id(trainer_id) -> str:
    """Accetta spazi/trattini ('946 033 445 733'); ValueError se non sono 12 cifre."""
    digits = "".join(c for c in str(trainer_id) if c.isdigit())
    if len(digits) != 12 or len(digits) != len(str(trainer_id).replace(" ", "").replace("-", "")):
        raise ValueError("Il codice allenatore deve avere 12 cifre.")
    return digits


def fetch_inheritance(trainer_id, api_key: str, retries: int = 3) -> dict:
    """Scarica il record da uma.moe (un'unica richiesta; su 429 attende e
    riprova, rispettando Retry-After). Solleva ValueError con un messaggio
    per l'utente."""
    if not api_key:
        raise ValueError("Manca la chiave API di uma.moe: inseriscila nelle Impostazioni (ingranaggio in alto).")
    params = {"search_type": "inheritance", "trainer_id": normalize_trainer_id(trainer_id)}
    for attempt in range(retries):
        try:
            resp = requests.get(SEARCH_URL, params=params, headers={"X-API-Key": api_key}, timeout=TIMEOUT)
        except requests.RequestException as e:
            raise ValueError(f"uma.moe non raggiungibile: {e}") from e
        if resp.status_code == 429 and attempt < retries - 1:
            retry_after = resp.headers.get("Retry-After", "")
            time.sleep(min(int(retry_after) if retry_after.isdigit() else 5 * (attempt + 1), 60))
            continue
        if resp.status_code in (401, 403):
            raise ValueError("Chiave API di uma.moe non valida o revocata.")
        if resp.status_code != 200:
            raise ValueError(f"uma.moe ha risposto {resp.status_code}.")
        return resp.json()
    raise ValueError("uma.moe: troppe richieste, riprova piu' tardi.")


def verify_key(api_key: str) -> None:
    """ValueError se la chiave non funziona. Cerca un trainer inesistente:
    con una chiave valida uma.moe risponde 200 con lista vuota."""
    fetch_inheritance("000000000001", api_key, retries=1)


def _self_check():
    catalogs = {"white": {"20015": {"name_en": "W"}}, "race": {"10001": {"name_en": "R"}},
                "blue": {"5": {"name_en": "Wit"}}, "pink": {"34": {"name_en": "Medium"}},
                "green": {"100101": {"name_en": "G"}}}
    cards = {"100101": "special_week", "106001": "nice_nature"}
    inh = {"inheritance_id": 1, "main_parent_id": 100101, "parent_left_id": 106001, "parent_right_id": 999,
           "parent_rank": 11201, "parent_rarity": 13,
           "main_blue_factors": 503, "main_pink_factors": 3402, "main_green_factors": 10010103,
           "main_white_factors": [1000101, 2001502, 3000201], "main_win_saddles": [30, 9999],
           "left_blue_factors": 0, "left_pink_factors": 3401, "left_white_factors": [], "left_win_saddles": [],
           "blue_sparks": [503, 103]}
    data = {"items": [{"account_id": "946033445733", "trainer_name": "t", "inheritance": inh}]}
    v = parse_umamoe(data, cards, {"30": "february_stakes"}, catalogs)
    assert v["character"] == "special_week" and v["rank"] == 13 and v["rank_score"] == 11201
    assert v["blue_sparks"] == [{"spark_id": "5", "name_en": "Wit", "stars": 3}]
    assert v["pink_sparks"][0]["stars"] == 2 and v["green_sparks"][0]["stars"] == 3
    assert [s["spark_id"] for s in v["race_sparks"]] == ["10001"] and v["white_sparks"][0]["stars"] == 2
    assert v["won_races"] == ["february_stakes"] and v["source"]["trainer_id"] == "946033445733"
    assert v["parent1"]["character"] == "nice_nature" and v["parent1"]["pink_sparks"][0]["stars"] == 1
    assert v["parent1"]["blue_sparks"] == [] and v["parent2"] is None
    for bad in ({}, {"items": []}, {"items": [{"inheritance": None}]}):
        try:
            parse_umamoe(bad, cards, {}, catalogs)
            raise AssertionError(bad)
        except ValueError:
            pass
    assert normalize_trainer_id("946 033 445 733") == "946033445733"
    for bad in ("123", "94603344573a", "9460334457331"):
        try:
            normalize_trainer_id(bad)
            raise AssertionError(bad)
        except ValueError:
            pass
    print("veterans_umamoe.py: self-check OK")


if __name__ == "__main__":
    # python veterans_umamoe.py              -> self-check offline
    # python veterans_umamoe.py <trainer_id> -> scarica e mostra il veterano
    _self_check()
    if len(sys.argv) > 1:
        import data_updater
        DATA_DIR = "data"
        key = data_updater.get_umamoe_api_key(DATA_DIR)
        catalogs = {kind: {s["id"]: s for s in data_updater.get_data_json(DATA_DIR, f"spark_{name}.json", [])}
                    for kind, name in (("white", "skill"), ("race", "race"), ("blue", "blue"),
                                       ("pink", "pink"), ("green", "green"))}
        vet = parse_umamoe(fetch_inheritance(sys.argv[1], key), data_updater.get_data_json(DATA_DIR, "card_characters.json", {}),
                           data_updater.get_data_json(DATA_DIR, "saddle_races.json", {}), catalogs)
        for label, m in (("Genitore", vet), ("Nonno 1", vet["parent1"]), ("Nonno 2", vet["parent2"])):
            if not m:
                print(f"{label}: ignoto")
                continue
            sp = lambda k: ", ".join(f"{s['name_en']} {s['stars']}*" for s in m[f"{k}_sparks"]) or "-"
            print(f"{label}: {m['character']}  blue[{sp('blue')}] pink[{sp('pink')}] green[{sp('green')}]")
            print(f"   race: {len(m['race_sparks'])}  white: {len(m['white_sparks'])}  G1 vinte: {len(m['won_races'])}")
        print("source:", vet["source"])
