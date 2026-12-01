// The garden's rules: planting, watering, harvesting, clearing, buying seeds,
// refilling the can, and the day's end — dawn growth, weather, weeds and the
// season's close. Every rule reads state.js and mutates it in place, returning
// a short event string the caller can announce or play a sound for.
import { CROPS, CROP_BY_ID, WEATHER } from './config.js';
import { pickWeighted } from './random.js';
import { seasonOf, sellValue, isRipe } from './state.js';

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_CLEAR = 8;
export const EVENT_COIN = 16;
export const EVENT_ERROR = 32;
export const EVENT_DAY = 64;
export const EVENT_OVER = 128;

function say(state, message, kind = 'info') {
  state.message = message;
  state.messageKind = kind;
  state.log.push(`Day ${state.day}: ${message}`);
  if (state.log.length > 40) state.log.shift();
}

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return EVENT_NONE;
  if (state.coins < crop.seedPrice) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedPrice}c).`, 'error');
    return EVENT_ERROR;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.selectedCrop = cropId;
  say(state, `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`);
  return EVENT_COIN;
}

export function plantAt(state, plot) {
  if (!plot) return EVENT_NONE;
  if (plot.weed) {
    say(state, 'A weed blocks this plot — clear it first.', 'error');
    return EVENT_ERROR;
  }
  if (plot.crop) {
    say(state, 'Something already grows here.', 'error');
    return EVENT_ERROR;
  }
  const cropId = state.selectedCrop;
  if (state.seeds[cropId] <= 0) {
    say(state, `No ${CROP_BY_ID[cropId].name} seeds left — buy more in the seed shop.`, 'error');
    return EVENT_ERROR;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.moisture = Math.max(plot.moisture, 1);
  say(state, `Planted ${CROP_BY_ID[cropId].name}. Water it every day to grow.`);
  return EVENT_PLANT;
}

export function waterAt(state, plot) {
  if (!plot) return EVENT_NONE;
  if (state.can <= 0) {
    say(state, 'The can is empty — click the pond to refill it.', 'error');
    return EVENT_ERROR;
  }
  if (!plot.crop && !plot.weed) {
    say(state, 'Nothing to water here yet — plant a seed first.', 'error');
    return EVENT_ERROR;
  }
  state.can -= 1;
  plot.moisture = 2;
  say(state, plot.crop ? `Watered the ${CROP_BY_ID[plot.crop].name}.` : 'Watered the soil.');
  return EVENT_WATER;
}

export function harvestAt(state, plot) {
  if (!plot || !plot.crop) return EVENT_NONE;
  if (!isRipe(plot)) {
    say(state, `The ${CROP_BY_ID[plot.crop].name} is not ripe yet — keep watering it.`, 'error');
    return EVENT_ERROR;
  }
  const cropId = plot.crop;
  const value = sellValue(state, cropId);
  const bonus = seasonOf(state.day).bonus.includes(cropId);
  state.coins += value;
  state.earnedTotal += value;
  state.harvest[cropId] += 1;
  state.harvestedCount += 1;
  plot.crop = null;
  plot.progress = 0;
  plot.moisture = 1;
  say(state, `Harvested ${CROP_BY_ID[cropId].name} for ${value} coins${bonus ? ' — in-season bonus!' : '.'}`, 'good');
  return EVENT_HARVEST | EVENT_COIN;
}

export function clearAt(state, plot) {
  if (!plot) return EVENT_NONE;
  if (plot.weed) {
    plot.weed = false;
    say(state, 'Pulled the weed out. The plot is clear again.');
    return EVENT_CLEAR;
  }
  if (plot.crop) {
    const name = CROP_BY_ID[plot.crop].name;
    plot.crop = null;
    plot.progress = 0;
    say(state, `Cleared the ${name} to make room.`);
    return EVENT_CLEAR;
  }
  say(state, 'Nothing to clear here.', 'error');
  return EVENT_ERROR;
}

export function refillCan(state) {
  if (state.can >= state.canCapacity) {
    say(state, 'The watering can is already full.', 'error');
    return EVENT_ERROR;
  }
  state.can = state.canCapacity;
  say(state, 'Refilled the watering can at the pond.');
  return EVENT_WATER;
}

/** Roll tomorrow's weather, grow watered crops, dry the soil, sprout weeds. */
export function endDay(state) {
  if (state.over) return EVENT_NONE;
  const summary = { grew: 0, ripened: 0, weeds: 0, rained: false };
  const season = seasonOf(state.day);
  const winter = season.id === 'winter';
  for (const plot of state.plots) {
    if (plot.crop) {
      if (plot.moisture > 0) {
        const before = plot.progress;
        plot.progress += winter ? 0.5 : 1;
        summary.grew += 1;
        const crop = CROP_BY_ID[plot.crop];
        if (before < crop.growDays && plot.progress >= crop.growDays) summary.ripened += 1;
      }
      plot.moisture = Math.max(0, plot.moisture - 1);
    }
  }
  // Weeds: one or two sprout on empty, weed-free plots overnight.
  const empty = state.plots.filter((plot) => !plot.crop && !plot.weed);
  const weedCount = empty.length > 0 ? state.random.int(3) : 0;
  for (let i = 0; i < weedCount && empty.length > 0; i += 1) {
    const pick = empty.splice(state.random.int(empty.length), 1)[0];
    pick.weed = true;
    summary.weeds += 1;
  }
  state.day += 1;
  if (state.day > state.totalDays) {
    state.over = true;
    state.won = state.coins >= state.goalCoins;
    state.daySummary = summary;
    say(state, state.won
      ? `Harvest Festival! You finished with ${state.coins} coins — the garden fed the village.`
      : `Season's end: ${state.coins} coins of the ${state.goalCoins} goal. The garden rests until spring.`,
    state.won ? 'good' : 'info');
    return EVENT_DAY | EVENT_OVER;
  }
  state.weather = pickWeighted(state.random, WEATHER);
  if (state.weather.id === 'rain') {
    summary.rained = true;
    state.rainToday = true;
    for (const plot of state.plots) plot.moisture = 2;
  } else {
    state.rainToday = false;
  }
  state.can = state.canCapacity;
  state.daySummary = summary;
  const parts = [];
  if (summary.grew > 0) parts.push(`${summary.grew} crop${summary.grew === 1 ? '' : 's'} grew`);
  if (summary.ripened > 0) parts.push(`${summary.ripened} ripened`);
  if (summary.weeds > 0) parts.push(`${summary.weeds} weed${summary.weeds === 1 ? '' : 's'} sprouted`);
  if (summary.rained) parts.push('rain watered every bed');
  say(state, `Day ${state.day} — ${seasonOf(state.day).name}. ${parts.length ? `${parts.join(', ')} overnight.` : 'A quiet night in the garden.'}`);
  return EVENT_DAY;
}
