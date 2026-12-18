// Card catalogue for Emberfall Duel: four original suits, each with its own
// colour, shape and job, so a card reads at a glance across the table.

export const SUITS = {
  ember: { name: "Ember", glyph: "▲", hue: "#ff6a3d", deep: "#7a2410", job: "damage & burn" },
  tide:  { name: "Tide",  glyph: "●", hue: "#3db9ff", deep: "#0d3d63", job: "shield & heal" },
  gale:  { name: "Gale",  glyph: "◆", hue: "#ffd23d", deep: "#6b4d05", job: "draw & energy" },
  grove: { name: "Grove", glyph: "✿", hue: "#57e389", deep: "#14532d", job: "thorns & venom" },
};

// kind: strike | guard | heal | draw | surge | burn | venom | thorns | frost | drain
export const CARD_LIBRARY = [
  { id: "ember-jab",    name: "Ember Jab",     suit: "ember", cost: 1, kind: "strike", power: 5,  text: "Deal 5 damage." },
  { id: "flame-arc",    name: "Flame Arc",     suit: "ember", cost: 2, kind: "strike", power: 9,  text: "Deal 9 damage." },
  { id: "cinder-hex",   name: "Cinder Hex",    suit: "ember", cost: 1, kind: "burn",   power: 3,  text: "Deal 3, and Burn 2 for 2 turns." },
  { id: "magma-fist",   name: "Magma Fist",    suit: "ember", cost: 3, kind: "strike", power: 14, text: "Deal 14 damage." },
  { id: "ash-veil",     name: "Ash Veil",      suit: "ember", cost: 1, kind: "guard",  power: 6,  text: "Gain 6 Shield." },
  { id: "tide-wall",    name: "Tide Wall",     suit: "tide",  cost: 1, kind: "guard",  power: 8,  text: "Gain 8 Shield." },
  { id: "deep-current", name: "Deep Current",  suit: "tide",  cost: 2, kind: "guard",  power: 13, text: "Gain 13 Shield." },
  { id: "spring-mend",  name: "Spring Mend",   suit: "tide",  cost: 2, kind: "heal",   power: 8,  text: "Heal 8 life." },
  { id: "frost-bite",   name: "Frost Bite",    suit: "tide",  cost: 1, kind: "frost",  power: 4,  text: "Deal 4. Foe's next hit −4." },
  { id: "siphon-wave",  name: "Siphon Wave",   suit: "tide",  cost: 2, kind: "drain",  power: 6,  text: "Deal 6 and heal 4." },
  { id: "gale-step",    name: "Gale Step",     suit: "gale",  cost: 0, kind: "draw",   power: 2,  text: "Draw 2 cards." },
  { id: "tailwind",     name: "Tailwind",      suit: "gale",  cost: 0, kind: "surge",  power: 2,  text: "Gain 2 Energy." },
  { id: "sky-lance",    name: "Sky Lance",     suit: "gale",  cost: 2, kind: "strike", power: 8,  text: "Deal 8. Draw 1 card.", bonusDraw: 1 },
  { id: "storm-fan",    name: "Storm Fan",     suit: "gale",  cost: 1, kind: "strike", power: 4,  text: "Deal 4. Gain 1 Energy.", bonusEnergy: 1 },
  { id: "second-wind",  name: "Second Wind",   suit: "gale",  cost: 1, kind: "heal",   power: 5,  text: "Heal 5. Draw 1 card.", bonusDraw: 1 },
  { id: "thorn-coat",   name: "Thorn Coat",    suit: "grove", cost: 1, kind: "thorns", power: 3,  text: "Gain 3 Thorns, 5 Shield.", bonusShield: 5 },
  { id: "venom-seed",   name: "Venom Seed",    suit: "grove", cost: 1, kind: "venom",  power: 2,  text: "Deal 2, and Venom 3 for 2 turns." },
  { id: "root-snare",   name: "Root Snare",    suit: "grove", cost: 2, kind: "frost",  power: 7,  text: "Deal 7. Foe's next hit −4." },
  { id: "elder-bloom",  name: "Elder Bloom",   suit: "grove", cost: 3, kind: "heal",   power: 12, text: "Heal 12 life." },
  { id: "briar-spear",  name: "Briar Spear",   suit: "grove", cost: 2, kind: "strike", power: 10, text: "Deal 10 damage." },
];

const byId = new Map(CARD_LIBRARY.map((c) => [c.id, c]));
export function cardById(id) { return byId.get(id); }

// A 24-card duelling deck: cheap openers, a few finishers, every suit twice over.
export function buildDeck(rng) {
  const recipe = [
    "ember-jab", "ember-jab", "flame-arc", "cinder-hex", "magma-fist", "ash-veil",
    "tide-wall", "tide-wall", "deep-current", "spring-mend", "frost-bite", "siphon-wave",
    "gale-step", "tailwind", "sky-lance", "storm-fan", "second-wind", "gale-step",
    "thorn-coat", "venom-seed", "root-snare", "elder-bloom", "briar-spear", "thorn-coat",
  ];
  const deck = recipe.map((id, i) => ({ ...cardById(id), uid: `${id}-${i}` }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
