// render.js — every screen of The Ninth Tide as HTML strings.
// main.js owns state and actions; this file only turns state into markup:
// title, branching map, combat with intent badges, reward draft, shop,
// rest site, events, and the run summary. All art is inline SVG.

import { cardDef, cardFx, cardDisplayName, describeCard, RELIC_BY_ID, POTION_BY_ID } from "./cards.js";
import { intentBadgeText } from "./enemies.js";
import { NODE_TYPES, mapNodePosition, findMapNode, availableNodeIds } from "./map.js";
import { statusChips, totalIncomingDamage, livingEnemies } from "./combat.js";

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

const CARD_GLYPHS = {
  bell: "🔔", wave: "🌊", breath: "💨", tap: "👆", slash: "🗡️", dart: "➹",
  gull: "🕊️", chime: "🎐", break: "💥", lance: "🔱", undertow: "🌀",
  fist: "✊", echo: "🔁", note: "🎵", harpoon: "⚓", ward: "🛡️", tide: "🌙",
  mist: "🌫️", hush: "🤫", sift: "🔍", anchor: "⚓", veil: "🧣", fork: "🍴",
  wind: "🍃", rope: "🪢", current: "✨", prayer: "🙏", hymn: "🎶",
  brand: "🧂", heart: "💛", deep: "🔊", choir: "👥",
};

export function cardArtGlyph(icon) {
  return CARD_GLYPHS[icon] || "🔔";
}

