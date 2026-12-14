# 13 — UI / UX

Status: DRAFT v0.10 (decisions made; Phases 1, 3, 4, 5, 6 and 7 UI built)
Parent: [00-master-plan.md](00-master-plan.md)
Inputs: [01](01-tech-architecture.md) (Preact DOM overlay, input action map, budgets), the HUD and screen needs of every system plan (02–12), master plan (mouse and keyboard first, gamepad supported, stylized art, period flavor, sepia/newsprint UI idea)
Feeds: 14 (UI art assets, fonts), 15 (UI sounds), 17 (usability testing)

## Purpose

Define the look and behavior of every piece of interface:
- the visual language
- the HUD per game mode
- the full screen list
- interaction patterns and the notification system
- the chart and journal
- accessibility, localization readiness, and UI performance on the integrated GPU

---

## 1. Principles

1. **Period voice, modern clarity.** It looks like 1900 (charts, ledgers, newspapers, engraved icons) but reads instantly. Never sacrifice legibility for flavor.
2. **The world first.** The sailing HUD stays minimal. The lake, sky and ship carry most of the information (pennant, heel, telltales, wind streaks; [02 §9](02-arcade-sailing.md)).
3. **Always explain consequences:** heat, detection, risk of death, invalid placements. The player should never be confused about *why* something happened.
4. **Mouse and keyboard native:** hover tooltips, right-click actions, shift-click for bulk, scroll for quantities, full keyboard shortcuts. Gamepad is supported too (default map in `core/input.ts` `PAD_DEFAULT_BINDINGS`); menu navigation by pad is a later phase.
5. **Cheap:** a DOM overlay with no expensive CSS effects; it updates only what changes.

---

## 2. Visual Language

### 2.1 Motifs
| Context | Motif |
|---|---|
| Menus, journal, ledgers | **Logbook and ledger paper**: ruled lines, ink, a pasted-in clipping style |
| Chart mode | **Period nautical chart**: parchment, soundings, compass rose, hand-drawn coastlines |
| Newspapers, end screen, big alerts | **Letterpress newsprint**: woodtype headlines, columns, engravings |
| HUD instruments | **Brass and enamel instruments**: compass, barometer, a lead-line gauge, simplified and flat |
| Trade, shipyard, crafting | **Merchant's ledger** plus stamped labels and crate stencils |

### 2.2 Color tokens (draft; tuned with the art style in plan 14)
| Token | Use |
|---|---|
| `ink` (near-black brown) | Text on paper |
| `paper` (warm parchment) | Panels |
| `brass` (gold) | Highlights, best-angle band, selected items |
| `signal-red` | Danger: Wanted, damage, invalid, lethal choices |
| `lake-teal` | Water and navigation info |
| `fog-gray` | Disabled, stale info (old prices, old rumors) |
| `ember` (orange-red) | **Hot goods** marker ([05 §6.1](05-ports-economy-trading.md)) |

**Colorblind-safe rule:** every color signal also has a **shape or icon** (Wanted tiers, detection states, hot goods, validity).

### 2.3 Typography (decided: period type; open-license fonts only; final picks in plan 14)
- **Display / headlines:** a woodtype-style or bold old-style face (candidates: OFL fonts such as *Rye*, *Abril Fatface*, *Playfair Display*).
- **Body / UI text:** a highly legible serif (candidates: *Libre Caslon Text*, *Old Standard TT*, *IM Fell* for flavor accents only).
- **Numbers on the HUD:** a tabular-figure serif or a plain sans for quick reading.
- **Accessibility option:** swap all period fonts for a plain, high-legibility font.
- All fonts must be OFL or similar and listed in `CREDITS.md` ([01 §10](01-tech-architecture.md)).

---

## 3. UI Architecture

