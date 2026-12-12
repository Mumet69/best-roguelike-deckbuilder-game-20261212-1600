// main.js — game state and turn flow for The Ninth Tide.
// Owns the run: map navigation, combat turns, card resolution, rewards,
// shop, rest, events, potions, keyboard/mouse input, and the staged
// ?scene= states used for screenshots. Rendering lives in render.js.

import { createRng, randomSeedText } from "./rng.js";
import {
  CARD_BY_ID, RELIC_LIBRARY, POTION_LIBRARY, starterDeckIds,
  makeCardInstance, cardDef, cardFx, rollDraftChoices, draftableCardIds,
} from "./cards.js";
import { ENEMY_LIBRARY, encounterForNode, makeEnemy, rollIntent } from "./enemies.js";
import { generateDescentMap, findMapNode, NODE_TYPES } from "./map.js";
import { modifiedAttackDamage, dealDamage, gainBlock, tickBrine, decayTimedStatuses, livingEnemies } from "./combat.js";
import { pickEvent } from "./events.js";
import { renderApp, enemySlotLeft } from "./render.js";
import {
  setMuted, playBell, playCardSound, playHitSound, playBlockSound,
  playHealSound, playGoldSound, playTurnSound, playVictorySound, playDefeatSound,
} from "./audio.js";

const stageEl = document.getElementById("stage");
let state = null;
let floaterQueue = [];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// --- run setup -------------------------------------------------------------
function freshStats() {
  return { floors: 0, damageDealt: 0, kills: 0, cardsPlayed: 0, turns: 0 };
}

function newRun(seedText) {
  const rng = createRng(seedText);
  return {
    screen: "title",
    seedText,
    rng,
    hp: 72,
    maxHp: 72,
    gold: 60,
    deck: starterDeckIds().map((id) => makeCardInstance(id)),
    relics: [],
    potions: ["foam-tonic", null],
    map: generateDescentMap(rng),
    currentNodeId: null,
    floorLabel: "The surface",
    combat: null,
    reward: null,
    shop: null,
    event: null,
    restMode: null,
    message: "",
    stats: freshStats(),
    seenEvents: [],
    viewingPile: null,
    helpOpen: false,
    muted: false,
    shake: false,
  };
}

function hasRelic(id) {
  return state.relics.includes(id);
}

function gainRelic(id) {
  if (!id || hasRelic(id)) return null;
  state.relics.push(id);
  if (id === "brass-heart") {
    state.maxHp += 12;
    healPlayer(12);
  }
  return id;
}

function randomUnownedRelic() {
  const pool = RELIC_LIBRARY.filter((r) => !hasRelic(r.id));
  return pool.length ? state.rng.pick(pool).id : null;
}

function healPlayer(amount) {
  const before = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + amount);
  return state.hp - before;
}

function addPotion(id) {
  const slot = state.potions.indexOf(null);
  if (slot === -1) return false;
  state.potions[slot] = id;
  return true;
}

// --- rendering & floaters --------------------------------------------------
function render() {
  stageEl.innerHTML = renderApp(state);
  const layer = document.getElementById("floater-layer");
  if (layer && floaterQueue.length) {
    for (const f of floaterQueue) {
      const el = document.createElement("div");
      el.className = "floater " + (f.cls || "");
      el.textContent = f.text;
      el.style.left = f.x + "px";
      el.style.top = f.y + "px";
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1100);
    }
    floaterQueue = [];
  }
}

function floater(x, y, text, cls) {
  floaterQueue.push({ x, y, text, cls });
}

function playerFloater(text, cls) {
  floater(202, 296, text, cls);
}

function enemyFloater(enemy, text, cls) {
  if (!state.combat) return;
  const index = state.combat.enemies.indexOf(enemy);
  floater(enemySlotLeft(index, state.combat.enemies.length), 262, text, cls);
}

function fitStageToWindow() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stageEl.style.transform = "scale(" + scale + ")";
}

// --- map navigation --------------------------------------------------------
function goToMap(message) {
  state.screen = "map";
  state.combat = null;
  state.reward = null;
  state.shop = null;
  state.event = null;
  state.restMode = null;
  const current = state.currentNodeId != null ? findMapNode(state.map, state.currentNodeId) : null;
  state.floorLabel = current
    ? "Depth " + (current.col + 1) + " of " + state.map.totalColumns
    : "The surface";
  state.message = message || "";
  render();
}

