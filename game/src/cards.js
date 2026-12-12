// cards.js — every card, relic and potion in The Ninth Tide.
// Cards are data: an fx bag of numbers the combat engine interprets, so
// card text is generated from the same numbers that resolve in play.

export const CARD_LIBRARY = [
  // --- starter cards -------------------------------------------------------
  { id: "toll-strike", name: "Toll Strike", cost: 1, type: "attack", rarity: "starter", target: "enemy", icon: "bell", fx: { dmg: 6 }, up: { dmg: 9 } },
  { id: "foam-guard", name: "Foam Guard", cost: 1, type: "skill", rarity: "starter", target: "self", icon: "wave", fx: { block: 5 }, up: { block: 8 } },
  { id: "deep-breath", name: "Deep Breath", cost: 1, type: "skill", rarity: "starter", target: "self", icon: "breath", fx: { draw: 2 }, up: { draw: 3 } },
  { id: "bell-tap", name: "Bell Tap", cost: 0, type: "attack", rarity: "starter", target: "enemy", icon: "tap", fx: { dmg: 3, draw: 1 }, up: { dmg: 5 } },

  // --- attacks -------------------------------------------------------------
  { id: "riptide-slash", name: "Riptide Slash", cost: 1, type: "attack", rarity: "common", target: "enemy", icon: "slash", fx: { dmg: 7, vuln: 1 }, up: { dmg: 10, vuln: 2 } },
  { id: "brine-dart", name: "Brine Dart", cost: 0, type: "attack", rarity: "common", target: "enemy", icon: "dart", fx: { dmg: 3, brine: 2 }, up: { dmg: 4, brine: 3 } },
  { id: "gull-dive", name: "Gull Dive", cost: 0, type: "attack", rarity: "common", target: "enemy", icon: "gull", fx: { dmg: 4 }, up: { dmg: 7 } },
  { id: "double-chime", name: "Double Chime", cost: 1, type: "attack", rarity: "common", target: "enemy", icon: "chime", fx: { dmg: 4, hits: 2 }, up: { dmg: 6 } },
  { id: "choir-breaker", name: "Choir Breaker", cost: 1, type: "attack", rarity: "common", target: "enemy", icon: "break", fx: { dmg: 7, weak: 1 }, up: { dmg: 10, weak: 2 } },
  { id: "salt-lance", name: "Salt Lance", cost: 1, type: "attack", rarity: "uncommon", target: "enemy", icon: "lance", fx: { dmg: 8, bonusBrine: 6 }, up: { dmg: 11, bonusBrine: 8 } },
  { id: "undertow", name: "Undertow", cost: 2, type: "attack", rarity: "uncommon", target: "enemy", icon: "undertow", fx: { dmg: 15, draw: 1 }, up: { dmg: 19 } },
  { id: "wavebreaker", name: "Wavebreaker", cost: 2, type: "attack", rarity: "uncommon", target: "all", icon: "wave", fx: { dmg: 10, all: true }, up: { dmg: 14 } },
  { id: "foam-fist", name: "Foam Fist", cost: 1, type: "attack", rarity: "uncommon", target: "enemy", icon: "fist", fx: { blockDmg: 1 }, up: { blockDmg: 1, dmg: 4 } },
  { id: "echo-strike", name: "Echo Strike", cost: 1, type: "attack", rarity: "uncommon", target: "enemy", icon: "echo", fx: { dmg: 5, perExhaust: 3 }, up: { dmg: 8, perExhaust: 4 } },
  { id: "drowning-note", name: "Drowning Note", cost: 2, type: "attack", rarity: "rare", target: "enemy", icon: "note", fx: { dmg: 17, brine: 4, exhaust: true }, up: { dmg: 23, brine: 6 } },
  { id: "ninth-toll", name: "The Ninth Toll", cost: 3, type: "attack", rarity: "rare", target: "all", icon: "bell", fx: { dmg: 15, all: true, vulnAll: 2 }, up: { dmg: 20, vulnAll: 3 } },
  { id: "harpoon-psalm", name: "Harpoon Psalm", cost: 2, type: "attack", rarity: "rare", target: "enemy", icon: "harpoon", fx: { dmg: 12, hits: 2 }, up: { dmg: 15 } },

  // --- skills --------------------------------------------------------------
  { id: "salt-ward", name: "Salt Ward", cost: 1, type: "skill", rarity: "common", target: "self", icon: "ward", fx: { block: 8, retain: true }, up: { block: 12 } },
  { id: "tide-turn", name: "Tide Turn", cost: 0, type: "skill", rarity: "common", target: "self", icon: "tide", fx: { energy: 1, exhaust: true }, up: { energy: 2 } },
  { id: "brine-mist", name: "Brine Mist", cost: 1, type: "skill", rarity: "common", target: "all", icon: "mist", fx: { brineAll: 3 }, up: { brineAll: 5 } },
  { id: "hush", name: "Hush", cost: 1, type: "skill", rarity: "common", target: "all", icon: "hush", fx: { weakAll: 2 }, up: { weakAll: 3 } },
  { id: "sift-wreck", name: "Sift the Wreck", cost: 0, type: "skill", rarity: "common", target: "self", icon: "sift", fx: { discardDraw: 2 }, up: { discardDraw: 3 } },
  { id: "anchor-stance", name: "Anchor Stance", cost: 2, type: "skill", rarity: "uncommon", target: "self", icon: "anchor", fx: { block: 15 }, up: { block: 20 } },
  { id: "foam-veil", name: "Foam Veil", cost: 1, type: "skill", rarity: "uncommon", target: "self", icon: "veil", fx: { block: 6, tempo: 1 }, up: { block: 9, tempo: 2 } },
  { id: "tuning-fork", name: "Tuning Fork", cost: 1, type: "skill", rarity: "uncommon", target: "self", icon: "fork", fx: { res: 2, exhaust: true }, up: { res: 3 } },
  { id: "second-wind", name: "Second Wind", cost: 1, type: "skill", rarity: "uncommon", target: "self", icon: "wind", fx: { heal: 5, block: 5, exhaust: true }, up: { heal: 8, block: 8 } },
  { id: "bell-rope", name: "Bell Rope", cost: 0, type: "skill", rarity: "uncommon", target: "self", icon: "rope", fx: { draw: 1, ethereal: true }, up: { draw: 2 } },
  { id: "golden-current", name: "Golden Current", cost: 1, type: "skill", rarity: "rare", target: "self", icon: "current", fx: { energy: 2, draw: 2, exhaust: true }, up: { energy: 3 } },
  { id: "drowned-prayer", name: "Drowned Prayer", cost: 2, type: "skill", rarity: "rare", target: "self", icon: "prayer", fx: { block: 12, draw: 2, heal: 4 }, up: { block: 16, draw: 3, heal: 6 } },

  // --- powers --------------------------------------------------------------
  { id: "tidewall-hymn", name: "Tidewall Hymn", cost: 2, type: "power", rarity: "uncommon", target: "self", icon: "hymn", fx: { power: "tidewall", powerAmt: 4 }, up: { powerAmt: 6 } },
  { id: "saltbrand", name: "Saltbrand", cost: 1, type: "power", rarity: "uncommon", target: "self", icon: "brand", fx: { power: "saltbrand", powerAmt: 1 }, up: { powerAmt: 2 } },
  { id: "echo-chamber", name: "Echo Chamber", cost: 1, type: "power", rarity: "uncommon", target: "self", icon: "echo", fx: { power: "echochamber", powerAmt: 1 }, up: { cost: 0 } },
  { id: "foam-heart", name: "Foam Heart", cost: 1, type: "power", rarity: "common", target: "self", icon: "heart", fx: { power: "foamheart", powerAmt: 2 }, up: { powerAmt: 3 } },
  { id: "deep-resonance", name: "Deep Resonance", cost: 2, type: "power", rarity: "rare", target: "self", icon: "deep", fx: { power: "deepres", powerAmt: 1, res: 1 }, up: { powerAmt: 2, res: 2 } },
  { id: "choir-of-nine", name: "Choir of Nine", cost: 3, type: "power", rarity: "rare", target: "self", icon: "choir", fx: { power: "choirnine", powerAmt: 1 }, up: { cost: 2 } },
];

