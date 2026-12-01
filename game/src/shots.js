// The screenshot scenes behind ?shot=cover|mid|harvest|finale. Each one plays
// the real rules forward from a fresh garden for a fixed number of days, using
// the same plant / water / harvest / buy calls a player uses, so every frame is
// what a real game looks like — and the same seed always gives the same frame.
import { CROPS } from './config.js';
import { createGame } from './state.js';
import { buySeed, plantAt, waterAt, harvestAt, clearAt, refillCan, endDay } from './sim.js';
import { SCREEN_PLAY } from './render.js';

// A fixed planting plan: which crop goes on which bed, so the garden shows
// several crops at several stages in every shot.
const PLAN = [
  'lettuce', 'carrot', 'strawberry', 'tomato', 'corn', 'pumpkin',
  'carrot', 'lettuce', 'tomato', 'strawberry', 'pumpkin', 'corn',
  'strawberry', 'tomato', 'lettuce', 'carrot', 'corn', 'pumpkin',
  'tomato', 'pumpkin', 'carrot', 'lettuce', 'strawberry', 'corn',
];

function playDays(state, days) {
  for (let day = 0; day < days; day += 1) {
    // Clear any weeds first, so no bed stays blocked.
    for (const plot of state.plots) {
      if (plot.weed) clearAt(state, plot);
    }
    // Stock up: two of every seed we can afford, keeping a 15-coin reserve so
    // the purse never runs dry mid-season.
    for (const crop of CROPS) {
      for (let i = 0; i < 2; i += 1) {
        if (state.coins >= crop.seedPrice + 15) buySeed(state, crop.id);
      }
    }
    // Plant the plan on every empty, weed-free plot — but stop planting on the
    // last day, so the final plantings have a night to sprout before the shot.
    if (day < days - 1) {
      state.plots.forEach((plot, index) => {
        if (!plot.crop && !plot.weed) {
          state.selectedCrop = PLAN[index % PLAN.length];
          plantAt(state, plot);
        }
      });
    }
    // Water every planted plot, refilling at the pond when the can runs dry.
    for (const plot of state.plots) {
      if (plot.crop && plot.moisture < 2) {
        if (state.can <= 0) refillCan(state);
        waterAt(state, plot);
      }
    }
    // Harvest anything ripe — but not on the last two days, so the shot shows
    // ripe crops glowing gold in the beds instead of empty soil.
    if (day < days - 2) {
      for (const plot of state.plots) {
        if (plot.crop) harvestAt(state, plot);
      }
    }
    if (day < days - 1) endDay(state);
  }
}

/**
 * Set the game to the named scene and return the screen to draw over it.
 * cover: day 6, summer, a half-grown mixed garden. mid: day 10, the season
 * turns. harvest: day 14, baskets full. finale: day 18, late autumn, a rich
 * garden and a fat purse. Every scene leaves the watering can in hand.
 */
export function stageShot(name, seed) {
  const state = createGame(seed);
  const days = name === 'mid' ? 9 : name === 'harvest' ? 13 : name === 'finale' ? 17 : 5;
  playDays(state, days);
  // Top up the can and leave the water tool selected: the watering can in hand.
  state.can = state.canCapacity;
  state.tool = 'water';
  state.selectedCrop = CROPS.find((crop) => state.seeds[crop.id] > 0)?.id ?? 'lettuce';
  state.message = 'The garden is growing — water daily, harvest when ripe, mind the seasons.';
  state.messageKind = 'info';
  return { state, screen: SCREEN_PLAY };
}
