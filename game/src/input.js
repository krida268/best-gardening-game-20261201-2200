// input.js — keyboard and mouse. Clicking a plot walks the gardener there
// and uses the current tool on arrival; panels are clickable too.
import { CROPS, TOOLS } from './config.js';
import { plotAtPoint, plotRect, toolRect, seedRowRect, BUTTONS } from './render.js';
import { applyTool, buySeed, sellHarvest, endDay, dismissNight } from './garden.js';
import { createState } from './state.js';
import { playSound } from './audio.js';
import { spawnParticles, spawnFloater } from './render.js';

const heldKeys = new Set();

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function walkToPlot(state, plotIndex, useToolOnArrival) {
  const r = plotRect(plotIndex);
  const g = state.gardener;
  g.tx = r.x + r.w / 2;
  g.ty = r.y + r.h + 16;
  g.pendingPlot = useToolOnArrival ? plotIndex : -1;
  state.selectedPlot = plotIndex;
}

export function useToolAt(state, plotIndex) {
  const r = plotRect(plotIndex);
  const result = applyTool(state, plotIndex);
  playSound(state, result);
  const cx = r.x + r.w / 2;
  const cy = r.y + 30;
  if (result === 'plant') { spawnParticles(state, cx, cy, '#95d5b2', 10); spawnFloater(state, cx, cy - 18, 'Planted!', '#d8f3dc'); }
  if (result === 'water') { spawnParticles(state, cx, cy, '#4cc9f0', 12); spawnFloater(state, cx, cy - 18, 'Watered', '#caf0f8'); }
  if (result === 'harvest') { spawnParticles(state, cx, cy, '#ffd166', 14); spawnFloater(state, cx, cy - 18, '+1 harvest', '#ffd166'); }
  if (result === 'harvest-perfect') { spawnParticles(state, cx, cy, '#ffb703', 22); spawnFloater(state, cx, cy - 18, 'PERFECT!', '#ffb703'); }
  if (result === 'till') { spawnParticles(state, cx, cy, '#b08968', 8); }
  if (result === 'compost') { spawnParticles(state, cx, cy, '#74c69d', 9); spawnFloater(state, cx, cy - 18, 'Fed soil', '#d8f3dc'); }
  return result;
}

export function updateGardener(state, dt) {
  const g = state.gardener;
  let mx = 0;
  let my = 0;
  if (heldKeys.has('a') || heldKeys.has('arrowleft')) mx -= 1;
  if (heldKeys.has('d') || heldKeys.has('arrowright')) mx += 1;
  if (heldKeys.has('w') || heldKeys.has('arrowup')) my -= 1;
  if (heldKeys.has('s') || heldKeys.has('arrowdown')) my += 1;
  if (mx !== 0 || my !== 0) {
    g.pendingPlot = -1;
    const speed = 190;
    g.x = Math.max(30, Math.min(560, g.x + mx * speed * dt));
    g.y = Math.max(140, Math.min(570, g.y + my * speed * dt));
    g.tx = g.x;
    g.ty = g.y;
    if (mx !== 0) g.facing = mx > 0 ? 1 : -1;
    g.walking = true;
    const near = plotAtPoint(g.x, g.y - 40);
    if (near >= 0) state.selectedPlot = near;
    return;
  }
  const dx = g.tx - g.x;
  const dy = g.ty - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    const speed = 230;
    g.x += (dx / dist) * Math.min(dist, speed * dt);
    g.y += (dy / dist) * Math.min(dist, speed * dt);
    if (Math.abs(dx) > 2) g.facing = dx > 0 ? 1 : -1;
    g.walking = true;
  } else {
    g.walking = false;
    if (g.pendingPlot >= 0 && state.screen === 'play') {
      const plotIndex = g.pendingPlot;
      g.pendingPlot = -1;
      useToolAt(state, plotIndex);
    }
  }
}

function cycleSeed(state, dir) {
  const ids = CROPS.map((c) => c.id);
  let i = ids.indexOf(state.seedChoice);
  i = (i + dir + ids.length) % ids.length;
  state.seedChoice = ids[i];
  state.tool = 'seed';
  state.message = 'Seed pouch: ' + CROPS[i].name + ' (x' + state.seedInv[ids[i]] + ').';
}

