// Rendering: builds the table, both fighters, both hands and the overlays
// (title / how-to / win / loss) from engine state. No game rules live here.
import { SUITS } from "./cards.js";
import { MAX_LIFE } from "./engine.js";

const $ = (id) => document.getElementById(id);
export const els = {
  foe: () => $("foe-zone"), hero: () => $("hero-zone"), hand: () => $("hand"),
  log: () => $("log"), intent: () => $("intent-box"), combo: () => $("combo-box"),
  overlay: () => $("overlay"), round: () => $("round-banner"),
  energy: () => $("energy-orb"), decks: () => $("deck-counts"), endTurn: () => $("end-turn"),
};

function statusChips(who) {
  const chips = [];
  if (who.shield > 0) chips.push(`<span class="chip shield-chip">⛨ Shield ${who.shield}</span>`);
  if (who.burnTurns > 0) chips.push(`<span class="chip burn-chip">▲ Burn ${who.burn}×${who.burnTurns}</span>`);
  if (who.venomTurns > 0) chips.push(`<span class="chip venom-chip">✿ Venom ${who.venom}×${who.venomTurns}</span>`);
  if (who.thorns > 0) chips.push(`<span class="chip thorn-chip">✿ Thorns ${who.thorns}</span>`);
  if (who.weakened > 0) chips.push(`<span class="chip frost-chip">● Weakened −${who.weakened}</span>`);
  return chips.join("");
}

function fighterHtml(who, side, state) {
  const pct = Math.max(0, Math.round((who.life / MAX_LIFE) * 100));
  const low = who.life <= 9 ? " low" : "";
  const portrait = side === "foe" ? "◉" : "▲";
  const backRow = side === "foe"
    ? `<div class="foe-hand" aria-label="Opponent hand">${who.hand.map(() => `<div class="card-back"><span>▲</span></div>`).join("")}</div>`
    : "";
  return `
  <div class="fighter ${side}${state.lastEvent && state.lastEvent.who === who.name && state.lastEvent.type === "hit" ? " shake" : ""}">
    <div class="portrait ${side}-portrait">${portrait}</div>
    <div class="fighter-info">
      <div class="fighter-name">${who.name} <small>${who.title}</small></div>
      <div class="life-bar"><div class="life-fill${low}" style="width:${pct}%"></div>
        <span class="life-text">♥ ${who.life} / ${MAX_LIFE}</span></div>
      <div class="chips">${statusChips(who) || '<span class="chip dim">no effects</span>'}</div>
    </div>
    ${backRow}
  </div>`;
}

export function cardHtml(card, index, playable, selected) {
  const suit = SUITS[card.suit];
  return `
  <button type="button" class="card suit-${card.suit}${playable ? " playable" : " unplayable"}${selected ? " selected" : ""}"
      data-uid="${card.uid}" style="--hue:${suit.hue};--deep:${suit.deep}" aria-label="${card.name}, cost ${card.cost}">
    <span class="card-top"><span class="cost">${card.cost}</span><span class="suit-glyph">${suit.glyph}</span></span>
    <span class="card-art">${suit.glyph}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-suit">${suit.name} · ${suit.job}</span>
    <span class="card-text">${card.text}</span>
    <span class="card-key">${index + 1}</span>
  </button>`;
}

export function render(state, ui) {
  els.round().textContent = `Round ${state.round} · Damage dealt ${state.stats.dealt} · Combos ${state.stats.combos}`;
  els.foe().innerHTML = fighterHtml(state.foe, "foe", state);
  els.hero().innerHTML = fighterHtml(state.hero, "hero", state);
  els.log().innerHTML = state.log.map((l, i) => `<div class="${i === 0 ? "log-new" : "log-old"}">${l}</div>`).join("");
  const intent = state.intent;
  els.intent().innerHTML = intent
    ? `<div class="intent-title">👁 Vexalia intends</div><div class="intent-label">${intent.label}</div><div class="intent-detail">${intent.detail}</div>`
    : "";
  const suits = state.suitsThisTurn;
  els.combo().innerHTML = suits.length
    ? `<div class="combo-title">This turn</div><div class="combo-suits">${suits.map((s) => `<span style="color:${SUITS[s].hue}">${SUITS[s].glyph} ${SUITS[s].name}</span>`).join(" → ")}</div>
       <div class="combo-hint">${new Set(suits).size < 3 ? "2nd of a suit = Resonance · 3 suits = Prism draw" : "Prism complete!"}</div>`
    : `<div class="combo-title">Combos</div><div class="combo-hint">2nd card of a suit = <b>Resonance</b> bonus<br>3 different suits = <b>Prism</b> draw 1</div>`;
  els.energy().innerHTML = `<span class="energy-num">${state.hero.energy}</span><span class="energy-label">Energy</span>
    <span class="energy-pips">${Array.from({ length: state.hero.maxEnergy }, (_, i) => `<i class="${i < state.hero.energy ? "on" : ""}"></i>`).join("")}</span>`;
  els.hand().innerHTML = state.hero.hand
    .map((c, i) => cardHtml(c, i, state.phase === "hero" && c.cost <= state.hero.energy, ui.selected === c.uid))
    .join("");
  els.decks().innerHTML = `Your deck ${state.hero.deck.length} · discard ${state.hero.discard.length}<br>Her deck ${state.foe.deck.length}`;
  els.endTurn().disabled = state.phase !== "hero";
  els.endTurn().textContent = state.phase === "foe" ? "Vexalia plays…" : "End turn ⏎";
}

