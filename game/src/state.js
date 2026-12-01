// Sprout Hollow — game state: coins, seed + harvest inventory, quests, days.
// The season calendar is derived from the day counter: 7 days per season,
// Spring -> Summer -> Autumn -> Winter, then the year rolls over.
import { CROPS, DAYS_PER_SEASON, SEASONS, START_COINS, START_SEEDS, WEATHERS, cropById, seasonOf } from './config.js';
import { mulberry32, rollWeather } from './rng.js';
import { advanceDay, countPlanted, harvestPlot, newGrid } from './world.js';

export function newState(seed) {
  const state = {
    seed,
    day: 0, // 0-based day counter
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {},
    grid: newGrid(),
    weather: 'sunny',
    selectedCrop: 'tomato',
    tool: 'plant',
    cursor: { col: 2, row: 1 },
    muted: false,
    message: 'Welcome to Sprout Hollow! Plant seeds, water them, harvest at dusk.',
    messageUntil: 0,
    quest: null,
    questsDone: 0,
    totalHarvested: 0,
    totalEarned: 0,
    over: false,
    rng: mulberry32(seed),
  };
  for (const c of CROPS) state.harvest[c.id] = 0;
  state.weather = rollWeather(state.rng, seasonOf(0).id);
  state.quest = makeQuest(state);
  return state;
}

export function season(state) {
  return seasonOf(state.day);
}

export function dayInSeason(state) {
  return (state.day % DAYS_PER_SEASON) + 1;
}

export function weatherOf(state) {
  return WEATHERS.find((w) => w.id === state.weather);
}

// Three quest kinds, picked from a seeded shuffle so a fresh game always has a goal.
export function makeQuest(state) {
  const kinds = [
    { kind: 'harvest', crop: CROPS[Math.floor(state.rng() * CROPS.length)].id, target: 3 },
    { kind: 'earn', target: 30 + state.questsDone * 20 },
    { kind: 'plant', target: 6 },
  ];
  const q = kinds[Math.floor(state.rng() * kinds.length)];
  q.progress = 0;
  return q;
}

export function questText(q) {
  if (!q) return '';
  if (q.kind === 'harvest') return `Harvest ${q.target} ${cropById(q.crop).name} (${q.progress}/${q.target})`;
  if (q.kind === 'earn') return `Earn ${q.target} coins (${q.progress}/${q.target})`;
  return `Plant ${q.target} seeds (${q.progress}/${q.target})`;
}

export function questReward(q) {
  return q.kind === 'earn' ? 15 : 20;
}

export function checkQuest(state) {
  const q = state.quest;
  if (!q || q.progress < q.target) return false;
  const reward = questReward(q);
  state.coins += reward;
  state.questsDone++;
  state.message = `Quest complete! +${reward} coins.`;
  state.messageUntil = performance.now() + 3500;
  state.quest = makeQuest(state);
  return true;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.seedPrice) {
    state.message = `Not enough coins for ${crop.name} seeds (${crop.seedPrice}c).`;
    state.messageUntil = performance.now() + 2500;
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.message = `Bought 1 ${crop.name} seed.`;
  state.messageUntil = performance.now() + 2000;
  return true;
}

export function sellHarvest(state, cropId) {
  const n = state.harvest[cropId] || 0;
  if (n <= 0) return 0;
  const crop = cropById(cropId);
  const coins = n * crop.sellPrice;
  state.harvest[cropId] = 0;
  state.coins += coins;
  state.totalEarned += coins;
  if (state.quest && state.quest.kind === 'earn') state.quest.progress += coins;
  state.message = `Sold ${n} ${crop.name} for ${coins} coins!`;
  state.messageUntil = performance.now() + 2500;
  checkQuest(state);
  return coins;
}

export function sellAll(state) {
  let total = 0;
  for (const c of CROPS) total += sellHarvest(state, c.id);
  return total;
}

export function doHarvest(state, plot) {
  const got = harvestPlot(plot);
  if (!got) return null;
  state.harvest[got.crop] += got.count;
  state.totalHarvested += got.count;
  if (state.quest && state.quest.kind === 'harvest' && state.quest.crop === got.crop) {
    state.quest.progress += got.count;
  }
  state.message = `Harvested ${got.count} ${cropById(got.crop).name}! Sell them at the market (click the basket).`;
  state.messageUntil = performance.now() + 3000;
  checkQuest(state);
  return got;
}

// End the day: crops grow overnight, the calendar moves, new weather rolls in.
export function nextDay(state) {
  const s = season(state);
  const result = advanceDay(state.grid, s, weatherOf(state));
  state.day++;
  state.weather = rollWeather(state.rng, season(state).id);
  const counts = countPlanted(state.grid);
  if (result.matured > 0) {
    state.message = `Day ${state.day + 1}: ${result.matured} crop${result.matured > 1 ? 's' : ''} ripened overnight!`;
  } else if (counts.planted === 0) {
    state.message = `Day ${state.day + 1}: an empty garden grows nothing — plant some seeds!`;
  } else {
    state.message = `Day ${state.day + 1} of ${season(state).name}. ${counts.planted} crops growing.`;
  }
  state.messageUntil = performance.now() + 3500;
  return result;
}

export function calendarDays(state) {
  // Full 28-day year for the on-screen calendar: [{season, day, current}]
  const days = [];
  for (let i = 0; i < SEASONS.length * DAYS_PER_SEASON; i++) {
    days.push({ season: SEASONS[Math.floor(i / DAYS_PER_SEASON)], day: (i % DAYS_PER_SEASON) + 1, current: i === state.day % (SEASONS.length * DAYS_PER_SEASON) });
  }
  return days;
}
