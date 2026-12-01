// garden.js — soil, crops, and the day cycle. All rules live here so the
// renderer and the screenshot staging share exactly the same mechanics.
import { CROPS, CROP_BY_ID, COMPOST_COST, ENERGY_PER_DAY, TOTAL_DAYS } from './config.js';
import { seasonIndex, todayWeather, tomorrowWeather, currentGoal, stageOf } from './state.js';

export function sellPrice(state, crop) {
  const fav = crop.fav === seasonIndex(state);
  return Math.round(crop.price * (fav ? 1.6 : 1));
}

function spendEnergy(state, label) {
  if (state.energy <= 0) {
    state.message = 'No energy left today. Press N or End Day to rest.';
    return false;
  }
  state.energy -= 1;
  return true;
}

export function tillPlot(state, plot) {
  if (plot.cropId) { state.message = 'That plot is already growing something.'; return 'deny'; }
  if (!spendEnergy(state)) return 'deny';
  plot.tilled = true;
  plot.fertility = Math.min(100, plot.fertility + 8);
  state.message = 'Soil tilled and ready for seed.';
  return 'till';
}

export function plantSeed(state, plot, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return 'deny';
  if (plot.cropId) { state.message = 'Already planted. Harvest or wait for it to mature.'; return 'deny'; }
  if (!plot.tilled) { state.message = 'Till the soil first (tool 1, the hoe).'; return 'deny'; }
  if ((state.seedInv[cropId] || 0) <= 0) { state.message = 'No ' + crop.name + ' seed left. Buy more in the seed panel.'; return 'deny'; }
  if (!spendEnergy(state)) return 'deny';
  state.seedInv[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0.02;
  plot.health = 100;
  plot.wilted = false;
  plot.wateredToday = false;
  state.message = crop.name + ' planted. It wants about ' + crop.thirst + ' moisture.';
  return 'plant';
}

export function waterPlot(state, plot) {
  if (!spendEnergy(state)) return 'deny';
  plot.moisture = Math.min(100, plot.moisture + 46);
  plot.wateredToday = true;
  state.wateringFx = 1.1;
  state.message = plot.cropId
    ? 'Watered. Moisture is now ' + Math.round(plot.moisture) + '.'
    : 'Watered the empty soil. Moisture is now ' + Math.round(plot.moisture) + '.';
  return 'water';
}

export function compostPlot(state, plot) {
  if (state.coins < COMPOST_COST) { state.message = 'Compost costs ' + COMPOST_COST + ' coins. Sell harvest first.'; return 'deny'; }
  if (!spendEnergy(state)) return 'deny';
  state.coins -= COMPOST_COST;
  plot.fertility = Math.min(100, plot.fertility + 38);
  plot.tilled = true;
  state.message = 'Compost worked in. Fertility is now ' + Math.round(plot.fertility) + '.';
  return 'compost';
}

export function harvestPlot(state, plot) {
  if (!plot.cropId) { state.message = 'Nothing growing here to harvest.'; return 'deny'; }
  if (plot.growth < 1) {
    state.message = CROP_BY_ID[plot.cropId].name + ' is still ' + ['a seed', 'sprouting', 'leafy', 'budding'][stageOf(plot)] + '. Let it mature.';
    return 'deny';
  }
  if (!spendEnergy(state)) return 'deny';
  const crop = CROP_BY_ID[plot.cropId];
  state.harvestInv[crop.id] += 1;
  state.totalHarvested += 1;
  checkGoal(state, crop);
  if (crop.regrow) {
    plot.growth = 0.55;
    plot.health = 100;
    plot.wilted = false;
    state.message = crop.name + ' picked! It regrows from the same roots.';
  } else {
    plot.cropId = null;
    plot.growth = 0;
    plot.tilled = false;
    plot.fertility = Math.max(8, plot.fertility - 14);
    state.message = crop.name + ' harvested into the basket. Till again to replant.';
  }
  return 'harvest';
}

function checkGoal(state, crop) {
  const goal = currentGoal(state);
  if (goal.cropId === crop.id && goal.season === seasonIndex(state)) {
    state.goalProgress += 1;
    if (state.goalProgress >= goal.need) {
      state.coins += goal.rewardCoins;
      state.seedInv[goal.rewardSeed] += goal.rewardSeedN;
      state.goalsDone += 1;
      state.goalProgress = 0;
      state.goalIndex += 1;
      state.message = 'Almanac goal complete! +' + goal.rewardCoins + ' coins and bonus seed.';
    }
  }
}

export function applyTool(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return 'deny';
  state.selectedPlot = plotIndex;
  if (state.tool === 'hoe') return tillPlot(state, plot);
  if (state.tool === 'seed') return plantSeed(state, plot, state.seedChoice);
  if (state.tool === 'can') return waterPlot(state, plot);
  if (state.tool === 'basket') return harvestPlot(state, plot);
  if (state.tool === 'compost') return compostPlot(state, plot);
  return 'deny';
}

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return false;
  if (state.coins < crop.seedCost) { state.message = 'Not enough coins for ' + crop.name + ' seed.'; return false; }
  state.coins -= crop.seedCost;
  state.seedInv[cropId] += 1;
  state.seedChoice = cropId;
  state.message = 'Bought 1 ' + crop.name + ' seed for ' + crop.seedCost + ' coins.';
  return true;
}

