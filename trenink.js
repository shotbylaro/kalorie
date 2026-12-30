// Tréninkový plán a výpočty. Proč zrovna takhle: STUDIE.md.
import { partie } from './piktogramy.js';

export const START = '2027-01-04';

// [název v posilovně, název doma, série, opakování od, do, krok váhy v kg, dvojice (superset) nebo '']
const c = (gym, doma, serie, od, az, krok, par = '') => ({ gym, doma, serie, od, az, krok, par });
export const PLAN = {
  A: [
    c('Dřep s velkou činkou', 'Bulharský dřep s jednoručkami (na každou nohu)', 3, 6, 10, 5),
    c('Bench press', 'Kliky', 3, 6, 10, 2.5),
    c('Stahování horní kladky', 'Přítahy jednoruček v předklonu', 3, 8, 12, 2.5),
    c('Rumunský mrtvý tah', 'Rumunský tah s jednoručkami', 2, 8, 12, 5),
    c('Upažování s jednoručkami', 'Tlak jednoruček nad hlavu', 3, 12, 20, 1, 'a'),
    c('Bicepsový zdvih s jednoručkami', 'Bicepsový zdvih s jednoručkami doma', 2, 10, 15, 1, 'a'),
  ],
  B: [
    c('Leg press', 'Výpady vzad s jednoručkami (na každou nohu)', 3, 8, 12, 5),
    c('Tlaky nad hlavu s jednoručkami', 'Kliky ve střeše (pike)', 3, 6, 10, 2),
    c('Veslování s oporou hrudníku', 'Přítah jednoručky jednou rukou', 3, 8, 12, 2.5),
    c('Tlaky na šikmé lavici', 'Kliky s nohama na židli', 3, 8, 12, 2),
    c('Triceps na kladce', 'Úzké kliky', 2, 10, 15, 2.5, 'b'),
    c('Výpony na lýtka', 'Výpony na jedné noze s jednoručkou', 3, 10, 15, 5, 'b'),
  ],
  C: [
    c('Hip thrust', 'Zvedání pánve na jedné noze', 3, 8, 12, 5),
    c('Shyby (nebo s dopomocí)', 'Pomalé přítahy jednoruček v předklonu (3 s dolů)', 3, 5, 10, 2.5),
    c('Kliky na bradlech nebo tlak na stroji', 'Pomalé kliky (3 s dolů)', 3, 8, 12, 2.5),
    c('Bulharský dřep s jednoručkami', 'Dřep s jednoručkami', 3, 8, 12, 2),
    c('Zadní ramena (opačný peck deck)', 'Rozpažování v předklonu s jednoručkami', 3, 12, 20, 2.5, 'c'),
    c('Zvedání nohou ve visu', 'Zvedání nohou vleže', 3, 8, 15, 0, 'c'),
  ],
};
export const TYPY = Object.keys(PLAN);

// venku bez vybavení; běh schválně není
const v = (n, serie, od, az) => ({ gym: n, doma: n, venku: n, serie, od, az, krok: 0, par: '' });
const VENKU = [v('Dřepy', 3, 12, 20), v('Kliky o lavičku nebo na zemi', 3, 8, 15), v('Výpady vzad (na každou nohu)', 3, 10, 15), v('Zvedání pánve vleže', 3, 12, 20),
  v('Kliky ve střeše (pike)', 3, 6, 12), v('Zvedání nohou vleže', 3, 8, 15), v('Plank (počítej sekundy)', 3, 30, 60), v('Výpony na lýtka na schodu', 3, 12, 20)];
export const MISTA = { gym: 'V posilovně', venku: 'Venku', doma: 'Doma' };
export const pauza = (c) => (c.od <= 8 ? 150 : 90);
export const minutCviku = (c) => Math.round(c.serie * (45 + pauza(c)) / 60);

// další trénink v pořadí se řídí jen posledním dokončeným, ne dnem v týdnu
export function dalsiTyp(treninky) {
  const posledni = treninky.filter((t) => t.hotovo && PLAN[t.typ]).sort((a, b) => (a.datum + a.id).localeCompare(b.datum + b.id)).at(-1);
  return posledni ? TYPY[(TYPY.indexOf(posledni.typ) + 1) % TYPY.length] : TYPY[0];
}

// první dva týdny (6 tréninků) o sérii míň, ať tě to nesloží; na udržení stačí 2 série (Bickel 2011)
export const pocetSerii = (cvik, hotovych, cil) => ((hotovych < 6 || cil === 'udrzet') && cvik.serie > 2 ? 2 : cvik.serie);