function chooseNode(nodeId) {
  const node = findMapNode(state.map, nodeId);
  if (!node || node.visited) return;
  node.visited = true;
  state.currentNodeId = node.id;
  state.stats.floors += 1;
  state.floorLabel = "Depth " + (node.col + 1) + " of " + state.map.totalColumns + " · " + NODE_TYPES[node.type].label;
  playBell(330 + node.col * 40);
  switch (node.type) {
    case "battle": case "elite": case "boss":
      startCombat(node);
      break;
    case "rest":
      state.screen = "rest";
      state.restMode = null;
      state.message = "";
      render();
      break;
    case "shop":
      openShop();
      break;
    case "event": {
      const event = pickEvent(state.rng, state.seenEvents);
      state.seenEvents.push(event.id);
      state.event = event;
      state.screen = "event";
      render();
      break;
    }
    case "treasure":
      openTreasure();
      break;
    default:
      goToMap();
  }
}

function openTreasure() {
  const gold = state.rng.int(60, 95);
  state.event = {
    id: "treasure",
    glyph: "◆",
    title: "A Drowned Strongbox",
    text: "The lock gave up years ago. Inside, wrapped in oilcloth against the wet: salvage from a keeper who almost made it.",
    choices: [
      { label: "Take the relic and gold", detail: "Gain a random relic and " + gold + " gold.", effect: { relic: true, gold } },
      { label: "Take gold and supplies", detail: "Gain " + (gold + 40) + " gold and a potion.", effect: { gold: gold + 40, potion: true } },
    ],
  };
  state.screen = "event";
  render();
}

// --- combat setup ----------------------------------------------------------
function startCombat(node, forcedEnemyIds) {
  const rng = state.rng;
  const enemyIds = forcedEnemyIds || encounterForNode(rng, node.type, node.col, state.map.totalColumns);
  const scale = 1 + node.col * 0.045;
  const enemies = enemyIds.map((id) => makeEnemy(id, rng, ENEMY_LIBRARY[id].boss ? 1 : scale));
  for (const enemy of enemies) {
    if (hasRelic("brine-vial")) enemy.brine += 3;
    rollIntent(enemy, rng, enemies.length);
  }
  state.combat = {
    nodeType: node.type,
    nodeCol: node.col,
    title: node.type === "boss" ? "The Ninth Bell" : node.type === "elite" ? "Elite battle" : "Battle",
    enemies,
    hand: [],
    drawPile: rng.shuffle(state.deck.slice()),
    discardPile: [],
    exhaustPile: [],
    energy: 3,
    maxEnergy: 3,
    block: hasRelic("foam-boots") ? 7 : 0,
    resonance: hasRelic("bell-clapper") ? 1 : 0,
    tempo: 0,
    brine: 0,
    vuln: 0,
    weak: 0,
    turn: 0,
    powers: {},
    pendingUid: null,
    selectedUid: enemies.length ? enemies[0].uid : null,
    cardsPlayedThisCombat: 0,
    busy: false,
  };
  state.screen = "combat";
  state.message = node.type === "boss"
    ? "The Ninth Bell wakes. Ring it — or join the choir."
    : "Read their intents, keeper. Then ring.";
  beginPlayerTurn(true);
}

