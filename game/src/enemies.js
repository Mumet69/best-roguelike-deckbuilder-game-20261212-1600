// enemies.js — the drowned choir: every creature in the flooded tower,
// its health, its art kind, and the moves its intent badge can announce.
// Intent kinds: attack, defend, buff, hex (debuff the player), summon, drain.

export const ENEMY_LIBRARY = {
  "hollow-acolyte": {
    name: "Hollow Acolyte", hp: 34, art: "acolyte", tier: 1,
    moves: [
      { kind: "attack", amt: 7, weight: 5, label: "Censer Swing" },
      { kind: "hex", status: "weak", amt: 1, weight: 2, label: "Muffled Verse" },
      { kind: "defend", amt: 8, weight: 2, label: "Sunken Prayer" },
    ],
  },
  "lantern-eel": {
    name: "Lantern Eel", hp: 28, art: "eel", tier: 1,
    moves: [
      { kind: "attack", amt: 5, hits: 2, weight: 4, label: "Twin Bite" },
      { kind: "attack", amt: 10, weight: 3, label: "Lunge" },
      { kind: "buff", amt: 2, weight: 1, label: "Glow Brighter" },
    ],
  },
  "bell-crab": {
    name: "Bell Crab", hp: 46, art: "crab", tier: 1,
    moves: [
      { kind: "attack", amt: 9, weight: 4, label: "Claw Toll" },
      { kind: "defend", amt: 12, weight: 3, label: "Shell Chime" },
      { kind: "attack", amt: 13, weight: 2, label: "Crushing Peal" },
    ],
  },
  "choir-wraith": {
    name: "Choir Wraith", hp: 40, art: "wraith", tier: 2,
    moves: [
      { kind: "attack", amt: 11, weight: 4, label: "Drowning Aria" },
      { kind: "hex", status: "vuln", amt: 2, weight: 2, label: "Open Throat" },
      { kind: "drain", amt: 8, weight: 2, label: "Drink the Note" },
    ],
  },
  "salt-statue": {
    name: "Salt Statue", hp: 62, art: "statue", tier: 2,
    moves: [
      { kind: "attack", amt: 14, weight: 3, label: "Stone Hymn" },
      { kind: "defend", amt: 16, weight: 2, label: "Crust Over" },
      { kind: "buff", amt: 3, weight: 1, label: "Remember Rage" },
    ],
  },
  "tide-squid": {
    name: "Tide Squid", hp: 52, art: "squid", tier: 2,
    moves: [
      { kind: "attack", amt: 6, hits: 3, weight: 3, label: "Ink Barrage" },
      { kind: "hex", status: "weak", amt: 2, weight: 2, label: "Black Water" },
      { kind: "attack", amt: 16, weight: 2, label: "Tentacle Slam" },
    ],
  },
  "drowned-conductor": {
    name: "Drowned Conductor", hp: 78, art: "conductor", tier: 3, elite: true,
    moves: [
      { kind: "attack", amt: 13, weight: 3, label: "Downbeat" },
      { kind: "summon", summon: "hollow-acolyte", weight: 2, label: "Raise the Choir" },
      { kind: "buff", amt: 2, all: true, weight: 2, label: "Crescendo" },
      { kind: "attack", amt: 7, hits: 2, weight: 3, label: "Staccato" },
    ],
  },
  "brass-leviathan": {
    name: "Brass Leviathan", hp: 96, art: "leviathan", tier: 3, elite: true,
    moves: [
      { kind: "attack", amt: 18, weight: 3, label: "Hull Breach" },
      { kind: "defend", amt: 18, weight: 2, label: "Brass Plating" },
      { kind: "hex", status: "vuln", amt: 2, weight: 2, label: "Pressure Scream" },
    ],
  },
  "the-ninth-bell": {
    name: "The Ninth Bell", hp: 185, art: "ninthbell", tier: 4, boss: true,
    moves: [
      { kind: "attack", amt: 16, weight: 3, label: "First Toll" },
      { kind: "attack", amt: 8, hits: 3, weight: 2, label: "Triple Peal" },
      { kind: "summon", summon: "choir-wraith", weight: 2, label: "Call the Drowned" },
      { kind: "defend", amt: 20, weight: 1, label: "Iron Silence" },
      { kind: "hex", status: "weak", amt: 2, weight: 1, label: "Deafening" },
    ],
    enrageMove: { kind: "attack", amt: 26, weight: 3, label: "The Final Toll" },
  },
};

