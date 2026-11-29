import {CLUSTERS} from './config.js';
const clamp = x => Math.max(0, Math.min(100, x));
export const norm = (v, g, r) => clamp((v - g) / (r - g) * 100);
export const band = s => (s < 35 ? 0 : s < 60 ? 1 : 2);
export const BAND_LABEL = ['niedrig', 'mittel', 'hoch'];
// MATRIX[Fragilität][Stress]
export const MATRIX = [['Grün','Grün','Gelb'], ['Grün','Gelb','Orange'], ['Gelb','Orange','Rot']];

export function scoreIndicator(ind, series, now = new Date()) {
  if (!series?.length) return {status: 'missing'};
  const [date, value] = series[series.length - 1];
  const age = (now - new Date(date)) / 864e5;
  if (age > ind.maxAgeDays) return {status: 'stale', value, date, age};
  const level = norm(value, ind.green, ind.red);
  let trendScore = null, delta = null;
  if (ind.trend) {
    const cut = new Date(new Date(date) - ind.trend.days * 864e5).toISOString().slice(0, 10);
    const prev = [...series].reverse().find(p => p[0] <= cut);
    if (prev) { delta = value - prev[1]; trendScore = norm(delta, ind.trend.green, ind.trend.red); }
  }
  const score = trendScore == null ? level : 0.7 * level + 0.3 * trendScore;
  return {status: 'ok', value, date, level, trendScore, delta, score};
}

// Fehlende/veraltete Indikatoren werden herausgerechnet, die Gewichte renormalisiert.
export function aggregate(indicators, results) {
  const clusters = {};
  for (const ind of indicators) {
    const r = results[ind.id];
    if (r?.status !== 'ok') continue;
    (clusters[ind.cluster] ??= []).push({w: ind.weight, s: r.score});
  }
  const out = {};
  for (const [key, items] of Object.entries(clusters)) {
    const wsum = items.reduce((a, i) => a + i.w, 0);
    const mean = items.reduce((a, i) => a + i.w * i.s, 0) / wsum;
    out[key] = {score: 0.6 * mean + 0.4 * Math.max(...items.map(i => i.s)), weight: wsum, axis: CLUSTERS[key].axis};
  }
  const axis = a => {
    const cs = Object.values(out).filter(c => c.axis === a);
    if (!cs.length) return null;
    const w = cs.reduce((x, c) => x + c.weight, 0);
    return cs.reduce((x, c) => x + c.weight * c.score, 0) / w;
  };
  const fragility = axis('fragility'), stress = axis('stress');
  const lamp = fragility == null || stress == null ? null : MATRIX[band(fragility)][band(stress)];
  return {clusters: out, fragility, stress, lamp};
}