export const CARD_BY_ID = Object.fromEntries(CARD_LIBRARY.map((c) => [c.id, c]));

export function starterDeckIds() {
  return [
    "toll-strike", "toll-strike", "toll-strike", "toll-strike",
    "foam-guard", "foam-guard", "foam-guard", "foam-guard",
    "deep-breath", "bell-tap",
  ];
}

let nextCardUid = 1;
export function makeCardInstance(defId, upgraded) {
  return { uid: nextCardUid++, defId, up: !!upgraded };
}

export function cardDef(instance) {
  return CARD_BY_ID[instance.defId];
}

export function cardFx(instance) {
  const def = cardDef(instance);
  if (!instance.up || !def.up) return { ...def.fx, cost: def.cost };
  const fx = { ...def.fx, ...def.up };
  if (fx.cost === undefined) fx.cost = def.cost;
  return fx;
}

export function cardDisplayName(instance) {
  const def = cardDef(instance);
  return def.name + (instance.up ? "+" : "");
}

// Card text is built from the fx numbers so it can never lie about play.
export function describeCard(instance) {
  const def = cardDef(instance);
  const fx = cardFx(instance);
  const lines = [];
  if (fx.dmg) {
    let s = "Deal " + fx.dmg + " damage";
    if (fx.hits) s += " " + fx.hits + " times";
    if (fx.all) s += " to ALL enemies";
    lines.push(s + ".");
  }
  if (fx.blockDmg) lines.push("Deal damage equal to your Block" + (fx.dmg ? " +" + fx.dmg : "") + ".");
  if (fx.perExhaust) lines.push("+" + fx.perExhaust + " damage per card in your Exhaust pile.");
  if (fx.bonusBrine) lines.push("+" + fx.bonusBrine + " damage if the target has Brine.");
  if (fx.block) lines.push("Gain " + fx.block + " Block.");
  if (fx.brine) lines.push("Apply " + fx.brine + " Brine.");
  if (fx.brineAll) lines.push("Apply " + fx.brineAll + " Brine to ALL enemies.");
  if (fx.vuln) lines.push("Apply " + fx.vuln + " Vulnerable.");
  if (fx.vulnAll) lines.push("Apply " + fx.vulnAll + " Vulnerable to ALL enemies.");
  if (fx.weak) lines.push("Apply " + fx.weak + " Weak.");
  if (fx.weakAll) lines.push("Apply " + fx.weakAll + " Weak to ALL enemies.");
  if (fx.res) lines.push("Gain " + fx.res + " Resonance.");
  if (fx.tempo) lines.push("Gain " + fx.tempo + " Tempo.");
  if (fx.energy) lines.push("Gain " + fx.energy + " Energy.");
  if (fx.draw) lines.push("Draw " + fx.draw + (fx.draw === 1 ? " card." : " cards."));
  if (fx.discardDraw) lines.push("Discard 1 card, draw " + fx.discardDraw + ".");
  if (fx.heal) lines.push("Heal " + fx.heal + " HP.");
  if (fx.power) lines.push(POWER_TEXT[fx.power](fx.powerAmt));
  const keywords = [];
  if (fx.retain) keywords.push("Retain");
  if (fx.ethereal) keywords.push("Ethereal");
  if (fx.exhaust || def.type === "power") keywords.push("Exhaust");
  return { lines, keywords };
}

