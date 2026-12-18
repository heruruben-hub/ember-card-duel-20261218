// Boot, input (mouse + keyboard), turn flow and screenshot states.
import { newDuel, playCard, foeTurn, startHeroTurn, say } from "./engine.js";
import { render, showTitle, showHelp, showEnd, hideOverlay, floater, els } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { cardById } from "./cards.js";

let state = newDuel(20261218);
const ui = { selected: null, busy: false };

function draw() { render(state, ui); }

function announceEvent() {
  const e = state.lastEvent;
  if (!e) return;
  const side = e.who === state.foe.name ? "foe" : "hero";
  if (e.type === "hit") { floater(e.amount > 0 ? `−${e.amount} ♥` : "Blocked!", side, "hurt"); sfx.hit(); }
  if (e.type === "heal") { floater(`+${e.amount} ♥`, side, "heal"); sfx.heal(); }
  if (e.type === "shield" && e.amount > 0) { floater(`⛨ +${e.amount}`, side, "shield"); sfx.shield(); }
  state.lastEvent = null;
}

function afterAction() {
  announceEvent();
  draw();
  if (state.phase === "won" || state.phase === "lost") {
    setTimeout(() => { showEnd(state); (state.phase === "won" ? sfx.win : sfx.lose)(); wireOverlay(); }, 650);
  }
}

function tryPlay(uid) {
  if (ui.busy || state.phase !== "hero") return;
  const before = state.stats.combos;
  const res = playCard(state, state.hero, state.foe, uid);
  if (!res.ok) { sfx.denied(); say(state, `Cannot play that — ${res.why}.`); draw(); return; }
  sfx.play();
  if (state.stats.combos > before) setTimeout(() => sfx.combo(), 180);
  ui.selected = null;
  afterAction();
}

function endTurn() {
  if (ui.busy || state.phase !== "hero") return;
  ui.busy = true;
  state.phase = "foe";
  draw();
  setTimeout(() => {
    const played = foeTurn(state);
    if (played.length) sfx.play();
    afterAction();
    if (state.phase === "won" || state.phase === "lost") { ui.busy = false; return; }
    setTimeout(() => {
      startHeroTurn(state);
      ui.busy = false;
      sfx.deal();
      afterAction();
    }, 900);
  }, 750);
}

function startDuel(seed) {
  state = newDuel(seed ?? (Date.now() % 100000));
  state.phase = "hero";
  ui.selected = null; ui.busy = false;
  hideOverlay();
  sfx.deal();
  draw();
}

function wireOverlay() {
  const start = document.getElementById("start-btn");
  if (start) start.addEventListener("click", () => startDuel());
  const rematch = document.getElementById("rematch-btn");
  if (rematch) rematch.addEventListener("click", () => startDuel());
  const close = document.getElementById("close-help");
  if (close) close.addEventListener("click", () => {
    if (state.phase === "title") { showTitle(); wireOverlay(); }
    else hideOverlay();
  });
}

els.hand().addEventListener("click", (ev) => {
  const btn = ev.target.closest(".card");
  if (btn) tryPlay(btn.dataset.uid);
});
els.endTurn().addEventListener("click", endTurn);
document.getElementById("help-btn").addEventListener("click", () => { showHelp(); wireOverlay(); });
document.getElementById("mute-btn").addEventListener("click", (ev) => {
  setMuted(!isMuted());
  ev.currentTarget.textContent = isMuted() ? "♪ Sound off" : "♪ Sound on";
});

window.addEventListener("keydown", (ev) => {
  const key = ev.key.toLowerCase();
  if (key === "m") { document.getElementById("mute-btn").click(); return; }
  if (key === "h") { showHelp(); wireOverlay(); return; }
  if (key === "enter" || key === " ") {
    ev.preventDefault();
    if (state.phase === "title" || state.phase === "won" || state.phase === "lost") startDuel();
    else endTurn();
    return;
  }
  const n = Number.parseInt(key, 10);
  if (n >= 1 && n <= state.hero.hand.length) tryPlay(state.hero.hand[n - 1].uid);
});

// Screenshot states (?shot=cover|title|win|loss): deterministic, real renders
// of the same table a player sees, staged mid-duel for the cover.
function stageShot(kind) {
  state = newDuel(424242);
  if (kind === "title") { draw(); showTitle(); wireOverlay(); return; }
  state.phase = "hero";
  state.round = 4;
  state.hero.life = 22; state.hero.shield = 8; state.hero.thorns = 3;
  state.hero.energy = 4; state.hero.maxEnergy = 5;
  state.foe.life = 17; state.foe.shield = 5; state.foe.burn = 2; state.foe.burnTurns = 2;
  state.stats = { dealt: 19, taken: 8, combos: 3, cardsPlayed: 9 };
  state.suitsThisTurn = ["ember"];
  state.intent = { label: "Strike for ~9", detail: "ember suit · cost 2", kind: "strike", suit: "ember" };
  state.hero.hand = ["flame-arc", "tide-wall", "gale-step", "thorn-coat", "siphon-wave"]
    .map((id, i) => ({ ...cardById(id), uid: `shot-${i}` }));
  state.foe.hand = state.foe.hand.slice(0, 4);
  state.log = [
    "Resonance! ember echoes for +3 damage.",
    "You play Cinder Hex.",
    "Vexalia plays Tide Wall.",
    "Thorns bite back for 3.",
  ];
  if (kind === "win") { state.phase = "won"; state.foe.life = 0; state.hero.life = 14; draw(); showEnd(state); wireOverlay(); return; }
  if (kind === "loss") { state.phase = "lost"; state.hero.life = 0; state.foe.life = 11; draw(); showEnd(state); wireOverlay(); return; }
  draw();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
else { draw(); showTitle(); wireOverlay(); }
