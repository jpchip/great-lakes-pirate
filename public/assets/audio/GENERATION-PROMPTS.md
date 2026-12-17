# Prompts for the still-synthesized sounds

Companion to [SOUND-INVENTORY.md](SOUND-INVENTORY.md), written 2026-12-07. One entry per sound (variants like `step-dirt-1/2` share a prompt). **166 files in 150 entries, plus 6 new warehouse sounds and 6 new Old Grigg sounds that have no file yet.**

## How to use these

**Voice-like prompts (updated):** ElevenLabs reads the prompt literally, so a description of the *situation* (a guard raising the alarm) gets you a man *saying* it. The prompts for barks, shouts, grunts and breaths now describe only the raw sound: the vowel, the pitch movement, the force, and what *not* to do (not a word, not speech). If a take still says a word, shorten the duration, remove any word-like text from the prompt, and add terms like 'cough', 'bark', 'grunt' or 'closed mouth'. Crowd shouts (cheers, boarding fight, crew calls) and the newsboy are the exceptions: real words are fine there.

- **Where:** [ElevenLabs Sound Effects](https://elevenlabs.io/sound-effects) takes a text prompt plus an optional duration (0.5 to 30 s) and a prompt-influence setting; use a **paid plan** (see the licensing notes in the inventory). Turn on its **loop** option for loops. The same prompts work in most text-to-SFX tools.
- **ElevenLabs length:** the API rejects prompts over **450 characters** (only the `> ` line is sent). Keep that line dense; put extra notes in the italic line below the prompt.
- **Length:** each entry gives the current clip length. Set the duration to about that, then trim in an editor. Anything marked *cut short at runtime* is played as a blast of 0.9 to 7 s, so it needs a clean sustained middle at least as long as the current clip.
- **Variants:** generate 3 to 6 takes of each and keep the best two (or however many variants exist). Name them to match (`step-wood-1`, `step-wood-2`).
- **Format:** any format works; the pipeline converts to mono 48 kHz Opus. Export WAV or FLAC if you can.
- **Voices and music:** generators vary in how they treat voices (check the terms), and the stingers, chase layers and tunes are really *music*, so a music generator suits them better than an SFX one; they are listed at the end (section "Musical pieces").
- **Record the provenance:** put the tool, plan, date and the exact prompt in `provenance.json` `reference`.

The shared style line appended to each prompt is shown once per group so you can paste the whole text.

Style lines used below:
- **Dry SFX:** `Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port.`
- **Ambience:** `No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes.`
- **Natural acoustics** (caves, distance, big spaces): `Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port.`
- **Voice:** see the rewritten entries; they no longer use this line
- **Music:** `Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production.`


## Chart fog fade

### `chart/fog-fade`
Files: `fog-fade` · current length 4.0 s · was: *The loading screen's fade to fog: a swell of wind and sea with two strokes of a ship's bell*

> The loading screen's fade to fog: a swell of wind and sea with two strokes of a ship's bell. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 4.0 seconds.


## Combat and boarding

### `combat/ball-splash`
Files: `ball-splash` · current length 0.7 s · was: *A rifle ball into the water: a plip and a little spray*

> A rifle ball into the water: a plip and a little spray. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.7 seconds.

### `combat/ball-zip`
Files: `ball-zip` · current length 0.5 s · was: *A rifle ball going by close: a short zip*

> A rifle ball going by close: a short zip. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.5 seconds.

### `combat/boarding-fight`
Files: `boarding-fight` · current length 4.6 s · was: *The boarding fight: men shouting, handspikes and steel clashing, feet on the deck, a pistol or two*

> Chaos of a boarding fight on a wooden ship deck: many men yelling and roaring at once with no clear words, steel blades clashing and scraping, wooden clubs thudding, boots stamping on planks, two distant flintlock pistol shots, no music. Duration about 4.6 seconds.

*Notes: A crowd; clear words are not a problem here.*

### `combat/boiler`
Files: `boiler` · current length 7.5 s · was: *A steamer's boiler bursting: a huge blast, steam roaring out, iron ringing, wreckage falling into the lake*

> A steamer's boiler bursting: a huge blast, steam roaring out, iron ringing, wreckage falling into the lake. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 7.5 seconds.

### `combat/crew-cheer`
Files: `crew-cheer` · current length 2.8 s · was: *Your crew's cheer: three ragged huzzahs*

> A small crowd of five or six rough men cheering outdoors: three loud ragged shouts of 'HURRAH!' in a row, uneven and overlapping, hoarse and enthusiastic, with a little open-air distance. A crowd cheer, not a single voice. Duration about 2.8 seconds.

*Notes: Real words are fine here: 'Hurrah' or 'Huzzah' is the intended sound.*

### `combat/crew-defiant`
Files: `crew-defiant` · current length 2.6 s · was: *Her crew won't strike: a rough shout together, twice, and handspikes rapped on the rail*

> A group of five or six rough men shouting 'NO!' defiantly together, twice, angrily, outdoors on a wooden deck, followed by wooden sticks banging sharply on a wooden rail, bang bang bang. Crowd shout plus wood knocks. Duration about 2.6 seconds.

*Notes: Words are fine; the intended shout is a defiant 'No!'. If it comes out as speech, change it to 'a group growl-shout, no words, just angry vowels'.*

### `combat/crew-strike`
Files: `crew-strike` · current length 3.4 s · was: *Her crew calling out to hold fire as she strikes, and her bell rung fast*

> A group of four or five men shouting at once across a ship's deck, urgent and relieved, 'Hold your fire! We strike!' as a crowd, overlapping and a little hoarse, while a small ship's brass bell is rung rapidly, ding-ding-ding-ding. Duration about 3.4 seconds.

*Notes: Words are fine here, since the point is a crew surrendering.*

### `combat/grapple`
Files: `grapple` · current length 3.6 s · was: *The grapple: the hook swung and thrown, biting on her rail, the line hauled taut, the hulls grinding together*

> The grapple: the hook swung and thrown, biting on her rail, the line hauled taut, the hulls grinding together. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.6 seconds.

### `combat/hit-canvas`
Files: `hit-canvas` · current length 1.6 s · was: *A round through a sail: a dull punch, the cloth ripping, the torn canvas flogging*

> A round through a sail: a dull punch, the cloth ripping, the torn canvas flogging. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.6 seconds.

### `combat/hit-wood`
Files: `hit-wood` · current length 2.1 s · was: *A round into her side or deck: planking stove in, timber splitting, splinters, bits coming down*

> A round into her side or deck: planking stove in, timber splitting, splinters, bits coming down. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.1 seconds.

### `combat/rifle`
Files: `rifle` · current length 1.7 s · was: *A rifle fired close to, then the lever worked*

> A rifle fired close to, then the lever worked. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.7 seconds.

### `combat/shot-flyby`
Files: `shot-flyby` · current length 2.0 s · was: *A round shot going by: a rushing, warbling whistle that drops in pitch as it passes*

> A round shot going by: a rushing, warbling whistle that drops in pitch as it passes. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.0 seconds.


## On foot

### `foot/bark-giveup`
Files: `bark-giveup` · current length 0.9 s · was: *A guard letting it go: a falling grunt*

> One short, tired male exhale with a falling pitch: a low 'hhhaah' sigh-grunt through the nose and open mouth, going down in pitch and fading. Not speech. Dry, close, no background. Duration about 0.9 seconds.

*Notes: Generate 6 takes.*

### `foot/bark-hey`
Files: `bark-hey` · current length 1.3 s · was: *A guard raising the alarm: a sharp shout and a second, harder*

> Two short, harsh, loud male vocal bursts in a row, like a hard barked 'HAH! HAH!' shouted from the chest, the second louder and rougher than the first. Pure raw vocal sound on an open 'ah' vowel with a hoarse edge. Gruff middle-aged man. Not a word, not a sentence, no phrase, no speech. Completely dry, no echo, no background. Duration about 1.3 seconds.

*Notes: Generate 6 takes. If it still says a word, add 'like a cough or a bark' and 'no consonants' to the prompt.*

### `foot/bark-hm`
Files: `bark-hm` · current length 0.7 s · was: *A guard grown suspicious: a short questioning hum*

> One short low male hum through closed lips, 'mmm?', rising slightly at the end, like a man thinking something over. A closed-mouth throat sound only, not speech. Dry, close, no background. Duration about 0.7 seconds.

*Notes: Generate 6 takes.*

### `foot/bark-mutter`
Files: `bark-mutter` · current length 1.7 s · was: *A guard searching: a low grumble*

> A low, rough, indistinct male grumble: a long throaty growl-like mumble with no clear syllables, like a man muttering to himself under his breath. Vocal fry, chesty, mostly vowels and a few soft consonant noises. No intelligible words at all. Dry, close, no background. Duration about 1.7 seconds.

*Notes: If words come through, shorten the duration or add 'only a rumble in the throat'.*

### `foot/bark-who`
Files: `bark-who` · current length 1.1 s · was: *A guard challenging: two rising syllables, no words*

> Two short, low, gruff male grunts that rise in pitch, 'hnh? HNH?', like a questioning huff through the throat. The second rises higher than the first. Closed mouth to half-open, nasal, hoarse. No words, no syllables that sound like words, not speech. Dry, close, no background. Duration about 1.1 seconds.

*Notes: Generate 6 takes.*

### `foot/bars`
Files: `bars` · current length 1.9 s · was: *Cell bars rattled and banged: iron ringing in a small room*

> Cell bars rattled and banged: iron ringing in a small room. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.9 seconds.

### `foot/bottle`
Files: `bottle` · current length 1.8 s · was: *A bottle of whiskey passed over: the cork, and a long pull at it*

> A bottle of whiskey passed over: the cork, and a long pull at it. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.8 seconds.

### `foot/cosh`
Files: `cosh` · current length 1.3 s · was: *The cosh: a dull crack, the breath going out of him, and he folds*

> A heavy leather-and-lead club hitting the back of a head: one dull flat thump, a short pained male exhale 'hnf', then a body crumpling to the ground. Foley, no words. Dry, close. Duration about 1.3 seconds.

*Notes: Generate 4 takes.*

### `foot/crate-down`
Files: `crate-down` · current length 0.8 s · was: *A crate set down: a heavy wooden knock and what is inside settling*

> A crate set down: a heavy wooden knock and what is inside settling. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.8 seconds.

### `foot/crate-lift`
Files: `crate-lift` · current length 0.9 s · was: *A crate taken up: it scrapes off the stack and its boards take the strain*

> A crate taken up: it scrapes off the stack and its boards take the strain. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.9 seconds.

### `foot/crickets` (loop)
Files: `crickets` · current length 9.0 s · was: *Crickets on a summer night: three of them, each at its own pitch and pace*

> Crickets on a summer night: three of them, each at its own pitch and pace. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 9.0 seconds.

### `foot/crowbar`
Files: `crowbar` · current length 1.6 s · was: *A lock forced with the crowbar: the wood groaning, the hasp tearing out, the lock on the floor*

> A lock forced with the crowbar: the wood groaning, the hasp tearing out, the lock on the floor. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.6 seconds.

### `foot/docks-night` (loop)
Files: `docks-night` · current length 16.0 s · was: *The docks at night: the lake lapping at the piles, a hull easing on her lines*

> The docks at night: the lake lapping at the piles, a hull easing on her lines. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 16.0 seconds.

### `foot/door`
Files: `door` · current length 1.3 s · was: *A door swung on dry hinges*

> A door swung on dry hinges. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.3 seconds.

### `foot/forest` (loop)
Files: `forest` · current length 18.0 s · was: *The island's woods: wind moving through leaves and needles, coming and going*

> The island's woods: wind moving through leaves and needles, coming and going. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 18.0 seconds.

### `foot/keys`
Files: `keys` · current length 1.0 s · was: *A ring of keys lifted or turned*

> A ring of keys lifted or turned. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.0 seconds.

### `foot/knife`
Files: `knife` · current length 1.2 s · was: *The knife: steel out, a short blow, a breath, a fall*

> A knife fight finishing blow: metal blade slides from a sheath, one quick short stab thud into cloth and flesh, a single sharp male exhale 'hh!', then a body falling to a wooden floor. Foley only, no words or shouting. Dry, close. Duration about 1.2 seconds.

*Notes: Generate 4 takes.*

### `foot/land`
Files: `land` · current length 0.6 s · was: *Landing from a height: both boots and the breath knocked out*

> Landing from a height: both boots and the breath knocked out. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.6 seconds.

### `foot/lock-click`
Files: `lock-click` · current length 0.2 s · was: *A pin set too hard: the click that carries*

> A pin set too hard: the click that carries. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.2 seconds.

### `foot/lock-open`
Files: `lock-open` · current length 0.8 s · was: *A lock giving: the bolt drawn and the hasp dropping*

> A lock giving: the bolt drawn and the hasp dropping. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.8 seconds.

### `foot/lock-pick`
Files: `lock-pick` · current length 1.4 s · was: *A pick and a tension wrench at work in a lock: small scrapes and ticks*

> A pick and a tension wrench at work in a lock: small scrapes and ticks. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.4 seconds.

### `foot/pick-snap`
Files: `pick-snap` · current length 0.5 s · was: *A lockpick snapping in the lock*

> A lockpick snapping in the lock. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.5 seconds.

### `foot/police-whistle`
Files: `police-whistle` · current length 2.4 s · was: *A constable's pea whistle: two long shrill blasts*

> A constable's pea whistle: two long shrill blasts. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.4 seconds.

### `foot/rope`
Files: `rope` · current length 1.5 s · was: *A man tied up: rope drawn through and hauled tight, twice*

> A man tied up: rope drawn through and hauled tight, twice. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.5 seconds.

### `foot/saloon-room` (loop)
Files: `saloon-room` · current length 14.0 s · was: *The saloon's room: men talking low, a laugh, glasses, a chair*

> The saloon's room: men talking low, a laugh, glasses, a chair. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 14.0 seconds.

### `foot/shiver`
Files: `shiver` · current length 1.7 s · was: *A shivering breath in cold water: in through the teeth in jerks, and out*

> A man shivering in freezing water: sharp irregular jerky inhales through clenched teeth, then a shaky exhale, with a faint 'ssst-ssst' of breath. Breath sounds only, no voice words. Close, dry. Duration about 1.7 seconds.

*Notes: Generate 6 takes.*

### `foot/step-dirt`
Files: `step-dirt-1`, `step-dirt-2` · current length 0.4 s · was: *A footstep on dirt or sand: a soft thump and a scuff*

> A footstep on dirt or sand: a soft thump and a scuff. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.4 seconds.

### `foot/step-gravel`
Files: `step-gravel-1`, `step-gravel-2` · current length 0.4 s · was: *A footstep on gravel: a thump under a scatter of stones*

> A footstep on gravel: a thump under a scatter of stones. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.4 seconds.

### `foot/step-snow`
Files: `step-snow-1`, `step-snow-2` · current length 0.4 s · was: *A footstep in snow: a squeaking crunch*

> A footstep in snow: a squeaking crunch. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.4 seconds.

### `foot/step-wood`
Files: `step-wood-1`, `step-wood-2` · current length 0.4 s · was: *A footstep on planks: a hollow knock, heel and toe*

> A footstep on planks: a hollow knock, heel and toe. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.4 seconds.

### `foot/stone`
Files: `stone` · current length 0.9 s · was: *A thrown stone coming down: it cracks on something and skitters*

> A thrown stone coming down: it cracks on something and skitters. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.9 seconds.

### `foot/swim-splash`
Files: `swim-splash` · current length 1.6 s · was: *Going into the lake: the slap, the water closing over, drips*

> Going into the lake: the slap, the water closing over, drips. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.6 seconds.

### `foot/swim-stroke`
Files: `swim-stroke-1`, `swim-stroke-2` · current length 0.9 s · was: *A swimming stroke: an arm through the water and the water running off*

> A swimming stroke: an arm through the water and the water running off. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.9 seconds.


## Harbor

### `harbor/mill-saw`
Files: `mill-saw` · current length 7.5 s · was: *A steam sawmill's head saw taking one cut through a log, and the slab dropping*

> A steam sawmill's head saw taking one cut through a log, and the slab dropping. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 7.5 seconds.

### `harbor/ore-dump`
Files: `ore-dump` · current length 6.5 s · was: *An ore car dumping into an ore dock's pocket: door clang, the ore rushing down, door shut*

> An ore car dumping into an ore dock's pocket: door clang, the ore rushing down, door shut. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 6.5 seconds.


## Hideout and crafting

### `hideout/cooperage`
Files: `cooperage` · current length 3.6 s · was: *The cooperage at work: the hoop driver walked round a barrel under the mallet, and the head struck to sound it*

> The cooperage at work: the hoop driver walked round a barrel under the mallet, and the head struck to sound it. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.6 seconds.

### `hideout/forge`
Files: `forge` · current length 5.2 s · was: *The smithy at work: the bellows on the fire, heavy-tap-tap on the anvil three times, the quench hissing*

> The smithy at work: the bellows on the fire, heavy-tap-tap on the anvil three times, the quench hissing. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 5.2 seconds.

### `hideout/hammer`
Files: `hammer-1`, `hammer-2` · current length 2.1 s · was: *Driving a nail: a tap to set it, blows ringing higher as it goes in, the last one seating it*

> Driving a nail: a tap to set it, blows ringing higher as it goes in, the last one seating it. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 2.1 seconds.

### `hideout/launch`
Files: `launch` · current length 8.1 s · was: *A ship launched from the slipway: the dog-shores knocked out, the cradle groaning, the rumble down the greased ways, the splash and the wash*

> A ship launched from the slipway: the dog-shores knocked out, the cradle groaning, the rumble down the greased ways, the splash and the wash. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 8.1 seconds.

### `hideout/place-knock`
Files: `place-knock` · current length 0.2 s · was: *A piece placed in the plan: a short wooden knock*

> A piece placed in the plan: a short wooden knock. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.2 seconds.

### `hideout/plane`
Files: `plane` · current length 1.7 s · was: *A plane taking two shavings off a board*

> A plane taking two shavings off a board. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.7 seconds.

### `hideout/pry-down`
Files: `pry-down` · current length 2.1 s · was: *A piece taken down: the bar bites, the boards groan, a nail squeals out, the boards clatter onto the pile*

> A piece taken down: the bar bites, the boards groan, a nail squeals out, the boards clatter onto the pile. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.1 seconds.

### `hideout/refused-thud`
Files: `refused-thud` · current length 0.3 s · was: *A piece refused: a dull, muffled thud*

> A piece refused: a dull, muffled thud. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.3 seconds.

### `hideout/saw`
Files: `saw` · current length 2.6 s · was: *A hand saw through a board: four strokes, push and pull, and the offcut dropping*

> A hand saw through a board: four strokes, push and pull, and the offcut dropping. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.6 seconds.

### `hideout/still-at-work` (loop)
Files: `still-at-work` · current length 7.0 s · was: *A still at work: the pot simmering, the fire under it, the run dripping into a jug*

> A still at work: the pot simmering, the fire under it, the run dripping into a jug. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 7.0 seconds.

### `hideout/still-load`
Files: `still-load` · current length 4.4 s · was: *The still loaded: mash poured in, the copper cap seated, a match and the fire taking, the first bubbles*

> The still loaded: mash poured in, the copper cap seated, a match and the fire taking, the first bubbles. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 4.4 seconds.

### `hideout/stone-set`
Files: `stone-set` · current length 1.5 s · was: *A dressed stone set in mortar: it slides on the bed, settles, and a mallet taps it to the line*

> A dressed stone set in mortar: it slides on the bed, settles, and a mallet taps it to the line. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.5 seconds.

### `hideout/work-yard` (loop)
Files: `work-yard` · current length 9.0 s · was: *The yard at work, the work session's bed: saws and hammers going in turn a little way off, a board thrown down, the open air*

> The yard at work, the work session's bed: saws and hammers going in turn a little way off, a board thrown down, the open air. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 9.0 seconds.


## Island, cave and wildlife

### `island/bear-crash`
Files: `bear-crash` · current length 5.9 s · was: *A bear crashing off through the brush: a heavy gallop, branches snapping, going away*

> A bear crashing off through the brush: a heavy gallop, branches snapping, going away. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 5.9 seconds.

### `island/bear-growl`
Files: `bear-growl` · current length 5.1 s · was: *A bear growling low: a rolling voice with a rattle in it, swelling and dying*

> A bear growling low: a rolling voice with a rattle in it, swelling and dying. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 5.1 seconds.

### `island/bear-huff`
Files: `bear-huff` · current length 1.2 s · was: *A bear huffing: breath forced out of a big chest, a pop of the jaw, the air drawn back*

> A large bear huffing: a heavy breath forced out of a huge chest, a short dry popping click of the jaw, then a slow breath drawn back in. Animal only, no human voice. Close. Duration about 1.2 seconds.

*Notes: *

### `island/birds` (loop)
Files: `birds` · current length 22.5 s · was: *Songbirds in a birch wood in spring and summer: a few singers, phrases and trills, long quiet between*

> Songbirds in a birch wood in spring and summer: a few singers, phrases and trills, long quiet between. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 22.5 seconds.

### `island/cave-drip`
Files: `cave-drip-1`, `cave-drip-2` · current length 3.5 s · was: *A drip falling into a pool in a cave, with its ring and a long echo*

> A drip falling into a pool in a cave, with its ring and a long echo. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 3.5 seconds.

### `island/cave-room` (loop)
Files: `cave-room` · current length 14.5 s · was: *The hush of a sea cave: the air moving far in, the surf echoing back off the roof*

> The hush of a sea cave: the air moving far in, the surf echoing back off the roof. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 14.5 seconds.

### `island/cave-surge`
Files: `cave-surge` · current length 7.5 s · was: *The surf driving into a sea cave and booming back, its hiss going out over the water*

> The surf driving into a sea cave and booming back, its hiss going out over the water. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 7.5 seconds.

### `island/creek` (loop)
Files: `creek` · current length 18.5 s · was: *A creek over stones: the water wash and bubbles popping on top*

> A creek over stones: the water wash and bubbles popping on top. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 18.5 seconds.

### `island/deer-bound`
Files: `deer-bound` · current length 4.9 s · was: *A deer bounding off through brush: four heavy landings and the crackle of stems between*

> A deer bounding off through brush: four heavy landings and the crackle of stems between. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 4.9 seconds.

### `island/deer-snort`
Files: `deer-snort` · current length 0.9 s · was: *A deer snorting: a sharp breath through the nose, a rough voiced puff*

> A deer's alarm snort: one sharp forceful blast of air through the nose, a rough 'phfff!' with a short voiced puff on the end. An animal sound, no human voice. Dry, outdoors. Duration about 0.9 seconds.

*Notes: *

### `island/dive`
Files: `dive` · current length 6.0 s · was: *Going down in the hard-hat suit: the faceplate screwed shut, the deck pump hissing air in at each stroke, bubbles off the exhaust valve, the helmet creaking, all muffled as the water closes over*

> Going down in the hard-hat suit: the faceplate screwed shut, the deck pump hissing air in at each stroke, bubbles off the exhaust valve, the helmet creaking, all muffled as the water closes over. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 6.0 seconds.

### `island/grapple-cast`
Files: `grapple-cast` · current length 3.0 s · was: *The grapple going down: the line whirring out over the rail, the splash at its end*

> The grapple going down: the line whirring out over the rail, the splash at its end. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.0 seconds.

### `island/grapple-haul`
Files: `grapple-haul` · current length 3.5 s · was: *The line coming up taut: a wet hemp and iron creak, stick-slip, a clank at each turn of the windlass*

> The line coming up taut: a wet hemp and iron creak, stick-slip, a clank at each turn of the windlass. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.5 seconds.

### `island/spade`
Files: `spade-1`, `spade-2` · current length 0.9 s · was: *A spade going into the ground: the bite, a crumb of soil, the blade's thunk*

> A spade going into the ground: the bite, a crumb of soil, the blade's thunk. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.9 seconds.

### `island/surf` (loop)
Files: `surf` · current length 12.5 s · was: *Surf on a rock island: a low wash swelling and draining, a hiss on top*

> Surf on a rock island: a low wash swelling and draining, a hiss on top. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 12.5 seconds.

### `island/wolf-howl`
Files: `wolf-howl-1`, `wolf-howl-2` · current length 8.5 s · was: *A wolf howling far off in the trees: a long rise, a wavering hold, the fall*

> A wolf howling far off in the trees: a long rise, a wavering hold, the fall. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. A real wolf, far off, with a little distance in the sound; no music. Generate 4 takes and keep 2. Duration about 8.5 seconds.

### `island/woodpecker`
Files: `woodpecker` · current length 4.7 s · was: *A woodpecker drumming on a dead trunk: a fast rattle of knocks with a ring*

> A woodpecker drumming on a dead trunk: a fast rattle of knocks with a ring. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 4.7 seconds.


## Law, cutter and lockup

### `law/bow-gun`
Files: `bow-gun` · current length 3.8 s · was: *The cutter's bow gun, one round: a crack, a falling boom, the report rolling back*

> The cutter's bow gun, one round: a crack, a falling boom, the report rolling back. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.8 seconds.

### `law/cutter-bell`
Files: `cutter-bell` · current length 3.2 s · was: *The revenue cutter's bell, one stroke*

> The revenue cutter's bell, one stroke. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Long natural ring-out, nothing else in the recording. Duration about 3.2 seconds.

### `law/cutter-engine` (loop)
Files: `cutter-engine` · current length 5.5 s · was: *The revenue cutter's engine across the water: the screw's beat, the engine's thud, crosshead knocks, the blower (8 revolutions at 96 rpm, looped)*

> The revenue cutter's engine across the water: the screw's beat, the engine's thud, crosshead knocks, the blower (8 revolutions at 96 rpm, looped). No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 5.5 seconds.

### `law/lockup-door`
Files: `lockup-door` · current length 3.6 s · was: *The lockup's cell door going shut: a creak, the iron door banging home, bolt and key*

> The lockup's cell door going shut: a creak, the iron door banging home, bolt and key. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.6 seconds.

### `law/lockup-release`
Files: `lockup-release` · current length 4.0 s · was: *Let out of the lockup: the key turned, the bolt drawn, the door creaking open*

> Let out of the lockup: the key turned, the bolt drawn, the door creaking open. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 4.0 seconds.

### `law/newsboy`
Files: `newsboy` · current length 3.0 s · was: *A paper boy crying the new edition down the street: 'Pa-per! Pa-per!'*

> Voice only, no other sounds. Preteen boy shouts the words Paper Paper twice like an 1890s US newsboy: first call at once, one second gap, second call lower and tired. High nasal chest voice, light outdoor street slap-back, not a dry studio. Great Lakes accent, not British. About 3.0 seconds, then silence.

*Notes: Must say Paper Paper (real words). No paper rustle, crowd, or music. If extra speech or SFX appear, regenerate.*

### `law/rifle`
Files: `rifle` · current length 1.6 s · was: *A deputy's rifle shot, with a short slap back off the water*

> A deputy's rifle shot, with a short slap back off the water. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.6 seconds.

### `law/rigging-hit`
Files: `rigging-hit` · current length 1.8 s · was: *A round through the rigging: wood splintering, a stay parting, canvas tearing*

> A round through the rigging: wood splintering, a stay parting, canvas tearing. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.8 seconds.

### `law/shot-splash`
Files: `shot-splash` · current length 2.6 s · was: *A round landing in the water: a thump, the column thrown up, the water falling back*

> A round landing in the water: a thump, the column thrown up, the water falling back. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.6 seconds.


## Sandbox, lighthouse and card table

### `sandbox/aground`
Files: `aground` · current length 5.3 s · was: *A ship going aground: the strike, the keel dragging over rock and slowing, the timbers groaning, a plank cracking*

> A ship going aground: the strike, the keel dragging over rock and slowing, the timbers groaning, a plank cracking. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 5.3 seconds.

### `sandbox/aground-crew`
Files: `aground-crew` · current length 3.9 s · was: *Her crew as she strikes: men shouting the alarm and the ship's bell rung hard*

> A ship's crew in alarm as the hull strikes rock: several men shouting urgently at once, a few clear cries of 'Rocks! Hard aground!' mixed with raw shouting, and a ship's bell rung hard and fast, clang clang clang. Outdoors, wooden deck. Duration about 3.9 seconds.

*Notes: Words are fine.*

### `sandbox/chips`
Files: `chips-1`, `chips-2` · current length 0.5 s · was: *Clay chips set down on the pile and settling*

> Clay chips set down on the pile and settling. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.5 seconds.

### `sandbox/clockwork` (loop)
Files: `clockwork` · current length 6.0 s · was: *The lamp's clockwork turning the lens: the escapement's tick and tock, the gear train's whir, the lens carriage rumbling round, a chain link over its sprocket*

> The lamp's clockwork turning the lens: the escapement's tick and tock, the gear train's whir, the lens carriage rumbling round, a chain link over its sprocket. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 6.0 seconds.

### `sandbox/deal`
Files: `deal-1`, `deal-2` · current length 0.3 s · was: *A card dealt across the baize: the flick, the slide, the stop*

> A card dealt across the baize: the flick, the slide, the stop. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.3 seconds.

### `sandbox/douse`
Files: `douse` · current length 2.4 s · was: *The lamp put out: the wick screwed down, the flame guttering out with a puff, the glass ticking, the clockwork running down*

> The lamp put out: the wick screwed down, the flame guttering out with a puff, the glass ticking, the clockwork running down. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.4 seconds.

### `sandbox/fold`
Files: `fold` · current length 0.6 s · was: *A hand folded: the cards gathered and tossed face down*

> A hand folded: the cards gathered and tossed face down. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.6 seconds.

### `sandbox/greeting`
Files: `greeting` · current length 1.9 s · was: *A keeper's greeting by day: a friendly call and a 'well, now' (no words)*

> A short warm male throat sound: a friendly rising-then-falling 'hmm-hm!' hum with a slight chuckle, like an older man acknowledging someone. Closed or half-open mouth, no words. Dry, close, no background. Duration about 1.9 seconds.

*Notes: If it speaks, ask for 'hummed, closed mouth'. Alternatively leave this one synthesized.*

### `sandbox/harbor-bell`
Files: `harbor-bell` · current length 2.6 s · was: *The harbor master's desk bell, struck once*

> The harbor master's desk bell, struck once. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Long natural ring-out, nothing else in the recording. Duration about 2.6 seconds.

### `sandbox/knock`
Files: `knock` · current length 0.5 s · was: *A check: two knuckle raps on the baize-covered table*

> A check: two knuckle raps on the baize-covered table. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.5 seconds.

### `sandbox/letter-open`
Files: `letter-open` · current length 1.6 s · was: *A letter opened: the flap torn, the sheet drawn out and unfolded*

> A letter opened: the flap torn, the sheet drawn out and unfolded. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.6 seconds.

### `sandbox/letter-seal`
Files: `letter-seal` · current length 1.5 s · was: *An answer folded twice, slid into its envelope and pressed shut*

> An answer folded twice, slid into its envelope and pressed shut. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.5 seconds.

### `sandbox/light`
Files: `light` · current length 2.7 s · was: *The lamp lit: a match struck and flaring, the wick taking with a whoomp, the flame drawing, the chimney glass set down*

> The lamp lit: a match struck and flaring, the wick taking with a whoomp, the flame drawing, the chimney glass set down. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.7 seconds.

### `sandbox/oil-can`
Files: `oil-can` · current length 1.7 s · was: *A can of kerosene taken from the oil house: a tinny knock, the oil sloshing, the bail clinking*

> A can of kerosene taken from the oil house: a tinny knock, the oil sloshing, the bail clinking. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.7 seconds.

### `sandbox/rake`
Files: `rake` · current length 1.6 s · was: *The pot raked in across the baize and stacked*

> The pot raked in across the baize and stacked. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.6 seconds.

### `sandbox/show`
Files: `show` · current length 0.8 s · was: *Hands shown: five cards turned up one after another*

> Hands shown: five cards turned up one after another. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.8 seconds.

### `sandbox/shuffle`
Files: `shuffle` · current length 1.9 s · was: *A riffle shuffle and a bridge, twice, and the deck squared on the table*

> A riffle shuffle and a bridge, twice, and the deck squared on the table. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.9 seconds.

### `sandbox/slosh`
Files: `slosh` · current length 0.6 s · was: *The kerosene sloshing in its can as you carry it*

> The kerosene sloshing in its can as you carry it. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.6 seconds.

### `sandbox/snore`
Files: `snore` · current length 7.0 s · was: *A keeper asleep in the house: two slow snoring breaths through the wall*

> A man asleep snoring slowly: two long, slow, deep snores, each an inhale with a rattle and an exhale with a low rumble, heard faintly through a wall, no words. Duration about 7.0 seconds.

*Notes: Make it loop-friendly.*

### `sandbox/stair`
Files: `stair` · current length 4.0 s · was: *The tower's iron stair climbed or come down: a dozen treads ringing in the tower*

> The tower's iron stair climbed or come down: a dozen treads ringing in the tower. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 4.0 seconds.

### `sandbox/wind`
Files: `wind` · current length 4.1 s · was: *The keeper winding the clockwork: the crank's ratchet, the drum taking up the weight, the iron groaning*

> The keeper winding the clockwork: the crank's ratchet, the drum taking up the weight, the iron groaning. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. Duration about 4.1 seconds.


## Ships

### `ships/foghorn`
Files: `foghorn` · current length 3.0 s · was: *A sailing vessel's hand-pumped fog horn, one blast*

> A sailing vessel's hand-pumped fog horn, one blast. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Needs a long, steady sustained middle; no fade-in or fade-out beyond a short attack and release. Duration about 3.0 seconds.

### `ships/whistle-cutter`
Files: `whistle-cutter` · current length 5.0 s · was: *Revenue cutter Morrill's whistle: two bells with a slow warble, one long blast*

> Revenue cutter Morrill's whistle: two bells with a slow warble, one long blast. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Needs a long, steady sustained middle; no fade-in or fade-out beyond a short attack and release. Duration about 5.0 seconds.


## Lighthouse signals

### `signals/fog-bell`
Files: `fog-bell` · current length 6.0 s · was: *Lighthouse fog bell, one stroke*

> Lighthouse fog bell, one stroke. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Long natural ring-out, nothing else in the recording. Duration about 6.0 seconds.

### `signals/fog-whistle`
Files: `fog-whistle` · current length 7.0 s · was: *Lighthouse steam fog whistle, one long blast*

> Lighthouse steam fog whistle, one long blast. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Needs a long, steady sustained middle; no fade-in or fade-out beyond a short attack and release. Duration about 7.0 seconds.


## UI

### `ui/chime-bright`
Files: `chime-bright` · current length 1.6 s · was: *A counter bell struck twice, the second a fourth higher*

> A counter bell struck twice, the second a fourth higher. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Long natural ring-out, nothing else in the recording. Duration about 1.6 seconds.

### `ui/chime-soft`
Files: `chime-soft` · current length 1.4 s · was: *A small hand bell, once and soft*

> A small hand bell, once and soft. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Long natural ring-out, nothing else in the recording. Duration about 1.4 seconds.

### `ui/newspaper`
Files: `newspaper` · current length 1.0 s · was: *A newspaper shaken open: crackling sheets and a snap*

> A newspaper shaken open: crackling sheets and a snap. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.0 seconds.

### `ui/page`
Files: `page` · current length 0.5 s · was: *A page of the logbook turned*

> A page of the logbook turned. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.5 seconds.

### `ui/stamp`
Files: `stamp` · current length 0.4 s · was: *A rubber stamp on a contract: the pad through paper onto the desk*

> A rubber stamp on a contract: the pad through paper onto the desk. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 0.4 seconds.

### `ui/telegraph`
Files: `telegraph` · current length 1.9 s · was: *A telegraph sounder taking a short message: brass clicks down and up*

> A telegraph sounder taking a short message: brass clicks down and up. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.9 seconds.


## Winter and ice

### `winter/chatter`
Files: `chatter` · current length 1.9 s · was: *Teeth chattering in the cold: rapid clicks in uneven bursts and a shuddering breath*

> Teeth chattering rapidly in the cold: fast, uneven bursts of hard small clicks, with a shaky shuddering breath between bursts. No words, no voice beyond breath. Close, dry. Duration about 1.9 seconds.

*Notes: Generate 6 takes.*

### `winter/frozen-night` (loop)
Files: `frozen-night` · current length 20.0 s · was: *A harbor frozen in, at night: still air, a ship's timbers ticking in the ice, a rope's end on a mast, the ice far off*

> A harbor frozen in, at night: still air, a ship's timbers ticking in the ice, a rope's end on a mast, the ice far off. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 20.0 seconds.

### `winter/gust`
Files: `gust-1`, `gust-2` · current length 3.6 s · was: *A gust of winter wind swelling round you, whistling, with blown snow in it*

> A gust of winter wind swelling round you, whistling, with blown snow in it. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 3.6 seconds.

### `winter/hull-grind` (loop)
Files: `hull-grind` · current length 5.0 s · was: *A hull forcing through lake ice: the crunch at her stem, plates scraping down the planking, floes knocking, the timbers creaking*

> A hull forcing through lake ice: the crunch at her stem, plates scraping down the planking, floes knocking, the timbers creaking. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 5.0 seconds.

### `winter/ice-break`
Files: `ice-break` · current length 1.9 s · was: *The ice giving way: a great crack, the plates breaking up and knocking, shards tinkling, the plunge*

> Thick Great Lakes ice collapses under weight: loud crack at 0s, ice plates grind and knock from 0.2s, brief shard tinkle, plunge and muffled splash from 1.2s. Not thin underfoot snap (0.6s) or long groan. Open winter air, faint echo. No voices, boats, or music. About 1.9 seconds.

*Notes: One-shot fall-through-ice sequence ending in water, not a single crack or wind.*

### `winter/ice-crack`
Files: `ice-crack-1`, `ice-crack-2` · current length 0.6 s · was: *Thin lake ice cracking underfoot: the snap, the sheet settling, the crack running off as a falling 'pew'*

> Thin lake ice cracking underfoot: the snap, the sheet settling, the crack running off as a falling 'pew'. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.6 seconds.

### `winter/ice-groan`
Files: `ice-groan` · current length 3.1 s · was: *Thin ice groaning under you: a low rising moan as the sheet bends, its stick-slip, a deep pew and a snap*

> Thin ice groaning under you: a low rising moan as the sheet bends, its stick-slip, a deep pew and a snap. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.1 seconds.

### `winter/ice-haul`
Files: `ice-haul` · current length 2.1 s · was: *Hauling out over the edge of the ice: wet wool dragged up, a grunt, the water pouring off, a knee and a hand down*

> A man hauling himself out of freezing water onto ice: wet heavy cloth dragging, one strained effort grunt 'unh!', water pouring off, a hand and a knee slapping down on ice. Effort grunt only, no words. Close, dry. Duration about 2.1 seconds.

*Notes: *

### `winter/ice-sing`
Files: `ice-sing-1`, `ice-sing-2` · current length 3.0 s · was: *The lake's ice booming far off on a cold night: a deep thump and the long falling 'pew' across the ice*

> The lake's ice booming far off on a cold night: a deep thump and the long falling 'pew' across the ice. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 3.0 seconds.

### `winter/sled-load`
Files: `sled-load` · current length 1.7 s · was: *A load set down on the sled's slats and lashed: the thump, a slide, the rope drawn tight*

> A load set down on the sled's slats and lashed: the thump, a slide, the rope drawn tight. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.7 seconds.

### `winter/sled-runners` (loop)
Files: `sled-runners` · current length 6.0 s · was: *A hand sled's runners over snow and ice behind you: the hiss, a ridge's knock, the rope*

> A hand sled's runners over snow and ice behind you: the hiss, a ridge's knock, the rope. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 6.0 seconds.

### `winter/step-ice`
Files: `step-ice-1`, `step-ice-2` · current length 0.4 s · was: *A footstep on bare lake ice: the heel's tick, a scuff, the hollow knock of the sheet*

> A footstep on bare lake ice: the heel's tick, a scuff, the hollow knock of the sheet. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.4 seconds.

### `winter/step-squeak`
Files: `step-squeak-1`, `step-squeak-2` · current length 0.4 s · was: *A footstep on snow at hard frost: the crunch and the squeak*

> A footstep on snow at hard frost: the crunch and the squeak. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Generate 4 takes and keep 2. Duration about 0.4 seconds.

### `winter/wind` (loop)
Files: `wind` · current length 16.0 s · was: *Winter wind over the ice and the bare shore: dry and hollow, a moan rising and falling, drifting snow hissing*

> Winter wind over the ice and the bare shore: dry and hollow, a moan rising and falling, drifting snow hissing. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 16.0 seconds.


## Warehouse jobs (new, not in the game yet)

These sounds do not exist as files yet. Generating them is the same flow as the others (`npm run audio:eleven -- --only port/shift-start`, then `npm run audio:review` and Apply); Apply creates the raw folder, `sound.json` (from the `Wiring:` line) and the manifest entry. `shift-start` and `shift-end` are the follow-up from the winter warehouse jobs plan ("no shift sound", plan 18 playtest). Nothing plays them until a cue is wired in `src/audio/port-audio.ts` after the 0.10.0 freeze.

### `port/shift-start`
Files: `shift-start` · current length 3.0 s (target; no file yet) · was: *The foreman's brass hand bell rung to start a warehouse shift: five brisk, even strokes of a small handbell, each ringing a moment, then the last one fading*
Wiring: id `sfx.port.shift-start` · oneshot · bus sfx · bundle `port-audio`

> The foreman's brass hand bell rung to start a warehouse shift: five brisk, even strokes of a small handbell, each ringing a moment, then the last one fading. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.0 seconds.

*Notes: A warehouse shift beginning (foreman rings in the hands at the counter). No voices or footsteps; one small bell only.*

### `port/shift-end`
Files: `shift-end` · current length 3.5 s (target; no file yet) · was: *The quitting bell at the end of a warehouse shift: a small brass handbell rung in slower, tired strokes, four of them spaced out, the last left to ring and fade away*
Wiring: id `sfx.port.shift-end` · oneshot · bus sfx · bundle `port-audio`

> The quitting bell at the end of a warehouse shift: a small brass handbell rung in slower, tired strokes, four of them spaced out, the last left to ring and fade away. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.5 seconds.

*Notes: A warehouse shift ending (carry stage paid or the day running out). Deliberately slower and lower-feeling than shift-start so the two are told apart by ear.*

### `port/tally-chalk`
Files: `tally-chalk` · current length 1.2 s (target; no file yet) · was: *Chalk on a slate board: four quick downward chalk strokes and a fifth stroke slashed across them, dry scratchy chalk with a tiny tick at the end of each stroke*
Wiring: id `sfx.port.tally-chalk` · oneshot · bus sfx · bundle `port-audio`

> Chalk on a slate board: four quick downward chalk strokes and a fifth stroke slashed across them, dry scratchy chalk with a tiny tick at the end of each stroke. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.2 seconds.

*Notes: The foreman counting the stack at the sheet. No voice.*

### `port/recount`
Files: `recount` · current length 2.5 s (target; no file yet) · was: *A foreman recounting stacked wooden crates: knuckles rapping on crate boards, a lid lifted and dropped back, a crate shoved a few inches across planks, a pencil tapping twice*
Wiring: id `sfx.port.recount` · oneshot · bus sfx · bundle `port-audio`

> A foreman recounting stacked wooden crates: knuckles rapping on crate boards, a lid lifted and dropped back, a crate shoved a few inches across planks, a pencil tapping twice. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 2.5 seconds.

*Notes: The recount at the end of a carry, when the count is checked. No voice, no counting aloud.*

### `port/watchman-rounds`
Files: `watchman-rounds` · current length 3.5 s (target; no file yet) · was: *A night watchman walking his rounds in a plank-floored warehouse: slow heavy boot steps, a lantern bail creaking as it swings, a ring of keys jingling softly, steps fading off*
Wiring: id `sfx.port.watchman-rounds` · oneshot · bus sfx · bundle `port-audio`

> A night watchman walking his rounds in a plank-floored warehouse: slow heavy boot steps, a lantern bail creaking as it swings, a ring of keys jingling softly, steps fading off. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.5 seconds.

*Notes: The watchman passing, so a player hiding in the stacks can hear him come and go. No voice, no cough.*

### `port/warehouse-room` (loop)
Files: `warehouse-room` · current length 12.0 s (target; no file yet) · was: *The inside of a big empty winter warehouse: timber frame ticking in the cold, wind moaning thinly outside the walls, a loose board knocking now and then, a faint mouse scratch, a sparse far drip*
Wiring: id `amb.port.warehouse-room` · loop · bus ambience · bundle `port-audio`

> The inside of a big empty winter warehouse: timber frame ticking in the cold, wind moaning thinly outside the walls, a loose board knocking now and then, a faint mouse scratch, a sparse far drip. No music, no modern sounds, no voices unless stated; steady and even so it can loop; the setting is 1890s Great Lakes. **Loop:** make it seamless (use the tool's loop option, or crossfade the ends). Duration about 12.0 seconds.

*Notes: Room tone while on foot inside a warehouse in winter. No stove crackle, no voices.*


## Old Grigg (new, not in the game yet)

The full-moon visitor in the Cat Island cove (PR 304). The scene and the funk work without sound today; these are the cues to add. Generating them is the same flow as the others (`npm run audio:eleven -- --only island/grigg-hum`, then `npm run audio:review` and Apply); Apply creates the raw folder, `sound.json` (from the `Wiring:` line) and the manifest entry. Nothing plays them until cues are wired in `src/audio/island-audio.ts` (hum at the 10-second hint, surface when the scene opens, nip, kiss and sigh on the choices, sink as he leaves). Voices are wordless: see the voice note under How to use these.

### `island/grigg-hum`
Files: `grigg-hum` · current length 4.0 s (target; no file yet) · was: *A low wordless hum from under the water, muffled as if sung through the hull of a boat: a wobbling closed-mouth croon that swoops up high and sags down low, with a slow wide vibrato, a little wet and bubbly*
Wiring: id `voice.grigg.hum` · oneshot · bus voice · bundle `island-audio`

> A low wordless hum from under the water, muffled as if through a boat's hull: a wobbling closed-mouth croon that swoops high then sags low, slow wide vibrato, a little wet and bubbly. Not a word, not a tune, no speech. Natural acoustics, no music, nothing modern; the setting is an 1890s Great Lakes port. Duration about 4.0 seconds.

*Notes: Plays about ten seconds into the wait, before he surfaces (the notice reads 'Something hums under the boat. Low. Wobbly.'). Wordless: if a take says a word, shorten it and add 'closed mouth hum'. Should feel funny and a bit unnerving, not scary.*

### `island/grigg-surface`
Files: `grigg-surface` · current length 3.0 s (target; no file yet) · was: *Lake water bulging and letting go one huge washtub-sized bubble with a deep wet blorp, then something big and heavy rising out of the water, a long run of water streaming off it, and one wet slap*
Wiring: id `sfx.grigg.surface` · oneshot · bus sfx · bundle `island-audio`

> Lake water bulging and letting go one huge washtub-sized bubble with a deep wet blorp, then something big and heavy rising out of the water, a long run of water streaming off it, and one wet slap. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.0 seconds.

*Notes: The moment the scene opens. No voice, no splash of a person; the sound of a large lumbering thing surfacing slowly beside a rowboat.*

### `island/grigg-nip`
Files: `grigg-nip` · current length 3.0 s (target; no file yet) · was: *Thick creamy liquid glugging slowly out of a wet leather boot into a tin cup, a slosh, then one long swallow and a satisfied wet lip smack*
Wiring: id `sfx.grigg.nip` · oneshot · bus sfx · bundle `island-audio`

> Thick creamy liquid glugging slowly out of a wet leather boot into a tin cup, a slosh, then one long swallow and a satisfied wet lip smack. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.0 seconds.

*Notes: The 'Take a nip from his boot' choice. Thick and slow, not water-thin. No words; the swallow is a plain gulp.*

### `island/grigg-kiss`
Files: `grigg-kiss` · current length 1.2 s (target; no file yet) · was: *A single cold, slick, wet kiss on the back of a hand: a soft squelchy smooch with a little sticky pop at the end*
Wiring: id `sfx.grigg.kiss` · oneshot · bus sfx · bundle `island-audio`

> A single cold, slick, wet kiss on the back of a hand: a soft squelchy smooch with a little sticky pop at the end. Dry, close-miked, no reverb or room tone, no music, one isolated sound, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 1.2 seconds.

*Notes: The 'Tell him he has lovely eyes' choice. Cartoonish and gross, one smooch only, no voice.*

### `island/grigg-sigh`
Files: `grigg-sigh` · current length 3.0 s (target; no file yet) · was: *A long wet sigh from under the water: a breathy, gurgling exhale that sags slowly down in pitch and ends in a few small bubbles, sad and a bit pathetic. Not a word, no speech*
Wiring: id `voice.grigg.sigh` · oneshot · bus voice · bundle `island-audio`

> A long wet sigh from under the water: a breathy, gurgling exhale that sags slowly down in pitch and ends in a few small bubbles, sad and a bit pathetic. Not a word, no speech. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.0 seconds.

*Notes: The 'Row for the ship' choice, heard behind you as you row off. Wordless; if a take says a word, shorten it and add 'exhale, gurgle, bubbles'.*

### `island/grigg-sink`
Files: `grigg-sink` · current length 3.5 s (target; no file yet) · was: *A big heavy shape sinking under the surface of a lake without a splash: a soft downward gurgle, a trail of bubbles rising and popping, and a faint muffled wobbling hum fading away into the deep*
Wiring: id `sfx.grigg.sink` · oneshot · bus sfx · bundle `island-audio`

> A big heavy shape sinking under the surface of a lake without a splash: a soft downward gurgle, a trail of bubbles rising and popping, and a faint muffled wobbling hum fading away into the deep. Natural acoustics for the described space or distance (keep the echo or distance the description calls for), no music, nothing modern; the setting is an 1890s Great Lakes steamer-and-schooner port. Duration about 3.5 seconds.

*Notes: After the nip or the compliment, as he goes back down. Quiet and fading; the hum is wordless and far below.*


## Musical pieces (use a music generator, not an SFX one)

These are the stingers, the chase-music stems, the saloon tunes and the stealth bed. They are in the same synthesis scripts, but short tonal stings and tunes are far better from a music model (ElevenLabs Music, Suno or similar; again check the terms permit redistribution). Specify key and length, ask for a loop-friendly ending where marked, and keep the tune names, which are public-domain tunes.

### `chart/stinger-clear`
current length 4.2 s · was: *Encounter stinger, slipped away: a falling concertina phrase home to G*

> Encounter stinger, slipped away: a falling concertina phrase home to G. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 4 seconds, ends cleanly with no fade.

### `chart/stinger-derelict`
current length 5.1 s · was: *Encounter stinger, a derelict: a far ship's bell and an unresolved whistle phrase*

> Encounter stinger, a derelict: a far ship's bell and an unresolved whistle phrase. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 5 seconds, ends cleanly with no fade.

### `chart/stinger-hunted`
current length 3.8 s · was: *Encounter stinger, the cutter has seen you: drum strokes, a falling minor run, a roll*

> Encounter stinger, the cutter has seen you: drum strokes, a falling minor run, a roll. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 4 seconds, ends cleanly with no fade.

### `chart/stinger-sail`
current length 3.5 s · was: *Encounter stinger, a sail or smoke sighted: a rising concertina figure onto G*

> Encounter stinger, a sail or smoke sighted: a rising concertina figure onto G. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 3 seconds, ends cleanly with no fade.

### `chart/stinger-squall`
current length 4.4 s · was: *Encounter stinger, a squall line: a swelling drum roll over a dark drone*

> Encounter stinger, a squall line: a swelling drum roll over a dark drone. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 4 seconds, ends cleanly with no fade.

### `chart/stinger-threat`
current length 4.6 s · was: *Encounter stinger, the cutter sighted: a low drone and a whistle leaning on a minor second*

> Encounter stinger, the cutter sighted: a low drone and a whistle leaning on a minor second. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 5 seconds, ends cleanly with no fade.

### `combat/chase-drums` (loop)
current length 27.8 s · was: *'Hard Alee', the chase layer (16 bars in D dorian at 138, 27.83 s, looped with the other stem): the frame drum and a low drum on a reel rhythm, low strings pulsing on the root*

> 'Hard Alee', the chase layer (16 bars in D dorian at 138, 27.83 s, looped with the other stem): the frame drum and a low drum on a reel rhythm, low strings pulsing on the root. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 28 seconds, must loop seamlessly.

### `combat/chase-fiddle` (loop)
current length 27.8 s · was: *'Hard Alee', the chase layer (16 bars in D dorian at 138, 27.83 s, looped with the other stem): a reel-like fiddle tune and concertina stabs on the off-beats*

> 'Hard Alee', the chase layer (16 bars in D dorian at 138, 27.83 s, looped with the other stem): a reel-like fiddle tune and concertina stabs on the off-beats. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 28 seconds, must loop seamlessly.

### `combat/stinger-struck`
current length 4.4 s · was: *She strikes: the chase tune runs up and resolves onto D major*

> She strikes: the chase tune runs up and resolves onto D major. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 4 seconds, ends cleanly with no fade.

### `foot/saloon-tune` (loop)
current length 26.1 s · was: *'The Little Brown Bulls' (traditional; 20 bars of 6/8 in E minor at 276 eighths a minute, 26.09 s, looped): the saloon's concertina over a vamping guitar*

> 'The Little Brown Bulls' (traditional; 20 bars of 6/8 in E minor at 276 eighths a minute, 26.09 s, looped): the saloon's concertina over a vamping guitar. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 26 seconds, must loop seamlessly.

### `foot/stinger-spotted`
current length 2.7 s · was: *Seen by the watch: a drum stroke, a diminished stab on the concertina, the line climbing*

> Seen by the watch: a drum stroke, a diminished stab on the concertina, the line climbing. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 3 seconds, ends cleanly with no fade.

### `foot/tension` (loop)
current length 13.3 s · was: *The stealth layer (12 beats at 54, 13.33 s, looped): a low open fifth on bowed strings, a heartbeat on a muffled drum, one high held note now and then*

> The stealth layer (12 beats at 54, 13.33 s, looped): a low open fifth on bowed strings, a heartbeat on a muffled drum, one high held note now and then. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 13 seconds, must loop seamlessly.

### `law/stinger-wanted-cool`
current length 4.3 s · was: *Wanted stinger, a region has cooled off: a soft falling phrase that settles on G*

> Wanted stinger, a region has cooled off: a soft falling phrase that settles on G. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 4 seconds, ends cleanly with no fade.

### `law/stinger-wanted-hunted`
current length 4.4 s · was: *Wanted stinger, hunted (tiers 3-4): the drum marches, a falling minor run, a held A minor*

> Wanted stinger, hunted (tiers 3-4): the drum marches, a falling minor run, a held A minor. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 4 seconds, ends cleanly with no fade.

### `law/stinger-wanted-most`
current length 7.3 s · was: *Wanted stinger, most wanted (tier 5): a deep bell tolls three times over a muffled roll*

> Wanted stinger, most wanted (tier 5): a deep bell tolls three times over a muffled roll. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 7 seconds, ends cleanly with no fade.

### `law/stinger-wanted-rise`
current length 3.3 s · was: *Wanted stinger, word has reached the law (tiers 1-2): a drum stroke, a chord that sours*

> Wanted stinger, word has reached the law (tiers 1-2): a drum stroke, a chord that sours. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 3 seconds, ends cleanly with no fade.

### `sandbox/saloon-night` (loop)
current length 41.5 s · was: *'The Late Boat Waltz' (24 bars of 3/4 in D at 104, 41.54 s, looped): the saloon's upright piano and a fiddle after dark*

> 'The Late Boat Waltz' (24 bars of 3/4 in D at 104, 41.54 s, looped): the saloon's upright piano and a fiddle after dark. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 42 seconds, must loop seamlessly.

### `sandbox/stinger-rival`
current length 4.3 s · was: *A copycat rival: the fiddle plays a bold figure, the concertina mocks it a half step flat, over a drum and a low drone, ending on a question*

> A copycat rival: the fiddle plays a bold figure, the concertina mocks it a half step flat, over a drum and a low drone, ending on a question. Instrumental only, period folk sound (concertina, tin whistle, fiddle, frame drum), no vocals, no modern production. Length about 4 seconds, ends cleanly with no fade.