export const POWER_TEXT = {
  tidewall: (n) => "At the start of your turn, gain " + n + " Block.",
  saltbrand: (n) => "Your attacks apply " + n + " Brine.",
  echochamber: () => "Whenever you Exhaust a card, draw 1 card.",
  foamheart: (n) => "At the start of your turn, heal " + n + " HP.",
  deepres: (n) => "At the start of your turn, gain " + n + " Resonance.",
  choirnine: (n) => "Gain " + n + " extra Energy each turn.",
};

export const RELIC_LIBRARY = [
  { id: "brass-heart", name: "Brass Heart", icon: "heart", text: "Raise max HP by 12 and heal 12." },
  { id: "tide-pearl", name: "Tide Pearl", icon: "pearl", text: "+1 Energy on the first turn of combat." },
  { id: "salt-lens", name: "Salt Lens", icon: "lens", text: "Draw 2 extra cards on turn 1." },
  { id: "coral-charm", name: "Coral Charm", icon: "coral", text: "Heal 3 HP after every combat." },
  { id: "drowned-key", name: "Drowned Key", icon: "key", text: "Shop prices are 25% lower." },
  { id: "foam-boots", name: "Foam Boots", icon: "boot", text: "Start each combat with 7 Block." },
  { id: "bell-clapper", name: "Bell Clapper", icon: "bell", text: "Start each combat with 1 Resonance." },
  { id: "brine-vial", name: "Brine Vial", icon: "vial", text: "Enemies start combat with 3 Brine." },
  { id: "anchor-chain", name: "Anchor Chain", icon: "anchor", text: "Keep half your Block between turns." },
  { id: "choir-mask", name: "Choir Mask", icon: "mask", text: "Elites and the boss drop 40 extra gold." },
  { id: "gull-feather", name: "Gull Feather", icon: "feather", text: "Potions are twice as strong." },
  { id: "ninth-bell-shard", name: "Ninth Bell Shard", icon: "shard", text: "Every 3rd card you play refunds 1 Energy." },
];