// --- creature art: one inline SVG portrait per kind -----------------------
export function creatureArtSvg(kind) {
  const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 5}" fill="#ffe9a8"/><circle cx="${x}" cy="${y}" r="${(r || 5) / 2}" fill="#10222b"/>`;
  const arts = {
    keeper: `<path d="M100 18 L138 78 L150 182 L50 182 L62 78 Z" fill="#175263"/><path d="M100 18 L138 78 L126 182 L74 182 L62 78 Z" fill="#1f6b7d"/>
      <circle cx="100" cy="66" r="27" fill="#0b2e3a"/><circle cx="100" cy="70" r="19" fill="#f2d8b3"/>${eye(92, 68, 4)}${eye(108, 68, 4)}
      <path d="M88 84 Q100 92 112 84" stroke="#8a5a33" stroke-width="3" fill="none"/>
      <line x1="152" y1="40" x2="152" y2="182" stroke="#c9a227" stroke-width="6"/><path d="M138 44 Q152 26 166 44 L170 62 L134 62 Z" fill="#e8c766"/><circle cx="152" cy="70" r="7" fill="#c9a227"/>
      <path d="M62 120 Q40 140 48 166" stroke="#175263" stroke-width="14" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="172" r="13" fill="#ffd97a" opacity="0.9"/><rect x="42" y="156" width="16" height="8" rx="3" fill="#c9a227"/>`,
    acolyte: `<path d="M100 24 L136 86 L146 184 L54 184 L64 86 Z" fill="#274b5c"/><path d="M100 24 L124 86 L118 184 L82 184 L76 86 Z" fill="#33657a"/>
      <circle cx="100" cy="72" r="25" fill="#0a2530"/><ellipse cx="100" cy="76" rx="15" ry="19" fill="#cfe8dd"/>${eye(94, 72, 4)}${eye(106, 72, 4)}
      <ellipse cx="100" cy="88" rx="5" ry="8" fill="#0a2530"/>
      <line x1="140" y1="110" x2="162" y2="146" stroke="#c9a227" stroke-width="3"/><circle cx="164" cy="156" r="13" fill="#e8c766"/><circle cx="164" cy="156" r="6" fill="#ff9d5c"/>`,
    eel: `<path d="M28 150 Q60 70 118 84 Q172 96 168 52" stroke="#2e8b74" stroke-width="30" fill="none" stroke-linecap="round"/>
      <path d="M28 150 Q60 70 118 84 Q172 96 168 52" stroke="#3fb08e" stroke-width="16" fill="none" stroke-linecap="round"/>
      <circle cx="170" cy="48" r="24" fill="#2e8b74"/>${eye(178, 44, 6)}
      <path d="M188 58 Q198 64 188 70" stroke="#0b2e3a" stroke-width="4" fill="none"/>
      <line x1="170" y1="26" x2="186" y2="8" stroke="#2e8b74" stroke-width="5"/><circle cx="190" cy="10" r="11" fill="#ffd97a"/><circle cx="190" cy="10" r="20" fill="#ffd97a" opacity="0.25"/>
      <path d="M70 96 L52 70 L88 78 Z" fill="#57c7a3"/><path d="M116 104 L104 132 L136 118 Z" fill="#57c7a3"/>`,
    crab: `<ellipse cx="100" cy="118" rx="62" ry="42" fill="#b3543f"/><ellipse cx="100" cy="106" rx="50" ry="32" fill="#cf6a4c"/>
      <path d="M78 78 Q100 48 122 78 L128 92 L72 92 Z" fill="#e8c766"/><circle cx="100" cy="98" r="7" fill="#c9a227"/>
      <circle cx="34" cy="92" r="24" fill="#cf6a4c"/><circle cx="166" cy="92" r="24" fill="#cf6a4c"/>
      <path d="M20 78 Q34 62 46 80" stroke="#8f3d2b" stroke-width="6" fill="none"/><path d="M154 80 Q166 62 180 78" stroke="#8f3d2b" stroke-width="6" fill="none"/>
      <line x1="86" y1="84" x2="82" y2="64" stroke="#8f3d2b" stroke-width="5"/><line x1="114" y1="84" x2="118" y2="64" stroke="#8f3d2b" stroke-width="5"/>${eye(82, 60, 6)}${eye(118, 60, 6)}
      <path d="M52 148 L28 176 M76 156 L62 184 M124 156 L138 184 M148 148 L172 176" stroke="#8f3d2b" stroke-width="8" stroke-linecap="round"/>`,
    wraith: `<path d="M100 22 Q146 30 148 92 L142 178 L122 156 L104 182 L86 156 L66 180 L56 150 L52 92 Q54 30 100 22 Z" fill="#9fd8cf" opacity="0.92"/>
      <path d="M100 22 Q132 30 134 88 L128 160 L112 142 L100 164 L88 142 L72 160 L66 88 Q68 30 100 22 Z" fill="#c4efe6"/>
      <ellipse cx="84" cy="76" rx="8" ry="13" fill="#0b2e3a"/><ellipse cx="116" cy="76" rx="8" ry="13" fill="#0b2e3a"/>
      <ellipse cx="100" cy="112" rx="11" ry="17" fill="#0b2e3a"/>
      <path d="M56 108 Q30 122 34 146 M144 108 Q170 122 166 146" stroke="#9fd8cf" stroke-width="13" fill="none" stroke-linecap="round"/>`,
    statue: `<rect x="66" y="58" width="68" height="96" rx="14" fill="#7d8b84"/><rect x="76" y="20" width="48" height="46" rx="10" fill="#93a39a"/>
      <rect x="84" y="38" width="10" height="6" fill="#ffe9a8"/><rect x="106" y="38" width="10" height="6" fill="#ffe9a8"/>
      <path d="M86 58 L96 84 L88 108 M116 70 L106 96 L118 124" stroke="#5c6a63" stroke-width="4" fill="none"/>
      <circle cx="100" cy="104" r="17" fill="#e8c766"/><path d="M88 104 Q100 88 112 104 L116 116 L84 116 Z" fill="#c9a227"/>
      <rect x="40" y="66" width="24" height="78" rx="11" fill="#7d8b84"/><rect x="136" y="66" width="24" height="78" rx="11" fill="#7d8b84"/>
      <rect x="70" y="154" width="24" height="34" fill="#6b7a72"/><rect x="106" y="154" width="24" height="34" fill="#6b7a72"/>`,
    squid: `<path d="M100 14 Q142 40 138 96 Q100 118 62 96 Q58 40 100 14 Z" fill="#7a4a8c"/><path d="M100 14 Q128 42 124 92 Q100 106 76 92 Q72 42 100 14 Z" fill="#9668ab"/>
      ${eye(82, 78, 8)}${eye(118, 78, 8)}
      <path d="M66 104 Q48 140 62 176 M86 112 Q78 148 92 182 M114 112 Q122 148 108 182 M134 104 Q152 140 138 176" stroke="#7a4a8c" stroke-width="13" fill="none" stroke-linecap="round"/>
      <circle cx="86" cy="44" r="6" fill="#c9a0d8"/><circle cx="112" cy="34" r="5" fill="#c9a0d8"/><circle cx="102" cy="58" r="4" fill="#c9a0d8"/>`,
    conductor: `<path d="M100 56 L132 96 L142 186 L58 186 L68 96 Z" fill="#1d2f4a"/><path d="M100 56 L118 96 L112 186 L88 186 L82 96 Z" fill="#2b4470"/>
      <circle cx="100" cy="42" r="24" fill="#e8e2d0"/><ellipse cx="91" cy="40" rx="5" ry="8" fill="#10222b"/><ellipse cx="109" cy="40" rx="5" ry="8" fill="#10222b"/>
      <path d="M88 58 Q100 66 112 58" stroke="#10222b" stroke-width="3" fill="none"/>
      <path d="M130 92 L172 48" stroke="#e8e2d0" stroke-width="5" stroke-linecap="round"/><circle cx="176" cy="44" r="6" fill="#ffd97a"/>
      <path d="M70 96 L38 132" stroke="#1d2f4a" stroke-width="15" stroke-linecap="round"/>
      <path d="M84 96 L100 118 L116 96 L108 186 L92 186 Z" fill="#c9a227" opacity="0.55"/>`,
    leviathan: `<path d="M18 118 Q30 58 104 48 Q172 40 188 92 Q180 140 118 152 Q40 160 18 118 Z" fill="#8c6a2f"/>
      <path d="M18 118 Q30 58 104 48 Q160 42 182 80 Q120 66 60 84 Q28 94 18 118 Z" fill="#b08a3e"/>
      <path d="M60 52 Q66 92 58 140 M104 46 Q112 94 104 152 M146 52 Q152 96 142 140" stroke="#6e5223" stroke-width="6" fill="none"/>
      ${eye(162, 92, 8)}
      <path d="M188 108 Q168 124 140 122 L150 134 L138 124 L128 136 L120 122 Q96 124 84 116" fill="#f2ead2"/>
      <path d="M84 150 L66 182 L108 162 Z" fill="#6e5223"/><path d="M30 84 L8 58 L44 62 Z" fill="#6e5223"/>
      <circle cx="100" cy="34" r="14" fill="#e8c766"/><path d="M88 34 Q100 18 112 34 L116 44 L84 44 Z" fill="#c9a227"/>`,
    ninthbell: `<line x1="30" y1="0" x2="70" y2="44" stroke="#5c6a63" stroke-width="7"/><line x1="170" y1="0" x2="130" y2="44" stroke="#5c6a63" stroke-width="7"/>
      <path d="M100 30 Q150 44 152 118 L166 152 L34 152 L48 118 Q50 44 100 30 Z" fill="#a8842f"/>
      <path d="M100 30 Q138 44 140 114 L148 140 L52 140 L60 114 Q62 44 100 30 Z" fill="#c9a227"/>
      <path d="M62 96 Q100 112 138 96 L142 122 Q100 138 58 122 Z" fill="#8c6a2f"/>
      <path d="M104 44 L94 84 L112 108 L100 140" stroke="#4a3a14" stroke-width="5" fill="none"/>
      ${eye(78, 78, 7)}${eye(124, 78, 7)}
      <ellipse cx="100" cy="166" rx="17" ry="21" fill="#ff9d5c"/><ellipse cx="100" cy="166" rx="9" ry="13" fill="#ffd97a"/>
      <path d="M14 190 Q40 176 66 190 T118 190 T170 190 T196 190" stroke="#3fb08e" stroke-width="6" fill="none"/>`,
  };
  return `<svg viewBox="0 0 200 200" class="creature-svg" aria-hidden="true">${arts[kind] || arts.acolyte}</svg>`;
}

