# Great Lakes Pirate: sound effect inventory (updated 2026-12-07)

Regenerated from `main` after PR 236 (and everything merged since). Source of truth: `raw-assets/audio/**/sound.json` and `provenance.json`, cross-checked against `src/audio/*`. The earlier version of this file is superseded.

## Summary

- **219 audio files** ship as Opus/Ogg in `public/assets/audio/<category>/<name>.ogg`. 8 are music (`music/`, `songs/`); the rest are SFX, ambience beds, UI sounds, barks and a few musical stingers.
- **174 are still procedural** (synthesized by `tools/audio/synth.ts`, CC BY 4.0), down from 182. Of those, 8 are music, so **166 synthesized SFX, stingers and ambience** remain. Prompts for all of them are in [GENERATION-PROMPTS.md](GENERATION-PROMPTS.md).
- **45 are CC0 or public-domain recordings**, up from 37. Newly replaced by PR 236: `ships/whistle-freighter` and `whistle-tug` (bart's steam whistle, pitch-shifted), `combat/cannon` and `swivel` (rubberduck's bang pack), `foot/step-stone-1/2` and `step-grass-1/2` (Fantozzi).
- **Not files:** the open-water wind, rigging whistle and swell are made at runtime from filtered noise (`src/audio/noise.ts`).
- **Still synthesized and likely weakest:** voices and barks, the remaining footsteps (dirt, gravel, snow, wood, ice), rifles, tool and workshop sounds, ambience loops, bells, `ships/whistle-cutter`, `foghorn` and `signals/fog-whistle`.

## How regenerating works

Each sound lives in `raw-assets/audio/<category>/<name>/` with `source.flac|ogg|wav`, `sound.json` and `provenance.json`. Procedural ones are written by `npm run audio:synth`; `npm run audio -- <folder>` encodes to `public/assets/audio/...ogg` (mono 48 kHz, SFX peak -1 dB, ambience about -24 dB RMS). To replace a sound: drop the new file in as `source.<ext>` (delete the old `source.flac`), update `sound.json` `source` and `provenance.json` (license must be CC0, CC BY 4.0 or public domain), run `npm run audio -- <folder>`, update the `CREDITS.md` row, and **remove the sound from `tools/audio/synth.ts`** so a later synth run doesn't overwrite it (PR 236 shows the pattern). Runtime caps blasts to the clip length, so keep replacements at least as long as the lengths below where the sound is "cut short at runtime".

In the tables, **Origin** is `synth` or `CC0`, **Len** is the source length in seconds, KB is the Opus size, and **Used by** is the `src/audio` module.


## Sailing (hull, rigging, anchor)