function drawCards(count) {
  const combat = state.combat;
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = state.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(firstTurn) {
  const combat = state.combat;
  combat.turn += 1;
  state.stats.turns += 1;
  // Block fades at the start of your turn (Anchor Chain keeps half).
  combat.block = hasRelic("anchor-chain") ? Math.floor(combat.block / 2) : (firstTurn ? combat.block : 0);
  const playerAsCombatant = { hp: state.hp, block: 0, brine: combat.brine };
  const brineTick = tickBrine(playerAsCombatant);
  combat.brine = playerAsCombatant.brine;
  if (brineTick) {
    state.hp = playerAsCombatant.hp;
    playerFloater("-" + brineTick.amount + " 🧂", "");
    if (state.hp <= 0) return loseRun();
  }
  combat.maxEnergy = 3 + (combat.powers.choirnine || 0);
  combat.energy = combat.maxEnergy + (firstTurn && hasRelic("tide-pearl") ? 1 : 0);
  if (combat.powers.tidewall) {
    const gained = gainBlock(combat, combat.powers.tidewall, combat.tempo);
    playerFloater("🛡 +" + gained, "blocked");
  }
  if (combat.powers.foamheart) {
    const healed = healPlayer(combat.powers.foamheart);
    if (healed) playerFloater("♥ +" + healed, "heal");
  }
  if (combat.powers.deepres) combat.resonance += combat.powers.deepres;
  drawCards(5 + (firstTurn && hasRelic("salt-lens") ? 2 : 0));
  const first = livingEnemies(combat)[0];
  if (first && !livingEnemies(combat).some((e) => e.uid === combat.selectedUid)) {
    combat.selectedUid = first.uid;
  }
  combat.busy = false;
  render();
}

// --- playing cards ---------------------------------------------------------
function selectedEnemy() {
  const combat = state.combat;
  return livingEnemies(combat).find((e) => e.uid === combat.selectedUid) || livingEnemies(combat)[0] || null;
}

function hitEnemy(enemy, baseDamage, isAttack) {
  const combat = state.combat;
  const attacker = { resonance: isAttack ? combat.resonance : 0, weak: isAttack ? combat.weak : 0 };
  const amount = isAttack ? modifiedAttackDamage(baseDamage, attacker, enemy) : baseDamage;
  const result = dealDamage(enemy, amount, false);
  state.stats.damageDealt += result.through;
  enemy.flash = 1;
  setTimeout(() => { enemy.flash = 0; if (state.screen === "combat") render(); }, 240);
  if (result.through > 0) {
    enemyFloater(enemy, "-" + result.through, result.through >= 16 ? "" : "");
    playHitSound(result.through >= 16);
    if (result.through >= 18) shakeScreen();
  } else if (result.blocked > 0) {
    enemyFloater(enemy, "🛡 blocked", "blocked");
    playBlockSound();
  }
  if (isAttack && combat.powers.saltbrand && enemy.hp > 0) {
    enemy.brine += combat.powers.saltbrand;
  }
  if (result.killed) {
    state.stats.kills += 1;
    enemyFloater(enemy, "silenced", "info");
    playBell(196);
  }
  return result;
}

function shakeScreen() {
  state.shake = true;
  setTimeout(() => { state.shake = false; }, 450);
}

function playCard(cardUid, targetUid) {
  const combat = state.combat;
  if (!combat || combat.busy) return;
  const index = combat.hand.findIndex((c) => c.uid === cardUid);
  if (index === -1) return;
  const card = combat.hand[index];
  const def = cardDef(card);
  const fx = cardFx(card);
  if (fx.cost > combat.energy) {
    state.message = "Not enough Energy for " + def.name + ".";
    render();
    return;
  }
  const living = livingEnemies(combat);
  let target = null;
  if (def.target === "enemy") {
    target = living.find((e) => e.uid === targetUid) || null;
    if (!target) {
      if (living.length === 1) target = living[0];
      else {
        combat.pendingUid = cardUid;
        render();
        return;
      }
    }
  }
  combat.pendingUid = null;
  combat.energy -= fx.cost;
  combat.hand.splice(index, 1);
  combat.cardsPlayedThisCombat += 1;
  state.stats.cardsPlayed += 1;
  if (hasRelic("ninth-bell-shard") && combat.cardsPlayedThisCombat % 3 === 0) {
    combat.energy += 1;
    playerFloater("◆ +1 Energy", "info");
  }
  playCardSound(def.type);
  resolveCardFx(card, fx, target);
  // Where does the card go afterwards?
  if (def.type === "power" || fx.exhaust) {
    combat.exhaustPile.push(card);
    if (combat.powers.echochamber) drawCards(combat.powers.echochamber);
  } else {
    combat.discardPile.push(card);
  }
  if (!checkCombatEnd()) render();
}

function resolveCardFx(card, fx, target) {
  const combat = state.combat;
  const living = livingEnemies(combat);
  // Damage first, so statuses from the same card do not boost itself.
  let baseDamage = fx.dmg || 0;
  if (fx.blockDmg) baseDamage += combat.block * fx.blockDmg;
  if (fx.perExhaust) baseDamage += fx.perExhaust * combat.exhaustPile.length;
  if (fx.bonusBrine && target && target.brine > 0) baseDamage += fx.bonusBrine;
  if (baseDamage > 0 || fx.blockDmg) {
    const hits = fx.hits || 1;
    const targets = fx.all ? living.slice() : target ? [target] : [];
    for (let h = 0; h < hits; h++) {
      for (const enemy of targets) {
        if (enemy.hp > 0) hitEnemy(enemy, baseDamage, true);
      }
    }
  }
  const stillLiving = livingEnemies(combat);
  if (fx.brine && target && target.hp > 0) target.brine += fx.brine;
  if (fx.brineAll) for (const e of stillLiving) e.brine += fx.brineAll;
  if (fx.vuln && target && target.hp > 0) target.vuln += fx.vuln;
  if (fx.vulnAll) for (const e of stillLiving) e.vuln += fx.vulnAll;
  if (fx.weak && target && target.hp > 0) target.weak += fx.weak;
  if (fx.weakAll) for (const e of stillLiving) e.weak += fx.weakAll;
  if (fx.block) {
    const gained = gainBlock(combat, fx.block, combat.tempo);
    playerFloater("🛡 +" + gained, "blocked");
    playBlockSound();
  }
  if (fx.res) { combat.resonance += fx.res; playerFloater("🔔 Resonance " + combat.resonance, "info"); }
  if (fx.tempo) { combat.tempo += fx.tempo; playerFloater("≋ Tempo " + combat.tempo, "info"); }
  if (fx.energy) combat.energy += fx.energy;
  if (fx.heal) {
    const healed = healPlayer(fx.heal);
    if (healed) { playerFloater("♥ +" + healed, "heal"); playHealSound(); }
  }
  if (fx.discardDraw) {
    if (combat.hand.length) {
      const discardIndex = state.rng.int(0, combat.hand.length - 1);
      combat.discardPile.push(combat.hand.splice(discardIndex, 1)[0]);
    }
    drawCards(fx.discardDraw);
  }
  if (fx.draw) drawCards(fx.draw);
  if (fx.power) {
    combat.powers[fx.power] = (combat.powers[fx.power] || 0) + fx.powerAmt;
    playerFloater("🎶 " + cardDef(card).name, "info");
  }
}

// --- enemy turn ------------------------------------------------------------
async function endTurn() {
  const combat = state.combat;
  if (!combat || combat.busy) return;
  combat.busy = true;
  combat.pendingUid = null;
  playTurnSound();
  // Unplayed cards: Retain stays, Ethereal exhausts, the rest discard.
  const kept = [];
  for (const card of combat.hand) {
    const fx = cardFx(card);
    if (fx.retain) kept.push(card);
    else if (fx.ethereal) combat.exhaustPile.push(card);
    else combat.discardPile.push(card);
  }
  combat.hand = kept;
  if (combat.weak > 0) combat.weak -= 1; // your Weak decays at end of your turn
  state.message = "The choir answers…";
  render();
  await sleep(520);

  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    const brineTick = tickBrine(enemy);
    if (brineTick) {
      state.stats.damageDealt += brineTick.amount;
      enemyFloater(enemy, "-" + brineTick.amount + " 🧂", "");
      render();
      await sleep(430);
      if (enemy.hp <= 0) {
        state.stats.kills += 1;
        enemyFloater(enemy, "silenced", "info");
        render();
        continue;
      }
    }
    await executeEnemyIntent(enemy);
    decayTimedStatuses(enemy);
    render();
    if (state.hp <= 0) return loseRun();
    await sleep(430);
  }
  if (combat.vuln > 0) combat.vuln -= 1; // your Vulnerable decays after their turn
  if (checkCombatEnd()) return;
  for (const enemy of livingEnemies(combat)) {
    rollIntent(enemy, state.rng, livingEnemies(combat).length);
  }
  state.message = "";
  beginPlayerTurn(false);
}

