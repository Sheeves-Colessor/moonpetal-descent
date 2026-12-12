// Moonpetal Descent — card, enemy, relic and event definitions.
// Every number the balance simulator and the browser share lives here.

export const CARD_DEFS = {
  // ---- starter deck ----
  seed_strike: {
    name: "Seed Strike", cost: 1, type: "attack", target: "enemy", rarity: "starter",
    icon: "seed", hue: 96, text: "Deal 6 damage.", upText: "Deal 9 damage.",
    play: (c, t) => c.hit(t, c.up ? 9 : 6),
  },
  thorn_guard: {
    name: "Thorn Guard", cost: 1, type: "skill", target: "none", rarity: "starter",
    icon: "shield", hue: 150, text: "Gain 5 Block.", upText: "Gain 8 Block.",
    play: (c) => c.block(c.up ? 8 : 5),
  },
  vine_snare: {
    name: "Vine Snare", cost: 1, type: "attack", target: "enemy", rarity: "starter",
    icon: "vine", hue: 130, text: "Deal 4 damage. Apply 1 Weak.", upText: "Deal 6 damage. Apply 2 Weak.",
    play: (c, t) => { c.hit(t, c.up ? 6 : 4); c.apply(t, "weak", c.up ? 2 : 1); },
  },
  moonwater: {
    name: "Moonwater Sip", cost: 1, type: "skill", target: "none", rarity: "starter",
    icon: "drop", hue: 205, text: "Heal 4 HP. Exhaust.", upText: "Heal 7 HP. Exhaust.", exhaust: true,
    play: (c) => c.heal(c.up ? 7 : 4),
  },
  // ---- common ----
  vine_lash: {
    name: "Vine Lash", cost: 1, type: "attack", target: "enemy", rarity: "common",
    icon: "lash", hue: 120, text: "Deal 3 damage twice.", upText: "Deal 4 damage twice.",
    play: (c, t) => { c.hit(t, c.up ? 4 : 3); c.hit(t, c.up ? 4 : 3); },
  },
  spore_toss: {
    name: "Spore Toss", cost: 1, type: "skill", target: "enemy", rarity: "common",
    icon: "spore", hue: 275, text: "Apply 4 Spore.", upText: "Apply 6 Spore.",
    play: (c, t) => c.apply(t, "spore", c.up ? 6 : 4),
  },
  prune: {
    name: "Prune", cost: 1, type: "skill", target: "none", rarity: "common",
    icon: "shears", hue: 45, text: "Draw 2 cards.", upText: "Draw 3 cards.",
    play: (c) => c.draw(c.up ? 3 : 2),
  },
  bark_skin: {
    name: "Bark Skin", cost: 1, type: "skill", target: "none", rarity: "common",
    icon: "bark", hue: 28, text: "Gain 8 Block.", upText: "Gain 11 Block.",
    play: (c) => c.block(c.up ? 11 : 8),
  },
  sap_blind: {
    name: "Sap Blind", cost: 1, type: "skill", target: "enemy", rarity: "common",
    icon: "sap", hue: 38, text: "Apply 2 Weak.", upText: "Apply 3 Weak.",
    play: (c, t) => c.apply(t, "weak", c.up ? 3 : 2),
  },
  photosynthesis: {
    name: "Photosynthesis", cost: 0, type: "skill", target: "none", rarity: "common",
    icon: "sun", hue: 52, text: "Gain 1 Energy. Exhaust.", upText: "Gain 2 Energy. Exhaust.", exhaust: true,
    play: (c) => c.energy(c.up ? 2 : 1),
  },
  petal_flurry: {
    name: "Petal Flurry", cost: 2, type: "attack", target: "all", rarity: "common",
    icon: "petal", hue: 335, text: "Deal 5 damage to ALL enemies.", upText: "Deal 8 damage to ALL enemies.",
    play: (c) => c.hitAll(c.up ? 8 : 5),
  },
  root_bind: {
    name: "Root Bind", cost: 1, type: "attack", target: "enemy", rarity: "common",
    icon: "root", hue: 85, text: "Deal 5 damage. Apply 2 Vulnerable.", upText: "Deal 7 damage. Apply 3 Vulnerable.",
    play: (c, t) => { c.hit(t, c.up ? 7 : 5); c.apply(t, "vulnerable", c.up ? 3 : 2); },
  },
  mend: {
    name: "Mend", cost: 1, type: "skill", target: "none", rarity: "common",
    icon: "leaf", hue: 160, text: "Heal 6 HP. Exhaust.", upText: "Heal 9 HP. Exhaust.", exhaust: true,
    play: (c) => c.heal(c.up ? 9 : 6),
  },
  thornmail: {
    name: "Thornmail", cost: 1, type: "power", target: "none", rarity: "common",
    icon: "thorns", hue: 110, text: "Gain 3 Thorns.", upText: "Gain 5 Thorns.",
    play: (c) => c.selfStatus("thorns", c.up ? 5 : 3),
  },
  seed_bomb: {
    name: "Seed Bomb", cost: 2, type: "attack", target: "enemy", rarity: "common",
    icon: "bomb", hue: 70, text: "Deal 11 damage.", upText: "Deal 15 damage.",
    play: (c, t) => c.hit(t, c.up ? 15 : 11),
  },
  // ---- uncommon ----
  sunbloom: {
    name: "Sunbloom", cost: 1, type: "power", target: "none", rarity: "uncommon",
    icon: "bloom", hue: 48, text: "Gain 2 Strength.", upText: "Gain 3 Strength.",
    play: (c) => c.selfStatus("strength", c.up ? 3 : 2),
  },
  spore_cloud: {
    name: "Spore Cloud", cost: 2, type: "skill", target: "all", rarity: "uncommon",
    icon: "cloud", hue: 265, text: "Apply 3 Spore and 1 Weak to ALL enemies.", upText: "Apply 5 Spore and 2 Weak to ALL enemies.",
    play: (c) => { c.applyAll("spore", c.up ? 5 : 3); c.applyAll("weak", c.up ? 2 : 1); },
  },
  deep_roots: {
    name: "Deep Roots", cost: 2, type: "skill", target: "none", rarity: "uncommon",
    icon: "roots", hue: 95, text: "Gain 13 Block. Draw 1 card.", upText: "Gain 16 Block. Draw 2 cards.",
    play: (c) => { c.block(c.up ? 16 : 13); c.draw(c.up ? 2 : 1); },
  },
  harvest: {
    name: "Harvest", cost: 1, type: "attack", target: "enemy", rarity: "uncommon",
    icon: "scythe", hue: 42, text: "Deal damage equal to 3 + its Spore ×2.", upText: "Deal damage equal to 5 + its Spore ×2.",
    play: (c, t) => c.hit(t, (c.up ? 5 : 3) + (t.status.spore || 0) * 2),
  },
  moonbeam: {
    name: "Moonbeam", cost: 2, type: "attack", target: "enemy", rarity: "uncommon",
    icon: "moon", hue: 230, text: "Deal 15 damage.", upText: "Deal 20 damage.",
    play: (c, t) => c.hit(t, c.up ? 20 : 15),
  },
  regrowth: {
    name: "Regrowth", cost: 1, type: "power", target: "none", rarity: "uncommon",
    icon: "sprout", hue: 145, text: "At the start of your turn, heal 2 HP.", upText: "At the start of your turn, heal 3 HP.",
    play: (c) => c.selfStatus("regrowth", c.up ? 3 : 2),
  },
  glasshouse: {
    name: "Glasshouse", cost: 2, type: "power", target: "none", rarity: "uncommon",
    icon: "glass", hue: 190, text: "At the start of your turn, gain 4 Block.", upText: "At the start of your turn, gain 6 Block.",
    play: (c) => c.selfStatus("glasshouse", c.up ? 6 : 4),
  },
  double_bloom: {
    name: "Double Bloom", cost: 2, type: "attack", target: "enemy", rarity: "uncommon",
    icon: "twin", hue: 320, text: "Deal 7 damage twice.", upText: "Deal 9 damage twice.",
    play: (c, t) => { c.hit(t, c.up ? 9 : 7); c.hit(t, c.up ? 9 : 7); },
  },
  pollen_veil: {
    name: "Pollen Veil", cost: 1, type: "skill", target: "none", rarity: "uncommon",
    icon: "veil", hue: 300, text: "Gain 6 Block. Apply 1 Weak to ALL enemies.", upText: "Gain 9 Block. Apply 2 Weak to ALL enemies.",
    play: (c) => { c.block(c.up ? 9 : 6); c.applyAll("weak", c.up ? 2 : 1); },
  },
  // ---- rare ----
  eclipse_bloom: {
    name: "Eclipse Bloom", cost: 3, type: "attack", target: "all", rarity: "rare",
    icon: "eclipse", hue: 255, text: "Deal 11 damage to ALL enemies. Apply 2 Vulnerable to ALL.", upText: "Deal 14 damage to ALL enemies. Apply 3 Vulnerable to ALL.",
    play: (c) => { c.hitAll(c.up ? 14 : 11); c.applyAll("vulnerable", c.up ? 3 : 2); },
  },
  greenhouse_heart: {
    name: "Greenhouse Heart", cost: 2, type: "power", target: "none", rarity: "rare",
    icon: "heart", hue: 350, text: "Gain 2 Strength. Heal 6 HP.", upText: "Gain 3 Strength. Heal 9 HP.",
    play: (c) => { c.selfStatus("strength", c.up ? 3 : 2); c.heal(c.up ? 9 : 6); },
  },
  starfall_seeds: {
    name: "Starfall Seeds", cost: 2, type: "attack", target: "all", rarity: "rare",
    icon: "star", hue: 215, text: "Deal 4 damage to a random enemy 5 times.", upText: "Deal 5 damage to a random enemy 5 times.",
    play: (c) => { for (let i = 0; i < 5; i++) c.hitRandom(c.up ? 5 : 4); },
  },
  second_spring: {
    name: "Second Spring", cost: 0, type: "skill", target: "none", rarity: "rare",
    icon: "spring", hue: 175, text: "Draw 3 cards. Gain 1 Energy. Exhaust.", upText: "Draw 4 cards. Gain 1 Energy. Exhaust.", exhaust: true,
    play: (c) => { c.draw(c.up ? 4 : 3); c.energy(1); },
  },
  thorn_crown: {
    name: "Thorn Crown", cost: 2, type: "power", target: "none", rarity: "rare",
    icon: "crown", hue: 60, text: "Gain 5 Thorns and 1 Strength.", upText: "Gain 7 Thorns and 2 Strength.",
    play: (c) => { c.selfStatus("thorns", c.up ? 7 : 5); c.selfStatus("strength", c.up ? 2 : 1); },
  },
  ancient_oak: {
    name: "Ancient Oak", cost: 3, type: "attack", target: "enemy", rarity: "rare",
    icon: "oak", hue: 80, text: "Deal 24 damage. Gain 8 Block.", upText: "Deal 30 damage. Gain 10 Block.",
    play: (c, t) => { c.hit(t, c.up ? 30 : 24); c.block(c.up ? 10 : 8); },
  },
};

