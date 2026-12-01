// The garden's state: one object, built fresh per game, that the simulation
// mutates and the renderer reads. Nothing here draws or listens — it is data.
import {
  BEDS, PLOTS_PER_BED, CROPS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS,
  START_COINS, CAN_CAPACITY, GOAL_COINS,
} from './config.js';
import { createRandom, pickWeighted } from './random.js';
import { WEATHER } from './config.js';

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function seasonDayOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function createGame(seed) {
  const random = createRandom(seed);
  const plots = [];
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
      plots.push({ bed, slot, crop: null, progress: 0, moisture: 0, weed: false });
    }
  }
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 0;
    harvest[crop.id] = 0;
  }
  seeds.lettuce = 6;
  seeds.carrot = 4;
  seeds.strawberry = 3;
  seeds.tomato = 2;
  seeds.corn = 1;
  seeds.pumpkin = 1;
  return {
    seed,
    random,
    day: 1,
    totalDays: TOTAL_DAYS,
    coins: START_COINS,
    goalCoins: GOAL_COINS,
    can: CAN_CAPACITY,
    canCapacity: CAN_CAPACITY,
    weather: pickWeighted(random, WEATHER),
    plots,
    seeds,
    harvest,
    harvestedCount: 0,
    earnedTotal: 0,
    selectedCrop: 'lettuce',
    tool: 'water',
    hover: null,
    message: 'Welcome to Sprout & Season! Plant seeds, water them, harvest at ripeness.',
    messageKind: 'info',
    log: [],
    over: false,
    won: false,
    muted: false,
    best: 0,
    daySummary: null,
    showHelp: false,
    rainToday: false,
  };
}

/** Coins a ripe crop sells for, with the season bonus applied. */
export function sellValue(state, cropId) {
  const crop = CROPS.find((item) => item.id === cropId);
  const season = seasonOf(state.day);
  const bonus = season.bonus.includes(cropId) ? 2 : 1;
  return crop.sellPrice * bonus;
}

/** Is this crop in season right now? */
export function inSeason(state, cropId) {
  return seasonOf(state.day).bonus.includes(cropId);
}

/** Growth stage 0..3 of a planted plot, from watered days so far. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS.find((item) => item.id === plot.crop);
  const fraction = Math.min(1, plot.progress / crop.growDays);
  return Math.min(3, Math.floor(fraction * 4));
}

export function isRipe(plot) {
  if (!plot.crop) return false;
  const crop = CROPS.find((item) => item.id === plot.crop);
  return plot.progress >= crop.growDays;
}