export const ENCOUNTERS = {
  early: [
    ["hollow-acolyte", "lantern-eel"],
    ["bell-crab"],
    ["lantern-eel", "lantern-eel"],
    ["hollow-acolyte", "hollow-acolyte"],
  ],
  mid: [
    ["choir-wraith", "lantern-eel"],
    ["salt-statue"],
    ["tide-squid", "hollow-acolyte"],
    ["choir-wraith", "choir-wraith"],
    ["bell-crab", "lantern-eel"],
  ],
  late: [
    ["salt-statue", "choir-wraith"],
    ["tide-squid", "tide-squid"],
    ["choir-wraith", "bell-crab", "lantern-eel"],
    ["salt-statue", "tide-squid"],
  ],
  elite: [["drowned-conductor"], ["brass-leviathan"]],
  boss: [["the-ninth-bell"]],
};

export function encounterForNode(rng, nodeType, column, totalColumns) {
  if (nodeType === "boss") return ENCOUNTERS.boss[0].slice();
  if (nodeType === "elite") return rng.pick(ENCOUNTERS.elite).slice();
  const depth = column / Math.max(1, totalColumns - 1);
  const band = depth < 0.34 ? ENCOUNTERS.early : depth < 0.72 ? ENCOUNTERS.mid : ENCOUNTERS.late;
  return rng.pick(band).slice();
}

let nextEnemyUid = 1;
export function makeEnemy(defId, rng, floorScale) {
  const def = ENEMY_LIBRARY[defId];
  const hp = Math.round(def.hp * (floorScale || 1)) + rng.int(-2, 3);
  return {
    uid: nextEnemyUid++,
    defId,
    name: def.name,
    art: def.art,
    hp,
    maxHp: hp,
    block: 0,
    brine: 0,
    vuln: 0,
    weak: 0,
    strength: 0,
    intent: null,
    lastMoveKind: null,
    repeatCount: 0,
    enraged: false,
    flash: 0,
  };
}

// Pick the next announced move. The same kind never repeats three times,
// and the boss swaps in its enrage move once below half health.
export function rollIntent(enemy, rng, enemyCount) {
  const def = ENEMY_LIBRARY[enemy.defId];
  let moves = def.moves.slice();
  if (def.boss && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    moves = moves.concat([def.enrageMove]);
  }
  if (enemyCount >= 3) moves = moves.filter((m) => m.kind !== "summon");
  if (enemy.repeatCount >= 2) {
    const filtered = moves.filter((m) => m.kind !== enemy.lastMoveKind);
    if (filtered.length) moves = filtered;
  }
  const move = rng.weighted(moves.map((m) => [m, m.weight]));
  if (move.kind === enemy.lastMoveKind) enemy.repeatCount += 1;
  else { enemy.lastMoveKind = move.kind; enemy.repeatCount = 1; }
  enemy.intent = { ...move };
  return enemy.intent;
}

export function intentBadgeText(enemy) {
  const it = enemy.intent;
  if (!it) return { icon: "?", text: "..." };
  const str = enemy.strength || 0;
  switch (it.kind) {
    case "attack": {
      const per = Math.max(0, it.amt + str);
      return { icon: "⚔", text: it.hits ? per + "×" + it.hits : String(per), danger: per * (it.hits || 1) >= 14 };
    }
    case "defend": return { icon: "🛡", text: "+" + it.amt, danger: false };
    case "buff": return { icon: "▲", text: "+" + it.amt + " Res", danger: false };
    case "hex": return { icon: "✦", text: (it.status === "weak" ? "Weak " : "Vuln ") + it.amt, danger: false };
    case "summon": return { icon: "♟", text: "Summon", danger: false };
    case "drain": return { icon: "♥", text: "Drain " + (it.amt + str), danger: false };
    default: return { icon: "?", text: it.kind, danger: false };
  }
}
