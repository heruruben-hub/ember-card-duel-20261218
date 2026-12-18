# Emberfall Duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/heruruben-hub/ember-card-duel-20261218/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/heruruben-hub/ember-card-duel-20261218/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

An original turn-based card duel for [make.fun](https://make.fun): face
Vexalia, the Ash Oracle, with a 24-card deck across four suits — Ember ▲
(damage & burn), Tide ● (shield & heal), Gale ◆ (draw & energy) and Grove ✿
(thorns & venom).

- She **telegraphs her intent** every turn, so each hand is a decision:
  shield the strike, frost the finisher, or race her heal.
- **Resonance:** your second card of a suit in a turn echoes for a bonus.
- **Prism:** three different suits in one turn draws a card.
- Status effects: Shield, Burn, Venom, Thorns and Weakened.
- Mouse or keyboard (1–7 play a card, Enter ends the turn, M mute, H help),
  synthesized WebAudio sounds, no files and no network.

## Play

Serve `game/` with any static server and open `index.html`, e.g.
`python3 -m http.server -d game 8080`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`. Locally:
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed — see `LICENSE`.
