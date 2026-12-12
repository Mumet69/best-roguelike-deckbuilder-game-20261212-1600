// combat.js — the arithmetic of a fight: damage, block, statuses.
// Pure functions over plain objects; main.js owns turn flow and rendering.
// Statuses: Brine (poison that ticks through block), Vulnerable (+50%
// damage taken), Weak (-25% damage dealt), Resonance (+damage per hit),
// Tempo (+block per card).

export function modifiedAttackDamage(base, attacker, target) {
  let dmg = base + (attacker.resonance || attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target && target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// Deal raw damage to a combatant ({hp, block}); returns what got through.
export function dealDamage(target, rawAmount, ignoreBlock) {
  let amount = Math.max(0, Math.floor(rawAmount));
  let blocked = 0;
  if (!ignoreBlock && target.block > 0) {
    blocked = Math.min(target.block, amount);
    target.block -= blocked;
    amount -= blocked;
  }
  target.hp = Math.max(0, target.hp - amount);
  return { through: amount, blocked, killed: target.hp <= 0 };
}

export function gainBlock(combatant, amount, tempo) {
  const total = Math.max(0, amount + (tempo || 0));
  combatant.block = (combatant.block || 0) + total;
  return total;
}

export function applyStatus(target, status, amount) {
  if (!amount) return;
  target[status] = (target[status] || 0) + amount;
}

// Brine ticks at the start of the afflicted side's turn and burns
// straight through Block; the stack then shrinks by one.
export function tickBrine(combatant) {
  if (!(combatant.brine > 0) || combatant.hp <= 0) return null;
  const result = dealDamage(combatant, combatant.brine, true);
  combatant.brine = Math.max(0, combatant.brine - 1);
  return { type: "brine", amount: result.through, killed: result.killed };
}

// Timed statuses count down at the END of the afflicted side's turn, so
// Weak 1 still blunts the attack it was played against, and Vulnerable 1
// boosts every hit for the rest of the turn it was applied.
export function decayTimedStatuses(combatant) {
  if (combatant.vuln > 0) combatant.vuln -= 1;
  if (combatant.weak > 0) combatant.weak -= 1;
}

export function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

export function totalIncomingDamage(combat) {
  let total = 0;
  for (const enemy of livingEnemies(combat)) {
    const it = enemy.intent;
    if (!it) continue;
    if (it.kind === "attack" || it.kind === "drain") {
      total += modifiedAttackDamage(it.amt, enemy, null) * (it.hits || 1);
    }
  }
  return total;
}

export function statusChips(combatant) {
  const chips = [];
  if (combatant.brine > 0) chips.push({ icon: "🧂", label: "Brine " + combatant.brine, cls: "brine" });
  if (combatant.vuln > 0) chips.push({ icon: "◎", label: "Vuln " + combatant.vuln, cls: "vuln" });
  if (combatant.weak > 0) chips.push({ icon: "↓", label: "Weak " + combatant.weak, cls: "weak" });
  const res = combatant.resonance || combatant.strength || 0;
  if (res) chips.push({ icon: "🔔", label: "Res " + res, cls: "res" });
  if (combatant.tempo) chips.push({ icon: "≋", label: "Tempo " + combatant.tempo, cls: "tempo" });
  return chips;
}
