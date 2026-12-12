// Moonpetal Descent — browser UI: screens, combat rendering, animation,
// synthesized sound and drifting petal particles. All rules live in
// engine.js; this file only shows state and forwards player choices.

import {
  newRun, reachableNodes, nodeById, startCombat, playCard, endTurn, canPlay,
  rollCardRewards, finishCombat, gainRelic, rollRelic, makeShop, rollEvent,
  applyEvent, restHealAmount, runScore, cardDef, cardText, intentDamage,
  makeCard,
} from "./engine.js";
import { CARD_DEFS, RELIC_DEFS, STATUS_INFO } from "./data.js";
import { icon, creatureSvg, playerSvg } from "./art.js";

const app = document.getElementById("app");
const floaters = document.getElementById("floaters");
const toastEl = document.getElementById("toast");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --------------------------------------------------------------------- audio
let audioCtx = null;
let muted = false;
function tone(freq, dur = 0.12, type = "sine", gain = 0.05, slide = 0) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
const sfx = {
  play: () => tone(520, 0.1, "triangle", 0.045, 180),
  hit: () => tone(190, 0.14, "square", 0.035, -90),
  hurt: () => tone(150, 0.18, "sawtooth", 0.04, -60),
  block: () => tone(330, 0.1, "sine", 0.05, 60),
  heal: () => { tone(660, 0.14, "sine", 0.04); setTimeout(() => tone(880, 0.16, "sine", 0.04), 90); },
  coin: () => { tone(1180, 0.08, "square", 0.03); setTimeout(() => tone(1560, 0.12, "square", 0.03), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.05), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.26, "triangle", 0.05), i * 160)),
  pick: () => tone(740, 0.09, "triangle", 0.04, 120),
};

// ----------------------------------------------------------------- particles
const fx = document.getElementById("fx").getContext("2d");
const petals = Array.from({ length: 42 }, () => ({
  x: Math.random() * 1280, y: Math.random() * 720,
  r: 1.4 + Math.random() * 2.6, s: 0.14 + Math.random() * 0.4,
  drift: Math.random() * Math.PI * 2, gold: Math.random() < 0.3,
}));
function tickFx() {
  fx.clearRect(0, 0, 1280, 720);
  for (const p of petals) {
    p.y += p.s; p.drift += 0.008; p.x += Math.sin(p.drift) * 0.35;
    if (p.y > 730) { p.y = -8; p.x = Math.random() * 1280; }
    fx.beginPath();
    fx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    fx.fillStyle = p.gold ? "rgba(255,217,138,0.75)" : "rgba(255,190,200,0.55)";
    fx.fill();
  }
  requestAnimationFrame(tickFx);
}
requestAnimationFrame(tickFx);

// --------------------------------------------------------------------- state
export const game = {
  run: null, combat: null, screen: "title",
  selected: null, busy: false, shop: null, event: null,
  reward: null, pendingPick: null, afterPick: null, hint: "",
};

function toast(text, ms = 2600) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { toastEl.hidden = true; }, ms);
}

function floater(x, y, text, cls = "") {
  const el = document.createElement("div");
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  floaters.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function fighterCenter(key) {
  const el = app.querySelector(`[data-fighter="${key}"]`);
  if (!el) return { x: 640, y: 300 };
  return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + 70 };
}

// ------------------------------------------------------------------ top bar
function topBar() {
  const run = game.run;
  if (!run) return "";
  const relics = run.relics.map((id) => {
    const r = RELIC_DEFS[id];
    return `<span class="relic-chip" title="${r.name} — ${r.text}">${icon(r.icon, 18)}</span>`;
  }).join("");
  const floor = run.atNode ? nodeById(run, run.atNode).row + 1 : 0;
  return `<div class="topbar">
    <span class="brand">Moonpetal Descent</span>
    <span class="stat hp">${icon("heart", 19)} ${run.hp}/${run.maxHp}</span>
    <span class="stat gold">${icon("coin", 19)} ${run.gold}</span>
    <span class="stat">${icon("deck", 19)} ${run.deck.length} cards</span>
    <span class="stat">Floor ${floor}/9</span>
    <span class="relic-row">${relics}</span>
    <span class="spacer"></span>
    <button data-act="deck">Deck</button>
    <button data-act="mute">${muted ? "Unmute" : "Mute"}</button>
  </div>`;
}

// --------------------------------------------------------------------- cards
const RARITY_COLORS = { starter: "#b9d8c9", common: "#e8e3d5", uncommon: "#7cc4e8", rare: "#ffd166" };

export function cardHtml(card, opts = {}) {
  const def = cardDef(card);
  const classes = ["card", card.upgraded ? "upgraded" : "", opts.cls || ""].join(" ");
  const style = `--hue:${def.hue};${opts.style || ""}`;
  const keyHint = opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : "";
  return `<div class="${classes}" style="${style}" ${opts.attrs || ""}>
    <span class="cost">${def.cost}</span>${keyHint}
    <div class="card-name">${def.name}</div>
    <div class="card-art">${icon(def.icon, 52)}</div>
    <div class="card-type">${def.type} · ${def.rarity}</div>
    <div class="card-text">${cardText(card)}</div>
    <span class="rarity-gem" style="background:${RARITY_COLORS[def.rarity]}"></span>
  </div>`;
}

