// Výpočty appky: porce, denní cíl, poznámky k pleti, měsíční vyhodnocení.
import { HODNOTY, norm } from './supabase/zdroje.js';

export const ZDROJE = {
  who: { nazev: 'WHO: zdravá strava', url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet' },
  efsa: { nazev: 'EFSA 2013: energie a aktivita', url: 'https://efsa.europa.eu/en/efsajournal/pub/3005' },
  henry: { nazev: 'Henry 2005: klidový výdej', url: 'https://doi.org/10.1079/PHN2005801' },
  akne: { nazev: 'American Academy of Dermatology: strava a akné', url: 'https://www.aad.org/public/diseases/acne/causes/diet' },
  sul: { nazev: 'American Heart Association: sodík a otoky', url: 'https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium/effects-of-excess-sodium-infographic' },
  rosacea: { nazev: 'American Academy of Dermatology: spouštěče rosacey', url: 'https://www.aad.org/public/diseases/rosacea/triggers/find' },
  bmi: { nazev: 'WHO: BMI, podváha a nadváha', url: 'https://www.who.int/data/gho/data/themes/topics/topic-details/GHO/body-mass-index' },
  barviva: { nazev: 'Nařízení EU 1333/2008, příloha V: barviva s upozorněním', url: 'https://www.legislation.gov.uk/eur/2008/1333/annex/V' },
  dusitany: { nazev: 'EFSA 2017: dusitany a dusičnany', url: 'https://www.efsa.europa.eu/en/press/news/170615' },
  aspartam: { nazev: 'WHO 2023: aspartam', url: 'https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released' },
  sladidla: { nazev: 'WHO 2023: sladidla a váha', url: 'https://www.who.int/news/item/15-05-2023-who-advises-not-to-use-non-sugar-sweeteners-for-weight-control-in-newly-released-guideline' },
  nutriscore: { nazev: 'Santé publique France: Nutri-Score', url: 'https://www.santepubliquefrance.fr/en/nutri-score' },
  nhs: { nazev: 'NHS: jak rychle hubnout', url: 'https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/tips-to-help-you-lose-weight/' },
};

// Hodnoty jsou na `zaklad` jednotek (100 g, nebo 1 porce). Neznámá hodnota zůstane neznámá.
export const skaluj = (hodnoty, mnozstvi, zaklad) =>
  Object.fromEntries(HODNOTY.map((k) => [k, typeof hodnoty?.[k] === 'number' ? hodnoty[k] * mnozstvi / zaklad : null]));

export function soucet(zapisy) {
  const s = { ...Object.fromEntries(HODNOTY.map((k) => [k, 0])), chybi: [] };
  for (const z of zapisy) {
    const h = skaluj(z.hodnoty, z.mnozstvi, z.zaklad);
    for (const k of HODNOTY) {
      if (h[k] === null) { if (!s.chybi.includes(k)) s.chybi.push(k); } else s[k] += h[k];
    }
  }
  return s;
}

// Henry 2005, váha a výška, MJ/den: [do věku, muž (kg, m, konstanta), žena]
const HENRY = [
  [18, [0.0651, 1.11, 1.25], [0.0393, 1.04, 1.93]],
  [30, [0.0600, 1.31, 0.473], [0.0433, 2.57, -1.18]],
  [60, [0.0476, 2.26, -0.574], [0.0342, 2.10, -0.0486]],
  [121, [0.0478, 2.26, -1.07], [0.0356, 1.76, 0.0448]],
];

export function klidovyVydej({ pohlavi, vek, vyska }, vaha) {
  const radek = HENRY.find(([doVeku]) => vek < doVeku);
  const [a, b, c] = radek[pohlavi === 'm' ? 1 : 2];
  return (a * vaha + b * vyska / 100 + c) * 239.006;
}

// Orientační denní cíl, nebo null, když v profilu něco chybí.
const BILKOVINY = { pribrat: [1.6, 2.2], hubnout: [1.8, 2.4], drzet: [1.4, 2.0] };

// `nabeh`: první týden po změně cíle se kalorie posunou jen napůl
export function cil(profil, vaha, nabeh) {
  const { pohlavi, vek, vyska, aktivita, smer } = profil || {};
  if (!['m', 'z'].includes(pohlavi) || !(vek >= 10 && vek <= 120) || !(vyska >= 100 && vyska <= 230) || !(vaha >= 25 && vaha <= 300) || !(aktivita >= 1.4 && aktivita <= 2)) return null;
  const bmr = klidovyVydej(profil, vaha);
  const vydej = bmr * aktivita;
  const bmi = vaha / (vyska / 100) ** 2;
  const smiHubnout = vek >= 18 && bmi >= 18.5;
  const posun = (smer === 'hubnout' && smiHubnout ? -300 : smer === 'pribrat' ? 300 : 0) / (nabeh ? 2 : 1);
  const kcal = Math.round(Math.max(vydej + posun, bmr) / 10) * 10;
  const poznamky = [];
  if (smer === 'hubnout' && !smiHubnout) poznamky.push('Do 18 let a při BMI pod 18,5 appka hubnutí nenastavuje. Poraď se s lékařem.');
  if (vek < 18) poznamky.push('V dospívání je výpočet jen velmi hrubý, tělo ještě roste.');
  return {
    kcal, bmr: Math.round(bmr), vydej: Math.round(vydej), bmi: vek >= 18 ? Math.round(bmi * 10) / 10 : null,
    // dospělí, kteří cvičí: rozmezí v g/kg podle cíle (zdroje v STUDIE.md), jinak obecné doporučení
    bilkovinyOd: vek >= 18 ? Math.round(vaha * BILKOVINY[smer || 'drzet'][0]) : Math.round(kcal * 0.10 / 4),
    bilkovinyDo: vek >= 18 ? Math.round(vaha * BILKOVINY[smer || 'drzet'][1]) : Math.round(kcal * 0.15 / 4),
    proSvaly: vek >= 18,
    tuky: Math.round(kcal * 0.30 / 9), nasycene: Math.round(kcal * 0.10 / 9), sacharidy: null,
    cukry: Math.round(kcal * 0.10 / 4), sul: 5, vlaknina: 25, poznamky,
  };
}

// Poznámky k pleti a obličeji. Prahy (15 g cukru, 1,5 g soli v jedné porci) jsou volba appky.
// Éčka, ke kterým má appka otevřený oficiální zdroj. O ostatních netvrdí nic.
const ECKA = [
  { id: 'barviva', kody: /^E1(02|04|10|22|24|29)$/, ikona: '🎨', stitek: 'barviva s upozorněním', text: 'EU u nich chce na obalu upozornění, že mohou nepříznivě ovlivňovat činnost a pozornost dětí.', sila: 'povinné upozornění v EU, týká se dětí', zdroj: ZDROJE.barviva },
  { id: 'dusitany', kody: /^E2(49|50|51|52)$/, ikona: '🥓', stitek: 'dusitany', text: 'EFSA je v povolených množstvích hodnotí jako bezpečné. U dětí, které jedí hodně uzenin, může být limit mírně překročený.', sila: 'hodnocení EFSA', zdroj: ZDROJE.dusitany },
  { id: 'aspartam', kody: /^E9(51|62)$/, ikona: '🧪', stitek: 'aspartam', text: 'IARC ho řadí mezi možné karcinogeny (skupina 2B). Denní limit 40 mg na kilo váhy platí dál.', sila: 'omezené důkazy', zdroj: ZDROJE.aspartam },
  { id: 'sladidla', kody: /^E9(50|51|52|54|55|60[A-D]?|61|62|69)$/, ikona: '🧃', stitek: 'sladidlo', text: 'WHO nedoporučuje sladidla bez cukru jako způsob, jak hubnout.', sila: 'doporučení WHO', zdroj: ZDROJE.sladidla },
];

export function priznaky(nazev, porce, ecka) {
  const n = norm(nazev);
  const out = [];
  const bezCukru = /zero|light|bez cukru/.test(n);
  const vysokyGi = !bezCukru && /hranol|koblih|donut|chips|bramburk|corn ?flakes|kornfl|bily chleb|rohlik|houska|bila ryze|limonad|\bcola\b|sprite|fanta|\b(milk)?shake\b|energy drink/.test(n);
  if (porce.cukry >= 15 || vysokyGi) {
    out.push({ id: 'cukr', ikona: '🍬', stitek: porce.cukry >= 15 ? 'hodně cukru' : 'rychlé sacharidy', text: 'U některých lidí souvisí s akné: cukr a jídla s vysokým glykemickým indexem.', sila: 'malé studie, ne všechny to potvrzují', zdroj: ZDROJE.akne });
  }
  if (/mlek|mlecn[ye] (koktejl|napoj)|\b(milk)?shake\b|latte|cappuccino|flat white|kakao\b|(horka|ledova) cokolada|frappe/.test(n)) {
    out.push({ id: 'mleko', ikona: '🥛', stitek: 'mléko', text: 'Kravské mléko může u někoho zhoršovat akné. U jogurtu a sýra to studie neukázaly.', sila: 'jen pozorování, příčina neprokázaná', zdroj: ZDROJE.akne });
  }
  if (porce.sul >= 1.5) {
    out.push({ id: 'sul', ikona: '🧂', stitek: 'hodně soli', text: 'Hodně soli může zadržovat vodu a způsobit otoky.', sila: 'uvádí American Heart Association, u každého jinak silné', zdroj: ZDROJE.sul });
  }
  if (!/nealko|bez alkoholu|0,0|zero|hroznov/.test(n) && /\b(pivo|piva|vino|vina|vodka|rum|gin|whisky|whiskey|liker|slivovice|becherovka|fernet|tequila|prosecco|sekt|cider|aperol|mojito|spritz|lezak|radler|alkohol)\b/.test(n)) {
    out.push({ id: 'alkohol', ikona: '🍺', stitek: 'alkohol', text: 'U lidí s rosaceou umí alkohol spustit zarudnutí obličeje, nejčastěji červené víno.', sila: 'běžný spouštěč, ne u všech', zdroj: ZDROJE.rosacea });
  }
  if (/chilli|chili|paliv[eay]|jalapen|wasabi|tabasco|habanero|sriracha|kimchi/.test(n)) {
    out.push({ id: 'palive', ikona: '🌶️', stitek: 'pálivé', text: 'U lidí s rosaceou patří pálivé jídlo k běžným spouštěčům zarudnutí.', sila: 'běžný spouštěč, ne u všech', zdroj: ZDROJE.rosacea });
  }
  for (const { kody, ...p } of ECKA) {
    const nalez = Array.isArray(ecka) ? ecka.filter((e) => kody.test(e)) : [];
    if (nalez.length) out.push({ ...p, ecko: true, text: `${nalez.join(', ')}: ${p.text}` });
  }
  return out;
}

// Nutri-Score 2023 pro obecné potraviny a nápoje, prahy jako v Open Food Facts (Nutriscore.pm).
// shortcut: podíl ovoce a zeleniny neznáme (počítá se 0) a tuky s ořechy mají jiný vzorec, ty známku nedostanou.
const bodu = (x, prahy) => prahy.filter((p) => x > p).length;
const ALKO = /\b(pivo|piva|vino|vina|vodka|rum|gin|whisky|whiskey|liker|slivovice|becherovka|fernet|tequila|prosecco|sekt|cider|aperol|mojito|spritz|lezak|radler|alkohol)\b/;
export function nutriscore(h, nazev = '', ecka) {
  const n = norm(nazev);
  if (/\bvoda\b|perliva|neperliva/.test(n) && !(h?.kcal > 1) && !(h?.cukry > 0)) return 'A';
  if (!h || ['kcal', 'cukry', 'nasycene', 'sul'].some((k) => typeof h[k] !== 'number')) return null;
  if ((ALKO.test(n) && !/nealko|hroznov/.test(n)) || /\b(olej|maslo|sadlo|orechy?|mandle|arasidy|kesu|pistacie|seminka)\b/.test(n)) return null;
  const napoj = /\b(cola|kola|limonada|dzus|juice|napoj|sprite|fanta|pepsi|caj|kava|latte|cappuccino|smoothie|shake|mleko|redbull|monster|energy drink|nealko)\b/.test(n);
  const sladidlo = Array.isArray(ecka) && ecka.some((e) => /^E9(50|51|52|54|55|60[A-D]?|61|62|69)$/.test(e));
  const spatne = bodu(h.kcal * 4.184, napoj ? [30, 90, 150, 210, 240, 270, 300, 330, 360, 390] : [335, 670, 1005, 1340, 1675, 2010, 2345, 2680, 3015, 3350])
    + bodu(h.cukry, napoj ? [0.5, 2, 3.5, 5, 6, 7, 8, 9, 10, 11] : [3.4, 6.8, 10, 14, 17, 20, 24, 27, 31, 34, 37, 41, 44, 48, 51])
    + bodu(h.nasycene, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    + bodu(h.sul, [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.2, 3.4, 3.6, 3.8, 4])
    + (napoj && sladidlo ? 4 : 0);
  const vlaknina = bodu(h.vlaknina ?? 0, [3, 4.1, 5.2, 6.3, 7.4]);
  const bilkoviny = bodu(h.bilkoviny ?? 0, napoj ? [1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3] : [2.4, 4.8, 7.2, 9.6, 12, 14, 17]);
  const sBilkovinami = napoj || spatne < 11 || /\b(syr|eidam|mozzarella|hermelin|parmezan|gouda|cihla)\b/.test(n);
  const s = spatne - vlaknina - (sBilkovinami ? bilkoviny : 0);
  if (napoj) return s <= 2 ? 'B' : s <= 6 ? 'C' : s <= 9 ? 'D' : 'E';
  return s <= 0 ? 'A' : s <= 2 ? 'B' : s <= 10 ? 'C' : s <= 18 ? 'D' : 'E';
}
// známka zápisu: nejdřív ta z Open Food Facts, jinak náš výpočet z hodnot na 100 g
export const znamka = (z) => z.nutri || nutriscore(z.zaklad === 100 ? z.hodnoty : z.na100, z.nazev, z.ecka);

// co jsi jedl, od nejhorší známky; bez známky na konci
export function poradi(zapisy) {
  const podle = new Map();
  for (const z of zapisy) {
    const p = podle.get(z.nazev) || { nazev: z.nazev, znamka: znamka(z), kcal: 0 };
    p.kcal += skaluj(z.hodnoty, z.mnozstvi, z.zaklad).kcal || 0;
    podle.set(z.nazev, p);
  }
  return [...podle.values()].sort((a, b) => (b.znamka || '').localeCompare(a.znamka || '') || b.kcal - a.kcal);
}

export const prumer = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const cz = (x, mist = 0) => x.toLocaleString('cs-CZ', { maximumFractionDigits: mist });
const dny = (n) => (n === 1 ? '1 den' : n >= 2 && n <= 4 ? `${n} dny` : `${n} dní`);
const denVMesici = (datum) => `${+datum.slice(8)}. ${+datum.slice(5, 7)}.`;

// Vyhodnocení měsíce "RRRR-MM". Počítají se jen dny, kde je něco zapsané.
export function mesic(zapisy, vahy, c, rm, dnes) {
  const [rok, m] = rm.split('-').map(Number);
  const delka = new Date(rok, m, 0).getDate();
  const ubehlo = dnes.startsWith(rm) ? +dnes.slice(8) : delka;
  const podleDne = {};
  for (const z of zapisy) if (z.datum.startsWith(rm)) (podleDne[z.datum] ||= []).push(z);
  const dnyZapisu = Object.keys(podleDne).sort().map((datum) => {
    const s = soucet(podleDne[datum]);
    const stitky = [...new Set(podleDne[datum].flatMap((z) => priznaky(z.nazev, skaluj(z.hodnoty, z.mnozstvi, z.zaklad), z.ecka).map((p) => p.id)))];
    return { datum, ...s, stitky };
  });
  const v = vahy.filter((x) => x.datum.startsWith(rm)).sort((a, b) => a.datum.localeCompare(b.datum));
  // dnešek ještě neskončil: když jsou i jiné dny, do průměru nepatří
  const cele = dnyZapisu.filter((d) => d.datum !== dnes);
  const doPrumeru = cele.length ? cele : dnyZapisu;
  const prum = Object.fromEntries(HODNOTY.map((k) => [k, prumer(doPrumeru.map((d) => d[k]))]));
  const chybi = [...new Set(doPrumeru.flatMap((d) => d.chybi))];
  // z čeho se za měsíc nasbíralo nejvíc soli, cukru a nasycených tuků
  const nejvic = Object.fromEntries(['sul', 'cukry', 'nasycene'].map((k) => {
    const podle = new Map();
    for (const z of Object.values(podleDne).flat()) podle.set(z.nazev, (podle.get(z.nazev) || 0) + (skaluj(z.hodnoty, z.mnozstvi, z.zaklad)[k] || 0));
    return [k, [...podle].filter(([, g]) => g > 0).sort((a, b) => b[1] - a[1]).slice(0, 3)];
  }));
  const vysledek = { delka, ubehlo, dny: dnyZapisu, prum, chybi, vahy: v, vety: [], nejvic, poradi: poradi(Object.values(podleDne).flat()) };
  const vety = vysledek.vety;
  const n = dnyZapisu.length;
  if (!n) vety.push('V tomhle měsíci zatím nic zapsaného.');
  else {
    vety.push(`Zapsáno ${dny(n)} z ${ubehlo}.${n < 7 ? ' Na závěry je to zatím málo.' : ''}`);
    if (doPrumeru.length < n) vety.push('Dnešek ještě neskončil, do průměru ho nepočítám.');
    if (c) {
      const rozdil = Math.round(prum.kcal - c.kcal);
      vety.push(Math.abs(rozdil) <= c.kcal * 0.05
        ? `Průměr ${cz(prum.kcal)} kcal denně, to je prakticky na cíli.`
        : `Průměr ${cz(prum.kcal)} kcal denně, o ${cz(Math.abs(rozdil))} ${rozdil > 0 ? 'víc' : 'míň'} než cíl.`);
      if (prum.kcal < c.bmr) vety.push('Průměr je pod klidovým výdejem. Buď v zápisu něco chybí, nebo jíš málo. Tak málo appka jako cíl nenastaví.');
      const sul = dnyZapisu.filter((d) => d.sul > c.sul).length;
      if (sul) vety.push(`Sůl přes ${c.sul} g: ${dny(sul)}.`);
      const cukr = dnyZapisu.filter((d) => d.cukry > c.cukry).length;
      if (cukr) vety.push(`Cukry celkem přes ${c.cukry} g: ${dny(cukr)}. Limit WHO platí jen pro přidané cukry, ovoce a mléko se do něj nepočítá.`);
      if (!chybi.includes('vlaknina') && prum.vlaknina < c.vlaknina) vety.push(`Vlákniny je málo: průměr ${cz(prum.vlaknina)} g, WHO radí aspoň ${c.vlaknina} g.`);
      if (!chybi.includes('bilkoviny') && prum.bilkoviny < c.bilkovinyOd) vety.push(c.proSvaly ? `Na cvičení máš málo bílkovin, cíl je aspoň ${c.bilkovinyOd} g denně.` : `Bílkovin je méně, než WHO uvádí jako obvykle dostatečné (${c.bilkovinyOd} g).`);
    }
    const ecka = dnyZapisu.filter((d) => d.stitky.some((id) => ECKA.some((e) => e.id === id))).length;
    if (ecka) vety.push(`Éčka s upozorněním: ${dny(ecka)}. Vidím je jen u balených potravin z Open Food Facts.`);
    const alkohol = dnyZapisu.filter((d) => d.stitky.includes('alkohol')).length;
    if (alkohol) vety.push(`Alkohol: ${dny(alkohol)}.`);
    const mleko = dnyZapisu.filter((d) => d.stitky.includes('mleko')).length;
    if (mleko) vety.push(`Mléčné nápoje: ${dny(mleko)}. Když řešíš pleť, zkus to sledovat proti tomu, jak vypadá.`);
  }
  if (v.length >= 2) {
    const [a, b] = [v[0], v[v.length - 1]];
    const zmena = b.kg - a.kg;
    const tydny = (Date.parse(b.datum) - Date.parse(a.datum)) / 6048e5;
    vety.push(`Váha ${zmena > 0 ? '+' : zmena < 0 ? '−' : ''}${cz(Math.abs(zmena), 1)} kg (${denVMesici(a.datum)} až ${denVMesici(b.datum)}).`);
    if (tydny >= 1 && -zmena / tydny > 1) vety.push('Hubneš rychleji než 1 kg týdně. NHS radí 0,5 až 1 kg. Zpomal a nech si to zkontrolovat.');
  }
  return vysledek;
}

// ---------- záloha na serveru ----------
export const prazdna = (d) => !d.zapisy.length && !d.vahy.length && !d.treninky?.length && !d.dny?.length && !d.cile?.length && !d.navyky?.length && !Object.keys(d.profil || {}).length;

const DATUM = /^\d{4}-\d\d-\d\d$/;
const platnyZapis = (z) => z && typeof z.nazev === 'string' && DATUM.test(z.datum) && typeof z.hodnoty?.kcal === 'number' && z.mnozstvi > 0
  && (z.zaklad === 1 || z.zaklad === 100) && z.zdroj && !/^\s*javascript:/i.test(z.zdroj.url || '');
const platnaVaha = (v) => DATUM.test(v.datum) && v.kg > 0;
const platnyTrenink = (t) => t && typeof t.id === 'string' && DATUM.test(t.datum) && typeof t.typ === 'string' && Array.isArray(t.cviky) && t.cviky.every((c) => typeof c?.n === 'string' && Array.isArray(c.s));
const platnyDen = (x) => x && DATUM.test(x.datum);
const platnyCil = (x) => x && DATUM.test(x.od) && DATUM.test(x.potvrzeno) && [1, 2, 3].includes(x.mesicu) && ['nabrat', 'zhubnout', 'udrzet'].includes(x.typ);
// treninky a dny ve starších zálohách nejsou
const volitelne = (a, ok) => a === undefined || (Array.isArray(a) && a.every(ok));
export const platnaData = (d) => Array.isArray(d?.zapisy) && d.zapisy.every(platnyZapis) && Array.isArray(d.vahy) && d.vahy.every(platnaVaha)
  && volitelne(d.treninky, platnyTrenink) && volitelne(d.dny, platnyDen) && volitelne(d.cile, platnyCil) && volitelne(d.navyky, (x) => typeof x === 'string');

// spojí dvě verze deníku; při shodě vyhrává ta z telefonu
export function sluc(server, mistni) {
  const spoj = (a, b, klic) => [...new Map([...a, ...b].map((x) => [x[klic], x])).values()];
  const vyplnene = Object.fromEntries(Object.entries(mistni.profil || {}).filter(([, x]) => x !== null && x !== ''));
  return {
    profil: { ...server.profil, ...vyplnene },
    zapisy: spoj(server.zapisy, mistni.zapisy, 'id'),
    vahy: spoj(server.vahy, mistni.vahy, 'datum').sort((a, b) => a.datum.localeCompare(b.datum)),
    treninky: spoj(server.treninky || [], mistni.treninky || [], 'id'),
    dny: spoj(server.dny || [], mistni.dny || [], 'datum'),
    cile: spoj(server.cile || [], mistni.cile || [], 'od'),
    // seznam se neslučuje, jinak by se smazaná položka vracela
    ...((mistni.navyky || server.navyky) && { navyky: mistni.navyky || server.navyky }),
  };
}

// Jedno kolo zálohy. `tady.data` je deník v telefonu, `tady.stav` je {cas, zmena, smazat, verze}.
// shortcut: po souběžné úpravě na dvou zařízeních se smazaný zápis může vrátit; řešením by byly značky o smazání.
export async function zalohuj(tady, volej) {
  for (let pokus = 0; pokus < 3; pokus++) {
    const r = await volej({ rezim: 'nacti' });
    const { stav } = tady;
    if (r.data && !platnaData(r.data)) throw new Error('Záloha na serveru je poškozená, nic jsem neměnil.');
    if (r.data && !stav.smazat && r.cas !== stav.cas) {
      // zařízení, které se ještě nikdy nezálohovalo, nesmí přepsat zálohu prázdnem
      if (!stav.cas) stav.zmena = !prazdna(tady.data);
      // starší verze appky nahrává zálohu bez tréninků: ty z telefonu se nesmí ztratit
      const chybi = ['treninky', 'dny', 'cile', 'navyky'].filter((k) => !r.data[k] && tady.data[k]?.length);
      const zeServeru = { ...r.data, ...Object.fromEntries(chybi.map((k) => [k, tady.data[k]])) };
      const neodeslane = stav.zmena;
      if (chybi.length) stav.zmena = true;
      tady.data = !stav.cas || neodeslane ? sluc(r.data, tady.data) : zeServeru;
    }
    const prazdny = prazdna(tady.data);
    if (!(stav.smazat || (!r.data && !prazdny) || (stav.zmena && (!prazdny || r.cas === stav.cas)))) {
      stav.cas = r.cas; stav.zmena = false;
      return;
    }
    const verze = stav.verze;
    // vadný zápis neposíláme: po stažení by celá záloha neprošla kontrolou
    const { profil, zapisy, vahy, treninky = [], dny = [], cile = [], navyky } = tady.data;
    const w = await volej({ rezim: 'uloz', cas: r.cas, data: { profil, zapisy: zapisy.filter(platnyZapis), vahy: vahy.filter(platnaVaha), treninky: treninky.filter(platnyTrenink), dny: dny.filter(platnyDen), cile: cile.filter(platnyCil), ...(navyky && { navyky }) } });
    if (w.zmeneno) continue;
    stav.cas = w.cas; stav.smazat = false; stav.zmena = stav.verze !== verze;
    return;
  }
  throw new Error('Zálohu zrovna mění jiné zařízení, zkusím to později.');
}

// EAN-8, UPC-A a EAN-13: kontrolní číslice odhalí překlep nebo špatné přečtení
export function eanPlatny(kod) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(kod)) return false;
  return [...kod].reverse().reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0;
}

