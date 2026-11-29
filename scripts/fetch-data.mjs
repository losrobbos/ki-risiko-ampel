import {writeFileSync, mkdirSync} from 'node:fs';
import {INDICATORS} from '../src/config.js';
import {capexOcf} from './edgar.mjs';
const SEC_UA = process.env.SEC_USER_AGENT || 'losrobbos@web.de';
const UA = {'User-Agent': 'Mozilla/5.0 (ki-ampel data fetch)'};
const iso = d => d.toISOString().slice(0, 10);
const get = async url => { const r = await fetch(url, {headers: UA}); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };

async function fred(id) {
  const txt = await (await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=2018-01-01`)).text();
  return txt.trim().split('\n').slice(1).map(l => l.split(',')).filter(([, v]) => v && v !== '.').map(([d, v]) => [d, +v]);
}
async function price({symbol, stooq}) {
  try {
    const txt = await (await get(`https://stooq.com/q/d/l/?s=${stooq}&i=d`)).text();
    const rows = txt.trim().split('\n').slice(1).map(l => l.split(',')).filter(r => r[4] && !isNaN(+r[4])).map(r => [r[0], +r[4]]);
    if (rows.length > 200) return rows;
    throw new Error('stooq: zu wenig Daten');
  } catch {
    const j = await (await get(`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?period1=946684800&period2=${Math.floor(Date.now() / 1000)}&interval=1d`)).json();
    const res = j.chart.result[0], cl = res.indicators.quote[0].close;
    return res.timestamp.map((t, i) => [iso(new Date(t * 1000)), cl[i]]).filter(p => p[1] != null);
  }
}
const transforms = {
  yoy: s => s.map(([d, v]) => {
    const hi = iso(new Date(new Date(d) - 350 * 864e5)), lo = iso(new Date(new Date(d) - 400 * 864e5));
    const prev = [...s].reverse().find(p => p[0] <= hi && p[0] >= lo);
    return prev ? [d, (v / prev[1] - 1) * 100] : null;
  }).filter(Boolean),
  drawdown: s => { let m = 0; return s.map(([d, v]) => { m = Math.max(m, v); return [d, (m - v) / m * 100]; }); },
};
const round = v => Math.round(v * 1000) / 1000;
const keepFrom = iso(new Date(Date.now() - 3 * 365 * 864e5));
const out = {updatedAt: new Date().toISOString(), indicators: {}, errors: {}, notes: {}};
for (const ind of INDICATORS) {
  try {
    let s;
    if (ind.source.type === 'fred') s = await fred(ind.source.id);
    else if (ind.source.type === 'edgar') { const r = await capexOcf(ind.source.tickers, SEC_UA); s = r.series; out.notes[ind.id] = r.note; }
    else s = await price(ind.source);
    if (ind.transform) s = transforms[ind.transform](s);
    out.indicators[ind.id] = s.filter(p => p[0] >= keepFrom).map(([d, v]) => [d, round(v)]);
    console.log(ind.id, out.indicators[ind.id].length, 'Punkte');
  } catch (e) { out.errors[ind.id] = String(e.message || e); console.error(ind.id, 'FEHLER', out.errors[ind.id]); }
}
mkdirSync('public', {recursive: true});
writeFileSync('public/data.json', JSON.stringify(out));
