// shots.js — deterministic screenshot staging. Every staged garden is built
// with the game's own till/plant/water/grow functions, then frozen, so the
// screenshots are honest renders of real game states.
import { tillPlot, plantSeed, growPlotOneDay, endDay } from './garden.js';
import { plotRect, spawnParticles, spawnFloater } from './render.js';

// Plant a crop and grow it with real daily growth until it nears a target.
function growTo(state, plotIndex, cropId, targetGrowth) {
  const plot = state.plots[plotIndex];
  state.energy = 999;
  state.seedInv[cropId] = 99; // staging stock; final inventory is set after
  tillPlot(state, plot);
  plantSeed(state, plot, cropId);
  let guard = 0;
  while (plot.cropId && plot.growth < targetGrowth && guard < 14) {
    plot.moisture = 92;
    plot.fertility = 88;
    growPlotOneDay(state, plot, 'cloudy');
    guard += 1;
  }
  plot.moisture = 55 + ((plotIndex * 13) % 40);
  plot.fertility = 45 + ((plotIndex * 17) % 45);
  return plot;
}

function tillOnly(state, plotIndex, moisture, fertility) {
  state.energy = 999;
  tillPlot(state, state.plots[plotIndex]);
  state.plots[plotIndex].moisture = moisture;
  state.plots[plotIndex].fertility = fertility;
}

function placeGardener(state, plotIndex, tool) {
  const r = plotRect(plotIndex);
  state.gardener.x = r.x - 4;
  state.gardener.y = r.y + r.h + 12;
  state.gardener.tx = state.gardener.x;
  state.gardener.ty = state.gardener.y;
  state.gardener.facing = 1;
  state.gardener.walking = false;
  state.selectedPlot = plotIndex;
  state.tool = tool;
}

function finishStaging(state, coins, energy, message) {
  state.coins = coins;
  state.energy = energy;
  state.message = message;
  state.frozen = true;
  state.time = 2.4;
  state.screen = 'play';
}

function stageCover(state) {
  state.dayIndex = 9; // Summer, day 3 of 7
  growTo(state, 0, 'sunpetal', 1);
  growTo(state, 1, 'sunpetal', 0.8);
  growTo(state, 2, 'emberpepper', 1);
  growTo(state, 3, 'starberry', 0.55);
  growTo(state, 4, 'frostpea', 0.3);
  growTo(state, 5, 'moonmelon', 0.02);
  growTo(state, 6, 'goldroot', 0.55);
  growTo(state, 7, 'sunpetal', 0.3);
  growTo(state, 8, 'emberpepper', 0.8);
  growTo(state, 9, 'moonmelon', 0.55);
  growTo(state, 10, 'starberry', 1);
  growTo(state, 11, 'frostpea', 1);
  growTo(state, 12, 'moonmelon', 0.8);
  growTo(state, 13, 'goldroot', 0.3);
  growTo(state, 14, 'sunpetal', 0.55);
  growTo(state, 15, 'emberpepper', 0.3);
  growTo(state, 16, 'starberry', 0.8);
  growTo(state, 17, 'goldroot', 0.02);
  tillOnly(state, 18, 40, 70);
  growTo(state, 19, 'sunpetal', 1);
  growTo(state, 20, 'frostpea', 0.55);
  growTo(state, 21, 'moonmelon', 0.3);
  tillOnly(state, 22, 62, 84);
  growTo(state, 23, 'emberpepper', 0.55);
  state.seedInv = { sunpetal: 4, moonmelon: 2, emberpepper: 3, frostpea: 5, goldroot: 2, starberry: 3 };
  state.harvestInv = { sunpetal: 2, moonmelon: 0, emberpepper: 1, frostpea: 1, goldroot: 0, starberry: 3 };
  state.goalProgress = 2;
  placeGardener(state, 9, 'can');
  state.wateringFx = 1.0;
  const r = plotRect(9);
  spawnParticles(state, r.x + r.w / 2, r.y + 26, '#4cc9f0', 10);
  spawnFloater(state, r.x + r.w / 2, r.y - 9, 'Watered', '#caf0f8');
  finishStaging(state, 128, 7, 'Summer bonus: Sunpetal sells for 29. Keep the Moonmelon watered!');
  state.wateringFx = 1.0;
}