// ---------- vestavěná jídla a skládání z víc částí (bez sítě i bez AI) ----------
export const polozka = ([nazev, porce, h, slova, fdc]) => ({
  nazev, porce, slova, zaklad: 100,
  hodnoty: Object.fromEntries(HODNOTY.map((k, i) => [k, h[i]])),
  zdroj: fdc
    ? { typ: 'usda', popis: 'USDA FoodData Central (americké průměry)', url: `https://fdc.nal.usda.gov/food-details/${fdc}/nutrients` }
    : { typ: 'recept', popis: 'spočítáno z obvyklého receptu, jen přibližně', url: '' },
});

// české koncovky: delší slovo smí mít jiný konec (rohlíky, omáčkou, knedlíkem, kaši)
function sedi(slovo, q) {
  if (slovo.startsWith(q)) return true;
  if (q.length >= 8) return slovo.startsWith(q.slice(0, -3));
  if (q.length >= 6) return slovo.startsWith(q.slice(0, -2));
  if (q.length === 5) return slovo.startsWith(q.slice(0, -1)) || slovo === q.slice(0, 3);
  return q.length === 4 && slovo.length <= 4 && slovo.startsWith(q.slice(0, 3));
}
const slovaZ = (t) => norm(t).split(/[^a-z0-9]+/).filter(Boolean);

