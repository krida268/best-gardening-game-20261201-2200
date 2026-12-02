// render.js — all drawing: season calendar, beds and crops at every stage,
// the gardener with the tool in hand, inventories, and overlay screens.
import {
  VIEW_W, VIEW_H, BEDS, PLOTS_PER_BED, CROPS, CROP_BY_ID, SEASONS, TOOLS,
  STAGE_NAMES, TOTAL_DAYS, weatherForDay,
} from './config.js';
import {
  stageOf, seasonIndex, todayWeather, calendarLabel, currentGoal, gardenRating,
  dayNumber, readyToPick, thirstyPlots,
} from './state.js';
import { sellPrice, tomorrowPrice, basketValue, comboBonus, frostTomorrow } from './garden.js';
import { drawPlantArt, drawFruitArt, drawRipeSparkle, drawThirstBadge } from './plants.js';

export const GARDEN_X = 14;
export const GARDEN_Y = 112;
export const BED_H = 104;
export const BED_GAP = 8;
export const PLOT_W = 86;
export const PLOT_H = 76;
export const PLOT_GAP = 6;
export const PANEL_X = 578;
export const PANEL_W = 432;

export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  return {
    x: GARDEN_X + 6 + col * (PLOT_W + PLOT_GAP),
    y: GARDEN_Y + bed * (BED_H + BED_GAP) + 22,
    w: PLOT_W,
    h: PLOT_H,
    bed,
    col,
  };
}

