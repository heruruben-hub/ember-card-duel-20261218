// Duel engine: turns, energy, resonance combos, status effects and the
// opponent's readable intent. Pure state in, events out — render.js draws it.
import { buildDeck, seededRng } from "./cards.js";

export const MAX_LIFE = 30;

function fighter(name, title, deck) {
  return {
    name, title, life: MAX_LIFE, shield: 0, energy: 3, maxEnergy: 3,
    deck, hand: [], discard: [], burn: 0, burnTurns: 0,
    venom: 0, venomTurns: 0, thorns: 0, weakened: 0,
  };
}

export function newDuel(seed = Date.now() % 100000) {
  const rng = seededRng(seed);
  const state = {
    rng, round: 1, phase: "title", // title | hero | foe | won | lost
    hero: fighter("You", "Ember Knight", buildDeck(rng)),
    foe: fighter("Vexalia", "Ash Oracle", buildDeck(rng)),
    suitsThisTurn: [], log: [], intent: null,
    stats: { dealt: 0, taken: 0, combos: 0, cardsPlayed: 0 },
    lastEvent: null,
  };
  drawCards(state, state.hero, 5);
  drawCards(state, state.foe, 5);
  planIntent(state);
  say(state, "Vexalia shuffles a deck of ash and tide. Your move, Knight.");
  return state;
}

export function say(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 4);
}

export function drawCards(state, who, count) {
  for (let i = 0; i < count; i++) {
    if (who.hand.length >= 7) return;
    if (who.deck.length === 0) {
      who.deck = who.discard.splice(0);
      for (let k = who.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [who.deck[k], who.deck[j]] = [who.deck[j], who.deck[k]];
      }
      if (who.deck.length === 0) return;
    }
    who.hand.push(who.deck.pop());
  }
}

// Damage passes through Shield first; Thorns answer every direct hit.
export function dealDamage(state, attacker, defender, amount, label) {
  let dealt = amount;
  if (attacker && attacker.weakened > 0 && amount > 0) {
    dealt = Math.max(0, amount - attacker.weakened);
    attacker.weakened = 0;
  }
  const blocked = Math.min(defender.shield, dealt);
  defender.shield -= blocked;
  const through = dealt - blocked;
  defender.life = Math.max(0, defender.life - through);
  if (defender === state.foe) state.stats.dealt += through;
  if (defender === state.hero) state.stats.taken += through;
  state.lastEvent = { type: "hit", who: defender.name, amount: through, blocked, label };
  if (attacker && defender.thorns > 0 && through >= 0 && amount > 0) {
    attacker.life = Math.max(0, attacker.life - defender.thorns);
    say(state, `Thorns bite back for ${defender.thorns}.`);
  }
  return through;
}

function applyCard(state, actor, target, card) {
  const p = card.power;
  switch (card.kind) {
    case "strike": dealDamage(state, actor, target, p, card.name); break;
    case "guard": actor.shield += p; state.lastEvent = { type: "shield", who: actor.name, amount: p }; break;
    case "heal": actor.life = Math.min(MAX_LIFE, actor.life + p); state.lastEvent = { type: "heal", who: actor.name, amount: p }; break;
    case "draw": drawCards(state, actor, p); state.lastEvent = { type: "draw", who: actor.name, amount: p }; break;
    case "surge": actor.energy += p; state.lastEvent = { type: "energy", who: actor.name, amount: p }; break;
    case "burn": dealDamage(state, actor, target, p, card.name); target.burn = 2; target.burnTurns = 2; break;
    case "venom": dealDamage(state, actor, target, p, card.name); target.venom = 3; target.venomTurns = 2; break;
    case "frost": dealDamage(state, actor, target, p, card.name); target.weakened = 4; break;
    case "thorns": actor.thorns += p; actor.shield += card.bonusShield || 0; state.lastEvent = { type: "shield", who: actor.name, amount: card.bonusShield || 0 }; break;
    case "drain": dealDamage(state, actor, target, p, card.name); actor.life = Math.min(MAX_LIFE, actor.life + 4); break;
  }
  if (card.bonusDraw) drawCards(state, actor, card.bonusDraw);
  if (card.bonusEnergy) actor.energy += card.bonusEnergy;
}

