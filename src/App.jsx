import {useEffect, useMemo, useState} from 'react';
import {INDICATORS, CLUSTERS, PLANNED} from './config.js';
import {scoreIndicator, aggregate, MATRIX, band, BAND_LABEL} from './scoring.js';

const COL = {Grün: 'var(--g)', Gelb: 'var(--y)', Orange: 'var(--o)', Rot: 'var(--r)'};
const heat = s => (s < 35 ? 'var(--g)' : s < 50 ? 'var(--y)' : s < 70 ? 'var(--o)' : 'var(--r)');
const fmt = (v, d = 2) => (v == null ? '–' : v.toLocaleString('de-DE', {maximumFractionDigits: d}));
const dt = d => new Date(d).toLocaleDateString('de-DE');
const link = i => (i.source.type === 'fred' ? `https://fred.stlouisfed.org/series/${i.source.id}` : i.source.type === 'edgar' ? 'https://www.sec.gov/edgar/search/' : `https://finance.yahoo.com/quote/${i.source.symbol}`);

function Spark({series}) {
  const p = series.slice(-260);
  if (p.length < 2) return null;
  const v = p.map(x => x[1]), lo = Math.min(...v), hi = Math.max(...v);
  const d = p.map((x, i) => `${i ? 'L' : 'M'}${(i / (p.length - 1) * 100).toFixed(1)},${(26 - (x[1] - lo) / (hi - lo || 1) * 24).toFixed(1)}`).join('');
  return <svg className="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><path d={d} /></svg>;
}

function Matrix({frag, stress}) {
  return (
    <div className="matrix" role="img" aria-label="Fragilität gegen Stress">
      <span className="ax y">Fragilität</span>
      {[2, 1, 0].map(f => [0, 1, 2].map(s => (
        <div key={f + '-' + s} className={'cell' + (frag != null && band(frag) === f && band(stress) === s ? ' on' : '')} style={{background: COL[MATRIX[f][s]]}} />
      )))}
      <span className="ax x">Stress</span>
    </div>
  );
}

function Card({ind, r, series, err, note}) {
  const ok = r.status === 'ok';
  return (
    <article className="card">
      <header><h3>{ind.label}</h3><span className="val">{r.value == null ? '–' : fmt(r.value) + ind.unit}</span></header>
      {ok && <div className="bar"><i style={{width: r.score + '%', background: heat(r.score)}} /></div>}
      <div className="meta">
        {ok && <span>Score {fmt(r.score, 0)}{r.delta != null && ` · ${r.delta >= 0 ? '+' : ''}${fmt(r.delta)} in ${ind.trend.days} Tagen`}</span>}
        {r.status === 'stale' && <span className="warn">Veraltet (Stand {dt(r.date)}), nicht im Score</span>}
        {r.status === 'missing' && <span className="warn">{err ? 'Abruf fehlgeschlagen' : 'Keine Daten'}, nicht im Score</span>}
        {series?.length > 1 && <Spark series={series} />}
      </div>
      <details><summary>Details</summary>
        <p>{ind.info}</p>
        {note && <p>{note}</p>}
        <p>Grün ab {fmt(ind.green)}{ind.unit}, Rot ab {fmt(ind.red)}{ind.unit}. Gewicht {ind.weight}.{ind.trend ? ' Score = 70 % Niveau + 30 % Trend.' : ''}</p>
        {r.date && <p>Letzter Wert vom {dt(r.date)}.</p>}
        {err && <p className="warn">{err}</p>}
        <a href={link(ind)} target="_blank" rel="noreferrer">Datenquelle</a>
      </details>
    </article>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  useEffect(() => { fetch(`${import.meta.env.BASE_URL}data.json`).then(r => r.json()).then(setData).catch(() => setData({indicators: {}, errors: {}})); }, []);
  const res = useMemo(() => {
    const results = {};
    for (const i of INDICATORS) results[i.id] = scoreIndicator(i, data?.indicators?.[i.id]);
    return {results, agg: aggregate(INDICATORS, results)};
  }, [data]);
  if (!data) return <main><p>Lade Daten …</p></main>;
  const {results, agg} = res;
  const empty = Object.keys(data.indicators || {}).length === 0;
  return (
    <main>
      <h1>KI-Trade-Ampel</h1>
      <section className="top">
        <Matrix frag={agg.fragility} stress={agg.stress} />
        <div>
          <p className="lamp" style={{color: agg.lamp ? COL[agg.lamp] : 'inherit'}}>{agg.lamp ?? 'Keine Bewertung'}</p>
          {[['Fragilität', agg.fragility], ['Stress', agg.stress]].map(([n, s]) => (
            <div className="axis" key={n}><span>{n}</span><div className="bar"><i style={{width: (s ?? 0) + '%', background: s == null ? 'transparent' : heat(s)}} /></div><b>{s == null ? '–' : `${fmt(s, 0)} (${BAND_LABEL[band(s)]})`}</b></div>
          ))}
          <p className="note">Hohe Fragilität bei ruhigem Markt bleibt bewusst Gelb. Das ist die Phase vor einem möglichen Auslöser. Stand der Daten: {data.updatedAt ? new Date(data.updatedAt).toLocaleString('de-DE') : '–'}.</p>
        </div>
      </section>
      {empty && <p className="warn">Noch keine Daten. Lokal mit <code>npm run fetch</code> laden oder die GitHub Action starten.</p>}
      {Object.entries(CLUSTERS).map(([key, c]) => (
        <section key={key}>
          <h2>{c.label} <small>{c.axis === 'stress' ? 'Stress' : 'Fragilität'}{agg.clusters[key] ? ` · Cluster-Score ${fmt(agg.clusters[key].score, 0)}` : ''}</small></h2>
          <div className="grid">{INDICATORS.filter(i => i.cluster === key).map(i => <Card key={i.id} ind={i} r={results[i.id]} series={data.indicators?.[i.id]} err={data.errors?.[i.id]} note={data.notes?.[i.id]} />)}</div>
        </section>
      ))}
      <section><h2>Noch nicht angebunden</h2><p className="note">{PLANNED.join(' · ')}</p></section>
    </main>
  );
}
