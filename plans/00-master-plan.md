# Great Lakes Pirate — Master Plan

Status: DRAFT v0.6 (Phase 0 gap review applied; all plans 01–17 + R1/R1a drafted with decisions; no code yet)
Working title: *Great Lakes Pirate* (placeholder)

This is the top-level plan. It captures the vision, pillars, systems, decisions, and a phased roadmap. Each system listed here gets its own detailed plan in `plans/` later (see [Plan Index](#9-plan-index)). Anything marked ❓ or listed under [Open Questions](#10-open-questions) is still open. The system plans own the details; where this summary and a system plan differ, the system plan wins. Settled choices are recorded in [Decisions Log](#decisions-log).

---

## 1. Vision

Play as an original pirate captain on Lake Superior around the turn of the 20th century, loosely inspired by the life of "Roaring" Dan Seavey (see `references/dan_seavey.md`). Start as a small-time schooner operator on western Lake Superior. Work honest cargo by day and thieve by night. Explore a huge, believable recreation of the lake, then steal, trade, fight and build your way to riches and fame, while the law and the lighthouse keepers try to catch you. It's an **open sandbox**: no forced story, and you set your own goals.

**Elevator pitch:** *Sid Meier's Pirates! meets Sea of Thieves meets a grid base-builder, set on Lake Superior instead of the Caribbean, with a stealth layer in the docks at night.*

### Design pillars

1. **Big lakes, real feel.** Real geography, weather and seasons that matter. The world feels vast even though open water is abstracted.
2. **Two faces: honest trader, shadow pirate.** Day = trade/legit front. Night = stealth/theft. You can play fully legit (harder) or fully outlaw.
3. **Your choices have consequences.** Violence is optional. Killing and sinking pay off but bring a lot of heat. **Fame** and **Wanted** are separate meters.
4. **Hideouts are yours.** Multiple grid-based hideouts around the lakes, for storage, crafting and customization.
5. **Discovery rewards curiosity.** Islands, sea caves, wrecks and secrets worth sailing off the shipping lanes for.
6. **Grounded history, tall-tale tone.** Real ports, lighthouses and industries, with Seavey-style legend layered on top ("moon cussing", poaching, whiskey-fueled hijackings).

### Reference material
- `references/dan_seavey.md`: biography, used as inspiration for mechanics and optional events (wrecking with false lights, venison poaching, the *Nellie Johnson*-style hijack, a fish-company rivalry (fictionalized in-game as **Hollister Fish & Packing**), a later career as a lawman).
- `references/schooner.png`: the player ship style (a multi-mast Great Lakes schooner with many headsails).
- `references/freighter1.png`: an early steam package freighter (*Onoko*-style, pilothouse forward).
- `references/freighter2.png`: a steel bulk freighter ("Henry Phipps" type, long hull, stern engines). *Era caveat:* the largest of these came a few years after 1900. Use it as a visual guide for the steel bulk carriers of ~1900 (slightly smaller), the biggest and most valuable prey on the lake.
- `references/ferry.png`: a sidewheel passenger steamer.

---

## 2. Era & Setting

- **Era: the game starts in spring 1900; technology is fixed.** The calendar advances (seasons and years), but ship types, weapons and world technology stay at their 1900 level. 1900 also lines up with Seavey's own active years. The world is a snapshot of sail in decline: schooners (many now towed as barges) share the lake with wooden and steel steam freighters, steel bulk ore carriers, tugs and sidewheel/passenger steamers.
  - Local color for 1900: Duluth–Superior is a booming ore and grain port, and the Two Harbors ore docks are busy. Alexander McDougall's **whaleback** ships (built at Duluth/Superior from 1888 into the 1890s) are a perfect regional oddity to include as a freighter type.
  - Picking 1900 means most Apostle-area lighthouses exist (Devils Island, Chequamegon Point and Two Harbors were all built in the 1890s; verified in [R1 §2.1](R1-western-superior-1900-research.md)). Historical accuracy is "1900-flavored," not strict. Things built after 1900 (e.g., the Duluth aerial bridge, 1905) are excluded by default.
  - **Ojibwe communities (included):** Red Cliff and Bad River bands, and Madeline Island's history as a historic Ojibwe center. Portray them respectfully as communities with their own interests: trading partners, guides, sources of local knowledge and lore, not stereotypes or targets. R1 must research this carefully (treaty-era context, the 1854 treaty reservations, fishing and wild rice economies). Consider authenticity review/sensitivity reading before release.
- **Seasons:** spring, summer, fall and winter change weather, ice, traffic and prices (see §4.2).
- **Player character:** an original, customizable pirate *inspired by* Seavey. **Seavey himself does not appear.** His exploits inspire mechanics and events only.
- **Geography (1.0):** western Lake Superior only (decided 2026-11-24). It's plenty big for a full game.
- **Geography (after 1.0):** the other lakes and the connecting waters (St. Marys River/Soo Locks, Straits of Mackinac, St. Clair/Detroit Rivers, Welland Canal) may come later as **expansion packs** (§7.1). The tech stays data-driven so that door stays open ([01](01-tech-architecture.md)).
- **Starting region / MVP: western Lake Superior.**
  - **Ports:** Duluth, Superior (WI), Ashland, Bayfield, Washburn, La Pointe (Madeline Island), Two Harbors, Siskiwit Bay (a fading logging landing in 1900; the Cornucopia fishing boom came later), plus the Red Cliff and Bad River communities (trade only). Profiles are in [R1a](R1a-western-superior-gazetteer.md).
  - **Apostle Islands** (22 islands, including Madeline; see R1): sea caves, sandstone cliffs, brownstone quarries (e.g., Basswood, Hermit and Stockton Islands) and fishing camps. Natural hideout and secret territory.
  - **Lighthouses (Apostles area):** Raspberry Island, Sand Island, Devils Island, Outer Island, Michigan Island, La Pointe, Chequamegon Point, plus Duluth and Two Harbors. Dates and lenses are in [R1 §2.1](R1-western-superior-1900-research.md); Devils Island still shows a weak temporary light in 1900.
  - **Economy flavor:** iron ore (Two Harbors and Duluth ore docks), lumber, brownstone, commercial fishing (the fictional **Hollister Fish & Packing Co.**, modeled on the real regional packers, is a natural rival; [05](05-ports-economy-trading.md)), grain via Duluth–Superior, and furs/venison (poaching).
  - **Hazards:** reefs and shoals around the Apostles, Superior's cold and violent fall storms, fog, and the Duluth ship canal.
- **Real vs. invented:** real ports, islands and lighthouse names. Invented ships, NPCs, companies (where needed) and secrets layered on top.

---

## 3. Core Game Loop

```
 DAY (port)                       NIGHT (docks district)        AT SEA
 trade legit cargo ──────┐        sneak, steal cargo,           sail coastlines, evade
 buy supplies/upgrades   │        sabotage, fence goods         patrols & lighthouses,
 rumors, contracts       │                │                     ambush freighters, explore
        │                ▼                │                             │
        └────────► goods / gold ◄─────────┴─────────────────────────────┘
                         │
                         ▼
     upgrade ship  +  build/expand hideouts (grid, crafting, storage)
                         │
                         ▼
   FAME grows (better fences, contacts, prices)  /  WANTED grows (patrols, bounties)
```

- **Short loop (minutes):** sail to a target, do the job, get away.
- **Medium loop (an hour):** run a circuit of ports, upgrade the ship or a hideout.
- **Long loop (many hours):** grow Fame, uncover island secrets, expand to new lakes, chase personal goals (wealth, infamy, going legit).
- **Legit path:** trading-only play is supported but deliberately harder: thinner margins, more competition and slower upgrades. Its upside is no heat.

---

## 4. Systems Overview

Each of these gets its own plan doc. Summaries capture decisions plus remaining gaps.

### 4.1 Sailing & Ship Handling — **Arcade**
- Arcade feel (Sea of Thieves-ish): simple controls, satisfying motion, readable wind. No detailed sail-trim simulation.
- Wind still matters: direction and strength affect speed (a simplified points-of-sail curve), and tacking upwind is slower.
- **Weather impacts sailing:** storms (heavy waves, hull stress, reduced control), fog (visibility), calm (slow), ice (blocked or damaging in winter).
- Ship stats: speed, turning, hull HP, cargo capacity, firepower, stealth/visibility.
- Damage, sinking and repair.
- **Crew model:** no crew management, ever. **Reversed 2026-12-20:** the T2 and T3 now take an optional hired crew (grades, wages, provisions; [05 §28](05-ports-economy-trading.md)).
  - **Start:** truly solo, aboard a **small schooner** (a two-masted, one-person arcade abstraction).
  - **Upgrades:** buying larger schooners or hull upgrades brings an **invisible crew** that is implied by the ship (it unlocks more sails, cannons and cargo). It is never hired, paid or managed.
  - Crew size is a hidden **ship stat** that matters for boarding (see §4.6). Solo, you can only loot ships that have already surrendered.
  - Ship tiers (draft): small schooner → mid schooner (e.g., three-masted) → large/fast schooner. Exact tiers belong to plan 10.
- **Always your own ship:** the player can't steal or captain other vessels, only take their cargo.
- **Controls: mouse and keyboard first, gamepad supported** (revised 2026-12-04; was mouse and keyboard only). Standard-mapping controllers play on foot and at the helm; menus, chart, aim and build follow in phases.
- **Camera (decided):** a chase camera plus a spyglass at sea, third-person on foot ([02](02-arcade-sailing.md), [08](08-docks-district-stealth.md)).

### 4.2 World, Scale, Weather & Seasons — **Hybrid Scale**
- **Hybrid model:** detailed, real-time **coastal zones** (ports, island clusters, lighthouses, river mouths) connected by **abstracted open water**.
- **Decided:** open-water crossings use a **chart travel mode** with time compression. Random encounters (freighters, cutters, storms, derelicts, ice fields) drop the player into real-time sailing at that spot.
- Coastlines are based on real geography (NOAA/USGS shoreline and bathymetry data, simplified). The GDAL pipeline runs locally ([03 §8.2](03-world-scale-chart-travel.md), spike S3).
- **Day/night cycle** drives the trade-vs-steal rhythm.
- **Weather system:** wind fields, fog banks, storms (fall "gales" are the deadliest), calm spells. Forecasts or signs (barometer, sky) could be a light skill element.
- **Seasons:**
  - Spring: ice breakup, the shipping season opens, high demand.
  - Summer: steady trade, frequent fog on Superior.
  - Fall: peak shipping and the most valuable cargo, but dangerous storms.
  - **Winter (decided):** ice closes most commercial shipping, but the player stays active.
    - **Risky winter sailing:** drifting ice, frozen harbors, hull damage, freezing spray. Almost no freighters, but also few patrols. An ice-strengthened bow upgrade helps.
    - **Winter activities:** hideout building and crafting, poaching (venison) and fur trapping on islands, ice-road smuggling between the islands and the mainland (e.g., Madeline Island to Bayfield), and docks-district theft (warehouses full of stockpiled goods).
    - Optional "skip to spring" for players who want to.
- Points of interest: ports, lighthouses, life-saving stations, islands, sea caves, quarries, fishing camps, Ojibwe communities, wrecks, shoals/reefs, shipping lanes.
- **On-foot areas (decided):**
  - **Islands are fully walkable:** explore, hunt and poach, find secrets, raid lighthouses on foot, build hideouts.
  - **The mainland is not walkable** except the docks-district scenes in ports and the **on-foot build pads at the mainland hideout sites** ([09](09-hideouts-building-crafting.md)).
  - **MVP:** one fully walkable island; all 22 Apostles become walkable by Beta (Phase 9).
  - This makes island terrain a real on-foot level (forest, cliffs, beaches, sea caves, quarries) and a major content and performance item for plans 03 and 11.

### 4.3 Ports & Trading (Day)
- Port markets with supply and demand varying by port, season and events (e.g., ore at Two Harbors, fish at Bayfield, grain at Duluth).
- Legit cargo contracts and freight hauling as income and cover.
- Stolen goods and contraband must go to **fences** (which unlock with Fame), at a risk.
- Services: shipyard (repairs/upgrades), chandlery (supplies), saloon (rumors, contacts), harbor master (fees, papers).
- Rumors and tips: cargo shipments, patrol routes, island legends.
- **Economy (decided):** a lightweight per-port, per-good market model with ~22 MVP goods and traffic-driven cargo flows ([05](05-ports-economy-trading.md)).

### 4.4 Docks District Stealth (Night)
- Each port has a compact, hand-built **docks district** scene (wharves, warehouses, moored ships, a saloon, a few streets) rather than a full town.
- On foot (third-person, decided): sneak, steal cargo from warehouses and moored ships, sabotage, meet fences.
- Threats: night watchmen, constables, lanterns/gas lamps, noise (no watchdogs, decided). Alertness scales with Wanted.
- Tools/tactics: lockpicks, distractions, bribes, whiskey (getting a crew drunk, à la *Nellie Johnson*, to loot their cargo, not to steal the ship).
- Moving loot: carry limits, rowboat/cart to your schooner.
- **MVP:** one district (Bayfield). Duluth, Superior and Ashland districts come in Phase 8+ ([08](08-docks-district-stealth.md)).
- *Build cost note:* one reusable kit of dock parts (piers, warehouses, cranes, crates) assembled into per-port layouts keeps this feasible for a solo dev.

### 4.5 Fame & Wanted — **Separate Meters**
- **Fame (long-term, mostly positive):** grows from big heists, daring escapes, newspaper coverage and wealth. It unlocks better fences, black-market contacts, rumor quality, intimidation (ships surrender faster) and special opportunities. **Fame fades over time** if you stop doing notable things (decided), so you have to stay in the papers. Decay rate and the separate legit **Standing** meter are in [06](06-fame-wanted-law-lighthouses.md); legit success earns Standing and the "Respectable Captain" Fame track.
- **Wanted (short-term heat, negative):** grows from witnessed crimes and scales by severity. **Violence raises heat a lot:** theft < assault < sinking a ship < killing people. It drives patrol density, cutter aggression, lighthouse vigilance and bounty hunters. It decays over time when you lay low, and can be reduced with bribes, fines, a changed ship appearance or name, or hiding.
- **Wanted is per region (decided).** **Seven MVP regions:** Duluth, Superior, North Shore, South Shore West, Apostle Islands, Chequamegon Bay and Ashland ([06 §3.1](06-fame-wanted-law-lighthouses.md)). Fleeing to another region is a valid way to escape heat. Serious crimes spread heat to neighboring regions (decided).
- **Law enforcement (era-accurate):** the US Revenue Cutter Service (historically **one cutter, the *Morrill*, covered Lakes Michigan and Superior**. The game keeps it that sparse: a roaming, trackable threat that focuses on your region as Wanted rises. See R1 §2.2), local constables and police in ports, lighthouse keepers (lookouts who report sightings), the Life-Saving Service (witnesses, not fighters), and US Marshals/bounty hunters at high Wanted. *Naming decision:* use era-accurate names in-game. The Coast Guard didn't exist until 1915.
- **Lighthouses:** sweeping beams and keepers act as detection nodes. Higher Wanted makes keepers signal and report faster.
- **The law cannot raid hideouts.** Hideouts are safe zones, and **reaching one ends pursuit** (decided, [06 §5.4](06-fame-wanted-law-lighthouses.md)).

### 4.6 Combat & Targets
- **Freighters** (primary prey): force a surrender, board, or shell and sink. Cargo value depends on ship type.
- **Boarding (decided): an intimidate-or-fight check, not action combat.**
  - Inputs: your crew size (from ship tier), weapons, Fame (intimidation), the target's damage state and crew size, and your background perks.
  - Outcomes: they surrender and you loot, they fight and you win (loot, plus heat if people die), or they repel you (you take damage and must flee).
  - **Solo (starter ship):** you can't board a resisting ship. You can only loot ships that have **already surrendered** (from cannon damage, intimidation, being stranded on a reef, a drunken crew, etc.).
  - Bigger ships bring more crew, which allows forced boarding of tougher targets.
- **Weapons (decided):** broadside cannons, a bow swivel gun, and rifles/pistols. Availability varies by **ship type/tier**, and each can be **upgraded** (range, damage, reload, accuracy). The player aims and fires in real time; small arms matter for intimidation and on-foot defense.
- **Lighthouses:** raid supplies, or extinguish or relocate lights for wrecking (§4.7).
- **Other pirates:** none at the start; **copycat rivals** appear as your Fame grows (max 2–3 active). See 07.
- **Revenue cutters:** flee, outwit or fight (very high heat).
- **Violence is optional:** non-lethal options (intimidation, surrender, the whiskey trick, stealth theft) vs. lethal ones (killing crews, sinking ships). Lethal options are more efficient but spike Wanted.
- **Weapons by tier (decided):** T3 carries one bow swivel plus a broadside; rifles are usable on foot. Surrender logic, the boarding check and weapon stats are in [07](07-combat-boarding-targets.md).

### 4.7 Wrecking ("Moon Cussing")
- Signature mechanic: douse a lighthouse or hang a false light to lure a ship onto the rocks, then salvage the wreck.
- It depends on the night, the weather, ship routes and hazard knowledge, and on not being seen by the keeper.
- Deadly and high-heat if crews die. Big payoff and big Fame.

### 4.8 Hideouts, Base Building & Crafting — **Grid, Multiple Hideouts**
- The player can claim **multiple hideouts** around the world (islands, coves, sea caves, abandoned quarries or fishing camps).
- Primary purpose: **storage** of goods/loot, plus crafting, ship services and personalization.
- **Grid-based building:** snap-to-grid placement of foundations, walls, roofs, docks, storage, workshops and decorations. Rich customization with lots of piece types, materials, paint and props.
- **Crafting from supplies:** lumber, iron, rope, canvas, powder, brownstone, tar, rum, etc. Craft ship upgrades, ammo, tools (lockpicks, false lights), base pieces and cosmetic ship customization (sail colors, nameboards, flags; cosmetic only, it doesn't shed heat).
- Possible structures: dock, warehouse, workshop, smithy, distillery, smokehouse (venison!), drydock/slipway, lookout tower, signal lantern, living quarters, trophy room.
- **Hideouts are completely safe** (no raids by the law or rivals), so defenses are cosmetic or flavor. Materials are bought, stolen or salvaged only, with no gathering. See 09.
- **Storage is local to each hideout (decided).** Goods must be physically hauled between hideouts and ports, which makes logistics part of the game. Hideout placement matters (near markets, near prey, in different Wanted regions).
- **Sites and claims (decided):** seven fixed sites (island and mainland); the MVP ships **two** (Stockton Island and the Siskiwit logging camp), and the starting hideout comes with a strongbox and storage. Passive production is in. Details in [09](09-hideouts-building-crafting.md).

### 4.9 Ship Upgrades & Customization
- Upgrades: hull, sails/rigging (speed), cannons, cargo hold, hidden compartments (smuggling), lanterns/dark-running gear, ice-strengthened bow (winter?).
- Visual customization: paint, figurehead, flags, nameboard, sail color. **Cosmetic only (decided):** repainting or renaming doesn't shed heat. Only replacing the ship breaks its record (see 06).
- **One ship, always yours (decided).** You can't steal other ships. Progression comes from upgrading or buying a bigger schooner (see §4.1 tiers). Buying a new hull trades in the old one (50% hull + 25% upgrades; [10](10-ship-upgrades-customization.md)).

### 4.10 Exploration & Secrets
- Islands with hidden content: caches, wrecks, sea caves, quarry ruins, fishing-camp mysteries, legends and lore, treasure maps.
- Real Superior lore as inspiration (shipwrecks, island history), plus invented secrets.
- Discovery: chart fog-of-war, journal clues, collectibles.
- **Placement (decided):** six hand-authored legends plus seeded caches and wrecks per run ([11](11-exploration-islands-secrets.md)).

### 4.11 Progression, Sandbox Goals & Failure
- **Open sandbox:** no fixed campaign. Optional goals and milestones (e.g., "first $10,000", "become the most wanted on Superior", "own 5 hideouts", "go fully legit").
- Optional Seavey-inspired **events/jobs** (not a linear story): a whiskey hijack, a fishing-company feud, poaching runs, a wrecking job, a cutter chase.
- **Failure (decided):**
  - Caught below the top Wanted level → **jail.** You lose your **current cargo** and **time** (days or weeks pass; seasons and prices move on). Ship, gold and hideout contents are kept. In the MVP every capture is held in **Bayfield's lockup**. Time served is fast-forwarded in a batch. Escape options:
    - **Pay bail** (cost scales with Wanted) to skip or shorten the sentence.
    - **Jailbreak:** a small escape scenario (stealth/timing). Success frees you but raises Wanted; failure adds time.
  - Caught at the **top Wanted level only → execution.** The run ends.
  - **Permadeath is always on:** death in combat, sinking, storms, ice, or execution ends the run. **Nothing carries over.**
  - Plan 12 defines the warning UX: players must always know when capture means death (a clear top-tier Wanted indicator per region).
- **Character creation (decided):** pick a **name**, **appearance** and **background**. The background grants starting perks. Draft backgrounds:
  - *Deckhand* (sailing speed/handling bonus)
  - *Fisherman* (better fish prices, knows the reefs)
  - *Lumberjack/Teamster* (cheaper building materials, carry more on foot)
  - *Saloon Keeper* (better bribes, the whiskey trick, rumor quality)
  - *Ex-Navy* (cannon accuracy, intimidation)
  - *Poacher/Trapper* (hunting, winter survival, stealth on islands)
  - Final list and perk balance in plan 12.

### 4.12 UI / UX
- Chart/map (critical with hybrid travel), logbook/journal, trade screens, inventory and hideout storage, a grid build-mode UI, Fame and Wanted indicators, HUD (compass, wind, hull, time/season).
- Flavor: period nautical charts and newspaper headlines that react to your exploits (and feed Fame).

### 4.13 Audio & Atmosphere
- Wind, waves, creaking rigging, foghorns, bells, ice groaning, dock ambience, shanties/period music.
- Dynamic music for stealth and chase states.
- **Sourcing (decided, per [15](15-audio.md)):** CC0 libraries first for SFX, ambience and shouts; AI generation fills the gaps; music is AI-generated arrangements of public-domain melodies. Every tool passes the open-source license gate.

### 4.14 Save / Persistence
- Local saves (IndexedDB). No backend planned.
- Must save: world state, season/date, economy, Fame/Wanted, ship, all hideout layouts and storage, discoveries.
- Permadeath is always on, so: **autosave only** (one save slot per run, written on key events), and the save is deleted on death. The format is versioned with save migrations, and players can export/import a run ([16](16-save-persistence.md)).

---

## 5. Art Direction & Assets

- Period-authentic ship silhouettes based on `references/` (schooner, early steam freighter, steel bulk freighter, sidewheel ferry), plus a revenue cutter, tug, and fishing boats.
- Moody Superior atmosphere: cold blue-gray water, fog, red sandstone cliffs, dark pine forests, lantern light, ice. Sepia/newsprint UI flavor.
- **Style (decided): stylized.** Clean, chunky shapes, a limited palette, painterly or toon-ish shading, exaggerated silhouettes. Stylized art is far more forgiving for a solo developer and for AI-generated assets than realism.
- **3D assets (decided, per [14](14-art-direction-asset-pipeline.md)): procedural and CC0 first; AI-generated assets fill the gaps.**
  - **Meshy** is the image-to-3D tool; **nano-banana** (Gemini) makes concepts, orthographic sheets and UI plates. Both are approved for this open-source project.
  - Sources: CC0 stylized asset packs (e.g., Kenney, Quaternius, Poly Pizza) for props, procedural/code-built geometry (water, terrain, masts, sails and rigging), procedural hulls for every ship (decided 2026-10-25), and Meshy only, optionally, for organic one-offs such as figureheads and curios.
  - Feed the reference photos into image-to-3D for ships.
  - Cleanup: scripted headless Blender (run locally, never in CI): decimation, consistent scale/pivots, texture size budgets, and glTF/GLB export.
  - Modular kits for docks districts and hideout grid pieces. Grid pieces need precise dimensions, so these may be easier modeled simply or procedurally than AI-generated.
- **The exact stylized look** is picked by a Phase 0 **style test** between **low-poly flat-shaded** and **toon/cel-shaded with outlines** (painterly was dropped). Details, the photochrom palette reference, and the **fully scripted asset pipeline** are in [14](14-art-direction-asset-pipeline.md).

---

## 6. Technical Approach

- **Stack (decided):** TypeScript + Vite + three.js. Desktop browsers.
- **Backend:** none; local saves only. Builds run **locally** for now. Static hosting (a DigitalOcean droplet, optional itch.io mirror) comes later, unlisted with optional basic auth until Beta ([17](17-testing-performance-release.md)).
- **Key technical risks** (each gets a spike/prototype):
  1. **Hybrid world:** coastal zone streaming plus a chart travel mode, and transitions between them. Floating origin to avoid precision jitter.
  2. **Water:** a performant, good-looking lake shader with waves driving ship motion, storm states and ice.
  3. **Arcade sailing:** a wind model that feels good and is cheap.
  4. **Weather and seasons:** a global state driving visuals, physics, AI traffic and the economy.
  5. **Docks district scenes:** an on-foot mode, separate scene loading, stealth AI (perception, patrols).
  6. **Grid building:** placement, snapping, instancing for performance, and a save format.
  7. **Simulation at scale:** NPC ships, patrols and the economy simulated off-screen cheaply.
  8. **AI asset pipeline:** quality, consistency and polygon budgets.
- **Architecture sketch (to detail in plan 01):** a game-mode state machine (Chart, Sailing, Docks, Build, Menus); simulation separate from rendering; data-driven definitions (ships, goods, ports, structures, events as JSON); a lightweight ECS or entity/system layer; an event bus for crimes, witnesses and heat.
- **Performance target:** 60 fps on the Medium preset on the developer's limited laptop, 30 fps floor on Low. Physics stays minimal. Mobile is out of scope. Details in [01](01-tech-architecture.md#5-performance-budgets-low-end-baseline-the-developers-limited-laptop).

---

## 7. Phased Roadmap

**Solo developer:** phases are sized to always end with something playable. Scope cuts are expected. **1.0 is western Lake Superior only** (decided 2026-11-24); other lakes are possible expansion packs after 1.0 (§7.1).

| Phase | Name | Goal | Key deliverables |
|---|---|---|---|
| 0 | **Foundations** | Tech set up, key plans written | Repo scaffold (TS/Vite/three.js), local build and CI, spikes **S1–S6** and prototypes **S7–S9** ([01 §11](01-tech-architecture.md)) |
| 1 | **Sailing Prototype** | "Sailing feels good" | Water shader, arcade wind sailing, schooner, camera, test bay |
| 2 | **Superior Slice** | The Apostle Islands feel real | Real coastline for the Apostles and Chequamegon Bay, Bayfield + Ashland, lighthouses, day/night, weather v1 |
| 3 | **Hybrid Travel** | Big-world feel | Chart travel mode, open-water encounters, Duluth/Superior/Two Harbors zones |
| 4 | **Trade & Economy** | The day loop works | Markets, cargo, gold, ship upgrades v1, save/load, the Stockton stash and the island smuggler. **Built as 0.4.0** ([05 §16–25](05-ports-economy-trading.md)) |
| 5 | **Law, Fame & Wanted** | Heat has teeth | Cutters, lighthouse detection, Fame/Wanted meters, jail, port law, newspapers v1, the sailing speed pass. **Built as 0.5.0** ([06 §14](06-fame-wanted-law-lighthouses.md)) |
| 6 | **Piracy & Combat** | At-sea crime | Freighter AI, cannons, boarding/surrender, sinking, fences, the law's answer to piracy, abandon ship, wrecks. **Built as 0.6.0** ([07 §14](07-combat-boarding-targets.md)) |
| 7 | **On Foot: Docks & Islands** | The night loop + island exploration | On-foot mode and the rowboat, the captain's body, one docks district (**Bayfield**, with the lockup for jail and jailbreaks), stealth AI, theft, the walkable saloon and back room, the whiskey trick, one fully walkable island (Stockton). **Built as 0.7.0** ([08 §20](08-docks-district-stealth.md)) |
| 8 | **Hideouts** | Base loop | Grid building and build mode, storage, crafting (four stations, the still's passive production), the slipway (repairs, crafted upgrades, a new T1 when shipless), laying low and pursuit ending at a hideout, two MVP hideouts (Stockton and Siskiwit Bay, the Lumberjack's start; seven sites by Beta), Ambitions. Tracked in [#136](https://github.com/jpchip/great-lakes-pirate/issues/136) ([09 §16](09-hideouts-building-crafting.md)) |
| 9 | **Seasons & Secrets** | Depth | Full season cycle (winter rules), island secrets, wrecking, the event system and letters, newspapers, permadeath polish. **Built as 0.9.0** ([11 §18](11-exploration-islands-secrets.md)) |
| 10 | **Polish & Release** | Ship it | Audio, UI polish, performance, First Week hints, an optional tutorial on the main menu ([13 §5.1](13-ui-ux.md)), playtests, player save export/import, the full release checklist ([17 §9](17-testing-performance-release.md)). Builds are 0.10.x release candidates, then **1.0**. (Was Phase 11; the old Phase 10, Expand the Lakes, moved after 1.0 on 2026-11-24.) |

### 7.1 After 1.0: expansion packs (not scheduled)

Decided 2026-11-24: other lakes are not part of 1.0. They're ideas for **expansion packs** after release, each its own update on top of 1.0 (versions 1.x), with its own research plan and zones built through the same pipeline ([03 §10](03-world-scale-chart-travel.md)). Nothing here is committed or ordered yet. Candidates:

- **Lake Michigan:** Seavey's home waters (Escanaba, Frankfort, Chicago, Milwaukee), and where the *Morrill* sails off to today ([06](06-fame-wanted-law-lighthouses.md)). Probably the first pack. Needs research plan R2.
- **The Soo Locks and Lake Huron:** the St. Marys River as a gated transition zone with heavy law presence, then Huron and the Straits of Mackinac.
- **Lakes Erie and Ontario:** the St. Clair/Detroit Rivers and the Welland Canal.
- **The rest of Superior:** the Keweenaw, Isle Royale, Marquette and the Canadian shore (Port Arthur/Fort William smuggling) already have hooks in [03 §10](03-world-scale-chart-travel.md) and [05](05-ports-economy-trading.md), and could be a pack of their own.

Until a pack exists, the "lower lakes" stay an off-chart sink and source for traffic at the east edge of the chart ([05](05-ports-economy-trading.md)).

### 7.2 After 1.0: deferred features (not scheduled)

Decided 2026-11-24, from the polish-phase audit against the plans: these were planned but aren't built, and they move after 1.0 rather than hold it up. Each can come in a 1.x update.

- **Harbor launches and bounty hunters** ([06 §5.2–5.3](06-fame-wanted-law-lighthouses.md)). At sea, the *Morrill* stays the law; ashore, constables, watchmen, marshals and the posse cover tiers 3–5.
- ~~**A tutorial.** 1.0 keeps the First Week hints only, which fits [12](12-sandbox-events-character-failure.md)'s "no forced tutorial". A guided opening can come later if playtests ask for one.~~ Back in 1.0 (2026-11-29): an optional tutorial on the main menu, apart from the run ([13 §5.1](13-ui-ux.md)). It's never forced, so 12's rule stands.
- **The other walkable districts** (Ashland, Washburn, Superior and Two Harbors, [08 §2.2](08-docks-district-stealth.md)). They stay port screens in 1.0; Bayfield and Duluth are the walkable towns.
- **Walking the lake bed in the diving suit** ([11 §6.2](11-exploration-islands-secrets.md)). Decided 2026-11-25: 1.0 dives from the deck ([11 §19](11-exploration-islands-secrets.md)); the on-foot dive can come later on top of it.

### MVP definition
Western Lake Superior (Apostles, Bayfield, Ashland, Duluth/Superior), arcade sailing with weather, hybrid travel, trading, Fame/Wanted with cutters and lighthouses, freighter piracy, one docks district (Bayfield, whose lockup holds all MVP prisoners), one fully walkable island, two hideouts with grid building, and the season from the May start **through freeze-up**, where MVP content ends ([04](04-water-weather-seasons.md)).

---

## 8. Scale — **Decided: Hybrid**

For reference, Lake Superior is ~350 mi long and ~160 mi wide, and the Apostle Islands span roughly 25 × 20 mi. Approach:
- **Coastal zones** are detailed and real-time, with geography compressed **C = 8** (decided) so that islands are minutes, not hours, apart while their relative positions stay recognizable.
- **Open water** is abstracted via chart travel with time compression and encounters (decided).
- **Decided:** C = 8 (geography only; ships, people and buildings stay 1:1) and R = 24 (time), a ~60-minute real day, four MVP zones, and hand-built 1:1 harbor set pieces ([03](03-world-scale-chart-travel.md)). Spike S7 confirmed the feel on 2026-10-24 ([03 §15](03-world-scale-chart-travel.md)).

---

## 9. Plan Index

| # | Plan | Status |
|---|---|---|
| 00 | Master plan (this doc) | Draft v0.6 |
| 01 | [Tech stack, architecture & project setup](01-tech-architecture.md) | Draft v0.5 |
| 02 | [Arcade sailing & ship handling](02-arcade-sailing.md) | Draft v0.3 |
| 03 | [World, hybrid scale, chart travel & streaming](03-world-scale-chart-travel.md) | Draft v0.3 |
| 04 | [Water, weather, seasons, day/night](04-water-weather-seasons.md) | Draft v0.3 |
| 05 | [Ports, economy & trading](05-ports-economy-trading.md) | Draft v0.3 |
| 06 | [Fame, Wanted, law enforcement & lighthouses](06-fame-wanted-law-lighthouses.md) | Draft v0.3 |
| 07 | [Combat, boarding & targets](07-combat-boarding-targets.md) | Draft v0.3 |
| 08 | [Docks district stealth](08-docks-district-stealth.md) | Draft v0.3 |
| 09 | [Hideouts, grid building & crafting](09-hideouts-building-crafting.md) | Draft v0.3 |
| 10 | [Ship upgrades & customization](10-ship-upgrades-customization.md) | Draft v0.3 |
| 11 | [Exploration, islands & secrets](11-exploration-islands-secrets.md) | Draft v0.3 |
| 12 | [Sandbox goals, events, character creation & failure](12-sandbox-events-character-failure.md) | Draft v0.3 |
| 13 | [UI/UX](13-ui-ux.md) | Draft v0.3 |
| 14 | [Art direction & AI asset pipeline](14-art-direction-asset-pipeline.md) | Draft v0.3 |
| 15 | [Audio](15-audio.md) | Draft v0.3 |
| 16 | [Save/persistence](16-save-persistence.md) | Draft v0.3 |
| 17 | [Testing, performance & release](17-testing-performance-release.md) | Draft v0.3 |
| R1 | [Research: western Lake Superior circa 1900](R1-western-superior-1900-research.md) (ports, lights, industries, ships, Ojibwe communities) | Draft v0.4 |
| R1a | [Western Superior gazetteer](R1a-western-superior-gazetteer.md) (port profiles, Wanted regions, distances, spring-1900 snapshot) | Draft v0.2 |

---

## 10. Open Questions

The big design questions are answered, and the 2026-10-22 gap review closed the Phase 0 blockers. The system plans hold the remaining detail. Open items:

- ❓ Ojibwe tribal sources and the cultural review before Beta ([R1 §5](R1-western-superior-1900-research.md), [17](17-testing-performance-release.md)).
- ❓ Remaining history checks in the [R1 backlog](R1-western-superior-1900-research.md#7-research-backlog-prioritized) (some lenses, storm-flag ports, life-saving station communication).
- The art style (A or B) and renderer are picked by spikes S4 and S1.

---

## 11. Next Steps

All planned documents are drafted and their open questions answered. Next:

1. **Phase 0: Foundations** ([01 §11](01-tech-architecture.md)):
   - Scaffold in the existing repo (Vite + TS + three.js, npm), licenses, folder structure, CI without WebGL or Blender. No hosting yet.
   - The core skeleton: loop, modes, events, RNG, coords, input, assets, save v1 plus a worker.
   - Spikes: **S1** renderer, **S2** water and buoyancy, **S3** geo pipeline, **S4** Meshy asset plus A/B style test (small scene), **S5** on-foot controller, **S6** save size (7 hideouts × 1,500 pieces).
   - Prototypes: **S7** scale-feel greybox, **S8** chart prototype, **S9** weather sim.
2. Append spike results to their plans; update decisions (renderer, art style A/B, tuning values).
3. **Phase 1: Sailing prototype** ([02 §14](02-arcade-sailing.md)).
4. Ongoing: R1 research backlog (remaining lenses, distances on a NOAA chart, Ojibwe tribal sources, wreck database pass, island histories).

---

## Decisions Log

| Date | Decision |
|---|---|
| 2026-10-20 | Player is an original pirate loosely inspired by Dan Seavey, not Seavey himself. |
| 2026-10-20 | Open sandbox structure; no linear campaign. |
| 2026-10-20 | Hybrid world scale: detailed coastlines, abstracted open water. |
| 2026-10-20 | Start region/MVP: western Lake Superior (Apostle Islands, Duluth, Ashland, etc.). |
| 2026-10-20 | Arcade sailing; the weather system impacts sailing. |
| 2026-10-20 | Port stealth uses compact "docks district" scenes, not full towns. |
| 2026-10-20 | No crew system. (Reversed 2026-12-20: an optional hired crew from the T2, see below.) |
| 2026-10-20 | Violence is optional (killing/sinking allowed) and greatly increases heat. |
| 2026-10-20 | Fame and Wanted are separate meters. |
| 2026-10-20 | A legit trading-only path is supported but harder. |
| 2026-10-20 | ~~Permadeath is possible~~ (superseded: always on, see below); jail when caught at low Wanted. |
| 2026-10-20 | Seasons change; technology does not advance (fixed era, ~~~1895–1905~~ superseded: 1900). |
| 2026-10-20 | Multiple hideouts allowed, primarily for storage. |
| 2026-10-20 | Grid-based building. |
| 2026-10-20 | The law cannot raid hideouts. |
| 2026-10-20 | Stack: TypeScript + Vite + three.js, desktop browsers. |
| 2026-10-20 | ~~3D assets are AI-generated.~~ Superseded 2026-10-22: procedural/CC0 first, AI fills gaps. |
| 2026-10-20 | Solo developer. |
| 2026-10-20 | Start truly solo on a small schooner; larger ships bring an unmanaged invisible crew. |
| 2026-10-20 | Open-water crossings use chart travel with encounters. |
| 2026-10-20 | Winter: risky sailing plus winter activities (poaching, ice-road smuggling, building); skipping is optional. |
| 2026-10-20 | Stylized art style. |
| 2026-10-20 | Permadeath always on; execution when caught at high Wanted; nothing carries over. |
| 2026-10-20 | Jail costs current cargo and time. |
| 2026-10-20 | Hideout storage is separate per hideout. |
| 2026-10-20 | Wanted level is tracked per region. |
| 2026-10-20 | Always the player's own ship; other ships can be looted but not taken. |
| 2026-10-20 | ~~Game starts in 1890~~ (superseded 2026-10-21: 1900). |
| 2026-10-20 | Dan Seavey does not appear in the game. |
| 2026-10-20 | ~~No AI 3D tool yet~~ (superseded 2026-10-22: Meshy). |
| 2026-10-21 | Islands are fully walkable; the mainland is not (docks districts only). |
| 2026-10-21 | Boarding is an intimidate-or-fight check driven by crew size; solo players can only loot ships that already surrendered. |
| 2026-12-20 | A hired crew is optional from the T2: green, seasoned or veteran, paid wages and provisions, who leave if unpaid or unfed; the benefits are small enough to skip. Replaces the invisible crew ([05 §28](05-ports-economy-trading.md)). |
| 2026-12-23 | Crew are hired one hand at a time from small saloon pools (2 to 4 a port, refreshed every 7 game days), each green, seasoned or veteran, with an optional perk and xp to level up; quality is the mean over berths ([05 §28.5](05-ports-economy-trading.md)). |
| 2026-10-21 | Weapons: broadside cannons, a swivel gun, rifles/pistols; vary by ship type and are upgradable. |
| 2026-10-21 | Execution only at the top Wanted level. |
| 2026-10-21 | Jailbreak and bail are both options. |
| 2026-10-21 | Fame fades over time. |
| 2026-10-21 | Character creation: name, appearance and a background with starting perks. |
| 2026-10-21 | Ojibwe communities included, portrayed respectfully. |
| 2026-10-21 | Start year moved to 1900 (supersedes 1890) to include more lighthouses. |
| 2026-10-21 | Mouse and keyboard only. |
| 2026-12-04 | Gamepad support added (supersedes the row above): pad codes feed the same action map; phase 1 covers helm and walking. |
| 2026-10-21 | ~~Audio is AI-generated.~~ Superseded 2026-10-22: CC0 first, AI fills gaps (plan 15). |
| 2026-10-21 | Art style is stylized; the specific look will be picked via a Phase 0 style test. |
| 2026-10-21 | Companies the player can attack are fictionalized; neutral landmarks keep real names; a few real ships appear as Easter eggs. |
| 2026-10-21 | Ojibwe communities are trading partners only; no crimes against them are possible. |
| 2026-10-21 | Duluth and Superior are separate Wanted regions. |
| 2026-10-21 | Law patrols stay historically sparse: one roaming revenue cutter (*Morrill*), with only a small escalation at top Wanted. Most danger comes from watchers and local law. |
| 2026-10-21 | Open source (public GitHub repo), not sold; large files in git via LFS. |
| 2026-10-21 | Hosting on a DigitalOcean droplet (static site, deployed by GitHub Actions), with an optional itch.io mirror. GitHub Pages is not used. *Deferred 2026-10-22: local builds only for now.* |
| 2026-10-21 | Limited dev hardware is the performance baseline; physics kept minimal; quality presets from Phase 1. |
| 2026-10-21 | MIT license for code (CC BY 4.0 for original assets). Baseline machine: Ryzen 7 7730U, integrated Radeon, 28 GB RAM, Linux. |
| 2026-10-21 | World scale: geography compressed 8×, ~60-minute real day while sailing, slower clock on foot, freighters shrunk slightly, no chart escape while detected, lookout setting for encounters (see 03). |
| 2026-10-21 | Sailing: abandon ship by rowboat (survival check, or death); play continues shipless; auto-trim with optional manual trim; sweeps in calm; islands block wind (lee shelter is a core feature). See 02. |
| 2026-10-21 | Environment: 1 game day = 1 calendar week; start the week of May 7, 1900; walkable ice; port storm flags; Mataafa storm and aurora Easter eggs (see 04). |
| 2026-10-21 | Economy: separate legit Standing; cash on hand at risk; contract cargo theft once per company; no bank; companies never arm up (see 05). |
| 2026-10-21 | Law: six Wanted tiers; serious crimes spread heat; no inspections at tier 0; no ship disguise (only replacing the ship); one jailbreak before execution (see 06). |
| 2026-10-21 | Combat: aim freezes steering on T1; small shown death chance in boarding fights; boiler explosions; passenger steamers targetable; copycat rivals emerge with Fame, max 2–3 (see 07). |
| 2026-10-21 | Docks: districts walkable by day; third-person camera; knife and pistol on foot; swimming; hold-to-pick locks; no watchdogs (see 08). |
| 2026-10-21 | Hideouts: completely safe (no raids); materials buy/steal/salvage only; passive production; shipbuilding at a slipway only when shipless; seven fixed sites; construction takes game time (see 09). |
| 2026-10-21 | Ships: hull variant per tier (MVP+); trade-in 50% hull + 25% upgrades; slipway builds T1 only; dark-tanned sails as a stealth upgrade; prices T1 ~$500 / T2 ~$1,600 / T3 ~$4,200 (see 10). |
| 2026-10-21 | Exploration: deer poaching and trapping; bear and wolf hazards on islands; purchasable diving suit unlocks deep-wreck salvage; cold exposure can kill; 6 legends plus seeded caches (see 11). |
| 2026-10-21 | Sandbox: newspaper nicknames; Retire and Turn Lawman endings; poker night; each background has its own starting hideout and port; Hall of Captains (records only) (see 12). |
| 2026-10-21 | UI: period typography; minimal HUD default; no minimap; auto-written period-voice logbook; damage numbers off by default (optional) (see 13). |
| 2026-10-21 | Art: photochrom palette reference; AI image gen (nano-banana) approved; public-domain engravings for UI; fully scripted asset pipeline; style test narrowed to low-poly flat vs. toon with outlines (see 14). |
| 2026-10-22 | Audio: period folk score with traditional Great Lakes song motifs; no spoken dialogue (shouts and whistles only); instrumental saloon music; CC0 libraries first, AI for gaps (see 15). |
| 2026-10-22 | Saves: danger snapshot (no reload escapes); player export/import labeled "Transferred"; Abandon run recorded in the Hall; autosave ~2 min while safe (see 16). |
| 2026-10-22 | Release: external testers from MVP; no network telemetry (opt-in local stats for bug bundles); private until Beta; Ojibwe cultural review budgeted; save migrations only (see 17). |
| 2026-10-22 | Phase 0 = spikes S1–S6 plus prototypes S7–S9; builds run locally, no hosting or tagged deploys yet (01, 17). |
| 2026-10-22 | Scale: R = 24 and C = 8 confirmed; SI units in the sim, knots only in authored data (01, 02, 03). |
| 2026-10-22 | Tooling: npm, miniplex, idb, Caddy; reference PNGs stay plain git files; Blender and GDAL run locally only; CI runs no WebGL and no screenshot diffs (01, 17). |
| 2026-10-22 | Assets: procedural/CC0 first, AI fills gaps; Meshy for image-to-3D; nano-banana approved for shipped outputs; shrunk S4 scene; static sails (02, 14). |
| 2026-10-22 | MVP: Bayfield is the only district and its lockup holds all prisoners; one walkable island (22 by Beta); two hideouts (Stockton, Siskiwit camp); content ends at freeze-up (04, 08, 09, 11, 12). |
| 2026-10-22 | Mainland hideout sites get on-foot build pads; reaching a hideout ends pursuit; no watchdogs; no disguise items; rifles usable on foot; T3 has one swivel plus a broadside (06, 07, 08, 09, 10). |
| 2026-10-22 | Seven Wanted regions (Apostles split; Ashland on its own); Respectable Captain Fame track included (06, R1a). |
| 2026-10-22 | Time skips batch fast-forward; the shipyard auto-sells cargo; harbor tugs tow T3; player export/import ships (01, 05, 10, 16). |
| 2026-10-22 | Versions: 0.8 = MVP/Alpha, 0.9 = Beta, 1.0 after ~~Phase 11~~ the polish phase (now Phase 10, see 2026-11-24) (17). |
| 2026-10-23 | ~~Phase 10 (expand the lakes) comes before Phase 11 (polish); expansions ship before 1.0 as 0.10.x (17).~~ Superseded 2026-11-24. |
| 2026-10-22 | Booth Fisheries is fictionalized as Hollister Fish & Packing everywhere, including the README. |
| 2026-10-24 | Spike S7: C = 8, R = 24, R_foot = 6 and freighter display scale 0.85 confirmed by playtest (03 §15). |
| 2026-10-25 | Ships are built by a procedural hull generator; Meshy is optional, for organic one-offs only (14 §5). |
| 2026-10-25 | Spike S4: art style B (toon with per-object ink outlines) picked; costs nothing measurable on the baseline laptop (14 §3.4). |
| 2026-11-16 | Ambitions come in Phase 8; the event system and letters wait for Phase 9 (09 §16.6, 12 §11). |
| 2026-11-24 | **1.0 is western Lake Superior only.** The other lakes leave the 1.0 scope and become possible expansion packs after release (§7.1). Polish & Release is renumbered from Phase 11 to Phase 10 (0.10.x release candidates, then 1.0) (17). |
| 2026-11-24 | Harbor launches, bounty hunters, ~~a tutorial~~ and the Ashland, Washburn, Superior and Two Harbors districts move after 1.0 (§7.2). The T3 hull, ship paint, name and flag, the diving suit and deep wrecks, the audio odds and ends and squall gusts with the chart barometer stay in 1.0. |
| 2026-11-29 | The tutorial comes back into 1.0 as an optional set of lessons on the main menu, each in a world of its own that's never saved, round Hermit Island ([13 §5.1](13-ui-ux.md)). |

---

## Changelog
- v0.16: Crew are recruited one hand at a time, with perks (05 §28.5; 2026-12-23).
- v0.15: The tutorial is back in 1.0 as optional main-menu lessons ([13 §5.1](13-ui-ux.md)); §7.2 and Phase 10's row say so (2026-11-29).
- v0.14: New §7.2 lists the planned features deferred past 1.0 (harbor launches, bounty hunters, a tutorial, four walkable districts); Phase 10's row drops the tutorial (2026-11-24).
- v0.13: 1.0 is western Lake Superior only (2026-11-24). Expand the Lakes leaves the roadmap; Polish & Release becomes Phase 10; new §7.1 lists the expansion-pack ideas for after 1.0; §1 and §2 say Lake Superior.
- v0.12: Phase 9's roadmap row is marked built as 0.9.0 (11 §18.25).
- v0.11: Phase 8's roadmap row gains Siskiwit Bay, crafting, the slipway, laying low and Ambitions (09 §16) and links its tracking issue; Phase 9's row keeps the event system and letters, as 12 §11 now does.
- v0.10: Phase 7's roadmap row gains the rowboat, the captain's body, the walkable back room and the whiskey trick (08 §20) and is marked built as 0.7.0.
- v0.9: Phase 6's roadmap row gains the law's answer, abandon ship and wrecks (07 §14) and is marked built as 0.6.0.
- v0.8: Phase 5's roadmap row gains port law, newspapers v1 and the speed pass (06 §14) and is marked built as 0.5.0.
- v0.7: Phase 4's roadmap row gains the Stockton stash and the island smuggler (05 §16) and is marked built as 0.4.0.
- v0.6: Applied the 2026-10-22 Phase 0 gap review: §4 TBDs replaced with decisions from the system plans, Booth fictionalized, audio and asset sourcing aligned to 15 and 14, Phase 0 row matches 01, MVP definition tightened, C = 8 and R = 24 decided, plan index statuses refreshed, §10 and §11 rewritten, superseded decisions marked.
- v0.5: All plans 01–17 drafted with decisions recorded (see the Decisions Log); next steps updated to Phase 0.
- v0.4: Third round of decisions: walkable islands, check-based boarding tied to crew, weapons, jail/bail/jailbreak, Fame decay, character creation with backgrounds, Ojibwe communities, start year 1900, mouse and keyboard only, AI audio, style test plan.
- v0.3: Second round of decisions: crew model, chart travel, winter, stylized art, failure rules, per-hideout storage, regional Wanted, own-ship-only, 1890 start, no Seavey cameo, asset-sourcing approach.
- v0.2: Incorporated the first round of decisions: Lake Superior start, hybrid scale, arcade sailing, Fame/Wanted split, hideouts, failure rules, tech stack, solo dev. Reworked the roadmap and MVP.
- v0.1: Initial draft from the concept discussion and a review of `references/`.
