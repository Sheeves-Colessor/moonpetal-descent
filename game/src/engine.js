// Moonpetal Descent — pure game logic. No DOM here: the browser UI and the
// headless balance simulator both drive this same engine, so what the
// simulator measures is what the player plays.

import {
  CARD_DEFS, STARTER_DECK, REWARD_POOL, ENEMY_DEFS, ENCOUNTERS,
  RELIC_DEFS, EVENTS,
} from "./data.js";

// Deterministic RNG (mulberry32) so a seed always grows the same tower.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}
export function cardDef(card) { return CARD_DEFS[card.id]; }
export function cardCost(card) { return CARD_DEFS[card.id].cost; }
export function cardText(card) {
  const d = CARD_DEFS[card.id];
  return card.upgraded ? d.upText : d.text;
}

// ---------------------------------------------------------------- run setup

export const MAP_ROWS = 9; // row 8 is the boss

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed, rng,
    hp: 72, maxHp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    map: generateMap(rng),
    atNode: null, // node id the player stands on (null = before row 0)
    visited: [],
    combatsWon: 0, cardsPlayed: 0, turnsTaken: 0,
    over: null, // "win" | "dead"
  };
  return run;
}

// Branching map: rows of nodes, each linked to 1-2 nodes in the next row.
// Row plan keeps a run near 8 rooms: fights early, choice in the middle,
// a rest before the boss.
export function generateMap(rng) {
  const rowKinds = [
    ["battle", "battle", "battle"],
    ["battle", "event", "battle", "shop"],
    ["battle", "elite", "battle", "treasure"],
    ["rest", "battle", "event", "battle"],
    ["battle", "shop", "elite", "battle"],
    ["event", "battle", "rest", "battle"],
    ["elite", "battle", "treasure", "rest"],
    ["rest", "rest", "rest"],
    ["boss"],
  ];
  const nodes = [];
  rowKinds.forEach((kinds, row) => {
    const shuffled = row === 0 || row >= 7 ? kinds : shuffle(rng, kinds);
    shuffled.forEach((kind, col) => {
      nodes.push({
        id: `r${row}c${col}`, row, col,
        cols: shuffled.length, kind, next: [],
      });
    });
  });
  const byRow = (r) => nodes.filter((n) => n.row === r);
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    const here = byRow(row);
    const there = byRow(row + 1);
    here.forEach((node, i) => {
      const span = there.length === 1 ? [0]
        : [Math.round((i / Math.max(1, here.length - 1)) * (there.length - 1))];
      if (there.length > 1 && rng() < 0.55) {
        const alt = span[0] + (rng() < 0.5 ? -1 : 1);
        if (alt >= 0 && alt < there.length && alt !== span[0]) span.push(alt);
      }
      node.next = [...new Set(span)].map((c) => there[c].id);
    });
    // Guarantee every node above is reachable from somewhere below.
    there.forEach((target) => {
      if (!here.some((n) => n.next.includes(target.id))) {
        const from = here[Math.floor(rng() * here.length)];
        from.next.push(target.id);
      }
    });
  }
  return nodes;
}

export function nodeById(run, id) { return run.map.find((n) => n.id === id); }

export function reachableNodes(run) {
  if (run.atNode === null) return run.map.filter((n) => n.row === 0);
  return nodeById(run, run.atNode).next.map((id) => nodeById(run, id));
}

// ------------------------------------------------------------------- combat

export function encounterFor(run, kind, row) {
  const rng = run.rng;
  let table;
  if (kind === "boss") table = ENCOUNTERS.boss;
  else if (kind === "elite") table = ENCOUNTERS.elite;
  else if (row <= 1) table = ENCOUNTERS.early;
  else if (row <= 4) table = ENCOUNTERS.mid;
  else table = ENCOUNTERS.late;
  return table[Math.floor(rng() * table.length)];
}

export function startCombat(run, kind, row) {
  const rng = run.rng;
  const enemyIds = encounterFor(run, kind, row);
  const enemies = enemyIds.map((id, i) => {
    const def = ENEMY_DEFS[id];
    const hp = def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1));
    const enemy = {
      key: `${id}-${i}`, defId: id, name: def.name, art: def.art, hue: def.hue,
      hp, maxHp: hp, block: 0, status: {}, intent: null, lastKinds: [], charged: false,
    };
    if (run.relics.includes("pollen_bell")) enemy.status.weak = 1;
    return enemy;
  });
  const combat = {
    kind, row, enemies,
    drawPile: shuffle(rng, run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, playerBlock: 0,
    playerStatus: {}, turn: 0, events: [], done: null, // "win" | "dead"
  };
  if (run.relics.includes("iron_trowel")) combat.playerStatus.strength = 1;
  if (run.relics.includes("seed_pouch")) combat.playerBlock = 7;
  if (run.relics.includes("thorn_brooch")) combat.playerStatus.thorns = 2;
  enemies.forEach((e) => rollIntent(run, e));
  beginPlayerTurn(run, combat, true);
  return combat;
}