// --------------------------------------------------------------------- title
function renderTitle(seed) {
  game.screen = "title";
  app.innerHTML = `
  <div class="title-screen"><div class="title-card">
    <div class="game-title">Moonpetal<br><span class="accent">Descent</span></div>
    <p class="tagline">The greenhouse tower blooms only under a hollow moon. Climb nine
    floors of thorn-beasts with a deck of seed and spore — and read every enemy's
    intent before you spend a single energy.</p>
    <div class="title-rules">
      <div class="rule"><b>Read the intent</b>Every enemy shows its next move. Block the big hits, punish the quiet turns.</div>
      <div class="rule"><b>Build the deck</b>Win fights, draft 1 of 3 cards, find relics, prune the weak cards away.</div>
      <div class="rule"><b>Choose the path</b>Elites guard relics. Rests heal or sharpen. The Hollow Gardener waits at the top.</div>
    </div>
    <button class="big-btn" data-act="start">Begin the climb</button>
    <button class="ghost-btn" data-act="help">How to play</button>
    <div class="seed-line">Seed ${seed} · keyboard 1–9 plays cards · E ends turn · a full run takes about 10 minutes</div>
  </div></div>`;
}

function renderHelp() {
  game.screen = "help";
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">How to play</div>
    <div class="panel help-panel"><ul>
      <li><b>Energy:</b> you start each turn with 3 energy (the gold orb) and draw 5 cards. Cards cost the number in their corner.</li>
      <li><b>Playing:</b> click a card. If it needs a target, enemies glow — click one. Keys 1–9 select cards, E or Space ends your turn.</li>
      <li><b>Intents:</b> the bubble above each enemy is its next move: a sword with a number is incoming damage, a shield means it will block, a star means it is powering up. Plan around it.</li>
      <li><b>Block</b> absorbs damage and fades at the start of your next turn. <b>Weak</b> cuts attack damage by 25%, <b>Vulnerable</b> makes attacks hit 50% harder, <b>Spore</b> ticks down as poison, <b>Thorns</b> bite attackers back.</li>
      <li><b>The map:</b> pick a glowing room each floor. Battles draft new cards, elites drop relics, rests heal 30% or upgrade a card, shops sell cards and card removal.</li>
      <li><b>Death is permanent</b> — but every seed grows a different tower. Beat the Hollow Gardener on floor 9 to win.</li>
    </ul>
    <div class="option-list"><button class="option-btn" data-act="back-title"><b>Back</b></button></div>
    </div>
  </div>`;
}

// ----------------------------------------------------------------------- map
const NODE_META = {
  battle: { icon: "sword", label: "Battle" },
  elite: { icon: "skull", label: "Elite" },
  rest: { icon: "camp", label: "Rest" },
  shop: { icon: "coin", label: "Shop" },
  treasure: { icon: "gem", label: "Treasure" },
  event: { icon: "question", label: "Event" },
  boss: { icon: "crown", label: "The Hollow Gardener" },
};

function nodePos(node) {
  const jitter = ((node.row * 37 + node.col * 53) % 41) - 20;
  const x = node.cols === 1 ? 440 : 100 + (node.col / (node.cols - 1)) * 680 + jitter;
  const y = 500 - node.row * 56;
  return { x, y };
}

function renderMap() {
  game.screen = "map";
  const run = game.run;
  const reachable = new Set(reachableNodes(run).map((n) => n.id));
  const links = run.map.flatMap((node) => node.next.map((nextId) => {
    const a = nodePos(node);
    const b = nodePos(nodeById(run, nextId));
    const live = run.atNode === node.id || (run.atNode === null && node.row === 0);
    const walked = run.visited.includes(node.id) && run.visited.includes(nextId);
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
      stroke="${walked ? "#ffd166" : live ? "rgba(255,233,168,0.75)" : "rgba(185,216,201,0.32)"}"
      stroke-width="${walked || live ? 3.5 : 2.5}" stroke-dasharray="${walked ? "0" : "7 7"}" stroke-linecap="round"/>`;
  })).join("");
  const nodes = run.map.map((node) => {
    const { x, y } = nodePos(node);
    const meta = NODE_META[node.kind];
    const cls = ["map-node", node.kind,
      run.visited.includes(node.id) ? "visited" : "",
      run.atNode === node.id ? "current" : "",
      reachable.has(node.id) ? "reachable" : ""].join(" ");
    return `<div class="${cls}" style="left:${x}px;top:${y}px"
      ${reachable.has(node.id) ? `data-node="${node.id}"` : ""}
      title="${meta.label} — floor ${node.row + 1}">
      ${icon(meta.icon, node.kind === "boss" ? 36 : 27)}
      ${reachable.has(node.id) || run.atNode === node.id || node.kind === "boss"
        ? `<span class="node-label">${meta.label}</span>` : ""}</div>`;
  }).join("");
  const legend = Object.entries(NODE_META).slice(0, 6)
    .map(([, m]) => `<div>${icon(m.icon, 16)} ${m.label}</div>`).join("");
  app.innerHTML = `${topBar()}
  <div class="map-screen">
    <div class="map-title">The Greenhouse Tower</div>
    <div class="map-sub">${run.atNode === null
      ? "Choose your first room — every path climbs to the Hollow Gardener."
      : "Choose the next room. Glowing rooms are within reach."}</div>
    <div class="map-board">
      <svg class="links" width="880" height="540">${links}</svg>${nodes}
    </div>
    <div class="map-legend"><b>Rooms</b>${legend}</div>
  </div>`;
}

