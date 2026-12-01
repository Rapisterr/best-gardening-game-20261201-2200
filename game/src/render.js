// Every pixel the player sees: the sky and grass, the four beds and their crops
// at each growth stage, the season calendar, the seed shop and harvest basket,
// the tool belt, and the title and game-over screens. All drawing is plain
// canvas 2D, no images, so the game needs no network and no assets.
import {
  VIEW, TOP_BAR, CALENDAR, GARDEN, PANEL, TOOLBAR,
  BEDS, PLOTS_PER_BED, BED_GAP, PLOT_GAP,
  SEASONS, DAYS_PER_SEASON, CROPS, CROP_BY_ID, TOOLS, PALETTE,
} from './config.js';
import { seasonOf, seasonDayOf, stageOf, isRipe, sellValue, inSeason } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, value, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function plotRect(bed, slot) {
  const bedWidth = GARDEN.width;
  const bedHeight = (GARDEN.height - BED_GAP * (BEDS - 1) - 34) / BEDS;
  const plotWidth = (bedWidth - PLOT_GAP * (PLOTS_PER_BED - 1)) / PLOTS_PER_BED;
  const x = GARDEN.x + slot * (plotWidth + PLOT_GAP);
  const y = GARDEN.y + bed * (bedHeight + BED_GAP);
  return { x, y, width: plotWidth, height: bedHeight };
}

function bedRect(bed) {
  const first = plotRect(bed, 0);
  const last = plotRect(bed, PLOTS_PER_BED - 1);
  return { x: first.x - 6, y: first.y - 6, width: last.x + last.width - first.x + 12, height: first.height + 12 };
}

export function layout() {
  const toolWidth = 150;
  const tools = Object.values(TOOLS).map((tool, i) => ({
    ...tool,
    rect: { x: 16 + i * (toolWidth + 10), y: TOOLBAR.y + 10, width: toolWidth, height: 46 },
  }));
  const seedRows = CROPS.map((crop, i) => ({
    crop,
    rect: { x: PANEL.x + 10, y: PANEL.y + 128 + i * 34, width: PANEL.width - 20, height: 30 },
    buy: { x: PANEL.x + PANEL.width - 62, y: PANEL.y + 131 + i * 34, width: 52, height: 24 },
  }));
  return {
    tools,
    seedRows,
    can: { x: PANEL.x + 10, y: PANEL.y + 34, width: PANEL.width - 20, height: 78 },
    endDay: { x: VIEW.width - 176, y: TOP_BAR.y + 9, width: 160, height: 38 },
    mute: { x: VIEW.width - 216, y: TOP_BAR.y + 9, width: 32, height: 38 },
    help: { x: VIEW.width - 252, y: TOP_BAR.y + 9, width: 32, height: 38 },
    pond: { x: GARDEN.x, y: GARDEN.y + GARDEN.height - 30, width: 180, height: 26 },
  };
}

