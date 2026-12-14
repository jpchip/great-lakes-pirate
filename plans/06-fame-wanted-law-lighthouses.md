# 06 — Fame, Wanted, Law Enforcement & Lighthouses

Status: DRAFT v1.3 (decisions made; gap review applied; Phase 5 built, pieces A–H, and checked in the container for 0.5.0; the watch on foot and the jailbreak built in 0.7.0)
Parent: [00-master-plan.md](00-master-plan.md)
Inputs: master plan decisions (separate Fame/Wanted, regional Wanted, execution only at the top tier, jail/bail/jailbreak, Fame fades, sparse patrols), [R1 §2.1–2.2](R1-western-superior-1900-research.md) (lights, the *Morrill*), [R1a](R1a-western-superior-gazetteer.md) (regions), [02](02-arcade-sailing.md) (dark running, shallows), [03](03-world-scale-chart-travel.md) (no chart escape), [04](04-water-weather-seasons.md) (visibility, moon, storms), [05](05-ports-economy-trading.md) (hot goods, grudges, Standing)
Feeds: 07 (lethality, surrender), 08 (docks guards, perception), 11 (lighthouse raids), 12 (capture, jail, execution, newspapers), 13 (HUD indicators)

## Purpose

Define how the world notices and responds to the player:
- crimes, witnesses and reports
- per-region Wanted
- global Fame (and its link to Standing)
- law-enforcement actors (the one roaming cutter, local police, marshals)
- lighthouses as watchers and wrecking targets
- the shared detection model
- the capture flow

---

## 1. Goals

1. **Heat is earned through witnesses.** Unseen crimes stay unseen. Most of the game is about not being seen or not being identified.
2. **Readable consequences.** The player always knows their Wanted tier per region, when a report is in progress, and when capture means death.
3. **Escapable but sticky.** Heat decays, can be bribed down or outrun to another region, but notorious acts linger.
4. **Fame is the reward and the risk.** It opens doors and makes people recognize you.
5. **Sparse law, many eyes.** One cutter (historically accurate), but lighthouse keepers, surfmen, guards, crews and townsfolk all watch.

---

## 2. Crimes, Witnesses & Reports

### 2.1 Crime pipeline
```
Crime committed ──► Witnessed? ──no──► (nothing, unless evidence is found later, e.g., a wreck investigation)
                        │yes
                        ▼
                 Identified? (who/what was seen: nobody · a schooner · YOUR schooner · YOU)
                        │
                        ▼
                 Report travels to authority (delay depends on witness & distance)
                        │   ◄── player can intervene: catch/intimidate/bribe the witness,
                        │       or prevent arrival (lethal options = new, worse crime)
                        ▼
                 Region Wanted += heat × identification factor; ship/person profile updated
```

### 2.2 Crime severity (heat points, draft)
| Crime | Base heat | Notes |
|---|---|---|
| Trespass / suspicious behavior (caught sneaking) | 5 | Docks at night |
| Petty theft (a crate, a till) | 10 | |
| Warehouse burglary / cargo theft from a moored ship | 25 | |
| Selling hot goods (detected) | 15 | [05 §6](05-ports-economy-trading.md) |
| Smuggling (caught with contraband) | 20 | Plus confiscation |
| Stealing contract cargo | 40 | Always traced to you |
| Assault (non-lethal: knocking out a guard, tying up a keeper) | 30 | |
| Piracy: forcing a surrender and looting at sea | 50 | |
| Dousing a lighthouse / placing false lights | 40 | Plus consequences if a wreck results |
| **Sinking a ship** (crew survived) | 90 | |
| **Killing** (each death, including deaths caused by a wreck) | 150 | Murder; with multiple deaths, heat compounds |
| Attacking a revenue cutter or law officer | 200 | Instant high tier |
| Jailbreak | 60 | |

### 2.3 Identification
| Level | Meaning | Factor |
|---|---|---|
| Unknown | "Someone" did it | 0.25 (raises regional alertness only) |
| A schooner | Vague vessel description | 0.5 |
| **Your ship** | Matches your ship's **profile** (silhouette, paint, sails, name) | 1.0 → it goes on the ship's record |
| **You** | Face, name or known identity | 1.0 → it goes on your personal record |

- Identification depends on observation quality: distance, light, fog, spyglass, how long you were seen.
- **Ship profile (decided: no disguise).** The law tracks your ship's appearance and name. **Repainting, renaming and swapping sails don't shed heat.** Cosmetic customization is cosmetic only. Heat tied to your ship stays until it decays, is bribed down, or you serve time. The only way to "lose" an old ship profile is to genuinely **replace the ship** (buy a new hull, or lose the old one). Reports about the old ship then no longer match, but the personal record stays.
- **Personal identity** grows with Fame (people recognize a famous pirate on sight in ports). **No disguise items (decided 2026-10-22):** on-foot recognition depends on Fame, light, distance and how long you're seen.

### 2.4 Report delay (the intervention window)
| Witness | Report method | Delay (game time) |
|---|---|---|
| Docks guard / watchman | Runs or whistles for police | Seconds to minutes (immediate if a constable is nearby) |
| Townsperson | Tells the police | ~30–60 min |
| Islander (fisherman, farmer, villager) | Rows or sails to town, as fast as word leaves his island | 0.5–1.5 h (fast), 2–5 h (medium), or at dawn and 1–3 h after (slow) |
| Lighthouse keeper | Signal lamp or flag if it's visible from town; otherwise rows to town at dawn | ~1–8 h (by distance; R1 light data) |
| Freighter / ship crew | Reports on arrival at its next port | Hours to days (voyage time) |
| Life-Saving surfmen | Telephone from the Duluth station (✅ the station on Minnesota Point was built in 1894 and manned in 1895; the telephone is a game assumption ❓) | ~15–30 min |
| Rescued or released crew | On reaching shore | Varies |

The HUD shows a **"report in progress" indicator** (an eye icon with a timer) when a known witness is carrying a report, which gives the player a chance to react. Silencing witnesses lethally is a far worse crime if discovered.

---

## 3. Wanted (per region)

