// events.js — mystery rooms of the flooded tower. Each event offers
// choices with a plain-language detail and an effect bag main.js applies:
// gold, hp, maxHp, card, relic, potion, upgrade, remove, or a fight.

export const EVENT_LIBRARY = [
  {
    id: "singing-well",
    glyph: "🕳️",
    title: "The Singing Well",
    text: "A round well in the floor hums a chord you almost remember. Something bright turns slowly far below, and the water is very clear, and very cold.",
    choices: [
      { label: "Reach in bare-handed", detail: "Lose 7 HP. Gain a random relic.", effect: { hp: -7, relic: true } },
      { label: "Lower your lantern", detail: "Gain 55 gold and a potion.", effect: { gold: 55, potion: true } },
      { label: "Sing back, softly", detail: "Heal 12 HP. The well approves.", effect: { hp: 12 } },
    ],
  },
  {
    id: "ferryman-ghost",
    glyph: "🚣",
    title: "The Ferryman's Ghost",
    text: "\"One fare,\" says the shape in the boat that is not there. \"A memory, a coin, or a song. I am not particular. The river is.\"",
    choices: [
      { label: "Pay 40 gold", detail: "Gain a rare card for your deck.", effect: { gold: -40, card: "rare" } },
      { label: "Give a memory", detail: "Remove a random card. Gain 70 gold.", effect: { remove: true, gold: 70 } },
      { label: "Sing the old rowing song", detail: "Upgrade a random card.", effect: { upgrade: true } },
    ],
  },
  {
    id: "bell-foundry",
    glyph: "🔨",
    title: "The Drowned Foundry",
    text: "Half-finished bells hang in green water, each one a note the tower never got to ring. The forge, impossibly, is still warm.",
    choices: [
      { label: "Reforge a card", detail: "Upgrade a random card and heal 6 HP.", effect: { upgrade: true, hp: 6 } },
      { label: "Melt down the smallest bell", detail: "Gain 85 gold.", effect: { gold: 85 } },
      { label: "Ring every bell at once", detail: "Fight an elite. It heard you.", effect: { fight: "elite" } },
    ],
  },
  {
    id: "salt-garden",
    glyph: "🧂",
    title: "The Salt Garden",
    text: "White crystals bloom from the pews like frost flowers. Eating one is said to show you the shape of the whole tower, briefly, from inside the water.",
    choices: [
      { label: "Eat a crystal", detail: "Gain 6 max HP and heal 6.", effect: { maxHp: 6, hp: 6 } },
      { label: "Harvest carefully", detail: "Gain 45 gold and a potion.", effect: { gold: 45, potion: true } },
      { label: "Leave an offering", detail: "Lose 25 gold. Gain an uncommon card.", effect: { gold: -25, card: "uncommon" } },
    ],
  },
  {
    id: "choir-rehearsal",
    glyph: "🎼",
    title: "A Rehearsal, Interrupted",
    text: "Rows of empty robes sway in the current, keeping time. The conductor's podium is vacant. The baton, still warm, rolls toward your boot.",
    choices: [
      { label: "Take the baton", detail: "Gain a random relic. Lose 5 HP to the cold.", effect: { relic: true, hp: -5 } },
      { label: "Conduct one verse", detail: "Gain an uncommon card. Heal 8 HP.", effect: { card: "uncommon", hp: 8 } },
      { label: "Back away slowly", detail: "Nothing happens. This time.", effect: {} },
    ],
  },
];

export function pickEvent(rng, seenIds) {
  const fresh = EVENT_LIBRARY.filter((e) => !seenIds.includes(e.id));
  return rng.pick(fresh.length ? fresh : EVENT_LIBRARY);
}
