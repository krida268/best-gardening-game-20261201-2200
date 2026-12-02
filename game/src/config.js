// config.js — crops, seasons, weather, and tuning for Glasshouse Almanac.
// Every name here is invented for this game.

export const VIEW_W = 1024;
export const VIEW_H = 640;

export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

export const START_COINS = 46;
export const ENERGY_PER_DAY = 12;
export const COMPOST_COST = 4;

// Growth stages shown on every plot.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Budding', 'Mature'];

// Six invented crops. days = watered days to mature, thirst = moisture
// wanted (0-100), fav = season index that pays and grows best.
export const CROPS = [
  { id: 'sunpetal', name: 'Sunpetal', days: 3, thirst: 42, fav: 1, price: 18, seedCost: 5, regrow: false, hardy: false, leaf: '#3f9e4d', bloom: '#ffb703', fruit: '#ff8500', shape: 'petal' },
  { id: 'moonmelon', name: 'Moonmelon', days: 5, thirst: 62, fav: 0, price: 34, seedCost: 9, regrow: false, hardy: false, leaf: '#2a9d8f', bloom: '#b8b8ff', fruit: '#5e60ce', shape: 'melon' },
  { id: 'emberpepper', name: 'Emberpepper', days: 4, thirst: 36, fav: 1, price: 26, seedCost: 7, regrow: false, hardy: false, leaf: '#40916c', bloom: '#ffd6a5', fruit: '#e63946', shape: 'pepper' },
  { id: 'frostpea', name: 'Frostpea', days: 2, thirst: 30, fav: 3, price: 14, seedCost: 4, regrow: true, hardy: true, leaf: '#74c69d', bloom: '#caf0f8', fruit: '#90e0a8', shape: 'pod' },
  { id: 'goldroot', name: 'Goldroot', days: 6, thirst: 52, fav: 2, price: 44, seedCost: 12, regrow: false, hardy: true, leaf: '#6a994e', bloom: '#f2e8cf', fruit: '#e9c46a', shape: 'root' },
  { id: 'starberry', name: 'Starberry', days: 3, thirst: 56, fav: 0, price: 22, seedCost: 6, regrow: true, hardy: false, leaf: '#52b788', bloom: '#ffc8dd', fruit: '#ff5d8f', shape: 'star' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Season palettes: the whole garden re-tints as the almanac turns.
export const SEASONS = [
  { name: 'Spring', sky: '#bde0fe', grass: '#95d5b2', soil: '#7f5539', soilWet: '#5f4128', bed: '#a47148', accent: '#ff8fab', bonus: 'Moonmelon & Starberry +60%' },
  { name: 'Summer', sky: '#a2d2ff', grass: '#74c69d', soil: '#8a5a3b', soilWet: '#654026', bed: '#9c6644', accent: '#ffb703', bonus: 'Sunpetal & Emberpepper +60%' },
  { name: 'Autumn', sky: '#ffd6a5', grass: '#d4a373', soil: '#7f4f24', soilWet: '#5c3a1a', bed: '#8a5a3b', accent: '#e76f51', bonus: 'Goldroot +60%' },
  { name: 'Winter', sky: '#caf0f8', grass: '#d8f3dc', soil: '#6f5b4c', soilWet: '#524336', bed: '#7d6653', accent: '#90e0ef', bonus: 'Frostpea +60%' },
];

export const WEATHERS = [
  { id: 'sunny', label: 'Sunny', icon: 'sun' },
  { id: 'cloudy', label: 'Cloudy', icon: 'cloud' },
  { id: 'rain', label: 'Rain', icon: 'rain' },
  { id: 'frost', label: 'Frost', icon: 'frost' },
];

// Tools in toolbar order; keys 1-5 select them.
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'Till soil' },
  { id: 'seed', name: 'Seed Pouch', key: '2', hint: 'Plant seed' },
  { id: 'can', name: 'Watering Can', key: '3', hint: 'Water plot' },
  { id: 'basket', name: 'Harvest Basket', key: '4', hint: 'Pick mature' },
  { id: 'compost', name: 'Compost', key: '5', hint: 'Feed soil' },
];

// Almanac goals: finish one for coins and bonus seed, then the next opens.
export const GOALS = [
  { text: 'Harvest 3 Sunpetal in Summer', cropId: 'sunpetal', season: 1, need: 3, rewardCoins: 30, rewardSeed: 'starberry', rewardSeedN: 3 },
  { text: 'Harvest 2 Moonmelon in Spring', cropId: 'moonmelon', season: 0, need: 2, rewardCoins: 40, rewardSeed: 'goldroot', rewardSeedN: 2 },
  { text: 'Harvest 4 Frostpea in Winter', cropId: 'frostpea', season: 3, need: 4, rewardCoins: 36, rewardSeed: 'sunpetal', rewardSeedN: 4 },
  { text: 'Harvest 3 Goldroot in Autumn', cropId: 'goldroot', season: 2, need: 3, rewardCoins: 55, rewardSeed: 'moonmelon', rewardSeedN: 3 },
  { text: 'Harvest 5 Starberry in Spring', cropId: 'starberry', season: 0, need: 5, rewardCoins: 45, rewardSeed: 'emberpepper', rewardSeedN: 4 },
  { text: 'Harvest 4 Emberpepper in Summer', cropId: 'emberpepper', season: 1, need: 4, rewardCoins: 48, rewardSeed: 'frostpea', rewardSeedN: 5 },
];

// Deterministic weather for a given almanac day, so screenshots and
// replays agree. Rain and frost are rare enough to plan around.
export function weatherForDay(dayIndex, seed) {
  let h = (dayIndex + 1) * 2654435761 + (seed | 0) * 40503;
  h = (h ^ (h >> 13)) >>> 0;
  const r = h % 100;
  const season = Math.floor(dayIndex / DAYS_PER_SEASON) % SEASON_COUNT;
  if (season === 3 && r < 30) return WEATHERS[3]; // winter frosts
  if (r < 22) return WEATHERS[2]; // rain
  if (r < 55) return WEATHERS[0]; // sunny
  return WEATHERS[1]; // cloudy
}

// Market drift: each crop's price wobbles day to day, so holding a full
// basket for tomorrow's market is a real gamble. Deterministic per day.
export function priceDriftForDay(dayIndex, cropIndex, seed) {
  let h = (dayIndex + 3) * 1103515245 + (cropIndex + 1) * 12345 + (seed | 0) * 7919;
  h = (h ^ (h >> 9)) >>> 0;
  return ((h % 41) - 15) / 100; // -15% .. +25%
}

// Harvest quality: a crop picked while its moisture sits near its thirst
// and the soil is fed comes up Perfect and sells for half again as much.
export const PERFECT_PRICE_BONUS = 0.5;
export const SOGGY_MOISTURE = 92; // above this, roots sulk and growth slows

export function seasonIndexForDay(dayIndex) {
  return Math.floor(dayIndex / DAYS_PER_SEASON) % SEASON_COUNT;
}

export function dayInSeason(dayIndex) {
  return (dayIndex % DAYS_PER_SEASON) + 1;
}