export function rollIntent(run, enemy) {
  const def = ENEMY_DEFS[enemy.defId];
  let moves = def.moves.filter((m) => {
    if (m.afterCharge && !enemy.charged) return false;
    if (m.kind === "charge" && enemy.charged) return false;
    // Never buff/debuff three turns running; keep pressure on.
    const last2 = enemy.lastKinds.slice(-2);
    if ((m.kind === "buff" || m.kind === "debuff") && last2.every((k) => k === m.kind) && last2.length === 2) return false;
    return true;
  });
  if (enemy.charged) {
    const big = moves.filter((m) => m.afterCharge);
    if (big.length) moves = big;
  }
  const total = moves.reduce((s, m) => s + m.weight, 0);
  let roll = run.rng() * total;
  let picked = moves[0];
  for (const m of moves) { roll -= m.weight; if (roll <= 0) { picked = m; break; } }
  enemy.intent = { ...picked };
  enemy.lastKinds.push(picked.kind);
  return enemy.intent;
}

// Damage the player would take from an intent right now (for the UI badge).
export function intentDamage(combat, enemy) {
  const it = enemy.intent;
  if (!it || (it.kind !== "attack" && it.kind !== "attack2")) return null;
  let per = it.amount + (enemy.status.strength || 0);
  if (enemy.status.weak > 0) per = Math.floor(per * 0.75);
  return { per, hits: it.kind === "attack2" ? 2 : 1 };
}

function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffle(run.rng, combat.discardPile);
      combat.discardPile = [];
      combat.events.push({ kind: "shuffle" });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(run, combat, first = false) {
  combat.turn += 1;
  run.turnsTaken += 1;
  combat.energy = combat.maxEnergy;
  if (!first) combat.playerBlock = 0;
  const ps = combat.playerStatus;
  if (ps.regrowth) healPlayer(run, combat, ps.regrowth, "regrowth");
  if (ps.glasshouse) {
    combat.playerBlock += ps.glasshouse;
    combat.events.push({ kind: "block", who: "player", amount: ps.glasshouse });
  }
  let draw = 5;
  if (first && run.relics.includes("moonpetal_charm")) draw += 2;
  drawCards(run, combat, draw);
  combat.events.push({ kind: "turn", turn: combat.turn });
}

function healPlayer(run, combat, amount, why = "card") {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  if (combat && run.hp > before) {
    combat.events.push({ kind: "heal", who: "player", amount: run.hp - before, why });
  }
  return run.hp - before;
}

function damageEnemy(run, combat, enemy, base, source = "attack") {
  if (enemy.hp <= 0) return 0;
  let amount = base;
  if (source === "attack") {
    amount += combat.playerStatus.strength || 0;
    if (combat.playerStatus.weak > 0) amount = Math.floor(amount * 0.75);
    if (enemy.status.vulnerable > 0) amount = Math.floor(amount * 1.5);
  }
  amount = Math.max(0, amount);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  combat.events.push({
    kind: "damage", who: enemy.key, amount: dealt, blocked, source,
    killed: enemy.hp <= 0,
  });
  if (combat.enemies.every((e) => e.hp <= 0) && !combat.done) {
    combat.done = "win";
  }
  return dealt;
}