// --- cards -----------------------------------------------------------------
export function cardHtml(instance, options) {
  const opts = options || {};
  const def = cardDef(instance);
  const fx = cardFx(instance);
  const desc = describeCard(instance);
  const classes = ["game-card", "rarity-" + def.rarity, "type-" + def.type];
  if (opts.unplayable) classes.push("unplayable");
  if (opts.selected) classes.push("selected-card");
  if (opts.big) classes.push("big-card");
  const style = opts.style ? ` style="${opts.style}"` : "";
  const action = opts.action ? ` data-action="${opts.action}" data-uid="${instance.uid}"` : "";
  const keyBadge = opts.keyLabel ? `<span class="key-badge">${opts.keyLabel}</span>` : "";
  const price = opts.price != null ? `<span class="price-tag">◉ ${opts.price}</span>` : "";
  return `<button type="button" class="${classes.join(" ")}"${style}${action} title="${escapeHtml(def.name)}">
    <span class="card-cost ${opts.unplayable ? "cost-short" : ""}">${fx.cost}</span>${keyBadge}
    <span class="card-name">${escapeHtml(cardDisplayName(instance))}</span>
    <span class="card-art art-${def.type}"><span class="card-glyph">${cardArtGlyph(def.icon)}</span></span>
    <span class="card-type">${def.type} · ${def.rarity}</span>
    <span class="card-text">${desc.lines.map(escapeHtml).join("<br>")}</span>
    ${desc.keywords.length ? `<span class="card-keywords">${desc.keywords.join(" · ")}</span>` : ""}
    ${price}
  </button>`;
}