// -------------------------------------------------------------------- combat
function statusChips(status) {
  return Object.entries(status).filter(([, n]) => n > 0).map(([key, n]) => {
    const info = STATUS_INFO[key];
    const bad = ["weak", "vulnerable", "spore"].includes(key);
    return `<span class="status-chip ${bad ? "bad" : "good"}" title="${info.label}: ${info.text.replace("N", n)}">${info.label} ${n}</span>`;
  }).join("");
}

function intentHtml(combat, enemy) {
  const it = enemy.intent;
  if (!it) return "";
  const dmg = intentDamage(combat, enemy);
  if (dmg) {
    return `<div class="intent attack" title="It will attack for ${dmg.per}${dmg.hits > 1 ? ` × ${dmg.hits}` : ""} damage">
      ${icon("sword", 20)} ${dmg.per}${dmg.hits > 1 ? `×${dmg.hits}` : ""}
      <span class="intent-word">attack</span></div>`;
  }
  const meta = {
    defend: ["shield", `+${it.amount}`, "defend"],
    buff: ["star", `+${it.amount} Str`, "power up"],
    debuff: ["spore", it.status === "weak" ? "Weak" : "Vuln.", "debuff"],
    charge: ["energy", "charging", "big hit next"],
  }[it.kind] || ["question", "", it.kind];
  return `<div class="intent" title="Next move: ${meta[2]}">${icon(meta[0], 20)} ${meta[1]}
    <span class="intent-word">${meta[2]}</span></div>`;
}

function enemyX(index, count) {
  if (count === 1) return 745;
  if (count === 2) return [600, 905][index];
  return [520, 765, 1010][index] ?? 765;
}

function renderCombat() {
  game.screen = "combat";
  const { run, combat } = game;
  const enemies = combat.enemies.map((enemy, i) => {
    const targetable = game.selected !== null
      && cardDef(combat.hand[game.selected]).target === "enemy" && enemy.hp > 0;
    return `<div class="fighter ${enemy.hp <= 0 ? "dead" : ""} ${targetable ? "targetable" : ""}"
      data-fighter="${enemy.key}" ${targetable ? `data-target="${enemy.key}"` : ""}
      style="left:${enemyX(i, combat.enemies.length)}px">
      ${enemy.hp > 0 ? intentHtml(combat, enemy) : ""}
      <div class="fighter-name">${enemy.name}</div>
      ${creatureSvg(enemy.art, enemy.hue, enemy.art === "gardener" ? 224 : combat.enemies.length > 2 ? 168 : 196)}
      <div class="hpbar"><div class="fill" style="width:${Math.max(0, enemy.hp / enemy.maxHp * 100)}%"></div>
        <span class="hp-text">${Math.max(0, enemy.hp)} / ${enemy.maxHp}</span>
        ${enemy.block > 0 ? `<span class="block-badge" title="Block absorbs damage">${enemy.block}</span>` : ""}
      </div>
      <div class="status-row">${statusChips(enemy.status)}</div>
    </div>`;
  }).join("");
  const hand = combat.hand.map((card, i) => {
    const mid = (combat.hand.length - 1) / 2;
    const rot = (i - mid) * 3.2;
    const lift = Math.abs(i - mid) * 7;
    return cardHtml(card, {
      keyHint: i + 1,
      cls: `${canPlay(combat, card) ? "" : "unplayable"} ${game.selected === i ? "selected" : ""}`,
      style: `transform: rotate(${rot}deg) translateY(${lift}px); z-index:${i + 1}`,
      attrs: `data-hand="${i}" title="${cardDef(card).name} — ${cardText(card)}"`,
    });
  }).join("");
  const kindWord = combat.kind === "boss" ? "Final floor" : combat.kind === "elite" ? "Elite fight" : `Floor ${combat.row + 1}`;
  app.innerHTML = `${topBar()}
  <div class="combat">
    <div class="floor"></div>
    <div class="turn-banner">${kindWord} · Turn ${combat.turn}</div>
    <div class="fighter player" data-fighter="player">
      <div class="fighter-name">You, the Gardener</div>
      ${playerSvg(188)}
      <div class="hpbar player"><div class="fill" style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></div>
        <span class="hp-text">${Math.max(0, run.hp)} / ${run.maxHp}</span>
        ${combat.playerBlock > 0 ? `<span class="block-badge" title="Block absorbs damage">${combat.playerBlock}</span>` : ""}
      </div>
      <div class="status-row">${statusChips(combat.playerStatus)}</div>
    </div>
    ${enemies}
    ${game.hint ? `<div class="hint-line">${game.hint}</div>` : ""}
    <div class="energy-orb"><div class="orb">${combat.energy}<small>/${combat.maxEnergy}</small></div>
      <div class="orb-label">ENERGY</div></div>
    <div class="pile draw" data-act="draw-pile" title="Cards left to draw">
      <div class="pile-card">${combat.drawPile.length}</div><div class="pile-label">Draw</div></div>
    <div class="pile discard" data-act="discard-pile" title="Played cards">
      <div class="pile-card">${combat.discardPile.length}</div><div class="pile-label">Discard</div></div>
    <div class="hand">${hand}</div>
    <button class="end-turn" data-act="end-turn" ${game.busy ? "disabled" : ""}>End Turn<small>key E</small></button>
  </div>`;
}

