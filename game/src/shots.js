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
  plot.moisture = 50 + ((plotIndex * 13) % 34);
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
  state.dayIndex = 12; // Summer, day 6 of 7, sunny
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
  state.harvestInv = { sunpetal: 2, moonmelon: 0, emberpepper: 1, frostpea: 1, goldroot: 0, starberry: 2 };
  state.perfectInv = { sunpetal: 1, moonmelon: 0, emberpepper: 0, frostpea: 0, goldroot: 0, starberry: 1 };
  state.perfectCount = 3;
  state.totalHarvested = 11;
  state.totalEarned = 148;
  state.harvestsToday = 2;
  state.goalProgress = 2;
  placeGardener(state, 9, 'can');
  state.wateringFx = 1.0;
  const r = plotRect(9);
  spawnParticles(state, r.x + r.w / 2, r.y + 26, '#4cc9f0', 10);
  spawnFloater(state, r.x + r.w / 2, r.y - 9, 'Watered', '#caf0f8');
  finishStaging(state, 132, 7, 'Sunpetal sells for 31 today, 28 tomorrow - sell before the dip!');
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
  state.harvestInv = { sunpetal: 2, moonmelon: 1, emberpepper: 2, frostpea: 2, goldroot: 2, starberry: 3 };
  state.perfectInv = { sunpetal: 0, moonmelon: 0, emberpepper: 1, frostpea: 0, goldroot: 2, starberry: 1 };
  state.perfectCount = 6;
  state.totalHarvested = 23;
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
  state.harvestInv = { sunpetal: 2, moonmelon: 1, emberpepper: 2, frostpea: 2, goldroot: 2, starberry: 3 };
  state.perfectInv = { sunpetal: 0, moonmelon: 0, emberpepper: 1, frostpea: 0, goldroot: 2, starberry: 1 };
  state.perfectCount = 6;
  state.totalHarvested = 23;
  state.totalEarned = 386;
  state.harvestsToday = 5; // picking combo is live
  state.comboBest = 5;
  state.goalIndex = 3;
  state.goalProgress = 2;
  state.goalsDone = 2;
  placeGardener(state, 8, 'basket');
  const r = plotRect(8);
  spawnParticles(state, r.x + r.w / 2, r.y + 22, '#ffb703', 16);
  spawnFloater(state, r.x + r.w / 2, r.y - 9, 'PERFECT!', '#ffb703');
  finishStaging(state, 214, 5, 'Goldroot jumps to 75 tomorrow. Pick the ripe ones - hold the basket?');
}

function stageWinter(state) {
  state.dayIndex = 21; // Winter, day 1 of 7 - frost is forecast tomorrow
  growTo(state, 0, 'frostpea', 1);
  growTo(state, 1, 'frostpea', 0.8);
  growTo(state, 2, 'goldroot', 1);
  growTo(state, 3, 'frostpea', 0.55);
  growTo(state, 4, 'sunpetal', 0.3);
  growTo(state, 5, 'frostpea', 1);
  growTo(state, 6, 'goldroot', 0.55);
  growTo(state, 7, 'frostpea', 1);
  growTo(state, 8, 'starberry', 0.8);
  growTo(state, 9, 'frostpea', 0.3);
  growTo(state, 10, 'goldroot', 0.8);
  growTo(state, 11, 'frostpea', 1);
  growTo(state, 12, 'emberpepper', 0.55);
  growTo(state, 13, 'frostpea', 0.8);
  growTo(state, 14, 'moonmelon', 0.3);
  growTo(state, 15, 'frostpea', 1);
  growTo(state, 16, 'goldroot', 0.3);
  growTo(state, 17, 'frostpea', 0.55);
  tillOnly(state, 18, 38, 66);
  growTo(state, 19, 'frostpea', 1);
  growTo(state, 20, 'sunpetal', 0.55);
  growTo(state, 21, 'frostpea', 0.02);
  tillOnly(state, 22, 52, 78);
  growTo(state, 23, 'goldroot', 1);
  // Tender crops sit dry before the frost; hardy Frostpea is thriving.
  state.plots[4].moisture = 14;
  state.plots[14].moisture = 18;
  state.seedInv = { sunpetal: 2, moonmelon: 1, emberpepper: 1, frostpea: 6, goldroot: 2, starberry: 1 };
  state.harvestInv = { sunpetal: 1, moonmelon: 0, emberpepper: 1, frostpea: 3, goldroot: 1, starberry: 1 };
  state.perfectInv = { sunpetal: 0, moonmelon: 0, emberpepper: 0, frostpea: 2, goldroot: 0, starberry: 0 };
  state.perfectCount = 8;
  state.totalHarvested = 31;
  state.totalEarned = 512;
  state.goalIndex = 2;
  state.goalProgress = 3;
  state.goalsDone = 3;
  placeGardener(state, 7, 'can');
  state.wateringFx = 1.0;
  const r = plotRect(7);
  spawnParticles(state, r.x + r.w / 2, r.y + 24, '#4cc9f0', 10);
  spawnFloater(state, r.x + r.w / 2, r.y - 9, 'Watered', '#caf0f8');
  finishStaging(state, 268, 9, 'Frost tomorrow! Hardy Frostpea loves it - tender crops need luck.');
  state.wateringFx = 1.0;
}

function stageSummary(state) {
  state.dayIndex = 27; // Day 28: ending it opens the final summary
  growTo(state, 0, 'frostpea', 1);
  growTo(state, 1, 'goldroot', 1);
  growTo(state, 2, 'sunpetal', 1);
  growTo(state, 7, 'starberry', 1);
  growTo(state, 8, 'frostpea', 0.8);
  growTo(state, 13, 'emberpepper', 1);
  growTo(state, 19, 'moonmelon', 1);
  growTo(state, 20, 'goldroot', 0.8);
  state.seedInv = { sunpetal: 1, moonmelon: 0, emberpepper: 1, frostpea: 2, goldroot: 1, starberry: 0 };
  state.harvestInv = { sunpetal: 1, moonmelon: 1, emberpepper: 1, frostpea: 2, goldroot: 1, starberry: 1 };
  state.perfectInv = { sunpetal: 0, moonmelon: 0, emberpepper: 0, frostpea: 1, goldroot: 1, starberry: 0 };
  state.coins = 341;
  state.goalIndex = 4;
  state.goalProgress = 1;
  state.goalsDone = 4;
  state.totalHarvested = 47;
  state.totalSold = 40;
  state.totalEarned = 864;
  state.perfectCount = 11;
  state.comboBest = 7;
  state.bestSaleDay = 212;
  placeGardener(state, 7, 'basket');
  for (const plot of state.plots) {
    if (plot.cropId) { plot.moisture = 80; plot.fertility = 75; }
  }
  endDay(state); // real Day-28 ending: opens the summary screen
  state.frozen = true;
  state.time = 2.4;
}

export function applyShotStaging(state, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'cover') stageCover(state);
  else if (shot === 'title') stageTitle(state);
  else if (shot === 'harvest') stageHarvest(state);
  else if (shot === 'winter') stageWinter(state);
  else if (shot === 'summary') stageSummary(state);
  else return false;
  return true;
}