// Nejdřív jídla, jejichž název hledaným slovem začíná, pak ta, co ho mají uvnitř; jinak pořadí seznamu.
export function najdi(seznam, dotaz, max = 8) {
  const q = slovaZ(dotaz).filter((s) => s.length > 1);
  if (!q.length) return [];
  return seznam.flatMap((p, i) => {
    const nazev = slovaZ(p.nazev), vse = [...nazev, ...slovaZ(p.slova || '')];
    if (!q.every((s) => vse.some((w) => sedi(w, s)))) return [];
    const body = nazev[0] === q[0] ? 0 : sedi(nazev[0], q[0]) ? 1 : nazev.includes(q[0]) ? 2 : 3;
    return [{ p, body, i }];
  }).sort((a, b) => a.body - b.body || a.i - b.i).slice(0, max).map((x) => x.p);
}

// „2 rohlíky + 200 g bramborové kaše, omáčka“ na jednotlivé části s počtem a gramy
export function rozeber(text) {
  return String(text).split(/\s*(?:\+|;|,(?!\d)|\bplus\b)\s*/i).flatMap((cast) => {
    let dotaz = cast.trim(), pocet = 1, gramy = null;
    const g = dotaz.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|dl|l)(?![\p{L}])/iu);
    if (g) {
      gramy = Number(g[1].replace(',', '.')) * ({ kg: 1000, l: 1000, dl: 100 }[g[2].toLowerCase()] || 1);
      dotaz = dotaz.replace(g[0], ' ');
    }
    const n = dotaz.trim().match(/^(\d{1,2})\s*(?:x|×|ks)?\s+/i);
    if (n) { pocet = Number(n[1]) || 1; dotaz = dotaz.trim().slice(n[0].length); }
    dotaz = dotaz.replace(/\s+/g, ' ').trim();
    return dotaz ? [{ dotaz, pocet, gramy }] : [];
  });
}
