// Sprout Hollow — game configuration: crops, seasons, weather and economy.
// Every number here is a design choice of this game, not a copy of another game.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const DAYS_PER_SEASON = 7;

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#bfe8c9', soil: '#7a5230', grass: '#7ec850', accent: '#ff8fb3', growth: 1.0 },
  { id: 'summer', name: 'Summer', sky: '#a8dcf0', soil: '#8a5a33', grass: '#5dbb45', accent: '#ffb703', growth: 1.25 },
  { id: 'autumn', name: 'Autumn', sky: '#f2d5a0', soil: '#6e4526', grass: '#c98f3d', accent: '#e36414', growth: 1.0 },
  { id: 'winter', name: 'Winter', sky: '#dfe9f2', soil: '#5d4030', grass: '#a8c6a0', accent: '#7fb3d5', growth: 0.6 },
];

// Crop: days = days of watered growth to mature; yield = harvest count; each crop
// has a favourite season where it grows 1.5x and pays a bonus, and a season it
// dislikes where it grows half speed. Prices are in coins.
export const CROPS = [
  { id: 'tomato', name: 'Tomato', key: '1', seedPrice: 4, sellPrice: 9, days: 3, yield: 2, likes: 'summer', dislikes: 'winter', sprout: '#3f9e4d', ripe: '#e63946', fruit: 'round' },
  { id: 'carrot', name: 'Carrot', key: '2', seedPrice: 3, sellPrice: 7, days: 2, yield: 3, likes: 'autumn', dislikes: 'summer', sprout: '#4caf50', ripe: '#f4842b', fruit: 'root' },
  { id: 'pumpkin', name: 'Pumpkin', key: '3', seedPrice: 8, sellPrice: 22, days: 5, yield: 1, likes: 'autumn', dislikes: 'spring', sprout: '#2e7d32', ripe: '#ef8f1f', fruit: 'round' },
  { id: 'sunflower', name: 'Sunflower', key: '4', seedPrice: 5, sellPrice: 12, days: 4, yield: 1, likes: 'summer', dislikes: 'winter', sprout: '#43a047', ripe: '#ffd60a', fruit: 'flower' },
  { id: 'berry', name: 'Strawberry', key: '5', seedPrice: 6, sellPrice: 14, days: 3, yield: 2, likes: 'spring', dislikes: 'autumn', sprout: '#388e3c', ripe: '#ff4d6d', fruit: 'berry' },
  { id: 'moonmelon', name: 'Moonmelon', key: '6', seedPrice: 10, sellPrice: 26, days: 5, yield: 1, likes: 'winter', dislikes: 'summer', sprout: '#7fb069', ripe: '#b8e0d2', fruit: 'round' },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', growth: 1.0, rain: false },
  { id: 'cloudy', name: 'Cloudy', growth: 1.0, rain: false },
  { id: 'rainy', name: 'Rainy', growth: 1.0, rain: true },
];

// Tool ids used by input + render.
export const TOOLS = ['plant', 'water', 'harvest'];
export const START_COINS = 40;
export const START_SEEDS = { tomato: 3, carrot: 3, pumpkin: 1, sunflower: 2, berry: 2, moonmelon: 1 };
export const WATER_MAX = 100;
export const WATER_PER_DAY = 45; // moisture a watered plot loses overnight
export const WATER_CAN_AMOUNT = 100; // one watering fills a plot

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}
export function seasonOf(dayIndex) {
  const s = Math.floor(dayIndex / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[s];
}
export function dayInSeason(dayIndex) {
  return (dayIndex % DAYS_PER_SEASON) + 1;
}
export function seasonGrowth(crop, season) {
  let m = season.growth;
  if (crop.likes === season.id) m *= 1.5;
  if (crop.dislikes === season.id) m *= 0.5;
  return m;
}