async function executeEnemyIntent(enemy) {
  const combat = state.combat;
  const intent = enemy.intent;
  if (!intent) return;
  enemy.flash = 1;
  setTimeout(() => { enemy.flash = 0; }, 260);
  const playerTarget = { hp: state.hp, block: combat.block, vuln: combat.vuln };
  switch (intent.kind) {
    case "attack": case "drain": {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) {
        const amount = modifiedAttackDamage(intent.amt, enemy, playerTarget);
        const result = dealDamage(playerTarget, amount, false);
        state.hp = playerTarget.hp;
        combat.block = playerTarget.block;
        if (result.through > 0) {
          playerFloater("-" + result.through, "");
          playHitSound(result.through >= 14);
          if (result.through >= 16) shakeScreen();
        } else {
          playerFloater("🛡 blocked", "blocked");
          playBlockSound();
        }
        if (intent.kind === "drain" && result.through > 0) {
          enemy.hp = Math.min(enemy.maxHp, enemy.hp + result.through);
          enemyFloater(enemy, "♥ +" + result.through, "heal");
        }
        render();
        if (h < hits - 1) await sleep(340);
        if (state.hp <= 0) return;
      }
      break;
    }
    case "defend": {
      enemy.block += intent.amt;
      enemyFloater(enemy, "🛡 +" + intent.amt, "blocked");
      playBlockSound();
      break;
    }
    case "buff": {
      const targets = intent.all ? livingEnemies(combat) : [enemy];
      for (const e of targets) {
        e.strength += intent.amt;
        enemyFloater(e, "▲ Res +" + intent.amt, "info");
      }
      playBell(523);
      break;
    }
    case "hex": {
      combat[intent.status] += intent.amt;
      playerFloater("✦ " + (intent.status === "weak" ? "Weak " : "Vulnerable ") + intent.amt, "info");
      playBell(262);
      break;
    }
    case "summon": {
      const summoned = makeEnemy(intent.summon, state.rng, 1 + combat.nodeCol * 0.045);
      rollIntent(summoned, state.rng, livingEnemies(combat).length + 1);
      combat.enemies.push(summoned);
      enemyFloater(summoned, "♟ rises!", "info");
      playBell(175);
      break;
    }
    default:
      break;
  }
  state.message = enemy.name + ": " + intent.label;
}

