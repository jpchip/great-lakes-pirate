# 18 — Winter Warehouse Jobs

Status: v0.7, pieces A to H built (concept approved by Jared; mild winters still offer work and the jobs ship before 1.0, decided 2026-12-09; numbers balanced by the winter-hand bot in piece H, so the flags are cleared; the playtest in `plans/18-playtest.md` is Jared's to run)
Parent: [00-master-plan.md](00-master-plan.md)
Inputs:
- README "What you'll do" table, Winter row: "…warehouse jobs…" (promised, not built)
- [04](04-water-weather-seasons.md): harbors frozen in, freeze-up and ice-out per port, lay up
- [05](05-ports-economy-trading.md) §5.2, §8.2, §22: Standing per port and company, company grudge, contract balance ($118–122 a real hour on the legit path, the $150/h and $150/game-day ceilings)
- [06](06-fame-wanted-law-lighthouses.md): crimes, witnesses, delayed reports, regional heat and tiers
- [08](08-docks-district-stealth.md) §5, §7, §8, §21: watchmen beats, locks and containers, carrying crates, the Bayfield and Duluth districts
- [11 §18.15](11-exploration-islands-secrets.md): winter on foot (warmth, the ice road, ships frozen in post no watch)
- [12](12-sandbox-events-character-failure.md): events, letters, ambitions, logbook
- [16](16-save-persistence.md): optional slices, versioning

Feeds: 13 (Warehouse tab, tally sheet), 15 (shift cues), 17 (tests, balance harness)

## Purpose

Give the frozen months a third option between "risk the ice" and "skip to spring": take honest work in a company warehouse at Bayfield or Duluth. It pays a small wage and some Standing, and it puts you inside the building. You learn the watchman's rounds and where the good stock is kept, which sets up a night theft, or a crate quietly "lost" from the tally and sold in spring. Take too much and the foreman starts counting behind you. His word reaches the law when the lake opens.

Today, laying up at a frozen harbor only skips time to ice-out (`layUp`, `src/gameplay/port.ts`, `src/main.ts`). This plan gives that stretch something to do.

---

## 1. Goals

1. **Keep the README's promise cheaply.** A shift is one short screen (a tally sheet) and a skip in time. The on-foot part reuses carrying, guards and locks that already exist.
2. **Fit the "two faces" pillar.** The honest hand and the inside man are the same job; the player chooses how far to take it.
3. **Make consequences delayed and fair.** Suspicion is shown in words. Heat is queued as a law report that lands at the port's ice-out, using the existing `reportAt` path, so the player can see it coming in the Harbor tab and can still head it off.
4. **Reuse, don't build.** Use the stealth and district guards, `heist.ts` crates and doors, `rollContents`, the ledger, Standing and grudge, `commitCrime`, `addWitness` and `interceptReport`, the ice season, the shop-mark pattern and an optional save slice.
5. **Keep it pure and seeded.** Manifests, the foreman's recount and the season window are pure functions of (run seed, job, game day), like contract boards and the ice. Only what the player did is saved.

## 2. Non-goals

- No general employment system, and no summer jobs. It runs in winter only, at warehouses with a built district.
- No new district art beyond a few marks and props, and no new warehouse interiors.
- No new guard AI states. "Knowing the rounds" is information and HUD, not changed behaviour.
- Companies still don't arm up (05 decision). The foreman's only weapons are wages, firing, grudge and the delayed report.
- No disguise mechanics (08 decision stands). Being known to the watchman is a risk, not a disguise.
- No jobs at the ports without a walkable district in 1.0 (00 §7.2).

---

## 3. Where and for whom

A game day is a calendar week (`CALENDAR_DAYS_PER_GAME_DAY = 7`, `src/core/time.ts`), so a winter at a frozen port is only about 14–20 game days. One shift is "a week's work", one per game day.

| Job id | Port / district | Building(s) (layout ids) | Employer | Foreman's counter mark (new) | Ships in |
|---|---|---|---|---|---|
| `job.hollister` | `port.bayfield` / `district.bayfield` | `hollister_warehouse`, `packing_house` | `company.hollister_fish` | `shop.hollister_foreman` (on the wharf by the warehouse door) | Piece B |
| `job.freight_house` | `port.duluth` / `district.duluth` | `freight_house` | `company.northern_range` | `shop.freight_foreman` | Piece B |
| `job.transit` | Duluth | `transit_warehouse` | `company.bellwether_transit` | `shop.transit_foreman` | Piece G |
| `job.flour_house` | Duluth | `flour_house` (Zenith Flour & Feed) | none: port Standing only, no grudge | `shop.flour_foreman` | Piece G |
| `job.transfer` | Bayfield | `dock_warehouse` | `company.northland_packet` | `shop.transfer_foreman` | Cut-list candidate |

Existing marks reused (`data/districts.json` targets, `data/districts/*.json`):

- **Bayfield.** Watchman posts `post.hollister_warehouse`, `post.packing_house`, `post.dock_warehouse`. Loot marks `loot.0` and `loot.3` (`loot.fish_warehouse`), `loot.2` (`loot.packing_floor`), `loot.1` (`loot.freight_shed`). Gangway `gangway.fish_pier`. Tier 1 locks.
- **Duluth.** Posts `post.freight_house`, `post.transit_warehouse`, `post.flour_house`, `post.coal_office`. Loot `loot.freight_0/1` (`loot.freight_shed`), `loot.transit_0/1` (`loot.merchandise`), `loot.flour_0` (`loot.flour_store`). Gangway `gangway.merchandise_dock`. Freight house and transit warehouse are tier 2, the flour house tier 1.

**Who can be hired** (checked by the foreman, like a freight agent's refusals):

- the harbor is in its job window (§4);
- Wanted tier in the port's region is under 2 ("the police would know you");
- company grudge is under 50, the line at which its agents stop offering contracts (07 §14.12);
- the company isn't burned by contract theft;
- you aren't barred from this job (§7.4);
- for Hollister, no feud at the `refuses` stage or later (`feud.hollister`).

## 4. Winter-only gating and laying up

- **Window.** A job is open while `gameIce.harborClosed(port)` holds, from freeze-up to ice-out. The ice is a pure function of seed and date, so nothing is saved for it. The season key is the winter's year.
- **Mild winters (decided 2026-12-09: they still offer work).** Bayfield's harbor shelter is 0.82, and `closeAndOpen` may return no `closeAt` in a mild winter. When the harbor never closes, the job runs Dec 20 to Mar 31 anyway ("navigation's done for the season"), and the report in §7.4 lands on Mar 31 instead of at ice-out. The dates live in `jobs.json` `mildWinter`.
- **Getting there.** You must be at the port: the ship frozen in at its dock, or on foot over the Bayfield–La Pointe ice road.
- **Shift hours.** Shifts start 7:00–12:00 and end at 18:00 the same game day. One shift per job per game day. The warehouse locks at 19:00, so the night after a shift is the inside man's night.
- **Laying up.** The Harbor tab's frozen block (`src/ui/port/Harbor.tsx`) gains a line when the port has an open job ("Hollister's foreman is taking on hands for the winter") and a link to the Warehouse tab. It also gains **Work the winter through** beside **Lay up until the ice goes out**: it batch-works the remaining weeks honestly at 75% of the wage, with no tally bonuses and no knowledge, then does what `layUp` does today. Laying up with lost crates still hidden warns that "the spring count will find them" (§7.3).
- Sleeping at a hideout until ice-out is unchanged.

---

## 5. Starting and working a shift

### 5.1 Two doors into the same screen

1. **On foot (preferred).** Walk to the foreman's `shop` mark by the warehouse door. `shopPrompt` (`src/gameplay/onfoot/shops.ts`) gets a `'jobs'` case: "Ask Mr. Aho for a week's work", or the refusal text. F opens the port screen on a new **Warehouse** tab under the building's name, like any counter. The foreman's mark stands outside the door, because buildings without `opens` count as private in `layoutConductMap` and you would trespass by day.
2. **Port screen.** At a port with an open job the Warehouse tab is listed like Freight or Cards, reached from the Harbor line. Players who don't walk lose nothing.

### 5.2 A shift, moment to moment (about 1 real minute)

1. **The bill of lading.** The tab shows this week's job from `rollManifest(seed, job, day)`: 3–5 lines of goods drawn from the job's loot tables, each with a billed count of 3–12.
2. **The tally sheet.** For each line you enter your count with a stepper (keyboard, pad or pointer). About 70% of lines match the bill, and about 30% are off by ±1–2 (the teamster's mistake). No timer, for accessibility.
3. **Put one by (the skim).** Each line has a toggle, "Write it one short and set the crate aside": at most 1 per shift at Bayfield and 2 at Duluth. Skimming from a line that really was short (and that you caught) halves its suspicion.
4. **The latch is not on the sheet.** It is earned on foot in the carry stage (step 6), once you know the rounds (§6).
5. **Sign the sheet.** The result shows wage, bonus, Standing and the foreman's word. If you skimmed, the recount roll follows (§7.2). Time then passes to 18:00 through `passWorldTime`.
6. **The carry stage (piece E; core, decided 2026-12-09, and the only way to set the latch).** The foreman sets you 4 crates to carry from a `job.pickup.*` mark to a `job.stack.*` mark. It reuses the crate in arms and carry speeds from `loot_tables.json` and `crate-mesh.ts`, flagged as work: no `ItemStolen`, no `takeStock`, no `loot` conduct inside working hours. +$0.50 a crate and double toward knowledge. **Setting the latch:** once you know the rounds, the last stack leaves you by the side door. Hold F there to slip the bolt (a second or two, out of the watchman's sight, or he sees you and the shift ends with a warning and no bonus). The door then stays unlocked that night. A port-screen shift (no walking) never sets it. After a perfect sheet the foreman lets you skip the carry for that shift: full wage, but no latch and no extra knowledge that night. The Fisherman background earns +$1 a shift at Hollister's.

### 5.3 Wages and Standing (balanced in piece H)

| Job | Wage a week | Perfect sheet | Caught the teamster's error | Raise after 4 honest shifts |
|---|---|---|---|---|
| Hollister (Bayfield) | $6.00 | +$0.50 | +$1.00 and −5 suspicion | +$0.50 |
| Northern Range freight house (Duluth) | $7.00 | +$0.50 | +$1.00 and −5 suspicion | +$0.50 |
| Bellwether transit (Duluth) | $7.00 | same | same | same |
| Zenith flour house (Duluth) | $6.50 | same | same | same |

The carry stage pays 25¢ a crate (4 crates: $1 a shift). The Fisherman perk at Hollister's stays +$1 a shift.

- A wrong line (an honest error) docks $1 and voids the perfect bonus. No suspicion.
- **Standing:** +2 with the employer per honest shift, +1 with the port every second shift, capped at 40 with the company. That still crosses the company-tier contract line (20–25, 05 §22), so an honest winter opens Hollister's or Northern Range's better contracts for spring. The flour house gives port Standing only.
- **Why these numbers:** 1900 laborers earned about $1.25–1.75 a day, and a T1 voyage makes $20–60 (05 §5.3). A frozen winter is 14–20 shifts, so honest pay is about $100–200: worth doing, not a rival to sailing. `src/sim/jobs/harness.ts` plays whole winters (honest, batch, skimming, latch-and-rob) and `economy-balance.test.ts` holds the results to $100–220 and Work the winter through to at most 75% of that. Piece H cut the first-draft wages (a 20-week honest winter paid $246 to $286, over the ceiling at every job).
- Pay goes to the purse (cash on hand, 05 §2).

---

## 6. The inside man: what you learn

Knowledge is per job (all its buildings) and per winter.

| Knowledge | Learned | What it does at night | Implemented through |
|---|---|---|---|
| **The rounds** | After 2 shifts (1 if you carried) | The job's watchman always shows on the stealth HUD's off-screen markers, with his name. The journal gets his beat in words. | HUD marker flag per guard id; journal entry from `beatRound` in `district-guards.ts` |
| **The stock** | After 3 shifts | The journal and container prompts name what each loot mark holds for the current stocking. Lifting takes the dearest good first. | `rollContents(table, seed, cycle, season)` is pure, so nothing extra is saved; a small `heist.ts` lift-order option |
| **The latch** | Any carry-stage shift once the rounds are known, by slipping the bolt at the side door | That night the job's door is unlocked: no pick, no click, no forced-lock evidence. | Write `state.districts[d].doors[doorId] = {how:'picked', night}` when the bolt is slipped; `heist.ts` already treats it as unlocked |
| **Your face** (downside) | From the first shift | That watchman recognises you at full Fame when he gets a clear look: seen at night, you're named, not "someone". | Per-guard recognition override in `stealth.ts` |

**Expiry.** Knowledge expires at ice-out + 1 game day. The first spring night is the last chance. Being fired ends it at once, except your face.

**Shown in** the journal ("What you know at Hollister's", with an expiry date), the Warehouse tab, and a notice when each item is learned.

---

## 7. Skimming, the foreman's suspicion and what follows

### 7.1 The meter (0–100 per job per winter; shown only in words)

| Suspicion | Word | Effect |
|---|---|---|
| 0–29 | "Trusted" | none |
| 30–59 | "He's counting behind you" | skim suspicion ×1.5; one notice |
| 60–99 | "Docked" | wage ×0.75; **the report is queued** (§7.4); optional foreman's letter |
| 100, or caught | "Let go" | **fired** (§7.4) |

| Source | Change |
|---|---|
| A skim | +15 |
| Each further skim in the same stocking (2 game days) | +10 |
| Skimming a line billed at 3 or fewer | +10 |
| Skimming a line already short | ×0.5 |
| Skimming the teamster's extra crate and leaving your count at what remains (the floor had more than the bill, so the sheet still matches it) | +3 only (×1.5 while counting); no small-line or further-skim add |
| A burglary or sabotage of the employer's buildings while employed | +25 |
| The same through a door left on the latch ("an inside job") | +15 more |
| Each honest shift | −5 |
| Catching the teamster's error | −5 |

Suspicion resets with the next winter. Being barred is for the run and does not reset.

### 7.2 The recount

After a shift with a skim, roll p = suspicion ÷ 200 (30% at 60). A shift whose only skims are covered ones (the extra crate above) rolls p × 0 (`suspicion.surplus.recountMul`): the recount counts the floor, and the floor matches the sheet. The shift is still a skim, not an honest one: no −5, no Standing, and the teamster's bonus is given up. On a hit you're caught: fired on the spot, the set-aside crate taken back, the report queued.

### 7.3 Lost crates

- A skimmed crate is recorded in `jobs.lost[]` (good, CU, owner, job). The CU comes out of the container record and the port's market stock, as a lifted crate does.
- **Claiming on foot (piece D):** at night it sits at a `job.cache.*` mark. Carry it to the gangway like any crate. Being seen carrying it is the `loot` conduct. No `ItemStolen` and no dawn burglary: it was already "lost".
- **Claiming from the port screen:** once the harbor is open, "Fetch what you put by" moves it to the hold.
- **Hot goods.** It goes aboard hot (heat 0.4, owner: employer). Selling it at that port to a merchant risks the company's agents noticing (05 §8.2). A fence, or another port after ice-out, is the play.
- **Unclaimed.** A crate left past ice-out + 4 game days is found in the spring stocktaking: +20 suspicion, and the crate is gone.

### 7.4 Consequences

- **The report** is queued at 60 or on firing, once per job per winter.
  - It is a new **`crime.pilfering`** (heat 20, standing 5, grudge 10) committed in the port's region via `portLaw.regionOf` (Bayfield `region.chequamegon`, Duluth `region.duluth`).
  - One witness, the foreman, with `reportAt: gameIce.openAgainAt(port)`. The law already honours `reportAt` (`src/sim/law/witness.ts`, `law.ts`), and `pruneCrimes` keeps a crime while its report is in progress, so no new law machinery is needed.
  - **It lands at ice-out.** Heat 20 makes the region Suspicious (tier 1) as the lake opens. Until then the Harbor tab shows "1 report not yet in."
  - Committed after ice-out (the spring count), `reportAt` is the next dawn.
- **Naming you for a burglary.** If a burglary or sabotage of the employer happens while employed and suspicion after the bump is 60 or more, the foreman is added as a second witness to that crime, also reporting at ice-out. Pilfering plus burglary is 45: tier 1, near tier 2 (60).
- **Firing.** **Barred from that job for the rest of the run** (decided 2026-12-09). `addGrudge(company, 10)` and Standing −10 with the company. Knowledge lost. A logbook line and a saloon rumor.
- **Ways out before ice-out:**
  - **Redemption.** If honest shifts bring suspicion below 30, the foreman "lets it go" (`interceptReport`). About six honest shifts from 60.
  - **Make it good.** At the Warehouse tab with a report queued, pay 3× the market value of what you skimmed (the Saloon Keeper's bribe discount applies): `interceptReport` and −30 suspicion, once per winter. Not available after firing.

---

## 8. Data

### 8.1 `data/jobs.json` (new) and `data/schemas/jobs.ts`

Per job: `id`, `port`, `district`, optional `employer`, `foreman`, `buildings[]`, `mark` (the foreman's shop mark), `doorForLatch`, optional `cacheMark`, `pickupMark`, `stackMark`, `wageCents`, `skimPerShift`, and a `manifest` block (`tables[]`, `lines` range, `billed` range, `offChance`).

File-level blocks: `hours` (7, 12, 18), `bonusCents`, `raise`, `standing`, `knowledge`, `suspicion` (every number in §7.1), `lost`, `consequences` (crime id, grudge and Standing on firing, make-it-good multiplier and drop, refusal tier and grudge), `batchWageMul` (0.75), and an optional `mildWinter` window. All values in §5–7 live here, validated in `data-validation.test.ts` against the districts, marks, doors, companies and loot tables.

### 8.2 Changes to existing data

- `data/schemas/districts.ts`: add `'jobs'` to `shopTabSchema`; add a mark kind `'job'` for pickup, stack and cache marks (pieces D and E).
- `data/districts/bayfield.json`: `shop.hollister_foreman` (`opens: 'jobs'`, on the public wharf outside the door) and `job.cache.hollister`. `data/districts/duluth.json`: `shop.freight_foreman` and `job.cache.freight_house`. Place with the dev placement editor and rebake the navmesh.
- `data/tools.json` `conduct.hours.jobs: [7, 18]` (and its schema).
- `data/crimes.json`: `crime.pilfering`.
- `data/events.json`: `event.foreman_hiring` (flavor, with freeze-up), `event.hand_let_go`, and an optional foreman's letter at "Docked".
- `data/ambitions.json`: `ambition.winter_hand` (10 honest shifts), with a counter for `ShiftWorked` in `src/sim/character/ambitions.ts`.

---

## 9. Module layout

Follows poker (`sim/poker` + `gameplay/poker.ts` + `ui/port/CardTable.tsx`).

| Layer | File | What it holds |
|---|---|---|
| Data | `data/jobs.json`, `data/schemas/jobs.ts` | §8.1 |
| Sim (pure) | `src/sim/jobs/defs.ts`, `state.ts`, `season.ts`, `manifest.ts`, `shift.ts`, `suspicion.ts` | Parsed defs; the save slice; the window, winter key, expiry and claim deadline from the ice; `rollManifest` and `scoreTally`; `hireRefusal` and `workShift`, which return effects (pay, Standing deltas, suspicion, things learned, lost crate, caught, fired, queue report, latch) for gameplay to apply, as `contracts.ts` does; thresholds, words, recount odds |
| Gameplay | `src/gameplay/jobs.ts` | `attachJobs(...)` applies effects (purse, Standing, grudge, `law.commit` / `addWitness` / `interceptReport`, district door writes, hot goods to the hold). Listens for `CrimeCommitted`, `HarborOpened` and the world tick. `__glpJobs` dev hook |
| | `src/gameplay/onfoot/shops.ts` | the `'jobs'` case and `ShopNow.job` |
| | `src/gameplay/onfoot/shift-carry.ts` (piece E) | the pickup-to-stack loop |
| | `stealth.ts`, `heist.ts`, `conduct.ts` | known faces; dearest-first lift; working-hours exemption (piece E) |
| UI | `src/ui/port/warehouse-model.ts`, `Warehouse.tsx` | snapshot and the tally sheet, in the bill-of-lading style |
| | `model.ts`, `PortScreen.tsx`, `src/gameplay/port.ts` | `'warehouse'` tab; actions `workShift`, `fetchLost`, `makeGood`, `workWinter` |
| | `Harbor.tsx`, `Ledger.tsx`, journal pages | hiring line and button; a Winter work block; "What you know" |
| Wiring | `src/main.ts` | `attachJobs` beside `attachPoker`; `workWinter` beside `layUp` |
| Audio | `src/audio/port-audio.ts` | six new sounds in `WAREHOUSE_SOUND`: shift start and end, tally chalk, recount, watchman's rounds and the warehouse room tone (built) |

## 10. Save shape (plan 16)

A `jobs` slice added to `worldStateSchema` as `.optional()`, like every recent slice, so **`CURRENT_SAVE_VERSION` stays 10**. It holds:

- `winter` (the year the records are for);
- `hands` by job id: shifts, honest, skims, carried, `lastDay`, suspicion, skims this stocking, `rounds`, `stock`, `latchNight`, queued `crimeId` and `reportId`, hushed, fired, earned cents;
- `lost[]`: job, good, qty, owner, time, claim-by;
- `barred`: the job ids you are barred from, for the run;
- `totals`.

A new winter clears `hands` and keeps `barred` (for good), `totals` and still-claimable `lost`. Manifests, the window and container contents are seeded and not saved. Law reports live in the law slice. A shift happens in port, a safe state (16 §4.3). The latch writes the existing `districts[*].doors` record, and new mark kinds only widen enums.

## 11. Events, HUD, journal, ledger, papers

- **Bus events:** `ShiftWorked`, `JobLearned`, `ForemanSuspicion`, `HandLetGo`, `LostCrateFetched`.
- **Notices** for pay, each thing learned, each suspicion word change, firing, and at ice-out "The foreman's word has gone to the police."
- **HUD (on foot):** the known watchman's marker. Nothing new while sailing.
- **Journal and logbook:** "What you know" with its expiry; lines on hire, firing, a hush and a report landing.
- **Ledger** `standing` tab: a Winter work block with shifts, wages, the foreman's word, a queued report and lost crates with their deadline.
- **Rumors and papers:** `event.foreman_hiring` at freeze-up, `event.hand_let_go` on firing. A pilfering report is too small for a headline; the papers print only the burglary it names you for.
- **Help:** a "Winter work" paragraph. **Tutorial / First Week:** no change.

---

## 12. Testing (plan 17)

**Vitest:**
- `warehouse-jobs.test.ts` (pure): manifest determinism and ranges, about 30% off rate over 1,000 rolls, tally scoring, wages, raise and the Standing cap, knowledge thresholds and expiry, suspicion arithmetic and thresholds, recount on a seeded rng, redemption, hush once, mild-winter fallback, one shift a day, new-winter reset.
- `warehouse-jobs-law.test.ts`: a queued report adds no heat before `openAgainAt` and Suspicious heat after; `interceptReport` on redemption; the foreman as a second burglary witness; grudge on firing.
- `shops.test.ts`: the jobs prompt in hours, out of hours and refused. `heist.test.ts`: the latch door and dearest-first lift. `stealth.test.ts`: a known face at Fame 0.
- `data-validation.test.ts` and `district.test.ts`: references exist, marks are reachable on the navmesh. `save.test.ts`: a v10 save with no `jobs` loads, and the slice round-trips.
- `economy-balance.test.ts`: an honest winter at each job is $100–220; Work the winter through is at most 75% of that.

**Playwright:**
- `warehouse-jobs.spec.ts`: frozen in at Bayfield in January, work a shift (purse, a day passed, Standing), learn the rounds and stock, skim until let go, see "1 report not yet in", skip to ice-out and check tier 1.
- `warehouse-inside-man.spec.ts`: Duluth, two carry-stage shifts, slip the bolt, walk in after 19:00 without picking, lift a crate and stow it hot; check the suspicion bump and the second witness.
- Existing winter, year-turn and ice-road specs keep passing; the lay-up spec gains Work the winter through.

## 13. Phased delivery

| Piece | What | Depends | Exit criteria |
|---|---|---|---|
| **A: data and sim core** | `jobs.json`, schema, `sim/jobs/*`, save slice, `crime.pilfering` | — | Sim and data tests pass; typecheck, lint, vitest green; no save version bump |
| **B: honest shift on the port screen** | `gameplay/jobs.ts`, Warehouse tab, Harbor hiring line, pay, Standing, time, ledger block | A | e2e: a frozen-in Bayfield shift pays and passes a day; hidden when the harbor is open; save/load keeps shifts; Hollister and Northern Range both work |
| **C: skim, suspicion, consequences** | put one by, recount, lost crates and spring fetch, queued report, redemption, make it good, firing, barring, rumors | B | Law tests; e2e firing to ice-out heat; unclaimed crate found at ice-out + 4 days |
| **D: inside man on foot** | foreman marks (navmesh rebaked), prompt, known-watchman marker, known face, stock prompts, cache marks, burglary bump and second witness | C | e2e Duluth heist by picking (the latched version is piece E's); foreman stands at the door by day; marker shows at night; perf unchanged |
| **E: carry stage and the latch (core)** | pickup and stack marks, work crates, conduct exemption, slipping the bolt at the side door | D | A 4-crate carry takes 1–2 real minutes; no `ItemStolen` or trespass in hours; the bolt can be slipped unseen and a latched door opens without picking that night only |
| **F: other hooks** | Work the winter through, events, ambition, journal, logbook, stats, Help, captions, CHANGELOG, cross-links in plans 04/05/08/12 | C | Every hook in §11 fires once in a scripted winter |
| **G: more jobs** | transit and flour house (and transfer if wanted): data and marks | D | Data validation; each works a shift in e2e |
| **H: balance and playtest** | harness bot for a winter of shifts; Jared's playtest script | F | §5.3 and §7 numbers confirmed or retuned; cleared |

**Decided 2026-12-09: ship before 1.0.** These ship as 0.10.x pieces inside Phase 10's polish scope, since they keep a README promise.

## 14. Risks

- **Wage exploit or a dull loop.** Capped by weeks of winter and the Standing cap; the harness confirms against 05 §22. Vary line counts and goods per job.
- **Mild winters** remove the feature that year; hence the fallback.
- **A delayed report feels unfair.** Mitigated by the words on the meter, "reports not yet in", the letter, redemption and make it good.
- **A report sitting for months.** `pruneCrimes` keeps it. An arrest in winter would charge open crimes; proposed: pilfering is not charged early, it's the foreman's word, not the police's yet.
- **Conduct inside warehouses.** Keeping the foreman's mark outside the door avoids touching `conduct.ts` until piece E.
- **Layout edits** need a navmesh rebake and reachability tests.
- **A latch loop** (shift, latch, rob, repeat): bounded by +40 suspicion per robbery and the two-day restock; watch in playtest. The bot's latch-and-rob loop reaches 4 robberies at most before the foreman lets you go (suspicion 40, 35, 70, 100).
- **Skim and switch.** Decided (Jared, 2026-12-11): a firing bars you from that job only, not from other jobs, so working another job after being let go is allowed. The bot shows a skimmer still earns less than an honest winter.
- **Hollister feud:** gated by refusing hire at `refuses`; check `hollister-feud.test.ts`.

## 15. Cut list (in order)

1. Nothing from piece E: the carry stage is the only way to the latch, so it is not cuttable.
2. `job.transfer`, then `job.flour_house`.
3. The foreman's letter.
4. Make it good (redemption alone remains).
5. Night fetch of lost crates on foot (the spring port-screen fetch remains).
6. Work the winter through (lay up stays as is).
7. Dearest-first lifting (stock knowledge stays journal-only).

## 16. Open questions for Jared

1. ~~Mild winters~~ Decided: they still offer work (§4).
2. ~~Wages~~ Decided (piece H, balanced by the bot, the recommended option on the pay card): $6 Bayfield, $7 Duluth, $6.50 flour, bonuses $0.50/$1, raise +$0.50, carry 25¢ a crate (§5.3).
3. ~~Standing cap~~ Decided: yes, an honest winter opens company-tier contracts in spring.
4. ~~Heat~~ Decided: a greedy winter can reach tier 2, but only with a burglary on top of the pilfering report.
5. ~~Barring~~ Decided: for the run.
6. ~~The latch~~ Decided: earned in the carry stage by slipping the bolt on foot (§5.2, §6).
7. ~~Scheduling~~ Decided: ship before 1.0 (§13).
8. ~~Hiring while Wanted~~ Decided: refuse at tier 2 or higher.
9. ~~Perks~~ Decided: the Fisherman earns +$1 at Hollister's, and the Saloon Keeper's discount applies to make it good.
10. **Carry-stage length:** 4 crates, 1–2 real minutes a shift. After a perfect sheet the stage is skippable for that shift (no latch that night). Is that enough, or is the stage too long over 14–20 shifts?

## 17. Housekeeping found along the way

- `src/gameplay/onfoot/foot-law.ts` comments Bayfield's district as `region.apostles`; `ports.json` makes it `region.chequamegon`. Use `portLaw.regionOf`.
- Duluth's `harbor_office` lock is tier 3 in `data/districts.json`, but 08 §21 says tier 2.
- Zenith Flour & Feed has no company in `factions.json`, so the flour-house job carries no grudge.

## Changelog
- v0.7 (2026-12-11): piece H built: the winter-hand bot (`src/sim/jobs/harness.ts`) and its balance tests, wages cut to $6 / $7 / $7 / $6.50 (perfect +$0.50, teamster +$1, raise +$0.50, carry 25¢ a crate), all ⚑ flags cleared, `plans/18-playtest.md` written. Open: question 10 (carry-stage length) waits on the playtest; the skim-and-switch risk is in §14.
- v0.6 (2026-12-11): piece G built: `job.transit` (Mr. McKay, $9, Bellwether Standing) and `job.flour_house` (Mr. Nyberg, $8, port Standing only, no grudge; two or four lines on its bill), with foreman, pickup, stack and cache marks and the latch doors `transit_warehouse.door2` and `flour_house.door1`. One shift a day across all jobs (a `busy` refusal); the winter batch goes to the job you've worked most; the hiring line names every foreman. Known gap: a burglary of the flour house (no employer) doesn't bump the foreman's suspicion, because the crime event carries only a company. wages and line counts to confirm in piece H.
- v0.5 (2026-12-10): pieces A to F built. Piece F: Work the winter through (batch rate, no bonus, no knowledge, not counted for the ambition), `event.foreman_hiring` (rumor at freeze-up), `event.foreman_letter` (when docked), `ambition.winter_hand` (10 honest shifts), logbook and stats lines, a Help tooltip on the Warehouse tab and the CHANGELOG entry.
- v0.4 (2026-12-09): Jared's calls: being fired bars you for the run; the other leans accepted (company-tier opens after an honest winter, tier 2 only with a burglary, refuse hire at tier 2, Fisherman perk and Saloon Keeper discount, skippable carry stage after a perfect sheet).
- v0.3 (2026-12-09): Jared's call: the latch is earned in the on-foot carry stage, not a checkbox. Piece E is core and now sets the latch.
- v0.2 (2026-12-09): Jared's calls: mild winters still offer work (Dec 20–Mar 31 fallback), and the jobs ship before 1.0.
- v0.1 (2026-12-09): Initial plan: purpose and non-goals, the jobs and their marks, the winter window and laying up, the shift and tally sheet, wages and Standing, inside-man knowledge, skimming, suspicion and the report delayed to ice-out, data, module layout, save slice (no version bump), hooks, tests, pieces A–H, risks, cut list, open questions.
