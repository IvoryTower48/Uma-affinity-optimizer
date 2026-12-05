# -*- coding: utf-8 -*-
"""
- top_n_by_field: per un personaggio, i migliori N candidati per un campo del punteggio
- best_loop: cerca il gruppo di LOOP_SIZE personaggi che massimizza la somma dei punteggi
  su tutte le coppie interne. Ricerca esatta (branch and bound) su tutti i candidati.
"""
from itertools import combinations
from config import LOOP_SIZE, RACE_SHARED_WIN_POINTS
from affinity import base_affinity, achievable_races_for, resolve_achievable
from naming import base_character


def build_score_matrix(characters, name_map, character_ids, id_weights,
                        calendar, races, aptitudes, min_aptitude, mode="career"):
    """
    Precalcola il punteggio combinato per ogni coppia di personaggi (una sola volta),
    per evitare di ricalcolarlo ripetutamente durante la ricerca del loop.
    Le gare raggiungibili per personaggio vengono calcolate una sola volta a testa
    (invece che una volta per ogni coppia), poi la race-compatibility di ogni
    coppia e' una semplice intersezione di insiemi.
    Ritorna dict[(a,b)] -> score_dict, con a < b alfabeticamente (chiave unica per coppia).
    """
    achievable = {
        char: achievable_races_for(char, races, aptitudes, calendar, mode, min_aptitude)
        for char in characters
    }

    matrix = {}
    for a, b in combinations(sorted(characters), 2):
        common = achievable[a] & achievable[b]
        resolved_a = resolve_achievable(a, common, races, aptitudes, calendar, mode)
        resolved_b = resolve_achievable(b, common, races, aptitudes, calendar, mode)
        shared = resolved_a & resolved_b
        race_score = len(shared) * RACE_SHARED_WIN_POINTS
        base = base_affinity(a, b, name_map, character_ids, id_weights)
        total = base + race_score
        matrix[(a, b)] = {"base": base, "race": race_score, "total": total}
    return matrix


def recompute_character_row(character, others, name_map, character_ids, id_weights,
                             calendar, races, aptitudes, min_aptitude, mode="career"):
    """
    Come build_score_matrix, ma calcola SOLO le coppie (character, o) per o in
    others -- usato quando l'aptitude di un solo personaggio viene sovrascritta
    temporaneamente (override manuale in Top-4, mai persistito): ricalcolare
    l'intera matrice globale (condivisa tra tutte le richieste) sarebbe uno
    spreco enorme e comunque sbagliato, serve solo la riga di questo
    personaggio con la SUA aptitude modificata -- le coppie tra gli altri
    personaggi (non toccati dall'override) restano quelle della matrice
    globale invariata. Stesso formato chiave (a,b) con a<b, cosi' il
    chiamante puo' unire il risultato sopra una copia della matrice globale.
    """
    achievable_character = achievable_races_for(character, races, aptitudes, calendar, mode, min_aptitude)
    row = {}
    for other in others:
        if other == character:
            continue
        achievable_other = achievable_races_for(other, races, aptitudes, calendar, mode, min_aptitude)
        common = achievable_character & achievable_other
        resolved_a = resolve_achievable(character, common, races, aptitudes, calendar, mode)
        resolved_b = resolve_achievable(other, common, races, aptitudes, calendar, mode)
        shared = resolved_a & resolved_b
        race_score = len(shared) * RACE_SHARED_WIN_POINTS
        base = base_affinity(character, other, name_map, character_ids, id_weights)
        total = base + race_score
        key = (character, other) if character < other else (other, character)
        row[key] = {"base": base, "race": race_score, "total": total}
    return row


def pair_score(a, b, matrix):
    key = (a, b) if a < b else (b, a)
    return matrix[key]["total"]


