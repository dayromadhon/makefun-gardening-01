// Sprout Hollow — keyboard + mouse input. The gardener moves with WASD or
// arrows, Space uses the current tool on the cursor bed, and a mouse click does
// the same on the bed under the pointer. Keys 1–6 pick a seed and the plant
// tool; W water, H harvest, B buy one seed, S sell all, N end the day.
import { CROPS, WATER_CAN_AMOUNT, cropById } from './config.js';
import { buySeed, doHarvest, nextDay, sellAll } from './state.js';
import { plotAtPoint } from './render.js';
import { isMature, plantPlot, plotAt, waterPlot } from './world.js';
import { ensureAudio, setMuted, sfx } from './audio.js';

export function useTool(state, col, row) {
  const plot = plotAt(state.grid, col, row);
  if (!plot) return;
  ensureAudio();
  if (state.tool === 'plant') {
    const crop = cropById(state.selectedCrop);
    if (plot.crop) {
      state.message = 'That bed is already planted — harvest it first or pick an empty bed.';
      state.messageUntil = performance.now() + 2500;
      sfx.error();
      return;
    }
    if ((state.seeds[crop.id] || 0) <= 0) {
      state.message = `No ${crop.name} seeds left — buy more (B) or pick another seed.`;
      state.messageUntil = performance.now() + 2500;
      sfx.error();
      return;
    }
    state.seeds[crop.id]--;
    plantPlot(plot, crop.id);
    if (state.quest && state.quest.kind === 'plant') state.quest.progress++;
    state.message = `Planted ${crop.name}. Water it so it grows!`;
    state.messageUntil = performance.now() + 2000;
    sfx.plant();
    return;
  }
  if (state.tool === 'water') {
    waterPlot(plot, WATER_CAN_AMOUNT);
    state.message = 'Splish! Bed watered.';
    state.messageUntil = performance.now() + 1500;
    sfx.water();
    return;
  }
  // harvest tool
  if (!plot.crop) {
    state.message = 'Nothing planted in this bed yet.';
    state.messageUntil = performance.now() + 2000;
    sfx.error();
    return;
  }
  if (!isMature(plot)) {
    state.message = `${cropById(plot.crop).name} is still growing — water it and wait.`;
    state.messageUntil = performance.now() + 2500;
    sfx.error();
    return;
  }
  doHarvest(state, plot);
  sfx.harvest();
}

function seedRowHit(y) {
  // Sidebar seed rows: y positions match render.js drawSidebar.
  const top = 58 + 46 + 10 + 30;
  const rowH = 36;
  for (let i = 0; i < CROPS.length; i++) {
    const ry = top + i * rowH;
    if (y >= ry && y < ry + rowH) return CROPS[i];
  }
  return null;
}

function harvestRowHit(y) {
  const top = 58 + 46 + 10 + 30 + 6 * 36 + 6 + 28;
  for (let i = 0; i < CROPS.length; i++) {
    const ry = top + i * 22;
    if (y >= ry && y < ry + 22) return CROPS[i];
  }
  return null;
}

export function attachInput(canvas, state, onRedraw) {
  const ui = { hover: null };
  function clickAt(x, y) {
    ensureAudio();
    const rect = canvas.getBoundingClientRect();
    const sx = (x - rect.left) * (canvas.width / rect.width);
    const sy = (y - rect.top) * (canvas.height / rect.height);
    // Sidebar: seed packet click selects it; harvest row click sells that crop.
    if (sx < 252 && sy > 104 && sy < 654) {
      const seed = seedRowHit(sy);
      if (seed) {
        state.selectedCrop = seed.id;
        state.tool = 'plant';
        sfx.click();
        onRedraw();
        return;
      }
      const harv = harvestRowHit(sy);
      if (harv) {
        const n = state.harvest[harv.id] || 0;
        if (n > 0) {
          const coins = n * cropById(harv.id).sellPrice;
          state.harvest[harv.id] = 0;
          state.coins += coins;
          state.totalEarned += coins;
          state.message = `Sold ${n} ${cropById(harv.id).name} for ${coins} coins!`;
          state.messageUntil = performance.now() + 2500;
          sfx.coin();
        } else {
          state.message = `No ${cropById(harv.id).name} in the basket yet.`;
          state.messageUntil = performance.now() + 2000;
        }
        onRedraw();
        return;
      }
    }
    // Bottom bar: tool buttons + End Day.
    if (sy > 720 - 66) {
      let bx = 16;
      const tools = ['plant', 'water', 'harvest'];
      for (const t of tools) {
        if (sx >= bx && sx < bx + 170 && sy > 720 - 66 + 14 && sy < 720 - 66 + 52) {
          state.tool = t;
          sfx.click();
          onRedraw();
          return;
        }
        bx += 180;
      }
      if (sx >= 1280 - 220 && sx < 1280 - 16) {
        nextDay(state);
        sfx.day();
        onRedraw();
        return;
      }
    }
    const p = plotAtPoint(sx, sy);
    if (p) {
      state.cursor = { col: p.col, row: p.row };
      useTool(state, p.col, p.row);
      onRedraw();
    }
  }

  canvas.addEventListener('click', (e) => clickAt(e.clientX, e.clientY));
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
    ui.hover = plotAtPoint(sx, sy);
    onRedraw();
  });

  window.addEventListener('keydown', (e) => {
    ensureAudio();
    const k = e.key.toLowerCase();
    const crop = CROPS.find((c) => c.key === k);
    if (crop) {
      state.selectedCrop = crop.id;
      state.tool = 'plant';
      sfx.click();
      onRedraw();
      return;
    }
    const cur = state.cursor;
    if (k === 'arrowup' || k === 'w') { cur.row = Math.max(0, cur.row - 1); e.preventDefault(); }
    else if (k === 'arrowdown' || k === 's') { cur.row = Math.min(3, cur.row + 1); e.preventDefault(); }
    else if (k === 'arrowleft' || k === 'a') { cur.col = Math.max(0, cur.col - 1); e.preventDefault(); }
    else if (k === 'arrowright' || k === 'd') { cur.col = Math.min(5, cur.col + 1); e.preventDefault(); }
    else if (k === ' ') { useTool(state, cur.col, cur.row); e.preventDefault(); }
    else if (k === 'q') { state.tool = state.tool === 'plant' ? 'water' : state.tool === 'water' ? 'harvest' : 'plant'; sfx.click(); }
    else if (k === 'h') { state.tool = 'harvest'; sfx.click(); }
    else if (k === 'n') { nextDay(state); sfx.day(); }
    else if (k === 'm') { state.muted = !state.muted; setMuted(state.muted); state.message = state.muted ? 'Sound off.' : 'Sound on.'; state.messageUntil = performance.now() + 1500; }
    else if (k === 'b') { buySeed(state, state.selectedCrop); sfx.coin(); }
    else if (k === 'x') { sellAll(state); sfx.coin(); }
    else return;
    onRedraw();
  });
  return ui;
}