// --- combat end, rewards ---------------------------------------------------
function checkCombatEnd() {
  const combat = state.combat;
  if (!combat) return true;
  if (state.hp <= 0) { loseRun(); return true; }
  if (livingEnemies(combat).length > 0) return false;
  const nodeType = combat.nodeType;
  if (nodeType === "boss") {
    state.screen = "victory";
    state.combat = null;
    playVictorySound();
    render();
    return true;
  }
  let gold = nodeType === "elite" ? state.rng.int(32, 48) : state.rng.int(13, 25);
  if (nodeType === "elite" && hasRelic("choir-mask")) gold += 40;
  state.gold += gold;
  if (hasRelic("coral-charm")) healPlayer(3);
  let potionId = null;
  if (state.rng.chance(0.35)) {
    potionId = state.rng.pick(POTION_LIBRARY).id;
    if (!addPotion(potionId)) potionId = null;
  }
  let relicId = null;
  if (nodeType === "elite") relicId = gainRelic(randomUnownedRelic());
  state.reward = {
    title: nodeType === "elite" ? "Elite silenced!" : "Victory!",
    gold,
    potionId,
    relicId,
    choices: rollDraftChoices(state.rng, 3, nodeType === "elite")
      .map((id) => makeCardInstance(id)),
  };
  state.combat = null;
  state.screen = "reward";
  playGoldSound();
  render();
  return true;
}

function loseRun() {
  state.hp = 0;
  state.screen = "defeat";
  state.combat = null;
  playDefeatSound();
  render();
}

// --- shop, rest, events ----------------------------------------------------
function shopPrice(base) {
  return Math.max(1, Math.round(base * (hasRelic("drowned-key") ? 0.75 : 1)));
}

function openShop() {
  const rng = state.rng;
  const cardIds = rng.sample(draftableCardIds(), 3);
  state.shop = {
    cards: cardIds.map((id) => ({
      card: makeCardInstance(id),
      price: shopPrice({ common: 48, uncommon: 72, rare: 118 }[CARD_BY_ID[id].rarity] + rng.int(-6, 8)),
      sold: false,
    })),
    relicId: randomUnownedRelic(),
    relicPrice: shopPrice(155),
    relicSold: false,
    potionId: rng.pick(POTION_LIBRARY).id,
    potionPrice: shopPrice(52),
    potionSold: false,
    removePrice: shopPrice(78),
    removeAvailable: state.deck.length > 5,
  };
  state.screen = "shop";
  state.message = "";
  render();
}

function applyEventEffect(effect) {
  const notes = [];
  if (effect.gold) {
    state.gold = Math.max(0, state.gold + effect.gold);
    notes.push((effect.gold > 0 ? "+" : "") + effect.gold + " gold");
    if (effect.gold > 0) playGoldSound();
  }
  if (effect.maxHp) { state.maxHp += effect.maxHp; notes.push("+" + effect.maxHp + " max HP"); }
  if (effect.hp) {
    if (effect.hp > 0) { healPlayer(effect.hp); notes.push("healed " + effect.hp); playHealSound(); }
    else { state.hp = Math.max(1, state.hp + effect.hp); notes.push(effect.hp + " HP"); }
  }
  if (effect.card) {
    const pool = draftableCardIds().filter((id) => CARD_BY_ID[id].rarity === effect.card);
    const card = makeCardInstance(state.rng.pick(pool));
    state.deck.push(card);
    notes.push("gained " + cardDef(card).name);
  }
  if (effect.relic) {
    const id = gainRelic(randomUnownedRelic());
    if (id) notes.push("gained a relic");
  }
  if (effect.potion) {
    const id = state.rng.pick(POTION_LIBRARY).id;
    if (addPotion(id)) notes.push("gained a potion");
    else { state.gold += 25; notes.push("potion slots full: +25 gold"); }
  }
  if (effect.upgrade) {
    const candidates = state.deck.filter((c) => !c.up);
    if (candidates.length) {
      const card = state.rng.pick(candidates);
      card.up = true;
      notes.push("upgraded " + cardDef(card).name + "+");
    }
  }
  if (effect.remove && state.deck.length > 5) {
    const index = state.rng.int(0, state.deck.length - 1);
    const removed = state.deck.splice(index, 1)[0];
    notes.push("lost " + cardDef(removed).name);
  }
  return notes.join(" · ");
}