### 3.1 Regions
From [R1a](R1a-western-superior-gazetteer.md), with the Apostles region split in two and Ashland on its own (decided 2026-10-22). **Seven regions:** **Duluth**, **Superior**, **North Shore**, **South Shore West**, **Apostle Islands** (the islands, including La Pointe on Madeline Island), **Chequamegon Bay** (Bayfield, Washburn and the bay's western shore) and **Ashland** (Ashland and the head of the bay). Red Cliff and Bad River are trade-only zones (no crime possible, so no Wanted there).

### 3.2 Tiers
| Tier | Name | Heat range (draft) | World response |
|---|---|---|---|
| 0 | Clean | 0–19 | Normal |
| 1 | Suspicious | 20–59 | Guards are more alert at night; **the cutter and harbor launches may now inspect your cargo** (never at tier 0) |
| 2 | Wanted | 60–149 | Constables look for you in port; your ship is checked when docking; posters go up |
| 3 | Hunted | 150–299 | The cutter prioritizes this region; harbor launches patrol; fences get nervous; bounty posted |
| 4 | Notorious | 300–499 | Marshals and bounty hunters search docks and islands; news spreads to neighboring regions |
| **5** | **Most Wanted** | 500+ | Shoot-on-sight posses, an extra temporary vessel joins the hunt, **capture = execution** |

- **Tier 5 warning UX:** a distinctive skull or noose icon on the regional indicator and the chart, a one-time full-screen newspaper ("WANTED: DEAD OR ALIVE"), and a confirmation prompt before entering a tier-5 region's harbor.

### 3.3 Decay & reduction
- **Passive decay** per game hour, faster when you're **absent** from the region and not committing crimes. Higher tiers decay more slowly. Tier 4+ won't drop below tier 3 by decay alone (it needs a reduction action).
- **Bribes:** pay a constable or harbor master (in that region's port) to reduce heat by a chunk. The cost scales with heat. Not possible at tier 5 (too notorious). A *Saloon Keeper* perk lowers costs.
- **Fines:** at tier 1–2, pay a fine at the police station to clear it (legal-ish, no jail).
- **Lay low:** sleeping at a hideout located **in that region** accelerates decay.
- **Replacing the ship:** a genuinely new hull no longer matches old ship reports (no cosmetic disguise; see §2.3).
- **Witness intervention** (before the report lands).

### 3.4 Spread (news travels)
- **Decided:** crimes of severity ≥ "sinking a ship" generate **news** that spreads a fraction (~30%) of that heat to **neighboring regions** after a delay (newspapers, telegraph). The fraction is higher at higher Fame.
- So mass violence can't be contained to one region, but petty crime stays local. That makes fleeing to another region an effective escape for small crimes, as designed.

---

## 4. Fame (global)

### 4.1 Meter & tiers
| Tier | Name | Fame |
|---|---|---|
| 0 | Unknown | 0–49 |
| 1 | Rumored | 50–149 |
| 2 | Known | 150–349 |
| 3 | Infamous | 350–699 |
| 4 | Legendary | 700+ |

- **Gains:** notable deeds, scaled by audacity and newspaper coverage: big hauls, escaping the cutter, wrecking, rival pirate defeats, record voyages, daring heists. Yellow journalism **exaggerates**: a headline gives a Fame bonus (and ~10% extra heat in that region).
- **Decay (decided):** Fame fades slowly when you do nothing notable (e.g., −2% per game day after a grace period). Legends fade more slowly.

### 4.2 Effects
| Benefit | Cost |
|---|---|
| Fences unlock and pay better ([05 §6.2](05-ports-economy-trading.md)) | **Recognition:** people in ports recognize you (personal identification) |
| Ships surrender faster (intimidation, plan 07) | Bounty hunters seek you out at high Fame plus high Wanted |
| Better rumors; smugglers and special jobs offered | Companies take notice (grudge builds faster) |
| **Copycat rival pirates** appear as your Fame grows (max 2–3 active; [07 §8.1](07-combat-boarding-targets.md)) | The cutter's commander takes it personally (it prioritizes you) |

### 4.3 Standing (legit reputation)
Defined in [05 §5.2](05-ports-economy-trading.md): per port and company. Crimes **identified to you** lower Standing with the victims and in that port. A legit player builds Standing, not Fame. **Respectable Captain (decided 2026-10-22):** newspaper stories about honest feats (rescues, record runs, "first boat in" after ice-out) give a small Fame gain, so a legit captain can reach Fame tier 1–2 without crime.

---

## 5. Law Enforcement Actors

### 5.1 The revenue cutter *Morrill* (the one real threat at sea)
- **Always exists** abstractly ([01 §3.4](01-tech-architecture.md)) with a schedule across Lakes Michigan and Superior (Michigan is off-map in the MVP, so it simply "leaves" via the east chart edge for weeks at a time).
- **Presence weighting:** it spends more time in regions with high Wanted (tier 3+ in a region strongly attracts it) and coals at Duluth periodically (a known rumor pattern). It goes to **winter quarters** when ice closes the lake ([04 §4.3](04-water-weather-seasons.md)).
- **When present in a zone:** patrols the lanes, **inspects** vessels (pulls alongside and checks cargo for hot goods and contraband; hidden compartments help), pursues known ships. **Decided: it never inspects the player at Wanted tier 0** in that region. A clean captain sails unbothered.
- **Capabilities:** steam (fast in calms, wind-independent), armed (a bow gun), deep draft (**can't follow into shallows**), seeks **shelter in gales** (storms are windows of opportunity).
- **Pursuit behavior:** hail, then warning shot, then disabling fire (rigging and hull). It never sinks you deliberately unless you've fired on it. It demands surrender. Surrendering means capture (§7).
- **Escalation at tier 5:** a **temporary second vessel** (a chartered tug with armed deputies) joins in that region for a few weeks.

### 5.2 Harbor & port law
- **Constables / city police:** present in docks districts (plan 08 guards) and town waterfronts. Numbers by port size and tier.
- **Harbor launches:** small steam launches in **Duluth, Superior and Ashland** harbors only. Short range (inside harbor set pieces), fast, inspect and chase within the harbor.
- **Jail / police station** in Duluth, Superior and Ashland. Smaller ports have a constable with a lockup (prisoners are transferred).

### 5.3 Marshals & bounty hunters (tier 4+)
- **US Marshal posse / county sheriff:** on-foot searchers in docks districts and **islands** (they can land on islands to search hideout areas, but **can't raid hideouts**, per the decision; hideouts remain safe zones).
- **Bounty hunters:** independent armed men who appear at tier 4+ and high Fame, sometimes in a hired boat. They're beatable, but killing them adds heat.
- **After 1.0 (decided 2026-11-24, [00 §7.2](00-master-plan.md)):** harbor launches (§5.2) and bounty hunters aren't in 1.0. The *Morrill* is the law at sea, and the watch, marshals and posse cover the shore.

### 5.4 Hideouts end pursuit (decided 2026-10-22)
- Reaching your hideout's boundary **ends any pursuit**: the cutter, harbor launches, constables, marshals and bounty hunters break off, and the chart lock lifts ([09 §3](09-hideouts-building-crafting.md)).
- The cost is being seen: pursuers who watch you reach it mark the hideout as **spotted** ([09 §8](09-hideouts-building-crafting.md)), so rumors name the place and the cutter patrols nearby more.

### 5.5 Watchers (non-combatant eyes)
- **Lighthouse keepers** (§6), **Life-Saving surfmen** (Duluth station: witnesses, and they rescue wreck survivors, who then testify), **ship crews** (freighters, tugs, fishing boats), **townsfolk** at day.

---

## 6. Lighthouses

### 6.1 As detection nodes
Each lighthouse (from [R1 §2.1](R1-western-superior-1900-research.md)) has:

| Property | Source / meaning |
|---|---|
| **Light tier** | Strong (3rd/3½-order), medium (4th), weak (5th / temporary) → lit radius at night |
| **Characteristic** | Fixed (a constant glow over its radius) vs. flashing/revolving (a sweeping beam; a direct hit = instant spot within range). From [R1 §2.1](R1-western-superior-1900-research.md): ✅ Raspberry and Outer Island flash white every 90 s, Sand Island is fixed white, Devils Island shows a temporary fixed red; ❓ for the rest |
| **Keeper(s)** | 1–3; a watch schedule (vigilance varies by hour; a keeper might doze before dawn) |
| **Reporting speed** | Signal visible from town = fast; remote = rows at dawn ([2.4](#24-report-delay-the-intervention-window)) |
| **Fog signal** | Horn or bell in fog (audio nav aid; [04 §10](04-water-weather-seasons.md)) |

- **Built (Phase 2 piece F, [14 §18](14-art-direction-asset-pipeline.md)):** `data/lighthouses.json` holds the seven Apostles lights with the tier, characteristic, keepers and reporting speed above, and `src/sim/lighthouses.ts` has the fixed and flashing lights, tier ranges (strong 6 km, medium 4.5 km, weak 3 km in the zone) and the lamp schedule. They are visual only until Phase 5 adds keepers and detection.
- **Keepers watch (Phase 5 piece B):** all ten kept, lit stations in `lighthouses.json` (seven in the Apostles, the two Twin Ports pierheads, Two Harbors) are observers from their galleries, with the vigilance and dozing of §7.1's notes; the dark Minnesota Point tower has no keeper.
- At **day**, a keeper is a normal observer with a high vantage point (long sight range in clear weather).
- **Vigilance scales with regional Wanted:** at tier 3+ keepers watch more and signal faster.
- **Devils Island in 1900** has a weak temporary light ([R1a snapshot](R1a-western-superior-gazetteer.md)), a historical blind spot.

### 6.2 As targets (raids & wrecking)
- **Raid:** land on foot and steal kerosene, supplies or the keeper's valuables. Options: sneak (no witness), tie up the keeper (assault, non-lethal, a witness later), bribe (a keeper with a weak loyalty trait), or kill (murder).
- **Douse the light:** extinguish the lamp (requires reaching the lantern room). The keeper relights after a delay if free. A dark light changes how NPC ships navigate (they slow down, or misjudge the channel in bad weather).
- **False lights (moon cussing):** a crafted **false-light rig** placed on a headland or shoal edge mimics a light, and **NPC ships navigate by lights** (their route-following uses known light positions as references). A misplaced light in darkness, fog or storm leads them onto shoals, where they **ground or wreck**, ready for salvage.
- **Consequences:**
  - The crime is only known if witnessed (keeper, crew survivors).
  - Deaths in the wreck count as killings.
  - **Pattern detection:** several suspicious wrecks near the same light within a few weeks triggers an **investigation**: region heat increases and the cutter is assigned there, even without witnesses.
- **As built (Phase 9 piece I, 2026-11-19):** `data/wrecking.json` holds the rules and four marks on the real Apostles terrain, each beside a lane and the light its captains steer by, with a shoal 2 to 4 m deep between: Sand Island shoal, Raspberry reef, Gull Island shoal (by Michigan Island's light) and Chequamegon Point. The rig is a crafted store (`store.false_light`, made at the workbench, two aboard at most, never sold at a chandlery; an old save's `item.false_light` in a hideout becomes it). Within 70 zone meters of a mark's rig spot, from the deck or the boat, F hangs it after dark: it burns ten game hours or till dawn. `src/sim/wrecking.ts` steps over the world's ten-minute ticks and judges each ship passing within 2.5 nm of the shoal once per rig, with a seeded roll: the false light's 60% (a doused real light's 30%, both at once ×1.25), times the dark (nothing until the sun is 6° down; a full moon high in a clear sky ×0.3), the weather (×0.3 on a clear quiet night, ×0.65 in a fresh breeze, 1 in a gale or in fog under 2.5 km) and her captain (×0.5 to ×1.5, seeded per ship), times the shoal's danger. A doused light alone fools nobody unless the weather's factor is 0.6 or worse. A fooled ship strands, or in a strong wind breaks up (60% at a gale). Stranded, she lies on the shoal two game days, struck and boardable with her timetable's cargo, then her owners' tug pulls her off and she's three days off her timetable; broken, she's a wreck in the record (`wrecked`) and gone two months. Her drowned (up to 15% stranded, 25 to 70% broken) count as killings. Witnesses are the mark's keeper (50% if he's on watch within 4 nm, less in fog) and any of her crew who came ashore alive, both for a false light only; with any, `crime.false_light` (heat 40) is committed, and `crime.killing` for the drowned; with none, the papers print an unexplained wreck. Three strandings near one light within four game days open an investigation, witnesses or not: 35 heat in the light's region and the cutter's sorties drawn there for three days, with a story. The moon-cussing night event (a moon under 25% lit and a ship due past a mark within 30 hours) is a saloon rumor naming the ship and the mark; the Moon-Cusser Ambition is met by the first ship fooled. The chart shows the marks while a rig's aboard or burning, and the stranded ships as wrecks. `__glpWrecking` gives rigs, sails to a mark, strands a ship and steps the night. The Moon-Cusser nickname waits for piece B.
- **A lone keeper, and the log (2026-11-19):** with the stations down to one keeper, killing him leaves nobody to tell it. `noteLoneDeath` marks the station `unfound`; he's found 7 to 14 days on (seeded), when `crime.killing` is committed with the lighthouse tender as a crew witness, reporting at a crew's pace. What ties it to you is the keepers' log (`logged` on the station): every sighting of your ship by that light's keeper at sea, and you as a visitor by day (talking with him logs you by name). An entry within two days before the death names you at its identification (a schooner, your ship, or you), unless you took the logbook after it was written; otherwise it's a killing by persons unknown. Reading the logbook yourself shows your own entry. `__glpStation.pass(days)` jumps the clock and runs the finding.

---

## 7. Detection Model (shared with stealth)

One perception module serves keepers, guards, crews, the cutter lookout and marshals.

### 7.1 Ship detection (at sea)
`detectability = baseVisibility(ship tier) × lanternFactor (lit / dark running) × lightLevel (day / moonlight by phase / dark) × weatherVisibility (fog, rain, snow) × silhouette (against bright sky or a lighthouse beam vs. against a dark shore) × sailFactor (sails up are more visible)`

- Each observer has a sight range (with or without a spyglass, from a vantage point) and accumulates a **detection meter**. Then come **spotted** (a vessel is there) and **identified** (profile match, which needs closer range, better light or longer observation).
- The cutter or another hostile that has spotted you **locks chart travel** ([03 §5.4](03-world-scale-chart-travel.md)) until line of sight is broken (islands, fog, distance, night plus dark running).
- **Built (Phase 5 piece B, 2026-11-04):** `src/sim/law/perception.ts` works the product as ranges in zone meters. The hull is made out to `ambient sight × tier × sails × silhouette × vantage × glass`, capped by fog and thinned by rain: 5 km by day, 300 m on a moonless night, about 2 km under a full moon, ×0.55 furled, ×1.2 for the T2, ×0.55–0.85 against a dark shore, ×1.6 in a light's glow, up to ×1.5 from a tower's gallery and ×1.6 with the cutter's glass. A lit lantern shows on its own out to 3 km once it's dark (less under a bright moon, and through fog only a little further than a hull), and lights her own deck (+30% on the hull at night). The meter fills to **spotted** in 4 s alongside at full alertness (about 30 s at the edge of sight), and on to **identified** only inside 40% of the hull range, over 6 s more; out of sight it falls back over about 40 s. A lantern seen alone is a light, not a schooner (identification `unknown`). Islands block the line of sight. `npm run bench:detection` prints the table across the moon's phases: past Raspberry light a dark T1 on a moonless night is seen from 430 m (never, 1 km off), lit under a full moon from 3.7 km.
- **Observers** (`src/sim/law/observers.ts`, `src/gameplay/detection.ts`): every kept, lit light's keepers (vigilance 0.5 by day; at night 0.6–0.85 by the station's keepers, and a lone keeper dozes from 2 to 5 at 0.3 of that; ×1.35 at Wanted tier 3+), the crews of the zone's and arena's ships (0.35 at night, 0.55 by day, eye by class), and the *Morrill*'s lookout (0.9–1 with a glass). Raspberry's and Outer Island's flashing beams spot a ship at once when they sweep across her within 60% of their range. The smuggler's crew doesn't watch. Detection runs four times a second, about 0.02 ms a look.
- **Witnesses for the law core:** `src/sim/law/witness.ts` is the seam with piece A: a `Witness` (kind, name, identification, a keeper's reporting speed, distance) and a `WitnessSource` that lists whoever has the ship in sight at spotted or better. Events `PlayerSpotted`, `PlayerIdentified` and `PlayerLostSight` carry them; the HUD's eye chip says "Watched by…", "Seen by…" or "Known to…" with the watcher's name. The eye is quiet while moored and Clean, neutral at sea when nothing is at stake, and red with "can name you" only at Wanted tier 1+, when pursued or when the cutter watches (identification only costs you if you break the law in sight).

### 7.2 On-foot detection
Plan 08 details it: vision cones × light level (lamplight vs. shadow) × movement (crouch, walk, run) × noise events × snow tracks (winter). Recognition (personal identification) uses Fame, light and distance.

---

## 8. Capture

### 8.1 How capture happens
- **At sea:** you surrender to the cutter, a launch or the posse vessel when ordered and outgunned (a choice), or you're disabled and boarded.
- **On foot:** guards subdue you (stealth fails and you can't escape a chase), or you surrender.
- **Hot-goods sale or inspection** at tier 2+ can also end in arrest if you don't flee.

### 8.2 Outcomes
| Region Wanted at capture | Result |
|---|---|
| Tier 0–4 | **Jail**: **current cargo confiscated** (and cash on hand), **time passes** (sentence in weeks, by heat; 1 game day = 1 week, so a 3-week sentence = 3 game days skipped). The ship is impounded and returned on release (fee). Region heat is reset to tier 1 after serving. |
| | **Bail:** pay (scaling with heat) to leave immediately, from a hideout stash via "send word" (a messenger fee plus a delay) or through a trusted fence ([12 §8.1](12-sandbox-events-character-failure.md)). |
| | **Jailbreak:** a short stealth/escape scenario (plan 12). Success → free, +60 heat, and the ship is still impounded (steal it back from the harbor impound: a mini-heist). Failure → more time added. |
| **Tier 5** | **Execution** → the run ends (permadeath). **Decided:** exactly **one hard jailbreak attempt** before the hanging. Success means escape (still tier 5, ship impounded). Failure means execution. |

**MVP holding cell:** the MVP has one docks district (Bayfield), so captures in any region are held in **Bayfield's lockup**, and jailbreaks run there ([08 §9](08-docks-district-stealth.md)). The Duluth, Superior and Ashland lockups arrive with their districts.

---

## 9. Newspapers (system hook)

- Events with news value generate **headlines** in regional papers (Duluth, Superior, Ashland, Bayfield) after a delay. They're templated and exaggerated by Fame (yellow journalism).
- Papers are readable in ports (rumors, prices, weather outlook, cutter movements, the "WANTED" section). They feed Fame gains and heat spread. Plan 12 owns content and plan 13 the look.

---

## 10. Data & State

**Data:** `crimes.json` (severity, heat, flags), `wanted_tiers.json`, `fame_tiers.json`, `lighthouses.json` (tier, characteristic, keepers, report method), `law_actors.json` (cutter stats and schedule weights, launch ports, posse rules), `regions.json`.

**WorldState:**
- `wanted[regionId] = {heat, lastCrimeAt, lastSeenAt}`
- `fame = {value, lastNotableAt}`
- `profiles.ship = {silhouette, paint, sails, name, flag, recordHeat}`
- `profiles.person = {recognition}`
- `reports.inProgress[]` (witness, crime, ETA, identification)
- `lighthouses[id] = {lit, keeperState, vigilance}`
- `law.cutter` (abstract position and plan)
- `law.posses[]`
- `investigations[]`
- `jail` (when incarcerated)

**Events:** `CrimeCommitted`, `Witnessed`, `ReportFiled`, `ReportIntercepted`, `WantedTierChanged {region}`, `FameChanged`, `ProfileChanged`, `InspectionStarted/Passed/Failed`, `PursuitStarted/Ended`, `PlayerCaptured`, `Jailed`, `Released`, `JailbreakSucceeded/Failed`, `Executed`, `LightDoused/Relit`, `FalseLightPlaced`, `ShipWrecked {cause}`, `InvestigationOpened`.

---

## 11. Phase 5 Deliverables & Acceptance

**Build:** the crime pipeline with witnesses and report delays, regional Wanted with tiers, decay, bribes and fines, the Fame meter with decay and effects stubbed, the ship profile (no disguise), the cutter (abstract schedule plus materialized patrol, inspect and pursue), lighthouse keepers as detection nodes, the detection model at sea, capture into jail/bail (jailbreak stubbed), the tier-5 warning UX, the HUD regional Wanted indicator and report-in-progress icon.

**Acceptance:**
- A crime with no witnesses produces no Wanted.
- The same crime in view of a keeper produces a delayed report, and intercepting it prevents the heat.
- Fleeing to another region escapes petty heat, but not mass violence (spread).
- Running dark on a moonless night past a lighthouse is noticeably safer than with a lantern under a full moon.
- The cutter can't follow into shallows, and is beatable on a broad reach in good wind.
- The tier-5 state is unmistakable before capture can happen.

---

## 12. Cut List
1. Bounty hunters (marshal posses only).
2. Keeper bribery and loyalty traits.
3. Investigations from wreck patterns.
4. Heat spread via newspapers (strictly regional).
5. Harbor impound mini-heist (pay a fee to recover the ship).

---

## 13. Open Questions

All resolved.

### Decisions
| Date | Decision |
|---|---|
| 2026-10-21 | Six Wanted tiers (0–5); execution only at tier 5. |
| 2026-10-21 | Serious crimes (sinking, killing) partly spread heat to neighboring regions via the news. |
| 2026-10-21 | The cutter and launches **never inspect the player at tier 0** in that region. |
| 2026-10-21 | **No ship disguise:** repainting, renaming and new sails don't shed heat; only replacing the ship breaks the old ship profile. |
| 2026-10-21 | One hard jailbreak attempt before execution. |
| 2026-10-21 | Rival pirates appear as Fame grows (copycats), max 2–3 active (see 07). |
| 2026-10-22 | Seven Wanted regions: the Apostles region splits into **Apostle Islands** and **Chequamegon Bay**, and **Ashland** is its own region. |
| 2026-10-22 | **Respectable Captain** Fame from honest feats is in. |
| 2026-10-22 | **No disguise items**; recognition depends on Fame, light and distance. |
| 2026-10-22 | Reaching a hideout **ends pursuit** (pursuers break off; the hideout may be spotted). |
| 2026-10-22 | In the MVP, captures are held in Bayfield's lockup. |
| 2026-11-04 | Sailing speed: raise both schooners about +35% now, with strong wind past 1.0, and tune in the playtest (§14.6). |
| 2026-11-04 | Phase 5's crimes are the smuggling life: smuggler deals, contraband, hot goods offered to merchants and contract theft; piracy joins the same pipeline in Phase 6 (§14.6). |

---

## 14. Phase 5 Scope: Law, Fame & Wanted (2026-11-04)

Phase 5 is the **Law, Fame & Wanted** build (version 0.5.0), with one goal from the [00 §7](00-master-plan.md) roadmap: **"heat has teeth."** Phase 4 built the honest front and the first of the hidden life behind it: the Stockton stash, the island smuggler, receivers who ask no questions, and contract cargo that can walk off. Every one of those raises an event that nothing listens to yet (`HotGoodsDetected`, `ContractStolen`). Phase 5 makes them cost something: a keeper on Raspberry Island sees your lantern alongside the smuggler at midnight, a report rows to Bayfield at dawn, the region goes Suspicious, and the next time the *Morrill* steams through the islands she pulls alongside and opens your hold.

The scope comes from §11 above, the Phase 5 rows in plans 12 §11 (jail, bail, release summary, newspapers v1, death and the end screen), 13 §12 (Wanted indicator, report eye, tier-5 warning, jail screens, newspaper reader v1, end-of-run screen), 15 (Wanted and tier stingers, the cutter's whistle) and 16 §12 (the permadeath flow, `lastRun` and the end screen, the danger snapshot, the single-tab lock), plus what Phases 3 and 4 left for it (03 §20 piece F, 04 §5.4 storm flags, 05 §16.5 and §23.4) and Jared's doubts about sailing speed (05 §25.3).

This section is the scope proposal. Like Phase 4's, its exit criteria (§14.3) become the phase's acceptance checklist once Jared approves them, and the playtest piece checks them.

### 14.1 What Phases 3 and 4 change or put at risk

| Finding | Source | Effect on Phase 5 |
|---|---|---|
| **There are almost no crimes to commit yet.** Piracy at sea is Phase 6 and theft on foot is Phase 7. Today the only crimes are smuggling (contraband or hot goods offered to a merchant, `HotGoodsDetected`) and stealing contract cargo (`ContractStolen`), and hot goods only exist through a dev command | 05 §22–23, 00 §7 | Phase 5 builds the law around **the smuggling life Phase 4 made**: dealing with the smuggler and carrying contraband become crimes a witness can see (decision 1, §14.6). Piracy plugs into the same pipeline in Phase 6. |
| **The T1 can never outrun the *Morrill*.** The T1's `hullMaxSpeedKn` is 8 (T2: 9), `windStrengthFactor` is capped at 1.0, so 8 kn is the most she ever makes (about 8.6 with manual trim). The cutter steams at 12 kn in every wind. Plan 02 §10.1 and §11's acceptance both promise she's beatable on a broad reach in good wind | `data/ships.json`, 02 §3.5, 02 §10.1, §11 here | Sailing speed stops being a feel question and becomes a Phase 5 blocker. Piece G retunes it (decision 2), and it can start now. |
| The *Morrill* already patrols the route graph, shows in arenas, and can hunt and "catch" you, but only behind `?cutter=hunt`. Caught ends the voyage with a "Boarded" notice and she lets you go | 03 §20 piece F, `src/sim/arena/encounter.ts` | Piece C swaps the dev flag for Wanted and real detection, and caught becomes an inspection or a capture (piece D). |
| The lighthouses are built from `data/lighthouses.json` with tiers, characteristics, keepers and reporting speed, and `src/sim/lighthouses.ts` has the lamp schedule and the flash. They're visual only | §6.1, 14 §18 | Piece B gives the keepers eyes using the data that's already there. |
| The Lantern key (L) is bound but does nothing, and the chandlery already sells lamp oil "for later" | `src/core/input.ts`, 05 §18.2 | Piece B wires the lantern: your own light, dark running, and lamp oil burned while it's lit. |
| `ports.json` already gives each port a `wantedRegion`, but there's no `regions.json` and nothing for the zones' open water | `data/ports.json` | Piece A adds `regions.json` with the seven regions of §3.1 and maps zone areas and chart cells to them, so a crime at sea lands in the right region. |
| Receivers take hot goods "with no law" and the smuggler's informant hint waits for Wanted | 05 §23.2, §23.4 | Piece E adds the informant risk: at tier 2+ a receiver may turn you in, and the smuggler's screen shows the risk. |
| Nothing can kill the captain, so the permadeath notice, the end screen and the danger snapshot were left out | 05 §19.4, 12 §11 | Tier-5 capture means execution, so piece D builds death, the end screen and `lastRun`, and the danger snapshot (16 §4.3). |
| Port storm flags were deferred here | 04 §5.4, 03 §28 | Small and on the same news rule as the forecast; folded into piece F with the papers. |
| Marshals, posses on foot and the Bayfield lockup's jailbreak all need on-foot play | §5.3, §8.2, 08 §9 | Stubbed, as §11 already says: no marshals until Phase 7, jailbreak offered as "not yet" with the sentence instead. |

### 14.2 What Phase 5 delivers

Run whiskey out of the islands with your lantern doused on a moonless night and nobody's the wiser. Do it under a full moon in sight of Raspberry light, and the keeper's report lands in Bayfield at dawn; Chequamegon Bay goes Suspicious, a fine at the harbor master clears it, or you sail for Duluth until it cools. Push it, and the *Morrill* comes looking: she hails, fires a warning shot, and you either run for the shallows off Long Island on a broad reach, or heave to and lose the cargo and a few weeks in the Bayfield lockup. At the top tier the papers print WANTED, DEAD OR ALIVE, and capture means the rope.

| Area | Deliverable | Plan |
|---|---|---|
| Law core | `crimes.json`, `wanted_tiers.json`, `fame_tiers.json`, `regions.json`, `law_actors.json`. The crime pipeline (crime, witness, identification, a report that travels, heat). Regional Wanted with tiers and decay. Fame with decay. The ship profile (no disguise). Standing hits for identified crimes | §2–4, §10 |
| Detection at sea | One perception module: detectability from the ship, the lantern, daylight and the moon, fog and rain, silhouette and sails; observers with sight ranges and detection meters (keepers, ship crews, the cutter's lookout); spotted vs. identified | §7.1 |
| Lighthouses watch | Keepers with watch schedules and vigilance by tier, their reports by `lighthouses.json`'s reporting speed | §6.1 |
| Lantern and dark running | L toggles your lantern, lamp oil burns while it's lit, and dark running at night lowers detection (and risks collision with traffic, a warning only) | 02 §2, §7.1 |
| The *Morrill* | Her abstract schedule weighted by Wanted, coaling at Duluth, her patrol in zones and arenas, inspections (never at tier 0), pursuit (hail, warning shot, disabling fire on the rigging), the shallows she can't follow, shelter in gales. The tier-5 chartered tug as a second hunter | §5.1 |
| Port law | Bribes and fines at a harbor master's tab on the port screen, the docking check at tier 2+, posters, receivers who can inform | §3.3, §5.2 |
| Capture | Surrender at sea, jail (cargo and cash confiscated, the sentence skips time, the ship impounded with a fee), bail from the stash by "send word", execution at tier 5 with the jailbreak stubbed | §8 |
| Death and the run's end | The end screen with a front page and run summary, `lastRun`, deleting the run, the danger snapshot, the single-tab lock, the permadeath notice on character creation | 12 §11, 16 §4, §12 |
| UI | Regional Wanted indicator, the report eye with its timer, the tier-5 warning (icon, full-screen front page, a confirm before entering the harbor), jail and release screens, the Fame tier in the ledger | 13 §12 |
| Newspapers v1 | Templated headlines from events in the four papers, readable at the port, the WANTED column, cutter sightings, Respectable Captain Fame, port storm flags | §9, 12 §11, 04 §5.4 |
| Sailing speed | A tuning pass so the schooners are quick enough to feel good and to beat the cutter on a broad reach in good wind | 02 §3, §10.1 |
| Audio | Wanted tier stingers, the cutter's whistle and engine, the bow gun, the lockup | 15 |
| Saves | Law, Fame, report and jail slices in save v7, a v6 migration (0.4.0 saves are v6) | 16 §12 |

**Out of scope:** cannons, boarding, surrender of other ships, sinking and fences beyond the smuggler (Phase 6); on foot, the docks district, constables on foot, marshals and posses, the jailbreak scenario and lighthouse raids or dousing (Phase 7); false lights, wrecking and wreck investigations (Phase 9); harbor launches (§14.5); and §12's cut list as it stands (bounty hunters, keeper bribery, investigations, the impound mini-heist), with heat spread kept in (§14.5).

### 14.3 Exit criteria (proposed)

Phase 5 is done when these pass on the baseline laptop and Jared signs off the playtest. The first six are §11's acceptance; the last two come from plan 17's definition of done.

| # | Criterion | How it's checked |
|---|---|---|
| 1 | A crime with no witnesses produces no Wanted | A pipeline unit test; dealing with the smuggler on a moonless night, dark, away from any light |
| 2 | The same crime in view of a keeper produces a delayed report with the eye and its timer showing, and intercepting it (overtaking the keeper's boat before it reaches town) prevents the heat | A unit test on report ETAs; a playtest route at Raspberry light |
| 3 | Fleeing to another region escapes petty heat, but not the heaviest crimes (spread) | A unit test with crimes of each size; Phase 5's heaviest crime is the stand-in until Phase 6 adds sinking |
| 4 | Running dark on a moonless night past a lighthouse is noticeably safer than with a lantern under a full moon | A detection bench across the moon's phases, lantern on and off; by eye |
| 5 | The cutter can't follow into shallows, and the T1 can beat her on a broad reach in good wind | The sailing bench after piece G; an arena chase with `?encounter=cutter` |
| 6 | The tier-5 state is unmistakable before capture can happen | The tier-5 warning shows on the HUD, the chart and a full-screen front page, and the harbor asks first |
| 7 | The cutter never inspects you at tier 0, and inspects at tier 1+ with contraband found and confiscated by the hidden-compartment odds | A unit test; a playtest route |
| 8 | Captured below tier 5: cargo and cash taken, the sentence skips game days, the ship comes back for a fee, heat drops to tier 1. Bail from the stash gets you out early. Captured at tier 5: the end screen, and the run is gone | An e2e test through the dev hooks for each; a save inspection |
| 9 | Closing the tab mid-chase doesn't escape it: the reload lands on the danger snapshot | An e2e test |
| 10 | Bribes and fines clear heat as §3.3 says, and decay brings petty heat back to Clean over a few game weeks away from the region | A unit test; the ledger in play |
| 11 | Newspapers print headlines from what happened (your crimes, your honest feats, cutter sightings) and Fame moves with them | A unit test on the templates; read in port |
| 12 | A 0.4.0 save loads into 0.5.0 Clean everywhere at its saved place, and the save stays under the plan 16 budget | `tests/save-migrations.test.ts` with a v6 fixture; the S6 bench |
| 13 | Detection and the law tick stay inside the frame and tick budgets with traffic in every zone (Phase 4's numbers) | `/bench/stream/` per zone; a sim bench |
| 14 | Smuggling has real risk and the law feels fair: you can see why you were caught | Jared decides |
| 15 | Plans 02, 06, 12, 13, 15 and 16 record what was built, CI is green, and 0.5.0 is tagged | The release PR |

### 14.4 Work pieces

Nine pieces, each sized to be one thread. Three can start at once (A, B and G). The playtest (I) closes the phase.

| Stage | Pieces |
|---|---|
| 1, start now | A law core, B detection and the lantern, G sailing speed |
| 2 | C the *Morrill* (after A, B, G), D capture, jail and death (after A), E port law and the Wanted HUD (after A) |
| 3 | F newspapers and Fame (after A, E), H law audio (after C, D) |
| 4 | I playtest |

| # | Piece | Scope | Needs first | Needs Jared |
|---|---|---|---|---|
| A | Law core | `crimes.json` (heat, flags), `wanted_tiers.json`, `fame_tiers.json`, `regions.json` (the seven regions with zone areas and chart cells), `law_actors.json`. The `wanted`, `fame`, `profiles`, `reports` and `jail` slices of §10 in save v7 with a v6 migration. The pipeline of §2.1: `CrimeCommitted`, witnesses, identification by observation quality, reports with ETAs by witness kind (§2.4), `ReportFiled` adding heat × identification. Decay by tier and absence, spread at the top crimes (§3.4). `HotGoodsDetected` and `ContractStolen` become crimes, plus the decision 1 crimes. Identified crimes lower Standing. A dev panel to commit, witness and file crimes and set tiers | — | — |
| B | Detection at sea and the lantern | The perception module of §7.1 as pure functions with a bench: detectability from ship tier, lantern, light level (sun and the moon's phase), weather visibility, silhouette and sails; observers accumulate a meter to spotted, then identified. Keepers as observers from `lighthouses.json` (watch hours, dozing before dawn, vigilance by tier); ship crews in traffic as observers; the cutter's lookout. L toggles your lantern with a light on the ship and the HUD icon (02 §2), burning lamp oil. Feeds A's witnesses through an interface so B can start now | — (A's witness interface) | Night feel |
| C | The *Morrill* | Her schedule weighted by regional Wanted on the route graph (§5.1), coaling at Duluth, sheltering in gales. Encounters forced by Wanted and detection in place of `?cutter=hunt`. In zones and arenas: patrol, inspection (pull alongside at tier 1+, search the hold, confiscate contraband and hot goods; hidden compartments lower the odds), pursuit (hail, warning shot, disabling fire on rigging only, no sinking unless fired on), the shallows she won't enter by draft, breaking line of sight by islands and fog, the chart lock from real detection. Surrender hands off to D. The tier-5 chartered tug with deputies | A, B, G | Chase feel |
| D | Capture, jail and the run's end | Surrender and capture at sea. The jail screen: confiscation, a sentence by heat in weeks skipped as game days, the impound fee, heat reset to tier 1, the release summary (12 §8). Bail from the stash by "send word" (a fee and a delay). The jailbreak offered as stubbed. Execution at tier 5. Death and the end screen with a front page, run summary and logbook export; `lastRun`; deleting the run (16 §3). The danger snapshot and the single-tab lock (16 §4). The permadeath notice on character creation (dropped later, §14.9) | A | End screen look |
| E | Port law and the Wanted HUD | A harbor master tab on the port screen: fines at tiers 1–2, bribes by heat (not at tier 5; the Saloon Keeper's perk lowers them). At tier 2+ docking means a check of the hold. WANTED posters on the port screen. Receivers may inform at tier 2+ and the smuggler shows the risk (05 §23.4). The HUD's regional Wanted indicator, the report eye with its timer, the tier-5 warning (HUD, chart, a confirm before the harbor). Fame in the ledger | A | Indicator look |
| F | Newspapers v1 and Fame | The four papers' headlines templated from events, exaggerated by Fame, a few days late; the paper on the port screen with the WANTED column, cutter sightings and the weather outlook. Fame gains from headlines (and Respectable Captain feats), decay after a grace period, the extra ~10% heat. Port storm flags on the forecast rule (04 §5.4). The tier-5 full-screen front page | A, E | Paper look |
| G | Sailing speed | Measure first: top speeds by point of sail and wind on the sailing bench, crossing times across each zone and on the chart, against the cutter's 12 kn and traffic's speeds. Then raise it (decision 2, decided): about +35% on `hullMaxSpeedKn` for the T1 and T2 and a `windStrengthFactor` above 1.0 in strong wind, so the T1 on a broad reach in good wind beats the cutter's 12 kn; the playtest tunes it. Re-check what depends on speed: chart voyage times, the encounter budget, arena sizes, docking. Plan 02 updated | — | Feel, sign-off on the numbers |
| H | Law audio | Tier change stingers, the cutter's whistle, engine and bell, the warning shot and bow gun, the lockup door and the release, the paper boy's shout in port. Every file in `CREDITS.md` | C, D | Listen by ear |
| I | Phase 5 playtest | The §14.3 scenarios, the benches, plans updated, tag 0.5.0 | All | Playtest, sign-off |

### 14.5 Smaller calls assumed (Jared can override)

- **No harbor launches in Phase 5.** §5.2 puts them in Duluth, Superior and Ashland; the cutter is the law at sea for now, and launches come with those docks districts in Phase 7.
- **Heat spread stays in** (§3.4, against cut list item 4). It's small once the papers exist, and criterion 3 needs it.
- **Marshals, constables on foot and the jailbreak are stubbed** until Phase 7. Port law is the harbor master's tab and the docking check.
- **Built in Phase 7 (0.7.0, [08 §20](08-docks-district-stealth.md)).** Bayfield has its watch on foot: constables who report what they see at once, watchmen who run to the lockup for one, and from tier 4 marshals in the district and a posse of one or two on Stockton. Crimes ashore (trespass, burglary, assault, killing, the jailbreak) go through the same pipeline with the guard who saw you as witness; unseen theft is reported at dawn from the evidence as done by "someone", and a knocked-out guard wakes and reports. A capture on foot is Phase 5's jail (a fine for the small things at tiers 0–1). The jail screen's **Break out** is the lockup scenario of [08 §9](08-docks-district-stealth.md): once from each cell, +60 heat out, a longer sentence if retaken, and at tier 5 one chance in irons before the rope. A promise to the jailer is `jailDebt`, due in a week or it's heat. Harbor launches and the other ports' lockups wait for their districts (8+ and 9+), and lighthouse raids for Phase 9.
- **Running dark is not itself a crime** (the 1900 rules of the road did require lights, but a ticket for it would punish the stealth the game is built on). It only lowers what watchers see and raises the risk of collision in traffic, with a warning when a ship is close.
- **The cutter only shoots rigging,** and never sinks you unless you fire on her, which you can't until Phase 6.
- **Jail time is game days skipped,** so a three-week sentence passes while the world ticks (prices, traffic, decay), shown on the release screen.
- **The hold search uses the existing contraband detection odds** (05 §23), raised by tier, so smuggling's numbers stay tuned in one place.

### 14.6 Decisions for Jared

1. **What crimes can you commit in Phase 5?** **Decided 2026-11-04: the smuggling life.** Plan 06 assumed piracy, theft and lighthouse raids to watch for, and none of them exist until Phases 6–7.
   - **The smuggling life (recommended):** dealing with the smuggler, carrying contraband in view of the cutter, offering hot goods to a merchant and stealing contract cargo are the crimes. Keepers, crews and the cutter witness the first two at sea; merchants and the freight agent the others. Hot goods stay a dev command until Phase 6. Phase 5 is complete on its own and Phase 6's piracy drops into the same pipeline.
   - **Also pull one piracy crime forward:** add a no-guns hold-up (run down a fish tug or a barge, demand her cargo, she gives it up under the threat). More crimes to see now, but it's a slice of Phase 6's surrender rules built early and rebuilt there.
   - **Swap Phases 5 and 6:** piracy first, so the law arrives with real crimes. The cutter's chase and Wanted wait another phase.
2. **How should the sailing speed pass go?** **Decided 2026-11-04: just raise it now** (about +35% on both schooners' `hullMaxSpeedKn`, strong wind past 1.0, tuned in the playtest). The T1 tops out at 8 kn and the cutter steams at 12.
   - **Measure, then tune with sliders (recommended):** piece G benches what she does now, proposes faster numbers (around 11 kn for the T1 and 12–13 for the T2 on a broad reach in a strong breeze, the cutter a steady 10–11 with 12 only in a flat calm), and gives you dev sliders to try in play before anything's committed.
   - **Just raise it now:** about +35% on `hullMaxSpeedKn` for both schooners and let strong wind push past 1.0, then tune in the playtest.
   - **Slow the cutter instead:** leave the schooners as they are and drop the *Morrill* to about 8–9 kn so she's beatable. Doesn't touch your doubts about how sailing feels.

### 14.7 Housekeeping found along the way

- The 0.4.0 tag is on GitHub, on the sign-off merge (`ee05aae`), so nothing is left to push for it. Wait in port and at anchor (PR #73) is merged.
- The master plan's §11 Next Steps still lists Phase 0 work (noted in 05 §16.7 too).
- `encounter.ts`'s dev ships hard-code their speeds (the cutter's 12 kn among them) beside `data/ships.json`; piece G should read them from the data so a retune lands everywhere.
- Plan 17 wants a tracking issue per phase with the acceptance checklist; §14.3 can become it once approved.

### 14.8 Built: piece A, the law core (2026-11-04)

- **Data:** `crimes.json` (§2.2's table with each crime's phase; the Phase 5 crimes are `crime.smuggler_deal`, `crime.contraband`, `crime.hot_goods` and `crime.contract_theft`, plus `traced`, `news`, Standing and Fame per crime), `wanted_tiers.json` (§3.2's tiers with decay per game hour, the identification factors, the grace period and spread rules), `fame_tiers.json`, `law_actors.json` (report delays by witness kind and keeper `reporting`, the cutter's coaling port and tiers, the tier-5 tug) and `regions.json` (the seven regions, each with lon/lat areas, an anchor, a seat port and its neighbors). Ashland moved to `region.ashland` in `ports.json`, as §3.1 decided. South Shore West has no port yet, so its reports have no seat.
- **Regions at sea:** a point belongs to the first region whose area holds it, in file order, or else the region whose anchor is nearest, so open lake always has a region. The areas split Bayfield's shore (Chequamegon Bay) from Madeline Island (Apostle Islands) down the channel at 90.803° W. This one lookup serves zone poses, chart positions and the player's place (`src/sim/law/regions.ts`), so "chart cells" (§14.4) weren't needed.
- **The pipeline** (`src/sim/law/law.ts`): `commitCrime` with no witnesses raises `CrimeCommitted` and nothing else. Each witness carries its own report with an ETA by kind (a slow keeper waits for dawn after 20:00, the cutter files at once), seeded by the run so a reload gives the same delays. A filed report adds heat × its identification factor less what earlier reports on the same crime added, so two witnesses never count a crime twice; "someone did it" only raises the region's `alert`. A report on a hull you've since replaced only describes "a schooner". The first report that names you (ship or person) costs Standing in the port (or the region's seat) and brings the crime's Fame. `interceptReport` stops one on its way.
- **Over time** (the world tick): reports land, a newsworthy crime's news reaches the neighbors 12 game hours after it's filed at 30% (+5% per Fame tier), heat decays by tier, a quarter as fast while you're in the region and not at all for 12 game hours after heat lands, and a region that reached tier 4 won't decay below tier 3. Fame fades 2% a game day after three quiet days (1% for legends). Petty heat (up to tier 1) is Clean again after about two game days away.
- **Phase 4's crimes:** a merchant who finds out a hot lot (`HotGoodsDetected`) is selling hot goods, a contraband lot is smuggling, both named to you and reported within the hour. `ContractStolen` is always traced through the freight agent and is Phase 5's crime that spreads (the company's agents up and down the lake hear of it), standing in for sinking until Phase 6. `SmugglerDealt` is one crime a night at her anchorage's region, seen by whoever the witness source returns. A shipyard purchase is a new hull: the heat tied to the old ship goes.
- **The seam with piece B:** `src/sim/law/witness.ts` holds `Witness`, `WitnessKind`, `Identification` and `WitnessSource`. The game's law has `witnesses: WitnessSource`, which `main.ts` sets to piece B's detection, so a smuggler deal is seen by the keepers, crews and lookouts watching at that moment. Piece C commits `crime.contraband` through the same `commit` when her hold search finds it.
- **Save v7** adds the top-level `wanted`, `fame`, `profiles` (the ship's hull number, class and name), `reports` (`inProgress` and the open crimes they're about) and `jail` (null; piece D fills it). A 0.4.0 save loads Clean everywhere where it was saved.
- **Dev:** the overlay's Law folder shows heat and tier per region, Fame, the reports on their way and the last law event, and commits a crime with a chosen witness, files every report now, intercepts the next one and sets a region's tier. `__glpLaw` does the same from the console.
- **Not in piece A:** personal recognition is worked out from Fame rather than stored; the per-region alert has no effect until pieces B and C read it; bribes and fines (piece E) and jail (piece D) will use `setHeat`, which also resets the tier-4 floor.

### 14.9 Built: piece D, capture, jail and the run's end (2026-11-07)

- **The seam with piece C:** the cutter raises `PlayerCaptured { by, region, how: surrender | boarded, at }` once, before her arena ends with `caught`, and `PursuitChanged { pursued, by }` as a hunt starts and ends (`src/modes/context.ts`). Piece D takes over once the arena has gone: the captain is jailed (or bound for the rope), the voyage is over and the jail screen is up. `__glpCapture.capture(region)` raises it from the console until piece C lands.
- **Data:** `data/jail.json` holds the lockup (Bayfield, `pier.bayfield_city`), 12 §8.1's sentences and bail by tier (low end at the tier's least heat, high end at the next tier's), execution from tier 5, release to tier 1, the impound fee ($15 + $5 a week, worked off at $3 a day when nobody can pay) and "send word" ($5 and 12–30 game hours).
- **Jail** (`src/sim/law/jail.ts`, `src/gameplay/capture.ts`): cargo and cash on hand are confiscated, hideouts untouched. Serving the sentence runs the world ticks for its weeks (a game day each), pays the impound fee from the richest strongbox or adds the days to work it off, and brings the region's heat down to tier 1. The release screen says what changed while you were inside: the date, Bayfield prices that moved 10% or more, where the *Morrill* was last seen and regions that cooled. Then the ship is alongside Bayfield's city dock and the port screen opens.
- **Bail** by sending word to a strongbox takes bail, the impound fee and the messenger's fee together, and you're out when the money comes (seeded by the run, so a reload doesn't change it). **Bail clears heat too (Jared, 2026-11-08):** bail lets you out early, and like time served it brings the region down to tier 1. The trusted-fence route waits for fences in Phase 6.
- **The jailbreak** is a button that says it's not built yet, in the cell and as the tier-5 "ONE CHANCE". At tier 5 the gallows screen leads to the end of the run.
- **The run's end** (`src/sim/run/run-end.ts`): a front page from the Bayfield weekly (the Duluth paper once you're Known), the run summary (weeks and seasons, money earned and left, peak Fame and Wanted, crimes, contracts, captures, "never killed a soul", how it ended) and the logbook as Markdown to download. Per 16 §3, `lastRun` is written and every run slot deleted in one transaction before the end screen shows, then a Hall of Captains record is added. The main menu shows the last run's front page until a new captain starts. **Abandon run** is on the pause menu, with a confirm.
- **The record:** the optional `stats` and `logbook` slices (no version bump) are written from the bus (`src/gameplay/record.ts`): ports made, trades, contracts, the smuggler, word reaching the law, tier changes, capture and release. The logbook keeps its last 400 lines.
- **Danger and the tab** (16 §4): see 16 §12.
- **Permadeath notice** on character creation, ticked once and remembered (12 §2.1 step 6).

### 14.10 Built: piece C, the *Morrill* (2026-11-07)

- **Her sorties** (`src/sim/law/patrol.ts`, `src/sim/chart/patrol.ts`): she's no longer a timetabled ship on one patrol lane. Six beats in `routes.json` (lanes with `use: "beat"` and no fleet): the Duluth–Bayfield passage, off the Twin Ports, up the North Shore to a station off Split Rock, through the islands, down the bay to Ashland, and along the South Shore to Cornucopia. `law_actors.json` gives each beat the regions it covers. From her base (Duluth or Bayfield) she draws a beat weighted `baseWeight + pull[tier]` for each region (0, 0.6, 2, 6, 10, 16 by tier, so a Hunted region draws her strongly), steams out at 10 kn, lies 2–5 hours at the far station and steams back. A beat from the other base takes the passage first. She coals at Duluth every 60 game hours (8 hours alongside), won't sail in a gale (34 kn) and runs for the nearer port at her lane's ends when one catches her out, lies in winter quarters at Duluth January to March, and with nothing above tier 1 sometimes leaves for Lake Michigan by the lower lakes for 1–3 game days. Each leg is saved in `lawShips` (optional in save v7: absent, a run starts her three days back on her rounds so she isn't always at Duluth). The draws come from the run's seed and her sortie count.
- **The chart** (`gameplay/law-ships.ts`): she and the tug are chart contacts beside the traffic. `checkEncounters` asks a `hunter` for each: she hunts only at Wanted 1+ in the player's region, and forces a meeting inside the range her lookout sees the ship at, worked out from piece B's perception (the lantern, the sun and moon, the weather's visibility) scaled to the chart's day range. At tier 0 she's sighted and nothing more. `?cutter=hunt` still forces her for checks.
- **Her captain at close quarters** (`src/sim/law/cutter.ts`, `gameplay/law-at-sea.ts`), in arenas and zones alike. Tier 0: nothing, ever. Tier 1, or tier 2 with a ship she hasn't identified: she closes, hails "heave to for inspection", and searches the hold once the player lies hove to (under 1.5 kn within 300 m for 4 s, then 10 s alongside). Tier 2 with the ship identified, tier 3+ on sight, or a ship that runs from an inspection: pursuit. She hails, fires a warning shot after 20 s (a column of water ahead of the bow), then a round at the rigging every 6 s inside 800 m (hit chance 70% close aboard to 20% at range, 14% of the rigging a hit). Heaving to under her guns is a surrender; rigging shot below 20% with her alongside is boarded. Either raises `PlayerCaptured` (piece D's seam) before the arena ends with `caught`. In a zone her captain takes her off her timetable (`traffic.hold`) and steers her.
- **The search** (`searchChance` in `contraband.ts`): the merchants' odds at the most alert market, +15% a tier past the first, every lot rolled. What's found is confiscated, and each kind (contraband, hot goods) is its crime, witnessed by the cutter, so it files at once. A find that leaves the region at tier 2+ is an arrest: she hails you to stand by to be boarded. Otherwise she lets you go and doesn't search you again on that water. The **hidden compartment** (`upgrade.hidden_compartment`, a cargo slot at the shipyard, $60) multiplies the odds by 0.45 for a tenth of the hold.
- **The shallows**: she draws 2.9 m, so in an arena she won't enter the chart's 3-fathom water (the depth contour gridded beside the land), and in a zone water under her draft plus 0.6 m. Her helm turns off shoal water and stops short of it. With the player in the shallows she stands off and holds her fire, and after 50 s gives it up.
- **Line of sight**: her captain reads her lookout's meter. Lose it (islands, fog, night and dark running) and she searches where you were last seen for 45 s, then gives up. While she's after you and has you in sight the chart is locked; `PursuitChanged` says when that starts and ends.
- **The tier-5 tug** (*Hattie*): a region reaching tier 5 charters her for 3 game days, working the beats that cover it from their base at 9 kn. She hunts like the cutter, but her deputies' rifles can't shoot a mast away: her deputies board a ship making under 4 kn alongside, or take your surrender.
- **Dev**: `__glpCutter.brains()`, `.locked()`, `.ships()` (her leg and the sortie weights), `.charter(region)`.
- **Not yet**: the cutter's whistle, engine, bell and gun are piece H's (`CutterHailed` and `CutterFired` are on the bus for it). The `meets a ship from the chart` e2e test covers her capture but fails on main before reaching it (the spawn no longer offers "Take to the chart" since #80).

### 14.11 Built: piece E, port law and the Wanted HUD (2026-11-07)

- **Data:** `law_actors.json` gains `harborMaster`: fines at tiers 1–2 at $1.50 a point of heat (they clear the region), bribes at tiers 3–4 at $3 a point taken off (down to the bottom of the tier below), nothing at tier 5; the Saloon Keeper pays a quarter less. The hold search runs from tier 2 at the merchants' own detection odds (plan 05 §23) times 0.5/0.75/1/1.25 by tier 2–5. Receivers and the smuggler inform from tier 2 at 15/30/50/75%. Posters go up at tier 2 and name a reward from tier 3 ($2 a point of heat, to the nearest $5). Two witness kinds join §2.4's: `harborMaster` (files at once) and `informant` (1–4 h).
- **The harbor master's tab** (`src/ui/port/Harbor.tsx`) is on every port's screen, before the ledger: the port's region with its tier mark and a heat bar, the fine or bribe with what it does, or why he won't (clean, or too notorious at tier 5), reports still on their way (paying now won't cover them), whether wanted ships are searched here and the informant risk. The WANTED bill sits beside it (the ship by name when most of the heat is on her profile, the captain otherwise), and a red WANTED badge in the screen's header leads to it from any tab. Paying raises `HarborMasterPaid` (piece H's coin, piece F's papers).
- **The search on docking** (`gameplay/port-law.ts`): docking (not reopening the screen) in a region at tier 2+ sends his men through the hold. Each hot or contraband lot is rolled by run, port, day and lot, so docking again the same day finds nothing new. What's found is taken and committed as smuggling or selling hot goods, witnessed by the harbor master and filed at once; the port screen's notices say what happened either way, and `HoldSearched` is raised. Contract cargo is never taken. Arrest on a failed search waits for piece D.
- **Informants:** at tier 2+ your receiver in a port may turn you in instead of buying (`offerLot`'s `informChance`): the lot is taken, he's your receiver no more, the port turns you away that week, and `HotGoodsDetected` carries `informed`, so the crime's witness is "your receiver". The hold shows the risk on a receiver's lot. The smuggler may inform on a night's dealing in her waters by the same odds (she's added as a witness to that night's deal), and her screen says so in a word.
- **The HUD** (top right): the regional Wanted chip with a mark per tier (an empty ring for Clean, a shield with 1–4 pips, the noose for Most Wanted, which also turns the chip heavy and red and reads "capture means the rope"). Minimal density shows it from tier 1, Full always. Under it the report eye: the soonest report on its way, who's carrying it, to which region, and a game-time timer, with +N for the rest; a report that only saw "someone" is dashed.
- **Tier 5:** the HUD chip, a noose and "MOST WANTED" over the region on the chart (every region at tier 1+ gets its tier in red pencil there), the chart card's law lines, the harbor master's refusal, and a confirm before docking: the first F at a berth in a Most Wanted region only warns ("F again to dock"), and a second F within 6 seconds docks. The full-screen front page is piece F's.
- **The ledger's Standing tab** is "Standing & law": Fame's tier and value, Wanted by region (hottest first, with marks) and the reports on their way.
- **Fix found along the way:** the law read the player's region from the saved location, which only moves at a save, so the HUD (and decay's "present", and crimes at sea) could name the wrong region between saves. `GameLaw.locate` now reads the ship's live place in the zone or on the chart (arenas keep the saved place).
- **Checks:** `tests/port-law.test.ts` (19 tests): fines, bribes and their refusals, the Saloon Keeper's discount, a crime cleared by a fine end to end (criterion 10), the search and inform factors by tier, posters, a receiver who informs, the search on docking with a sure-handed harbor master, paying from the purse, the smuggler informing, and the snapshots for the tab, the HUD and the ledger. Screenshots are in the project files (`port-law/`).
- **For Jared:** the indicator look (13 §12's "Needs Jared"), and the numbers above, which the playtest tunes.

### 14.12 Built: piece F, newspapers v1 and Fame (2026-11-08)

- **Data:** `newspapers.json` (plan 12 §10): the four papers with their home region, the regions each covers, the ports that sell it, a Fame factor (Duluth 1.0, Superior 0.8, Ashland 0.6, Bayfield 0.5) and 2¢ a copy; headline templates for each story kind (the four Phase 5 crimes, a seizure, Hunted and Most Wanted, captured, released, the cutter outrun, a fine, and three honest feats), plain below Fame tier 2 and lurid from it, with unnamed versions when the witness only saw "a schooner"; local leads and ads for quiet weeks; the cutter column's lines.
- **Stories** (`src/sim/news/papers.ts`, `gameplay/papers.ts`) come from the bus: `ReportFiled` (a crime; the cutter's or harbor master's own finds become a seizure story with the goods from `HoldSearched`), `WantedTierChanged` up to tier 3+, `Jailed`, `Released`, a fine paid, an escape (the *Morrill* hailed to pursue, then lost you, with no capture for an hour), and the Respectable Captain's feats: a contract delivered in half the time allowed (a record run), the first boat into any port in March or April (once a year), and docking with the storm signal up in 28 kn or more.
- **Printing:** each paper goes to press at 06:00 each game day (a calendar week). News reaches a paper 6 game hours after it happened from its home region, 20 hours from elsewhere, so it prints in the next edition or the one after; each paper prints a story once, the best as the lead and three briefs, and drops it after 4 days. A paper prints news of the regions it covers; the Duluth daily prints your doings from anywhere once you're Known (tier 2). The last two editions of each paper are saved (`newspapers`, optional in save v7).
- **Fame from the papers:** each printing that names you (ship or person) adds the story's Fame × the paper's factor × (1 + 0.25 per Fame tier), half for a brief, and resets decay's grace period. Lurid headlines from Fame tier 2 add an epithet ("the notorious") and inflate quantities by 50% a tier. The first printing of a crime adds 10% of its heat in its region (`addHeat`). Honest feats' Fame stops at 340 (the top of Known), so a legit captain reaches tier 1–2 without crime. Decay is piece A's (2% a day after three quiet days, 1% for legends).
- **Each edition** also prints the WANTED column (a notice for each covered region with a poster up, Most Wanted first, with the reward), the cutter sightings column from the *Morrill*'s saved leg (and the tier-5 tug), the weather outlook for the paper's town a day ahead from the chart's forecast, the ports flying the storm signal, and an ad.
- **Port storm signals** (plan 04 §5.4, `src/sim/news/storm-signal.ts`): a port flies the red flag with its black square by day, the red light at night, while the barometer there is falling fast (3 hPa in 3 h, the forecast rule of plan 04 §15), for two hours after, and while a gale blows. They show in the port screen's header, in the paper, and on the chart as a flag beside the port.
- **The newsstand:** a Papers tab on the port screen of every port that sells a paper (before the harbor master): pick a paper, see its masthead and lead headline, buy it for 2¢ to read the whole front page in newsprint. Bought editions stay readable for free.
- **The tier-5 front page** (plan 13 §12): when a region reaches Most Wanted, its paper's full-screen page "WANTED: DEAD OR ALIVE" with the reward comes up over everything, once per region (again only after the region has cooled to tier 3), and the game waits until it's put down. Held back while in jail, it shows on release.
- **For piece H:** `PaperCried { port, paper, headline, aboutYou }` when a port screen opens and the town's paper has an edition you haven't bought (once per port and edition), plus `NewspaperPrinted` and `NewspaperBought`.
- **Fix found along the way:** the harbor master's Pay button (piece E) did nothing in the game: the action wasn't passed through to the UI. It is now, and the new e2e test pays a fine from the tab.
- **Checks:** `tests/newspapers.test.ts` (26 tests: timing and coverage, staleness, folding reports, lurid lines and inflated quantities, unnamed stories, Fame by paper and its absence, the extra heat once, the feats' cap and an honest captain reaching Rumored, Fame decay, the WANTED column, kept editions, weather words, the storm signal rule, and the game's wiring end to end), and `e2e/papers.spec.ts`. Screenshots in the project files (`papers/`).
- **Not yet:** nicknames (plan 12 §6.3), shipping news and market prices in the paper, rival stories, and a storm flag on the harbors' masts in the 3D zones.

### 14.13 Built: piece H, law audio (2026-11-07)

- **Wanted stingers:** a region's tier rising plays a stinger by the highest tier reached (tiers 1–2 a chord that sours, 3–4 the drum marching in, 5 a tolling bell), wherever it rose; a fall plays a softer phrase only in the region you're in. One a frame, an 8 s quiet spell after, nothing while you're in the lockup.
- **The *Morrill* at close quarters:** her whistle when she hails (long and short to heave to for inspection, five short in pursuit, one long for an arrest), her engine within 1.2 km following her speed, her bell striking the ship's time and ringing the alarm as a pursuit starts, her bow gun and the round falling where it fell (`CutterFired` now carries `at`), and the tug's deputies' rifles. The whistle hails and the shots are captioned with an arrow.
- **The lockup:** the cell door shuts on `Jailed` (the bell tolls after it for the gallows) and opens on `Released`, with the chart's "clear" phrase after. The harbor master's fine or bribe counts its coins.
- Twelve synthesized sounds, all in `CREDITS.md`; plan 15 §18 has the details. **For Jared:** a listen in the game, and the preview in the project files (`law-audio/`).
- **Not yet:** ~~the paper boy's shout in port, with piece F's papers~~ (done with piece F; heard in an e2e test since piece I).

### 14.14 Piece I: playtest and release (2026-11-08)

**Goal** (§14.4, piece I): check the §14.3 exit criteria with pieces A–H merged, run the benches, write the laptop route, bring the plans up to date, and tag 0.5.0. Like Phase 4's ([05 §25](05-ports-economy-trading.md)), the phase is done when the criteria pass on the baseline laptop and Jared signs off the playtest; this section holds what the cloud container could check and what's left for the laptop.

**Added for the playtest:**

- An e2e test that the paper boy is heard: a port screen opening in Bayfield with an edition unbought plays his call (`e2e/papers.spec.ts`). It was only a unit test on `PaperCried` before.
- `bench:detection` also times the law's world tick: every region carrying heat and a crime in each every game hour with three witnesses on their way, for a game month of ticks.
- `tests/save-size.test.ts` checks a run a game month into a life of crime: heat in all seven regions, reports on their way, the four papers' kept editions and a full 400-line logbook.
- The e2e test for the *Morrill*'s whistle waits up to 15 s for her hail (it timed out at 5 s on a loaded machine; she has to close first).

#### 14.14.1 Checked in the cloud container

Typecheck, lint, Prettier, 1,256 unit tests (one skipped) and 36 e2e tests pass on main with pieces A–H merged. Two e2e tests timed out once with the unit suite and a browser bench running beside them (the journal's sail-on distance and the cutter's hail) and passed three times out of three on their own; CI retries once. Headless Chromium renders on SwiftShader, so frame times here say nothing about the laptop.

| # | Criterion | Result here | Still needs |
|---|---|---|---|
| 1 | No witnesses, no Wanted | `tests/law.test.ts`. In the game: a deal with the smuggler at Oak Island's lee on the new moon (`?day=2&hour=23`), lantern doused, leaves no crime and no report. Pass | The route by hand |
| 2 | A keeper's report with the eye and timer; intercepting it prevents the heat | `tests/law.test.ts` (the heat lands only with the report; `interceptReport` stops it). In the game, the same deal on the first night's full moon (`?day=0&hour=23`) with the lantern lit is seen by the **Michigan Island** keeper (by the lantern only, so "someone": the region's alert rises, no heat) and a passing fish tug's crew ("a schooner", which carries heat); the keeper's report is due about 9.5 game hours later, after dawn. **Two gaps:** Oak Island stands between the anchorage and Raspberry light, so Raspberry's keeper never sees the deal (§14.2's story assumed he would); and nothing in the game lets you overtake a report (no keeper's boat to catch), only the dev panel's Intercept | Jared: is Michigan Island's keeper enough, and does the interception wait for Phase 7's boats? |
| 3 | Fleeing escapes petty heat, not the heaviest | `tests/law.test.ts` (contract theft spreads to the neighbors). Pass | — |
| 4 | Running dark on a moonless night is noticeably safer | `npm run bench:detection`: the Raspberry keeper makes out a dark T1 at **430 m** on a new moon and a lit one at **3,723 m** under a full moon (8.7×), and never spots her dark on the new moon from 1 km. Under a full moon dark she's 2.9 km; overcast 0.8 km; fog caps everything at the fog's range. In the game at Oak Island, lit on the full moon three watchers spot her within 25 s, dark on the new moon none. Pass | By eye at night |
| 5 | The cutter can't follow into shallows; the T1 beats her on a broad reach in good wind | `tests/morrill.test.ts` (stands off the shallows, holds fire, gives up after 50 s) and `tests/sailing.test.ts` (12.4 kn against her 12). **The arena chase** (`?encounter=cutter&cutter=hunt`, 20 kn from the north, T1 at Full on a broad reach away from her): by day the T1 makes 19.0 arena m/s to her 18.5, so she holds her own at about 380 m, then her rounds into the rigging slow the T1 from 50 s and the arena's edge (held while pursued) stops her at 90 s; she's alongside at 100. At night, overcast and running dark, her lookout loses the T1 within 10 s, she searches 60 s and gives up, and the T1 sails off the edge. **So by day in open water there's no outrunning her**: the margin is about 3%, she shoots the rigging inside 800 m, and the 1.5 km edge holds you (02 §10.2 warned of this for piece C). Darkness, fog, islands and shallows are the ways out. **Changed after Jared's call (§14.14.3 item 3):** see §14.14.5 | The chase by hand, with manual trim |
| 6 | The tier-5 state is unmistakable | `e2e/papers.spec.ts` (the full-screen WANTED: DEAD OR ALIVE page), `tests/port-law.test.ts` (the HUD chip's MOST WANTED, the harbor master's refusal, a Most Wanted harbor known). The chart's MOST WANTED mark and the confirm before docking have no test. Pass in part | The chart mark and the docking confirm by eye |
| 7 | No inspection at tier 0; at tier 1+ contraband found by the odds | `tests/morrill.test.ts` (never bothers a clean captain; tier 1 inspects once hove to; the hidden compartment's 0.45). Pass | The route by hand |
| 8 | Captured below and at tier 5 | `e2e/capture.spec.ts`: below tier 5 cargo and cash taken, the sentence served, the ship back at Bayfield; bail from the Stockton strongbox; tier 5 to the gallows and the end screen with the run gone. Pass | The look of the end screen (Jared) |
| 9 | Closing the tab mid-chase doesn't escape it | `e2e/capture.spec.ts` (the reload lands in the danger snapshot's arena). Pass | — |
| 10 | Bribes and fines; decay | `tests/port-law.test.ts` (a crime cleared by a fine end to end), `tests/law.test.ts` (petty heat Clean in about two game days away), and the fine paid from the tab in `e2e/papers.spec.ts`. Pass | The ledger in play |
| 11 | Papers print what happened; Fame moves | `tests/newspapers.test.ts` (26), `e2e/papers.spec.ts`, and now the paper boy's call heard in port. Pass | Read in port |
| 12 | A 0.4.0 save loads Clean; the save fits | `tests/save-migrations.test.ts` takes the v6 fixture to v7 Clean everywhere where it was saved. A new run's save is under 10 KB for every background, and a month of crime **8.8 KB** compressed, against the 250 KB budget. Pass | — |
| 13 | Detection and the law tick inside the budgets with traffic in every zone | One look at 12 watchers with line of sight: **0.017 ms**, four looks a second. The law tick over a game month: **0.03 ms** a tick on average (2 ms worst, the first ticks warming up), against the economy's 1 ms. Draw calls on Medium with traffic and the lights' watchers (`?play&debug&harbor=<port>&day=20`, 1280 × 720, the table below): **48–79**, under 150. `bench:stream` in all three zones: main-thread streaming p99 0.2–1.4 ms, at most 23 terrain draw calls (below). Pass here | `?bench=water` and `/bench/stream/` on the laptop for frame times |
| 14 | The law feels fair | — | Jared |
| 15 | Plans updated, CI green, 0.5.0 tagged | Plans 02, 06, 12, 13, 15 and 16 record what was built; version 0.5.0, the changelog and the README are in the release PR | CI on the PR; the tag on the merge |

Draw calls with traffic, Medium (watchers are the keepers and crews looking at her at that moment):

| Harbor | 10:00 | 22:00 | Watchers (day / night) |
|---|---|---|---|
| Bayfield | 58 | 76 | 13 / 15 |
| Ashland | 48 | 55 | 14 / 12 |
| Washburn | 68 | 74 | 14 / 14 |
| La Pointe | 67 | 79 | 12 / 13 |
| Red Cliff | 56 | 65 | 13 / 13 |
| Duluth | 70 | 63 | 7 / 4 |
| Superior | 51 | 59 | 4 / 7 |
| Two Harbors | 51 | 60 | 2 / 4 |

Zone streaming (`npm run bench:stream`, Medium, 8× Full sail, headless; main-thread streaming per frame and the most terrain draw calls):

| Zone | Load | Streaming per frame p99 / max | Tiles built (slowest) | Terrain draw calls |
|---|---|---|---|---|
| Apostles | 0.33 s | 1.4 / 8.9 ms | 104 (92 ms in the worker) | 23 |
| Twin Ports | 0.12 s | 0.2 / 7.3 ms | 31 (29 ms) | 16 |
| Two Harbors | 0.11 s | 0.2 / 7.8 ms | 17 (18 ms) | 7 |

Phase 2's laptop run had streaming at p99 0.3 ms and max 1.2 ms; the cloud numbers ran beside other browser checks and only show nothing grew.

#### 14.14.2 For Jared on the laptop

Start a **New run as a Poacher**: Bayfield, $100, and she already knows where the smuggler lies. The first night (May 7) is a full moon and the third (May 21) a new moon. `?debug` gives the overlay's Law folder (set a region's tier, file every report now) to skip waiting; each step says where it's worth using.

1. **Smuggling by moonlight.** Sail out to Oak Island's lee after dark on the first night with the lantern lit (L), come alongside the *Whippoorwill* and buy whiskey. Watch the HUD's eye: the Michigan Island keeper and any passing tug should spot you within half a minute, and the report eye shows who's carrying word, where to, and when. Then sail past Raspberry Island light to see its keeper's eye on you. On the new moon do it again with the lantern doused: nobody should notice (criteria 1, 2, 4).
2. **A fine.** Sail into Bayfield and offer the whiskey to a merchant from the hold. If he finds it out, it's smuggling named to you, reported within the hour, and Chequamegon Bay goes Rumored or Suspicious. Open the Harbor tab, read what the fine does, and pay it: the region should be Clean, and the ledger's Standing & law page should agree (criterion 10). Or leave it and watch it fade over a couple of game days away.
3. **The cutter's inspection.** With whiskey aboard and Wanted 1 in your region (by hand, or the Law folder), take to the chart until the *Morrill* finds you, or use `?encounter=cutter&cutter=hunt`. She closes and hails (long and short on her whistle); heave to with the sails down and let her search. Found whiskey is taken and filed at once (criterion 7). Try the hidden compartment ($60 at a shipyard) for the odds.
4. **The chase into the shallows.** Run from her instead. She fires a warning shot after 20 s, then rounds into your rigging inside 800 m. Head for shoal water (the chart's 3-fathom line: off Long Island and Chequamegon Point, or among the islands in a zone). She should stop short, hold her fire, and give it up after 50 s. Try it by day on a broad reach in 20 kn, then at night dark (criterion 5; the by-day result above is the thing to judge).
5. **Jail and bail.** Leave money in the Stockton strongbox first. At tier 2+ with contraband, heave to under her guns or let her shoot your rigging away: the cell at Bayfield, cargo and cash gone, the sentence in weeks. Send word for bail and see you're out early, with the region down to tier 1 as it is after the sentence; serve the sentence and read the release screen (what moved while you were inside) (criterion 8).
6. **The tier-5 warning.** Set Chequamegon Bay to tier 5 in the Law folder: the Bayfield paper's WANTED: DEAD OR ALIVE page fills the screen, the HUD chip turns to the noose, the chart marks the region MOST WANTED, the harbor master won't deal, and docking at Bayfield asks for F twice (criterion 6). Let the cutter take you: the gallows, then the end screen and the main menu's last run.
7. **The paper boy.** Dock at any port with a paper you haven't bought this edition and listen as the port screen opens: he cries it, a little louder when the story's about you. Buy the paper (2¢) and read your own headline (criterion 11).
8. **Frame times** (criterion 13): `?bench=water` on Medium and Low at `?harbor=bayfield` and `?harbor=washburn` by day and at 22:00, and `/bench/stream/` in each zone. Phase 3's budget is a p95 frame of at most 16.7 ms on Medium and never below 30 fps on Low.
9. **Criterion 14:** does smuggling carry real risk, and when you're caught can you see why?

#### 14.14.3 Open decisions for Jared

1. ~~**Does bail clear heat?**~~ **Decided 2026-11-08: yes.** Bail, like time served, brings the region down to tier 1 (§14.9's smaller call is reversed).
2. **Does the end screen look right?** Screenshots in the project files (`capture-jail/4-end-screen.png`).
3. ~~**The daylight chase** (criterion 5 above).~~ **Decided 2026-11-08: open the edge while you're gaining** (§14.14.5).
4. **Raspberry light and the anchorage** (criterion 2 above): leave the smuggler where she is (Michigan Island's keeper sees her instead), or move her anchorage to where Raspberry's keeper looks on.

#### 14.14.6 Fairer chase (2026-11-08, after Jared's playtest)

Jared found the encounter "overwhelming and not fun", and no way out in a zone like the Apostles. Three changes:

- **A slower, slower-firing cutter.** The *Morrill*'s engine speed is 9.5 kn (was 12; the alternative §14.6 decision 2 listed), and she fires a round every 9 s (was 6). The T1 now beats her on a broad reach from about 14 kn of wind on hand trim and 18 on auto-trim; she's faster in light air. Her sortie speed on the chart (`law_actors.json`, 10 kn) is unchanged. Tests: `tests/sailing.test.ts`.
- **She gives up a chase you're winning.** A pursued ship that holds more than 1,400 m ahead of her for 10 s is away: she gives it up, with her usual cooldown (`breakOffRangeM`, `breakOffS`; `gaveUp` with `why: 'outrun'`). It works in zones as well as arenas, so a zone chase in the Apostles ends by opening the range, by islands and shoals as before, or in the dark. In the arena at 20 kn the T1 now escapes in about 80 s from a forced meeting; at 12 kn on a broad reach it's still close and she catches you after her rounds slow you.
- **She's off somewhere else when you come out of the lockup.** After bail or time served, if the *Morrill* is lying at Bayfield or heading in, she's cast off and put a few hours out on her next sortie (`LawShips.awayFromPort`). Tested in `tests/morrill.test.ts`.

#### 14.14.4 Results

Pending Jared's playtest.

#### 14.14.5 The edge opens while you pull away (2026-11-08)

Jared's call on decision 3: a clean broad reach should be able to outrun the cutter by day. While pursued, the arena's edge now lets you go once you've been opening the range on the nearest hunter for 4 s (faster than 0.2 arena m/s, so a sea's yaw doesn't count); she closes again and it holds again (`OPENING_HOLD_S` in `src/sim/arena/arena.ts`, `holdBounds` in `gameplay/arena.ts`). The HUD says "Pulling away: sail on for the chart" near the edge. Leaving ends the arena as `left`, the pursuit ends, and the papers' escape story follows an hour later as before. Unit tested in `tests/arena-game.test.ts`.

The same chase again (20 kn, auto-trim, broad reach, the cutter dead astern):

| Start | What happened |
|---|---|
| 950 m, outside her gun | The range opens at about 0.4 m/s (19.0 against 18.5 arena m/s); she hails but never gets in range, the edge opens and the T1 sails off it at 65 s. Escaped |
| 600 m, inside her gun | The range opens a little for 20 s, then her rounds into the rigging from 40 s slow the T1 below her speed; at the edge she's closing and it holds. Caught at 100 s |
| 520 m (a forced meeting's start) | As before: caught at 100 s |

So by day the T1 on auto-trim outruns her only from outside 800 m; once she's firing, a 3% margin can't carry the rigging damage. Trimming by hand in the sweet spot (13.5 kn against her 12, 02 §10.2) should get away from closer in, and the playtest should try it. If that's still too hard, the forced meeting could start outside her gun (it starts at 520 m), or her fire could wait for a second warning: both are Jared's to call after playing it.

---

## Changelog
- v1.6: Harbor launches and bounty hunters move after 1.0 (§5.3 note, [00 §7.2](00-master-plan.md)).
- v1.5: Islanders as witnesses (Phase 9 piece Q, [11 §18.17](11-exploration-islands-secrets.md)): the `townsfolk` witness kind reports at its island's speed (§2.4).
- v1.4: Phase 7 as built (§14.6): the watch on foot, crimes ashore, minor arrests, the jailbreak and the jailer's debt; launches and lighthouse raids still to come.
- v1.4: A slower cutter, a chase she gives up, and her sent away from the lockup port (§14.14.6, Jared's playtest).
- v1.3: Bail clears heat to tier 1, as time served does (Jared's decision, §14.14.3 item 1).
- v1.2: The arena's edge opens while you pull away from the cutter (§14.14.5, Jared's decision).
- v1.1: Phase 5 piece I (§14.14): the exit criteria checked in the container, the laptop route, and four decisions for Jared (bail and heat, the end screen, the daylight chase, Raspberry light and the anchorage).
- v1.0: Phase 5 piece F built (§14.12): the four papers, headlines from events printed a few days late, Fame from the printing, the extra heat, Respectable Captain feats, the WANTED column, cutter sightings, the weather outlook, port storm signals and the tier-5 front page.
- v0.10: Phase 5 piece H built (§14.13): Wanted stingers, the cutter's whistle, engine, bell and gun, the lockup's door.
- v0.9: Phase 5 piece E built (§14.11): the harbor master's fines and bribes, the search on docking at tier 2+, posters, informants, the Wanted HUD, the report eye and the tier-5 warning.
- v0.8: Phase 5 piece C built (§14.10): the Morrill's sorties by Wanted, forced meetings by detection, inspection and pursuit, the shallows, the tier-5 tug, the hidden compartment.
- v0.7: Phase 5 piece D built (§14.9): capture, jail, bail, the rope and the run's end.
- v0.6: Phase 5 piece A built (§14.8): crimes, tiers, regions and law actors data, the crime pipeline, save v7.
- v0.5: Phase 5 scope proposal (§14): what Phases 3–4 change, deliverables, exit criteria, nine pieces, smaller calls and two decisions (what crimes exist, the sailing speed pass).
- v0.4: Phase 2 piece F: lights built from `data/lighthouses.json` ([14 §18](14-art-direction-asset-pipeline.md)); visual only.
- v0.3: Gap review: seven Wanted regions, Respectable Captain Fame, no disguise items, hideouts end pursuit, bail source from 12, MVP lockup at Bayfield, light characteristics and the Duluth life-saving station researched.
- v0.2: Decisions: six tiers, heat spread, no inspections at tier 0, no ship disguise (only replacing the ship), one jailbreak before execution, copycat rivals; removed company guards and the bank freeze.
- v0.1: Initial law plan: crime pipeline, severity, identification and ship profiles, report delays, regional tiers, decay and reduction, heat spread, Fame tiers and effects, Standing link, cutter behavior, harbor law, marshals, lighthouses (detection, raids, false lights, investigations), the detection model, capture outcomes, newspapers, data/state, Phase 5 acceptance.
