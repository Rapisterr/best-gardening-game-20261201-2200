// Boot and the one loop: input is read every frame, the world only changes
// when the player acts (this is a turn-based garden — growth happens overnight),
// and the renderer paints what is there. The game moves between three
// screens: title, play and season over.
//
// ?seed=N fixes the weather and weeds. ?shot=cover|mid|harvest|finale (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { VIEW, CROPS, CROP_BY_ID, TOOLS } from './config.js';
import { createGame } from './state.js';
import {
  buySeed, plantAt, waterAt, harvestAt, clearAt, refillCan, endDay,
  EVENT_PLANT, EVENT_WATER, EVENT_HARVEST, EVENT_CLEAR, EVENT_COIN,
  EVENT_ERROR, EVENT_DAY, EVENT_OVER,
} from './sim.js';
import { createInput, ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_HELP } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, plotRect, layout } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'sprout-and-season-best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();
const fx = [];

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const { state, screen } = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(state, screen, fx, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let state = createGame(seed);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function playEvent(events) {
    if (events & EVENT_ERROR) audio.error();
    if (events & EVENT_PLANT) audio.plant();
    if (events & EVENT_WATER) audio.water();
    if (events & EVENT_HARVEST) audio.harvest();
    if (events & EVENT_COIN) audio.coin();
    if (events & EVENT_CLEAR) audio.clear();
    if (events & EVENT_DAY) audio.day();
    if (events & EVENT_OVER) {
      if (state.won) audio.win();
      screen = SCREEN_OVER;
      if (state.coins > best) {
        best = state.coins;
        saveBest(best);
      }
    }
  }

  function startGame() {
    state = createGame(Math.floor(Math.random() * 4294967296));
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endDayAction() {
    if (screen !== SCREEN_PLAY || state.over) return;
    const events = endDay(state);
    state.bannerUntil = Date.now() + 4200;
    playEvent(events);
    announce(state.message);
  }

  function plotAt(point) {
    for (const plot of state.plots) {
      const rect = plotRect(plot.bed, plot.slot);
      if (point.x >= rect.x && point.x < rect.x + rect.width && point.y >= rect.y && point.y < rect.y + rect.height) {
        return plot;
      }
    }
    return null;
  }

  function useToolOn(plot) {
    let events = 0;
    if (state.tool === 'plant') {
      events = plantAt(state, plot);
      if (events & EVENT_PLANT) {
        const rect = plotRect(plot.bed, plot.slot);
        fx.push({ kind: 'text', label: CROP_BY_ID[state.selectedCrop].name, x: rect.x + rect.width / 2, y: rect.y + 8, life: 50, maxLife: 50, color: '#ffffff' });
      }
    } else if (state.tool === 'water') {
      events = waterAt(state, plot);
      if (events & EVENT_WATER) {
        const rect = plotRect(plot.bed, plot.slot);
        for (let i = 0; i < 5; i += 1) {
          fx.push({ kind: 'drop', x: rect.x + 20 + i * 22, y: rect.y + 10, life: 30, maxLife: 30 });
        }
      }
    } else if (state.tool === 'harvest') {
      const before = state.coins;
      events = harvestAt(state, plot);
      if (events & EVENT_HARVEST) {
        const rect = plotRect(plot.bed, plot.slot);
        fx.push({ kind: 'text', label: `+${state.coins - before}c`, x: rect.x + rect.width / 2, y: rect.y + 8, life: 55, maxLife: 55, color: '#e9b44c' });
      }
    } else if (state.tool === 'clear') {
      events = clearAt(state, plot);
    }
    playEvent(events);
    announce(state.message);
  }

  function handleClick(point) {
    if (!point) return;
    const ui = layout();
    if (state.showHelp) {
      state.showHelp = false;
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    // Toolbar tools
    for (const tool of ui.tools) {
      const r = tool.rect;
      if (point.x >= r.x && point.x < r.x + r.width && point.y >= r.y && point.y < r.y + r.height) {
        state.tool = tool.id;
        state.message = tool.hint;
        return;
      }
    }
    // End Day
    const end = ui.endDay;
    if (point.x >= end.x && point.x < end.x + end.width && point.y >= end.y && point.y < end.y + end.height) {
      endDayAction();
      return;
    }
    // Mute / help
    for (const button of [ui.mute, ui.help]) {
      if (point.x >= button.x && point.x < button.x + button.width && point.y >= button.y && point.y < button.y + button.height) {
        if (button === ui.mute) {
          state.muted = !state.muted;
          audio.setMuted(state.muted);
        } else {
          state.showHelp = true;
        }
        return;
      }
    }
    // Watering can / pond refill
    const can = ui.can;
    const pond = ui.pond;
    const inCan = point.x >= can.x && point.x < can.x + can.width && point.y >= can.y && point.y < can.y + can.height;
    const inPond = point.x >= pond.x && point.x < pond.x + pond.width && point.y >= pond.y && point.y < pond.y + pond.height;
    if (inCan || inPond) {
      playEvent(refillCan(state));
      announce(state.message);
      return;
    }
    // Seed shop rows and Buy buttons
    for (const row of ui.seedRows) {
      if (point.x >= row.buy.x && point.x < row.buy.x + row.buy.width && point.y >= row.buy.y && point.y < row.buy.y + row.buy.height) {
        playEvent(buySeed(state, row.crop.id));
        announce(state.message);
        return;
      }
      if (point.x >= row.rect.x && point.x < row.rect.x + row.rect.width && point.y >= row.rect.y && point.y < row.rect.y + row.rect.height) {
        state.selectedCrop = row.crop.id;
        state.tool = 'plant';
        state.message = `${row.crop.name} selected — click a bed to plant it.`;
        announce(state.message);
        return;
      }
    }
    // Garden plots
    const plot = plotAt(point);
    if (plot) useToolOn(plot);
  }

  function handleKeys() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (state.showHelp) state.showHelp = false;
    }
    if (actions & ACTION_END_DAY) endDayAction();
    if (actions & ACTION_MUTE) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
    }
    if (actions & ACTION_HELP) state.showHelp = !state.showHelp;
    const toolId = input.takeTool();
    if (toolId) {
      state.tool = toolId;
      state.message = TOOLS[toolId].hint;
      announce(state.message);
    }
    const cropStep = input.takeCropStep();
    if (cropStep !== null) {
      const index = CROPS.findIndex((crop) => crop.id === state.selectedCrop);
      const next = CROPS[(index + cropStep + CROPS.length) % CROPS.length];
      state.selectedCrop = next.id;
      state.message = `${next.name} selected — click a bed to plant it.`;
      announce(state.message);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const mouse = input.mouse();
    state.hover = null;
    if (mouse.inside && screen === SCREEN_PLAY) {
      const plot = plotAt(mouse);
      if (plot) state.hover = { bed: plot.bed, slot: plot.slot };
    }
    handleKeys();
    handleClick(input.takeClick());
    for (let i = fx.length - 1; i >= 0; i -= 1) {
      fx[i].life -= 1;
      fx[i].y -= 0.6;
      if (fx[i].life <= 0) fx.splice(i, 1);
    }
    renderer.draw(state, screen, fx, best);
    last = now;
  }

  announce('Sprout and Season. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