// --- potions ---------------------------------------------------------------
function usePotion(index) {
  const id = state.potions[index];
  if (!id) return;
  const potion = POTION_LIBRARY.find((p) => p.id === id);
  const mult = hasRelic("gull-feather") ? 2 : 1;
  const fx = potion.fx;
  if (state.screen === "combat" && state.combat) {
    const combat = state.combat;
    if (fx.energy) combat.energy += fx.energy * mult;
    if (fx.block) { gainBlock(combat, fx.block * mult, 0); playerFloater("🛡 +" + fx.block * mult, "blocked"); }
    if (fx.draw) drawCards(fx.draw * mult);
    if (fx.res) combat.resonance += fx.res * mult;
    if (fx.dmgAll) for (const e of livingEnemies(combat)) hitEnemy(e, fx.dmgAll * mult, false);
  } else if (fx.heal == null) {
    state.message = "Save that potion for a fight.";
    render();
    return;
  }
  if (fx.heal) {
    const healed = healPlayer(fx.heal * mult);
    playerFloater("♥ +" + healed, "heal");
    playHealSound();
  }
  state.potions[index] = null;
  playBell(784);
  if (state.screen === "combat" && checkCombatEnd()) return;
  render();
}

// --- input -----------------------------------------------------------------
function handleAction(action, el) {
  switch (action) {
    case "start-run": {
      const seed = state.screen === "title" ? state.seedText : randomSeedText(createRng(Date.now() % 100000));
      state = newRun(seed);
      goToMap("Choose your first room, keeper. Every road ends at the Ninth Bell.");
      playBell(392);
      break;
    }
    case "start-seeded": {
      const input = document.getElementById("seed-input");
      const seed = (input && input.value.trim()) || state.seedText;
      state = newRun(seed);
      goToMap("Seed " + seed + " — the tower rearranges itself around your name.");
      break;
    }
    case "go-title":
      state = newRun(randomSeedText(createRng(Date.now() % 100000)));
      render();
      break;
    case "toggle-help":
      state.helpOpen = !state.helpOpen;
      render();
      break;
    case "toggle-mute":
      state.muted = setMuted(!state.muted);
      render();
      break;
    case "close-overlay":
      state.viewingPile = null;
      state.helpOpen = false;
      render();
      break;
    case "view-pile":
      state.viewingPile = el.dataset.pile;
      render();
      break;
    case "choose-node":
      chooseNode(Number(el.dataset.id));
      break;
    case "play-card":
      playCard(Number(el.dataset.uid), null);
      break;
    case "target-enemy": {
      const combat = state.combat;
      if (!combat || combat.busy) break;
      const uid = Number(el.dataset.uid);
      combat.selectedUid = uid;
      if (combat.pendingUid != null) playCard(combat.pendingUid, uid);
      else render();
      break;
    }
    case "end-turn":
      endTurn();
      break;
    case "use-potion":
      usePotion(Number(el.dataset.index));
      break;
    case "take-reward-card": {
      const card = state.reward.choices.find((c) => c.uid === Number(el.dataset.uid));
      if (card) {
        state.deck.push(card);
        playBell(659);
        goToMap(cardDef(card).name + " joins your deck (" + state.deck.length + " cards). Onward, down.");
      }
      break;
    }
    case "skip-reward":
      goToMap("You leave the salvage. A lean deck rings truer.");
      break;
    case "buy-card": {
      const entry = state.shop.cards.find((e) => e.card.uid === Number(el.dataset.uid));
      if (entry && !entry.sold) {
        if (state.gold >= entry.price) {
          state.gold -= entry.price;
          entry.sold = true;
          state.deck.push(entry.card);
          state.message = cardDef(entry.card).name + " is yours.";
          playGoldSound();
        } else state.message = "Not enough gold, keeper.";
        render();
      }
      break;
    }
    case "buy-relic":
      if (state.shop.relicId && state.gold >= state.shop.relicPrice) {
        state.gold -= state.shop.relicPrice;
        gainRelic(state.shop.relicId);
        state.shop.relicSold = true;
        state.message = "A fine piece of salvage.";
        playGoldSound();
      } else state.message = "Not enough gold, keeper.";
      render();
      break;
    case "buy-potion":
      if (state.gold >= state.shop.potionPrice && addPotion(state.shop.potionId)) {
        state.gold -= state.shop.potionPrice;
        state.shop.potionSold = true;
        playGoldSound();
      } else state.message = state.potions.includes(null) ? "Not enough gold, keeper." : "Your potion belt is full.";
      render();
      break;
    case "buy-remove":
      if (state.gold >= state.shop.removePrice) {
        state.gold -= state.shop.removePrice;
        state.shop.removeAvailable = false;
        state.screen = "rest";
        state.restMode = "remove";
        state.message = "";
      } else state.message = "Not enough gold, keeper.";
      render();
      break;
    case "leave-shop":
      goToMap("The ferryman poles away into the dark.");
      break;
    case "rest-heal": {
      const healed = healPlayer(Math.floor(state.maxHp * 0.3));
      playHealSound();
      goToMap("You rest, and mend " + healed + " HP. The water waits.");
      break;
    }
    case "rest-upgrade":
      state.restMode = "upgrade";
      render();
      break;
    case "rest-back":
      state.restMode = null;
      render();
      break;
    case "upgrade-card": {
      const card = state.deck.find((c) => c.uid === Number(el.dataset.uid));
      if (card && !card.up) {
        card.up = true;
        playBell(880);
        goToMap(cardDef(card).name + "+ — tuned true. Onward, down.");
      }
      break;
    }
    case "remove-card": {
      const index = state.deck.findIndex((c) => c.uid === Number(el.dataset.uid));
      if (index !== -1) {
        const removed = state.deck.splice(index, 1)[0];
        goToMap(cardDef(removed).name + " sinks out of your deck forever.");
      }
      break;
    }
    case "event-choice": {
      const choice = state.event.choices[Number(el.dataset.index)];
      if (!choice) break;
      if (choice.effect && choice.effect.fight) {
        const node = findMapNode(state.map, state.currentNodeId);
        startCombat({ type: choice.effect.fight, col: node ? node.col : 4 });
        break;
      }
      const notes = applyEventEffect(choice.effect || {});
      goToMap(notes ? choice.label + ": " + notes + "." : "You move on, down into the green dark.");
      break;
    }
    default:
      break;
  }
}

