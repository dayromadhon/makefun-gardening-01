// Sprout Hollow — deterministic ?shot= scenes for screenshots. Each scene builds
// a fixed garden from a seeded state so the same URL always renders the same
// picture: start (Spring Day 1, fresh beds), growth (Summer, mixed stages),
// harvest (Autumn, ripe beds + full basket), season (Winter, new season).
import { CROPS } from './config.js';
import { newState } from './state.js';
import { plantPlot, waterPlot } from './world.js';

function setPlot(state, col, row, cropId, growth, water) {
  const plot = state.grid[row][col];
  plantPlot(plot, cropId);
  plot.growth = growth;
  plot.water = water;
  plot.stage = growth >= 1 ? 3 : growth >= 0.62 ? 2 : growth >= 0.25 ? 1 : 0;
}

export function applyShot(state, shot) {
  if (shot === 'start') {
    state.day = 0;
    state.weather = 'sunny';
    state.coins = 40;
    setPlot(state, 0, 0, 'tomato', 0.1, 80);
    setPlot(state, 1, 0, 'tomato', 0.35, 80);
    setPlot(state, 2, 0, 'carrot', 0.3, 60);
    setPlot(state, 0, 1, 'berry', 0.15, 90);
    setPlot(state, 1, 1, 'sunflower', 0.4, 70);
    setPlot(state, 3, 2, 'carrot', 0.05, 50);
    state.cursor = { col: 2, row: 0 };
    state.tool = 'water';
    state.message = 'Welcome to Sprout Hollow! Plant seeds, water them, harvest at dusk.';
    state.messageUntil = performance.now() + 60000;
    return true;
  }
  if (shot === 'growth') {
    state.day = 10; // Summer, Day 4
    state.weather = 'cloudy';
    state.coins = 86;
    state.seeds = { tomato: 2, carrot: 4, pumpkin: 1, sunflower: 1, berry: 3, moonmelon: 0 };
    setPlot(state, 0, 0, 'tomato', 0.45, 70);
    setPlot(state, 1, 0, 'tomato', 0.85, 60);
    setPlot(state, 2, 0, 'pumpkin', 0.5, 80);
    setPlot(state, 3, 0, 'sunflower', 0.7, 55);
    setPlot(state, 4, 0, 'berry', 0.9, 65);
    setPlot(state, 5, 0, 'carrot', 0.35, 75);
    setPlot(state, 0, 1, 'carrot', 0.6, 40);
    setPlot(state, 1, 1, 'berry', 0.3, 90);
    setPlot(state, 2, 1, 'tomato', 0.15, 85);
    setPlot(state, 3, 1, 'moonmelon', 0.55, 70);
    setPlot(state, 4, 1, 'pumpkin', 0.25, 60);
    setPlot(state, 0, 2, 'sunflower', 0.95, 50);
    setPlot(state, 2, 2, 'carrot', 0.8, 45);
    setPlot(state, 4, 2, 'tomato', 0.65, 55);
    setPlot(state, 1, 2, 'pumpkin', 0.55, 60);
    setPlot(state, 3, 2, 'berry', 0.45, 70);
    setPlot(state, 5, 2, 'sunflower', 0.6, 50);
    setPlot(state, 0, 3, 'carrot', 0.5, 65);
    setPlot(state, 2, 3, 'tomato', 0.35, 75);
    setPlot(state, 4, 3, 'berry', 0.7, 55);
    state.harvest = { tomato: 2, carrot: 3, pumpkin: 0, sunflower: 1, berry: 4, moonmelon: 0 };
    state.cursor = { col: 1, row: 0 };
    state.tool = 'water';
    state.selectedCrop = 'pumpkin';
    state.message = 'Summer Day 4 — crops at every stage. Keep them watered!';
    state.messageUntil = performance.now() + 60000;
    return true;
  }
  if (shot === 'harvest') {
    state.day = 17; // Autumn, Day 4
    state.weather = 'sunny';
    state.coins = 142;
    state.seeds = { tomato: 1, carrot: 2, pumpkin: 2, sunflower: 0, berry: 1, moonmelon: 1 };
    setPlot(state, 0, 0, 'pumpkin', 1, 30);
    setPlot(state, 1, 0, 'tomato', 1, 25);
    setPlot(state, 2, 0, 'tomato', 1, 40);
    setPlot(state, 3, 0, 'carrot', 1, 35);
    setPlot(state, 4, 0, 'carrot', 1, 20);
    setPlot(state, 5, 0, 'berry', 1, 45);
    setPlot(state, 0, 1, 'sunflower', 1, 15);
    setPlot(state, 1, 1, 'pumpkin', 0.9, 50);
    setPlot(state, 2, 1, 'berry', 1, 30);
    setPlot(state, 3, 1, 'moonmelon', 0.8, 60);
    setPlot(state, 0, 2, 'carrot', 0.5, 70);
    setPlot(state, 1, 2, 'tomato', 0.4, 80);
    setPlot(state, 3, 2, 'pumpkin', 0.6, 65);
    setPlot(state, 5, 2, 'sunflower', 0.75, 55);
    state.harvest = { tomato: 6, carrot: 9, pumpkin: 1, sunflower: 2, berry: 8, moonmelon: 0 };
    state.totalHarvested = 26;
    state.totalEarned = 118;
    state.cursor = { col: 1, row: 0 };
    state.tool = 'harvest';
    state.message = 'Autumn harvest! Ripe crops everywhere — gather them in.';
    state.messageUntil = performance.now() + 60000;
    return true;
  }
  if (shot === 'season') {
    state.day = 21; // Winter, Day 1 — a new season on the calendar
    state.weather = 'rainy';
    state.coins = 168;
    state.seeds = { tomato: 0, carrot: 1, pumpkin: 1, sunflower: 0, berry: 0, moonmelon: 4 };
    setPlot(state, 0, 0, 'moonmelon', 0.3, 90);
    setPlot(state, 1, 0, 'moonmelon', 0.55, 85);
    setPlot(state, 2, 0, 'moonmelon', 0.15, 95);
    setPlot(state, 3, 0, 'carrot', 0.7, 80);
    setPlot(state, 0, 1, 'pumpkin', 0.85, 60);
    setPlot(state, 2, 1, 'carrot', 0.4, 75);
    state.harvest = { tomato: 0, carrot: 3, pumpkin: 2, sunflower: 0, berry: 0, moonmelon: 1 };
    state.cursor = { col: 1, row: 0 };
    state.tool = 'plant';
    state.selectedCrop = 'moonmelon';
    state.message = 'Winter arrives — Moonmelons love the cold. The calendar turns!';
    state.messageUntil = performance.now() + 60000;
    return true;
  }
  return false;
}

export function shotState(shot, seed) {
  const state = newState(seed);
  if (!applyShot(state, shot)) return null;
  return state;
}