export function attachInput(canvas, state) {
  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (canvas.width / rect.width),
      y: (ev.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (ev) => {
    const { x, y } = toGame(ev);
    state.hoverPlot = plotAtPoint(x, y);
  });

  canvas.addEventListener('mousedown', (ev) => {
    const { x, y } = toGame(ev);
    if (state.screen === 'title') {
      if (inside(x, y, BUTTONS.start)) { state.screen = 'play'; playSound(state, 'click'); }
      return;
    }
    if (state.screen === 'night') {
      if (inside(x, y, BUTTONS.nightOk)) { dismissNight(state); playSound(state, 'day'); }
      return;
    }
    if (state.screen === 'summary') {
      if (inside(x, y, BUTTONS.again)) {
        Object.assign(state, createState(state.seed + 1));
        state.screen = 'play';
        playSound(state, 'day');
      }
      return;
    }
    if (state.screen !== 'play') return;
    for (let i = 0; i < TOOLS.length; i++) {
      if (inside(x, y, toolRect(i))) {
        state.tool = TOOLS[i].id;
        state.message = TOOLS[i].name + ' in hand. ' + TOOLS[i].hint + '.';
        playSound(state, 'click');
        return;
      }
    }
    for (let i = 0; i < CROPS.length; i++) {
      if (inside(x, y, seedRowRect(i))) {
        const crop = CROPS[i];
        if (state.seedChoice === crop.id && state.tool === 'seed') {
          if (buySeed(state, crop.id)) playSound(state, 'buy'); else playSound(state, 'deny');
        } else {
          state.seedChoice = crop.id;
          state.tool = 'seed';
          state.message = crop.name + ' seed selected (x' + state.seedInv[crop.id] + '). Click again to buy one.';
          playSound(state, 'click');
        }
        return;
      }
    }
    if (inside(x, y, BUTTONS.sell)) {
      const r = sellHarvest(state);
      playSound(state, r.sold > 0 ? 'sell' : 'deny');
      if (r.sold > 0) spawnFloater(state, 700, 520, '+' + r.earned + ' coins', '#ffd166');
      return;
    }
    if (inside(x, y, BUTTONS.endDay)) {
      endDay(state);
      playSound(state, 'day');
      return;
    }
    const plotIndex = plotAtPoint(x, y);
    if (plotIndex >= 0) {
      const g = state.gardener;
      const r = plotRect(plotIndex);
      const dist = Math.hypot(g.x - (r.x + r.w / 2), g.y - (r.y + r.h));
      if (dist < 70) useToolAt(state, plotIndex);
      else walkToPlot(state, plotIndex, true);
    }
  });

  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    heldKeys.add(key);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) ev.preventDefault();
    if (state.screen === 'title') {
      if (key === 'enter' || key === ' ') { state.screen = 'play'; playSound(state, 'click'); }
      return;
    }
    if (state.screen === 'night') {
      if (key === 'enter' || key === ' ' || key === 'n') { dismissNight(state); playSound(state, 'day'); }
      return;
    }
    if (state.screen === 'summary') {
      if (key === 'enter' || key === ' ') {
        Object.assign(state, createState(state.seed + 1));
        state.screen = 'play';
        playSound(state, 'day');
      }
      return;
    }
    if (key === 'p') {
      state.screen = state.screen === 'pause' ? 'play' : 'pause';
      return;
    }
    if (key === 'm') { state.muted = !state.muted; state.message = state.muted ? 'Sound muted.' : 'Sound on.'; return; }
    if (state.screen !== 'play') return;
    const toolIndex = ['1', '2', '3', '4', '5'].indexOf(key);
    if (toolIndex >= 0) {
      state.tool = TOOLS[toolIndex].id;
      state.message = TOOLS[toolIndex].name + ' in hand.';
      playSound(state, 'click');
    } else if (key === 'q') cycleSeed(state, -1);
    else if (key === 'e') cycleSeed(state, 1);
    else if (key === ' ' || key === 'enter') {
      const near = plotAtPoint(state.gardener.x, state.gardener.y - 40);
      useToolAt(state, near >= 0 ? near : state.selectedPlot);
    } else if (key === 'n') {
      endDay(state);
      playSound(state, 'day');
    }
  });

  window.addEventListener('keyup', (ev) => {
    heldKeys.delete(ev.key.toLowerCase());
  });
}
