# IvoryTower48's Uma Legacy Loop Optimizer

The purpose of this tool is to help planning for "legacy loops" (closed 
groups of characters that become each others' parents and grandparents) 
in Umamusume Pretty Derby.
There are five main modes: 
- top-4 compatibles with a chosen character (max affinity in first loop
  without degrading the other four steps);
- best 5-loop for affinity (with the possibility of choosing multiple
  characters that must be in the loop);
- rental loop, for the common case of a rented (never owned) "anchor"
  parent: only 3 owned characters need to rotate instead of 5. You can
  pick the anchor yourself or let the tool find the best one, either among
  all characters or among your veterans;
- plan aces (PvP): plan the parents and grandparents of up to 3 aces,
  choosing them yourself or letting the tool suggest them, and see the
  resulting affinity;
- compare veterans: decide which veterans to keep, with a side-by-side
  spark matrix (up to 8 veterans, against a set of white sparks you care
  about), a history map of your veterans' generations and loops, and an
  inventory with Keep/Discard labels.

This tool also features:
- owned-character selection with a portrait grid (modern layout) or
  checklist (classic layout), and export/import of that selection in a
  format compatible with Gametora's
  [Collection Tracker](https://gametora.com/umamusume/collection-tracker) —
  a variant costume this tool doesn't track separately still counts as
  owning the character, via a fallback to its tracked base costume;
- pink spark planning (Aptitude Inheritance): simulate the aptitude boost
  from pink sparks across the whole loop, preview the resulting career
  timeline live, and get a suggested single-member substitution if another
  character would score higher;
- a table that summarizes the career timeline of the loop;
- an illustrated PDF export of the finished loop (character portraits,
  real race plaques, genealogy trees);
- a veteran library (already-bred parents with their sparks and the G1 races
  they and their parents won), importable from Gametora or from a
  [umadump](https://github.com/werseter/umadump) export
  (`trained_chara_data.json`): a full export keeps the library in sync
  (new veterans added, transferred ones removed), a single-veteran file is
  just added; veterans from any other source are never touched;
- borrowed parents from [uma.moe](https://uma.moe): add the parent you
  rent in game by its trainer ID, so the tool knows its real sparks,
  grandparents and won races. This needs a personal API key, created in
  your uma.moe account ([uma.moe/settings](https://uma.moe/settings), API
  Keys) and pasted in Settings; it stays on your PC;
- spark search: find the veterans that carry the sparks you want (alone or
  together with their parents), and limit the tool's suggestions for the
  rental loop and plan aces to those veterans;
- save/load of a full session (search results, spark plan, filters) as JSON;
- independent training win probability: an additional, non-authoritative
  per-race win chance based on aptitude and race-turn fatigue (the
  affinity/loop search itself stays fully deterministic), with an
  adjustable recommendation threshold;
- a temporary, session-only aptitude boost for the Top-4 target character
  only (never worse than its real grade, never past "A") — this one DOES
  affect that search's ranking, unlike the read-only feature above;
- for the rental loop: plan a signature pink spark for the rented anchor
  parent and its two grandparents (fixed for the whole rotation, since the
  anchor is always the same character in every cycle), with a live
  aptitude preview and the same effect on that search's ranking.

All of the above is configurable from the in-app Settings panel: UI language
(English/Italian), light/dark theme, modern/classic layout, per-category
minimum aptitude thresholds, the auto-update toggle, a custom
meta-parent list, the uma.moe API key, and an affinity check against
uma.moe's tables.

At the moment this tool supports English and Italian, and the .exe can
be run only in Windows without requiring any installation.

## The Simple Way to Use this Tool

Download the latest package from the [Releases page](../../releases) 
of this repository, extract the .zip file in a folder and run
`UmaLegacyLoopOptimizer.exe`. Soon after the app will open a browser page,
and it can be used as-is; by closing the tab, you'll stop the program. 

## From the source code (Python required)

Run these two commands:
```bash
pip install -r requirements.txt
python app.py
```
then open the browser and go to **http://localhost:5000**. This program 
starts a local server on the PC that runs it; this is equivalent to
running the .exe file provided. As for the .exe, closing the browser tab 
will automatically stop the local server in the background.

If, for any reason, you'd like to modify this tool, you can compile the .exe
using `build_exe.bat` (requires `pip install pyinstaller` only for this step).

## Structure

```
config.py                constants (suffixes related to uma variants, aptitude thresholds,
                         weights to compute base affinity, loop size)
naming.py                mapping from uma variant name -> uma base name
display_names.py         Name format for the UI
data_loader.py           loading and normalization of all datasets
data_updater.py          data update from gametora.com/GitHub/uma.moe (optional, turned
                         off by default; toggle also in the UI; runs on every startup
                         while enabled, not just once a day)
affinity.py              base affinity, achievable races, calendar conflict resolution,
                         regular aptitude requirements for a win
loop_search.py           searches the top-4 compatible characters or searches the best 5-loop
cycle_analysis.py        full description of a parent cycle, affinity score breakdown,
                         rental loop schedule, candidate substitution search
ace_planner.py           plan aces (PvP)
aptitude_inheritance.py  pink spark (Aptitude Inheritance) planning
inspiration.py           pink spark inspiration-chance formulas (category/stars -> % base
                         rates); calculation-only module, no UI yet
independent_training.py  pure win-probability formula (aptitude + consecutive-race
                         fatigue) and exhaustive occurrence search for recurring
                         races; additive only, never changes the affinity/loop score
timeline.py              race calendar/timeline for the looping characters
pdf_export.py            illustrated PDF export of the finished loop (character portraits,
                         race plaques, genealogy trees)
veterans.py              veteran library (data/veterans.json) and umadump import sync rules
veterans_gametora.py     veteran import/export in Gametora's backup format
veterans_umadump.py      reads umadump's trained_chara_data.json (pure functions)
veterans_umamoe.py       reads borrowed parents from uma.moe
check_affinity_umamoe.py compares this tool's affinity with uma.moe's (button in Settings)
app.py                   local Flask server (UI)
templates/               HTML page for the UI
static/                  CSS and JS for the UI
data/                    dataset (see below)
```

## Datasets in data/

- `character_ids.csv`, `id_weights.csv` — to compute base affinity
- `aptitudes.xlsx` — base aptitudes for a character (and variants, if at least one aptitude differs)
- `races.xlsx`, `race_gametora_ids.json` — race metadata
- `mandatory_races.xlsx` — mandatory career races for each character (filled
  automatically from Gametora for new characters; rows sharing a `Choice` label
  are alternatives of the same objective, and one of them is picked per evaluated group)
- `gametora_char_ids.json` — Japanese name → Gametora character ID (portraits)
- `spark_race.json`, `spark_skill.json`, `spark_blue.json`, `spark_pink.json`,
  `spark_green.json` — spark catalogs (from Gametora)
- `card_characters.json`, `saddle_races.json` — game card ID → character and
  won "saddle" → G1 race, used by the umadump veteran import
- `card_costumes.json` — game card ID → costume, to show a veteran's costume
- `character_info.csv` — mapping variant → japanese name + Global server release date
- `gametora_tid_map.json`, `gametora_tid_fallback_map.json`, `gametora_tid_names.json` —
  mapping between Gametora Collection Tracker card IDs and this tool's character IDs,
  used by the owned-character import/export feature
- `critical_white_presets.json` — default sets of white sparks (Front, Pace,
  Late, End) for the veteran comparison

`data/image_cache/` (character portraits and race plaques) are not included
in the repository: this folder will fill itself the first time it's requested
(requires allowing internet connection at least once) or it will stay empty.
In their place, there are placeholders to represent the umas and races.

A few more files under `data/` are runtime settings, not part of the curated
dataset above: `veterans.json` (your veterans), `meta_parents.json` (custom
meta-parent list), `update_settings.json` (auto-update toggle and uma.moe API key),
`extra_suffixes.json` (variant suffixes discovered
automatically), `critical_white_sets.json`, `history_trees.json` and
`veteran_keep.json` (your white-spark sets, saved history trees and
Keep/Discard labels), `.update_state.json` (auto-update
timestamp), and `update_backups/` (timestamped backup before every automatic
write to the datasets above). None of these need to exist for the tool to work.

## Design notes

- **`career` vs `mant`**: in `career`, a race is 'winnable' and 'shared' between 2 umas
  only if the time slot is not occupied with a different mandatory race; in `mant`
  there are no calendar constraints to account for, just aptitude thresholds.
- **`best_loop`** works as a research that considers ALL possible sets of 5 unique umas,
  and computes individual and overall affinity for each. It's more useful if
  1+ characters are selected, since the program restricts the pool size to avoid
  unnecessary computations (pool size 20 by default).
- **`rental_loop`**: plans around a fixed "anchor" parent that is rented
  every time instead of owned, so only 3 owned characters rotate through the loop
  instead of 5. When the tool picks the anchor among your veterans, it
  uses what each veteran really has (grandparents, pink sparks, won G1s)
  instead of what the character could have, and shows the best owned
  veteran and the best borrowed one separately. This search is slower: it
  can take up to about a minute.
- The **minimum threshold for each aptitude** (`MIN_APTITUDE` in `config.py`) is the
  default value; it can be adjusted per-category from the UI for the current
  session (not persisted between restarts), without touching the underlying logic.
- **Independent training** (Top-4 and rental loop): a per-race win
  probability table shown alongside a result, using ALL races as candidates
  (not gated by `MIN_APTITUDE`) and an adjustable recommendation threshold
  (`MIN_INDEPENDENT_TRAINING_PROBABILITY` in `config.py`, default 70%, 10–110% in steps of 5,
  session-only). Purely additive — it never feeds back into the affinity or
  loop-search calculation.
- **Aptitude override** (Top-4 target character): lets you preview
  a temporary aptitude boost for the selected character alone (never worse,
  never past grade "A"), and it DOES affect that search's ranking — unlike
  independent training above, or the min-aptitude threshold, this one is
  scoped to a single character rather than the whole candidate pool.
- **Owned-character import/export**: matches Gametora Collection
  Tracker card IDs to this tool's characters by (Japanese name, Global
  release date), never by variant suffix — a real case (Oguri Cap) showed
  the suffix recorded here doesn't always match the real Gametora costume.
  A card with no exact match still counts as owned if this tool tracks the
  same character under a different costume (falls back to the earliest
  tracked release for that name), since an untracked variant shares the
  same aptitudes/career for looping purposes; anything left over is listed,
  not just counted, since it's almost always such an untracked variant.
- **Rented-parent signature spark** (rental loop): since the
  anchor is the same character in every cycle, its pink spark (and its
  grandparents', if known) is a constant for the whole rotation instead of
  a per-cycle plan — it counts double for the anchor itself (both the
  direct parent and, through the previous rotation member, a grandparent
  too). Boosts every candidate character except the anchor/grandparents
  themselves (they pass the spark down, they don't receive it), and feeds
  into the rotation search. Only available when you pick the anchor
  yourself.

## Credits

[mee1080](https://github.com/mee1080) and its repository [Umaishow](https://github.com/mee1080/umaishow)
for easy access to the raw data on character id and relative weights to compute affinity.

[Gametora](https://gametora.com/umamusume) and its Discord for general knowledge, 
affinity computation clarification, and downloadable illustrations.

[uma.guide](https://uma.guide) for the race plaque illustrations used in the
timeline grid and in the PDF export.

[uma.moe](https://uma.moe) for borrowed parents' data (via each user's own
API key), character names, G1 race mapping and the affinity tables used
for the cross-check.

[werseter](https://github.com/werseter) and [umadump](https://github.com/werseter/umadump)
for the veteran export this tool can import.

Each line of code has been written by an AI, supervised and micromanaged by IvoryTower48 (in game: Arnit, Trainer ID 600 621 108 642).

## Additional notes
This is my most serious attempt at learning how to work with AI and its limits and capabilities.
I tested each function and the tool works to a satisfactory degree, but I'm not a seasoned programmer:
this tool will have bugs and is surely badly written from a programmer's PoV.

While I'm not a fan of contributing to GitHub and the community with AI code, I have to recognize that
this tool would not exist in its present form without it. I have a data science background, so
tasks like preparing the UI and automatically updating the data would've been tough for me;
since the Umamusume community is quite active, speed and presentation were qualities I wanted.

Feel free to improve this tool, or to tell me which issues it has so I can also try my hand at
maintaining code with AI (and, for maintenance, the occasional 'manual' touch).

I hope it'll be useful for preparing future parents and to enjoy Umamusume more!

## License

AGPL v3

This tool is unofficial, and neither the tool nor the author are affiliated to 
Cygames or Umamusume Pretty Derby.