stageEl.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  // Clicks inside an overlay panel should not close it via the backdrop.
  if (action === "close-overlay" && event.target.closest(".overlay-panel") && !event.target.closest("button")) return;
  handleAction(action, el);
});

document.addEventListener("keydown", (event) => {
  if (event.target && event.target.tagName === "INPUT") return;
  if (event.key === "Escape") {
    if (state.viewingPile || state.helpOpen) {
      state.viewingPile = null;
      state.helpOpen = false;
      render();
    } else if (state.combat && state.combat.pendingUid != null) {
      state.combat.pendingUid = null;
      render();
    }
    return;
  }
  if (state.screen !== "combat" || !state.combat || state.combat.busy) return;
  if (event.key === "e" || event.key === "E" || event.key === " ") {
    event.preventDefault();
    endTurn();
    return;
  }
  const num = Number(event.key);
  if (num >= 1 && num <= 9) {
    const card = state.combat.hand[num - 1];
    if (card) playCard(card.uid, null);
  }
});

window.addEventListener("resize", fitStageToWindow);

// --- staged scenes for screenshots -----------------------------------------
// ?scene=combat|map|reward|boss builds a rich mid-run state through the
// game's own setup code, so screenshots show real rendering and state.
function enrichMidRun() {
  state.maxHp = 84;
  state.hp = 58;
  state.gold = 143;
  state.deck.push(
    makeCardInstance("wavebreaker"), makeCardInstance("salt-ward", true),
    makeCardInstance("double-chime"), makeCardInstance("brine-mist"),
    makeCardInstance("echo-strike"), makeCardInstance("tuning-fork"),
    makeCardInstance("deep-breath", true), makeCardInstance("foam-fist"),
  );
  state.relics = ["brass-heart", "foam-boots", "brine-vial", "salt-lens"];
  state.potions = ["storm-draught", "brine-bomb"];
  state.stats = { floors: 5, damageDealt: 214, kills: 9, cardsPlayed: 41, turns: 17 };
  // Walk a plausible path through the first columns, landing on a fork
  // (a depth-4 room with two roads onward) when the chart offers one.
  const fork = state.map.columns[3].find((n) => n.links.length >= 2) || state.map.columns[3][0];
  const chain = [fork];
  let cursor = fork;
  for (let col = 3; col > 0; col--) {
    const predecessor = state.map.columns[col - 1].find((n) => n.links.includes(cursor.id));
    if (!predecessor) break;
    chain.unshift(predecessor);
    cursor = predecessor;
  }
  for (const node of chain) node.visited = true;
  state.currentNodeId = fork.id;
  if (fork.links.length < 2) {
    const extra = state.map.columns[4].find((n) => !fork.links.includes(n.id));
    if (extra) fork.links.push(extra.id);
  }
  const current = findMapNode(state.map, state.currentNodeId);
  state.floorLabel = "Depth " + (current.col + 1) + " of " + state.map.totalColumns;
  return current;
}