// --- top bar ---------------------------------------------------------------
export function topBarHtml(state) {
  const hpPct = Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100));
  const relics = state.relics.map((id) => {
    const relic = RELIC_BY_ID[id];
    return relic ? `<span class="relic-chip" title="${escapeHtml(relic.name)}: ${escapeHtml(relic.text)}">${cardArtGlyph(relic.icon === "pearl" ? "current" : relic.icon)}<small>${escapeHtml(relic.name)}</small></span>` : "";
  }).join("");
  const potions = state.potions.map((id, i) => {
    if (!id) return `<span class="potion-slot empty" title="Empty potion slot">·</span>`;
    const potion = POTION_BY_ID[id];
    return `<button type="button" class="potion-slot" data-action="use-potion" data-index="${i}" title="${escapeHtml(potion.name)}: ${escapeHtml(potion.text)} (click to use)">🧪</button>`;
  }).join("");
  return `<header class="top-bar">
    <div class="top-title">🔔 The Ninth Tide</div>
    <div class="top-hp" title="Health">
      <span class="hp-heart">♥</span>
      <span class="hp-track"><span class="hp-fill" style="width:${hpPct}%"></span></span>
      <b>${state.hp}/${state.maxHp}</b>
    </div>
    <div class="top-stat" title="Gold">◉ <b>${state.gold}</b></div>
    <button type="button" class="top-stat deck-button" data-action="view-pile" data-pile="deck" title="View your deck">🂠 Deck <b>${state.deck.length}</b></button>
    <div class="top-floor">${escapeHtml(state.floorLabel || "")}</div>
    <div class="top-relics">${relics}</div>
    <div class="top-potions">${potions}</div>
    <div class="top-seed" title="Run seed">seed ${escapeHtml(state.seedText)}</div>
    <button type="button" class="icon-button" data-action="toggle-mute" title="Sound on/off">${state.muted ? "🔇" : "🔊"}</button>
    <button type="button" class="icon-button" data-action="toggle-help" title="How to play">?</button>
  </header>`;
}

function chipsHtml(combatant) {
  const chips = statusChips(combatant);
  if (!chips.length) return "";
  return `<div class="status-chips">${chips.map((c) =>
    `<span class="status-chip chip-${c.cls}">${c.icon} ${escapeHtml(c.label)}</span>`).join("")}</div>`;
}

// --- combat screen ---------------------------------------------------------
export function enemySlotLeft(index, count) {
  const areaLeft = 470;
  const areaWidth = 760;
  const slot = areaWidth / Math.max(1, count);
  return areaLeft + slot * index + slot / 2;
}

function enemyHtml(state, enemy, index, count) {
  const badge = intentBadgeText(enemy);
  const hpPct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
  const dead = enemy.hp <= 0;
  const targeted = state.combat && state.combat.selectedUid === enemy.uid;
  const intentWord = { attack: "ATTACK", defend: "DEFEND", buff: "BUFF", hex: "HEX", summon: "SUMMON", drain: "DRAIN" }[enemy.intent ? enemy.intent.kind : ""] || "";
  return `<div class="enemy ${dead ? "enemy-dead" : ""} ${targeted ? "enemy-targeted" : ""} ${enemy.flash ? "enemy-flash" : ""}"
      data-action="target-enemy" data-uid="${enemy.uid}" title="${escapeHtml(enemy.name)}${enemy.intent ? " — intends: " + escapeHtml(enemy.intent.label) : ""}">
    <div class="intent-badge ${badge.danger ? "intent-danger" : ""} intent-${enemy.intent ? enemy.intent.kind : "none"}">
      <span class="intent-icon">${badge.icon}</span><span class="intent-num">${escapeHtml(badge.text)}</span>
      <span class="intent-word">${intentWord}</span>
    </div>
    <div class="enemy-art ${enemy.defId === "the-ninth-bell" ? "boss-art" : ""}">${creatureArtSvg(enemy.art)}</div>
    <div class="enemy-name">${escapeHtml(enemy.name)}</div>
    <div class="hp-bar enemy-hp"><span class="hp-fill" style="width:${hpPct}%"></span>
      <span class="hp-numbers">${enemy.hp}/${enemy.maxHp}</span>
      ${enemy.block > 0 ? `<span class="block-badge">🛡 ${enemy.block}</span>` : ""}
    </div>
    ${chipsHtml(enemy)}
  </div>`;
}

