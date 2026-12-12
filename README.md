# The Ninth Tide — Deck of the Drowned Bells

[![make.fun bounty](https://img.shields.io/badge/make.fun-best--roguelike--deckbuilder-8a5cf6)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![play offline](https://img.shields.io/badge/plays-offline%20in%20your%20browser-2e8b74)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![license MIT](https://img.shields.io/badge/license-MIT-c9a227)](LICENSE)

A complete, original roguelike deckbuilder that runs offline in desktop
Chrome from static files — no build step, no network requests, no libraries.

You are the last bell-keeper of a flooded tower. Descend a branching chart
of rooms, draft chimes, tides and salt into your deck, read the drowned
choir's announced intents, and ring **The Ninth Bell** before the water
takes your name.

![Combat: hand, energy orbs, enemy intents](screenshots/01-cover-combat.jpg)
![The descent map](screenshots/02-map.jpg)

## How to play

Serve the `game/` folder with any static server and open `index.html`:

```sh
npx serve game        # or: python3 -m http.server -d game
```

- **Chart your descent** — pick a glowing room: battle, elite, mystery,
  rest, shop, treasure. Every road ends at the Ninth Bell.
- **Combat** — 3 Energy ◆ per turn, draw 5 cards. Click a card (or press
  keys **1–9**) to play it; click an enemy to aim. Press **E** to end turn.
- **Read intents** — the badge above each enemy shows exactly what it will
  do: ⚔ attack, 🛡 defend, ▲ buff, ✦ hex, ♟ summon, ♥ drain.
- **Draft** — after each fight choose 1 of 3 cards (or skip to stay lean).
  Elites drop relics; rest sites heal or upgrade a card; the ferryman
  sells cards, relics, potions, and card removal for gold.

## Features

- **35 cards** across attack / skill / power, three rarities, all with
  upgrades (+): Block-to-damage conversion, exhaust synergy, draw/discard,
  energy gain, Retain and Ethereal keywords.
- **Statuses that combine** — Brine ticks through Block, Vulnerable takes
  +50%, Weak deals −25%, Resonance adds damage to every hit, Tempo adds
  Block to every guard.
- **9 enemy kinds** including two elites and a two-phase boss that summons
  the choir and enrages below half health, each with readable intents.
- **12 relics, 6 potions, 5 mystery events**, a shop, rest sites, treasure,
  and a branching 9-column map — every run differs by seed (shown in the
  top bar, settable with `?seed=`).
- **Feel** — fanned hand with hover lift, floating damage numbers, screen
  shake on heavy hits, pulsing intent badges, and synthesized bell-and-tide
  sound effects (WebAudio, mutable).
- **Structure** — one job per module under `game/src/`: `rng.js` (seeded
  runs), `cards.js` (cards/relics/potions as data), `enemies.js` (the
  drowned choir and its intents), `map.js` (the branching descent),
  `combat.js` (damage/status arithmetic), `events.js`, `audio.js`
  (synthesized sound), `render.js` (every screen + inline SVG art),
  `main.js` (state and turn flow).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` into `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes
`dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.

Built for the make.fun bounty
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
MIT licensed — see [LICENSE](LICENSE).
