// Schwellen sind Startwerte (green = Score 0, red = Score 100) und gehören in den Backtest-Review.
export const CLUSTERS = {
  kreditstress: {label:'Kreditstress', axis:'stress'},
  markt: {label:'Marktstress', axis:'stress'},
  finanzierung: {label:'Finanzierungskosten', axis:'fragility'},
  energie: {label:'Energie', axis:'fragility'},
  capex: {label:'Capex & Cashflow', axis:'fragility'},
};
export const PLANNED = ['Monetarisierung (Cloud-Wachstum, NVIDIA-Umsatz)','Zirkularität & Gegenparteien','Politik & Regulierung (manuell)','Bewertung & Konzentration'];
export const INDICATORS = [
  {id:'bbb',label:'BBB-Spread',cluster:'kreditstress',weight:1.5,unit:' %-Pkt',source:{type:'fred',id:'BAMLC0A4CBBB'},green:1.3,red:2.5,trend:{days:90,green:0,red:0.5},maxAgeDays:7,
   info:'Aufschlag für BBB-Unternehmensanleihen, die Ratingklasse vieler KI-Schuldner (z. B. Oracle).'},
  {id:'hy',label:'High-Yield-Spread',cluster:'kreditstress',weight:1.5,unit:' %-Pkt',source:{type:'fred',id:'BAMLH0A0HYM2'},green:3,red:6,trend:{days:90,green:0,red:1.5},maxAgeDays:7,
   info:'Aufschlag für Ramschanleihen. Klassischer Risikoappetit-Indikator.'},
  {id:'vxn',label:'VXN (Nasdaq-Volatilität)',cluster:'markt',weight:1.5,unit:'',source:{type:'fred',id:'VXNCLS'},green:18,red:32,trend:{days:30,green:0,red:8},maxAgeDays:7,
   info:'Erwartete Schwankung des Nasdaq 100.'},
  {id:'smh',label:'Halbleiter-Drawdown (SMH)',cluster:'markt',weight:2,unit:' %',source:{type:'price',symbol:'SMH',stooq:'smh.us'},transform:'drawdown',green:5,red:25,maxAgeDays:7,
   info:'Abstand des Halbleiter-ETF zum Allzeithoch.'},
  {id:'dgs10',label:'10J-Rendite',cluster:'finanzierung',weight:1,unit:' %',source:{type:'fred',id:'DGS10'},green:3.5,red:5.5,trend:{days:90,green:0,red:0.75},maxAgeDays:7,
   info:'Steigende Langfristzinsen verteuern die schuldenfinanzierte KI-Infrastruktur.'},
  {id:'sloos',label:'Kreditvergabestandards (SLOOS)',cluster:'finanzierung',weight:1,unit:' %',source:{type:'fred',id:'DRTSCILM'},green:0,red:30,maxAgeDays:140,
   info:'Netto-Anteil der Banken, die Kredite an größere Firmen verschärfen. Quartalsdaten.'},
  {id:'power',label:'Strompreis-Inflation (y/y)',cluster:'energie',weight:1,unit:' %',source:{type:'fred',id:'CUSR0000SEHF01'},transform:'yoy',green:2,red:8,maxAgeDays:90,
   info:'Strompreis-CPI als Proxy für den Engpass bei Strom und die politische Reibung.'},
  {id:'gas',label:'Erdgas Henry Hub',cluster:'energie',weight:0.7,unit:' $',source:{type:'fred',id:'DHHNGSP'},green:3,red:5.5,maxAgeDays:10,
   info:'Gas ist der marginale Brennstoff für neue Rechenzentrums-Kapazität.'},
  {id:'capex',label:'Hyperscaler: Capex / Cashflow',cluster:'capex',weight:2,unit:' %',source:{type:'edgar',tickers:['MSFT','GOOGL','AMZN','META','ORCL']},green:50,red:90,maxAgeDays:200,
   info:'Summe der Investitionen (12 Monate) im Verhältnis zum operativen Cashflow von Microsoft, Alphabet, Amazon, Meta und Oracle. Über 100 % heißt: ohne Fremdkapital nicht finanzierbar.'},
  {id:'orcl',label:'Oracle: Capex / Cashflow',cluster:'capex',weight:1.5,unit:' %',source:{type:'edgar',tickers:['ORCL']},green:60,red:200,maxAgeDays:200,
   info:'Oracle ist der sichtbarste schuldenfinanzierte KI-Ausbauer und dient als Stresstest für die Branche.'},
];