Folder: `public/assets/audio/sailing/` · 14 files (0 synth, 14 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `anchor-splash.ogg` | oneshot / sfx | Anchor hitting the water | CC0: OpenGameArt: 40 CC0 water / splash / slime SFX (`splash_04.ogg`), rubberduck | 1.0 | 7 | `sailing-audio.ts` |
| `chain-1.ogg` | oneshot / sfx | Anchor chain running out (one link burst) | CC0: OpenGameArt: 80 CC0 RPG SFX (`chain_01.ogg`), rubberduck | 0.5 | 4 | `sailing-audio.ts` |
| `chain-2.ogg` | oneshot / sfx | Anchor chain running out (one link burst) | CC0: OpenGameArt: 80 CC0 RPG SFX (`chain_02.ogg`), rubberduck | 0.5 | 4 | `sailing-audio.ts` |
| `chain-3.ogg` | oneshot / sfx | Anchor chain running out (one link burst) | CC0: OpenGameArt: 80 CC0 RPG SFX (`chain_03.ogg`), rubberduck | 0.9 | 7 | `sailing-audio.ts` |
| `creak.ogg` | oneshot / sfx | Rigging and hull creak (sliced at runtime) | CC0: OpenGameArt: Tree Creaking (`tree_creak.flac`), Department64; cleaned up by AntumDeluge | 6.6 | 41 | `sailing-audio.ts` |
| `fill.ogg` | oneshot / sfx | A sail filling with a thump | CC0: OpenGameArt: Dragon Flap (`dragonflap.wav`), vishwajai | 2.4 | 13 | `sailing-audio.ts` |
| `hoist.ogg` | oneshot / sfx | Halyard winch while a sail goes up or down | CC0: OpenGameArt: Chain winch sounds (`winch - Marker #2.wav`), bart | 1.8 | 14 | `sailing-audio.ts` |
| `luff.ogg` | oneshot / sfx | Canvas flapping while luffing | CC0: OpenGameArt: Large Wings Flap (`wings_flap_large.flac`), AntumDeluge, from "fast simple chop 5" by dave.des (freesound.org/s/127197) | 2.6 | 15 | `sailing-audio.ts` |
| `slap-1.ogg` | oneshot / sfx | A wave slapping the hull | CC0: OpenGameArt: 40 CC0 water / splash / slime SFX (`splash_02.ogg`), rubberduck | 0.7 | 6 | `sailing-audio.ts` |
| `slap-2.ogg` | oneshot / sfx | A wave slapping the hull | CC0: OpenGameArt: 40 CC0 water / splash / slime SFX (`splash_03.ogg`), rubberduck | 0.8 | 7 | `sailing-audio.ts` |
| `slap-3.ogg` | oneshot / sfx | A wave slapping the hull | CC0: OpenGameArt: 40 CC0 water / splash / slime SFX (`splash_06.ogg`), rubberduck | 0.5 | 5 | `sailing-audio.ts` |
| `wash.ogg` | loop / ambience | Water rushing along the hull (loop) | CC0: OpenGameArt: 100 CC0 SFX #2 (`sfx100v2_loop_water_01.ogg`), rubberduck | 6.4 | 43 | `sailing-audio.ts` |
| `wave-break.ogg` | oneshot / sfx | A breaking sea against the hull in heavy weather | CC0: OpenGameArt: Beach Ocean Waves (`wave_01_cc0-18363__jasinski__alkaibeach.flac`), jasinski (freesound.org/s/18363); extracted by qubodup | 4.0 | 25 | `sailing-audio.ts` |
| `windlass.ogg` | oneshot / sfx | Anchor windlass ratchet | CC0: OpenGameArt: Chain winch sounds (`winch - Marker #8.wav`), bart | 3.6 | 27 | `sailing-audio.ts` |

## Weather

Folder: `public/assets/audio/weather/` · 3 files (0 synth, 3 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `rain.ogg` | loop / ambience | Rain falling (loop) | CC0: OpenGameArt: Rain (loopable) (`Rain OGG.zip: 1.ogg`), Ylmir | 27.0 | 176 | `world-audio.ts` |
| `thunder-far.ogg` | oneshot / ambience | Distant thunder rolling | CC0: OpenGameArt: 100 CC0 SFX #2 (`sfx100v2_thunder_01.ogg`), rubberduck | 5.3 | 27 | `world-audio.ts` |
| `thunder-near.ogg` | oneshot / ambience | A close thunderclap and its long rumble | CC0: OpenGameArt: Rain + long thunder (`rain-thunder.ogg`), WuxiaScrub | 44.4 | 156 | `world-audio.ts` |

## Wildlife

Folder: `public/assets/audio/wildlife/` · 9 files (0 synth, 9 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `gull-1.ogg` | oneshot / ambience | A gull's laughing long call | CC0: OpenGameArt: Solo Seagull Sound Effects (`Seagull Ambient 1.wav`), Rango Mango | 3.9 | 29 | `world-audio.ts` |
| `gull-2.ogg` | oneshot / ambience | Gull calls | CC0: OpenGameArt: Solo Seagull Sound Effects (`Seagull Ambient 2.wav`), Rango Mango | 1.6 | 12 | `world-audio.ts` |
| `gull-3.ogg` | oneshot / ambience | Gull mewing | CC0: OpenGameArt: Solo Seagull Sound Effects (`Seagull Ambient 3.wav`), Rango Mango | 1.1 | 9 | `world-audio.ts` |
| `gull-4.ogg` | oneshot / ambience | A gull's long mew | CC0: OpenGameArt: Solo Seagull Sound Effects (`Seagull Ambient 5.wav`), Rango Mango | 1.5 | 12 | `world-audio.ts` |
| `gull-5.ogg` | oneshot / ambience | Gull calls | CC0: OpenGameArt: Solo Seagull Sound Effects (`Seagull Ambient 7.wav`), Rango Mango | 0.9 | 7 | `world-audio.ts` |
| `loon-1.ogg` | oneshot / ambience | A loon's yodel | CC0: Wikimedia Commons: Loons.ogg (US Fish and Wildlife Service, 44loons.mp3) (`Loons.ogg`), U.S. Fish and Wildlife Service | 24.1 | 12 | `world-audio.ts` |
| `loon-2.ogg` | oneshot / ambience | A loon's wail | CC0: Wikimedia Commons: Loons.ogg (US Fish and Wildlife Service, 44loons.mp3) (`Loons.ogg`), U.S. Fish and Wildlife Service | 24.1 | 12 | `world-audio.ts` |
| `loon-3.ogg` | oneshot / ambience | A loon calling | CC0: Wikimedia Commons: Loons.ogg (US Fish and Wildlife Service, 44loons.mp3) (`Loons.ogg`), U.S. Fish and Wildlife Service | 24.1 | 7 | `world-audio.ts` |
| `loon-4.ogg` | oneshot / ambience | A loon's tremolo | CC0: Wikimedia Commons: Loons.ogg (US Fish and Wildlife Service, 44loons.mp3) (`Loons.ogg`), U.S. Fish and Wildlife Service | 24.1 | 5 | `world-audio.ts` |

## Harbor work

Folder: `public/assets/audio/harbor/` · 5 files (2 synth, 3 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `car-bang.ogg` | oneshot / ambience | A railroad car's coupling taking up slack: one heavy iron bang | CC0: OpenGameArt: 100 CC0 metal and wood SFX (`metal_slam_01.ogg`), rubberduck | 0.6 | 6 | `harbor-audio.ts` |
| `hammer-metal.ogg` | oneshot / ambience | Hammering on iron, driving barrel hoops or spikes (sliced at runtime) | CC0: OpenGameArt: 68 Workshop Sounds (`workshop/workshop - metal hammering 4.wav`), bart | 6.5 | 46 | `harbor-audio.ts` |
| `hammer-wood.ogg` | oneshot / ambience | Steady wooden hammering, a mallet on the caulking iron (sliced at runtime) | CC0: OpenGameArt: 68 Workshop Sounds (`workshop/workshop - wood hammering.wav`), bart | 9.2 | 64 | `harbor-audio.ts` |
| `mill-saw.ogg` | oneshot / ambience | A steam sawmill's head saw taking one cut through a log, and the slab dropping | synth: Additive saw whine at a 560 Hz tooth rate that sags under load, band-passed noise for the cut, a low thud | 7.5 | 69 | `harbor-audio.ts` |
| `ore-dump.ogg` | oneshot / ambience | An ore car dumping into an ore dock's pocket: door clang, the ore rushing down, door shut | synth: Modal steel-plate clangs, low-passed and band-passed noise for the rush, dense short rock pings | 6.5 | 52 | `harbor-audio.ts` |

## Port, trade and paperwork

Folder: `public/assets/audio/port/` · 7 files (0 synth, 7 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `coins-1.ogg` | oneshot / ui | A few coins counted onto the counter | CC0: OpenGameArt: 80 CC0 RPG SFX (`item_coins_01.ogg`), rubberduck | 0.4 | 2 | `port-audio.ts` |
| `coins-2.ogg` | oneshot / ui | A few coins counted onto the counter | CC0: OpenGameArt: 80 CC0 RPG SFX (`item_coins_02.ogg`), rubberduck | 0.6 | 4 | `port-audio.ts` |
| `coins-3.ogg` | oneshot / ui | A few coins counted onto the counter | CC0: OpenGameArt: 80 CC0 RPG SFX (`item_coins_03.ogg`), rubberduck | 0.5 | 3 | `port-audio.ts` |
| `coins-pile.ogg` | oneshot / ui | A heap of coins poured out: a big sale or purchase | CC0: OpenGameArt: 80 CC0 RPG SFX (`item_coins_04.ogg`), rubberduck | 1.6 | 10 | `port-audio.ts` |
| `paper-close.ogg` | oneshot / ui | Paper folded away: the journal or the port screen closes | CC0: OpenGameArt: Opening and Closing a Map Sounds (`snd_close_map.wav`), Spring Spring | 1.6 | 9 | `port-audio.ts` |
| `paper-open.ogg` | oneshot / ui | Paper unfolding: the journal or the port screen opens | CC0: OpenGameArt: Opening and Closing a Map Sounds (`snd_use_map.wav`), Spring Spring | 1.5 | 8 | `port-audio.ts` |
| `pen.ogg` | oneshot / ui | A pen scratching an entry into the ledger (sliced at runtime) | CC0: OpenGameArt: Pencil Sounds (`flac/pencil_write.flac`), NachtmahrTV (freesound.org/s/571800); packed by AntumDeluge | 1.4 | 9 | `port-audio.ts` |

## Ship whistles

Folder: `public/assets/audio/ships/` · 5 files (2 synth, 3 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `foghorn.ogg` | oneshot / sfx | A sailing vessel's hand-pumped fog horn, one blast (cut short at runtime) | synth: Additive reed horn at 233 Hz with nasal formants, bellows swell and breath noise | 3.0 | 29 | built from id pattern |
| `whistle-chime.ogg` | oneshot / sfx | Package steamer chime whistle: a real multi-bell ship whistle, one long blast (cut short at runtime) | CC0: radio aporee, via the Internet Archive: "William Kennedy & Sons/Black Clawson Kennedy Whistle \"There She Blows\"", Community Waterfront Heritage Centre, Owen Sound, Ontario (`WilliamKennedySonsBlackClawsonKennedyWhistle.ogg`), radio aporee recordist (azzfam), 2016 | 91.5 | 73 | built from id pattern |
| `whistle-cutter.ogg` | oneshot / sfx | Revenue cutter Morrill's whistle: two bells with a slow warble, one long blast (cut short at runtime) | synth: Additive steam whistle: Two bells at 349 and 415 Hz with a 40-cent warble at 2.2 Hz, pressure-following pitch, band-passed steam noise | 5.0 | 42 | `law-audio.ts` |
| `whistle-freighter.ogg` | oneshot / sfx | Steam ore freighter whistle: a recorded steam whistle pitched down for a deep bell, one long blast (cut short at runtime) | CC0: OpenGameArt: "Steam whistle" (`steam_whistle.wav`), bart | 2.3 | 19 | built from id pattern |
| `whistle-tug.ogg` | oneshot / sfx | Fish tug whistle: a recorded steam whistle pitched up for a small shrill bell, one long blast (cut short at runtime) | CC0: OpenGameArt: "Steam whistle" (`steam_whistle.wav`), bart | 2.3 | 21 | `law-audio.ts` |

## Lighthouse signals

Folder: `public/assets/audio/signals/` · 2 files (2 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `fog-bell.ogg` | oneshot / sfx | Lighthouse fog bell, one stroke | synth: Additive bronze bell partials (hum, prime, tierce, quint, nominal and up) on a 247 Hz prime, with a clapper click | 6.0 | 45 | `world-audio.ts` |
| `fog-whistle.ogg` | oneshot / sfx | Lighthouse steam fog whistle, one long blast (cut short at runtime) | synth: Additive steam bell whistle at 196 Hz with pressure-following pitch and band-passed steam noise | 7.0 | 53 | `world-audio.ts` |

## Law, cutter and lockup

Folder: `public/assets/audio/law/` · 13 files (13 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `bow-gun.ogg` | oneshot / sfx | The cutter's bow gun, one round: a crack, a falling boom, the report rolling back | synth: Band-passed noise crack, a pitch-dropping 48 Hz sine and low-passed noise body, delayed low-passed echoes | 3.8 | 19 | `combat-mix.ts`, `law-audio.ts` |
| `cutter-bell.ogg` | oneshot / sfx | The revenue cutter's bell, one stroke | synth: Additive ship's bell partials on a 690 Hz prime, with a clapper click | 3.2 | 29 | `law-audio.ts` |
| `cutter-engine.ogg` | loop / sfx | The revenue cutter's engine across the water: the screw's beat, the engine's thud, crosshead knocks, the blower (8 revolutions at 96 rpm, looped) | synth: Low-passed noise beating at the blade rate, low thuds, short damped metal knocks, a 118 Hz hum | 5.5 | 31 | `law-audio.ts` |
| `lockup-door.ogg` | oneshot / ui | The lockup's cell door going shut: a creak, the iron door banging home, bolt and key | synth: Stick-slip pulses through resonant band-passes for the hinge, modal iron clangs, thuds, a stone-room reverb | 3.6 | 25 | `law-audio.ts` |
| `lockup-release.ogg` | oneshot / ui | Let out of the lockup: the key turned, the bolt drawn, the door creaking open | synth: Clicks and a clang for the lock, band-passed noise for the bolt, a long stick-slip creak, a stone-room reverb | 4.0 | 32 | `law-audio.ts` |
| `newsboy.ogg` | oneshot / voice | A paper boy crying the new edition down the street: "Pa-per! Pa-per!" | synth: Formant synthesis: a band-limited pulse train through three moving resonances on a boy's pitch, a street slap-back | 3.0 | 22 | `law-audio.ts` |
| `rifle.ogg` | oneshot / sfx | A deputy's rifle shot, with a short slap back off the water | synth: Band-passed noise crack, low-passed noise body and tail, one band-passed echo | 1.6 | 8 | `combat-mix.ts`, `law-audio.ts` |
| `rigging-hit.ogg` | oneshot / sfx | A round through the rigging: wood splintering, a stay parting, canvas tearing | synth: Dense band-passed noise crackle, a pitch-dropping harmonic twang, rough band-passed noise | 1.8 | 15 | `combat-mix.ts`, `law-audio.ts` |
| `shot-splash.ogg` | oneshot / sfx | A round landing in the water: a thump, the column thrown up, the water falling back | synth: Low-passed thump, band-passed noise whoosh and fizz, a patter of short rising blips | 2.6 | 16 | `combat-mix.ts`, `law-audio.ts` |
| `stinger-wanted-cool.ogg` | oneshot / music | Wanted stinger, a region has cooled off: a soft falling phrase that settles on G | synth: Original motif; synthesized concertina, guitar, fiddle drone, frame drum and bell, Freeverb-style reverb | 4.3 | 71 | `law-audio.ts` |
| `stinger-wanted-hunted.ogg` | oneshot / music | Wanted stinger, hunted (tiers 3-4): the drum marches, a falling minor run, a held A minor | synth: Original motif; synthesized concertina, guitar, fiddle drone, frame drum and bell, Freeverb-style reverb | 4.4 | 67 | `law-audio.ts` |
| `stinger-wanted-most.ogg` | oneshot / music | Wanted stinger, most wanted (tier 5): a deep bell tolls three times over a muffled roll | synth: Original motif; synthesized concertina, guitar, fiddle drone, frame drum and bell, Freeverb-style reverb | 7.3 | 115 | `law-audio.ts` |
| `stinger-wanted-rise.ogg` | oneshot / music | Wanted stinger, word has reached the law (tiers 1-2): a drum stroke, a chord that sours | synth: Original motif; synthesized concertina, guitar, fiddle drone, frame drum and bell, Freeverb-style reverb | 3.3 | 50 | `law-audio.ts` |

## Combat and boarding

Folder: `public/assets/audio/combat/` · 17 files (15 synth, 2 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `ball-splash.ogg` | oneshot / sfx | A rifle ball into the water: a plip and a little spray | synth: A rising sine blip, band-passed noise spray, short rising drips | 0.7 | 4 | `combat-audio.ts`, `combat-mix.ts` |
| `ball-zip.ogg` | oneshot / sfx | A rifle ball going by close: a short zip | synth: Band-passed noise sliding from 3.2 to 1.7 kHz around a sharp tick | 0.5 | 3 | `combat-audio.ts`, `combat-mix.ts` |
| `boarding-fight.ogg` | oneshot / sfx | The boarding fight: men shouting, handspikes and steel clashing, feet on the deck, a pistol or two | synth: Formant-synthesized shouts (no words), struck-plate clangs and thuds, two pitched-up rifle shots | 4.6 | 45 | `combat-audio.ts` |
| `boiler.ogg` | oneshot / sfx | A steamer's boiler bursting: a huge blast, steam roaring out, iron ringing, wreckage falling into the lake | synth: A pitch-dropping 32 Hz sine and low-passed noise body, wavering band-passed steam noise, struck-plate clangs, splashes, low-passed echoes | 7.5 | 42 | `combat-audio.ts`, `combat-mix.ts` |
| `cannon.ogg` | oneshot / sfx | The light cannon fired from her own deck: a deep bang (recorded, a cannon-style firework bang) | CC0: OpenGameArt: 25 CC0 bang / firework SFX (`cannon_01.ogg`), rubberduck | 1.2 | 8 | `combat-audio.ts`, `combat-mix.ts` |
| `chase-drums.ogg` | loop / music | "Hard Alee", the chase layer (16 bars in D dorian at 138, 27.83 s, looped with the other stem): the frame drum and a low drum on a reel rhythm, low strings pulsing on the root | synth: Original tune; synthesized frame drum, bowed strings (sawtooth through body resonances) and concertina, Freeverb-style reverb, the tail folded onto the head for a seamless loop | 27.8 | 577 | `combat-audio.ts` |
| `chase-fiddle.ogg` | loop / music | "Hard Alee", the chase layer (16 bars in D dorian at 138, 27.83 s, looped with the other stem): a reel-like fiddle tune and concertina stabs on the off-beats | synth: Original tune; synthesized frame drum, bowed strings (sawtooth through body resonances) and concertina, Freeverb-style reverb, the tail folded onto the head for a seamless loop | 27.8 | 479 | `combat-audio.ts` |
| `crew-cheer.ogg` | oneshot / voice | Your crew's cheer: three ragged huzzahs | synth: Formant-synthesized shouts in a dozen voices, a little reverb | 2.8 | 16 | `combat-audio.ts` |
| `crew-defiant.ogg` | oneshot / voice | Her crew won't strike: a rough shout together, twice, and handspikes rapped on the rail | synth: Formant-synthesized shouts in unison, short wooden thuds | 2.6 | 15 | `combat-audio.ts` |
| `crew-strike.ogg` | oneshot / voice | Her crew calling out to hold fire as she strikes, and her bell rung fast | synth: Formant-synthesized falling calls, additive ship's bell strokes on an 880 Hz prime | 3.4 | 26 | `combat-audio.ts`, `combat-mix.ts` |
| `grapple.ogg` | oneshot / sfx | The grapple: the hook swung and thrown, biting on her rail, the line hauled taut, the hulls grinding together | synth: Swinging band-passed noise, a struck-plate clang and thuds, stick-slip rope creaks, juddering band-passed noise | 3.6 | 36 | `combat-audio.ts` |
| `hit-canvas.ogg` | oneshot / sfx | A round through a sail: a dull punch, the cloth ripping, the torn canvas flogging | synth: Low-passed noise punch, rough band-passed noise rip, a flapping band-passed noise burst | 1.6 | 16 | `combat-audio.ts`, `combat-mix.ts` |
| `hit-wood.ogg` | oneshot / sfx | A round into her side or deck: planking stove in, timber splitting, splinters, bits coming down | synth: Two low thuds, band-passed impulse crackle, noise-burst splinters and small knocks | 2.1 | 16 | `combat-audio.ts`, `combat-mix.ts` |
| `rifle.ogg` | oneshot / sfx | A rifle fired close to, then the lever worked | synth: The deputies' rifle (synth-law) with a sharper crack, and damped metallic ticks for the lever | 1.7 | 10 | `combat-audio.ts`, `combat-mix.ts` |
| `shot-flyby.ogg` | oneshot / sfx | A round shot going by: a rushing, warbling whistle that drops in pitch as it passes | synth: Two band-passed noise bands and a faint warbling tone, their pitch falling through the pass (Doppler) | 2.0 | 13 | `combat-audio.ts`, `combat-mix.ts` |
| `stinger-struck.ogg` | oneshot / music | She strikes: the chase tune runs up and resolves onto D major | synth: Original motif; synthesized fiddle, concertina and frame drum, Freeverb-style reverb | 4.4 | 73 | `combat-audio.ts` |
| `swivel.ogg` | oneshot / sfx | The bow swivel fired, heard from the deck: a sharp bang (recorded, a short firework shot) | CC0: OpenGameArt: 25 CC0 bang / firework SFX (`shot_02.ogg`), rubberduck | 0.4 | 3 | `combat-audio.ts`, `combat-mix.ts` |

## On foot (steps, doors, locks, barks, ambience)

Folder: `public/assets/audio/foot/` · 45 files (41 synth, 4 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `bark-giveup.ogg` | oneshot / voice | A guard letting it go: a falling grunt | synth: Formant-synthesized syllables (no words) | 0.9 | 9 | `foot-audio.ts` |
| `bark-hey.ogg` | oneshot / voice | A guard raising the alarm: a sharp shout and a second, harder | synth: Formant-synthesized syllables (no words) | 1.3 | 11 | `foot-audio.ts` |
| `bark-hm.ogg` | oneshot / voice | A guard grown suspicious: a short questioning hum | synth: Formant-synthesized syllables (no words) | 0.7 | 5 | `foot-audio.ts` |
| `bark-mutter.ogg` | oneshot / voice | A guard searching: a low grumble | synth: Formant-synthesized syllables (no words) | 1.7 | 12 | `foot-audio.ts` |
| `bark-who.ogg` | oneshot / voice | A guard challenging: two rising syllables, no words | synth: Formant-synthesized syllables (no words) | 1.1 | 11 | `foot-audio.ts` |
| `bars.ogg` | oneshot / sfx | Cell bars rattled and banged: iron ringing in a small room | synth: Struck-plate clangs and thuds, Freeverb-style reverb | 1.9 | 20 | `foot-audio.ts` |
| `bottle.ogg` | oneshot / sfx | A bottle of whiskey passed over: the cork, and a long pull at it | synth: Stick-slip squeak, a damped 620 Hz sine pop, rising sine glugs | 1.8 | 20 | `foot-audio.ts` |
| `cosh.ogg` | oneshot / sfx | The cosh: a dull crack, the breath going out of him, and he folds | synth: A thud and a band-passed noise crack, a low-passed formant grunt, a low thud | 1.3 | 14 | `foot-audio.ts` |
| `crate-down.ogg` | oneshot / sfx | A crate set down: a heavy wooden knock and what is inside settling | synth: Pitch-dropping sine thuds and band-passed noise | 0.8 | 9 | `foot-audio.ts` |
| `crate-lift.ogg` | oneshot / sfx | A crate taken up: it scrapes off the stack and its boards take the strain | synth: Band-passed noise scrape, stick-slip knocks, a thud | 0.9 | 8 | `foot-audio.ts` |
| `crickets.ogg` | loop / ambience | Crickets on a summer night: three of them, each at its own pitch and pace | synth: Three pulsed sines (3.9 to 4.75 kHz), three pulses to a chirp, a whole number of chirps to the loop | 9.0 | 90 | `foot-audio.ts` |
| `crowbar.ogg` | oneshot / sfx | A lock forced with the crowbar: the wood groaning, the hasp tearing out, the lock on the floor | synth: Stick-slip band-passed noise knocks, a noise crack, thuds and struck-plate clangs | 1.6 | 18 | `foot-audio.ts` |
| `docks-night.ogg` | loop / ambience | The docks at night: the lake lapping at the piles, a hull easing on her lines | synth: Low-passed and band-passed noise under slow value-noise swells, sine drips, far stick-slip creaks | 16.0 | 104 | `foot-audio.ts` |
| `door.ogg` | oneshot / sfx | A door swung on dry hinges | synth: A wandering sawtooth through two band-pass resonances, a soft thud | 1.3 | 14 | `foot-audio.ts` |
| `forest.ogg` | loop / ambience | The island's woods: wind moving through leaves and needles, coming and going | synth: Band-passed and low-passed noise under slow value-noise gusts | 18.0 | 111 | `foot-audio.ts` |
| `keys.ogg` | oneshot / sfx | A ring of keys lifted or turned | synth: Fourteen damped high sines at random | 1.0 | 7 | `foot-audio.ts` |
| `knife.ogg` | oneshot / sfx | The knife: steel out, a short blow, a breath, a fall | synth: Band-passed noise, a damped sine, low-passed noise, a low-passed formant breath, a thud | 1.2 | 11 | `foot-audio.ts` |
| `land.ogg` | oneshot / sfx | Landing from a height: both boots and the breath knocked out | synth: Two pitch-dropping sine thuds, low-passed and band-passed noise | 0.6 | 6 | `foot-audio.ts` |
| `lock-click.ogg` | oneshot / sfx | A pin set too hard: the click that carries | synth: A band-passed noise click and two damped sines | 0.2 | 4 | `foot-audio.ts` |
| `lock-open.ogg` | oneshot / sfx | A lock giving: the bolt drawn and the hasp dropping | synth: The lock click, a wooden thud and a short struck-plate clang | 0.8 | 10 | `foot-audio.ts` |
| `lock-pick.ogg` | oneshot / sfx | A pick and a tension wrench at work in a lock: small scrapes and ticks | synth: Short damped high sines and band-passed noise rasps at random | 1.4 | 15 | `foot-audio.ts` |
| `pick-snap.ogg` | oneshot / sfx | A lockpick snapping in the lock | synth: A band-passed noise crack and damped high sines | 0.5 | 4 | `foot-audio.ts` |
| `police-whistle.ogg` | oneshot / sfx | A constable's pea whistle: two long shrill blasts | synth: A 2.85 kHz tone chopped at 41 Hz by the pea, band-passed air noise, a little reverb | 2.4 | 17 | `foot-audio.ts` |
| `rope.ogg` | oneshot / sfx | A man tied up: rope drawn through and hauled tight, twice | synth: Band-passed noise draws and stick-slip knocks | 1.5 | 14 | `foot-audio.ts` |
| `saloon-room.ogg` | loop / ambience | The saloon's room: men talking low, a laugh, glasses, a chair | synth: Formant-synthesized syllables in eight voices (no words), damped sine pings, low-passed, reverb | 14.0 | 116 | `foot-audio.ts` |
| `saloon-tune.ogg` | loop / ambience | "The Little Brown Bulls" (traditional; 20 bars of 6/8 in E minor at 276 eighths a minute, 26.09 s, looped): the saloon's concertina over a vamping guitar | synth: Traditional melody, public domain: Franz Rickaby, Ballads and Songs of the Shanty-Boy (Harvard University Press, 1926), no. 13 "The Little Brown Bulls", p. 65. Original arrangement; synthesized concertina and plucked guitar, a little reverb, the tail folded onto the head for a seamless loop | 26.1 | 275 | `foot-audio.ts`, `foot-mix.ts` |
| `shiver.ogg` | oneshot / voice | A shivering breath in cold water: in through the teeth in jerks, and out | synth: Band-passed noise gated at 13 Hz on the way in, smooth on the way out | 1.7 | 12 | `foot-audio.ts` |
| `step-dirt-1.ogg` | oneshot / sfx | A footstep on dirt or sand: a soft thump and a scuff (variant 1) | synth: Low-passed noise thumps and a short band-passed scuff | 0.4 | 5 | built from id pattern |
| `step-dirt-2.ogg` | oneshot / sfx | A footstep on dirt or sand: a soft thump and a scuff (variant 2) | synth: Low-passed noise thumps and a short band-passed scuff | 0.4 | 5 | built from id pattern |
| `step-grass-1.ogg` | oneshot / sfx | A footstep in grass (recorded, one step on soft ground) (variant 1) | CC0: OpenGameArt: Fantozzi's Footsteps (Grass/Sand & Stone) (`Fantozzi-SandL1.flac`), Fantozzi (OpenGameArt upload; from freesound.org/people/Fantozzi/packs/10338) | 0.4 | 4 | built from id pattern |
| `step-grass-2.ogg` | oneshot / sfx | A footstep in grass (recorded, one step on soft ground) (variant 2) | CC0: OpenGameArt: Fantozzi's Footsteps (Grass/Sand & Stone) (`Fantozzi-SandR1.flac`), Fantozzi (OpenGameArt upload; from freesound.org/people/Fantozzi/packs/10338) | 0.4 | 3 | built from id pattern |
| `step-gravel-1.ogg` | oneshot / sfx | A footstep on gravel: a thump under a scatter of stones (variant 1) | synth: A low-passed noise thump and sixteen short band-passed noise grains | 0.4 | 5 | built from id pattern |
| `step-gravel-2.ogg` | oneshot / sfx | A footstep on gravel: a thump under a scatter of stones (variant 2) | synth: A low-passed noise thump and sixteen short band-passed noise grains | 0.4 | 5 | built from id pattern |
| `step-snow-1.ogg` | oneshot / sfx | A footstep in snow: a squeaking crunch (variant 1) | synth: Band-passed noise broken up by fast value noise, a low-passed thump | 0.4 | 4 | built from id pattern |
| `step-snow-2.ogg` | oneshot / sfx | A footstep in snow: a squeaking crunch (variant 2) | synth: Band-passed noise broken up by fast value noise, a low-passed thump | 0.4 | 4 | built from id pattern |
| `step-stone-1.ogg` | oneshot / sfx | A footstep on stone (recorded, one step) (variant 1) | CC0: OpenGameArt: Fantozzi's Footsteps (Grass/Sand & Stone) (`Fantozzi-StoneL1.flac`), Fantozzi (OpenGameArt upload; from freesound.org/people/Fantozzi/packs/10338) | 0.4 | 3 | built from id pattern |
| `step-stone-2.ogg` | oneshot / sfx | A footstep on stone (recorded, one step) (variant 2) | CC0: OpenGameArt: Fantozzi's Footsteps (Grass/Sand & Stone) (`Fantozzi-StoneR2.flac`), Fantozzi (OpenGameArt upload; from freesound.org/people/Fantozzi/packs/10338) | 0.3 | 3 | built from id pattern |
| `step-wood-1.ogg` | oneshot / sfx | A footstep on planks: a hollow knock, heel and toe (variant 1) | synth: Two pitch-dropping sine knocks and a band-passed noise resonance | 0.4 | 4 | built from id pattern |
| `step-wood-2.ogg` | oneshot / sfx | A footstep on planks: a hollow knock, heel and toe (variant 2) | synth: Two pitch-dropping sine knocks and a band-passed noise resonance | 0.4 | 4 | built from id pattern |
| `stinger-spotted.ogg` | oneshot / music | Seen by the watch: a drum stroke, a diminished stab on the concertina, the line climbing | synth: Original motif; synthesized frame drum, concertina and fiddle drone, Freeverb-style reverb | 2.7 | 45 | `foot-audio.ts` |
| `stone.ogg` | oneshot / sfx | A thrown stone coming down: it cracks on something and skitters | synth: Band-passed noise clicks and damped sines at shortening gaps | 0.9 | 10 | `foot-audio.ts` |
| `swim-splash.ogg` | oneshot / sfx | Going into the lake: the slap, the water closing over, drips | synth: Band-passed and low-passed noise bursts, rising sine drips | 1.6 | 9 | `foot-audio.ts` |
| `swim-stroke-1.ogg` | oneshot / sfx | A swimming stroke: an arm through the water and the water running off (variant 1) | synth: Band-passed noise under a hump, low-passed noise, rising sine drips | 0.9 | 8 | `foot-audio.ts` |
| `swim-stroke-2.ogg` | oneshot / sfx | A swimming stroke: an arm through the water and the water running off (variant 2) | synth: Band-passed noise under a hump, low-passed noise, rising sine drips | 0.9 | 8 | `foot-audio.ts` |
| `tension.ogg` | loop / ambience | The stealth layer (12 beats at 54, 13.33 s, looped): a low open fifth on bowed strings, a heartbeat on a muffled drum, one high held note now and then | synth: Original; synthesized fiddle drone and low-passed frame drum, Freeverb-style reverb, the tail folded onto the head for a seamless loop | 13.3 | 150 | `foot-audio.ts` |

## Hideout building and crafting

Folder: `public/assets/audio/hideout/` · 14 files (14 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `cooperage.ogg` | oneshot / sfx | The cooperage at work: the hoop driver walked round a barrel under the mallet, and the head struck to sound it | synth: Sine thuds under struck-plate clangs rising in pitch, a pitch-dropping sine boom | 3.6 | 44 | `hideout-audio.ts` |
| `forge.ogg` | oneshot / sfx | The smithy at work: the bellows on the fire, heavy-tap-tap on the anvil three times, the quench hissing | synth: Low-passed noise fire and bellows, struck-plate anvil rings with damped sines, high band-passed noise hiss, sine bubbles, reverb | 5.2 | 45 | `hideout-audio.ts` |
| `hammer-1.ogg` | oneshot / sfx | Driving a nail: a tap to set it, blows ringing higher as it goes in, the last one seating it (variant 1) | synth: Band-passed noise cracks, damped sines rising blow to blow, pitch-dropping sine thuds | 1.8 | 14 | `hideout-audio.ts` |
| `hammer-2.ogg` | oneshot / sfx | Driving a nail: a tap to set it, blows ringing higher as it goes in, the last one seating it (variant 2) | synth: Band-passed noise cracks, damped sines rising blow to blow, pitch-dropping sine thuds | 2.1 | 17 | `hideout-audio.ts` |
| `launch.ogg` | oneshot / sfx | A ship launched from the slipway: the dog-shores knocked out, the cradle groaning, the rumble down the greased ways, the splash and the wash | synth: Sine thuds and band-passed ticks, stick-slip creaks, doubly low-passed noise rumble under a band-passed hiss with a value-noise judder, a band-passed and low-passed noise splash with spray, a low-passed wash, reverb | 8.1 | 51 | `hideout-audio.ts` |
| `place-knock.ogg` | oneshot / ui | A piece placed in the plan: a short wooden knock | synth: A pitch-dropping sine thud, band-passed noise and a short damped sine | 0.2 | 2 | `hideout-audio.ts` |
| `plane.ogg` | oneshot / sfx | A plane taking two shavings off a board | synth: High band-passed noise under value-noise flutter, a 950 Hz rasp, small thuds | 1.7 | 15 | `hideout-audio.ts` |
| `pry-down.ogg` | oneshot / sfx | A piece taken down: the bar bites, the boards groan, a nail squeals out, the boards clatter onto the pile | synth: A struck-plate clang, stick-slip knocks, a wobbling rising sine squeal, noise cracks and sine thuds | 2.1 | 19 | `hideout-audio.ts` |
| `refused-thud.ogg` | oneshot / ui | A piece refused: a dull, muffled thud | synth: Two low pitch-dropping sine thuds, low-passed | 0.3 | 3 | `hideout-audio.ts` |
| `saw.ogg` | oneshot / sfx | A hand saw through a board: four strokes, push and pull, and the offcut dropping | synth: Band-passed noise chopped at the teeth rate over a 620 Hz body resonance, a noise crack and sine thuds | 2.6 | 18 | `hideout-audio.ts` |
| `still-at-work.ogg` | loop / ambience | A still at work (6 s, looped): the pot simmering, the fire under it, the run dripping into a jug | synth: Low-passed noise fire, rising-sine bubbles, damped sine plinks | 7.0 | 38 | `hideout-audio.ts` |
| `still-load.ogg` | oneshot / sfx | The still loaded: mash poured in, the copper cap seated, a match and the fire taking, the first bubbles | synth: Band-passed noise pour with rising-sine glugs, a struck-plate clang, a noise burst, low-passed noise fire | 4.4 | 33 | `hideout-audio.ts` |
| `stone-set.ogg` | oneshot / sfx | A dressed stone set in mortar: it slides on the bed, settles, and a mallet taps it to the line | synth: Band-passed noise scrape with grit grains, a low sine thud, noise clicks and short damped sines | 1.5 | 14 | `hideout-audio.ts` |
| `work-yard.ogg` | loop / ambience | The yard at work, the work session's bed (8 s, looped): saws and hammers going in turn a little way off, a board thrown down, the open air | synth: The saw and hammer generators low-passed and reverberated over low-passed noise air | 9.0 | 56 | `hideout-audio.ts` |

## Island, cave and wildlife

Folder: `public/assets/audio/island/` · 20 files (20 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `bear-crash.ogg` | oneshot / sfx | A bear crashing off through the brush: a heavy gallop, branches snapping, going away | synth: Low sine thumps in threes with band-passed brush, short band-passed twig snaps, fading and low-passed with distance, a short reverb | 5.9 | 25 | `island-mix.ts`, `island-audio.ts` |
| `bear-growl.ogg` | oneshot / voice | A bear growling low: a rolling voice with a rattle in it, swelling and dying (2.6 s) | synth: A 78 Hz voice with harmonic shaping, a slow wander rattle, low-passed reverb | 5.1 | 28 | `island-mix.ts`, `island-audio.ts` |
| `bear-huff.ogg` | oneshot / voice | A bear huffing: breath forced out of a big chest, a pop of the jaw, the air drawn back | synth: A low falling voice and band-passed breath under a sharp decay, two jaw clicks | 1.2 | 7 | `island-mix.ts`, `island-audio.ts` |
| `birds.ogg` | loop / ambience | Songbirds in a birch wood in spring and summer (24 s, looped): a few singers, phrases and trills, long quiet between | synth: Additive sine phrases with pitch sweeps, placed at random over a loop, a little room reverb | 22.5 | 87 | `island-audio.ts` |
| `cave-drip-1.ogg` | oneshot / sfx | A drip falling into a pool in a cave, with its ring and a long echo (variant 1) | synth: A falling sine chirp with a fast decay, a ring through a large reverb | 3.5 | 22 | `island-audio.ts` |
| `cave-drip-2.ogg` | oneshot / sfx | A drip falling into a pool in a cave, with its ring and a long echo (variant 2) | synth: A falling sine chirp with a fast decay, a ring through a large reverb | 3.4 | 21 | `island-audio.ts` |
| `cave-room.ogg` | loop / ambience | The hush of a sea cave (16 s, looped): the air moving far in, the surf echoing back off the roof | synth: Very low noise under a slow wander, a large room reverb with a faint far burst | 14.5 | 102 | `island-audio.ts` |
| `cave-surge.ogg` | oneshot / sfx | The surf driving into a sea cave and booming back, its hiss going out over the water (5 s) | synth: Low-passed noise swelling, a sine boom, band-passed hiss, a large reverb | 7.5 | 41 | `island-audio.ts` |
| `creek.ogg` | loop / ambience | A creek over stones (20 s, looped): the water wash and bubbles popping on top | synth: Band-passed noise under a slow wander, short falling chirps for bubbles, crossfaded loop | 18.5 | 131 | `island-audio.ts` |
| `deer-bound.ogg` | oneshot / sfx | A deer bounding off through brush: four heavy landings and the crackle of stems between | synth: Band-passed crackle and low sine thumps, sparse leaf ticks, a short room reverb | 4.9 | 17 | `island-mix.ts`, `island-audio.ts` |
| `deer-snort.ogg` | oneshot / voice | A deer snorting: a sharp breath through the nose, a rough voiced puff | synth: Band-passed noise at a formant under a sharp decay, a little voiced tone | 0.9 | 5 | `island-mix.ts`, `island-audio.ts` |
| `dive.ogg` | oneshot / sfx | Going down in the hard-hat suit: the faceplate screwed shut, the deck pump hissing air in at each stroke, bubbles off the exhaust valve, the helmet creaking, all muffled as the water closes over (6 s) | synth: A band-passed clank and a sine ring, band-passed noise gated by the pump stroke, rising sine chirps for bubbles, band-passed creaks, low-passed after the first second | 6.0 | 55 | `island-audio.ts` |
| `grapple-cast.ogg` | oneshot / sfx | The grapple going down: the line whirring out over the rail, the splash at its end (3 s) | synth: Band-passed noise hum with a slow whirr, a decaying band-passed splash | 3.0 | 20 | `island-audio.ts` |
| `grapple-haul.ogg` | oneshot / sfx | The line coming up taut: a wet hemp and iron creak, stick-slip, a clank at each turn of the windlass (3.5 s) | synth: Band-passed noise with a stick-slip envelope, short high clanks | 3.5 | 23 | `island-audio.ts` |
| `spade-1.ogg` | oneshot / sfx | A spade going into the ground: the bite, a crumb of soil, the blade's thunk (variant 1) | synth: Band-passed noise scrape with a fast decay, a low sine thunk, a band-passed crumb | 0.9 | 6 | `island-audio.ts` |
| `spade-2.ogg` | oneshot / sfx | A spade going into the ground: the bite, a crumb of soil, the blade's thunk (variant 2) | synth: Band-passed noise scrape with a fast decay, a low sine thunk, a band-passed crumb | 0.9 | 6 | `island-audio.ts` |
| `surf.ogg` | loop / ambience | Surf on a rock island (14 s, looped): a low wash swelling and draining, a hiss on top | synth: Low-passed noise under a slow swell envelope and a wander, band-passed hiss, crossfaded loop | 12.5 | 88 | `island-audio.ts` |
| `wolf-howl-1.ogg` | oneshot / voice | A wolf howling far off in the trees: a long rise, a wavering hold, the fall (variant 1, 6 s) | synth: A glide with vibrato over two harmonics, band-passed breath, a room reverb | 8.5 | 52 | `island-mix.ts`, `island-audio.ts` |
| `wolf-howl-2.ogg` | oneshot / voice | A wolf howling far off in the trees: a long rise, a wavering hold, the fall (variant 2, 6 s) | synth: A glide with vibrato over two harmonics, band-passed breath, a room reverb | 8.5 | 52 | `island-mix.ts`, `island-audio.ts` |
| `woodpecker.ogg` | oneshot / sfx | A woodpecker drumming on a dead trunk: a fast rattle of knocks with a ring | synth: Band-passed noise knocks with a short resonant ring, 8–11 strikes at about 12 a second | 4.7 | 11 | `island-audio.ts` |

## Winter and ice

Folder: `public/assets/audio/winter/` · 19 files (19 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `chatter.ogg` | oneshot / voice | Teeth chattering in the cold: rapid clicks in uneven bursts and a shuddering breath | synth: Band-passed noise clicks and short sine pings at 12–16 a second, a gated band-passed breath | 1.9 | 17 | `winter-audio.ts` |
| `frozen-night.ogg` | loop / ambience | A harbor frozen in, at night (20 s, looped): still air, a ship's timbers ticking in the ice, a rope's end on a mast, the ice far off | synth: Very low noise, sparse stick-slip creaks and ticks, sine taps, a far dispersive chirp, a large reverb, the tail folded onto the head | 20.0 | 136 | `winter-audio.ts` |
| `gust-1.ogg` | oneshot / ambience | A gust of winter wind swelling round you, whistling, with blown snow in it (variant 1) | synth: Low-passed noise under a swell, a retuned two-pole resonator whistle, band-passed snow hiss | 3.6 | 25 | `winter-audio.ts` |
| `gust-2.ogg` | oneshot / ambience | A gust of winter wind swelling round you, whistling, with blown snow in it (variant 2) | synth: Low-passed noise under a swell, a retuned two-pole resonator whistle, band-passed snow hiss | 3.6 | 25 | `winter-audio.ts` |
| `hull-grind.ogg` | loop / sfx | A hull forcing through lake ice (5 s, looped): the crunch at her stem, plates scraping down the planking, floes knocking, the timbers creaking | synth: Band-passed noise chopped by a value-noise grain, a smoother high scrape, low noise, sine thuds and ticks, stick-slip creaks, a falling sine chirp, folded to loop | 5.0 | 29 | `winter-audio.ts` |
| `ice-break.ogg` | oneshot / sfx | The ice giving way: a great crack, the plates breaking up and knocking, shards tinkling, the plunge | synth: Band-passed noise cracks, sine thuds, a falling chirp, short high pings, low-passed noise plunge and wash | 1.9 | 14 | `winter-audio.ts` |
| `ice-crack-1.ogg` | oneshot / sfx | Thin lake ice cracking underfoot: the snap, the sheet settling, the crack running off as a falling "pew" (variant 1) | synth: Band-passed noise snaps, a low sine thud, a dispersive falling sine chirp, noise ticks, a little reverb | 0.6 | 4 | `winter-audio.ts` |
| `ice-crack-2.ogg` | oneshot / sfx | Thin lake ice cracking underfoot: the snap, the sheet settling, the crack running off as a falling "pew" (variant 2) | synth: Band-passed noise snaps, a low sine thud, a dispersive falling sine chirp, noise ticks, a little reverb | 0.6 | 5 | `winter-audio.ts` |
| `ice-groan.ogg` | oneshot / sfx | Thin ice groaning under you: a low rising moan as the sheet bends, its stick-slip, a deep pew and a snap | synth: A wandering low sine with harmonics, a stick-slip creak, low noise, falling sine chirps, reverb | 3.1 | 28 | `winter-audio.ts` |
| `ice-haul.ogg` | oneshot / sfx | Hauling out over the edge of the ice: wet wool dragged up, a grunt, the water pouring off, a knee and a hand down | synth: Band-passed noise drag, a formant grunt (no words), a decaying noise pour and drips, sine thuds | 2.1 | 15 | `winter-audio.ts` |
| `ice-sing-1.ogg` | oneshot / ambience | The lake's ice booming far off on a cold night: a deep thump and the long falling "pew" across the ice (variant 1) | synth: A low sine thud and long dispersive falling sine chirps, low-passed, a large reverb | 2.2 | 14 | `winter-audio.ts` |
| `ice-sing-2.ogg` | oneshot / ambience | The lake's ice booming far off on a cold night: a deep thump and the long falling "pew" across the ice (variant 2) | synth: A low sine thud and long dispersive falling sine chirps, low-passed, a large reverb | 3.0 | 19 | `winter-audio.ts` |
| `sled-load.ogg` | oneshot / sfx | A load set down on the sled's slats and lashed: the thump, a slide, the rope drawn tight | synth: Sine thuds, band-passed noise, stick-slip creaks | 1.7 | 15 | `winter-audio.ts` |
| `sled-runners.ogg` | loop / sfx | A hand sled's runners over snow and ice behind you (6 s, looped): the hiss, a ridge's knock, the rope | synth: Band-passed noise under value-noise grain and pull, low noise, sine thuds, stick-slip creaks | 6.0 | 35 | `winter-audio.ts` |
| `step-ice-1.ogg` | oneshot / sfx | A footstep on bare lake ice: the heel's tick, a scuff, the hollow knock of the sheet (variant 1) | synth: Band-passed noise ticks, a short sine ping and thud, a high-band noise scuff | 0.4 | 5 | `winter-audio.ts` |
| `step-ice-2.ogg` | oneshot / sfx | A footstep on bare lake ice: the heel's tick, a scuff, the hollow knock of the sheet (variant 2) | synth: Band-passed noise ticks, a short sine ping and thud, a high-band noise scuff | 0.4 | 5 | `winter-audio.ts` |
| `step-squeak-1.ogg` | oneshot / sfx | A footstep on snow at hard frost: the crunch and the squeak (variant 1) | synth: Band-passed noise crunch, a rising stick-slip pulse train through a resonance | 0.4 | 4 | `winter-audio.ts` |
| `step-squeak-2.ogg` | oneshot / sfx | A footstep on snow at hard frost: the crunch and the squeak (variant 2) | synth: Band-passed noise crunch, a rising stick-slip pulse train through a resonance | 0.4 | 4 | `winter-audio.ts` |
| `wind.ogg` | loop / ambience | Winter wind over the ice and the bare shore (16 s, looped): dry and hollow, a moan rising and falling, drifting snow hissing | synth: Low-passed noise and a wandering two-pole resonator under slow value-noise gusts, band-passed snow hiss | 16.0 | 100 | `winter-audio.ts` |

## Sandbox events and failure

Folder: `public/assets/audio/sandbox/` · 25 files (25 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `aground.ogg` | oneshot / sfx | A ship going aground: the strike, the keel dragging over rock and slowing, the timbers groaning, a plank cracking | synth: A low pitch-dropping sine boom, low-passed and band-passed noise drag with rock-grain bursts, stick-slip creaks, reverb | 5.3 | 40 | `sandbox-audio.ts` |
| `aground-crew.ogg` | oneshot / voice | Her crew as she strikes: men shouting the alarm and the ship's bell rung hard | synth: Formant-synthesized shouts in four voices (no words), a ship's bell's partials, reverb | 3.9 | 27 | `sandbox-audio.ts` |
| `chips-1.ogg` | oneshot / sfx | Clay chips set down on the pile and settling (variant 1, 4 chips) | synth: Three-partial damped sine clicks near 3–4 kHz with noise grit | 0.5 | 6 | `sandbox-audio.ts` |
| `chips-2.ogg` | oneshot / sfx | Clay chips set down on the pile and settling (variant 2, 5 chips) | synth: Three-partial damped sine clicks near 3–4 kHz with noise grit | 0.5 | 6 | `sandbox-audio.ts` |
| `clockwork.ogg` | loop / ambience | The lamp's clockwork turning the lens (6 s, looped): the escapement's tick and tock, the gear train's whir, the lens carriage rumbling round, a chain link over its sprocket | synth: Low-passed noise rumble with value-noise flutter, band-passed noise whir at a tooth rate, noise clicks with damped sines, struck-plate clinks, reverb | 6.0 | 44 | `sandbox-audio.ts` |
| `deal-1.ogg` | oneshot / sfx | A card dealt across the baize: the flick, the slide, the stop (variant 1) | synth: A band-passed noise tick, a noise swish and a low-passed sine thud | 0.3 | 3 | `sandbox-audio.ts` |
| `deal-2.ogg` | oneshot / sfx | A card dealt across the baize: the flick, the slide, the stop (variant 2) | synth: A band-passed noise tick, a noise swish and a low-passed sine thud | 0.3 | 3 | `sandbox-audio.ts` |
| `douse.ogg` | oneshot / sfx | The lamp put out: the wick screwed down, the flame guttering out with a puff, the glass ticking, the clockwork running down | synth: Noise clicks, gated low-passed noise flame and puff, damped sine glass partials, slowing ticks, reverb | 2.4 | 19 | `sandbox-audio.ts` |
| `fold.ogg` | oneshot / sfx | A hand folded: the cards gathered and tossed face down | synth: Noise swishes, card-edge ticks and a soft thud | 0.6 | 7 | `sandbox-audio.ts` |
| `greeting.ogg` | oneshot / voice | A keeper's greeting by day: a friendly call and a "well, now" (no words) | synth: Formant-synthesized syllables in a low voice, a little reverb | 1.9 | 11 | `sandbox-audio.ts` |
| `harbor-bell.ogg` | oneshot / ui | The harbor master's desk bell, struck once | synth: Five inharmonic damped sines on 2.18 kHz, a noise strike | 2.6 | 29 | `sandbox-audio.ts` |
| `knock.ogg` | oneshot / sfx | A check: two knuckle raps on the baize-covered table | synth: Low-passed sine thuds and noise | 0.5 | 4 | `sandbox-audio.ts` |
| `letter-open.ogg` | oneshot / ui | A letter opened: the flap torn, the sheet drawn out and unfolded | synth: Granular band-passed noise tear, noise swishes and crackles | 1.6 | 8 | `sandbox-audio.ts` |
| `letter-seal.ogg` | oneshot / ui | An answer folded twice, slid into its envelope and pressed shut | synth: Noise swishes and crackles, a low-passed sine thud | 1.5 | 13 | `sandbox-audio.ts` |
| `light.ogg` | oneshot / sfx | The lamp lit: a match struck and flaring, the wick taking with a whoomp, the flame drawing, the chimney glass set down | synth: Band-passed noise scratch and hiss, low-passed noise whoomp and draw, damped sine glass partials, reverb | 2.7 | 20 | `sandbox-audio.ts` |
| `oil-can.ogg` | oneshot / sfx | A can of kerosene taken from the oil house: a tinny knock, the oil sloshing, the bail clinking | synth: Four-partial damped sine tin rings, band-passed noise slosh with rising-sine bubbles | 1.7 | 15 | `sandbox-audio.ts` |
| `rake.ogg` | oneshot / sfx | The pot raked in across the baize and stacked | synth: A noise swish under dense chip clicks, then clicks in threes | 1.6 | 19 | `sandbox-audio.ts` |
| `saloon-night.ogg` | loop / ambience | "The Late Boat Waltz" (24 bars of 3/4 in D at 104, 41.54 s, looped): the saloon's upright piano and a fiddle after dark | synth: Original tune; additive piano (three detuned strings, stretched partials, hammer thump) and a bowed sawtooth through fiddle body resonances, a little reverb, the tail folded onto the head | 41.5 | 427 | `foot-audio.ts`, `foot-mix.ts`, `sandbox-audio.ts` |
| `show.ogg` | oneshot / sfx | Hands shown: five cards turned up one after another | synth: Noise swishes, card-edge ticks and soft thuds | 0.8 | 9 | `sandbox-audio.ts` |
| `shuffle.ogg` | oneshot / sfx | A riffle shuffle and a bridge, twice, and the deck squared on the table | synth: Dense band-passed noise ticks for the card edges, noise swishes, small sine thuds | 1.9 | 19 | `sandbox-audio.ts` |
| `slosh.ogg` | oneshot / sfx | The kerosene sloshing in its can as you carry it | synth: Band-passed noise slosh with rising-sine bubbles, a sine clink | 0.6 | 5 | `sandbox-audio.ts` |
| `snore.ogg` | loop / ambience | A keeper asleep in the house (7 s, looped): two slow snoring breaths through the wall | synth: Noise gated at a soft-palate flutter rate through three resonances, a band-passed breath, low-passed | 7.0 | 61 | `sandbox-audio.ts` |
| `stair.ogg` | oneshot / sfx | The tower's iron stair climbed or come down: a dozen treads ringing in the tower | synth: Struck-plate clangs and sine thuds per tread, a long reverb | 4.0 | 31 | `sandbox-audio.ts` |
| `stinger-rival.ogg` | oneshot / music | A copycat rival: the fiddle plays a bold figure, the concertina mocks it a half step flat, over a drum and a low drone, ending on a question | synth: Original motif; synthesized fiddle, concertina, frame drum and drone, Freeverb-style reverb | 4.3 | 71 | `sandbox-audio.ts` |
| `wind.ogg` | oneshot / sfx | The keeper winding the clockwork: the crank's ratchet, the drum taking up the weight, the iron groaning | synth: Band-passed noise ratchet clicks in crank strokes, a stick-slip creak, low noise, a struck-plate clang, reverb | 4.1 | 35 | `sandbox-audio.ts` |

## Chart-mode stingers and fog fade

Folder: `public/assets/audio/chart/` · 7 files (7 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `fog-fade.ogg` | oneshot / ui | The loading screen's fade to fog: a swell of wind and sea with two strokes of a ship's bell | synth: Low-passed and band-passed noise under a swell envelope, two additive ship's bell strokes, Freeverb-style reverb | 4.0 | 22 | `chart-audio.ts` |
| `stinger-clear.ogg` | oneshot / music | Encounter stinger, slipped away: a falling concertina phrase home to G | synth: Original motif; synthesized concertina, guitar, tin whistle, fiddle drone, frame drum and bell, Freeverb-style reverb | 4.2 | 69 | `chart-audio.ts` |
| `stinger-derelict.ogg` | oneshot / music | Encounter stinger, a derelict: a far ship's bell and an unresolved whistle phrase | synth: Original motif; synthesized concertina, guitar, tin whistle, fiddle drone, frame drum and bell, Freeverb-style reverb | 5.1 | 79 | `chart-audio.ts` |
| `stinger-hunted.ogg` | oneshot / music | Encounter stinger, the cutter has seen you: drum strokes, a falling minor run, a roll | synth: Original motif; synthesized concertina, guitar, tin whistle, fiddle drone, frame drum and bell, Freeverb-style reverb | 3.8 | 54 | `chart-audio.ts` |
| `stinger-sail.ogg` | oneshot / music | Encounter stinger, a sail or smoke sighted: a rising concertina figure onto G | synth: Original motif; synthesized concertina, guitar, tin whistle, fiddle drone, frame drum and bell, Freeverb-style reverb | 3.5 | 58 | `chart-audio.ts` |
| `stinger-squall.ogg` | oneshot / music | Encounter stinger, a squall line: a swelling drum roll over a dark drone | synth: Original motif; synthesized concertina, guitar, tin whistle, fiddle drone, frame drum and bell, Freeverb-style reverb | 4.4 | 69 | `chart-audio.ts` |
| `stinger-threat.ogg` | oneshot / music | Encounter stinger, the cutter sighted: a low drone and a whistle leaning on a minor second | synth: Original motif; synthesized concertina, guitar, tin whistle, fiddle drone, frame drum and bell, Freeverb-style reverb | 4.6 | 72 | `chart-audio.ts` |

## UI sounds

Folder: `public/assets/audio/ui/` · 6 files (6 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `chime-bright.ogg` | oneshot / ui | A counter bell struck twice, the second a fourth higher | synth: Five inharmonic hand-bell partials on 1.18 and 1.57 kHz | 1.6 | 20 | `hideout-audio.ts` |
| `chime-soft.ogg` | oneshot / ui | A small hand bell, once and soft | synth: Five inharmonic hand-bell partials on 1.32 kHz | 1.4 | 18 | `hideout-audio.ts` |
| `newspaper.ogg` | oneshot / ui | A newspaper shaken open: crackling sheets and a snap | synth: Band-passed noise sweeps under short high noise crackles, a noise snap | 1.0 | 9 | `hideout-audio.ts` |
| `page.ogg` | oneshot / ui | A page of the logbook turned | synth: Band-passed noise sweep and a flick | 0.5 | 3 | `hideout-audio.ts` |
| `stamp.ogg` | oneshot / ui | A rubber stamp on a contract: the pad through paper onto the desk | synth: Sine thuds and band-passed noise | 0.4 | 3 | `hideout-audio.ts` |
| `telegraph.ogg` | oneshot / ui | A telegraph sounder taking a short message: brass clicks down and up | synth: Band-passed noise clicks and damped sines on a dot-and-dash pattern | 1.9 | 18 | `hideout-audio.ts` |

## Music (not SFX; listed for completeness)

Folder: `public/assets/audio/music/` · 4 files (4 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `chart-voyage.ogg` | oneshot / music | Chart music: "The Bigler's Crew" (traditional), a 6/8 sailing song on concertina, guitar and tin whistle | synth: Traditional melody, public domain: Franz Rickaby, Ballads and Songs of the Shanty-Boy (Harvard University Press, 1926), no. 47 "The Bigler's Crew", p. 168. Original arrangement; synthesized free-reed concertina, Karplus-Strong guitar, tin whistle and fiddle drone, Freeverb-style reverb | 91.2 | 1412 | `chart-audio.ts` |
| `ending-air.ogg` | oneshot / music | The end of a run: "Gerry's Rocks" (traditional), slow on the whistle in D over a drone (about a minute) | synth: Traditional melody, public domain: Franz Rickaby, Ballads and Songs of the Shanty-Boy (Harvard University Press, 1926), no. 2 "Gerry's Rocks" (B, "Geary's Rock"), p. 15, moved up a tone. Original arrangement; whistle voice with breath and Freeverb-style reverb over a fiddle drone | 64.0 | 980 | `island-audio.ts` |
| `open-water-day.ogg` | oneshot / music | Open-water music by day: "En roulant ma boule" (traditional voyageur song) on concertina, tin whistle and guitar | synth: Traditional melody, public domain: Ernest Gagnon, Chansons populaires du Canada (Québec: Bureaux du Foyer canadien, 1865), "En roulant ma boule", p. 12. Original arrangement; synthesized free-reed concertina, tin whistle and Karplus-Strong guitar, Freeverb-style reverb | 66.0 | 1058 | `game-audio.ts`, `world-mix.ts` |
| `open-water-night.ogg` | oneshot / music | Open-water music by night: "The Persian's Crew" (traditional) on tin whistle and concertina over a fiddle drone | synth: Traditional melody, public domain: Franz Rickaby, Ballads and Songs of the Shanty-Boy (Harvard University Press, 1926), no. 46 "The Persian's Crew" (A), p. 164. Original arrangement; synthesized tin whistle, free-reed concertina and bowed fiddle drone, Freeverb-style reverb | 95.1 | 1476 | `game-audio.ts`, `world-mix.ts` |

## Songs (not SFX; listed for completeness)

Folder: `public/assets/audio/songs/` · 4 files (4 synth, 0 recorded).

| File | Kind / bus | What it is and when it plays | Origin | Len | KB | Used by |
|---|---|---|---|---|---|---|
| `open-water-day-apostles.ogg` | oneshot / music | Open-water music by day among the Apostle Islands: "Red Iron Ore" (traditional) on concertina, tin whistle and guitar | synth: Traditional melody, public domain: Franz Rickaby, Ballads and Songs of the Shanty-Boy (Harvard University Press, 1926), no. 45 "Red Iron Ore", p. 161. Original arrangement; synthesized free-reed concertina (additive), tin whistle, fiddle drone, Karplus-Strong guitar, Freeverb-style reverb | 63.7 | 1006 | `world-mix.ts` |
| `open-water-night-duluth.ogg` | oneshot / music | Open-water music by night off Duluth and the North Shore: "Lost on the Lady Elgin" (Henry Clay Work, 1861) on tin whistle and concertina over a fiddle drone | synth: Melody public domain: Henry Clay Work, "Lost on the Lady Elgin" (sheet music, 1861; this copy J. L. Peters, New York), pp. 46–48. Original arrangement; synthesized tin whistle, free-reed concertina and bowed fiddle drone, Freeverb-style reverb | 68.2 | 1008 | `world-mix.ts` |
| `saloon-day-duluth.ogg` | loop / ambience | "The Shanty-Man's Life" (traditional; 28 bars of 2/4 in D minor, 32.31 s, looped): the Duluth saloon's concertina over a guitar | synth: Traditional melody, public domain: Franz Rickaby, Ballads and Songs of the Shanty-Boy (Harvard University Press, 1926), no. 9 "The Shanty-man's Life" (A), p. 43. Original arrangement; synthesized concertina and plucked guitar, a little reverb, the tail folded onto the head for a seamless loop | 32.3 | 338 | `foot-audio.ts`, `foot-mix.ts` |
| `saloon-night-duluth.ogg` | loop / ambience | "Michigan-I-O" (traditional; 16 bars of 6/8 in C, 30.00 s, looped): the Duluth saloon's fiddle and upright piano after dark | synth: Traditional melody, public domain: Franz Rickaby, Ballads and Songs of the Shanty-Boy (Harvard University Press, 1926), no. 8 "Michigan-I-O", p. 41. Original arrangement; bowed fiddle and additive upright piano, a little reverb, the tail folded onto the head for a seamless loop | 30.0 | 312 | `foot-audio.ts`, `foot-mix.ts` |

## Where to start regenerating (my read)

*Written before PR 236. Already done since: the cannon, swivel, stone and grass footsteps and the freighter and tug whistles.*

I haven't listened to these, so this ranks by how the sound was made and how hard it is to fake with DSP. Listen first and trust your ears over this list.

1. **Impacts and weapons (`combat/`, `law/rifle`, `law/bow-gun`, `foot/cosh`, `foot/knife`, `foot/bottle`).** Synthesized gunpowder, wood and flesh hits tend to read as thin. Layered recordings or AI generation do much better here.
2. **Voice-like sounds (`foot/bark-*`, `combat/crew-*`, `law/newsboy`, `shiver`, bear/deer/wolf calls in `island/`).** Formant synthesis is the hardest thing to make convincing. AI SFX models handle "man shouts hey" and animal calls far better, though check terms for human-voice output.
3. **Footsteps (`foot/step-*`, `winter/step-*`).** Synthesized steps are the usual weak spot. Short real Foley samples (about 6 variations per surface) are cheap and a big upgrade.
4. **Wood/metal/tool work (`hideout/`, `sandbox/`).** Saw, plane, hammer, forge, still: much better from recordings.
5. **Ambience loops (`foot/forest`, `crickets`, `docks-night`, `saloon-room`, `island/surf`, `creek`, `cave-room`).** Real field recordings beat synthesis by a wide margin, and CC0 field recordings are plentiful.
6. **Safe to leave:** the CC0 recordings (`sailing/`, `port/` coins and paper, `wildlife/` gulls and loons, `weather/`), and the bell and whistle tones in `signals/`, `ships/`, `ui/`, which suit synthesis.

## Recommended ways to get better sounds

The repo's license gate matters here: files are redistributed in a public repo under CC BY 4.0, and the build only accepts CC0, CC BY 4.0 or public domain. A source is only usable if its terms let you publish the raw audio. That rules out most "royalty-free" packs.

| Approach | Quality | Fit with this repo | Licensing notes |
|---|---|---|---|
| **AI SFX generators**, e.g. [ElevenLabs Sound Effects](https://elevenlabs.io/sound-effects) | High for impacts, foley, animals and ambience; you can prompt for duration, loops and variations | Quick to iterate, good for filling the synth gaps | Paid plans include a commercial license. ElevenLabs' own pages and its help center disagree about the free plan (attribution vs. no commercial use), so assume a paid plan is needed. They also ask that outputs not be used to build competing products. Redistributing raw generated files in a public repo is a gray area; read their current Terms before committing, and record the plan, date and prompt in `provenance.json`. In this repo's license model you would likely tag them as the tool's output with your CC BY 4.0 grant, which only works if their terms let you. |
| **Open models run locally**, e.g. Stable Audio Open, AudioGen/AudioLDM | Medium; fine for ambience and textures, weaker on crisp one-shots | Offline and reproducible, prompt stored in provenance | Stable Audio Open's license is restrictive (non-commercial research use on the model card, with a paid route for commercial use), so it probably fails the license gate unless you hold a commercial membership. Check each model's license separately. |
| **Freesound** ([freesound.org](https://freesound.org)), filtered to **CC0** | Highest variety and often real-world quality | Direct fit: CC0 is already what most of the repo's recorded sounds use. It needs a free account to download, and it takes some auditioning per slot | Use only CC0. CC BY is allowed here but needs author credit in `CREDITS.md` (and `-NC` or `-ND` or "Sampling+" are not allowed). Always record the Freesound URL and the author. Bulk-pack uploaders sometimes mislabel licenses, so check each page. |
| **OpenGameArt CC0 packs** ([opengameart.org](https://opengameart.org)) | Mixed; many are good (this is where the current CC0 sounds came from) | Already the pipeline's main source | Filter to CC0 (or CC-BY 4.0 for single sounds). Some packs are CC-BY-SA or GPL, which are not allowed. |
| **Other CC0 libraries**: Kenney audio packs, [Sonniss GDC bundles are *not* CC0](https://sonniss.com/gameaudiogdc/), [BBC Sound Effects archive is non-commercial (RemArc)](https://sound-effects.bbcrewind.co.uk/licensing), Internet Archive/Wikimedia Commons public-domain recordings | Varies | Kenney is CC0 and fits directly | **Sonniss GDC bundles**: great quality and commercial use is allowed, but their license forbids redistributing the raw files as a sound library, so a public repo with raw `source.flac` files breaks it. Don't use them here unless the raw sources stay out of the repo. The **BBC** archive is personal/educational/research use only. Public-domain recordings on Wikimedia and the Internet Archive are fine once you confirm the status (the gull and loon sounds already follow this). |
| **Record your own (Foley)** | Best fit to your game and fully yours | You can release as CC0 or CC BY 4.0 with no third-party strings | A phone is enough for footsteps, doors, locks and tools; a cheap handheld recorder improves it. Record at 48 kHz or higher, several takes per sound, then edit in Audacity or Reaper. Good targets: the footstep variations, the lock/door/key sounds, wood and tool work. |
| **Hybrid: layering and processing** | Often the biggest quality jump per effort | Output is a derivative of the sources, so licenses must all allow it | Layer an AI or Foley transient with a low synth thump and a reverb tail for cannons and rifles. Keep every layer's source in `provenance.json` (`modifications`). |

### Practical suggestions

- **Pick one source per sound family** so footsteps, doors and tool work stay consistent in tone and recording quality.
- **Generate several variations per slot** (3 to 6 for footsteps, hits, barks) and let the game pick randomly; the existing `-1/-2/-3` naming already supports it.
- **Prompt for dry sounds.** Ask for "no reverb, close mic, isolated" so the game's own mixing and cave/room processing sit on top.
- **Match the loudness rules** the pipeline already applies (SFX peak -1 dB, ambience about -24 dB RMS), so you don't need to normalize by hand.
- **Start with a small pilot:** replace the cannon, rifle, swivel and one footstep set, listen in game, then decide how far to go. The `e2e/*-audio.spec.ts` tests and the previews already in the project (`combat-audio/preview-76s.mp3`, `chart-audio/preview-72s.mp3`) are a handy A/B reference.
- **Keep the synth path as a fallback.** If a replacement fails the license check, the procedural version still builds from `tools/audio/synth.ts`.

*Licensing notes above are a summary from public pages and my own knowledge of these services, not legal advice. Check each service's current terms the day you use it.*