export const STARTER_DECK = [
  "seed_strike", "seed_strike", "seed_strike", "seed_strike",
  "thorn_guard", "thorn_guard", "thorn_guard", "thorn_guard",
  "vine_snare", "moonwater",
];

export const REWARD_POOL = Object.keys(CARD_DEFS).filter(
  (id) => CARD_DEFS[id].rarity !== "starter",
);

// Enemy moves: {kind: attack|attack2|defend|buff|debuff|charge, amount, label}
export const ENEMY_DEFS = {
  thorn_pup: {
    name: "Thorn Pup", hp: [26, 32], art: "pup", hue: 110,
    moves: [
      { kind: "attack", amount: 6, weight: 3 },
      { kind: "attack", amount: 8, weight: 2 },
      { kind: "defend", amount: 6, weight: 1 },
    ],
  },
  sporecap: {
    name: "Sporecap", hp: [32, 40], art: "cap", hue: 275,
    moves: [
      { kind: "attack", amount: 7, weight: 3 },
      { kind: "debuff", status: "weak", amount: 1, weight: 2 },
      { kind: "defend", amount: 8, weight: 1 },
    ],
  },
  glass_moth: {
    name: "Glass Moth", hp: [24, 30], art: "moth", hue: 200,
    moves: [
      { kind: "attack2", amount: 4, weight: 3 },
      { kind: "attack", amount: 9, weight: 2 },
      { kind: "buff", status: "strength", amount: 1, weight: 1 },
    ],
  },
  bramble_squire: {
    name: "Bramble Squire", hp: [40, 48], art: "squire", hue: 130,
    moves: [
      { kind: "attack", amount: 9, weight: 3 },
      { kind: "defend", amount: 10, weight: 2 },
      { kind: "attack", amount: 12, weight: 1 },
    ],
  },
  pale_heron: {
    name: "Pale Heron", hp: [36, 44], art: "heron", hue: 215,
    moves: [
      { kind: "attack", amount: 10, weight: 3 },
      { kind: "debuff", status: "vulnerable", amount: 1, weight: 2 },
      { kind: "attack2", amount: 5, weight: 2 },
    ],
  },
  sap_golem: {
    name: "Sap Golem", hp: [52, 62], art: "golem", hue: 35,
    moves: [
      { kind: "charge", amount: 0, weight: 2 },
      { kind: "attack", amount: 15, weight: 2, afterCharge: true },
      { kind: "defend", amount: 12, weight: 1 },
      { kind: "attack", amount: 8, weight: 2 },
    ],
  },
  gloom_widow: {
    name: "Gloom Widow", hp: [74, 84], art: "widow", hue: 285, elite: true,
    moves: [
      { kind: "attack2", amount: 6, weight: 3 },
      { kind: "debuff", status: "weak", amount: 2, weight: 2 },
      { kind: "attack", amount: 14, weight: 2 },
      { kind: "buff", status: "strength", amount: 2, weight: 1 },
    ],
  },
  bramble_knight: {
    name: "Knight of Brambles", hp: [84, 94], art: "knight", hue: 145, elite: true,
    moves: [
      { kind: "attack", amount: 13, weight: 3 },
      { kind: "defend", amount: 14, weight: 2 },
      { kind: "attack2", amount: 7, weight: 2 },
      { kind: "buff", status: "strength", amount: 2, weight: 1 },
    ],
  },
  hollow_gardener: {
    name: "The Hollow Gardener", hp: [148, 148], art: "gardener", hue: 262, boss: true,
    moves: [
      { kind: "attack", amount: 14, weight: 3 },
      { kind: "attack2", amount: 8, weight: 2 },
      { kind: "debuff", status: "weak", amount: 2, weight: 1 },
      { kind: "buff", status: "strength", amount: 2, weight: 1 },
      { kind: "defend", amount: 16, weight: 1 },
      { kind: "charge", amount: 0, weight: 1 },
      { kind: "attack", amount: 22, weight: 2, afterCharge: true },
    ],
  },
};

