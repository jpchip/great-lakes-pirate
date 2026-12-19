# Playtest pass 1 (build 0.10.3, headless Chromium + software WebGL, 1280x720, ~7-12 fps)

Scripts: scripts/*.mjs (Playwright against `npm run preview` on :4173). Screenshots: this folder.

## What I could drive
Front menu, new-captain screen, intro, first-week tracker, Bayfield market (two-step sell sheet), cast-off and sailing, Siskiwit Bay cast-off (regression), saloon tab music state (regression), tug combat with swivel aim, save then Continue.
No console errors or page errors in any run.

## Regressions you asked about
- **Siskiwit Bay undock (eb1b6a8): looks fixed.** Docked at the first Siskiwit berth, F, then W: no "Aground", speed climbed to ~6 kn, clear water (siskiwit-*.png).
- **Saloon music (f849096): state looks right.** At 21:00 in port, `sandboxTune` is "" on Market, Harbor and Papers and `music.saloon.night` only on the Saloon tab, switching back and forth cleanly. I could NOT check overlap with the main theme: the open-water music director isn't exposed on `body` or a hook (and docked `chartMusic` is off). A `data-music` attribute would let a test assert it.
- **Kedging at North Shore Cove (307c6dd): not verified.** I never got the ship aground there. My sailing from the Two Harbors pier ended pinned against the ore dock or in irons (see below), not on the shelf. The unit tests in tests/hazards.test.ts cover the logic; a real check needs a debug hook to place the ship on the shelf.

## Possible bugs (need a human or a repro to confirm)
1. **Pinned against a dock with no feedback (Two Harbors, ex-Navy start).** After F and full sail I ended at 0.0 kn against the ore dock, hull bar slightly down, HUD status empty, heading barely responding to A/D for 40+ s. No "aground", "fouled" or "in irons" chip. Could be my headless timing (7 fps), but a stuck-with-no-message state is worth a look (11-pinned-recovery.png, kedge-2-aground.png).
2. **Debug entry `site=north_shore` opens the Two Harbors port screen over the "Ashore" title card** while you're on foot at the hideout. The normal menu path (ex-Navy) starts aboard and docked with no port screen, so this is likely only the debug path.
3. **Sail setting isn't restored on Continue.** Saved at HALF-to-FULL, resumed FURLED at 0 kn. Probably by design; flagging in case.

## Feel notes
- Menu to first screen is good. The new-captain screen reads clearly (background cards, "harder start" tags).
- The default random captain name and portrait often disagree (female name, bearded man), and the intro says "their" for the captain. Fine, but the first line you read is a bit odd.
- Selling is two clicks: Sell on the row, then Confirm in a sheet pinned at the bottom of the screen, easy to miss. I read "Sell" as a no-op at first (purse unchanged).
- Rope and canvas is "wanted here" yet sells at $25.80 against a $30.88 buy price; the first-week task says sell it, so the first sale is at a loss to the buy price (not to cost). Check the copy sets that expectation.
- The "F look her over, H hail" status shows right after cast-off and hides other status chips while any ship is in range.
- Night combat: the tug is almost invisible at 130 m even with the aim reticle; target lead and range text carry the aiming. Daytime would be a fairer judgement.
- "Known to <NPC>" red chip shows in the first minute of a new run, which reads like a warning with no explanation.
- At low fps the cast-off drift (0.6 kn then 0) before the sails go up feels slow; real fps would tell.

## Limits
Headless can't judge audio, true frame feel, or input latency (I ran at 7-12 fps). Combat, boarding, chart travel, contracts, tutorials and the rest of the plan remain unplayed; the harness is in place to continue.

---
# Pass 2 (chart travel, contracts, boarding, tutorial)

## Worked
- **Chart travel:** `?play&debug&zone=zone.apostles&spawn=-3350,-2450,270`: take-to-chart offered, M opens the chart, plotted Apostles to Twin Ports (33.1 nm, ETA 10 h 47 m), Enter set sail, arrived in zone.twin_ports (zone load 2.5 s, no errors). The chart is lovely (20-22 *.png). Plotting a course across land gives a clear red message ("That course runs aground. Add a waypoint around the land."), and "Sail out to the zone edge to set out" explains why Set sail is greyed.
- **Contracts:** Freight tab shows the week's board, accepting takes the deposit ($2.50) and loads the cargo with a "(contract)" tag (25-26 *.png). I could not test delivery: `__glpContracts.arrive` returns nothing unless you're in the destination zone; needs a travel run.
- **Boarding:** warning shots made the tug strike in ~14 s, F/board opened the loot sheet (30-34 *.png), took the cash box, aftermath screen offers Let go / Disable / more, and the law report chip appeared ("crew of the Ella G. to Apostle Islands, 5 h 59 m"). Clean flow, no errors. The unarmed attempt refuses with a clear reason.
- **Tutorial (sailing):** step 1 advanced on W, 2/8 reached; text and the buoy bearing are clear.

## Revised finding on the "pinned at Two Harbors" report
I now think it was **in irons**: in both that run and the tutorial, my ship sat at 0.0 kn with sails up, heading near the wind, and **nothing in the HUD says "in irons" / "head to wind"**. A new player will not know why she won't move. Suggest a HUD chip ("Head to wind: bear away") when speed is near 0 with sail set and the bow inside the no-go zone. (Also: the tutorial's own step-2 text should say which way to turn for the buoy.)

## New feel notes
- Contract pay is small: $5-8 for 5-13 CU across the lake, while the same board's hint says a good sale is worth more than the contract ("Superior pays about $2.44 a CU more for salted fish"). Rush job at $5 for 5 CU looks like a poor deal next to simple trading.
- Piracy pays small too: tug cash box $7.13 and 6 fresh fish ~$9, against a law report within 6 hours. Maybe intended for a T1 and tug; worth checking against bigger prizes.
- "Known to <person>" red chip appears in every new run and in the tutorial (Michigan Island keeper). In the tutorial it's noise.
- Night start in the tug encounter is very dark; target is hard to see (already noted).

## Still unplayed
Tutorials 2-8 steps and the other lessons, contract delivery, kedging on the shelf, day combat with cutter, hideout/crafting, winter jobs, endings/jail, poker.

---
# Pass 3 (tutorial lessons, cutter, winter warehouse)

## Worked
- **Tutorial menu:** all five lessons (sailing, rowboat, combat, hideout, stealth) start from the main menu, load, show the right first step with counts (1/8, 1/6, 1/6, 1/6, 1/7), and Lessons/Leave returns to the menu with no errors (50-51 *.png). Hideout and stealth start on foot.
- **Cutter hunt, daytime (`encounter=cutter&cutter=hunt&hour=12`):** the Morrill hails with a very clear card that spells out the cost of each choice: heave to (search), run (warning shot then chain at your rigging), and the jail terms (2 weeks, $60 bail, $25 for the ship, $75 confiscated). "Pursued: no chart until you shake them" banner is good (60-62 *.png). No errors.
- **Winter warehouse (plan 18, Bayfield, Jan 15):** Warehouse tab appears when frozen. Counted 4 lines, one wrong: "3 of 4 right, paid $5.00" (wage $6), clock to 18:00, Hollister standing +2, "Trusted", second shift the same day not offered (70-72 *.png). Matches the plan's script.

## Notes
- The hail card sits over the top-left HUD (barometer chip, tracker) for the whole chase. It's informative but large; consider shrinking it once you've read it.
- Warehouse: the stepper starts at what the bill says, not at 0, so a player who signs without counting gets most lines "right" when the bill is honest. That may be fine, but it blunts the counting puzzle. Check against the design intent.
- Pay: $5-6 a shift against a $150 start; plan 18 expects $6.50-7.50 for an honest shift, I got $5.00 with one line wrong and $1 docked.

## Still unplayed
Contract delivery, kedging on the shelf, hideout building/crafting beyond lesson step 1, skim/firing and Duluth carry stage, ice road, jail/endings, poker, the combat tutorial beyond step 1, full day-time boarding of a bigger ship.

---
# Pass 4 (with the new debug hooks, PR 297)

- **Kedging, North Shore Cove: verified fixed.** Ship placed on the Two Harbors shelf (1.48 m) and run aground; holding X showed "Kedging off" and she floated in about 3 s, ending in 4.4 m. On a 0.43 m flat she took about 12 s and ended in 2.5 m. No errors (kedge-*.png).
- **Contract delivery: verified.** With seed pt1: pay $12.00 + deposit $4.00 returned = purse +$16.00 exactly; Standing rose with the port, company and Bayfield. `__glpContracts.arrive` takes the full id (`port.washburn`), not the short name, and doesn't check where the ship is (hook only). The open port screen's purse/hold didn't refresh after a hook-called delivery; likely a hook artifact, not a player path.
- **Hideout (Siskiwit Camp):** Landing ashore, walking to the strongbox ("Open the stash" prompt), stash screen (Storage, Workshop, Slipway, Curios tabs), Esc back on foot, and B into build mode all work; the build UI (categories, materials, concealment breakdown) is clear (90-93 *.png).
- Scripts and this report are on branch `claude/playtest-scripts` (playtest/).

---
# Pass 5 (Duluth carry stage and the latch, winter, Northern Range freight house)

Scripts: s30-duluth-carry.mjs, s32-duluth-latch.mjs. Setup: dock at Duluth, G ashore, teleportLocal to the foreman at (-90, 43.5), pickup (-86, 42.2), stack (-83, 50.2), side door `freight_house.door3` at (-81, 51). Teleported between marks, so walking time is not measured.

## Worked as designed
- Foreman prompt "Ask Mr. Brandt for a week's work" opens the tally sheet on foot; signing gives the pay ($7 wage less $1 per wrong line, so $5, $4, $6 on my three shifts) and "4 crates for you to carry to the stack by the door".
- Carry: the pickup offers "Take up a crate for the foreman (4 to carry)" and counts down (3, 2, 1); it needs F **held** (about 3 s), a tap does nothing. Then "Take the crate to the stack", "Stack the crate". Purse rose exactly 25 cents a crate ($1 a shift).
- Knowledge: rounds learned after shift 1 (full carry), stock after shift 2, with a notice on the sheet ("You know the watchman's rounds and where the stock is kept, until about May 5").
- Latch: latchNight set on shifts 2 and 3. At 20:00 that night only `door3` is unlocked and the other four doors are locked. (The bolt step happened on its own because my F hold ran on after the last stack; I did not test the "seen by the watchman" failure.)
- No errors in any run.

## Bug
- **Guard names are lowercased into nonsense.** The prompt at the stack read "Bribe the watchman ek ($5.00)". `guardNoun()` in src/gameplay/onfoot/tools.ts lowercases the whole name, and named guards in data/districts.json are "Watchman Ek", "Patrolman Olson", "Sergeant Hegg" and so on, so every bribe, knock-out and tie-up prompt for a named guard reads "the patrolman olson". Suggested fix: use the name as is when it already has a title and a capitalised surname (or add `the` only to unnamed guards like "night watchman").

## Notes
- Question 10 in plan 18 (is the carry stage too long?): not judged. Walking was skipped and the clock moved only ~2 minutes of game time per carry; real walking time needs a human.
- The bribe offer popped up at the stack while the watchman was close; with a crate in arms and working hours it reads as an odd choice to offer.
- Shift pay on a wrong count is clear, but "1 shift worked (1 honest), $5.00 earned" appears even when two lines were wrong; fine.

---
# Pass 6 (skimming and getting fired, Northern Range freight house, Duluth)

Script: s33-duluth-skim.mjs (sheet on foot at the counter, pocket one on lines 0 and 1 each shift, no carry, next day via `__glpFoot.hour(33)`).

- **Shift 1:** pocketing two crates. "He's counting behind you." Suspicion 40 (once 50), pay $5.00 to $7.50 depending on the lines counted right; notes "You set a crate of dry goods aside."
- **Shift 2:** suspicion 100, "Let go.", `fired: true`. The firing shift still pays out ($6.00).
- **After:** the counter says "Mr. Brandt has no more work for you, and won't be taking you on again." (the bar for the run works). A report by the foreman sits in `reports.inProgress` (crime.pilfering, eta about 12 game days), matching plan 18's "1 report not yet in".
- The put-by crates list "to be fetched by about May 24. You can't fetch it while the work lasts." This is likely the intended "wait until ice-out" rule, but the line reads as a dead end once you have been fired; it could say "after ice-out".
- Pocketing two crates a shift got me fired in two shifts, inside plan 18's "2 to 3 at Duluth". A skimmer who pockets one a shift would be a better test of the five-shift Bayfield figure.
- Not tested: making good before the firing (pay 3 times the value), skim-and-switch to another Duluth job, the ice-out police heat.

---
# Pass 7 (jail, endings, poker, ice road)

Scripts: s40-jail-release, s41-jail-gallows, s42-poker, s43-ice-road. No console or page errors in any of them.

## Jail and endings (130-134 *.png)
- **Tier 3 capture (Apostles, day 1):** the lockup screen is clear: what was taken ($150 and the cargo), the sentence (4 weeks, out the week of June 4), the ship ($35 to get her back), bail $200, the messenger option with a plain reason it's unaffordable, the jailbreak and Serve the sentence.
- **Serve the sentence:** "TIME SERVED. 16 weeks in the Bayfield lockup, 12 weeks of it working off the ship's fee on the coal dock." A 4-week sentence became 16 weeks because a $35 impound fee with no money costs 12 weeks. The screen explains it, but it is easy to miss that the fee triples your time in. While inside, Lumber at Bayfield went $5.33 to $14.02 (+163%), furs $64 to $95 (+49%): a big swing over 16 weeks, worth checking against the intended seasonal range. Back aboard, docked at Bayfield with purse $0.
- **Tier 5 (Most Wanted):** "SENTENCED TO HANG", no bail, one chance (jailbreak) or "FACE THE ROPE". Facing it gave the front page ("OLE HAUGEN HANGED AT BAYFIELD"), run summary, logbook download, and main menu; the Hall of Captains lists the entry. Continue is gone from the menu.
- Small text nits on the end page: "In 1 week on the lake the captain made a name in the trade the respectable call smuggling" appears for a run with 0 crimes and 0 contracts (canned line for a one-week run); "SURVIVED 1 week, 1 season (May 7, 1900 to May 7, 1900)" for a same-day run.

## Poker (140-142 *.png)
Poker night at Washburn: the hint ("a big game at the card table tonight") shows on the Saloon tab; a captain offers a side stake of 10 CU for $221 cash; Five-card draw with bets, calls, folds and the draw all resolve to "Pettibone takes $8.00 with a pair of aces". The purse change matches the log ($650 to $425.50, a $221 side stake plus $3.50). The side stake is accepted by simply pressing Deal with cash selected; consider a confirm for a stake this size.

## Ice road (150-153 *.png)
Bayfield to La Pointe on the ice in February: land, the road is marked and open (463 m, 16 markers, 45 cm), "Put the hand sled down on the ice", the sled picker (Fill with the most valuable, Unload, Stow), hauling, then "Sell the sled's load at La Pointe's trading post". Three CU of rope and canvas fetched $135.18 (about $45 a CU against $25.80 at Bayfield), so a 460 m walk pays about as much as several freight contracts. If that is meant to be a reward for the winter risk it's fine; if not, check the La Pointe price. After the sled is full the prompt still says "Load the sled from the hold (3 of 3 CU)".

## Still unplayed
Making good before the firing, skim-and-switch, the ice-out police heat, tutorial steps 3-8, hideout crafting and curios, rivals and the feud, the lighthouse stations, wildlife and caves, ambitions and Retire/Turn Lawman endings.

---
# Pass 8 (endings, hideout crafting, lighthouse, caves, feud, rivals)

Scripts: s44-endings, s45-hideout-crafting, s46-lighthouse, s47-caves, s48-feud, s49-rivals. No console or page errors in any run.

- **Voluntary endings (160-162 *.png):** Retire and Turn Lawman both work end to end. Cast off and re-dock so the letters arrive (a ship already docked when the eligibility is set gets no letter until its next docking). The land agent's letter offers the Peshtigo farm, the Duluth saloon or the Sand Island cabin; choosing the farm gives the front page "MOONLIGHT OLE TAKES UP THE PLOW" and a good epilogue. The marshal's letter and "NOTORIOUS PIRATE PINS ON A MARSHAL'S STAR" front page also read well. Small: the lawman story says the marshal "tried for 1 week to catch the captain" for a one-week run (templated number).
- **Hideout crafting (170-173 *.png):** workbench (patch kits, crates), cooperage (barrels), re-crating stolen furs, and the still (loaded, "ready in a week", skipped a week, 12 whiskey in the shed) all work and every action posts a plain message ("You worked 1 h at the workbench: 4 × Patch kit."). Curios tab explains room for 5 and what is set out.
- **Lighthouse station, Raspberry Island (180-182 *.png):** the keeper's talk, the logbook, the oil house ("Take a can of kerosene (4 left)") and the gallery work; the lamp's F prompt is greyed by day with "It burns from dusk", which is clear. Looks greybox: the tower is a flat yellow box. "Suspicious if seen: Trespassing" shows at the gallery while the keeper has welcomed you.
- **Caves (190-191 *.png):** rowing into Devils Island's first cave and the grotto works (anchor, land, walk to the chamber). The cave's long description line runs under the bottom-right control hints, so the two texts overlap. The stealth gem reads "Exposed" inside an unlit cave, which may be wrong. (A port screen left open behind the hook-driven rowing covered an earlier run; the hooks, not the game.)
- **Hollister feud (200-202 *.png):** three fish sales at Bayfield trigger the undercut ("Hollister pays you 60%" tag on the market, the "Your fish" letter), two more and he refuses ("Turned away", Sell disabled), robbing his tugs ends it ("won", reward). Letter text reads well.
- **Copycat rival (210-*.png):** emerge, talk in the saloon, parley letter ("Come to the saloon at Bayfield"), raid, contact, and defeat leading to a stash lead ("under the cliffs of Bear Island") all work.

## Still unplayed
Tutorial steps 3 to 8 (needs real helm input), wildlife hunting, making good before the firing, skim-and-switch, the ice-out police heat, combat tutorial, Poker cheating, the lighthouse smash/douse and night keeper, mobile warning, controller remap.

---
# Pass 9 (wildlife, making good, sailing tutorial with the real helm)

Scripts: s50-wildlife, s51-make-good, s52-tutorial-sailing.

- **Wildlife (220-224 *.png):** Stockton Island: the sign is readable, one rifle shot dropped a spawned deer, "Field-dress the deer (hold F)" (about 6 s), "Lift the carcass onto your shoulders" (2 CU), "Lay the carcass in the boat", 2 CU of venison aboard. A bear at 18 m goes threaten then flee. No errors.
- **Making good:** after a skimming shift the recount can fire you at once (chance = suspicion / 200, 20 to 25% at 40 to 50), and then `makeGood` answers "Mr. Brandt has let you go: it's too late for that." The sheet does say so ("The recount is short. The foreman has your crate, and your name... You are let go"), and the foreman's word still reads "He's counting behind you" just above it, which contradicts the firing line. Shift pay is still paid on the firing shift. A fired player on their first skim has no chance to make good; if that is intended, fine, otherwise make-good could be offered on the sheet in the same shift.
- **Sailing tutorial (240-241 *.png), real helm input:** step 1 (W, 2 knots) took about 9 s and step 2 (buoy) about 30 s at 6 to 9 kn; both advance cleanly and the "Done: Steer for the first buoy" status shows. Step 3 asks you to tack. I held my heading instead (like a player who stops reading): she ran straight into the Hermit Island shore at about 6 kn, went "Foundering", the player was put in the rowboat, and the tutorial sat on step 3/8 with no sailing ship and no hint (only Restart in the card). Suggest the tutorial either stops the ship short of land (a warning at about 60 m with "bear away, A") or restarts the step on foundering. Steps 4 to 8 not reached.

## Still unplayed
Tutorial steps 3 to 8 completed (the tack, run, furl, sweeps, row, anchor), the combat tutorial beyond step 1, skim-and-switch, ice-out police heat, poker cheating, lighthouse douse at night, mobile warning, controller remap.

## Pass 10: sailing lesson end to end (after PR 299)

Played the whole lesson in a headless browser by steering with A/D and W/S/R/X only (no teleports): sail → buoy → tack → run → furl → sweeps → row → anchor → done, no console errors. Screenshots: tut-sail-run, tut-sail-row, tut-sail-end.

- Works: every step ticks over; the tack with way on (about 4 kn) goes through cleanly.
- Note: teleporting the ship (`__glpPort.place`) zeroes its speed, so a tack attempted straight after a teleport just sticks in irons. That is the hook, not the game.
- Note: the run step completes 200 m from the anchorage buoy, so after furling she coasts to about 80 m short and the row step has to cover that gap on the sweeps. Fine, but the "a knot or two" hint undersells it: the sweeps got her to about 3.6 kn.
- Note: nothing in the lesson stops a player who doesn't tack from sailing on west into the Hermit shallows; PR 299 now restarts the lesson if that sinks her.

## Pass 11: combat tutorial and rowboat lesson

- Combat lesson (`?tutorial=combat`), all six steps: aim (Tab) → warning shot → strike → board → loot → aftermath (let go) → "6/6 done". Used the combat/boarding debug hooks to fire and lay alongside, so aiming with the mouse and the real approach are not covered. No console errors.
- Rowboat lesson (`?tutorial=rowboat`), steps boat → row → step → walk: G puts the boat over, W with A/D steering reaches the beach in about 45 s over roughly 55 m (about 1.2 m/s, a slow but steady pull), the beach is detected, and F steps ashore. The first leg is nearly straight east with the flag in view, so it is not hard to steer. Not yet driven: the walk to the flag, shoving off, and rowing back to the schooner.
- Scripts: s65 (combat), s66 and s67 (rowboat).

## Pass 12: skim-and-switch and the ice-out police heat (hooks, no screens)

- Skim and switch works as decided. At the Northern Range freight house, skimming 2 crates on each of two shifts (suspicion 35, then 86) got the hand let go on shift 2: "The recount is short. The foreman has your crate, and your name." After that `refusal(freight_house)` is "barred", yet the Bellwether transit warehouse took me on the same winter (shift 1 paid, suspicion 0, not fired). Its refusal at that moment was only "hours" (off the clock), so the firing bars that one job and nothing else.
- Ice-out heat: the foreman's word sits as one report in progress (witness "Mr. Brandt, the foreman", identification "person") with an ETA at ice-out; the Duluth harbor froze 18 Dec and iceOut was 30 Apr. Region heat stayed 0 through 25 Apr. By 10 May the report had landed: heat 14.4, no reports left, and by 25 May the heat was down to 1.6. That fits plan 18 (heat 20 landing at ice-out) but the heat has largely faded within a month, so the "Suspicious" tier is only brief unless there is a burglary on top. Worth Jared's eye.
- Hook note: `__glpIce.harbor` wants `port.duluth`, not `duluth` (it silently returns `{closed:false}` for a bad id).
- Scripts: s68–s71.

## Pass 13: poker cheating, lighthouse at night, rowboat return (main of 17 Dec)

- Poker palming at Washburn: the sleight label gives the odds in words and they follow the table ("risky" on hand 1 and 2, "very risky" on hand 3 once the cheats count and the sharp captains are in). On the third hand Captain Pettibone caught the wrist ("has your wrist. The card's on the table between you, and the room has gone quiet."), the hand stops, and both ways out work. **Take your licking**: "They take it out of your hide on the back step, and keep the pot." Purse fell from $650 to $595, no crime, and Washburn is barred for the day (`barred: 162000`). **Swing first**: "You come up swinging, snatch back your money…", purse went up to $663 (the winnings kept), and `crime.assault` was committed with "the whole saloon" as witness, report due in about an hour of game time. Both leave you barred. No console errors. The two outcomes read as intended; swinging costs nothing at the table, so the choice is purely about the report. Note the licking line says "$66.15 lighter" while the purse is $54.65 down on the night: it is measured against what was in your pocket going in to the hand, which is fine but easy to misread.
- Lighthouse at night (Raspberry): at 22:00 the keeper patrols. Reading the logbook and taking kerosene both work. With a can in your arms every other offer disappears (you can't climb or douse while carrying), and the keeper turns "alerted" once you have lifted oil. Going up to the lantern room, the "Put out the lamp" offer shows but is refused with "The keeper is watching" and the lamp stays lit; the trespass report is queued with the keeper as witness. So dousing needs the keeper out of sight or down first. I did not get to put the lamp out, because the hook cannot hold F or dispose of the keeper; the dark-light consequences (ships running onto the shoal) are still unplayed.
- Rowboat lesson, second half: walking up to the flag and shoving off work, but my script mixed teleports with real keys and got out of step, so the row back to the schooner and "go aboard" were not reached. Still untested.
- Scripts: s72–s76.

## Pass 14: rowboat lesson finished, lighthouse douse

- **Rowboat lesson, all six steps now played start to finish with real rowing keys** (G, W with A/D steering, F to step ashore and to shove off, F to go aboard): "6/6 done", no console errors. Walking to the flag was done by teleporting next to it (no way to steer the mouse look headless), and the boat prompts ("Step ashore", "Shove off", "Go aboard") all appeared when they should. Screenshots: tut-row-back2, tut-row-done. Teleporting a spot too far from the boat put me in the water ("swimming") and the lesson did not recover on its own; a player who swims back should be fine, but I did not test that.
- **Raspberry lighthouse: possible blocker for the douse.** I could not put the lamp out at any hour (22:00, 03:00 tried; keeper patrol positions logged for 12 different hours). The keeper's patrol point is right at the foot of the lantern stair (about -798,-1904 and -797,-1908). Climbing puts you at the lantern room (-804,-1907, 17 m up) and the keeper is **at that same position, alerted**, at once and for as long as I waited (2 minutes), so "Put out the lamp" always says "The keeper is watching" and the lamp stays lit. Plan 06 says a lone keeper dozes from 2 to 5 and the lamp can be doused at night; here he shows as patrolling at 03:00 and never dozing. Either he follows you up (a keeper and the player standing on the same spot), or the debug climb (`goto`/`act`) teleports him with you, so this may be a hook artifact, but I could not tell. Worth a human play: climb the stair at 03:00 and see if he is in the lantern room.
- Scripts: s77–s80.

## Pass 15: the lighthouse keeper at night (found, fixed in PR 306)

Root cause of the pass 14 finding: the night keeper's round lives on the gallery, too narrow for the 1 m nav grid, so he never moved and stood on the stair top where you arrive. Fixed in PR 306 (own ring path, posts between the quarters, starts on the far side of the lantern). Confirmed in the built game: he walks his round, and a well-timed climb gives "Put out the lamp", which puts the lamp out and logs `crime.light_doused`. Scripts s81–s84.

## Pass 16: the false light (moon cussing), through the hooks

- Setting a rig works at the marks: `goto` puts the ship off the mark, F (`set`) hangs it ("The false light burns at Sand Island shoal: about 5 hours of kerosene, or till dawn."), and `lit()` lists it with its burn-out time. Two rigs at once is fine. No console errors.
- On a clear full-moon night (visibility 25 km, moon 0.96) no ship was fooled in four judging steps. In fog (visibility 1.6 km, wind 30 kn, moon 0.31) `conditions` reads as the plan describes, but I could not get a real ship to pass during the run, so the "ships misjudge" step itself is unplayed; I only used `strand` to force a wreck.
- A forced stranding gives the wreck its record: the Steamer Northern Light, 16 crew, cargo 325 lumber, 162 salted fish, 81 brownstone, held for about two game days. Unwitnessed ones leave no crime; a witnessed one commits `crime.false_light` with a crew witness who does not know you (`unknown`). Five forced strandings at one mark left `suspicious` and `investigations` empty, so the plan's "several wrecks near one light triggers an investigation" is untested (the dev strand may skip that bookkeeping).
- Not checked: whether a doused lamp (PR 306 makes dousing reachable) changes how passing ships steer, which plan 06 §6.2 says it should ("they slow down, or misjudge the channel"). The code only reads `dousedSince` inside the wrecking module; I found no use of it in the ship traffic code, so it may not be built yet.
- Wildlife hunting was already covered in pass 9. Scripts: s85, s86.

## Pass 17: mobile warning and key remap

**Mobile warning** (iPhone 13 390x664, iPad gen 7 810x1080): the "Best played at a desk" dialog shows, `Continue anyway` taps cleanly, then the 5-button title menu appears and fits the phone. Desktop shows no warning. No console errors. Screens: `tut-mobile-iphone*.png`, `tut-mobile-ipad*.png`.

**Key remap** (Settings > Controls): 47 key buttons across helm and on foot.
- Click then press a key rebinds it; Esc cancels and leaves the old key without closing the menu.
- Binding a key already used steals it: W/Up became "A / Up arrow" and SteerPort fell to "Left arrow" only. No warning is shown that Steer Port lost a key (minor: a "taken from Steer Port" note would help).
- "Reset keys to defaults" restores both.
- Controller tab lists every action with defaults, many Unbound (port screen, journal, aim slots, change shot); click enters "Press a button...". A real gamepad can't be driven headless, so actual pad input is untested.
- No console errors. Screens: `p17-controls.png`, `p17-conflict.png`, `p17-pad.png`.

## Pass 18: freight contract delivery (main of 19 Dec, v0.10.19)

Scripts s91, s92. No console errors. Docked at the destination pier with the real dock path.
- **On time:** a 13 CU salted-fish contract (Bayfield to Superior, 35 h) paid $12.00 plus the $4.00 deposit back on docking, with a plain line ("Delivered 13 CU of salted fish for Hollister Fish & Packing Co.: paid $12.00 and the $4.00 deposit back."). Standing rose with the port and company. The contract cargo left the hold.
- **Late (inside the grace window):** half pay, deposit back, and the line says "(late: half pay)". Standing with the ports and the company fell to 0.
- **Failed (past the window):** the contract goes to failed; on docking "Handed back fresh fish ... the contract failed." The deposit is lost and standing is 0.
- Docking at the wrong port (Duluth instead of Superior) leaves the contract active and delivers nothing, as it should.
- **Feel:** a 13 CU, 35 h run pays $12. Superior's market pays about $2.44 a CU more for that fish, roughly $32 for the same 13 CU, so a player with the capital makes more trading than carrying contracts. The contract's edge is that the cargo is free. If contracts are meant to be the early-game earner, the pay may still be thin even after the 40% raise.
- Debug hook note: `__glpContracts.arrive(port)` delivers without being at the port; the real dock is what to test (use `__glpPort.dock('<port>')` after entering the zone).

## Pass 19: stealth and hideout lessons (main of 19 Dec, v0.10.20)

Scripts s93-s97. No console errors. Movement near the watchman and the site used the debug hooks (teleport, behindGuard); the lesson inputs (C, 1, F, hold F, B, the build palette, Build) were real.
- **Stealth, 7/7:** crouch, draw the cosh, knock out Watchman Dahl, pick him up and put him down, slip the bolt on the warehouse door, lift a crate of salted fish, stow it at the gangway. Each step ticks on the right prompt ("Knock out Watchman Dahl", "Pick up/Put down", "Slip the bolt", "Lift a crate of salted fish (3 left)", "Stow the salted fish aboard"). The crate lands in the hold marked hot (Hollister's mark) and the outro ("sell it to a fence, not a merchant") shows. Screens `p19-stealth-*.png`.
- **Being spotted restarts the lesson by design** ("The watch has you. Keep to the dark and come at him from behind.", restart after 3 s). My scripted teleport behind the watchman failed about half the time because he turned; a player can get the same restart. It reads clearly.
- **Small stealth notes:** step 1 (crouch in the shadows) is done by crouching on the start pier, which is already dark, so the "find a spot out of the lamplight" hint never matters. "Hide him in the dark" ticks the moment you put him down, wherever that is. At the end the top bar's "Report: ... up the Hollister warehouse to Apostle Islands" runs under the Settings button, and the HUD still says "They are searching" under the lesson-done card.
- **Hideout, 6/6:** B opens build mode, the palette greys out everything but Foundation (and then Storage and Shelving, then only Build, then nothing), the foundation and shelving place, Build runs about 4 h of game time, B leaves, and the stash works at the shelving ("Open the stores"). The claim message ("Hermit Quarry is yours: your hideout's claim is staked.") is a nice touch. Screens `p19-hideout-*.png`.
- **Hideout note:** "Stash the fish on your shelves" is satisfied by stashing anything. I stashed lumber (the first row of the hold) and the lesson finished, so a player never has to touch the fish.

## Pass 20: shipyard and chandlery (main of 19 Dec, Duluth and Bayfield)

Scripts s98, s99. No console errors. Cash and damage came from the `__glpShipyard` hooks; every buy, fit, remove, repair and rename was a real click. The port screen does not refresh on the hooks' own changes (damage, grant): close and reopen the port after them. In real play the screen opens fresh.
- **Where:** Bayfield's chandlery has upgrades and mends rigging; the full yard (hulls, repair, looks, name) is a tab at Duluth only of the two.
- **Repair (Duluth):** 40% hull and 30% rig cost $107.93 and 13 h; the purse fell by exactly that and both bars went to 100%.
- **Fit:** improved blocks cost $44.16 and 3.0 h of game time (matches the row); the slot count goes 0/1 to 1/1 and a second rigging upgrade is greyed with the tooltip "No free slot".
- **Remove:** pulling the blocks back out refunded $11.25 of the $44.16 (about a quarter), so fit-and-undo costs $32.91. Probably intended; worth knowing if players are meant to swap fittings freely.
- **New hull:** the Schooner T2 shows "Pay $1,319.82" (net of the old hull) and the purse fell by exactly that; the panel then reads 12.2 kn, 45 CU and the bigger slot counts (hull 0/2, rig 0/2, instruments 0/3). The buy button is disabled with "You haven't the money." when short.
- **Name and paint:** renaming cost $2.00 and shows in capitals ("MOONLIGHT OLE"); a hull colour cost $12.00; 26 swatches.
- Not checked: how the new hull sails and looks at sea, and whether the 13 h repair advances the clock the same as a fit (the fit's 3.0 h did).

## Pass 21: port law (harbor master, hold search, informant risk), Bayfield

Scripts s101-s103, via `__glpLaw` (setHeat, setTier, dockCheck, pay, harbor). No console errors. Ashland's yard was also checked in pass 20's follow-up (repair $112.09, T2 hull $1,541 against Duluth's $108 and $1,320: smaller port, bigger spread, same behavior).
- **Hold search on docking** (3 CU untaxed whiskey, one roll a day per lot): tier 0 and 1 never search; tier 2 found it on 7 of 40 days (about 18%, design about 25% before the lot bonus), tier 4 on 19 of 40 (about 48%, design about 50%). Docking twice the same day gives the same answer, as the plan says. A find reads "The harbor master's men went through your hold at Bayfield and took 3 CU of untaxed whiskey. It goes on your record." and files the crime at once.
- **Harbor master, fines:** tier 1 (heat 30) $45.00 and tier 2 (heat 90) $135.00, that is $1.50 a point, and the book goes to clean. At tier 0 he says "He has nothing against you." Short of money: "You haven't the money."
- **Bribes:** tier 3 (heat 200) cost $420.00 and took the heat to 60 (the bottom of tier 2); tier 4 (heat 400) cost $750.00 and took it to 150. That is $3 a point, down to the tier below, as designed. Tier 5: "He won't take your money. Your name's gone too far for that."
- **The harbor master's tab:** "Hunted in Chequamegon Bay ... Grease his palm ($420.00)", "His men go through the hold of every wanted ship that docks here", "some risk a receiver turns you in", and the WANTED bill with its reward. Reads well. Setting heat to tier 5 pops the "WANTED: DEAD OR ALIVE" front page over the port screen at once, which is right but blocks the tabs until it's closed.
- Not driven: an informant actually reporting after a sale, and bribing with the Saloon Keeper's perk.

## Pass 22: Bayfield saloon and newspapers

Scripts s104, s105. No console errors. (Sleeping is in the hideout and was covered by `e2e/hideout-life.spec.ts`; I did not replay it.)
- **Saloon:** "Buy a round" is 75 cents, three rounds a day, then "The bar's talked out for today." and the button greys; the next game day it reads "Talk enough for 3 more rounds today." Each round adds a rumor to a "heard" list with a reliability line ("Reliable: a mate off a lake steamer, this week"; "Likely: a teamster from the ore dock"; "Tall tale: an old sailor who won't ..."). Mix of local knowledge, prices ("maple sugar's selling for next to nothing there. $52.10 the cask") and legends. A bottle of whiskey is 77 cents (0 of 6 aboard, then 1 of 6). The back-room and cards hints read clearly ("opens after dark").
- **Newspapers:** three papers (Duluth Daily Lantern, Ashland Ore & Lumber Gazette, Bayfield Fishermen's Weekly) at 2 cents each. On the first week they all show Monday, April 30, 1900, labelled "Last week's paper, still on the stand." The game date is the week of May 7, so that is right. Buying took 2 cents and opened a full front page with the headline, lake news, WANTED notices, the revenue cutter's whereabouts and the weather, plus a hotel advert.
- Nothing wrong found. Not checked: the same-week edition arriving mid-week, and whether a WANTED notice or the Morrill's position in the paper matches the real state once the player is wanted.

## Pass 23: long-run economy (balance harness, main of 20 Dec, v0.10.23)

Method: the game's own balance harness (`npm run bench:economy`, plus a 100-real-hour bot run from Bayfield, about 230 game days, started with $150 and 5 CU of rope and canvas). A bot has no feel and plays a fixed strategy, so read these as the shape of the curve, not as a player's numbers. All checks passed: the five-year soak had 0 price violations.
- **Trading alone is flat.** About $118 an hour in the first 10 hours, then $108 to $112 an hour for the next 90 (net worth $11.2k at 100 h). It never grows and never falls, so no market runs dry, but there is no reward for time spent. A 45 CU hold gave only +3% over a 20 CU hold ($11.6k against $11.2k), so a bigger hull is not an income upgrade for a trader by itself.
- **Contracts are what makes it grow.** With contracts the bot earns $136/h in hours 0-10, $165/h by hour 40 and $182/h by hour 100 (20 CU, $17.1k at 100 h); with a 45 CU hold $150 rising to $189/h ($18.2k). It delivered 557 to 618 contracts with none late or failed. Contract pay was $8.7k to $9.6k of that, about half the total take.
- **Standing bonus, before and after PR 310** (45 CU, 100 h): at +10% it ends on $15.7k ($157/h late), at +50% on $18.2k ($189/h late). The early game is the same ($1.75k against $1.77k after 10 h), so the raise rewards the long run, which was the intent. The 12-hour contracts bot barely moves (+6% contract pay, still 7.7 h to a T2), so the new-player curve is unchanged.
- **T2 timing:** 9.3 real hours on trade alone, 7.7 with contracts (the plan's target is 8-12, the test floor 7); T2 costs $1,320 net.
- **Nothing to spend on later.** By hour 40 the bot holds about $6-7k, by hour 100 about $11-18k. The only sinks are the T3 hull (about $3.9k net), a few hundred dollars of upgrades, repairs and paint (all under $150 each), bribes and fines. After the T3 there is little reason to earn more; if long runs should matter, the late game needs bigger sinks (a T4, hideout building, bribes, rival feuds) or the early game needs slower income.
- **Season hold (top 5):** furs at Duluth are the best seasonal hold ($754 over 29 game days, about $26 a day); the rest are under $20 a day. No loop pays: the loop hunter's best is $50 a game day.
- Not measured: smuggling or hot-goods income, skimming and job income at the warehouses, and salvage, which a trading bot doesn't do. The real run also has fines, repairs and storms the bot skips.