export function floater(text, side, kind) {
  const host = $("floaters");
  const el = document.createElement("div");
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = side === "foe" ? "62%" : "38%";
  el.style.top = side === "foe" ? "16%" : "58%";
  host.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

const SUIT_LEGEND = Object.values(SUITS)
  .map((s) => `<span class="legend-suit" style="color:${s.hue}">${s.glyph} ${s.name}</span><small>${s.job}</small>`)
  .join("");

export function showTitle() {
  els.overlay().innerHTML = `
  <div class="panel title-panel">
    <div class="title-suits"><span style="color:#ff6a3d">▲</span><span style="color:#3db9ff">●</span><span style="color:#ffd23d">◆</span><span style="color:#57e389">✿</span></div>
    <h1>EMBERFALL<br>DUEL</h1>
    <p class="tagline">A card duel of four suits against Vexalia, the Ash Oracle.<br>
    She telegraphs every plan — read her intent, answer with Resonance.</p>
    <div class="legend">${SUIT_LEGEND}</div>
    <button id="start-btn" class="big-btn" type="button">▶ Begin the duel</button>
    <p class="keys">Mouse: click a card · Keys <b>1–7</b> play · <b>Enter</b> end turn · <b>M</b> mute · <b>H</b> help</p>
  </div>`;
  els.overlay().classList.add("show");
}

export function showHelp() {
  els.overlay().innerHTML = `
  <div class="panel">
    <h2>How to play</h2>
    <ul class="rules">
      <li>Both duelists start at <b>30 ♥</b>. Reduce Vexalia to 0 before she does the same to you.</li>
      <li>Each turn you gain <b>Energy</b> (grows to 6) and draw 2. Cards cost the number in their corner.</li>
      <li><b>Shield ⛨</b> soaks damage, then halves each turn. <b>Burn/Venom</b> tick, <b>Thorns</b> bite attackers, <b>Weakened</b> blunts the next hit.</li>
      <li><b>Resonance:</b> your 2nd card of the same suit in a turn echoes (+3 damage or +4 Shield).</li>
      <li><b>Prism:</b> three different suits in one turn draws a card.</li>
      <li>Vexalia's <b>intent 👁</b> is always shown — shield her strikes, frost her finishers, race her heals.</li>
    </ul>
    <button id="close-help" class="big-btn" type="button">Back to the table</button>
  </div>`;
  els.overlay().classList.add("show");
}

export function showEnd(state) {
  const won = state.phase === "won";
  els.overlay().innerHTML = `
  <div class="panel end-panel ${won ? "won" : "lost"}">
    <div class="end-glyph">${won ? "▲" : "●"}</div>
    <h1>${won ? "VICTORY!" : "DEFEAT"}</h1>
    <p class="tagline">${won
      ? "Vexalia's ash scatters across the table. The ember still burns — yours."
      : "The Ash Oracle collects your last ember. Shuffle up and answer her intent."}</p>
    <div class="end-stats">
      <div><b>${state.round}</b><small>rounds</small></div>
      <div><b>${state.stats.dealt}</b><small>damage dealt</small></div>
      <div><b>${state.stats.combos}</b><small>combos</small></div>
      <div><b>${state.hero.life} ♥</b><small>life left</small></div>
    </div>
    <button id="rematch-btn" class="big-btn" type="button">↻ Rematch</button>
    <p class="keys">Press <b>Enter</b> for a rematch</p>
  </div>`;
  els.overlay().classList.add("show");
}

export function hideOverlay() {
  els.overlay().classList.remove("show");
  els.overlay().innerHTML = "";
}
