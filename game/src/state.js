// state.js — the whole game state: plots, inventories, calendar, gardener.
import {
  CROPS, PLOT_COUNT, START_COINS, ENERGY_PER_DAY, GOALS,
  weatherForDay, seasonIndexForDay, dayInSeason,
} from './config.js';

// One soil plot. growth runs 0..1; stage is derived from it.
export function makePlot(index) {
  return {
    index,
    cropId: null,
    growth: 0,
    moisture: 34,
    fertility: 62,
    tilled: false,
    health: 100,
    wilted: false,
    wateredToday: false,
  };
}

export function stageOf(plot) {
  if (!plot.cropId) return -1;
  if (plot.growth >= 1) return 4;
  return Math.min(3, Math.floor(plot.growth * 4));
}

export function createState(seed) {
  const seedInv = {};
  const harvestInv = {};
  const perfectInv = {}; // Perfect-quality picks, sold at a bonus
  for (const c of CROPS) {
    seedInv[c.id] = 0;
    harvestInv[c.id] = 0;
    perfectInv[c.id] = 0;
  }
  seedInv.sunpetal = 5;
  seedInv.frostpea = 4;
  seedInv.starberry = 4;
  seedInv.emberpepper = 3;
  seedInv.moonmelon = 2;
  seedInv.goldroot = 2;

  return {
    seed: seed | 0,
    dayIndex: 0, // 0-based across the 28-day almanac
    coins: START_COINS,
    energy: ENERGY_PER_DAY,
    plots: Array.from({ length: PLOT_COUNT }, (_, i) => makePlot(i)),
    seedInv,
    harvestInv,
    perfectInv,
    tool: 'can',
    seedChoice: 'sunpetal',
    selectedPlot: 8,
    hoverPlot: -1,
    gardener: { x: 300, y: 360, tx: 300, ty: 360, facing: 1, walking: false, pendingPlot: -1 },
    wateringFx: 0, // seconds left of the watering-can droplet animation
    particles: [],
    floaters: [],
    message: 'Welcome to the glasshouse. Till a plot, plant a seed, keep it watered.',
    screen: 'title', // title | play | night | pause | summary
    nightReport: null,
    goalIndex: 0,
    goalProgress: 0,
    goalsDone: 0,
    totalHarvested: 0,
    totalEarned: 0,
    totalSold: 0,
    perfectCount: 0,
    harvestsToday: 0, // picking 3+ in a day builds a market combo
    comboBest: 0,
    bestSaleDay: 0,
    almanacDone: false, // true once Day 28 ends and the summary opens
    muted: false,
    time: 0,
    frozen: false, // screenshot staging freezes motion
  };
}

export function seasonIndex(state) {
  return seasonIndexForDay(state.dayIndex);
}

export function todayWeather(state) {
  return weatherForDay(state.dayIndex, state.seed);
}

export function tomorrowWeather(state) {
  return weatherForDay(state.dayIndex + 1, state.seed);
}

export function calendarLabel(state) {
  const names = ['Spring', 'Summer', 'Autumn', 'Winter'];
  return names[seasonIndex(state)] + ' Day ' + dayInSeason(state.dayIndex) + ' of 7';
}

export function currentGoal(state) {
  return GOALS[state.goalIndex % GOALS.length];
}

export function dayNumber(state) {
  return state.dayIndex + 1; // 1..28 across the almanac
}

export function readyToPick(state) {
  return state.plots.filter((p) => p.cropId && p.growth >= 1).length;
}

export function thirstyPlots(state) {
  return state.plots.filter((p) => p.cropId && p.growth < 1 && p.moisture < 26).length;
}

// Garden rating: mature crops, coins, finished goals, and Perfect picks.
export function gardenRating(state) {
  const mature = state.plots.filter((p) => p.cropId && p.growth >= 1).length;
  const growing = state.plots.filter((p) => p.cropId).length;
  const score = mature * 12 + growing * 3 + state.goalsDone * 40
    + Math.min(60, Math.floor(state.coins / 4)) + state.perfectCount * 6
    + Math.min(40, Math.floor(state.totalEarned / 12));
  if (score >= 160) return { stars: 5, label: 'Glasshouse Legend' };
  if (score >= 110) return { stars: 4, label: 'Almanac Master' };
  if (score >= 70) return { stars: 3, label: 'Seasoned Gardener' };
  if (score >= 35) return { stars: 2, label: 'Green Thumb' };
  return { stars: 1, label: 'Sprouting Gardener' };
}

export function harvestCount(state) {
  return Object.values(state.harvestInv).reduce((a, b) => a + b, 0);
}

export function seedCount(state) {
  return Object.values(state.seedInv).reduce((a, b) => a + b, 0);
}