function stageTitle(state) {
  state.dayIndex = 2; // Spring, day 3
  growTo(state, 0, 'starberry', 0.8);
  growTo(state, 1, 'moonmelon', 0.55);
  growTo(state, 2, 'sunpetal', 0.3);
  growTo(state, 7, 'frostpea', 1);
  growTo(state, 8, 'starberry', 0.55);
  growTo(state, 13, 'emberpepper', 0.3);
  growTo(state, 19, 'moonmelon', 0.8);
  growTo(state, 3, 'sunpetal', 0.55);
  growTo(state, 4, 'goldroot', 0.3);
  growTo(state, 9, 'starberry', 1);
  growTo(state, 10, 'frostpea', 0.55);
  growTo(state, 14, 'moonmelon', 0.3);
  growTo(state, 15, 'sunpetal', 0.8);
  growTo(state, 20, 'emberpepper', 0.55);
  growTo(state, 21, 'starberry', 0.3);
  tillOnly(state, 5, 48, 66);
  tillOnly(state, 11, 55, 72);
  state.seedInv = { sunpetal: 5, moonmelon: 2, emberpepper: 3, frostpea: 4, goldroot: 2, starberry: 4 };
  state.harvestInv.starberry = 2;
  placeGardener(state, 8, 'can');
  finishStaging(state, 64, 10, 'Spring in the glasshouse. Moonmelon and Starberry are in season.');
  state.screen = 'title';
}

function stageHarvest(state) {
  state.dayIndex = 17; // Autumn, day 4
  growTo(state, 0, 'goldroot', 1);
  growTo(state, 1, 'goldroot', 1);
  growTo(state, 2, 'sunpetal', 1);
  growTo(state, 3, 'starberry', 1);
  growTo(state, 4, 'frostpea', 1);
  growTo(state, 5, 'goldroot', 0.8);
  growTo(state, 6, 'emberpepper', 1);
  growTo(state, 7, 'moonmelon', 1);
  growTo(state, 8, 'goldroot', 1);
  growTo(state, 9, 'starberry', 0.8);
  growTo(state, 10, 'sunpetal', 0.55);
  growTo(state, 11, 'frostpea', 1);
  growTo(state, 12, 'goldroot', 1);
  growTo(state, 13, 'emberpepper', 0.8);
  growTo(state, 14, 'moonmelon', 0.55);
  growTo(state, 15, 'starberry', 1);
  growTo(state, 16, 'goldroot', 0.55);
  growTo(state, 17, 'sunpetal', 1);
  growTo(state, 18, 'frostpea', 0.3);
  growTo(state, 19, 'goldroot', 1);
  growTo(state, 20, 'emberpepper', 1);
  growTo(state, 21, 'moonmelon', 0.8);
  tillOnly(state, 22, 44, 58);
  growTo(state, 23, 'starberry', 0.3);
  state.seedInv = { sunpetal: 3, moonmelon: 1, emberpepper: 2, frostpea: 6, goldroot: 3, starberry: 2 };
  state.harvestInv = { sunpetal: 2, moonmelon: 1, emberpepper: 2, frostpea: 2, goldroot: 3, starberry: 4 };
  state.goalIndex = 3;
  state.goalProgress = 2;
  state.goalsDone = 2;
  placeGardener(state, 8, 'basket');
  const r = plotRect(8);
  spawnParticles(state, r.x + r.w / 2, r.y + 22, '#ffd166', 12);
  spawnFloater(state, r.x + r.w / 2, r.y - 9, 'Mature!', '#ffd166');
  finishStaging(state, 214, 5, 'Autumn Goldroot sells for 70. Pick every Mature crop, then sell!');
}

function stageNight(state) {
  state.dayIndex = 17; // Autumn, day 4 -> night report into day 5
  growTo(state, 0, 'goldroot', 0.2);
  growTo(state, 1, 'sunpetal', 0.45);
  growTo(state, 2, 'starberry', 0.7);
  growTo(state, 6, 'goldroot', 1);
  growTo(state, 7, 'frostpea', 0.45);
  growTo(state, 8, 'goldroot', 0.2);
  growTo(state, 12, 'moonmelon', 0.7);
  growTo(state, 13, 'emberpepper', 0.45);
  growTo(state, 19, 'goldroot', 1);
  growTo(state, 20, 'starberry', 1);
  state.harvestInv = { sunpetal: 1, moonmelon: 0, emberpepper: 2, frostpea: 1, goldroot: 2, starberry: 3 };
  state.seedInv = { sunpetal: 3, moonmelon: 1, emberpepper: 2, frostpea: 5, goldroot: 2, starberry: 2 };
  state.coins = 186;
  state.goalIndex = 3;
  state.goalProgress = 2;
  state.goalsDone = 2;
  placeGardener(state, 8, 'can');
  for (const plot of state.plots) {
    if (plot.cropId) { plot.moisture = 88; plot.fertility = 80; }
  }
  endDay(state); // real end-of-day: growth, report, calendar advance
  state.frozen = true;
  state.time = 2.4;
  state.energy = 12;
}

export function applyShotStaging(state, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'cover') stageCover(state);
  else if (shot === 'title') stageTitle(state);
  else if (shot === 'harvest') stageHarvest(state);
  else if (shot === 'night') stageNight(state);
  else return false;
  return true;
}