export function sellHarvest(state) {
  let earned = 0;
  let sold = 0;
  for (const crop of CROPS) {
    const n = state.harvestInv[crop.id] || 0;
    if (n > 0) {
      earned += n * sellPrice(state, crop);
      sold += n;
      state.harvestInv[crop.id] = 0;
    }
  }
  if (sold === 0) { state.message = 'The basket is empty. Harvest mature crops first.'; return { sold: 0, earned: 0 }; }
  state.coins += earned;
  state.totalEarned += earned;
  state.message = 'Sold ' + sold + ' harvest for ' + earned + ' coins at the market.';
  return { sold, earned };
}

// One day of growth for a single plot, using the day's weather. endDay
// calls this for every plot; screenshot staging calls it to grow real
// crops to real stages without faking the numbers.
export function growPlotOneDay(state, plot, weatherId) {
  const events = [];
  if (weatherId === 'rain') plot.moisture = Math.min(100, plot.moisture + 34);
  if (!plot.cropId) {
    plot.moisture = Math.max(0, plot.moisture - (weatherId === 'sunny' ? 14 : 8));
    return events;
  }
  const crop = CROP_BY_ID[plot.cropId];
  const favSeason = crop.fav === seasonIndex(state);
  const thirsty = plot.moisture < crop.thirst * 0.55;
  const fed = plot.fertility > 12;
  let rate = 1 / crop.days;
  if (favSeason) rate *= 1.45;
  if (thirsty) rate *= 0.35;
  if (!fed) rate *= 0.5;
  if (weatherId === 'frost') {
    if (crop.hardy) {
      rate *= 0.8;
    } else {
      plot.health -= 34;
      rate *= 0.25;
      events.push(crop.name + ' was nipped by frost');
      if (plot.health <= 0) {
        plot.wilted = true;
        plot.cropId = null;
        plot.growth = 0;
        plot.tilled = false;
        events.push(crop.name + ' wilted in the frost');
        return events;
      }
    }
  }
  const before = stageOf(plot);
  plot.growth = Math.min(1, plot.growth + rate);
  plot.fertility = Math.max(0, plot.fertility - 7);
  plot.moisture = Math.max(0, plot.moisture - (weatherId === 'sunny' ? 26 : weatherId === 'rain' ? 4 : 17));
  plot.wateredToday = false;
  const after = stageOf(plot);
  if (after > before) events.push(crop.name + ' reached ' + ['Seed', 'Sprout', 'Leafy', 'Budding', 'Mature'][after]);
  if (thirsty && plot.growth < 1) events.push(crop.name + ' is thirsty');
  return events;
}

// End the day: sell nothing automatically (the player chooses), grow every
// plot, restore energy, and build the night-market report.
export function endDay(state) {
  const weather = todayWeather(state);
  const grown = [];
  for (const plot of state.plots) {
    grown.push(...growPlotOneDay(state, plot, weather.id));
  }
  const matureNow = state.plots.filter((p) => p.cropId && p.growth >= 1).length;
  const report = {
    dayLabel: 'Night after Day ' + (state.dayIndex + 1),
    weatherLabel: weather.label,
    grown: grown.slice(0, 6),
    matureNow,
    basketValue: CROPS.reduce((sum, c) => sum + (state.harvestInv[c.id] || 0) * sellPrice(state, c), 0),
    tomorrow: tomorrowWeather(state),
    coins: state.coins,
  };
  state.dayIndex = (state.dayIndex + 1) % TOTAL_DAYS;
  state.energy = ENERGY_PER_DAY;
  state.nightReport = report;
  state.screen = 'night';
  state.message = 'A new day dawns. Check the calendar and water what is thirsty.';
  return report;
}

export function dismissNight(state) {
  state.screen = 'play';
  state.nightReport = null;
}