export function plotAtPoint(x, y) {
  for (let i = 0; i < BEDS * PLOTS_PER_BED; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

// Clickable rectangles shared with input.js.
export const BUTTONS = {
  endDay: { x: PANEL_X + 218, y: 538, w: 200, h: 40, label: 'END DAY  (N)' },
  sell: { x: PANEL_X + 14, y: 538, w: 190, h: 40, label: 'SELL HARVEST' },
  start: { x: 362, y: 468, w: 300, h: 52, label: 'START GARDENING' },
  nightOk: { x: 362, y: 492, w: 300, h: 46, label: 'BEGIN THE NEW DAY' },
  again: { x: 362, y: 512, w: 300, h: 48, label: 'START A NEW ALMANAC' },
};

export function toolRect(i) {
  return { x: PANEL_X + 14 + i * 82, y: 132, w: 76, h: 44 };
}

export function seedRowRect(i) {
  return { x: PANEL_X + 14, y: 200 + i * 23, w: PANEL_W - 28, h: 21 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || '600') + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawWeatherIcon(ctx, icon, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  if (icon === 'sun') {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
      ctx.lineTo(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85);
      ctx.stroke();
    }
  } else if (icon === 'rain') {
    ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.1, s * 0.38, 0, Math.PI * 2); ctx.arc(s * 0.25, -s * 0.15, s * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2f80ed';
    for (const dx of [-0.35, 0, 0.35]) {
      ctx.beginPath(); ctx.moveTo(dx * s, s * 0.25); ctx.lineTo(dx * s - 2, s * 0.6); ctx.stroke();
    }
  } else if (icon === 'frost') {
    ctx.strokeStyle = '#4cc9f0';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7); ctx.stroke();
    }
  } else {
    ctx.beginPath(); ctx.arc(-s * 0.22, 0, s * 0.36, 0, Math.PI * 2); ctx.arc(s * 0.24, -s * 0.08, s * 0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBackground(ctx, state) {
  const season = SEASONS[seasonIndex(state)];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 100, VIEW_W, VIEW_H - 100);
  // Glasshouse ribs.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(512, 700, 260 + i * 110, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  // Season specks: petals, sun motes, leaves, or snow.
  const t = state.frozen ? 2.4 : state.time;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + t * (6 + (i % 5) * 3)) % VIEW_W);
    const y = 110 + ((i * 97 + t * 9) % 500);
    ctx.fillStyle = season.accent;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(x, y, seasonIndex(state) === 3 ? 2.4 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawTopBar(ctx, state) {
  const season = SEASONS[seasonIndex(state)];
  ctx.fillStyle = '#1d3557';
  ctx.fillRect(0, 0, VIEW_W, 46);
  text(ctx, 'GLASSHOUSE ALMANAC', 16, 23, 19, '#ffffff', 'left', '800');
  text(ctx, calendarLabel(state), 316, 17, 15, '#ffd166', 'left', '800');
  // Almanac progress: 28 day pips under the calendar label.
  for (let d = 0; d < TOTAL_DAYS; d++) {
    ctx.fillStyle = d < state.dayIndex ? '#95d5b2' : d === state.dayIndex ? '#ffd166' : 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(320 + d * 7.4, 33, d === state.dayIndex ? 3.2 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'Day ' + dayNumber(state) + ' of 28', 536, 17, 12, '#caf0f8', 'left', '800');
  drawWeatherIcon(ctx, todayWeather(state).icon, 546, 33, 9, '#ffe8a3');
  text(ctx, todayWeather(state).label, 558, 33, 11.5, '#ffffff');
  // Coin purse.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(636, 23, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a6a00'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, state.coins + ' coins', 650, 23, 15, '#ffd166', 'left', '800');
  // Energy pips.
  text(ctx, 'Energy', 746, 23, 12, '#ffffff', 'left', '800');
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i < state.energy ? '#95d5b2' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(796 + i * 9, 23, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  const ready = readyToPick(state);
  if (ready > 0) {
    ctx.fillStyle = '#e63946';
    roundRect(ctx, 912, 10, 100, 26, 13); ctx.fill();
    text(ctx, ready + ' READY!', 962, 23, 13, '#ffffff', 'center', '800');
  } else {
    text(ctx, season.name + ' +60%', 1008, 23, 12, '#caf0f8', 'right');
  }
}

function drawCalendar(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, 12, 52, VIEW_W - 24, 54, 8);
  ctx.fill();
  text(ctx, 'SEASON CALENDAR', 22, 64, 12, '#1d3557', 'left', '800');
  const x0 = 22;
  const cellW = (VIEW_W - 44) / TOTAL_DAYS;
  for (let d = 0; d < TOTAL_DAYS; d++) {
    const x = x0 + d * cellW;
    const season = SEASONS[Math.floor(d / 7)];
    const isToday = d === state.dayIndex;
    ctx.fillStyle = isToday ? '#ffd166' : season.sky;
    roundRect(ctx, x + 1, 74, cellW - 2, 26, 4);
    ctx.fill();
    if (isToday) { ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2.5; ctx.stroke(); }
    drawWeatherIcon(ctx, weatherForDay(d, state.seed).icon, x + cellW / 2, 84, 7, '#1d3557');
    text(ctx, String((d % 7) + 1), x + cellW / 2, 96, 9, '#1d3557', 'center', '800');
  }
  // Season name chips above their weeks (Spring sits right of the title).
  for (let s = 0; s < 4; s++) {
    const chipX = s === 0 ? x0 + 5.2 * cellW : x0 + s * 7 * cellW + 3.5 * cellW;
    text(ctx, SEASONS[s].name.toUpperCase(), chipX, 64, 10, SEASONS[s].accent === '#ffb703' ? '#9a6a00' : '#1d3557', 'center', '800');
  }
}

function drawBeds(ctx, state) {
  const season = SEASONS[seasonIndex(state)];
  for (let bed = 0; bed < BEDS; bed++) {
    const y = GARDEN_Y + bed * (BED_H + BED_GAP);
    ctx.fillStyle = season.bed;
    roundRect(ctx, GARDEN_X, y, 552, BED_H, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(ctx, GARDEN_X, y + BED_H - 12, 552, 12, 6);
    ctx.fill();
    if (seasonIndex(state) === 3) {
      // Snow resting on the bed frame.
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      roundRect(ctx, GARDEN_X + 4, y + 1, 544, 7, 4);
      ctx.fill();
    }
    text(ctx, 'BED ' + (bed + 1), GARDEN_X + 10, y + 11, 11, '#fff3d6', 'left', '800');
    const bedPlots = state.plots.slice(bed * PLOTS_PER_BED, bed * PLOTS_PER_BED + PLOTS_PER_BED);
    const avgMoist = Math.round(bedPlots.reduce((a, p) => a + p.moisture, 0) / PLOTS_PER_BED);
    const bedReady = bedPlots.filter((p) => p.cropId && p.growth >= 1).length;
    text(ctx, 'soil moisture ' + avgMoist + '%' + (bedReady ? '  -  ' + bedReady + ' ripe' : ''), GARDEN_X + 546, y + 11, 11, '#ffe8a3', 'right', '700');
    // Season trim along the bed's top edge: blossom, sun motes, leaves, snow.
    const trimColors = ['#ff8fab', '#ffd166', '#e76f51', '#ffffff'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = trimColors[seasonIndex(state)];
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(GARDEN_X + 70 + i * 52 + (bed % 2) * 14, y + 5, seasonIndex(state) === 3 ? 3.4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  for (const plot of state.plots) {
    const r = plotRect(plot.index);
    const wet = plot.moisture / 100;
    ctx.fillStyle = plot.tilled || plot.cropId ? season.soil : '#9a7b5f';
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.fillStyle = season.soilWet;
    ctx.globalAlpha = wet * 0.75;
    roundRect(ctx, r.x, r.y + r.h * (1 - wet), r.w, r.h * wet, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    for (const fy of [0.3, 0.55, 0.8]) {
      ctx.beginPath(); ctx.moveTo(r.x + 6, r.y + r.h * fy); ctx.lineTo(r.x + r.w - 6, r.y + r.h * fy); ctx.stroke();
    }
    if (plot.cropId) {
      const stage = stageOf(plot);
      if (stage === 4) {
        // Ripe glow so ready crops pop from across the garden.
        ctx.fillStyle = 'rgba(255,209,102,0.28)';
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 10, 7);
        ctx.fill();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 10, 7); ctx.stroke();
      }
      drawPlantArt(ctx, plot, r.x + r.w / 2, r.y + 26, (state.frozen ? 2.4 : state.time) * 1.6 + plot.index);
      const crop = CROP_BY_ID[plot.cropId];
      text(ctx, crop.name, r.x + r.w / 2, r.y + 52, 10.5, '#ffffff', 'center', '800');
      text(ctx, stage === 4 ? 'MATURE - PICK!' : STAGE_NAMES[stage], r.x + r.w / 2, r.y + 63, 9.5, stage === 4 ? '#ffd166' : '#d8f3dc', 'center', '800');
      // Growth progress bar above the moisture bar.
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(r.x + 5, r.y + r.h - 10, r.w - 10, 3);
      ctx.fillStyle = stage === 4 ? '#ffd166' : '#95d5b2';
      ctx.fillRect(r.x + 5, r.y + r.h - 10, (r.w - 10) * Math.min(1, plot.growth), 3);
      if (stage === 4) drawRipeSparkle(ctx, r.x + r.w - 12, r.y + 12, (state.frozen ? 2.4 : state.time) + plot.index);
      if (stage < 4 && plot.moisture < crop.thirst * 0.55) drawThirstBadge(ctx, r.x + 12, r.y + 12);
      if (plot.moisture > 92) text(ctx, 'soggy', r.x + r.w - 22, r.y + 12, 9, '#caf0f8', 'center', '800');
    } else {
      text(ctx, plot.tilled ? 'tilled - plant seed' : 'untilled', r.x + r.w / 2, r.y + 38, 10.5, '#f5e6cc', 'center', '700');
      text(ctx, 'fertility ' + Math.round(plot.fertility), r.x + r.w / 2, r.y + 52, 9.5, '#ffe8a3', 'center');
    }
    // Moisture bar.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(r.x + 5, r.y + r.h - 5, r.w - 10, 3);
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(r.x + 5, r.y + r.h - 5, (r.w - 10) * wet, 3);
    if (plot.index === state.selectedPlot) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 8); ctx.stroke();
    } else if (plot.index === state.hoverPlot) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      roundRect(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 8); ctx.stroke();
    }
  }
  // Stage legend: how to read growth at a glance.
  const ly = GARDEN_Y + BEDS * (BED_H + BED_GAP) + 6;
  text(ctx, 'Growth:', GARDEN_X + 4, ly + 8, 12, '#1d3557', 'left', '800');
  STAGE_NAMES.forEach((name, i) => {
    const x = GARDEN_X + 66 + i * 98;
    ctx.fillStyle = i === 4 ? '#ffb703' : '#52b788';
    ctx.beginPath(); ctx.arc(x + 8, ly + 8, 6 + i * 1.6, 0, Math.PI * 2); ctx.fill();
    text(ctx, name, x + 20, ly + 8, 12, '#1d3557', 'left', '700');
  });
}

function drawToolInHand(ctx, state, hx, hy, facing) {
  const tool = state.tool;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(facing, 1);
  if (tool === 'can') {
    // The watering can, big and unmistakable, tilted mid-pour.
    ctx.save();
    ctx.rotate(state.wateringFx > 0 ? 0.28 : 0.05);
    ctx.fillStyle = '#2f80ed';
    roundRect(ctx, -6, -10, 36, 28, 6); ctx.fill();
    ctx.fillStyle = '#1d5fb8';
    roundRect(ctx, -6, -17, 36, 9, 4); ctx.fill();
    ctx.fillStyle = '#7fd1ff';
    roundRect(ctx, -6, 2, 36, 5, 2); ctx.fill();
    ctx.strokeStyle = '#1d5fb8'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(12, -15, 12, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#2f80ed'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(28, 3); ctx.lineTo(50, -10); ctx.stroke();
    ctx.fillStyle = '#7fd1ff';
    ctx.beginPath(); ctx.ellipse(55, -12, 8.5, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (state.wateringFx > 0) {
      // A visible arc of water from the rose head down to the soil.
      ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const t = ((state.frozen ? 0.4 : state.time * 1.8) + i * 0.14) % 1;
        const ax = 56 + t * 34;
        const ay = -8 + t * t * 46;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + 3, ay + 7);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(76,201,240,0.55)';
      ctx.beginPath(); ctx.ellipse(92, 42, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(202,240,248,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(92, 42, 12, 3, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(26, -14); ctx.stroke();
    ctx.fillStyle = '#adb5bd';
    ctx.beginPath(); ctx.moveTo(24, -16); ctx.lineTo(40, -10); ctx.lineTo(34, 0); ctx.lineTo(22, -6); ctx.closePath(); ctx.fill();
  } else if (tool === 'seed') {
    ctx.fillStyle = '#e9c46a';
    roundRect(ctx, -2, -10, 26, 28, 8); ctx.fill();
    ctx.strokeStyle = '#9a6a00'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(24, -6); ctx.stroke();
    ctx.fillStyle = CROP_BY_ID[state.seedChoice].fruit;
    ctx.beginPath(); ctx.arc(11, 6, 6, 0, Math.PI * 2); ctx.fill();
  } else if (tool === 'basket') {
    ctx.fillStyle = '#b08968';
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(30, -4); ctx.lineTo(24, 16); ctx.lineTo(2, 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7f5539'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(13, -4, 13, Math.PI, 0); ctx.stroke();
    const fruits = ['#ffb703', '#ff5d8f', '#90e0a8'];
    fruits.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(4 + i * 9, -6, 5.5, 0, Math.PI * 2); ctx.fill(); });
  } else { // compost bucket
    ctx.fillStyle = '#6a994e';
    ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(26, -8); ctx.lineTo(21, 16); ctx.lineTo(3, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#386641';
    ctx.beginPath(); ctx.ellipse(12, -8, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawGardener(ctx, state) {
  const g = state.gardener;
  const bob = g.walking && !state.frozen ? Math.sin(state.time * 12) * 2 : 0;
  ctx.save();
  ctx.translate(g.x, g.y + bob);
  ctx.scale(1.3, 1.3); // a hero-sized gardener, tool in hand reads clearly
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 30, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Boots and legs.
  ctx.fillStyle = '#3d405b';
  ctx.fillRect(-11, 14, 8, 15);
  ctx.fillRect(4, 14, 8, 15);
  ctx.fillStyle = '#5c3a1a';
  ctx.fillRect(-13, 27, 12, 5);
  ctx.fillRect(3, 27, 12, 5);
  // Apron body.
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, -15, -12, 30, 30, 8); ctx.fill();
  ctx.fillStyle = '#f4f1de';
  roundRect(ctx, -10, -4, 20, 20, 5); ctx.fill();
  // Arm reaching to the tool.
  ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(g.facing * 10, -4); ctx.lineTo(g.facing * 24, 6); ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#ffd6a5';
  ctx.beginPath(); ctx.arc(0, -24, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d3557';
  ctx.beginPath(); ctx.arc(g.facing * 4, -25, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(0, -33, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -33, 10, Math.PI, 0); ctx.fill();
  ctx.restore();
  drawToolInHand(ctx, state, g.x + g.facing * 30, g.y + 10 + bob, g.facing);
}

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(29,53,87,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, title, x + 14, y + 14, 13, '#1d3557', 'left', '800');
}

function drawPanels(ctx, state) {
  // Tools.
  panelBox(ctx, PANEL_X, 112, PANEL_W, 62, 'TOOLS  (keys 1-5, Space to use)');
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#ffd166' : '#eaf4ff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill();
    ctx.strokeStyle = active ? '#e63946' : '#bcd6f5'; ctx.lineWidth = active ? 2.5 : 1.2; ctx.stroke();
    text(ctx, tool.key, r.x + 10, r.y + 11, 11, '#e63946', 'center', '800');
    text(ctx, tool.name.split(' ')[0], r.x + r.w / 2, r.y + 20, 11.5, '#1d3557', 'center', '800');
    text(ctx, tool.hint, r.x + r.w / 2, r.y + 35, 9.5, '#457b9d', 'center');
  });

  // Seed inventory.
  panelBox(ctx, PANEL_X, 182, PANEL_W, 170, 'SEED INVENTORY  (click row: select + buy 1)');
  CROPS.forEach((crop, i) => {
    const r = seedRowRect(i);
    const active = state.seedChoice === crop.id;
    ctx.fillStyle = active ? '#fff3d6' : 'rgba(234,244,255,0.7)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 5); ctx.fill();
    if (active) { ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 2; ctx.stroke(); }
    drawFruitArt(ctx, crop, r.x + 13, r.y + 11, 8.5);
    const fav = crop.fav === seasonIndex(state);
    text(ctx, crop.name, r.x + 28, r.y + 11, 12.5, '#1d3557', 'left', '800');
    text(ctx, crop.days + 'd, wants ' + crop.thirst, r.x + 134, r.y + 11, 10.5, '#457b9d');
    const delta = tomorrowPrice(state, crop) - sellPrice(state, crop);
    text(ctx, 'sells ' + sellPrice(state, crop) + (fav ? ' *' : '') + (delta ? (delta > 0 ? ' up' : ' dn') : ''), r.x + 210, r.y + 11, 11, fav ? '#9a6a00' : '#457b9d', 'left', fav ? '800' : '600');
    text(ctx, 'seed x' + state.seedInv[crop.id], r.x + 288, r.y + 11, 12.5, '#1d3557', 'left', '800');
    text(ctx, 'buy ' + crop.seedCost, r.x + r.w - 8, r.y + 11, 11.5, '#2a9d8f', 'right', '800');
  });
  text(ctx, '* in season now: +60% price and faster growth.  Q/E cycles seed.', PANEL_X + 14, 344, 10.5, '#457b9d');

  // Harvest inventory, with Perfect picks marked by a star.
  panelBox(ctx, PANEL_X, 360, PANEL_W, 92, 'HARVEST BASKET  (sell at the market)');
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = PANEL_X + 14 + col * 140;
    const y = 386 + row * 28;
    drawFruitArt(ctx, crop, x + 9, y, 8);
    const perfect = state.perfectInv[crop.id] || 0;
    text(ctx, crop.name + ' x' + ((state.harvestInv[crop.id] || 0) + perfect), x + 22, y, 10.5, '#1d3557', 'left', '700');
    if (perfect) {
      // Gold star + count marks Perfect picks without crowding the row.
      const sx = x + 22 + ctx.measureText(crop.name + ' x' + ((state.harvestInv[crop.id] || 0) + perfect)).width + 12;
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
        const rr = k % 2 === 0 ? 6 : 2.8;
        const px = sx + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      text(ctx, String(perfect), sx + 9, y, 10.5, '#9a6a00', 'left', '800');
    }
  });
  const bonus = comboBonus(state);
  text(ctx, 'Basket: ' + basketValue(state) + ' coins' + (bonus ? ' + ' + bonus + ' combo' : ''), PANEL_X + 14, 440, 12, '#9a6a00', 'left', '800');
  // Market forecast: the biggest mover tomorrow, so holding is a choice.
  let mover = null;
  for (const crop of CROPS) {
    const delta = tomorrowPrice(state, crop) - sellPrice(state, crop);
    if (!mover || Math.abs(delta) > Math.abs(mover.delta)) mover = { crop, delta };
  }
  if (mover && mover.delta !== 0) {
    text(ctx, 'Tomorrow: ' + mover.crop.name + ' ' + (mover.delta > 0 ? '+' : '') + mover.delta, PANEL_X + PANEL_W - 14, 440, 11.5, mover.delta > 0 ? '#2a9d8f' : '#e63946', 'right', '800');
  }

  // Almanac goal with a progress bar, and the garden rating as stars.
  panelBox(ctx, PANEL_X, 460, PANEL_W, 70, 'ALMANAC GOAL');
  const goal = currentGoal(state);
  const rating = gardenRating(state);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < rating.stars ? '#ffb703' : 'rgba(29,53,87,0.18)';
    ctx.beginPath(); ctx.arc(PANEL_X + PANEL_W - 212 + i * 17, 474, 6, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, rating.label, PANEL_X + PANEL_W - 14, 474, 11, '#2a9d8f', 'right', '800');
  text(ctx, goal.text, PANEL_X + 14, 490, 13, '#1d3557', 'left', '700');
  ctx.fillStyle = 'rgba(29,53,87,0.15)';
  roundRect(ctx, PANEL_X + 14, 500, 220, 10, 5); ctx.fill();
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, PANEL_X + 14, 500, 220 * Math.min(1, state.goalProgress / goal.need), 10, 5); ctx.fill();
  text(ctx, state.goalProgress + '/' + goal.need + '  -  reward ' + goal.rewardCoins + ' coins + seed', PANEL_X + 244, 505, 11, '#457b9d', 'left', '700');
  const thirsty = thirstyPlots(state);
  if (frostTomorrow(state)) {
    text(ctx, 'FROST tomorrow - tender crops will suffer!', PANEL_X + 14, 522, 11, '#e63946', 'left', '800');
  } else if (thirsty > 0) {
    text(ctx, thirsty + ' crop' + (thirsty > 1 ? 's are' : ' is') + ' thirsty (blue droplet).', PANEL_X + 14, 522, 11, '#2f80ed', 'left', '700');
  }

  // Selected plot line.
  const plot = state.plots[state.selectedPlot];
  const bedNo = Math.floor(state.selectedPlot / PLOTS_PER_BED) + 1;
  const plotNo = (state.selectedPlot % PLOTS_PER_BED) + 1;
  let selText = 'Selected: Bed ' + bedNo + ' plot ' + plotNo + ' - moisture ' + Math.round(plot.moisture) + ', fertility ' + Math.round(plot.fertility);
  if (plot.cropId) selText += ', ' + CROP_BY_ID[plot.cropId].name + ' (' + STAGE_NAMES[stageOf(plot)] + ')';
  text(ctx, selText, PANEL_X + 14, 544 - 18, 11.5, '#1d3557', 'left', '700');

  // Action buttons.
  for (const key of ['sell', 'endDay']) {
    const b = BUTTONS[key];
    ctx.fillStyle = key === 'endDay' ? '#1d3557' : '#2a9d8f';
    roundRect(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 15, '#ffffff', 'center', '800');
  }
  text(ctx, 'WASD walk - click plot to use tool - P pause - M mute', PANEL_X + 14, 596, 11, '#1d3557', 'left', '700');
  text(ctx, 'Water and fertility carry overnight. Rain helps; frost hurts tender crops.', PANEL_X + 14, 614, 11, '#1d3557');
}

function drawMessageBar(ctx, state) {
  const y = 584;
  ctx.fillStyle = 'rgba(29,53,87,0.92)';
  roundRect(ctx, GARDEN_X, y, 552, 44, 9);
  ctx.fill();
  text(ctx, state.message, GARDEN_X + 14, y + 22, 12.5, '#ffffff', 'left', '600');
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.text, f.x, f.y, 14, f.color, 'center', '800');
  }
  ctx.globalAlpha = 1;
}

function overlayCard(ctx, w, h) {
  ctx.fillStyle = 'rgba(20,35,60,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 3; ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, state) {
  const { x, y } = overlayCard(ctx, 640, 470);
  text(ctx, 'GLASSHOUSE ALMANAC', VIEW_W / 2, y + 52, 34, '#1d3557', 'center', '800');
  text(ctx, 'A 28-day gardening game of beds, weather, and market days', VIEW_W / 2, y + 86, 14, '#457b9d', 'center');
  const lines = [
    'Till a plot (1), plant a seed (2), keep it watered (3).',
    'Feed tired soil with compost (5). Pick mature crops (4).',
    'Moisture and fertility carry between days - plan around',
    'the season calendar: rain waters everything, frost nips',
    'tender crops, and in-season crops sell for +60%.',
    'Pick at the moisture a crop loves for a Perfect bonus,',
    'watch tomorrow\'s market forecast, and finish Day 28',
    'with the best garden rating across all 4 seasons.',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW_W / 2, y + 126 + i * 24, 14.5, '#243b53', 'center'));
  text(ctx, 'Mouse: click plots and panels   Keys: WASD, 1-5, Q/E, Space, N, P, M', VIEW_W / 2, y + 316, 12.5, '#457b9d', 'center', '700');
  CROPS.forEach((crop, i) => {
    const cx = x + 80 + i * 96;
    drawFruitArt(ctx, crop, cx, y + 332, 14);
    text(ctx, crop.name, cx, y + 358, 11, '#1d3557', 'center', '700');
    text(ctx, crop.days + ' days', cx, y + 374, 10, '#457b9d', 'center');
  });
  const b = BUTTONS.start;
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 17, '#ffffff', 'center', '800');
}

function drawNight(ctx, state) {
  const report = state.nightReport;
  if (!report) return;
  const { x, y } = overlayCard(ctx, 620, 440);
  text(ctx, 'NIGHT MARKET', VIEW_W / 2, y + 48, 28, '#1d3557', 'center', '800');
  text(ctx, report.dayLabel + ' - today was ' + report.weatherLabel, VIEW_W / 2, y + 80, 14, '#457b9d', 'center');
  text(ctx, 'While you slept:', x + 48, y + 118, 15, '#1d3557', 'left', '800');
  const grown = report.grown.length ? report.grown : ['A quiet night. Water thirsty crops in the morning.'];
  grown.forEach((line, i) => text(ctx, '- ' + line, x + 48, y + 144 + i * 22, 13.5, '#243b53'));
  text(ctx, 'Crops ready to pick: ' + report.matureNow, x + 48, y + 284, 14.5, '#2a9d8f', 'left', '800');
  text(ctx, 'Basket at market: ' + report.basketValue + ' coins today, ' + report.basketTomorrow + ' tomorrow', x + 48, y + 308, 14, '#9a6a00', 'left', '800');
  if (report.mover && report.mover.delta !== 0) {
    text(ctx, 'Market mover: ' + report.mover.crop.name + ' ' + (report.mover.delta > 0 ? '+' : '') + report.mover.delta + ' tomorrow', x + 48, y + 332, 13.5, report.mover.delta > 0 ? '#2a9d8f' : '#e63946', 'left', '700');
  }
  text(ctx, 'Coins in purse: ' + report.coins, x + 48, y + 356, 14.5, '#243b53', 'left', '700');
  drawWeatherIcon(ctx, report.tomorrow.icon, x + 70, y + 378, 14, '#1d3557');
  text(ctx, 'Tomorrow: ' + report.tomorrow.label + ' - ' + calendarLabel(state), x + 96, y + 378, 14.5, '#1d3557', 'left', '800');
  const b = BUTTONS.nightOk;
  ctx.fillStyle = '#1d3557';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 15, '#ffffff', 'center', '800');
}

// End of the 28-day almanac: the season's verdict, with the numbers that
// tell the story of the garden.
function drawSummary(ctx, state) {
  const { x, y } = overlayCard(ctx, 660, 520);
  const rating = gardenRating(state);
  text(ctx, 'ALMANAC COMPLETE', VIEW_W / 2, y + 46, 30, '#1d3557', 'center', '800');
  text(ctx, '28 days, 4 seasons, one glasshouse', VIEW_W / 2, y + 76, 14, '#457b9d', 'center');
  for (let i = 0; i < 5; i++) {
    const cx = VIEW_W / 2 - 72 + i * 36;
    ctx.fillStyle = i < rating.stars ? '#ffb703' : 'rgba(29,53,87,0.16)';
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      const r = k % 2 === 0 ? 15 : 7;
      const px = cx + Math.cos(a) * r;
      const py = y + 112 + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  text(ctx, rating.label, VIEW_W / 2, y + 142, 17, '#2a9d8f', 'center', '800');
  const stats = [
    ['Coins earned at market', state.totalEarned],
    ['Crops harvested', state.totalHarvested],
    ['Perfect picks', state.perfectCount],
    ['Almanac goals finished', state.goalsDone],
    ['Best picking combo', state.comboBest + ' in a day'],
    ['Best market day', state.bestSaleDay + ' coins'],
    ['Coins in purse', state.coins],
    ['Basket still unsold', basketValue(state) + ' coins'],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = x + 48 + col * 300;
    const sy = y + 186 + row * 44;
    ctx.fillStyle = 'rgba(234,244,255,0.9)';
    roundRect(ctx, sx, sy - 16, 272, 36, 8); ctx.fill();
    text(ctx, label, sx + 12, sy + 2, 12, '#457b9d', 'left', '700');
    text(ctx, String(value), sx + 260, sy + 2, 14, '#1d3557', 'right', '800');
  });
  CROPS.forEach((crop, i) => {
    const cx = x + 70 + i * 104;
    drawFruitArt(ctx, crop, cx, y + 392, 15);
    text(ctx, crop.name, cx, y + 418, 11, '#1d3557', 'center', '700');
  });
  const b = BUTTONS.again;
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 15, '#ffffff', 'center', '800');
}