export function combatScreenHtml(state) {
  const combat = state.combat;
  const enemies = combat.enemies;
  const incoming = totalIncomingDamage(combat);
  const hand = combat.hand;
  const mid = (hand.length - 1) / 2;
  const handHtml = hand.map((card, i) => {
    const fx = cardFx(card);
    const rot = (i - mid) * 3.6;
    const lift = Math.abs(i - mid) * 7;
    return cardHtml(card, {
      action: "play-card",
      keyLabel: String(i + 1),
      unplayable: fx.cost > combat.energy || combat.busy,
      selected: combat.pendingUid === card.uid,
      style: `--fan-r:${rot}deg;--fan-y:${lift}px;z-index:${10 + i}`,
    });
  }).join("");
  const orbs = [];
  for (let i = 0; i < Math.max(combat.maxEnergy, combat.energy); i++) {
    orbs.push(`<span class="energy-orb ${i < combat.energy ? "orb-full" : "orb-empty"}">${i < combat.energy ? "◆" : "◇"}</span>`);
  }
  const powerNames = {
    tidewall: "🎶 Tidewall Hymn", saltbrand: "🧂 Saltbrand",
    echochamber: "🔁 Echo Chamber", foamheart: "💛 Foam Heart",
    deepres: "🔊 Deep Resonance", choirnine: "👥 Choir of Nine",
  };
  const powers = Object.entries(combat.powers).filter(([, n]) => n > 0)
    .map(([id, n]) => `<span class="power-chip" title="Active power">${escapeHtml(powerNames[id] || id)} ${n}</span>`).join("");
  const playerChips = chipsHtml({
    brine: combat.brine, vuln: combat.vuln, weak: combat.weak,
    resonance: combat.resonance, tempo: combat.tempo,
  });
  return `<section class="screen combat-screen ${state.shake ? "screen-shake" : ""}">
    <div class="battlefield">
      <div class="tower-arches"></div>
      <div class="combat-banner">${combat.pendingUid
        ? "Choose a target — click an enemy (Esc to cancel)"
        : escapeHtml(state.message || "")}</div>
      <div class="player-stand">
        <div class="player-art">${creatureArtSvg("keeper")}</div>
        <div class="enemy-name">Bell-Keeper (you)</div>
        <div class="hp-bar player-hp"><span class="hp-fill" style="width:${Math.max(0, (state.hp / state.maxHp) * 100)}%"></span>
          <span class="hp-numbers">${state.hp}/${state.maxHp}</span>
          ${combat.block > 0 ? `<span class="block-badge">🛡 ${combat.block}</span>` : ""}
        </div>
        ${playerChips}
        ${powers ? `<div class="power-row">${powers}</div>` : ""}
      </div>
      <div class="enemy-row enemy-count-${enemies.length}">
        ${enemies.map((e, i) => enemyHtml(state, e, i, enemies.length)).join("")}
      </div>
      <div class="turn-label">Turn ${combat.turn} · ${escapeHtml(combat.title || "Battle")}</div>
    </div>
    <div class="combat-bottom">
      <div class="energy-panel" title="Energy: spend it to play cards, refills each turn">
        <div class="energy-orbs">${orbs.join("")}</div>
        <div class="energy-text">ENERGY <b>${combat.energy}/${combat.maxEnergy}</b></div>
      </div>
      <div class="hand-fan">${handHtml || '<div class="empty-hand">No cards in hand</div>'}</div>
      <div class="pile-panel">
        <button type="button" class="pile-button" data-action="view-pile" data-pile="draw" title="Draw pile">🂠 Draw <b>${combat.drawPile.length}</b></button>
        <button type="button" class="pile-button" data-action="view-pile" data-pile="discard" title="Discard pile">♻ Discard <b>${combat.discardPile.length}</b></button>
        <button type="button" class="pile-button" data-action="view-pile" data-pile="exhaust" title="Exhaust pile (gone this combat)">✦ Exhaust <b>${combat.exhaustPile.length}</b></button>
        <button type="button" class="end-turn-button" data-action="end-turn" ${combat.busy ? "disabled" : ""}>
          END TURN <span class="end-turn-key">E</span>
          <span class="incoming-note">${incoming > 0 ? "⚔ incoming " + incoming : "no attack incoming"}</span>
        </button>
      </div>
    </div>
  </section>`;
}