def top_n_by_field(character, all_characters, matrix, field="total", n=10):
    """
    Ritorna i migliori n personaggi (diversi da 'character') per un campo del
    punteggio ('total' per il ranking principale, 'base' o 'race' in modalita'
    debug per mostrare separatamente le migliori affinita' di base e le
    migliori compatibilita' di calendario), con AL MASSIMO un membro per nome
    base: due varianti della stessa umamusume (es. daiwa_scarlet_og e
    daiwa_scarlet_xmas) non possono comparire entrambe nel risultato, perche'
    occuperebbero due dei quattro slot con la stessa identita' genealogica
    (affinita' di base 0 tra loro, e nella pratica "la stessa nonna" se poi
    usate insieme in un loop).
    """
    own_base = base_character(character)
    scored = [
        (other, matrix[(character, other) if character < other else (other, character)][field])
        for other in all_characters
        if other != character and base_character(other) != own_base
    ]
    scored.sort(key=lambda x: x[1], reverse=True)

    result = []
    used_bases = set()
    for other, score in scored:
        b = base_character(other)
        if b in used_bases:
            continue
        result.append((other, score))
        used_bases.add(b)
        if len(result) == n:
            break
    return result


def loop_total_score(group, matrix):
    """Somma i punteggi di tutte le coppie interne al gruppo (grafo completo)."""
    return sum(pair_score(a, b, matrix) for a, b in combinations(group, 2))


def has_duplicate_base(group):
    """True se due o piu' membri del gruppo condividono lo stesso nome base."""
    bases = [base_character(c) for c in group]
    return len(set(bases)) != len(bases)


def _exact_best_loop(fixed_members, candidate_pool, matrix, loop_size):
    """
    Ricerca ESATTA (branch and bound) del gruppo di loop_size personaggi con
    somma massima dei punteggi a coppie, che contiene fixed_members e
    completa il resto da candidate_pool. Niente shortlist: prima il loop
    guardava solo 20 candidati "promettenti" scelti con criteri diversi con
    e senza personaggi fissi, e fissare un membro del risultato poteva dare
    un gruppo MIGLIORE (bug segnalato dall'utente il 2026-12-05).

    Taglio: il punteggio di un gruppo e' la somma, per ogni nuovo membro c,
    di gain(c) (archi verso chi e' gia' scelto) + meta' degli archi verso gli
    altri nuovi; quest'ultima parte e' al massimo meta' dei suoi r-1 archi
    piu' alti nel pool. Se anche la somma dei r migliori limiti non arriva al
    record, il ramo si scarta. A parita' di punteggio vince il gruppo
    alfabeticamente minore (risultato stabile).
    Scarta a priori i gruppi con due varianti dello stesso personaggio base.
    Ritorna (gruppo: tuple con i fissi in testa, punteggio) o (None, None).
    """
    fixed_members = list(fixed_members)
    fixed_bases = {base_character(f) for f in fixed_members}
    cands = sorted({
        c for c in candidate_pool
        if c not in fixed_members and base_character(c) not in fixed_bases
    })
    r0 = loop_size - len(fixed_members)
    if len(cands) < r0:
        return None, None
    n = len(cands)
    W = [[0 if i == j else pair_score(cands[i], cands[j], matrix) for j in range(n)] for i in range(n)]
    # half_top[i][k] = meta' della somma dei k archi piu' alti di i nel pool
    half_top = []
    for i in range(n):
        row = sorted((W[i][j] for j in range(n) if j != i), reverse=True)
        acc, sums = 0, [0.0]
        for k in range(r0):
            acc += row[k] if k < len(row) else 0
            sums.append(acc / 2)
        half_top.append(sums)
    bases = [base_character(c) for c in cands]
    best = {"score": None, "group": None}

    def dfs(start, chosen, gain, score, used):
        r = r0 - len(chosen)
        if r == 0:
            group = tuple(sorted(cands[i] for i in chosen))
            if (best["score"] is None or score > best["score"]
                    or (score == best["score"] and group < best["group"])):
                best["score"], best["group"] = score, group
            return
        bounds = sorted(
            (gain[i] + half_top[i][r - 1] for i in range(start, n) if bases[i] not in used),
            reverse=True,
        )
        if len(bounds) < r:
            return
        if best["score"] is not None and score + sum(bounds[:r]) < best["score"]:
            return
        for i in range(start, n):
            if bases[i] in used:
                continue
            new_gain = gain[:]
            for j in range(i + 1, n):
                new_gain[j] += W[i][j]
            chosen.append(i)
            used.add(bases[i])
            dfs(i + 1, chosen, new_gain, score + gain[i], used)
            chosen.pop()
            used.discard(bases[i])

    start_gain = [sum(pair_score(c, f, matrix) for f in fixed_members) for c in cands]
    dfs(0, [], start_gain, loop_total_score(fixed_members, matrix), set())
    if best["group"] is None:
        return None, None
    return tuple(fixed_members) + best["group"], best["score"]