export const PARTIE = { nohy: 'Nohy a zadek', hrudnik: 'Hrudník', zada: 'Záda', ramena: 'Ramena', ruce: 'Ruce', bricho: 'Břicho' };
// dnešní cviky podle cíle: kratší trénink má méně cviků, vybrané partie mají sérii navíc a nevypadnou
export function planNaDnes(typ, cil, hotovych, misto = 'gym', minut = cil?.minut || 60) {
  const chci = (c) => !!cil?.partie?.includes(partie(c.gym));
  const dalsi = PLAN[TYPY[(TYPY.indexOf(typ) + 1) % TYPY.length]];
  const vse = misto === 'venku' ? VENKU : [...PLAN[typ], ...dalsi.slice(minut >= 120 ? -3 : -2)];
  const zaklad = misto === 'venku' ? 6 : PLAN[typ].length;
  const pocet = { 30: 4, 45: 5, 90: zaklad + 2, 120: zaklad + 3 }[minut] || zaklad;
  const nechat = new Set([...vse].sort((a, b) => chci(b) - chci(a)).slice(0, pocet));
  const navic = (c) => (hotovych >= 6 ? (chci(c) ? 1 : 0) + (minut >= 120 ? 1 : 0) : 0);
  return vse.filter((c) => nechat.has(c)).map((c) => ({ ...c, serie: Math.min(4, pocetSerii(c, hotovych, cil?.typ || 'nabrat') + navic(c)) }));
}

// kolik dní po sobě těsně před dneškem se cvičilo
export function vRade(treninky, dnes) {
  const dny = new Set(treninky.filter((t) => t.hotovo && t.cviky.length).map((t) => t.datum));
  let n = 0;
  while (dny.has(posunDne(dnes, -n - 1))) n++;
  return n;
}
export const zbyvaMinut = (plan, cviky, misto) => Math.round(plan.reduce((s, c) => s + Math.max(0, c.serie - (cviky.find((x) => x.n === c[misto])?.s.filter((y) => y.ok).length || 0)) * (45 + pauza(c)), 0) / 60);

// první cvik, kterému ještě chybí série; null = hotovo
export function krok(plan, cviky, misto) {
  for (const [i, c] of plan.entries()) {
    const hotovo = cviky.find((x) => x.n === c[misto])?.s.filter((s) => s.ok).length || 0;
    if (hotovo < c.serie) return { i, cvik: c, serie: hotovo };
  }
  return null;
}

// jde cílová váha za dané období zdravým tempem? Vrátí text, nebo '' když není co říct.
export function tempoKCili(vaha, cilKg, mesicu) {
  if (!vaha || !cilKg) return '';
  const rozdil = cilKg - vaha, kg = String(Math.round(Math.abs(rozdil) * 10) / 10).replace('.', ',');
  if (Math.abs(rozdil) < 0.5) return 'Na cílové váze už jsi.';
  const tydne = rozdil / vaha * 100 / (mesicu * 4.35);
  const moc = tydne > 0.5 || tydne < -0.7;
  return `Do ${String(cilKg).replace('.', ',')} kg zbývá ${rozdil > 0 ? '+' : '−'}${kg} kg.${moc ? ' Za tohle období je to rychlejší než zdravé tempo, dej si delší čas.' : ''}`;
}

