// Body OS: denní návyky a jejich série. Jen výpočty nad deníkem, nic neukládá.
// Den v deníku (data.dny) k tomu nese: voda (hrnky), kroky, shake, chuze, spanek, spanekH (hodiny), splneno (ranní seznam), cilBilkovin.
import { soucet } from './logika.js';
import { PLAN } from './trenink.js';

export const HRNKU = 12, SPANEK = 7;
const posun = (datum, o) => { const d = new Date(datum + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + o); return d.toISOString().slice(0, 10); };
export const poslednich7 = (dnes) => Array.from({ length: 7 }, (_, i) => posun(dnes, i - 6));
export const hodinSpanku = (x) => (typeof x?.spanekH === 'number' ? x.spanekH : x?.spanek ? SPANEK : 0);

// 824 je 82,4 a 1824 je 182,4; s čárkou nebo tečkou platí přesně to, co je napsané
export function vahaZTextu(text) {
  const t = String(text).trim().replace(',', '.');
  if (!/^\d{1,4}(\.\d*)?$/.test(t)) return null;
  const n = parseFloat(t), kg = !t.includes('.') && n >= 250 ? n / 10 : n;
  return kg >= 25 && kg <= 300 ? Math.round(kg * 10) / 10 : null;
}

// `cilB` je dnešní cíl bílkovin (nebo nic, když chybí profil), `seznam` ranní položky jako kreatin
export function prehled(data, dnes, cilB, seznam) {
  const dny = new Map((data.dny || []).map((x) => [x.datum, x]));
  const jidla = new Map();
  for (const z of data.zapisy) { if (!jidla.has(z.datum)) jidla.set(z.datum, []); jidla.get(z.datum).push(z); }
  const treninky = (data.treninky || []).filter((t) => PLAN[t.typ]);
  const odcviceno = new Set(treninky.filter((t) => t.hotovo).map((t) => t.datum));
  const denTreninku = new Set(treninky.filter((t) => t.hotovo || t.cviky.some((c) => c.s.some((s) => s.ok))).map((t) => t.datum));
  const prvni = [...dny.keys(), ...jidla.keys(), ...odcviceno, dnes].sort()[0];
  const bilkoviny = (d) => soucet(jidla.get(d) || []).bilkoviny;
  const maPolozku = (d, n) => !!dny.get(d)?.splneno?.includes(n);

  const navyky = [
    { id: 'voda', plati: () => true, hotovo: (d) => (dny.get(d)?.voda || 0) >= HRNKU },
    ...(cilB ? [{ id: 'bilkoviny', plati: () => true, hotovo: (d) => jidla.has(d) && bilkoviny(d) >= (d === dnes ? cilB : dny.get(d)?.cilBilkovin || cilB) }] : []),
    { id: 'shake', plati: (d) => denTreninku.has(d), hotovo: (d) => !!dny.get(d)?.shake },
    // nová položka v seznamu nesmí zpětně pokazit perfektní dny, počítá se od prvního odškrtnutí
    ...seznam.map((n) => {
      const od = [...dny.keys()].sort().find((d) => maPolozku(d, n)) || dnes;
      return { id: 'seznam:' + n, nazev: n, plati: (d) => d >= od, hotovo: (d) => maPolozku(d, n) };
    }),
    { id: 'kroky', plati: () => true, hotovo: (d) => !!dny.get(d)?.kroky },
    { id: 'spanek', plati: () => true, hotovo: (d) => hodinSpanku(dny.get(d)) >= SPANEK },
    { id: 'pohyb', plati: () => true, hotovo: (d) => odcviceno.has(d) || !!dny.get(d)?.chuze },
  ];
  const pocet = (d) => { const p = navyky.filter((n) => n.plati(d)); return { z: p.length, hotovo: p.filter((n) => n.hotovo(d)).length }; };
  // dnešek sérii jen přidává, zruší ji až den, který skončil bez splnění; den mimo plán se přeskočí
  const serie = (plati, hotovo) => {
    let n = plati(dnes) && hotovo(dnes) ? 1 : 0;
    for (let d = posun(dnes, -1); d >= prvni; d = posun(d, -1)) { if (!plati(d)) continue; if (!hotovo(d)) break; n++; }
    return n;
  };
  const perfektni = (d) => { const p = pocet(d); return p.hotovo === p.z; };
  return {
    navyky: navyky.filter((n) => n.plati(dnes)).map((n) => ({ id: n.id, nazev: n.nazev, hotovo: n.hotovo(dnes), serie: serie(n.plati, n.hotovo) })),
    dnes: pocet(dnes), perfektnichDni: serie(() => true, perfektni), perfektniDnes: perfektni(dnes),
    tyden: poslednich7(dnes).map((d) => ({ datum: d, ...pocet(d) })),
    bilkoviny: bilkoviny(dnes), odcviceno: treninky.filter((t) => t.hotovo && t.datum === dnes).map((t) => t.typ),
  };
}
