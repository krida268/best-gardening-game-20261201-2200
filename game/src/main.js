// main.js — boot, game loop, and wiring for Glasshouse Almanac.
import { VIEW_W, VIEW_H } from './config.js';
import { createState } from './state.js';
import { drawGame, updateFx } from './render.js';
import { attachInput, updateGardener } from './input.js';
import { applyShotStaging } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const state = createState(seed);
const staged = applyShotStaging(state, params);
if (!staged) {
  state.screen = 'title';
}

attachInput(canvas, state);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) {
    state.time += dt;
    if (state.screen === 'play') updateGardener(state, dt);
    updateFx(state, dt);
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the browser console.
window.glasshouse = { state };