// Encounter tables by act row (0 = first fights).
export const ENCOUNTERS = {
  early: [["thorn_pup"], ["sporecap"], ["glass_moth"], ["thorn_pup", "glass_moth"]],
  mid: [["bramble_squire"], ["pale_heron"], ["sporecap", "thorn_pup"], ["sap_golem"], ["glass_moth", "glass_moth"]],
  late: [["sap_golem", "sporecap"], ["pale_heron", "bramble_squire"], ["bramble_squire", "glass_moth"], ["sap_golem"]],
  elite: [["gloom_widow"], ["bramble_knight"]],
  boss: [["hollow_gardener"]],
};

export const RELIC_DEFS = {
  moonpetal_charm: { name: "Moonpetal Charm", icon: "moon", text: "Draw 2 extra cards on turn 1 of each combat." },
  iron_trowel: { name: "Iron Trowel", icon: "trowel", text: "Start each combat with 1 Strength." },
  glass_vial: { name: "Glass Vial", icon: "vial", text: "Heal 4 HP after each combat." },
  seed_pouch: { name: "Seed Pouch", icon: "pouch", text: "Start each combat with 7 Block." },
  thorn_brooch: { name: "Thorn Brooch", icon: "thorns", text: "Start each combat with 2 Thorns." },
  golden_can: { name: "Golden Watering Can", icon: "can", text: "Gain 40% more gold from combats." },
  pollen_bell: { name: "Pollen Bell", icon: "bell", text: "Enemies start each combat with 1 Weak." },
  root_boots: { name: "Root Boots", icon: "boots", text: "Gain 12 Max HP. Heal 12 HP." },
  sunstone: { name: "Sunstone", icon: "sun", text: "Resting heals 15 extra HP." },
  old_almanac: { name: "Old Almanac", icon: "book", text: "Card rewards offer 4 choices instead of 3." },
};