// --- map screen ------------------------------------------------------------
export function mapScreenHtml(state) {
  const map = state.map;
  const available = new Set(availableNodeIds(map, state.currentNodeId));
  let lines = "";
  for (const column of map.columns) {
    for (const node of column) {
      const from = mapNodePosition(node);
      for (const linkId of node.links) {
        const target = findMapNode(map, linkId);
        if (!target) continue;
        const to = mapNodePosition(target);
        const travelled = node.visited && target.visited;
        const open = node.id === state.currentNodeId || (state.currentNodeId == null && node.col === 0);
        lines += `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" class="map-line ${travelled ? "line-travelled" : open ? "line-open" : ""}"/>`;
      }
    }
  }
  let nodes = "";
  for (const column of map.columns) {
    for (const node of column) {
      const pos = mapNodePosition(node);
      const type = NODE_TYPES[node.type];
      const isAvailable = available.has(node.id) && !node.visited;
      const isCurrent = node.id === state.currentNodeId;
      const cls = ["map-node", "node-" + node.type];
      if (node.visited) cls.push("node-visited");
      if (isAvailable) cls.push("node-available");
      if (isCurrent) cls.push("node-current");
      if (node.type === "boss") cls.push("node-boss");
      nodes += `<button type="button" class="${cls.join(" ")}" style="left:${pos.x}px;top:${pos.y}px"
          ${isAvailable ? `data-action="choose-node" data-id="${node.id}"` : "disabled"}
          title="${type.label}: ${type.blurb}">
          <span class="node-icon">${node.visited && !isCurrent ? "✓" : type.icon}</span>
          <span class="node-label">${type.label}</span>
        </button>`;
    }
  }
  const legend = Object.entries(NODE_TYPES).map(([key, t]) =>
    `<span class="legend-item node-${key}"><span class="legend-icon">${t.icon}</span> ${t.label}</span>`).join("");
  return `<section class="screen map-screen">
    <h1 class="screen-title">Chart your descent</h1>
    <p class="screen-subtitle">${escapeHtml(state.message || "Pick a glowing room. Every road ends at the Ninth Bell — ring it, or join the choir.")}</p>
    <div class="map-panel">
      <svg class="map-lines" viewBox="0 0 1120 470" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
      <div class="map-depth-labels"><span>SURFACE</span><span>THE DEEP →</span></div>
    </div>
    <div class="map-legend">${legend}</div>
  </section>`;
}

// --- reward / draft screen -------------------------------------------------
export function rewardScreenHtml(state) {
  const reward = state.reward;
  const relic = reward.relicId ? RELIC_BY_ID[reward.relicId] : null;
  const cards = reward.choices.map((instance) =>
    cardHtml(instance, { action: "take-reward-card", big: true })).join("");
  return `<section class="screen reward-screen">
    <h1 class="screen-title">${escapeHtml(reward.title || "Victory!")}</h1>
    <p class="screen-subtitle">Spoils: <b class="gold-text">◉ ${reward.gold} gold</b>${reward.potionId ? ` · 🧪 ${escapeHtml(POTION_BY_ID[reward.potionId].name)}` : ""}</p>
    ${relic ? `<div class="relic-banner">${cardArtGlyph(relic.icon)} <b>${escapeHtml(relic.name)}</b> — ${escapeHtml(relic.text)}</div>` : ""}
    <h2 class="draft-heading">Draft 1 card into your deck (${state.deck.length} cards)</h2>
    <div class="draft-row">${cards}</div>
    <button type="button" class="secondary-button" data-action="skip-reward">Skip — keep the deck lean</button>
  </section>`;
}

// --- shop screen -----------------------------------------------------------
export function shopScreenHtml(state) {
  const shop = state.shop;
  const cards = shop.cards.map((entry) => entry.sold
    ? `<div class="shop-sold">SOLD</div>`
    : cardHtml(entry.card, { action: "buy-card", price: entry.price })).join("");
  const relic = shop.relicId && !shop.relicSold ? RELIC_BY_ID[shop.relicId] : null;
  const potion = shop.potionId && !shop.potionSold ? POTION_BY_ID[shop.potionId] : null;
  return `<section class="screen shop-screen">
    <h1 class="screen-title">The Ferryman's Salvage</h1>
    <p class="screen-subtitle">"Gold spends the same drowned or dry, keeper." &nbsp; You carry <b class="gold-text">◉ ${state.gold}</b>. ${escapeHtml(state.message || "")}</p>
    <div class="draft-row shop-row">${cards}</div>
    <div class="shop-services">
      ${relic ? `<button type="button" class="service-button" data-action="buy-relic">${cardArtGlyph(relic.icon)} <b>${escapeHtml(relic.name)}</b><small>${escapeHtml(relic.text)}</small><span class="price-tag">◉ ${shop.relicPrice}</span></button>` : ""}
      ${potion ? `<button type="button" class="service-button" data-action="buy-potion">🧪 <b>${escapeHtml(potion.name)}</b><small>${escapeHtml(potion.text)}</small><span class="price-tag">◉ ${shop.potionPrice}</span></button>` : ""}
      ${shop.removeAvailable ? `<button type="button" class="service-button" data-action="buy-remove">✂ <b>Cut a card</b><small>Remove 1 card from your deck forever.</small><span class="price-tag">◉ ${shop.removePrice}</span></button>` : ""}
      <button type="button" class="primary-button" data-action="leave-shop">Back to the chart →</button>
    </div>
  </section>`;
}

