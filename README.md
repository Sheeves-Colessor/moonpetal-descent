# Moonpetal Descent

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Sheeves-Colessor/moonpetal-descent/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Sheeves-Colessor/moonpetal-descent/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder in a moonlit greenhouse tower. Climb nine floors of
thorn-beasts with a deck of seed and spore: read every enemy's intent, spend
3 energy a turn, draft one card after each victory, and prune the deck lean
before the Hollow Gardener at the top.

## Play

Open `game/index.html` in a desktop browser — static files, no network, no
build step. Or serve it:

```
node serve.ts        # http://localhost:8080
```

Add `?seed=1234` to the URL to share or replay a specific tower.

## How it plays

- **Combat:** draw 5 cards a turn, 3 energy. Click a card; if it needs a
  target, glowing enemies are clickable. Keys 1–9 play cards, E ends the turn.
- **Intents:** every enemy telegraphs its next move — attack damage, defend,
  buff, debuff, or charging a big hit. Block the big ones, punish quiet turns.
- **Statuses:** Strength, Weak (−25% attack), Vulnerable (+50% taken),
  Spore (poison), Thorns, Regrowth, Glasshouse.
- **The run:** a branching map of battles, elites (relic drops), rests
  (heal or upgrade), shops (cards, relics, card removal), treasure and
  events, ending in a boss. 26 draftable cards, 10 relics, 9 enemy kinds.
- Death is permanent; every seed grows a different tower.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/` ES modules)
  - `src/data.js` — cards, enemies, relics, events
  - `src/engine.js` — pure rules, no DOM (the balance simulator drives it too)
  - `src/art.js` — inline SVG creatures and icons; no image files
  - `src/ui.js` — screens, animation, synthesized sound, particles
- `main.ts` — hand-in entry (Node 22 standard library)
- `screenshots/` — real renders of the game

Built for the make.fun roguelike deckbuilder bounty
(best-roguelike-deckbuilder-game-20261212-1600). MIT licensed.
