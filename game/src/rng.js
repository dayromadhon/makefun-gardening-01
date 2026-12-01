// Sprout Hollow — deterministic seeded random (mulberry32). Used for weather,
// the daily shop offer and the ?shot= screenshot scenes so every render matches.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickWeighted(rng, entries) {
  // entries: [[value, weight], ...]
  let total = 0;
  for (const [, w] of entries) total += w;
  let r = rng() * total;
  for (const [v, w] of entries) {
    r -= w;
    if (r <= 0) return v;
  }
  return entries[entries.length - 1][0];
}

export function rollWeather(rng, seasonId) {
  // Rain is rarer in summer, common in spring; winter brings snow-flavoured rain.
  const rainWeight = seasonId === 'summer' ? 0.12 : seasonId === 'spring' ? 0.35 : 0.25;
  const r = rng();
  if (r < rainWeight) return 'rainy';
  if (r < rainWeight + 0.3) return 'cloudy';
  return 'sunny';
}