// --- rest screen -----------------------------------------------------------
export function restScreenHtml(state) {
  if (state.restMode === "upgrade") {
    const upgradable = state.deck.filter((c) => !c.up);
    return `<section class="screen rest-screen">
      <h1 class="screen-title">Tune a card</h1>
      <p class="screen-subtitle">Choose a card to upgrade (+) for the rest of the run.</p>
      <div class="deck-grid">${upgradable.map((c) => cardHtml(c, { action: "upgrade-card" })).join("") || "<p>Every card is already tuned.</p>"}</div>
      <button type="button" class="secondary-button" data-action="rest-back">Back</button>
    </section>`;
  }
  if (state.restMode === "remove") {
    return `<section class="screen rest-screen">
      <h1 class="screen-title">Cut a card</h1>
      <p class="screen-subtitle">Choose a card to remove from your deck forever.</p>
      <div class="deck-grid">${state.deck.map((c) => cardHtml(c, { action: "remove-card" })).join("")}</div>
    </section>`;
  }
  const healAmt = Math.floor(state.maxHp * 0.3);
  return `<section class="screen rest-screen">
    <div class="rest-art">🔥</div>
    <h1 class="screen-title">A dry ledge</h1>
    <p class="screen-subtitle">For once, the water is below your boots. The bells sound almost kind.</p>
    <div class="choice-row">
      <button type="button" class="choice-button" data-action="rest-heal">♥ Rest<small>Heal ${healAmt} HP (${state.hp}/${state.maxHp})</small></button>
      <button type="button" class="choice-button" data-action="rest-upgrade">🔔 Tune<small>Upgrade 1 card in your deck</small></button>
    </div>
  </section>`;
}

// --- event / treasure screens ----------------------------------------------
export function eventScreenHtml(state) {
  const event = state.event;
  return `<section class="screen event-screen">
    <div class="event-art">${event.glyph}</div>
    <h1 class="screen-title">${escapeHtml(event.title)}</h1>
    <p class="event-text">${escapeHtml(event.text)}</p>
    <div class="choice-column">
      ${event.choices.map((choice, i) =>
        `<button type="button" class="choice-button wide" data-action="event-choice" data-index="${i}">${escapeHtml(choice.label)}<small>${escapeHtml(choice.detail)}</small></button>`).join("")}
    </div>
  </section>`;
}

// --- title & summary -------------------------------------------------------
export function titleScreenHtml(state) {
  return `<section class="screen title-screen">
    <div class="title-bell">${creatureArtSvg("ninthbell")}</div>
    <h1 class="game-title">THE NINTH TIDE</h1>
    <p class="game-subtitle">Deck of the Drowned Bells — a roguelike deckbuilder</p>
    <p class="title-blurb">You are the last bell-keeper of a flooded tower. Descend room by room,
      draft chimes, tides and salt into your deck, read the drowned choir's intents,
      and ring the Ninth Bell before the water takes your name.</p>
    <div class="title-actions">
      <button type="button" class="primary-button huge" data-action="start-run">▶ &nbsp;Begin the descent</button>
      <button type="button" class="secondary-button" data-action="toggle-help">How to play</button>
    </div>
    <div class="seed-row">
      <label>Run seed <input id="seed-input" type="text" value="${escapeHtml(state.seedText)}" maxlength="24"></label>
      <button type="button" class="secondary-button" data-action="start-seeded">Start with this seed</button>
    </div>
    <p class="title-controls">Mouse or keys 1–9 to play cards · E ends the turn · click an enemy to target it</p>
  </section>`;
}