- **Preact + signals** DOM overlay above the canvas ([01 §2.2](01-tech-architecture.md)).
- UI **reads** simulation state through selectors and **dispatches** gameplay actions. It never mutates state directly ([01 §6](01-tech-architecture.md) import rules).
- **Screens and overlays map onto the mode state machine** ([01 §3.2](01-tech-architecture.md)): HUD layers per mode, plus overlay screens (trade, journal, etc.) that pause or slow gameplay as each mode defines.
- **Input focus:** opening any overlay releases pointer lock (on foot) and switches the input context. Closing restores it.
- **Scaling:** a UI scale setting (75–150%). The layout is designed at 1920×1080 and supported down to 1280×720, with safe-area anchoring for 16:10 and ultrawide.
- **Strings** are externalized (i18n keys) from day one, though the MVP ships in English only.

---

## 4. HUD by Mode

### 4.1 Sailing (minimal default)
```
┌──────────────────────────────────────────────────────────────────────────┐
│ [Wk of Jun 4, 1900 · dusk ☾]          ── N ─ NE ─ E ──          [Region ▲▲]│
│ [Barometer ↘]                         (compass strip)          [👁 report]│
│                                                                          │
│                                                                          │
│ [Pinned Ambitions ▸]                                                     │
│                                                                          │
│                                                     ┌────────────┐       │
│ [toasts…]                                           │  WIND RING │ 7.4kn │
│                                                     │  ⛵ + bands │ HALF  │
│ [Hull ▓▓▓▓░] [Rig ▓▓▓░░] [Strain !]  [Depth ▼ 4m]   └────────────┘ 🏮    │
└──────────────────────────────────────────────────────────────────────────┘
```
- **Wind ring** (bottom right): a ship icon, the wind direction, the red no-go zone, the gold best-angle band, and the trim sweet spot when manual trim is on ([02 §9](02-arcade-sailing.md)). Speed and sail level sit beside it.
- **Bottom left:** hull and rigging bars. The **strain** warning appears only when overpressed. **Depth** appears only in shallows.
- **Top:** date, time and moon phase, the compass strip, the **region Wanted indicator** (tier icons with distinct shapes; the tier-5 noose is unmistakable), and the **report-in-progress** eye with a timer ([06 §2.4](06-fame-wanted-law-lighthouses.md)).
- **Contextual:** the barometer (if owned), the lantern state, pinned Ambitions (collapsible), and the toast feed.
- **Aim mode** ([07 §3](07-combat-boarding-targets.md)): the arc preview and splash ring, the selected weapon and ammo, the reload ring per side, and a "steering locked" indicator on T1.
- **Target info** (when a ship is spotted or identified): name, class, flag, estimated cargo class, and a **morale/surrender** flag icon.
- A **HUD density** setting: **Minimal (default, decided)** / Full (always show everything) / Off (screenshots).

### 4.2 On foot ([08 §12](08-docks-district-stealth.md), [11 §3](11-exploration-islands-secrets.md))
- **Light meter** (a "light gem") and **noise ring** (bottom center).
- **Eye indicators** over NPCs (filling = suspicion, red = alerted) plus off-screen directional markers.
- Health. **Warmth** (winter, wet). Carry load. The tool belt (1–6).
- **Dawn countdown** (night ashore), interaction prompts (with hold-progress rings for picking, digging and building), the region Wanted indicator, the report eye.
- **Wildlife warning** cues (growl or howl direction markers) when relevant ([11 §3.2](11-exploration-islands-secrets.md)).

### 4.3 Chart mode ([03 §5](03-world-scale-chart-travel.md))
- A full-screen period chart with these layers:
  - coastlines and soundings
  - ports and lights (with light-tier rings at night)
  - **region heat tint**
  - weather (fronts, fog, ice)
  - rumor markers (the *Morrill*, with age and uncertainty circles)
  - **leads** (search circles)
  - fog of war
- **Course plotting:** click waypoints, drag to adjust, shift-click to insert. Shoal warnings. An ETA in game time, the weather along the route, and the **lookout setting** toggle.
- An **encounter popup** (card style) with the choices Engage / Avoid / Ignore and the odds and info shown.
- A **"chart locked: you are being pursued"** banner when detected.

