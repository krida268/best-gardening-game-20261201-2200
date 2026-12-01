// render.js — all drawing: season calendar, beds and crops at every stage,
// the gardener with the tool in hand, inventories, and overlay screens.
import {
  VIEW_W, VIEW_H, BEDS, PLOTS_PER_BED, CROPS, CROP_BY_ID, SEASONS, TOOLS,
  STAGE_NAMES, TOTAL_DAYS, weatherForDay,
} from './config.js';
import { stageOf, seasonIndex, todayWeather, calendarLabel, currentGoal, gardenRating } from './state.js';
import { sellPrice } from './garden.js';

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
  text(ctx, calendarLabel(state), 330, 23, 16, '#ffd166', 'left', '800');
  drawWeatherIcon(ctx, todayWeather(state).icon, 540, 23, 13, '#ffe8a3');
  text(ctx, todayWeather(state).label, 558, 23, 14, '#ffffff');
  text(ctx, 'Coins ' + state.coins, 630, 23, 15, '#ffd166', 'left', '800');
  text(ctx, 'Energy ' + state.energy + '/12', 728, 23, 15, state.energy > 0 ? '#95d5b2' : '#ff8fa3', 'left', '800');
  text(ctx, season.name + ' in-season +60%', 1008, 23, 12, '#caf0f8', 'right');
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

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFruit(ctx, crop, cx, cy, s) {
  ctx.fillStyle = crop.fruit;
  if (crop.shape === 'petal') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * s * 0.55, cy + Math.sin(a) * s * 0.55, s * 0.42, s * 0.24, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7f4f24';
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.34, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'melon') {
    ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.85, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#caf0f8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.45, s * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (crop.shape === 'pepper') {
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.15, s * 0.42, s * 0.8, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.fillRect(cx - s * 0.3, cy - s * 0.75, s * 0.6, s * 0.22);
  } else if (crop.shape === 'pod') {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5);
    roundRect(ctx, -s * 0.25, -s * 0.8, s * 0.5, s * 1.6, s * 0.25); ctx.fill();
    ctx.fillStyle = '#d8f3dc';
    for (const dy of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.arc(0, dy * s, s * 0.16, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } else if (crop.shape === 'root') {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.45, cy - s * 0.3);
    ctx.lineTo(cx + s * 0.45, cy - s * 0.3);
    ctx.lineTo(cx, cy + s * 0.95);
    ctx.closePath(); ctx.fill();
    drawLeaf(ctx, cx, cy - s * 0.3, s * 0.9, -1.2, crop.leaf);
    drawLeaf(ctx, cx, cy - s * 0.3, s * 0.9, -1.9, crop.leaf);
  } else { // star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? s * 0.85 : s * 0.42;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0f3';
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCrop(ctx, plot, cx, cy) {
  const crop = CROP_BY_ID[plot.cropId];
  const stage = stageOf(plot);
  const sway = plot.wilted ? 0 : Math.sin((cx + cy) * 0.05) * 1.5;
  ctx.save();
  ctx.translate(sway, 0);
  if (stage === 0) {
    ctx.fillStyle = '#5c3a1a';
    for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.arc(cx + dx, cy + 8, 3.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy - 2); ctx.stroke();
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy - 6); ctx.stroke();
    drawLeaf(ctx, cx, cy - 4, 20, -0.5, crop.leaf);
    drawLeaf(ctx, cx, cy - 4, 20, Math.PI + 0.5, crop.leaf);
  } else {
    const h = stage === 2 ? 16 : stage === 3 ? 20 : 22;
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx, cy + 16); ctx.lineTo(cx, cy - h); ctx.stroke();
    drawLeaf(ctx, cx, cy + 4, 26, -0.4, crop.leaf);
    drawLeaf(ctx, cx, cy + 4, 26, Math.PI + 0.4, crop.leaf);
    drawLeaf(ctx, cx, cy - 6, 22, -0.9, crop.leaf);
    drawLeaf(ctx, cx, cy - 6, 22, Math.PI + 0.9, crop.leaf);
    if (stage === 3) {
      ctx.fillStyle = crop.bloom;
      for (const [dx, dy] of [[-10, -14], [10, -16], [0, -22]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (stage === 4) {
      drawFruit(ctx, crop, cx - 11, cy - 10, 11);
      drawFruit(ctx, crop, cx + 12, cy - 16, 12);
      drawFruit(ctx, crop, cx + 1, cy - 24, 10);
    }
  }
  ctx.restore();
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
    text(ctx, 'BED ' + (bed + 1), GARDEN_X + 10, y + 11, 11, '#fff3d6', 'left', '800');
    const bedPlots = state.plots.slice(bed * PLOTS_PER_BED, bed * PLOTS_PER_BED + PLOTS_PER_BED);
    const avgMoist = Math.round(bedPlots.reduce((a, p) => a + p.moisture, 0) / PLOTS_PER_BED);
    text(ctx, 'soil moisture ' + avgMoist + '%', GARDEN_X + 546, y + 11, 11, '#ffe8a3', 'right');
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
      drawCrop(ctx, plot, r.x + r.w / 2, r.y + 24);
      const crop = CROP_BY_ID[plot.cropId];
      text(ctx, crop.name, r.x + r.w / 2, r.y + 50, 10.5, '#ffffff', 'center', '800');
      text(ctx, STAGE_NAMES[stageOf(plot)] + (stageOf(plot) === 4 ? ' - pick me!' : ''), r.x + r.w / 2, r.y + 61, 9.5, stageOf(plot) === 4 ? '#ffd166' : '#d8f3dc', 'center', '700');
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
    // The watering can, big and unmistakable, with a spout and handle.
    ctx.fillStyle = '#2f80ed';
    roundRect(ctx, -4, -8, 30, 24, 5); ctx.fill();
    ctx.fillStyle = '#1d5fb8';
    roundRect(ctx, -4, -14, 30, 8, 4); ctx.fill();
    ctx.strokeStyle = '#1d5fb8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(10, -12, 10, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#2f80ed'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(24, 2); ctx.lineTo(42, -8); ctx.stroke();
    ctx.fillStyle = '#7fd1ff';
    ctx.beginPath(); ctx.ellipse(46, -10, 7, 4.5, -0.5, 0, Math.PI * 2); ctx.fill();
    if (state.wateringFx > 0) {
      ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 7; i++) {
        const dx = 40 + i * 3.2;
        const drop = ((state.frozen ? 0.45 : state.time * 2 + i * 0.23) % 1) * 26;
        ctx.beginPath();
        ctx.moveTo(dx, -4 + drop);
        ctx.lineTo(dx - 2, 4 + drop);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(76,201,240,0.5)';
      ctx.beginPath(); ctx.ellipse(50, 30, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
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
  drawToolInHand(ctx, state, g.x + g.facing * 24, g.y + 8 + bob, g.facing);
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
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(r.x + 12, r.y + 11, 7, 0, Math.PI * 2); ctx.fill();
    const fav = crop.fav === seasonIndex(state);
    text(ctx, crop.name, r.x + 26, r.y + 11, 12.5, '#1d3557', 'left', '800');
    text(ctx, crop.days + 'd grow', r.x + 132, r.y + 11, 11, '#457b9d');
    text(ctx, 'sells ' + sellPrice(state, crop) + (fav ? ' *' : ''), r.x + 196, r.y + 11, 11, fav ? '#9a6a00' : '#457b9d', 'left', fav ? '800' : '600');
    text(ctx, 'seed x' + state.seedInv[crop.id], r.x + 288, r.y + 11, 12.5, '#1d3557', 'left', '800');
    text(ctx, 'buy ' + crop.seedCost, r.x + r.w - 8, r.y + 11, 11.5, '#2a9d8f', 'right', '800');
  });
  text(ctx, '* in season now: +60% price and faster growth.  Q/E cycles seed.', PANEL_X + 14, 344, 10.5, '#457b9d');

  // Harvest inventory.
  panelBox(ctx, PANEL_X, 360, PANEL_W, 92, 'HARVEST BASKET  (sell at the market)');
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = PANEL_X + 14 + col * 140;
    const y = 388 + row * 30;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 8, y, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name + ' x' + state.harvestInv[crop.id], x + 20, y, 11, '#1d3557', 'left', '700');
  });
  const basketValue = CROPS.reduce((s, c) => s + state.harvestInv[c.id] * sellPrice(state, c), 0);
  text(ctx, 'Basket value: ' + basketValue + ' coins', PANEL_X + PANEL_W - 14, 438, 12, '#9a6a00', 'right', '800');

  // Almanac goal and rating.
  panelBox(ctx, PANEL_X, 460, PANEL_W, 70, 'ALMANAC GOAL');
  const goal = currentGoal(state);
  const rating = gardenRating(state);
  text(ctx, 'Garden: ' + rating.label + ' (' + rating.stars + '/5)', PANEL_X + PANEL_W - 14, 474, 12, '#2a9d8f', 'right', '800');
  text(ctx, goal.text, PANEL_X + 14, 492, 13, '#1d3557', 'left', '700');
  text(ctx, 'Progress ' + state.goalProgress + '/' + goal.need + '  -  reward ' + goal.rewardCoins + ' coins + seed', PANEL_X + 14, 510, 11.5, '#457b9d');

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
    'Each day gives 12 energy. Sell the basket, chase almanac',
    'goals, and grow your garden rating across all 4 seasons.',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW_W / 2, y + 126 + i * 24, 14.5, '#243b53', 'center'));
  text(ctx, 'Mouse: click plots and panels   Keys: WASD, 1-5, Q/E, Space, N, P, M', VIEW_W / 2, y + 316, 12.5, '#457b9d', 'center', '700');
  CROPS.forEach((crop, i) => {
    const cx = x + 80 + i * 96;
    drawFruit(ctx, crop, cx, y + 332, 14);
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
  text(ctx, 'Crops ready to pick: ' + report.matureNow, x + 48, y + 292, 14.5, '#2a9d8f', 'left', '800');
  text(ctx, 'Basket value at market: ' + report.basketValue + ' coins', x + 48, y + 318, 14.5, '#9a6a00', 'left', '800');
  text(ctx, 'Coins in purse: ' + report.coins, x + 48, y + 344, 14.5, '#243b53', 'left', '700');
  drawWeatherIcon(ctx, report.tomorrow.icon, x + 70, y + 378, 14, '#1d3557');
  text(ctx, 'Tomorrow: ' + report.tomorrow.label + ' - ' + calendarLabel(state), x + 96, y + 378, 14.5, '#1d3557', 'left', '800');
  const b = BUTTONS.nightOk;
  ctx.fillStyle = '#1d3557';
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
