# Plan 18 playtest: winter warehouse jobs

A script for Jared. About 30 minutes. Nothing here has been run in a browser by the build; this is the first real look.

**Jump in:** `http://localhost:5173/?play&debug&date=1901-01-15&hour=9&docked=bayfield` (use `docked=duluth` for the Duluth jobs). The harbor is frozen and you are tied up at the pier.

## 1. An honest shift at Bayfield
1. Open the port screen, the Warehouse tab. Is the one-sentence instruction enough?
2. Set each line to what is on the floor, with the − n + stepper. Sign the sheet.
3. Check: the purse rises by about $6.50 to $7.50, a day passes, the clock reads 18:00, Standing with Hollister is +2.
4. Try a second shift the same day: it should refuse ("already worked").
5. Work four days. The wage should rise by 50 cents on the fifth shift.

## 2. Counting wrong, and catching the teamster
1. Set one line wrong: you are docked $1 and there is no perfect bonus.
2. Find a line where the bill does not match the floor and set it to the floor: +$1 and the suspicion eases.

## 3. Knowledge
- After shift 1 your face is known to the watchman. After 2 shifts (or one with a full carry) the journal and HUD show his rounds. After 3, the boxes name their goods.
- Do the messages say what each does, in words you follow?

## 4. Duluth: the carry stage and the latch
1. `docked=duluth`, walk to the foreman's counter (Northern Range, Bellwether, or Zenith flour). Sign the sheet.
2. Carry four crates from the pickup to the stack. Time it: 1 to 2 real minutes?
3. After you know the rounds, hold F at the side door on the last stack. Does it slip the bolt unseen?
4. After 19:00, walk to that door: it should open with no pick, that night only.
5. Try skipping the carry after a perfect sheet. No latch that night.

## 5. Skimming
1. Pocket one on a shift. Do the crate and the suspicion words ("trusted, counting, docked, let go") make sense?
2. Keep skimming. Expected: let go within about 5 shifts at Bayfield, 2 to 3 at Duluth.
3. Once let go, you cannot be hired at that job again this run. Check the report appears as "1 report not yet in", and skip to ice-out for the police heat.
4. Pocket a crate from a line where the floor has one more than the bill, leaving your count at the bill's number. Does the foreman stay quiet (+3 suspicion, no recount)?
5. Make good before the firing (pay 3 times the value). Does it clear things?

## 6. Work the winter through
On the frozen Harbor tab, **Work the winter through** should show weeks left and the total at 75% of the wage. Check the numbers against a real honest winter: the batch should be clearly the worse deal.

## 7. Questions I want your read on
- **Pay:** an honest winter is $100 to $200 (about $170 to $195 for 20 weeks). Too much, too little, or fine against a $20 to $60 voyage?
- **Carry length (plan 18 question 10):** 4 crates a shift over 14 to 20 shifts. Tedious, or about right?
- **Skim and switch:** get let go at one Duluth job, then work another. Jared decided this is allowed (a firing bars only that job).
- Anything on the Warehouse sheet still unclear?

Known gaps: no Playwright specs, a flour-house burglary does not raise its foreman's suspicion, no hush logbook line, no shift sound, and leaving the landing mid-carry lets it lapse at 18:00.
