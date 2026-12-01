// Sprout Hollow — the garden grid: plots, planting, watering and growth.
// A plot holds one crop, its growth progress (0..1), its moisture (0..100) and
// its stage (0 seed, 1 sprout, 2 growing, 3 mature). Growth only advances on a
// day a plot is moist; a dry plot stalls but never dies — a forgiving garden.
import { GRID_COLS, GRID_ROWS, WATER_MAX, WATER_PER_DAY, cropById, seasonGrowth } from './config.js';

export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, stage: 0 };
}

export function newGrid() {
  const grid = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    const row = [];
    for (let c = 0; c < GRID_COLS; c++) row.push(emptyPlot());
    grid.push(row);
  }
  return grid;
}

export function plotAt(grid, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return grid[row][col];
}

export function stageOf(plot) {
  if (!plot.crop) return 0;
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.62) return 2;
  if (plot.growth >= 0.25) return 1;
  return 0;
}

export function isMature(plot) {
  return !!plot.crop && plot.growth >= 1;
}

export function plantPlot(plot, cropId) {
  if (plot.crop) return false;
  plot.crop = cropId;
  plot.growth = 0;
  plot.water = Math.max(plot.water, 20);
  plot.stage = 0;
  return true;
}

export function waterPlot(plot, amount) {
  plot.water = Math.min(WATER_MAX, plot.water + amount);
  return true;
}

// Advance one day: rain waters every plot first, then each planted plot grows
// in proportion to its moisture and the season's multiplier for that crop.
export function advanceDay(grid, season, weather) {
  let grew = 0;
  let matured = 0;
  for (const row of grid) {
    for (const plot of row) {
      if (weather.rain) plot.water = WATER_MAX;
      if (!plot.crop) {
        plot.water = Math.max(0, plot.water - WATER_PER_DAY / 2);
        continue;
      }
      const crop = cropById(plot.crop);
      const moist = plot.water > 0;
      if (moist) {
        const rate = seasonGrowth(crop, season) / crop.days;
        const before = plot.growth;
        plot.growth = Math.min(1, plot.growth + rate);
        if (plot.growth > before) grew++;
        if (before < 1 && plot.growth >= 1) matured++;
      }
      plot.water = Math.max(0, plot.water - WATER_PER_DAY);
      plot.stage = stageOf(plot);
    }
  }
  return { grew, matured };
}

export function harvestPlot(plot) {
  if (!isMature(plot)) return null;
  const crop = cropById(plot.crop);
  const got = { crop: plot.crop, count: crop.yield, coins: crop.sellPrice * crop.yield };
  plot.crop = null;
  plot.growth = 0;
  plot.water = 0;
  plot.stage = 0;
  return got;
}

export function countPlanted(grid) {
  let n = 0;
  let mature = 0;
  for (const row of grid) {
    for (const p of row) {
      if (p.crop) {
        n++;
        if (isMature(p)) mature++;
      }
    }
  }
  return { planted: n, mature };
}
