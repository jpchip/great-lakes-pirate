# Audio pipeline

Plan 15 §9. `npm run audio` turns every raw sound under `raw-assets/audio/` into what the game
loads. It needs ffmpeg with libopus (`FFMPEG=/path/to/ffmpeg` if it isn't on the `PATH`) and
runs locally; CI only checks the outputs (`tests/audio-pipeline.test.ts`).

```
raw-assets/audio/<category>/<name>/
  sound.json        hints: manifest id, loop or one-shot, bus, trim, loop crossfade, bundles
  provenance.json   where it came from and under which license (plan 14 §6)
  source.<ext>      the raw file as downloaded or recorded
        │
        ▼  tools/audio/build.ts (ffmpeg + tools/audio/lib/audio.ts)
  decode to mono 48 kHz → trim → edge fades (one-shots) or an equal-power loop crossfade
  → level: ambience RMS ≈ −24 dB, SFX peak −1 dB → Opus in Ogg (ambience 64, SFX 56 kbps)
        │
        ▼
public/assets/audio/<category>/<name>.ogg
public/assets/audio/<category>/<name>.provenance.json   raw provenance plus the steps taken
public/assets/audio/manifest.json                       ids, urls, sizes and bundles
```

`sound.json` can also ask for `highpassHz` (filtered while decoding, for wind rumble or hum) and,
for one-shots, `fadeOutS` (a longer fade for clips cut mid-sound).

Unchanged sounds are skipped (the sidecar keeps a hash of the inputs); `--force` rebuilds all,
and a folder path rebuilds just that one: `npm run audio -- raw-assets/audio/sailing/luff`.

## Regenerating with ElevenLabs

Prompts for sounds that are still procedural live in
`public/assets/audio/GENERATION-PROMPTS.md`. The ElevenLabs workflow keeps generated takes
out of git and does not block on review:

1. `npx @elevenlabs/cli onboard init` once (writes `ELEVENLABS_API_KEY` to `.env`).
2. `npm run audio:eleven` — batch-generates takes under `tools/audio/.cache/elevenlabs/` and
   records progress in `tools/audio/elevenlabs/state.json` (skips `accepted` / `kept` entries).
   Use `npm run audio:eleven -- --dry-run` to estimate duration, `--only foot/bars` for one
   entry, or `--redo foot/bars` to regenerate after marking redo in the review UI.
3. `npm run audio:review` — local page at `http://127.0.0.1:3847/` to compare current `.ogg`
   files with new takes and **Apply** / **Keep current** / **Regenerate**. Apply copies the
   chosen take into `raw-assets/audio/`, updates provenance, runs `build.ts` for that folder,
   and updates `CREDITS.md`.

A prompt entry with a `Wiring:` line is for a sound that has no file yet: Apply creates its raw
folder and `sound.json` from that line (id, kind, bus, bundle), then builds it as usual.

Musical stingers and beds in the prompts file are skipped (use the Music API separately).
`npm run audio:synth` does not overwrite folders whose provenance `source` is not `procedural`.

## Adding a sound

1. Only allowed licenses (plan 15 §3.2; see `ALLOWED_AUDIO_LICENSES` in `lib/audio.ts`): **CC0,
   CC BY 4.0, public domain**, or **ElevenLabs paid-plan** sounds accepted through
   `tools/audio/elevenlabs/`. No NC, ND, or packs that forbid redistributing the raw files.
2. Make the folder with the three files above. `provenance.json` uses `source: "cc0"`, the pack
   or page as `tool` and `reference`, the author (and the original author if it was re-uploaded),
   the download date, the license, and `originalFile` (the name inside the pack).
3. `npm run audio`, then add a `CREDITS.md` row for the `.ogg`. The tests fail until every shipped
   sound has its sidecar and its credit.

## The sailing set (Phase 1)

All CC0 from OpenGameArt (Freesound downloads need an account). The wind, the rigging whistle and
the low swell are not files: `src/audio/noise.ts` makes them from filtered noise at start-up, so
they follow wind and gusts smoothly and cost nothing to download.

| Sound           | Plays as                                                             |
| --------------- | -------------------------------------------------------------------- |
| `wash`          | Loop: water along the hull, louder, faster and brighter with speed   |
| `slap-1…3`      | Hull slaps, more often with speed and head seas                      |
| `wave-break`    | A breaking sea against the hull in heavy weather                     |
| `creak`         | Random slices of a creaking tree, more often with strain and motion  |
| `luff`          | Single flaps cut from a wing-flap clip, played fast: flogging canvas |
| `fill`          | A sail filling, the boom crossing on a jibe                          |
| `hoist`         | Halyard winch when a sail order is given                             |
| `windlass`      | Anchor windlass ratchet when weighing anchor                         |
| `chain-1…3`     | Anchor chain running out, as a burst of links                        |
| `anchor-splash` | The anchor hitting the water                                         |

## Synthesized sources (Phase 2)

`npm run audio:synth` renders the sounds no free library had into `raw-assets/audio/` as FLAC
sources with `source: "procedural"` provenance (CC BY 4.0, like the repo's other original assets),
then `npm run audio` encodes them as usual. The code is `tools/audio/synth.ts` and the DSP in
`tools/audio/lib/synth.ts`; it is seeded, so a rerun writes the same samples.

| Sound                    | Plays as                                                                                                                                                                                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `signals/fog-whistle`    | A lighthouse steam whistle blast, cut to each station's blast length                                                                                                                                                                                                                                                      |
| `signals/fog-bell`       | One stroke of a lighthouse fog bell                                                                                                                                                                                                                                                                                       |
| `music/open-water-day`   | "En roulant ma boule" (traditional, Gagnon 1865; concertina, tin whistle, guitar): open-water music by day                                                                                                                                                                                                                |
| `music/open-water-night` | "The Persian's Crew" (traditional, Rickaby 1926; tin whistle, concertina, fiddle drone): open-water music at night                                                                                                                                                                                                        |
| `ships/whistle-*`        | The NPC ships' steam whistles (freighter, chime, tug, cutter), Phase 3                                                                                                                                                                                                                                                    |
| `ships/foghorn`          | The schooner-barge's hand-pumped fog horn, Phase 3                                                                                                                                                                                                                                                                        |
| `music/chart-voyage`     | "The Bigler's Crew" (traditional, Rickaby 1926; concertina, guitar, tin whistle): the chart's theme                                                                                                                                                                                                                       |
| `songs/*`                | The alternates (plan 15 §25.2): "Red Iron Ore" by day among the Apostle Islands and "Lost on the Lady Elgin" by night off Duluth (open water), and the Duluth saloon's "The Shanty-Man's Life" by day and "Michigan-I-O" at night. `node tools/audio/synth.ts songs` renders just these                                   |
| `chart/stinger-*`        | Encounter stingers: sail, threat, hunted, squall, derelict, clear                                                                                                                                                                                                                                                         |
| `chart/fog-fade`         | The loading screen's fade to fog: wind and sea with a ship's bell                                                                                                                                                                                                                                                         |
| `harbor/mill-saw`        | A sawmill's head saw taking one cut through a log (Phase 4)                                                                                                                                                                                                                                                               |
| `harbor/ore-dump`        | An ore car dumping into an ore dock's pocket (Phase 4)                                                                                                                                                                                                                                                                    |
| `law/*`                  | The law's sounds and Wanted stingers (Phase 5, `lib/synth-law.ts`)                                                                                                                                                                                                                                                        |
| `combat/*`               | Guns, the round in flight, impacts, the boiler, the grapple and the boarding voices, the chase layer's two stems and the struck stinger (Phase 6, `lib/synth-combat.ts`)                                                                                                                                                  |
| `foot/*`                 | The captain ashore: footsteps on six grounds, swimming, the burglar's kit, the watch's wordless barks and whistle, the stealth layer and its stinger, the docks at night, the saloon's room and tune, the island's woods and crickets (Phase 7, `lib/synth-foot.ts`). `node tools/audio/synth.ts foot` renders just these |
| `winter/*`               | Winter: thin ice cracking, groaning and giving way, the haul out, the ice booming far off, steps on ice and squeaking snow, the sled, chattering teeth, gusts, the winter wind, a frozen harbor's night (Phase 9 piece N, `lib/synth-winter.ts`). `node tools/audio/synth.ts winter` renders just these                   |

The package steamer's chime (`ships/whistle-chime`) was synthesized here until Phase 4; it is
now a public-domain recording, so `audio:synth` leaves it alone.

## The weather and wildlife set (Phase 2)

| Sound                  | Source                                                            | Plays as                                           |
| ---------------------- | ----------------------------------------------------------------- | -------------------------------------------------- |
| `weather/rain`         | OpenGameArt, CC0                                                  | Loop: rain, louder and brighter as it rains harder |
| `weather/thunder-near` | OpenGameArt, CC0                                                  | A clap and long rumble, for strikes inside 2.5 km  |
| `weather/thunder-far`  | OpenGameArt, CC0                                                  | A distant roll                                     |
| `wildlife/gull-1…5`    | OpenGameArt, CC0                                                  | Gull calls along the shores and at the harbors     |
| `wildlife/loon-1…4`    | US Fish and Wildlife Service via Wikimedia Commons, public domain | Loon calls across the water at dusk and night      |

## The harbor and port set (Phase 4)

| Sound                       | Source                                               | Plays as                                               |
| --------------------------- | ---------------------------------------------------- | ------------------------------------------------------ |
| `harbor/hammer-wood`        | OpenGameArt, CC0 (bart)                              | Caulking mallets at a shipyard, sliced into bursts     |
| `harbor/hammer-metal`       | OpenGameArt, CC0 (bart)                              | A cooper driving hoops, sliced into bursts             |
| `harbor/car-bang`           | OpenGameArt, CC0 (rubberduck)                        | A railroad car's coupling; a train's slack running out |
| `port/coins-1…3`, `-pile`   | OpenGameArt, CC0 (rubberduck)                        | Coins counted out for a trade; the heap for a big one  |
| `port/pen`                  | OpenGameArt, CC0 (NachtmahrTV, AntumDeluge)          | The ledger entry after a trade, sliced                 |
| `port/paper-open`, `-close` | OpenGameArt, CC0 (Spring Spring)                     | The port screen and the journal opening and closing    |
| `ships/whistle-chime`       | radio aporee via the Internet Archive, public domain | The package steamer's chime whistle                    |
