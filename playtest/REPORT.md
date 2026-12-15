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