function stageCombatScene() {
  const current = enrichMidRun();
  startCombat({ type: "battle", col: current.col }, ["choir-wraith", "bell-crab", "lantern-eel"]);
  const combat = state.combat;
  combat.turn = 3;
  combat.energy = 3;
  combat.block = 11;
  combat.resonance = 2;
  combat.tempo = 1;
  combat.powers = { saltbrand: 1 };
  const [wraith, crab, eel] = combat.enemies;
  wraith.hp = 27; wraith.brine = 4; wraith.vuln = 2;
  wraith.intent = { kind: "attack", amt: 11, label: "Drowning Aria" };
  crab.hp = 38; crab.block = 8;
  crab.intent = { kind: "defend", amt: 12, label: "Shell Chime" };
  eel.hp = 21; eel.weak = 1;
  eel.intent = { kind: "attack", amt: 5, hits: 2, label: "Twin Bite" };
  combat.hand = [
    makeCardInstance("foam-fist"), makeCardInstance("salt-ward", true),
    makeCardInstance("double-chime"), makeCardInstance("brine-dart"),
    makeCardInstance("deep-breath", true),
  ];
  combat.drawPile = state.deck.slice(0, 9);
  combat.discardPile = state.deck.slice(9, 13);
  combat.exhaustPile = [makeCardInstance("tide-turn")];
  combat.selectedUid = wraith.uid;
  state.floorLabel = "Depth 5 of 9 · Battle";
  state.message = "The choir closes in — Block is up, Resonance is ringing. Read their intents!";
  render();
}

function stageMapScene() {
  const current = enrichMidRun();
  const roads = current.links
    .map((id) => NODE_TYPES[findMapNode(state.map, id).type].label)
    .join(" or ");
  goToMap("Roads down: " + roads + ". Choose well — the Ninth Bell waits at the far right.");
}

function stageRewardScene() {
  enrichMidRun();
  state.gold += 64;
  state.reward = {
    title: "Elite silenced!",
    gold: 64,
    potionId: "choir-wine",
    relicId: "anchor-chain",
    choices: [
      makeCardInstance("ninth-toll"),
      makeCardInstance("echo-chamber"),
      makeCardInstance("harpoon-psalm"),
    ],
  };
  addPotion("choir-wine");
  state.screen = "reward";
  state.floorLabel = "Depth 6 of 9 · Elite";
  render();
}

function stageBossScene() {
  enrichMidRun();
  state.hp = 61;
  startCombat({ type: "boss", col: 8 }, ["the-ninth-bell", "choir-wraith"]);
  const combat = state.combat;
  combat.turn = 6;
  combat.energy = 3;
  combat.block = 14;
  combat.resonance = 3;
  combat.tempo = 1;
  combat.powers = { tidewall: 4, saltbrand: 1 };
  const [boss, wraith] = combat.enemies;
  boss.hp = 96;
  boss.brine = 5;
  boss.vuln = 1;
  boss.enraged = true;
  boss.intent = { kind: "attack", amt: 26, label: "The Final Toll" };
  wraith.hp = 24;
  wraith.intent = { kind: "hex", status: "weak", amt: 2, label: "Open Throat" };
  combat.hand = [
    makeCardInstance("ninth-toll"), makeCardInstance("anchor-stance"),
    makeCardInstance("golden-current"), makeCardInstance("riptide-slash", true),
    makeCardInstance("salt-ward", true),
  ];
  combat.drawPile = state.deck.slice(0, 8);
  combat.discardPile = state.deck.slice(8, 14);
  combat.exhaustPile = [makeCardInstance("tuning-fork"), makeCardInstance("tide-turn")];
  combat.selectedUid = boss.uid;
  state.floorLabel = "Depth 9 of 9 · The Ninth Bell";
  state.message = "It tolls for you now — 26 damage incoming. Block, or end it first.";
  render();
}

// --- boot ------------------------------------------------------------------
function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = params.get("seed") || "tide-777";
  state = newRun(seed);
  fitStageToWindow();
  const scene = params.get("scene");
  if (scene === "combat") stageCombatScene();
  else if (scene === "map") stageMapScene();
  else if (scene === "reward") stageRewardScene();
  else if (scene === "boss") stageBossScene();
  else render();
}

boot();