export const RELIC_BY_ID = Object.fromEntries(RELIC_LIBRARY.map((r) => [r.id, r]));

export const POTION_LIBRARY = [
  { id: "foam-tonic", name: "Foam Tonic", icon: "tonic", text: "Heal 18 HP.", fx: { heal: 18 } },
  { id: "storm-draught", name: "Storm Draught", icon: "storm", text: "Gain 2 Energy.", fx: { energy: 2 } },
  { id: "shell-elixir", name: "Shell Elixir", icon: "shell", text: "Gain 14 Block.", fx: { block: 14 } },
  { id: "brine-bomb", name: "Brine Bomb", icon: "bomb", text: "Deal 12 damage to ALL enemies.", fx: { dmgAll: 12 } },
  { id: "choir-wine", name: "Choir Wine", icon: "wine", text: "Draw 3 cards.", fx: { draw: 3 } },
  { id: "resonance-oil", name: "Resonance Oil", icon: "oil", text: "Gain 2 Resonance.", fx: { res: 2 } },
];

export const POTION_BY_ID = Object.fromEntries(POTION_LIBRARY.map((p) => [p.id, p]));

export function draftableCardIds() {
  return CARD_LIBRARY.filter((c) => c.rarity !== "starter").map((c) => c.id);
}

export function rollDraftChoices(rng, count, elite) {
  const pool = draftableCardIds();
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const roll = rng.next();
    const rarity = elite
      ? roll < 0.35 ? "rare" : roll < 0.75 ? "uncommon" : "common"
      : roll < 0.1 ? "rare" : roll < 0.42 ? "uncommon" : "common";
    const ofRarity = pool.filter((id) => CARD_BY_ID[id].rarity === rarity && !chosen.includes(id));
    if (!ofRarity.length) continue;
    chosen.push(rng.pick(ofRarity));
  }
  return chosen;
}