// připomínka do kalendáře v telefonu: každý den v danou hodinu, funguje i se zavřenou appkou
export function pripominka(cas, navyky, dnes, url) {
  const [h, m] = cas.split(':');
  const txt = (t) => String(t).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//trenink//cs', 'BEGIN:VEVENT', 'UID:ranni-odskrtnuti@trenink', `DTSTAMP:${dnes.replaceAll('-', '')}T000000Z`,
    `DTSTART:${dnes.replaceAll('-', '')}T${h}${m}00`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', `SUMMARY:${txt(navyky.length ? 'Ráno: ' + navyky.join(', ') : 'Ráno odškrtni v tréninku')}`, `URL:${url}`,
    'BEGIN:VALARM', 'TRIGGER:PT0S', 'ACTION:DISPLAY', 'DESCRIPTION:Ranní odškrtnutí', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

// ---------- cíl na období ----------
// Záznam {od, mesicu, typ, potvrzeno}. Změna přidá další, takže historie zůstává.
export const CILE = {
  nabrat: { nazev: 'Nabrat svaly', smer: 'pribrat', chuze: 'Procházka aspoň 30 minut', trenink: 'Plné série, přidávej váhu a opakování. Kardio jen lehké.' },
  zhubnout: { nazev: 'Zhubnout tuk', smer: 'hubnout', chuze: 'Chůze aspoň 45 minut', trenink: 'Stejné těžké váhy, udržet sílu je úspěch. Navíc víc chůze a klidně 2× týdně 20 až 30 minut kola.' },
  udrzet: { nazev: 'Udržet', smer: 'drzet', chuze: 'Procházka aspoň 30 minut', trenink: 'Stačí 2 série na cvik, váhy drž.' },
};
export const posledniCil = (cile) => [...(cile || [])].sort((a, b) => a.od.localeCompare(b.od)).at(-1);
// bez záznamu platí první cíl z plánu: nabrat svaly
export const typCile = (cile) => posledniCil(cile)?.typ || 'nabrat';

export function konecObdobi({ od, mesicu }) {
  const [r, m, d] = od.split('-').map(Number);
  const posledniDen = new Date(Date.UTC(r, m + mesicu, 0)).getUTCDate();
  return new Date(Date.UTC(r, m - 1 + mesicu, Math.min(d, posledniDen), 12)).toISOString().slice(0, 10);
}

// proč se zeptat: 'prvni' | 'konec' období | 'mesic' (nový měsíc) | null
export function otazkaNaCil(cile, dnes) {
  const c = posledniCil(cile);
  if (!c) return 'prvni';
  if (dnes >= konecObdobi(c)) return 'konec';
  return dnes.slice(0, 7) > c.potvrzeno.slice(0, 7) ? 'mesic' : null;
}

// odpověď na otázku nebo ruční změna
export function nastavCil(cile = [], typ, mesicu, dnes, detaily = {}) {
  const c = posledniCil(cile);
  const od = dnes < START ? START : dnes;
  // stejný cíl uprostřed období: jen potvrdit
  if (c && c.typ === typ && c.mesicu === mesicu && dnes < konecObdobi(c)) return cile.map((x) => (x === c ? { ...x, ...detaily, potvrzeno: od } : x));
  return [...cile.filter((x) => x.od !== od), { ...detaily, od, mesicu, typ, potvrzeno: od }];
}

// první týden po změně cíle jen poloviční posun kalorií
export function jeNabeh(cile, dnes) {
  const [minuly, c] = [...(cile || [])].sort((a, b) => a.od.localeCompare(b.od)).slice(-2);
  return !!c && c.typ !== minuly.typ && dnes >= c.od && dnes < posunDne(c.od, 7);
}

export const minule = (treninky, nazev, krome) => treninky
  .filter((t) => t.hotovo && t.id !== krome)
  .sort((a, b) => (b.datum + b.id).localeCompare(a.datum + a.id))
  .map((t) => ({ datum: t.datum, serie: (t.cviky.find((x) => x.n === nazev)?.s || []).filter((s) => s.ok) }))
  .find((x) => x.serie.length);

// dvojitá progrese: nejdřív opakování, na horní hranici všech sérií přidat váhu
export function doporuceni(cvik, mc) {
  if (!mc) return { kg: null, op: cvik.od, text: `Poprvé: vyber váhu, se kterou dáš ${cvik.od} až ${cvik.az} opakování a 2 ti ještě zbydou.` };
  const kg = Math.max(0, ...mc.serie.map((s) => s.kg || 0)) || null;
  const byli = mc.serie.map((s) => s.op).join(', ');
  const minuleText = `Minule ${kg ? kg + ' kg × ' : ''}${byli}.`;
  if (mc.serie.length >= cvik.serie - 1 && mc.serie.every((s) => s.op >= cvik.az)) {
    if (kg && cvik.krok) return { kg: kg + cvik.krok, op: cvik.od, pridat: true, text: `${minuleText} Přidej na ${String(kg + cvik.krok).replace('.', ',')} kg.` };
    return { kg, op: cvik.az, pridat: true, text: `${minuleText} Ztiž to: pomalejší spouštění, pauza dole nebo závaží.` };
  }
  return { kg, op: Math.min(cvik.az, Math.min(...mc.serie.map((s) => s.op)) + 1), text: `${minuleText} Stejná váha, zkus o opakování víc.` };
}

function posunDne(datum, o) { const d = new Date(datum + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + o); return d.toISOString().slice(0, 10); }
export const pondeli = (datum) => posunDne(datum, -((new Date(datum + 'T12:00:00Z').getUTCDay() + 6) % 7));
export const dnyTydne = (datum) => Array.from({ length: 7 }, (_, i) => posunDne(pondeli(datum), i));
export const cisloTydne = (datum) => (datum < START ? 0 : Math.floor((Date.parse(pondeli(datum)) - Date.parse(START)) / 6048e5) + 1);

// průměr váhy za posledních 7 dní proti 7 dnům předtím
export function trendVahy(vahy, dnes) {
  const prumer = (od, az) => { const a = vahy.filter((v) => v.datum >= od && v.datum <= az); return a.length >= 2 ? a.reduce((s, v) => s + v.kg, 0) / a.length : null; };
  const ted = prumer(posunDne(dnes, -6), dnes), predtim = prumer(posunDne(dnes, -13), posunDne(dnes, -7));
  if (ted === null || predtim === null) return null;
  return { ted, procent: (ted - predtim) / predtim * 100 };
}

// nejlepší série cviku v prvním a posledním tréninku
export function pokrokCviku(treninky) {
  const m = new Map();
  for (const t of [...treninky].filter((x) => x.hotovo).sort((a, b) => (a.datum + a.id).localeCompare(b.datum + b.id))) {
    for (const cv of t.cviky) {
      const nej = cv.s.filter((s) => s.ok).sort((a, b) => (b.kg || 0) - (a.kg || 0) || b.op - a.op)[0];
      if (!nej) continue;
      const x = m.get(cv.n) || { n: cv.n, prvni: nej, pocet: 0 };
      x.posledni = nej; x.pocet++; m.set(cv.n, x);
    }
  }
  return [...m.values()];
}