export function summaryScreenHtml(state) {
  const s = state.stats;
  const won = state.screen === "victory";
  return `<section class="screen summary-screen">
    <div class="summary-art">${creatureArtSvg(won ? "keeper" : "wraith")}</div>
    <h1 class="screen-title ${won ? "victory-title" : "defeat-title"}">${won ? "🔔 The Ninth Bell rings!" : "The tide takes another keeper"}</h1>
    <p class="screen-subtitle">${won
      ? "Dawn breaks over a draining tower. The choir, at last, is only singing."
      : "Your cards drift down through green water. Somewhere below, a bell tolls once."}</p>
    <div class="stats-grid">
      <div class="stat-box"><b>${s.floors}</b><small>rooms cleared</small></div>
      <div class="stat-box"><b>${state.deck.length}</b><small>cards in deck</small></div>
      <div class="stat-box"><b>${s.damageDealt}</b><small>damage dealt</small></div>
      <div class="stat-box"><b>${s.kills}</b><small>choir silenced</small></div>
      <div class="stat-box"><b>${s.cardsPlayed}</b><small>cards played</small></div>
      <div class="stat-box"><b>${escapeHtml(state.seedText)}</b><small>run seed</small></div>
    </div>
    <div class="title-actions">
      <button type="button" class="primary-button huge" data-action="start-run">▶ &nbsp;Descend again</button>
      <button type="button" class="secondary-button" data-action="go-title">Title</button>
    </div>
  </section>`;
}

// --- overlays --------------------------------------------------------------
export function pileViewerHtml(state) {
  if (!state.viewingPile) return "";
  let cards = [];
  let title = "";
  if (state.viewingPile === "deck") { cards = state.deck; title = "Your deck"; }
  else if (state.combat) {
    if (state.viewingPile === "draw") { cards = state.combat.drawPile; title = "Draw pile"; }
    if (state.viewingPile === "discard") { cards = state.combat.discardPile; title = "Discard pile"; }
    if (state.viewingPile === "exhaust") { cards = state.combat.exhaustPile; title = "Exhaust pile"; }
  }
  const sorted = cards.slice().sort((a, b) => cardDisplayName(a).localeCompare(cardDisplayName(b)));
  return `<div class="overlay" data-action="close-overlay">
    <div class="overlay-panel">
      <h2>${title} (${cards.length})</h2>
      <div class="deck-grid small-grid">${sorted.map((c) => cardHtml(c, {})).join("") || "<p>Empty.</p>"}</div>
      <button type="button" class="secondary-button" data-action="close-overlay">Close</button>
    </div>
  </div>`;
}

export function helpOverlayHtml(state) {
  if (!state.helpOpen) return "";
  return `<div class="overlay" data-action="close-overlay">
    <div class="overlay-panel help-panel">
      <h2>How to play</h2>
      <ul class="help-list">
        <li><b>Goal:</b> cross the chart of rooms and defeat <b>The Ninth Bell</b> at the far right.</li>
        <li><b>Combat:</b> you have <b>3 Energy</b> ◆ each turn and draw 5 cards. Click a card (or press 1–9) to play it; click an enemy to aim attacks.</li>
        <li><b>Intents:</b> the badge above each enemy shows exactly what it will do — ⚔ attack, 🛡 defend, ▲ buff, ✦ hex, ♟ summon. Plan around them, then press <b>E</b> to end your turn.</li>
        <li><b>Block</b> 🛡 absorbs damage and fades at the start of your turn. <b>Brine</b> 🧂 ticks damage through Block. <b>Vulnerable</b> ◎ takes +50% damage; <b>Weak</b> ↓ deals −25%.</li>
        <li><b>Resonance</b> 🔔 adds damage to every hit; <b>Tempo</b> ≋ adds Block to every guard. Combine them with multi-hit and Block cards.</li>
        <li><b>Draft:</b> after each fight pick 1 of 3 cards (or skip). Elites drop <b>relics</b>; rest sites heal or upgrade; the ferryman sells cards for gold.</li>
        <li><b>Keywords:</b> Exhaust = gone for this combat. Retain = stays in hand. Ethereal = exhausts if unplayed.</li>
      </ul>
      <button type="button" class="secondary-button" data-action="close-overlay">Close</button>
    </div>
  </div>`;
}

// --- root ------------------------------------------------------------------
export function renderApp(state) {
  let screen = "";
  switch (state.screen) {
    case "title": screen = titleScreenHtml(state); break;
    case "map": screen = mapScreenHtml(state); break;
    case "combat": screen = combatScreenHtml(state); break;
    case "reward": screen = rewardScreenHtml(state); break;
    case "shop": screen = shopScreenHtml(state); break;
    case "rest": screen = restScreenHtml(state); break;
    case "event": screen = eventScreenHtml(state); break;
    case "victory": case "defeat": screen = summaryScreenHtml(state); break;
    default: screen = titleScreenHtml(state);
  }
  const showBar = state.screen !== "title";
  return `${showBar ? topBarHtml(state) : ""}${screen}
    <div id="floater-layer"></div>
    ${pileViewerHtml(state)}${helpOverlayHtml(state)}`;
}

export function combatAliveCount(state) {
  return state.combat ? livingEnemies(state.combat).length : 0;
}