// Animate the events the engine just produced, then settle on final state.
async function animateEvents(events) {
  for (const ev of events) {
    if (ev.kind === "damage") {
      const { x, y } = fighterCenter(ev.who);
      const el = app.querySelector(`[data-fighter="${ev.who}"]`);
      if (el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
      if (ev.amount > 0) {
        floater(x, y, `−${ev.amount}`, ev.source === "spore" ? "spore" : "hurt");
        if (ev.who === "player") sfx.hurt(); else sfx.hit();
      } else if (ev.blocked > 0) {
        floater(x, y, "Blocked", "block");
        sfx.block();
      }
      await sleep(240);
    } else if (ev.kind === "heal") {
      const { x, y } = fighterCenter("player");
      floater(x, y, `+${ev.amount} HP`, "heal");
      sfx.heal();
      await sleep(200);
    } else if (ev.kind === "block" && ev.amount > 0) {
      const { x, y } = fighterCenter(ev.who);
      floater(x, y - 34, `+${ev.amount} Block`, "block");
      await sleep(130);
    } else if (ev.kind === "status") {
      const { x, y } = fighterCenter(ev.who);
      floater(x, y - 52, `${STATUS_INFO[ev.status].label} +${ev.amount}`,
        ["weak", "vulnerable", "spore"].includes(ev.status) ? "spore" : "heal");
      await sleep(160);
    } else if (ev.kind === "enemyAct") {
      const el = app.querySelector(`[data-fighter="${ev.who}"]`);
      if (el && (ev.intent === "attack" || ev.intent === "attack2")) {
        el.classList.add("lunge-l");
        await sleep(210);
        el.classList.remove("lunge-l");
      }
    } else if (ev.kind === "charge") {
      const { x, y } = fighterCenter(ev.who);
      floater(x, y - 60, "Charging!", "hurt");
      await sleep(220);
    }
  }
}

async function afterCombatAction(events) {
  renderCombat();
  await animateEvents(events);
  game.combat.events = [];
  if (game.combat.done === "win") {
    game.busy = true;
    renderCombat();
    sfx.win();
    await sleep(750);
    combatVictory();
  } else if (game.combat.done === "dead") {
    game.run.over = "dead";
    sfx.lose();
    await sleep(700);
    renderEnd();
  } else {
    game.busy = false;
    renderCombat();
  }
}

async function tryPlay(handIndex, targetKey = null) {
  const { run, combat } = game;
  if (game.busy || game.screen !== "combat") return;
  const card = combat.hand[handIndex];
  if (!card) return;
  if (!canPlay(combat, card)) {
    toast(`Not enough energy — ${cardDef(card).name} costs ${cardDef(card).cost}.`);
    return;
  }
  if (cardDef(card).target === "enemy" && !targetKey) {
    game.selected = game.selected === handIndex ? null : handIndex;
    game.hint = game.selected !== null
      ? `Choose a target for <b>${cardDef(card).name}</b> — click a glowing enemy.`
      : defaultHint();
    renderCombat();
    return;
  }
  game.selected = null;
  game.hint = "";
  game.busy = true;
  combat.events = [];
  sfx.play();
  playCard(run, combat, handIndex, targetKey);
  await afterCombatAction(combat.events.slice());
  if (!combat.done && game.screen === "combat") {
    game.hint = defaultHint();
    renderCombat();
  }
}

function defaultHint() {
  const { run, combat } = game;
  if (!combat || combat.done) return "";
  if (run.combatsWon === 0 && combat.turn === 1) {
    return "Click a card to play it. The bubble above the enemy is its <b>next move</b> — block or kill before it lands.";
  }
  if (run.combatsWon === 0 && combat.turn === 2) {
    return "Energy refills every turn. Unspent cards are discarded — <b>use it or lose it</b>.";
  }
  return "";
}

async function doEndTurn() {
  if (game.busy || game.screen !== "combat" || game.combat.done) return;
  game.selected = null;
  game.hint = "";
  game.busy = true;
  game.combat.events = [];
  endTurn(game.run, game.combat);
  await afterCombatAction(game.combat.events.slice());
  if (!game.combat.done && game.screen === "combat") {
    game.hint = defaultHint();
    renderCombat();
  }
}

function enterCombat(kind, row) {
  game.combat = startCombat(game.run, kind, row);
  game.selected = null;
  game.busy = false;
  game.hint = defaultHint();
  renderCombat();
}

function combatVictory() {
  const { run, combat } = game;
  const { gold } = finishCombat(run, combat);
  game.busy = false;
  if (combat.kind === "boss") {
    run.over = "win";
    renderEnd();
    return;
  }
  let relicNote = "";
  if (combat.kind === "elite") {
    const relic = rollRelic(run);
    if (relic) {
      gainRelic(run, relic);
      relicNote = ` The elite drops the <b>${RELIC_DEFS[relic].name}</b>: ${RELIC_DEFS[relic].text}`;
    }
  }
  game.reward = { gold, relicNote, offers: rollCardRewards(run) };
  renderReward();
}

function renderReward() {
  game.screen = "reward";
  const { gold, relicNote, offers } = game.reward;
  const cards = offers.map((id, i) =>
    cardHtml(makeCard(id), { attrs: `data-reward="${i}"`, keyHint: i + 1 })).join("");
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">Victory — the vines recede</div>
    <div class="choice-sub">You gather <b style="color:#ffd166">${gold} gold</b>.${relicNote}<br>
    Draft one card into your deck, or skip to keep it lean.</div>
    <div class="choice-row">${cards}</div>
    <div class="skip-row"><button class="ghost-btn" data-act="skip-reward">Skip — keep the deck lean</button></div>
  </div>`;
}

// ------------------------------------------------------- rest / shop / event
function renderRest() {
  game.screen = "rest";
  const run = game.run;
  const heal = restHealAmount(run);
  const canUpgrade = run.deck.some((c) => !c.upgraded);
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">A quiet landing</div>
    <div class="choice-sub">Moonlight pools between the leaves. Nothing here wants to eat you — probably.</div>
    <div class="panel">
      <div class="option-list">
        <button class="option-btn" data-act="rest-heal"><b>Rest</b>
          <span class="detail">Heal ${heal} HP (now ${run.hp}/${run.maxHp})</span></button>
        <button class="option-btn" data-act="rest-upgrade" ${canUpgrade ? "" : "disabled"}><b>Sharpen</b>
          <span class="detail">Upgrade a card in your deck — stronger numbers, same cost</span></button>
      </div>
    </div>
  </div>`;
}

function renderShop() {
  game.screen = "shop";
  const run = game.run;
  const shop = game.shop;
  const cards = shop.cards.map((item, i) => `
    <div class="shop-item">
      ${cardHtml(makeCard(item.id), { attrs: item.sold ? "" : `data-buy-card="${i}"`, cls: item.sold || run.gold < item.price ? "unplayable" : "" })}
      ${item.sold ? `<div class="sold-tag">SOLD</div>`
        : `<div class="price-tag">${icon("coin", 17)} ${item.price}</div>`}
    </div>`).join("");
  const relic = shop.relic ? `
    <div class="shop-item">
      <div class="relic-offer" ${shop.relic.sold ? "" : `data-buy-relic="1"`}>
        <div class="relic-name">${RELIC_DEFS[shop.relic.id].name}</div>
        <div class="relic-icon">${icon(RELIC_DEFS[shop.relic.id].icon, 56)}</div>
        <div class="relic-text">${RELIC_DEFS[shop.relic.id].text}</div>
      </div>
      ${shop.relic.sold ? `<div class="sold-tag">SOLD</div>`
        : `<div class="price-tag">${icon("coin", 17)} ${shop.relic.price}</div>`}
    </div>` : "";
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">The Mole's Stall</div>
    <div class="choice-sub">"Seeds, relics, and one careful pruning. You have <b style="color:#ffd166">${run.gold} gold</b>."</div>
    <div class="shop-grid">${cards}${relic}</div>
    <div class="skip-row">
      <button class="ghost-btn" data-act="shop-remove" ${shop.removed || run.gold < shop.removePrice ? "disabled" : ""}>
        Prune a card from your deck — ${shop.removePrice} gold</button>
      <button class="big-btn" data-act="leave-shop" style="font-size:17px;padding:12px 34px">Climb on</button>
    </div>
  </div>`;
}

function renderEvent() {
  game.screen = "event";
  const ev = game.event;
  const choices = ev.choices.map((choice, i) => `
    <button class="option-btn" data-event-choice="${i}"><b>${choice.label}</b>
      <span class="detail">${choice.detail}</span></button>`).join("");
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">${ev.title}</div>
    <div class="panel"><p>${ev.body}</p>
      <div class="option-list">${choices}</div>
    </div>
  </div>`;
}

function renderTreasure() {
  game.screen = "treasure";
  const run = game.run;
  const relic = game.treasureRelic;
  const body = relic
    ? `<div class="choice-sub">Inside a hollow gourd, wrapped in silk:</div>
       <div class="choice-row"><div class="relic-offer" data-act="take-treasure">
         <div class="relic-name">${RELIC_DEFS[relic].name}</div>
         <div class="relic-icon">${icon(RELIC_DEFS[relic].icon, 56)}</div>
         <div class="relic-text">${RELIC_DEFS[relic].text}</div>
       </div></div>
       <div class="skip-row"><button class="big-btn" data-act="take-treasure">Take it and climb</button></div>`
    : `<div class="choice-sub">The gourd holds 90 gold and a very smug beetle.</div>
       <div class="skip-row"><button class="big-btn" data-act="take-treasure">Take the gold</button></div>`;
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">Treasure</div>${body}
  </div>`;
  if (!relic && !game.treasurePaid) { run.gold += 90; game.treasurePaid = true; }
}

// ------------------------------------------------------------- deck picking
function renderDeckPick(title, sub, filter, onPick) {
  game.screen = "deckpick";
  game.pendingPick = onPick;
  const cards = game.run.deck
    .map((card, i) => ({ card, i }))
    .filter(({ card }) => filter(card))
    .map(({ card, i }) => cardHtml(card, { attrs: `data-pick="${i}"` })).join("");
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">${title}</div>
    <div class="choice-sub">${sub}</div>
    <div class="deck-grid">${cards || "<p>No eligible cards.</p>"}</div>
    <div class="skip-row"><button class="ghost-btn" data-act="cancel-pick">Cancel</button></div>
  </div>`;
}

function renderDeckView(returnTo) {
  const prevScreen = game.screen;
  game.screen = "deckview";
  const sorted = game.run.deck.slice().sort((a, b) =>
    cardDef(a).cost - cardDef(b).cost || cardDef(a).name.localeCompare(cardDef(b).name));
  const cards = sorted.map((card) => cardHtml(card, { cls: "static" })).join("");
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">Your deck (${game.run.deck.length})</div>
    <div class="choice-sub">Drawn 5 at a time, shuffled when the draw pile runs out.</div>
    <div class="deck-grid">${cards}</div>
    <div class="skip-row"><button class="big-btn" data-act="close-deck" style="font-size:17px;padding:12px 34px">Back</button></div>
  </div>`;
  game.deckReturn = () => { game.screen = prevScreen; returnTo(); };
}

function renderPileView(which) {
  const pile = which === "draw" ? game.combat.drawPile : game.combat.discardPile;
  const sorted = pile.slice().sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  const cards = sorted.map((card) => cardHtml(card, { cls: "static" })).join("");
  const prevScreen = game.screen;
  game.screen = "deckview";
  app.innerHTML = `${topBar()}
  <div class="choice-screen">
    <div class="choice-title">${which === "draw" ? "Draw pile" : "Discard pile"} (${pile.length})</div>
    <div class="choice-sub">${which === "draw" ? "Shown sorted — the draw order stays a surprise." : "These shuffle back in when the draw pile empties."}</div>
    <div class="deck-grid">${cards || "<p>Empty.</p>"}</div>
    <div class="skip-row"><button class="big-btn" data-act="close-deck" style="font-size:17px;padding:12px 34px">Back to the fight</button></div>
  </div>`;
  game.deckReturn = () => { game.screen = prevScreen; renderCombat(); };
}

// ----------------------------------------------------------------------- end
function renderEnd() {
  game.screen = "end";
  const run = game.run;
  const won = run.over === "win";
  const floor = run.atNode ? nodeById(run, run.atNode).row + 1 : 0;
  app.innerHTML = `
  <div class="end-screen"><div>
    <div class="end-title">${won ? "Dawn breaks over the tower" : "The vines take another gardener"}</div>
    <p class="tagline">${won
      ? "The Hollow Gardener folds his shears and bows. Somewhere below, every seed you planted opens at once."
      : `You fell on floor ${floor}. The tower keeps your deck as compost — and grows a new one for the next climb.`}</p>
    <div class="end-stats">
      <div class="stat-box"><div class="num">${runScore(run)}</div><div class="lbl">Score</div></div>
      <div class="stat-box"><div class="num">${run.combatsWon}</div><div class="lbl">Fights won</div></div>
      <div class="stat-box"><div class="num">${run.deck.length}</div><div class="lbl">Cards in deck</div></div>
      <div class="stat-box"><div class="num">${run.relics.length}</div><div class="lbl">Relics</div></div>
      <div class="stat-box"><div class="num">${run.turnsTaken}</div><div class="lbl">Turns</div></div>
      <div class="stat-box"><div class="num">${run.seed}</div><div class="lbl">Seed</div></div>
    </div>
    <button class="big-btn" data-act="again">Climb again</button>
    <button class="ghost-btn" data-act="deck">View final deck</button>
  </div></div>`;
}

// ----------------------------------------------------------------- flow glue
function enterNode(node) {
  const run = game.run;
  run.atNode = node.id;
  run.visited.push(node.id);
  game.hint = "";
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    enterCombat(node.kind, node.row);
  } else if (node.kind === "rest") renderRest();
  else if (node.kind === "shop") { game.shop = makeShop(run); renderShop(); }
  else if (node.kind === "event") { game.event = rollEvent(run); renderEvent(); }
  else if (node.kind === "treasure") {
    game.treasureRelic = rollRelic(run);
    game.treasurePaid = false;
    renderTreasure();
  }
}

function startRun(seed, quiet = false) {
  game.run = newRun(seed);
  game.combat = null;
  game.selected = null;
  game.busy = false;
  renderMap();
  if (!quiet) toast("Pick a glowing room to begin the climb.", 3000);
}

function currentRenderer() {
  return {
    map: renderMap, combat: renderCombat, reward: renderReward,
    rest: renderRest, shop: renderShop, event: renderEvent,
    treasure: renderTreasure, end: renderEnd,
  }[game.screen] || renderMap;
}

app.addEventListener("click", async (event) => {
  const el = event.target.closest("[data-act],[data-node],[data-hand],[data-target],[data-reward],[data-buy-card],[data-buy-relic],[data-event-choice],[data-pick]");
  if (!el) return;
  const run = game.run;
  if (el.dataset.node) {
    const node = nodeById(run, el.dataset.node);
    if (reachableNodes(run).some((n) => n.id === node.id)) { sfx.pick(); enterNode(node); }
    return;
  }
  if (el.dataset.hand !== undefined && el.dataset.hand !== "") {
    tryPlay(Number(el.dataset.hand));
    return;
  }
  if (el.dataset.target) {
    if (game.selected !== null) tryPlay(game.selected, el.dataset.target);
    return;
  }
  if (el.dataset.reward !== undefined && el.dataset.reward !== "") {
    const id = game.reward.offers[Number(el.dataset.reward)];
    run.deck.push(makeCard(id));
    sfx.pick();
    toast(`${CARD_DEFS[id].name} added to your deck.`);
    renderMap();
    return;
  }
  if (el.dataset.buyCard !== undefined && el.dataset.buyCard !== "") {
    const item = game.shop.cards[Number(el.dataset.buyCard)];
    if (run.gold < item.price) { toast("Not enough gold."); return; }
    run.gold -= item.price; item.sold = true;
    run.deck.push(makeCard(item.id));
    sfx.coin();
    toast(`${CARD_DEFS[item.id].name} added to your deck.`);
    renderShop();
    return;
  }
  if (el.dataset.buyRelic) {
    const item = game.shop.relic;
    if (run.gold < item.price) { toast("Not enough gold."); return; }
    run.gold -= item.price; item.sold = true;
    gainRelic(run, item.id);
    sfx.coin();
    toast(`${RELIC_DEFS[item.id].name}: ${RELIC_DEFS[item.id].text}`);
    renderShop();
    return;
  }
  if (el.dataset.eventChoice !== undefined && el.dataset.eventChoice !== "") {
    const choice = game.event.choices[Number(el.dataset.eventChoice)];
    const out = applyEvent(run, choice.effect);
    if (out.needs === "remove") {
      renderDeckPick("Cut away a card", "The shears wait. Choose a card to remove forever.",
        () => true, (i) => {
          const [gone] = run.deck.splice(i, 1);
          toast(`${CARD_DEFS[gone.id].name} falls to the moss.`);
          renderMap();
        });
      game.afterPick = renderMap;
    } else if (out.needs === "upgrade") {
      renderDeckPick("Sharpen a card", "Choose a card to upgrade.",
        (c) => !c.upgraded, (i) => {
          run.deck[i].upgraded = true;
          toast(`${CARD_DEFS[run.deck[i].id].name} comes back sharper.`);
          renderMap();
        });
      game.afterPick = renderMap;
    } else {
      toast(out.text, 4200);
      if (out.relic || out.card) sfx.coin();
      renderMap();
    }
    return;
  }
  if (el.dataset.pick !== undefined && el.dataset.pick !== "") {
    const onPick = game.pendingPick;
    game.pendingPick = null;
    if (onPick) onPick(Number(el.dataset.pick));
    return;
  }
  switch (el.dataset.act) {
    case "start": startRun(game.seed); break;
    case "help": renderHelp(); break;
    case "back-title": renderTitle(game.seed); break;
    case "again": game.seed = Math.floor(Math.random() * 900000) + 1000; startRun(game.seed); break;
    case "mute": muted = !muted; currentRenderer()(); break;
    case "deck": if (run) renderDeckView(currentRenderer()); break;
    case "close-deck": if (game.deckReturn) game.deckReturn(); break;
    case "draw-pile": renderPileView("draw"); break;
    case "discard-pile": renderPileView("discard"); break;
    case "end-turn": doEndTurn(); break;
    case "skip-reward": renderMap(); break;
    case "rest-heal": {
      const before = run.hp;
      run.hp = Math.min(run.maxHp, run.hp + restHealAmount(run));
      sfx.heal();
      toast(`You rest among the leaves and heal ${run.hp - before} HP.`);
      renderMap();
      break;
    }
    case "rest-upgrade":
      renderDeckPick("Sharpen a card", "Choose a card to upgrade — stronger numbers, same cost.",
        (c) => !c.upgraded, (i) => {
          run.deck[i].upgraded = true;
          sfx.pick();
          toast(`${CARD_DEFS[run.deck[i].id].name} upgraded.`);
          renderMap();
        });
      game.afterPick = renderRest;
      break;
    case "cancel-pick":
      game.pendingPick = null;
      (game.afterPick || renderMap)();
      break;
    case "shop-remove":
      renderDeckPick("Prune your deck", `The mole sharpens her shears. Remove one card for ${game.shop.removePrice} gold.`,
        () => true, (i) => {
          run.gold -= game.shop.removePrice;
          game.shop.removed = true;
          const [gone] = run.deck.splice(i, 1);
          sfx.coin();
          toast(`${CARD_DEFS[gone.id].name} pruned away.`);
          renderShop();
        });
      game.afterPick = renderShop;
      break;
    case "leave-shop": renderMap(); break;
    case "take-treasure":
      if (game.treasureRelic) {
        gainRelic(run, game.treasureRelic);
        toast(`${RELIC_DEFS[game.treasureRelic].name}: ${RELIC_DEFS[game.treasureRelic].text}`);
        game.treasureRelic = null;
      }
      sfx.coin();
      renderMap();
      break;
  }
});

document.addEventListener("keydown", (event) => {
  if (game.screen === "title" && (event.key === "Enter" || event.key === " ")) {
    startRun(game.seed);
    return;
  }
  if (game.screen === "reward" && /^[1-4]$/.test(event.key)) {
    const i = Number(event.key) - 1;
    if (game.reward.offers[i]) {
      game.run.deck.push(makeCard(game.reward.offers[i]));
      renderMap();
    }
    return;
  }
  if (game.screen !== "combat" || game.busy) return;
  if (event.key === "e" || event.key === "E" || event.key === " ") {
    event.preventDefault();
    doEndTurn();
  } else if (event.key === "Escape") {
    game.selected = null;
    game.hint = defaultHint();
    renderCombat();
  } else if (/^[1-9]$/.test(event.key)) {
    const i = Number(event.key) - 1;
    if (game.combat.hand[i]) tryPlay(i);
  }
});

// ------------------------------------------------------- screenshot staging
// ?shot=cover|map|reward|boss&seed=N builds a real mid-run state through the
// engine (drafted cards, relics, statuses) so screenshots show true gameplay.
export function stageShot(shot, seed) {
  game.seed = seed;
  window.__moonpetal = game;
  startRun(seed, true);
  const run = game.run;
  // A believable mid-run deck: drafted, pruned and partly upgraded.
  run.deck = [
    makeCard("seed_strike", true), makeCard("seed_strike"), makeCard("seed_strike"),
    makeCard("thorn_guard", true), makeCard("thorn_guard"), makeCard("thorn_guard"),
    makeCard("vine_snare"), makeCard("vine_lash", true), makeCard("spore_toss"),
    makeCard("root_bind"), makeCard("sunbloom"), makeCard("petal_flurry"),
    makeCard("deep_roots"), makeCard("moonbeam"), makeCard("prune"),
    makeCard("photosynthesis"), makeCard("eclipse_bloom"),
  ];
  run.gold = 148;
  run.hp = 54;
  run.combatsWon = 4;
  gainRelic(run, "moonpetal_charm");
  gainRelic(run, "seed_pouch");
  gainRelic(run, "iron_trowel");
  // Walk the map to floor 5 along a real path.
  let node = reachableNodes(run)[0];
  for (let step = 0; step < 4; step++) {
    run.atNode = node.id;
    run.visited.push(node.id);
    node = nodeById(run, node.next[0]);
  }
  if (shot === "map") { renderMap(); return; }
  if (shot === "reward") {
    game.reward = {
      gold: 67,
      relicNote: " The elite drops the <b>Pollen Bell</b>: Enemies start each combat with 1 Weak.",
      offers: ["eclipse_bloom", "spore_cloud", "second_spring"],
    };
    gainRelic(run, "pollen_bell");
    renderReward();
    return;
  }
  if (shot === "boss") {
    run.hp = 61;
    run.combatsWon = 7;
    run.atNode = run.map.find((n) => n.kind === "boss").id;
    gainRelic(run, "pollen_bell");
    gainRelic(run, "glass_vial");
    enterCombat("boss", 8);
    // Two turns in: strength up, spore ticking, block raised.
    const combat = game.combat;
    combat.turn = 3;
    combat.playerStatus.strength = 3;
    combat.playerStatus.thorns = 3;
    combat.playerBlock = 11;
    combat.enemies[0].hp = 104;
    combat.enemies[0].status.spore = 5;
    combat.enemies[0].status.vulnerable = 2;
    combat.enemies[0].intent = { kind: "charge", amount: 0 };
    combat.hand = [
      makeCard("ancient_oak"), makeCard("vine_lash", true), makeCard("thorn_guard", true),
      makeCard("harvest"), makeCard("second_spring"),
    ];
    game.hint = "The Hollow Gardener is <b>charging</b> — block heavily or end it now.";
    renderCombat();
    return;
  }
  // cover: a lively two-enemy fight, mid-turn
  run.atNode = run.map.find((n) => n.row === 4).id;
  let combat = startCombat(run, "battle", 4);
  for (let tries = 0; combat.enemies.length < 2 && tries < 12; tries++) {
    combat = startCombat(run, "battle", 5);
  }
  game.combat = combat;
  game.selected = null;
  game.busy = false;
  combat.row = 4;
  combat.turn = 2;
  combat.playerStatus.strength = 2;
  combat.playerBlock = 8;
  combat.energy = 2;
  combat.enemies[0].status.spore = 4;
  combat.enemies[0].status.weak = 1;
  combat.enemies[0].hp = Math.max(9, combat.enemies[0].hp - 17);
  if (combat.enemies[1]) combat.enemies[1].status.vulnerable = 2;
  combat.hand = [
    makeCard("eclipse_bloom"), makeCard("vine_lash", true), makeCard("root_bind"),
    makeCard("thorn_guard", true), makeCard("spore_toss"),
  ];
  game.hint = "Read the intents: block the <b>attack</b>, punish the <b>defend</b> turn.";
  renderCombat();
}

export function boot(seed) {
  game.seed = seed;
  renderTitle(seed);
  // Exposed for headless play-tests: real state, no test-only back doors
  // in the rules themselves.
  window.__moonpetal = game;
}