### 4.4 Build mode ([09 §9](09-hideouts-building-crafting.md))
- A **palette** (left): category tabs, piece tiles (icon plus name), material and paint variants.
- **Cost panel** (right): the selected piece's cost, the total queued cost vs. available materials (hideout plus moored ship), and the estimated build time with the crew multiplier.
- A level indicator, grid toggle, undo/redo, blueprint save/load, and the **Build** button.
- **Validity tooltips** on the ghost ("Needs support below").

### 4.5 Combat & boarding
- The aim HUD (4.1), plus **damage numbers off by default, with a setting to enable them (decided)**, and a **casualty log** strip ("2 killed aboard the *Ada Bell*") ([07 §4.3](07-combat-boarding-targets.md)).
- **Boarding check panel** ([07 §6.2](07-combat-boarding-targets.md)): your strength vs. their defense (bars), with **Intimidate / Fight / Withdraw** choices showing success odds, expected casualties, heat impact, and the **player death risk** in red when present.

---

## 5. Screen List

| Screen | Source plan | Key elements |
|---|---|---|
| **Main menu** | 12, 16 | Continue (single run), New Run, Tutorial (§5.1), Hall of Captains, Settings, Credits and Licenses |
| **Character creation** | 12 §2 | Name, appearance (live 3D preview), background cards (perks, starting hideout and port, "harder start" tag), ship name, seed, permadeath confirmation |
| **Pause** | — | Resume, Settings, Journal, Save & Quit (autosave), Abandon run (confirm) |
| **Settings** | 01, 02, 03, 08 | Graphics preset and resolution scale, UI scale, HUD density, audio buses, **control rebinding**, gameplay (manual trim, tips, lookout default), accessibility (§9) |
| **Trade** | 05 §12 | Port goods, buy/sell prices, your hold (hot goods marked), last-seen prices elsewhere, capacity bar, quantity slider |
| **Fence** | 05 §6.2 | The rate offered per item, the fence's weekly cash, an informant risk hint |
| **Contracts board** | 05 §5.2 | Available contracts (pay, deadline, deposit, company), Standing per company and port |
| **Shipyard** | 10 §12 | 3D preview, hull comparison, trade-in breakdown, upgrade slots (drag-drop), costs and install time |
| **Cosmetics editor** | 10 §7 | Paint, trim, figurehead, nameboard, flags, sails, with a live preview |
| **Storage transfer** | 09 | Hold ↔ hideout storage (two columns), cash ↔ strongbox, hot-goods cooling timers |
| **Crafting station** | 09 §7 | Recipes (available or missing inputs), queue, passive production status and caps |
| **Journal** | 11 §11, 12 | Tabs: **Logbook** (auto-written story), **Leads & Legends**, **Ambitions**, **Contracts**, **Rumors**, **Prices ledger**, **Discoveries & Curios**, **Guide** |
| **Newspaper reader** | 12 §6 | A front-page layout per paper: headlines, WANTED, shipping news, prices, weather, ads |
| **Dialog / vignette** | 12 §5 | A portrait card plus text plus choices (saloon talk, events, keeper visits, parley) |
| **Poker table** | 12 §5.3 | A simple card table: hand, bets, opponents' tells, cheat action |
| **Looting** | 07 §7.1 | Target manifest ↔ hold, a "valuables first" quick-grab, a time-pressure meter |
| **Aftermath** | 07 §7.2 | Let go / Disable / Set adrift & scuttle / Sink, each with its heat and witness consequences |
| **Abandon ship** | 02 §6.5 | Survival risk rating (shape plus color), confirm |
| **Tier-5 warning** | 06 §3.2 | A full-screen "WANTED: DEAD OR ALIVE" newspaper page, shown once per region |
| **Jail** | 12 §8.1 | Sentence, bail options (send word / fence), jailbreak option ("ONE CHANCE" at tier 5) |
| **While you were inside** | 12 §8.1 | A summary of world changes on release |
| **End of run** | 12 §9 | The front-page obituary or epilogue, run summary, **logbook export**, return to menu |
| **Hall of Captains** | 12 §9 | Past runs: name, nickname, epitaph, summary |
| **Loading** | 03 §7 | Period transitions (a chart unrolling, a newspaper page, a fade to fog) plus tips |
| **First Week checklist** | 12 §3 | A journal page plus a small HUD tracker |
| **Tutorial** | §5.1 | The lesson list on the main menu; in a lesson, a card on the HUD with the step, how to do it and how far off its buoy or flag lies |