function damagePlayer(run, combat, base, attacker = null) {
  let amount = base;
  if (attacker) {
    amount += attacker.status.strength || 0;
    if (attacker.status.weak > 0) amount = Math.floor(amount * 0.75);
  }
  if (combat.playerStatus.vulnerable > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(combat.playerBlock, amount);
  combat.playerBlock -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  combat.events.push({ kind: "damage", who: "player", amount: dealt, blocked, source: "enemy" });
  // Thorns bite back on every connecting hit.
  const thorns = combat.playerStatus.thorns || 0;
  if (attacker && thorns > 0 && attacker.hp > 0) {
    attacker.hp -= thorns;
    combat.events.push({ kind: "damage", who: attacker.key, amount: thorns, blocked: 0, source: "thorns", killed: attacker.hp <= 0 });
    if (combat.enemies.every((e) => e.hp <= 0) && !combat.done) combat.done = "win";
  }
  if (run.hp <= 0 && !combat.done) { run.hp = 0; combat.done = "dead"; }
  return dealt;
}

// The effect API card definitions call. `up` says the played copy is upgraded.
function cardContext(run, combat, card) {
  const living = () => combat.enemies.filter((e) => e.hp > 0);
  return {
    up: card.upgraded,
    hit: (target, n) => damageEnemy(run, combat, target, n),
    hitAll: (n) => living().forEach((e) => damageEnemy(run, combat, e, n)),
    hitRandom: (n) => {
      const pool = living();
      if (pool.length) damageEnemy(run, combat, pool[Math.floor(run.rng() * pool.length)], n);
    },
    block: (n) => {
      combat.playerBlock += n;
      combat.events.push({ kind: "block", who: "player", amount: n });
    },
    draw: (n) => drawCards(run, combat, n),
    energy: (n) => { combat.energy += n; combat.events.push({ kind: "energy", amount: n }); },
    heal: (n) => healPlayer(run, combat, n),
    apply: (target, status, n) => {
      target.status[status] = (target.status[status] || 0) + n;
      combat.events.push({ kind: "status", who: target.key, status, amount: n });
    },
    applyAll: (status, n) => living().forEach((e) => {
      e.status[status] = (e.status[status] || 0) + n;
      combat.events.push({ kind: "status", who: e.key, status, amount: n });
    }),
    selfStatus: (status, n) => {
      combat.playerStatus[status] = (combat.playerStatus[status] || 0) + n;
      combat.events.push({ kind: "status", who: "player", status, amount: n });
    },
  };
}

export function canPlay(combat, card) {
  return !combat.done && combat.energy >= cardCost(card);
}

export function playCard(run, combat, handIndex, targetKey = null) {
  const card = combat.hand[handIndex];
  if (!card || !canPlay(combat, card)) return false;
  const def = cardDef(card);
  let target = null;
  if (def.target === "enemy") {
    target = combat.enemies.find((e) => e.key === targetKey && e.hp > 0)
      || combat.enemies.find((e) => e.hp > 0);
    if (!target) return false;
  }
  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  run.cardsPlayed += 1;
  combat.events.push({ kind: "play", cardId: card.id, upgraded: card.upgraded, target: target?.key ?? null });
  def.play(cardContext(run, combat, card), target);
  if (def.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  return true;
}

function tickDown(status, key) {
  if (status[key] > 0) {
    status[key] -= 1;
    if (status[key] <= 0) delete status[key];
  }
}

export function endTurn(run, combat) {
  if (combat.done) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  // Player debuffs tick at the end of the player's turn.
  tickDown(combat.playerStatus, "weak");
  tickDown(combat.playerStatus, "vulnerable");

  for (const enemy of combat.enemies) {
    if (combat.done) break;
    if (enemy.hp <= 0) continue;
    // Spore bites before the enemy acts.
    if (enemy.status.spore > 0) {
      const bite = enemy.status.spore;
      enemy.hp -= bite;
      enemy.status.spore -= 1;
      if (enemy.status.spore <= 0) delete enemy.status.spore;
      combat.events.push({ kind: "damage", who: enemy.key, amount: bite, blocked: 0, source: "spore", killed: enemy.hp <= 0 });
      if (combat.enemies.every((e) => e.hp <= 0)) { combat.done = "win"; break; }
      if (enemy.hp <= 0) continue;
    }
    enemy.block = 0;
    const it = enemy.intent;
    combat.events.push({ kind: "enemyAct", who: enemy.key, intent: it.kind });
    if (it.kind === "attack") damagePlayer(run, combat, it.amount, enemy);
    else if (it.kind === "attack2") {
      damagePlayer(run, combat, it.amount, enemy);
      if (!combat.done && enemy.hp > 0) damagePlayer(run, combat, it.amount, enemy);
    } else if (it.kind === "defend") {
      enemy.block += it.amount;
      combat.events.push({ kind: "block", who: enemy.key, amount: it.amount });
    } else if (it.kind === "buff") {
      enemy.status[it.status] = (enemy.status[it.status] || 0) + it.amount;
      combat.events.push({ kind: "status", who: enemy.key, status: it.status, amount: it.amount });
    } else if (it.kind === "debuff") {
      combat.playerStatus[it.status] = (combat.playerStatus[it.status] || 0) + it.amount;
      combat.events.push({ kind: "status", who: "player", status: it.status, amount: it.amount });
    } else if (it.kind === "charge") {
      enemy.charged = true;
      combat.events.push({ kind: "charge", who: enemy.key });
    }
    if (it.afterCharge) enemy.charged = false;
    tickDown(enemy.status, "weak");
    tickDown(enemy.status, "vulnerable");
    if (enemy.hp > 0 && !combat.done) rollIntent(run, enemy);
  }
  if (!combat.done) beginPlayerTurn(run, combat);
}

// ------------------------------------------------------------------ rewards

export function rollCardRewards(run, count = null) {
  const n = count ?? (run.relics.includes("old_almanac") ? 4 : 3);
  const picks = [];
  const pool = REWARD_POOL.slice();
  while (picks.length < n && pool.length) {
    const roll = run.rng();
    const rarity = roll < 0.10 ? "rare" : roll < 0.38 ? "uncommon" : "common";
    const tier = pool.filter((id) => CARD_DEFS[id].rarity === rarity);
    const from = tier.length ? tier : pool;
    const id = from[Math.floor(run.rng() * from.length)];
    picks.push(id);
    pool.splice(pool.indexOf(id), 1);
  }
  return picks;
}

export function combatGold(run, kind) {
  const base = kind === "boss" ? 120 : kind === "elite" ? 65 : 22 + Math.floor(run.rng() * 14);
  return run.relics.includes("golden_can") ? Math.round(base * 1.4) : base;
}

export function rollRelic(run) {
  const pool = Object.keys(RELIC_DEFS).filter((id) => !run.relics.includes(id));
  if (!pool.length) return null;
  return pool[Math.floor(run.rng() * pool.length)];
}

export function gainRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === "root_boots") { run.maxHp += 12; run.hp += 12; }
}