function drawSproutIcon(ctx, x, y, size, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size * 0.09;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.4);
  ctx.lineTo(x, y - size * 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - size * 0.22, y - size * 0.2, size * 0.26, size * 0.13, -0.6, 0, Math.PI * 2);
  ctx.ellipse(x + size * 0.22, y - size * 0.2, size * 0.26, size * 0.13, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCanIcon(ctx, x, y, w, h, level, capacity) {
  ctx.fillStyle = '#5b7fa6';
  rr(ctx, x, y + h * 0.25, w * 0.62, h * 0.6, 5);
  ctx.fill();
  ctx.fillStyle = '#4a6b8c';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.6, y + h * 0.35);
  ctx.lineTo(x + w, y + h * 0.1);
  ctx.lineTo(x + w, y + h * 0.28);
  ctx.lineTo(x + w * 0.66, y + h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a6b8c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x + w * 0.12, y + h * 0.5, w * 0.16, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  const fillH = (h * 0.5 * level) / capacity;
  ctx.fillStyle = PALETTE.water;
  rr(ctx, x + 3, y + h * 0.8 - fillH, w * 0.62 - 6, fillH, 3);
  ctx.fill();
  for (let i = 0; i < capacity; i += 1) {
    ctx.fillStyle = i < level ? '#2f6fb0' : '#cfd8dc';
    ctx.fillRect(x + 8 + i * ((w * 0.62 - 16) / capacity), y + h * 0.92, 5, 4);
  }
}

function drawCrop(ctx, crop, stage, cx, cy, size, ripe) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    ctx.fillStyle = '#e8dcc0';
    for (const [dx, dy] of [[-8, 2], [6, -3], [0, 6]]) {
      ctx.beginPath();
      ctx.arc(dx * (s / 60), dy * (s / 60), 2.5 * (s / 60), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const leaf = '#4d8a3f';
  const leafLight = '#6aa854';
  if (stage === 1) {
    ctx.fillStyle = leafLight;
    ctx.beginPath();
    ctx.ellipse(-s * 0.12, -s * 0.1, s * 0.16, s * 0.08, -0.5, 0, Math.PI * 2);
    ctx.ellipse(s * 0.12, -s * 0.1, s * 0.16, s * 0.08, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.08);
    ctx.lineTo(0, -s * 0.08);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // Stages 2 and 3 share the plant body; stage 3 adds the fruit.
  ctx.strokeStyle = leaf;
  ctx.lineWidth = 3 * (s / 60);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.18);
  ctx.lineTo(0, -s * 0.12);
  ctx.stroke();
  ctx.fillStyle = leafLight;
  for (const [dx, dy, rot] of [[-0.2, -0.05, -0.6], [0.2, -0.05, 0.6], [0, -0.18, 0]]) {
    ctx.beginPath();
    ctx.ellipse(dx * s, dy * s, s * 0.2, s * 0.09, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) {
    ctx.fillStyle = crop.fruit;
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1;
    if (crop.id === 'lettuce') {
      ctx.fillStyle = '#8fd18a';
      for (const [dx, dy, r] of [[-0.14, 0.02, 0.2], [0.14, 0.02, 0.2], [0, -0.1, 0.22], [0, 0.08, 0.2]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.id === 'carrot') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, s * 0.05);
      ctx.lineTo(s * 0.1, s * 0.05);
      ctx.lineTo(0, s * 0.3);
      ctx.closePath();
      ctx.fill();
    } else if (crop.id === 'corn') {
      ctx.fillStyle = '#f7d774';
      rr(ctx, -s * 0.09, -s * 0.22, s * 0.18, s * 0.4, s * 0.08);
      ctx.fill();
      ctx.strokeStyle = '#d9a92f';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.07, (-s * 0.14 + i * s * 0.1));
        ctx.lineTo(s * 0.07, (-s * 0.14 + i * s * 0.1));
        ctx.stroke();
      }
    } else if (crop.id === 'pumpkin') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, s * 0.12, s * 0.3, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c25e1e';
      ctx.lineWidth = 2;
      for (const dx of [-0.12, 0, 0.12]) {
        ctx.beginPath();
        ctx.ellipse(dx * s, s * 0.12, s * 0.05, s * 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // strawberry / tomato: round fruit hanging from the leaves
      for (const [dx, dy] of [[-0.18, 0.06], [0.16, 0.1], [0, -0.04]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, s * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  if (ripe) {
    ctx.fillStyle = '#ffd94d';
    const star = (sx, sy, r) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : r * 0.45;
        ctx[i === 0 ? 'moveTo' : 'lineTo'](sx + Math.cos(angle) * rad, sy + Math.sin(angle) * rad);
      }
      ctx.closePath();
      ctx.fill();
    };
    star(-s * 0.34, -s * 0.3, s * 0.09);
    star(s * 0.34, -s * 0.34, s * 0.07);
  }
  ctx.restore();
}

function drawWeed(ctx, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#3f6b2f';
  ctx.lineWidth = 3;
  for (const angle of [-0.7, -0.3, 0, 0.3, 0.7]) {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.15);
    ctx.quadraticCurveTo(Math.sin(angle) * size * 0.2, -size * 0.1, Math.sin(angle) * size * 0.3, -size * 0.28);
    ctx.stroke();
  }
  ctx.fillStyle = '#b678d8';
  ctx.beginPath();
  ctx.arc(0, -size * 0.3, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWeatherIcon(ctx, weather, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  if (weather === 'sunny') {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.42, Math.sin(a) * size * 0.42);
      ctx.lineTo(Math.cos(a) * size * 0.55, Math.sin(a) * size * 0.55);
      ctx.stroke();
    }
  } else if (weather === 'rain') {
    ctx.fillStyle = '#8fa8b8';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.05, size * 0.34, size * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.water;
    ctx.lineWidth = 2.5;
    for (const dx of [-0.2, 0, 0.2]) {
      ctx.beginPath();
      ctx.moveTo(dx * size, size * 0.25);
      ctx.lineTo((dx - 0.06) * size, size * 0.45);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#b8c4c9';
    ctx.beginPath();
    ctx.ellipse(-size * 0.08, 0, size * 0.3, size * 0.2, 0, 0, Math.PI * 2);
    ctx.ellipse(size * 0.12, size * 0.04, size * 0.26, size * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground() {
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, CALENDAR.y + CALENDAR.height, VIEW.width, VIEW.height - CALENDAR.y - CALENDAR.height);
    // Grass texture: darker tufts.
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 90; i += 1) {
      const x = ((i * 137) % 1260) + 10;
      const y = 120 + ((i * 211) % 520);
      ctx.fillRect(x, y, 14, 3);
    }
  }

  function drawTopBar(state, screen, best) {
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.width, TOP_BAR.height);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, TOP_BAR.height - 3, VIEW.width, 3);
    drawSproutIcon(ctx, 34, 30, 26, PALETTE.accent);
    text(ctx, 'Sprout & Season', 52, 30, 24, PALETTE.ink, '800');
    text(ctx, 'a garden of four seasons', 268, 32, 13, PALETTE.inkSoft, '500');
    // Coins
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(560, 28, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'C', 560, 29, 14, '#7a5c00', '800', 'center');
    text(ctx, `${state.coins} coins`, 580, 29, 19, PALETTE.ink, '700');
    text(ctx, `Goal ${state.goalCoins}`, 668, 30, 13, PALETTE.inkSoft, '500');
    // Day / season / weather
    const season = seasonOf(state.day);
    text(ctx, `Day ${Math.min(state.day, state.totalDays)} / ${state.totalDays}`, 780, 22, 17, PALETTE.ink, '700');
    text(ctx, `${season.name} · day ${seasonDayOf(state.day)} of ${DAYS_PER_SEASON}`, 780, 42, 13, PALETTE.inkSoft, '500');
    drawWeatherIcon(ctx, state.weather.id, 988, 28, 30);
    const ui = layout();
    // Help / mute
    ctx.fillStyle = '#efe3c2';
    rr(ctx, ui.help.x, ui.help.y, ui.help.width, ui.help.height, 8);
    ctx.fill();
    text(ctx, '?', ui.help.x + 16, ui.help.y + 20, 18, PALETTE.ink, '800', 'center');
    ctx.fillStyle = '#efe3c2';
    rr(ctx, ui.mute.x, ui.mute.y, ui.mute.width, ui.mute.height, 8);
    ctx.fill();
    text(ctx, state.muted ? 'X' : 'S', ui.mute.x + 16, ui.mute.y + 20, 15, PALETTE.ink, '800', 'center');
    // End day
    ctx.fillStyle = screen === SCREEN_PLAY ? PALETTE.accent : '#9aa08a';
    rr(ctx, ui.endDay.x, ui.endDay.y, ui.endDay.width, ui.endDay.height, 10);
    ctx.fill();
    text(ctx, state.over ? 'Season over' : 'End Day', ui.endDay.x + 80, ui.endDay.y + 20, 17, '#ffffff', '700', 'center');
  }

  function drawCalendar(state) {
    ctx.fillStyle = '#f7ead0';
    ctx.fillRect(CALENDAR.x, CALENDAR.y, CALENDAR.width, CALENDAR.height);
    const cellW = 54;
    const startX = 150;
    text(ctx, 'Season calendar', 16, CALENDAR.y + 24, 14, PALETTE.inkSoft, '700');
    for (let day = 1; day <= state.totalDays; day += 1) {
      const season = seasonOf(day);
      const x = startX + (day - 1) * cellW;
      const y = CALENDAR.y + 6;
      const current = day === state.day && !state.over;
      const past = day < state.day;
      ctx.fillStyle = current ? '#fff3c4' : season.color;
      ctx.globalAlpha = past ? 0.45 : 1;
      rr(ctx, x, y, cellW - 4, 34, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (current) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      text(ctx, String(day), x + (cellW - 4) / 2, y + 12, 13, PALETTE.ink, current ? '800' : '600', 'center');
      if (day % DAYS_PER_SEASON === 1) {
        text(ctx, season.name, x + 2, y + 28, 9, PALETTE.ink, '700');
      }
    }
  }

  function drawBeds(state, screen) {
    for (let bed = 0; bed < BEDS; bed += 1) {
      const bedBox = bedRect(bed);
      ctx.fillStyle = PALETTE.bedWood;
      rr(ctx, bedBox.x, bedBox.y, bedBox.width, bedBox.height, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      rr(ctx, bedBox.x, bedBox.y + bedBox.height - 8, bedBox.width, 8, 6);
      ctx.fill();
    }
    for (const plot of state.plots) {
      const rect = plotRect(plot.bed, plot.slot);
      const soil = plot.moisture === 0 ? PALETTE.soil : plot.moisture === 1 ? '#7a4e31' : PALETTE.soilWet;
      ctx.fillStyle = soil;
      rr(ctx, rect.x, rect.y, rect.width, rect.height, 10);
      ctx.fill();
      // Soil furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.14)';
      ctx.lineWidth = 2;
      for (let i = 1; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(rect.x + 8, rect.y + (rect.height / 3) * i);
        ctx.lineTo(rect.x + rect.width - 8, rect.y + (rect.height / 3) * i);
        ctx.stroke();
      }
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2 + 4;
      if (plot.weed) drawWeed(ctx, cx, cy, 46);
      else if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        drawCrop(ctx, crop, stageOf(plot), cx, cy, 84, isRipe(plot));
        if (isRipe(plot)) {
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 3;
          rr(ctx, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 9);
          ctx.stroke();
        }
      }
      // Moisture drops
      if (plot.moisture > 0) {
        ctx.fillStyle = PALETTE.water;
        for (let i = 0; i < plot.moisture; i += 1) {
          ctx.beginPath();
          ctx.arc(rect.x + rect.width - 14 - i * 12, rect.y + 12, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Hover highlight
      if (state.hover && state.hover.bed === plot.bed && state.hover.slot === plot.slot && screen === SCREEN_PLAY) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 3;
        rr(ctx, rect.x + 1, rect.y + 1, rect.width - 2, rect.height - 2, 9);
        ctx.stroke();
      }
    }
    // The pond, bottom-left of the garden: click it to refill the can.
    const ui = layout();
    ctx.fillStyle = '#7ec8e8';
    rr(ctx, ui.pond.x, ui.pond.y, ui.pond.width, ui.pond.height, 13);
    ctx.fill();
    ctx.fillStyle = '#4aa3df';
    rr(ctx, ui.pond.x + 8, ui.pond.y + 14, ui.pond.width - 16, 8, 4);
    ctx.fill();
    text(ctx, 'Pond — click to refill the can', ui.pond.x + 90, ui.pond.y + 13, 12, '#14425e', '700', 'center');
  }

  function drawPanel(state) {
    const ui = layout();
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'Watering can', PANEL.x + 14, PANEL.y + 20, 15, PALETTE.ink, '800');
    drawCanIcon(ctx, PANEL.x + 14, PANEL.y + 34, 60, 44, state.can, state.canCapacity);
    text(ctx, `${state.can} / ${state.canCapacity} water`, PANEL.x + 86, PANEL.y + 48, 14, PALETTE.ink, '700');
    text(ctx, 'Click the can or the pond to refill', PANEL.x + 86, PANEL.y + 66, 11, PALETTE.inkSoft, '500');
    text(ctx, 'Seed shop — click a row to pick it', PANEL.x + 14, PANEL.y + 112, 14, PALETTE.ink, '800');
    for (const row of ui.seedRows) {
      const crop = row.crop;
      const selected = state.selectedCrop === crop.id;
      const afford = state.coins >= crop.seedPrice;
      ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
      rr(ctx, row.rect.x, row.rect.y, row.rect.width, row.rect.height, 7);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(row.rect.x + 14, row.rect.y + 15, 8, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, crop.name, row.rect.x + 28, row.rect.y + 11, 13, PALETTE.ink, '700');
      const seasonNote = inSeason(state, crop.id) ? ' ×2 season!' : ` ${crop.growDays}d`;
      text(ctx, seasonNote, row.rect.x + 28, row.rect.y + 24, 10, inSeason(state, crop.id) ? '#b3541e' : PALETTE.inkSoft, '600');
      text(ctx, `×${state.seeds[crop.id]}`, row.rect.x + 128, row.rect.y + 16, 13, PALETTE.ink, '700');
      ctx.fillStyle = afford ? PALETTE.accent : '#b0a58c';
      rr(ctx, row.buy.x, row.buy.y, row.buy.width, row.buy.height, 6);
      ctx.fill();
      text(ctx, `Buy ${crop.seedPrice}c`, row.buy.x + 26, row.buy.y + 13, 11, '#ffffff', '700', 'center');
    }
    const basketY = PANEL.y + 128 + CROPS.length * 34 + 12;
    text(ctx, 'Harvest basket', PANEL.x + 14, basketY, 14, PALETTE.ink, '800');
    let basketTotal = 0;
    let line = 0;
    for (const crop of CROPS) {
      if (state.harvest[crop.id] <= 0) continue;
      const value = state.harvest[crop.id] * crop.sellPrice;
      basketTotal += value;
      text(ctx, `${crop.name} ×${state.harvest[crop.id]}`, PANEL.x + 16, basketY + 20 + line * 18, 12, PALETTE.ink, '600');
      text(ctx, `${value}c`, PANEL.x + PANEL.width - 16, basketY + 20 + line * 18, 12, PALETTE.ink, '600', 'right');
      line += 1;
    }
    if (line === 0) text(ctx, 'Nothing harvested yet — ripe crops glow gold.', PANEL.x + 16, basketY + 20, 12, PALETTE.inkSoft, '500');
    const goalY = PANEL.y + PANEL.height - 52;
    text(ctx, `Goal: ${state.coins} / ${state.goalCoins} coins by Day ${state.totalDays}`, PANEL.x + 14, goalY, 13, PALETTE.ink, '700');
    ctx.fillStyle = '#e5d9b8';
    rr(ctx, PANEL.x + 14, goalY + 12, PANEL.width - 28, 14, 7);
    ctx.fill();
    ctx.fillStyle = state.coins >= state.goalCoins ? PALETTE.accent : PALETTE.gold;
    const fillW = Math.min(1, state.coins / state.goalCoins) * (PANEL.width - 28);
    if (fillW > 0) {
      rr(ctx, PANEL.x + 14, goalY + 12, fillW, 14, 7);
      ctx.fill();
    }
  }

  function drawToolbar(state, screen) {
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.width, TOOLBAR.height);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, TOOLBAR.y, VIEW.width, 3);
    const ui = layout();
    for (const tool of ui.tools) {
      const active = state.tool === tool.id;
      ctx.fillStyle = active ? PALETTE.accent : '#efe3c2';
      rr(ctx, tool.rect.x, tool.rect.y, tool.rect.width, tool.rect.height, 10);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = '#2c5c28';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      text(ctx, `${tool.key}  ${tool.name}`, tool.rect.x + 75, tool.rect.y + 24, 16, active ? '#ffffff' : PALETTE.ink, '700', 'center');
    }
    const seed = CROP_BY_ID[state.selectedCrop];
    text(ctx, `Seed: ${seed.name} ×${state.seeds[state.selectedCrop]}  (Q / E to change)`, 700, TOOLBAR.y + 24, 14, PALETTE.ink, '600');
    const color = state.messageKind === 'error' ? PALETTE.red : state.messageKind === 'good' ? PALETTE.accent : PALETTE.inkSoft;
    text(ctx, state.message, 700, TOOLBAR.y + 48, 13, color, '500');
  }

  function drawFx(fx) {
    for (const item of fx) {
      if (item.kind === 'text') {
        ctx.globalAlpha = Math.max(0, item.life / item.maxLife);
        text(ctx, item.label, item.x, item.y, 18, item.color, '800', 'center');
        ctx.globalAlpha = 1;
      } else if (item.kind === 'drop') {
        ctx.globalAlpha = Math.max(0, item.life / item.maxLife);
        ctx.fillStyle = PALETTE.water;
        ctx.beginPath();
        ctx.arc(item.x, item.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(30, 50, 25, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.cream;
    rr(ctx, 290, 130, 700, 420, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawSproutIcon(ctx, 640, 210, 64, PALETTE.accent);
    text(ctx, 'Sprout & Season', 640, 268, 44, PALETTE.ink, '800', 'center');
    text(ctx, 'Plant seeds, water them through four seasons,', 640, 318, 17, PALETTE.inkSoft, '500', 'center');
    text(ctx, 'and harvest a fortune before the year ends.', 640, 342, 17, PALETTE.inkSoft, '500', 'center');
    text(ctx, '1–4 pick a tool · click a bed to use it · End Day to grow', 640, 392, 15, PALETTE.ink, '600', 'center');
    text(ctx, 'Rain waters everything · in-season crops pay double', 640, 418, 15, PALETTE.ink, '600', 'center');
    text(ctx, `Goal: ${state.goalCoins} coins by Day ${state.totalDays}`, 640, 452, 16, '#b3541e', '800', 'center');
    if (best > 0) text(ctx, `Best harvest so far: ${best} coins`, 640, 484, 14, PALETTE.inkSoft, '600', 'center');
    text(ctx, 'Click or press Space to start', 640, 522, 18, PALETTE.accent, '800', 'center');
  }

  function drawOver(state) {
    ctx.fillStyle = 'rgba(30, 50, 25, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.cream;
    rr(ctx, 340, 150, 600, 380, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, state.won ? 'Harvest Festival!' : "Season's End", 640, 210, 40, state.won ? PALETTE.accent : PALETTE.ink, '800', 'center');
    text(ctx, state.won
      ? 'The village feasts on your garden. You win!'
      : `The goal was ${state.goalCoins} coins — you grew ${state.coins}.`, 640, 262, 17, PALETTE.inkSoft, '500', 'center');
    text(ctx, `Coins earned: ${state.earnedTotal}   ·   Crops harvested: ${state.harvestedCount}`, 640, 312, 16, PALETTE.ink, '600', 'center');
    text(ctx, `Best: ${Math.max(state.best, state.coins)} coins`, 640, 344, 15, PALETTE.inkSoft, '600', 'center');
    text(ctx, 'Click or press Space to play again', 640, 420, 18, PALETTE.accent, '800', 'center');
    text(ctx, 'H or ? for help · M to mute', 640, 480, 13, PALETTE.inkSoft, '500', 'center');
  }

  function drawHelp(state) {
    ctx.fillStyle = 'rgba(30, 50, 25, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.cream;
    rr(ctx, 340, 120, 600, 440, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, 'How to play', 640, 168, 30, PALETTE.ink, '800', 'center');
    const lines = [
      'Pick a tool (1 Plant, 2 Water, 3 Harvest, 4 Clear), then click a bed.',
      'Buy seeds in the shop. A seed becomes a crop only on watered soil.',
      'Watered crops grow one stage each night. Ripe crops glow gold.',
      'Rain waters every bed for free. Winter growth is half speed.',
      'Crops pay DOUBLE in their season — check the calendar, plant ahead.',
      'Weeds sprout overnight on empty plots; clear them to plant again.',
      `End the day when you are done. Reach ${state.goalCoins} coins by Day ${state.totalDays} to win.`,
      'Q / E change the selected seed. M mutes. H closes this help.',
    ];
    lines.forEach((line, i) => text(ctx, line, 640, 214 + i * 36, 15, PALETTE.ink, '500', 'center'));
    text(ctx, 'Click anywhere to close', 640, 524, 15, PALETTE.accent, '700', 'center');
  }

  function drawDayBanner(state) {
    if (!state.daySummary || state.bannerUntil === undefined || Date.now() > state.bannerUntil) return;
    const summary = state.daySummary;
    const parts = [];
    if (summary.grew > 0) parts.push(`${summary.grew} grew`);
    if (summary.ripened > 0) parts.push(`${summary.ripened} ripened`);
    if (summary.weeds > 0) parts.push(`${summary.weeds} weeds`);
    if (summary.rained) parts.push('rain watered all beds');
    const label = parts.length > 0 ? `Overnight: ${parts.join(' · ')}` : 'A quiet night in the garden.';
    ctx.fillStyle = 'rgba(59, 42, 26, 0.88)';
    const w = ctx.measureText(label).width + 48;
    rr(ctx, (VIEW.width - w) / 2, 108, w, 34, 17);
    ctx.fill();
    text(ctx, label, VIEW.width / 2, 126, 15, '#fff8e7', '700', 'center');
  }

  return {
    draw(state, screen, fx, best) {
      drawBackground();
      drawTopBar(state, screen, best);
      drawCalendar(state);
      drawBeds(state, screen);
      drawPanel(state);
      drawToolbar(state, screen);
      drawFx(fx);
      drawDayBanner(state);
      if (state.showHelp) drawHelp(state);
      else if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_OVER) drawOver(state);
    },
  };
}