### 5.1 Tutorial (decided 2026-11-29)

An optional tutorial on the main menu, apart from the run: it never replaces the First Week (12's "no forced tutorial" stands), and nothing in it is saved. Each **lesson** is a scenario of its own, opened in a fresh world on a fixed seed (`sim/tutorial/world.ts`) that is never saved, so the captain's run in the save is left exactly as it was: no run slots, no last run, no Hall of Captains. A lesson's death or abandon starts it over, and so does being taken by the watch ashore (no lockup).

- **The area.** The tutorial waters round **Hermit Island** in the Apostles: its quarry site is nobody's start, so it's unclaimed in every new world. The fight is an open-water arena of its own, and the burglary is Bayfield's waterfront at night.
- **Scenarios** (`sim/tutorial/lessons.ts`). A lesson sets the boot's URL switches as a dev jump does (weather, wind, clock, `?encounter=`), where she lies (hove to at a point, at anchor in the site's anchorage, landed on the site, or tied up at a town's pier and on foot on it), her hold, guns, powder and stores (a cosh, lockpicks), and the buoys and flags laid for it. A new lesson is one entry in `LESSONS`; `?tutorial=<id>` opens one straight from the address bar.
- **Steps** tick themselves off from the game's events (by name, with a test of the payload) or a probe of the game read four times a second (the mode, the ship's speed, sail and anchor, ashore or in the boat, aim mode, the site's pieces, the marks, and on foot the gait, the light gem, the tool in hand and what's carried). The watch's tool and heist events ashore aren't on the bus, so the district hands them to the lesson too. A step that names a mark gives its distance and compass point on the card, and a buoy or flag glows; a mark can also be a man of the watch, a door or your gangway, given on the card only.
- **Lessons:** Sailing (make sail, steer for a buoy, tack, run down toward an anchorage, take in sail, put out the sweeps and row her up to the buoy, anchor), The rowboat (into the boat, row to the beach, step ashore, walk to a flag, shove off, back aboard), Taking a ship (aim mode, a warning shot, keep firing until a fish tug strikes, board, loot, the aftermath) and Building a hideout (build mode, a foundation, shelving, Build, leave build mode, stash goods), and Sneaking and stealing (Bayfield at midnight: crouch in the dark, the cosh in hand, knock out Hollister's warehouse watchman, carry him off and hide him, pick the warehouse lock, lift a crate of fish and carry it aboard; the bribe is told in its closing words, since a constable may refuse).
- **The card** sits first among the trackers on the left, with Restart and Lessons, and **Next** once the lesson's done. The pause menu offers Restart lesson and Leave the tutorial in place of Export run and Abandon run. Lessons go back to the main menu on its lesson list.

---

## 6. Interaction Patterns

- **Quantities:** a slider plus mouse wheel. **Shift-click** = move all, **Ctrl-click** = move one, **right-click** = context menu (sell, stash, drop, inspect).
- **Tooltips** everywhere, with **stat deltas** and a plain-language effect ("+5% speed at all sail levels").
- **Confirmations only for irreversible or high-stakes actions:** abandoning ship, a Fight with death risk, attacking the cutter or law, killing actions (the first time per run), deconstructing large structures, abandoning the run, the tier-5 jailbreak. Never for routine actions.
- **Esc** closes the top overlay. **Tab** cycles tabs in a screen. Common screens have hotkeys: **J** journal, **M** chart, **B** build, **I** inventory/hold.
- **Lists** are sortable and filterable (trade by profit, journal by type).
- **Hold-to-confirm** for dangerous single-key actions (e.g., hold **F** to scuttle).

---

## 7. Notifications

| Priority | Examples | Presentation |
|---|---|---|
| **Critical** | Wanted tier up, report filed, storm warning, hull critical, warmth critical, ice cracking, pursuit started, tier-5 reached | Banner (center top) plus sound; it persists until acknowledged or the condition clears |
| **Important** | Ship surrendered, contract due soon, legend step complete, rival sighted, production done | A toast (left) with an icon; auto-dismisses; logged |
| **Ambient** | Price seen, rumor added, journal updated | A small journal pip; no toast |

- **Anti-spam:** bundle repeats ("3 rumors added"), throttle per category, and turn tips off once you've seen them.
- Everything important is also written to the **Logbook**.

---

## 8. Chart & Journal Details

### 8.1 Chart rendering
- A 2D canvas (or an orthographic three.js layer) drawing coastline polygons from the chart data ([03 §8.2](03-world-scale-chart-travel.md), step 9), sounding numbers, period labels and icons, over a parchment texture.
- Layers are toggleable. Pan and zoom with mouse drag and the wheel.
- **No minimap (decided).** Navigation uses the world itself (landmarks, lights, compass, depth) and the chart (**M**). That fits the world-first principle and saves a render pass.

### 8.2 Auto-written logbook (decided)
- Events generate **period-voice entries**: *"Wk of June 4, 1900. Took the schooner* Ada Bell *off Sand Island at dusk; her crew set adrift in fair weather. No lives lost."*
- Templates come from event data (§5 of plan 12). Entries are the basis of the **logbook export** at the run's end.
- The player can **add their own notes** (free text).

---

## 9. Accessibility

| Option | Notes |
|---|---|
| UI scale and HUD density | §3, §4.1 |
| **Plain font mode** | Swaps the period fonts |
| **Colorblind modes** | Palette presets; shapes are always paired with color |
| **Captions for audio cues** | Foghorn direction, guard shouts, growls and howls, gunshots (with direction) |
| **Reduce motion** | Camera roll (off by default), screen shake, the knockdown lurch intensity |
| **Photosensitivity** | Limits lightning flash intensity and frequency |
| Brightness / gamma | Night readability ([04 §9](04-water-weather-seasons.md)) |
| **Hold vs. toggle** | Crouch, aim, spyglass, run |
| **Full key rebinding** | Through the input action map |
| Pause anywhere | Except a brief autosave write (instant) |
| Text speed / auto-advance | For dialog vignettes |

**Built (Phase 10, 2026-11-24).** A new Accessibility tab in Settings has the interface size (85–150%, a CSS `zoom` on the UI root, with the menus' viewport limits divided by it), the plain font (the system sans for `--serif`), colour-blind palettes (red-green moves the warning red family to a magenta, read as blue against the brass; blue-yellow deepens it to a crimson and greys the brass; the chart's red follows), reduce motion (the interface's animations and transitions go still and the camera stays level whatever the roll setting), gentle lightning (one soft pulse at most 30% bright, 15 s apart at least, no return stroke) and brightness (the tone mapper's exposure, 60–160%). The Controls tab now rebinds keys on foot and on the chart as well as at the helm, and has hold or toggle for crouch and run (an `InputMapper` latch) and hold to aim. Captions (Sound tab) and the spyglass toggle (Camera tab) were already in. Settings saved before this gain the defaults. The keys named on screen follow the bindings (`src/ui/keys.ts`): the key chips (the HUD's M, P, Z, G, the foot prompt, the aim keys, the tool belt) read the bound key, and the prompts and notices, written with the default letters ("F board her", "Hold F", "(X, or F at a berth)"), have each rebound letter swapped where a key stands in them, by context (C is the shot at the helm and crouch on foot). **Still open:** text speed doesn't apply (there's no typed-out dialog); and the world itself isn't recoloured for colour blindness, only the interface and the chart.

---

## 10. UI Performance (integrated GPU)
- **No backdrop blur, heavy shadows or large animated filters.** Paper textures are static images.
- HUD numbers update at **≤ 10 Hz**. Gauges are small SVG elements or one small canvas, using CSS transforms only (no layout thrash).
- **Signals-driven** fine-grained updates; nothing re-renders every frame.
- Overlays mount on demand. Big lists are virtualized (journal, logbook).
- Budget: UI ≤ 1 ms main-thread per frame during gameplay.

---

## 11. Settings Storage
UI and settings preferences are stored **outside the run save** (a separate IndexedDB/localStorage key; [16](16-save-persistence.md)), so they survive permadeath. The Hall of Captains is stored the same way.

---

## 12. Phasing
| Phase | UI scope |
|---|---|
| 1 | Sailing HUD v1 (wind ring, speed, sails, hull/rigging, depth, clock), settings (graphics presets, resolution scale, key rebinding basics), dev overlay |
| 3 | Chart mode, encounter popups, lookout setting. Piece D (2026-10-31): the chart HUD as a logbook card with the ETA, Set sail, Undo, Clear and Heave to, the encounter card, the lookout setting in the settings store, "Take to the chart" at the soft edge and the "chart locked" banner ([03 §24](03-world-scale-chart-travel.md)) |
| 4 | Main menu, character creation, trade, contracts, shipyard, storage transfer, journal v1 |
| 5 | Wanted indicator, report eye, tier-5 warning, jail screens, newspaper reader v1, end-of-run screen |
| 6 | Aim HUD, target info, boarding panel, looting, aftermath |
| 7 | Stealth HUD (light meter, noise, eye indicators, dawn countdown) |
| 8 | Build mode UI, crafting, notifications polish |
| 9 | Full journal (legends, curios), poker, Hall of Captains, logbook export |
| 11 | Accessibility pass, visual polish, usability testing |

**Phase 1 as built (2026-10-25, piece G).** Preact 10 and `@preact/signals` mount on `#ui` above the canvas (`src/ui/mount.tsx`). The HUD (`ui/hud/`) follows §4.1: the week, clock and moon top left, a compass strip top center, the wind ring with speed, sail level (set → ordered while changing) and state chips bottom right, and hull and rigging bars bottom left with strain (only above 5% on Minimal) and depth (only when the hazards flag shallow water, under 2× draft; red under draft + 1 m). The ring puts the bow up, the wind arrow at the true wind angle, the red no-go zone ±40° either side of it, the gold band where the polar is within 5% of its best (90–145° for the T1), and, with manual trim, the sheet against its sweet spot. Snapshots are sampled at 10 Hz (`ui/hud/model.ts`). The settings screen opens with Esc or the Settings button and pauses the tick (the `pause` overlay): Graphics (preset, resolution Auto or 100/85/75/60/50%, HUD density), Camera & sailing (swing back, roll with ship, spyglass hold or toggle, camera speed, manual trim), and Controls (sailing rebinding; a new key replaces the primary binding, keeps the arrow-key alternative and is taken off any other sailing action; Esc can't be bound). Fonts are system serifs until plan 14 picks the open-license faces.

**Phase 4 piece B as built (2026-11-01).** The port screen opens when the ship docks at a port's pier and pauses the game: the port's name, the week and the purse, a tab per built service (Market, Chandlery) and the Ledger. The Market tab is the §5 Trade screen on merchant's-ledger paper: goods grouped by category with buy and sell prices, stock, CU aboard and the best known sale elsewhere (stale prices in `fog-gray` with their age), the hold beside it with a capacity bar and hot goods marked with an `ember` diamond, and a quantity slider panel (the wheel moves it; shift-click trades all, ctrl-click one, §6). Esc goes back aboard docked, a HUD button and **P** reopen the screen, **F** casts off, and **J** opens the ledger: a tab in port and journal v1 at the helm, with prices by port and by good, contracts, rumors and Standing ([05 §18](05-ports-economy-trading.md)).

---

**Phase 4 piece C as built (2026-11-02).** The main menu comes up before the game boots: a title card over a dawn sky with Continue (the saved captain, ship, place, week and purse beside a portrait), New run and Settings (the game's settings screen; volumes kept in storage until the mixer starts). New run over a saved run asks first. Character creation is one logbook page: captain's name, schooner, run seed, eight likeness presets and six background cards (port, "harder start" in `signal-red` text as well as color, money and cargo, hideout, both perks with "from phase N" on the ones that wait). The First Week is a page at the top of the journal and a small enamel tracker under the barometer with the next step and its hint, which can be put away ([05 §19](05-ports-economy-trading.md)).

**Phase 4 pieces E–K as built (2026-11-01 to 11-03).** The port screen gained a tab per service the port has: Freight (the agent's board, one line per contract with its pay, deposit, due time and Standing), Saloon (a round, and what's said with its teller and how far to trust it), and Shipyard at Superior, Duluth and Ashland (the T1 and T2 side by side with the trade-in, and the upgrades by slot). The chandlery gained repairs and instrument fittings. Moored at Stockton, the Stockton Stash screen moves cargo and cash both ways and offers lying at anchor until dawn, dusk or a shift of wind. The island smuggler's screen trades by lantern light. Hot and contraband lots carry an `ember` diamond in the hold and can be offered on the quiet. The ledger's pages are prices by port and by good, Contracts, Rumors and Standing (with your receivers), and the journal and the chart can stay open while the ship sails on (Settings → Camera & sailing) ([05 §20–24](05-ports-economy-trading.md)).

**Phase 5 as built (2026-11-04 to 11-08, [06 §14.8–14.14](06-fame-wanted-law-lighthouses.md)).** The HUD's top right carries the regional Wanted chip (an empty ring for Clean, a shield with one to four pips, the noose for Most Wanted, which turns the chip heavy and red and says capture means the rope; shown from tier 1 on Minimal, always on Full) and under it the report eye with who's carrying word, where to and a game-time timer. The detection eye says "Watched by…", "Seen by…" or "Known to…" with the watcher's name (hidden while moored and Clean; neutral at sea until Wanted, pursued or the cutter watches, then a double red border, a "!" and "can name you"; a tooltip says what it means), and the lantern chip "Lantern lit" or "Running dark". The chart marks each region at tier 1+ in red pencil and Most Wanted with a noose, and its card has the law lines. The port screen gained the Harbor tab (the region's tier and heat bar, the fine or bribe, reports still on their way, posters and informant risk, a WANTED badge in the header) and the Papers tab (pick a paper, its masthead and lead, buy it for 2¢ to read the front page in newsprint with the WANTED column, the cutter sightings and the weather). The ledger's Standing page is Standing & law. Full-screen: the cell, the release summary and the gallows, the tier-5 WANTED: DEAD OR ALIVE front page, and the end of the run's front page, summary and logbook export, with the last run on the main menu. Docking in a Most Wanted region asks for F twice. All checked by unit and e2e tests in the playtest; the indicator's and the end screen's looks are Jared's.

**Phase 6 as built (2026-11-08 to 11-09, [07 §14.8–14.14](07-combat-boarding-targets.md)).** Tab at the helm is aim mode: the camera goes to the gun, a dotted arc and a splash ring lay the shot on the water (cut short at night and in fog), and the aim HUD at the bottom shows the gun, its shot, reach, the barrel's tilt on the roll, powder, a load ring per mount and "Steering locked" on a T1. The target card names the ship within sight with her class, range, her captain's phase and nerve with the latest reason, hull, rig and engine, crew killed and wounded, colors struck and hawser. A struck ship flies a white flag (made bigger and self-lit in the playtest). F alongside opens the boarding panel: strength against defense, Intimidate, Fight and Withdraw, each with its odds and, at bad odds, the death chance before you commit; then her hold against yours with the cash box and valuables first, a quick grab and the clock; then the four aftermath cards with each one's report time and the boat's death chance. The port screen has a Back room tab after dark (the fence and the shady shipwright). The logbook is the combat log. Foundering shows "She's going down: F abandon ship" and a landing screen. The chart and ledger list wrecks; the ledger's Standing & law page lists company grudges. All checked by unit and e2e tests; their looks, and the full-screen WANTED page opening mid-fight when you fire on the cutter (07 §14.14.3), are Jared's.

**Phase 7 as built (2026-11-10 to 11-15, [08 §20](08-docks-district-stealth.md)).** Ashore, the bottom of the screen carries the stealth HUD: the light gem with its word (Hidden, In shadow, Lit, Exposed) and the noise ring with its word (Silent, Quiet, Loud, Very loud), and beside them what a guard would make of you if he saw you ("Suspicious if seen: Trespassing"). An eye stands over each guard who has noticed something, filling as his meter does and changing as he grows suspicious, searches or gives chase, and pins to the screen's edge when he's out of view; "Pursued!" replaces the words while he's after you. At night the top of the screen counts down to dawn. Prompts sit above the gem with their key, and a ring that fills for the held ones (picking, forcing, lifting, binding); a prompt that can't be done says why. The tool belt (1–5) shows the cosh, rope, knife, whiskey and purse, the pistol and rifle when you have them, and what you're carrying; health is at the bottom left with the cold-water warning. A banner under the clock names the jailbreak's state. Sounds off screen are captioned with who spoke ("Constable: \"Hey! Stop!\""). At a counter the port screen opens on that shop's one tab with **Leave** for **Cast off**, the fence's table opens the back room, and the jail screen's **Break out** starts the lockup. M ashore opens the chart to look at only. Not built: the lean and peek hints (leaning and peeking aren't in).

## 13. Cut List
1. 3D preview in character creation (use 2D portraits).
2. Player-written journal notes.
3. Animated loading transitions (static images).
4. Sortable and filterable lists (fixed sort only).

*Not cuttable:* clear Wanted, detection and risk feedback; boarding odds display; confirmations for lethal and irreversible actions; key rebinding; colorblind-safe shapes; captions; the chart; the journal and logbook; the end-of-run front page.

---

## 14. Open Questions

All resolved.

### Decisions
| Date | Decision |
|---|---|
| 2026-10-21 | **Period typography** (woodtype and newsprint headlines, a legible serif body, a plain-font accessibility option). |
| 2026-10-21 | **Minimal HUD** by default. |
| 2026-10-21 | **No minimap.** |
| 2026-10-21 | **Auto-written period-voice logbook**, exported at the end of a run. |
| 2026-10-21 | **Damage numbers off by default**, with a setting to enable them. |
| 2026-11-29 | **An optional tutorial on the main menu** (§5.1): short lessons, each a scenario in a world of its own that's never saved, round Hermit Island. The First Week stays the in-run guide. |

---

## Changelog
- v0.12: §5.1 the tutorial: a lesson list on the main menu, lessons as scenarios in a throwaway run round Hermit Island, and the lesson card on the HUD (2026-11-29).
- v0.11: Phase 10: the accessibility pass (§9): interface size, plain font, colour-blind palettes, reduce motion, gentle lightning, brightness, hold or toggle, and rebinding on foot and on the chart.
- v0.10: Phase 7: the stealth HUD (gem, ring, conduct, eyes, dawn countdown), prompts with hold rings, the tool belt, shop counters, the jailbreak banner and the look-only chart (§12).
- v0.9: Phase 6: aim mode and the aim HUD, the target card, the white flag, the boarding panel, looting and the aftermath, the back room, abandon ship, wrecks and grudges in the ledger (§12).
- v0.8: Phase 5: the Wanted chip and report eye, the detection eye and lantern chip, the chart's law marks, the Harbor and Papers tabs, jail and release, the tier-5 front page and the end of the run (§12).
- v0.7: Phase 4 pieces E–K: freight, saloon, shipyard, stash and smuggler screens, the ledger's pages, and sailing on with the journal open (§12).
- v0.6: Phase 4 piece C: main menu, character creation and the First Week tracker built (§12).
- v0.5: Phase 3 piece D: chart HUD, encounter card, lookout setting and chart locked banner built (§12).
- v0.4: Phase 1 HUD v1 and settings screen built (§12).
- v0.3: Gap review: removed the stale minimap mention in §2.1; §11 links to plan 16 directly.
- v0.2: Decisions: period type, minimal HUD default, no minimap, auto-logbook, damage numbers off by default (optional).
- v0.1: Initial UI/UX plan: principles, visual language (motifs, color tokens, open fonts), Preact architecture, HUD per mode (sailing, on foot, chart, build, combat), full screen list, interaction patterns, notification priorities, chart and auto-logbook, accessibility, UI performance budget, settings storage, phasing.