// Resonance: the 2nd card of a suit in one turn strikes harder; playing
// three different suits in a turn draws a card (Prism). Combos reward hands.
export function playCard(state, actor, target, uid) {
  const idx = actor.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, why: "not in hand" };
  const card = actor.hand[idx];
  if (card.cost > actor.energy) return { ok: false, why: "not enough energy" };
  actor.hand.splice(idx, 1);
  actor.discard.push(card);
  actor.energy -= card.cost;
  if (actor === state.hero) state.stats.cardsPlayed++;
  applyCard(state, actor, target, card);
  say(state, actor === state.hero ? `You play ${card.name}.` : `${actor.name} plays ${card.name}.`);

  if (actor === state.hero) {
    const sameSuit = state.suitsThisTurn.filter((s) => s === card.suit).length;
    state.suitsThisTurn.push(card.suit);
    if (sameSuit === 1) {
      state.stats.combos++;
      if (card.kind === "strike" || card.kind === "burn" || card.kind === "venom" || card.kind === "frost" || card.kind === "drain") {
        dealDamage(state, actor, target, 3, "Resonance");
        say(state, `Resonance! ${card.suit} echoes for +3 damage.`);
      } else {
        actor.shield += 4;
        say(state, `Resonance! ${card.suit} echoes for +4 Shield.`);
      }
    }
    if (new Set(state.suitsThisTurn).size === 3 && state.suitsThisTurn.length === 3) {
      drawCards(state, actor, 1);
      state.stats.combos++;
      say(state, "Prism! Three suits in one turn — draw 1.");
    }
  }
  checkEnd(state);
  return { ok: true, card };
}

export function checkEnd(state) {
  if (state.foe.life <= 0 && state.phase !== "won") { state.phase = "won"; say(state, "Vexalia's ash scatters. You win the duel!"); }
  else if (state.hero.life <= 0 && state.phase !== "lost") { state.phase = "lost"; say(state, "Your ember gutters out…"); }
}

function tickStatus(state, who) {
  if (who.burnTurns > 0) { who.burnTurns--; dealDamage(state, null, who, who.burn, "Burn"); say(state, `${who.name} burns for ${who.burn}.`); }
  if (who.venomTurns > 0) { who.venomTurns--; who.life = Math.max(0, who.life - who.venom); say(state, `Venom drains ${who.name} for ${who.venom}.`); }
  checkEnd(state);
}

export function startHeroTurn(state) {
  state.round++;
  state.phase = "hero";
  state.suitsThisTurn = [];
  state.hero.shield = Math.floor(state.hero.shield / 2);
  state.hero.maxEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  state.hero.energy = state.hero.maxEnergy;
  tickStatus(state, state.hero);
  if (state.phase === "lost") return;
  drawCards(state, state.hero, 2);
  planIntent(state);
}

// The Oracle telegraphs her plan: her strongest affordable idea, shown as an
// intent the player can counter (shield the hit, frost the striker, race her).
export function planIntent(state) {
  const foe = state.foe;
  const affordable = foe.hand.filter((c) => c.cost <= foe.maxEnergy + 1);
  let best = null, bestScore = -1;
  for (const c of affordable) {
    let score = c.power - c.cost;
    if (foe.life <= 12 && c.kind === "heal") score += 9;
    if (state.hero.life <= 10 && (c.kind === "strike" || c.kind === "drain")) score += 7;
    if (c.kind === "guard" && foe.shield > 8) score -= 6;
    if (score > bestScore) { bestScore = score; best = c; }
  }
  if (!best) { state.intent = { label: "Gathering ash…", detail: "She will draw and wait.", kind: "wait" }; return; }
  const verbs = { strike: `Strike for ~${best.power}`, guard: `Raise ${best.power} Shield`, heal: `Heal ${best.power}`,
    burn: "Set you Burning", venom: "Seed Venom", frost: "Weaken your next hit", drain: "Drain your life",
    thorns: "Grow Thorns", draw: "Draw cards", surge: "Gather Energy" };
  state.intent = { label: verbs[best.kind] || best.name, detail: `${best.suit} suit · cost ${best.cost}`, kind: best.kind, suit: best.suit };
}

// Oracle's turn: greedy but readable — heal when hurt, finish when she can,
// otherwise spend energy on her best cards in intent order.
export function foeTurn(state) {
  state.phase = "foe";
  const foe = state.foe;
  foe.shield = Math.floor(foe.shield / 2);
  foe.maxEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  foe.energy = foe.maxEnergy;
  tickStatus(state, foe);
  if (state.phase === "won") return [];
  drawCards(state, foe, 2);
  const played = [];
  for (let guard = 0; guard < 6; guard++) {
    const options = foe.hand.filter((c) => c.cost <= foe.energy);
    if (!options.length) break;
    options.sort((a, b) => foeCardScore(state, b) - foeCardScore(state, a));
    const pick = options[0];
    if (foeCardScore(state, pick) < 1 && foe.energy > 0 && guard > 0) break;
    const res = playCard(state, foe, state.hero, pick.uid);
    if (!res.ok) break;
    played.push(pick);
    if (state.phase === "lost" || state.phase === "won") break;
  }
  return played;
}

function foeCardScore(state, c) {
  const foe = state.foe;
  let s = c.power - c.cost * 1.5;
  if (c.kind === "heal") s = foe.life <= 16 ? c.power : -2;
  if (c.kind === "guard") s = foe.shield >= 10 ? 0 : c.power * 0.8;
  if ((c.kind === "strike" || c.kind === "drain") && state.hero.life <= c.power) s += 20;
  if (c.kind === "draw" || c.kind === "surge") s = 3;
  return s;
}