export function finishCombat(run, combat) {
  run.combatsWon += 1;
  if (run.relics.includes("glass_vial")) healPlayer(run, null, 4);
  const gold = combatGold(run, combat.kind);
  run.gold += gold;
  return { gold };
}

// --------------------------------------------------------------------- shop

export function makeShop(run) {
  const cards = rollCardRewards(run, 3).map((id) => ({
    id, price: CARD_DEFS[id].rarity === "rare" ? 150 : CARD_DEFS[id].rarity === "uncommon" ? 95 : 55,
    sold: false,
  }));
  const relic = rollRelic(run);
  return {
    cards,
    relic: relic ? { id: relic, price: 160, sold: false } : null,
    removePrice: 75, removed: false,
  };
}

// ------------------------------------------------------------------- events

export function rollEvent(run) {
  return EVENTS[Math.floor(run.rng() * EVENTS.length)];
}

// Applies an event effect; returns a short outcome line. Card-targeting
// effects return {needs: "remove"|"upgrade"} for the UI to resolve.
export function applyEvent(run, effect) {
  switch (effect) {
    case "heal18": healPlayer(run, null, 18); return { text: "The moonwater is cold and kind. You heal 18 HP." };
    case "hurtRelic": {
      run.hp = Math.max(1, run.hp - 6);
      const relic = rollRelic(run);
      gainRelic(run, relic);
      return { text: relic ? `Thorns rake your arm (−6 HP), but you surface holding the ${RELIC_DEFS[relic].name}.` : "Thorns rake your arm (−6 HP). The glint was only a shell.", relic };
    }
    case "removeCard": return { needs: "remove" };
    case "upgradeCard": return { needs: "upgrade" };
    case "gold45": run.gold += 45; return { text: "You pocket 45 gold left as an offering." };
    case "payRare": {
      if (run.gold < 40) return { text: "The seedling sniffs your empty purse and loses interest." };
      run.gold -= 40;
      const rares = REWARD_POOL.filter((id) => CARD_DEFS[id].rarity === "rare");
      const id = rares[Math.floor(run.rng() * rares.length)];
      run.deck.push(makeCard(id));
      return { text: `It burps up a seed that unfolds into ${CARD_DEFS[id].name}. Added to your deck.`, card: id };
    }
    case "loseCardHeal": {
      const i = Math.floor(run.rng() * run.deck.length);
      const [lost] = run.deck.splice(i, 1);
      healPlayer(run, null, 12);
      return { text: `It munches your ${CARD_DEFS[lost.id].name} and sighs pollen over you. Heal 12 HP.` };
    }
    case "maxHp8": run.maxHp += 8; run.hp += 8; return { text: "Spring runs through you. +8 Max HP." };
    case "gold70": run.gold += 70; return { text: "The autumn fruit is solid gold inside. +70 gold." };
    case "hurtUpgrade2": {
      run.hp = Math.max(1, run.hp - 8);
      const upgradable = shuffle(run.rng, run.deck.filter((c) => !c.upgraded)).slice(0, 2);
      upgradable.forEach((c) => { c.upgraded = true; });
      return { text: `Winter bites (−8 HP), but ${upgradable.length} of your cards come back sharper.` };
    }
    default: return { text: "You walk on. The tower keeps its secrets." };
  }
}

export function restHealAmount(run) {
  return Math.round(run.maxHp * 0.3) + (run.relics.includes("sunstone") ? 15 : 0);
}

export function runScore(run) {
  return run.combatsWon * 100 + run.deck.length * 10 + run.relics.length * 75
    + run.gold + (run.over === "win" ? 500 + run.hp * 5 : 0);
}
