// Zwölf-Monats-Werte (TTM) aus den SEC-Rohdaten. Quartalswerte stehen dort kumuliert (3/6/9/12 Monate).
const DAY = 864e5, t = s => new Date(s).getTime();
const near = (a, b, tol = 12) => Math.abs(t(a) - t(b)) <= tol * DAY;
const dur = e => (t(e.end) - t(e.start)) / DAY;
const yearBack = s => { const d = new Date(s); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 10); };
const CIK = {MSFT: '0000789019', GOOGL: '0001652044', AMZN: '0001018724', META: '0001326801', ORCL: '0001341439'};
const CAPEX = ['PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets'];
const OCF = ['NetCashProvidedByUsedInOperatingActivities'];
const cache = new Map();

async function facts(ticker, ua) {
  if (!cache.has(ticker)) {
    const r = await fetch(`https://data.sec.gov/api/xbrl/companyfacts/CIK${CIK[ticker]}.json`, {headers: {'User-Agent': ua}});
    if (!r.ok) throw new Error(`SEC ${r.status} für ${ticker}`);
    cache.set(ticker, await r.json());
  }
  return cache.get(ticker);
}
// Nimmt den Tag mit dem jüngsten Periodenende (Firmen wechseln gelegentlich den Tag).
function flows(f, tags) {
  let best = [];
  for (const tag of tags) {
    const u = f.facts?.['us-gaap']?.[tag]?.units?.USD;
    if (!u) continue;
    const m = new Map();
    for (const e of u) {
      if (!e.start || !e.end) continue;
      const k = e.start + '|' + e.end, o = m.get(k);
      if (!o || e.filed > o.filed) m.set(k, e);
    }
    const arr = [...m.values()], last = Math.max(...arr.map(e => t(e.end)));
    if (!best.length || last > Math.max(...best.map(e => t(e.end)))) best = arr;
  }
  return best;
}
export function ttm(entries) {
  const annual = entries.filter(e => dur(e) >= 350 && dur(e) <= 380);
  const out = new Map(annual.map(a => [a.end, a.val]));
  for (const e of entries) {
    const x = dur(e);
    if (x < 60 || x > 300) continue;
    const A = annual.find(a => near(a.end, e.start, 10)); // Geschäftsjahr direkt davor
    const P = entries.find(p => near(p.start, yearBack(e.start)) && near(p.end, yearBack(e.end)) && Math.abs(dur(p) - x) < 15);
    if (A && P) out.set(e.end, A.val + e.val - P.val);
  }
  return [...out].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}
const at = (arr, D) => [...arr].reverse().find(p => p[0] <= D && t(D) - t(p[0]) <= 200 * DAY);

export async function capexOcf(tickers, ua) {
  const per = {};
  for (const k of tickers) { const f = await facts(k, ua); per[k] = {capex: ttm(flows(f, CAPEX)), ocf: ttm(flows(f, OCF))}; }
  const dates = [...new Set(tickers.flatMap(k => per[k].capex.map(p => p[0])))].sort();
  const series = [];
  for (const D of dates) {
    let c = 0, o = 0, ok = true;
    for (const k of tickers) { const a = at(per[k].capex, D), b = at(per[k].ocf, D); if (!a || !b) { ok = false; break; } c += a[1]; o += b[1]; }
    if (ok && o > 0) series.push([D, c / o * 100]);
  }
  const parts = tickers.map(k => { const a = per[k].capex.at(-1), b = per[k].ocf.at(-1); return a && b && b[1] > 0 ? `${k} ${Math.round(a[1] / b[1] * 100)} % (${a[0]})` : null; }).filter(Boolean);
  return {series, note: 'Je Firma (Capex ohne Finance Leases): ' + parts.join(', ')};
}