def best_loop(candidate_pool, matrix, loop_size=LOOP_SIZE):
    """
    Il gruppo di loop_size personaggi con somma massima dei punteggi a coppie
    tra TUTTI quelli di candidate_pool (ricerca esatta, vedi _exact_best_loop).
    Scarta a priori qualunque gruppo con due varianti dello stesso personaggio base:
    altrimenti il loop a 5 perderebbe il suo scopo (garantire 5 identita'
    genealogiche distinte, cosi' nessuno rischia di essere il proprio nonno).
    Ritorna (miglior_gruppo: tuple, punteggio_totale) o (None, None).
    """
    return _exact_best_loop([], candidate_pool, matrix, loop_size)


def shortlist_candidates_for_fixed(fixed_members, all_characters, matrix, pool_size=20):
    """
    Rosa ridotta per completare un gruppo che ha gia' 'fixed_members'
    fissati (usata dal rental loop): classifica i candidati per punteggio combinato
    verso i membri fissi specificamente (somma dei pair_score verso ciascuno),
    invece che per media generale verso tutto il roster -- piu' mirata quando
    si cerca chi completa al meglio un nucleo gia' scelto.
    Esclude i fixed_members stessi e chiunque condivida il loro nome base.
    """
    fixed_bases = {base_character(f) for f in fixed_members}
    scored = [
        (c, sum(pair_score(c, f, matrix) for f in fixed_members))
        for c in all_characters
        if c not in fixed_members and base_character(c) not in fixed_bases
    ]
    scored.sort(key=lambda x: x[1], reverse=True)
    return [c for c, _ in scored[:pool_size]]


def best_loop_with_fixed(fixed_members, candidate_pool, matrix, loop_size=LOOP_SIZE):
    """
    Come best_loop, ma con un sottoinsieme di personaggi gia' fissato: cerca
    (in modo esatto) solo i (loop_size - len(fixed_members)) membri restanti tra
    candidate_pool, massimizzando il punteggio totale del gruppo completo
    (fixed_members + i nuovi). Scarta a priori i candidati che condividono il
    nome base con un membro fisso o tra di loro (stessa regola di best_loop).

    Solleva ValueError se fixed_members contiene gia' due varianti con lo
    stesso nome base (input contraddittorio: due "nonni" sarebbero in realta'
    la stessa identita' genealogica) o se sono piu' di loop_size.
    """
    if len(fixed_members) > loop_size:
        raise ValueError(
            f"Troppi personaggi fissi ({len(fixed_members)}): il loop ha spazio "
            f"per al massimo {loop_size}."
        )
    if has_duplicate_base(fixed_members):
        raise ValueError(
            "I personaggi fissi includono due varianti dello stesso nome base "
            "(stessa identita' genealogica) -- non possono coesistere nello stesso loop."
        )

    if len(fixed_members) == loop_size:
        return tuple(fixed_members), loop_total_score(fixed_members, matrix)
    return _exact_best_loop(fixed_members, candidate_pool, matrix, loop_size)