export const EVENTS = [
  {
    id: "moonwell", title: "The Moonwell",
    body: "A still pool mirrors a moon that is not in the sky. Something glints at the bottom.",
    choices: [
      { label: "Drink deep", detail: "Heal 18 HP", effect: "heal18" },
      { label: "Reach for the glint", detail: "Lose 6 HP, gain a relic", effect: "hurtRelic" },
      { label: "Walk on", detail: "Nothing happens", effect: "nothing" },
    ],
  },
  {
    id: "pruning", title: "The Pruning Shrine",
    body: "Silver shears rest on a mossy altar. The vines here grow toward whatever you cut away.",
    choices: [
      { label: "Cut away a card", detail: "Remove a card from your deck", effect: "removeCard" },
      { label: "Sharpen a card", detail: "Upgrade a card", effect: "upgradeCard" },
      { label: "Leave the shears", detail: "Gain 45 gold", effect: "gold45" },
    ],
  },
  {
    id: "seedling", title: "A Hungry Seedling",
    body: "A seedling with too many teeth snaps at your pack. It looks, somehow, apologetic.",
    choices: [
      { label: "Feed it gold", detail: "Pay 40 gold, gain a rare card", effect: "payRare" },
      { label: "Feed it a card", detail: "Lose a random card, heal 12 HP", effect: "loseCardHeal" },
      { label: "Shoo it away", detail: "Nothing happens", effect: "nothing" },
    ],
  },
  {
    id: "glass_orchard", title: "The Glass Orchard",
    body: "Fruit of blown glass hangs heavy. Each one rings faintly with a different season.",
    choices: [
      { label: "Eat the spring fruit", detail: "Gain 8 Max HP", effect: "maxHp8" },
      { label: "Eat the autumn fruit", detail: "Gain 70 gold", effect: "gold70" },
      { label: "Eat the winter fruit", detail: "Lose 8 HP, upgrade 2 random cards", effect: "hurtUpgrade2" },
    ],
  },
];

export const STATUS_INFO = {
  strength: { label: "Strength", text: "Attacks deal +N damage." },
  weak: { label: "Weak", text: "Attacks deal 25% less damage." },
  vulnerable: { label: "Vulnerable", text: "Takes 50% more attack damage." },
  spore: { label: "Spore", text: "Loses N HP at the start of its turn, then Spore drops by 1." },
  thorns: { label: "Thorns", text: "Attackers take N damage." },
  regrowth: { label: "Regrowth", text: "Heals N HP at the start of your turn." },
  glasshouse: { label: "Glasshouse", text: "Gains N Block at the start of your turn." },
};
