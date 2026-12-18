[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/7SteveJohn/gear-and-bloom/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/7SteveJohn/gear-and-bloom/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# Gear & Bloom

**Gear & Bloom** is a clockwork card duel in a brass greenhouse. You are the
gardener; across three flowerbed lanes stands the Frost Warden, keeper of the
winter glass. Plant mechanical flowers, wind them up, and strike across their
lane — through the flower opposite, or straight into the greenhouse glass
behind an empty bed. First greenhouse to fall from 20 glass to 0 loses.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and visit
http://localhost:8080. It runs fully offline: every flower, gear and portrait
is procedural SVG, and every sound is synthesized with WebAudio. No images,
no fonts, no libraries, no network requests.

- **Sunlight ☀** grows by 1 each of your turns (to 8) and refills; you draw a
  card each turn. Cards cost 1–6 sunlight.
- **Plant** by clicking a card, then a glowing flowerbed. A new flower spends
  a turn winding up before it can strike.
- **Strike** by clicking a glowing flower. It hits the flower opposite in its
  lane, or the glass if that bed is empty.
- **Keywords:** **Thorns** damages attackers back · **Bloom** mends your glass
  when planted · **Overwind** doubles the first strike · **Frostbite** freezes
  the flower opposite for a turn.
- **Difficulty:** Sprout, Standard and Winter change the Warden's glass and
  how sharply she plays.
- **Keys:** 1–8 choose a card, Q / W / E plant or strike in a lane, Space ends
  the turn, H help, M mute, R restart.

The Warden plays a readable greedy strategy — plant on curve into the lane
where it helps most, then strike with everything ready. In simulation, two
greedy brains split matches about evenly (first player ≈ 51%), while a
half-random player wins about 41%: planning trades beats her, racing the
glass does not.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/logic.js` the
  pure engine, `src/art.js` procedural SVG, `src/audio.js` WebAudio synthesis,
  `src/main.js` the UI)
- `screenshots/` — four real renders: title, mid-duel, victory, defeat
- `main.ts` — Node 22 entry that copies the game to `/output` and writes
  `dossier.json` via the vendored library in `vendor/`
- `shots.json` — screenshot replay states (`?shot=title|play|win|lose`),
  staged through the engine's own moves, never by faking the HUD
- `test/` — engine tests and balance checks (`node --test test/logic.test.mjs`)

MIT licensed.