function drawPause(ctx, state) {
  const { y } = overlayCard(ctx, 440, 220);
  text(ctx, 'PAUSED', VIEW_W / 2, y + 62, 30, '#1d3557', 'center', '800');
  text(ctx, 'Press P to keep gardening.', VIEW_W / 2, y + 104, 15, '#457b9d', 'center');
  text(ctx, state.muted ? 'Sound is muted (M).' : 'Sound is on (M to mute).', VIEW_W / 2, y + 132, 13, '#457b9d', 'center');
}

export function drawGame(ctx, state) {
  drawBackground(ctx, state);
  drawBeds(ctx, state);
  drawGardener(ctx, state);
  drawPanels(ctx, state);
  drawCalendar(ctx, state);
  drawTopBar(ctx, state);
  drawMessageBar(ctx, state);
  drawParticles(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'night') drawNight(ctx, state);
  else if (state.screen === 'summary') drawSummary(ctx, state);
  else if (state.screen === 'pause') drawPause(ctx, state);
}

export function spawnParticles(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 90,
      vy: -30 - Math.random() * 70,
      r: 2 + Math.random() * 3,
      life: 0.9,
      color,
    });
  }
}

export function spawnFloater(state, x, y, str, color) {
  state.floaters.push({ x, y, text: str, color: color || '#ffd166', life: 1.4 });
}

export function updateFx(state, dt) {
  if (state.wateringFx > 0) state.wateringFx = Math.max(0, state.wateringFx - dt);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt * 1.1;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) {
    f.y -= 26 * dt;
    f.life -= dt * 0.8;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}
