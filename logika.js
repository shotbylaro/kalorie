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
export function cil(profil, vaha) {
  const { pohlavi, vek, vyska, aktivita, smer } = profil || {};
  if (!['m', 'z'].includes(pohlavi) || !(vek >= 10 && vek <= 120) || !(vyska >= 100 && vyska <= 230) || !(vaha >= 25 && vaha <= 300) || !(aktivita >= 1.4 && aktivita <= 2)) return null;
  const bmr = klidovyVydej(profil, vaha);
  const vydej = bmr * aktivita;
  const bmi = vaha / (vyska / 100) ** 2;
  const smiHubnout = vek >= 18 && bmi >= 18.5;
  const posun = smer === 'hubnout' && smiHubnout ? -300 : smer === 'pribrat' ? 300 : 0;
  const kcal = Math.round(Math.max(vydej + posun, bmr) / 10) * 10;
  const poznamky = [];
  if (smer === 'hubnout' && !smiHubnout) poznamky.push('Do 18 let a při BMI pod 18,5 appka hubnutí nenastavuje. Poraď se s lékařem.');
  if (vek < 18) poznamky.push('V dospívání je výpočet jen velmi hrubý, tělo ještě roste.');
  return {
    kcal, bmr: Math.round(bmr), vydej: Math.round(vydej), bmi: vek >= 18 ? Math.round(bmi * 10) / 10 : null,
    bilkovinyOd: Math.round(kcal * 0.10 / 4), bilkovinyDo: Math.round(kcal * 0.15 / 4),
    tuky: Math.round(kcal * 0.30 / 9), nasycene: Math.round(kcal * 0.10 / 9), sacharidy: null,
    cukry: Math.round(kcal * 0.10 / 4), sul: 5, vlaknina: 25, poznamky,
  };
}

// Poznámky k pleti a obličeji. Prahy (15 g cukru, 1,5 g soli v jedné porci) jsou volba appky.
export function priznaky(nazev, porce) {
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
  if (!/nealko|bez alkoholu|0,0|zero|hroznov/.test(n) && /\b(pivo|piva|vino|vina|vodka|rum|gin|whisky|whiskey|liker|slivovice|becherovka|fernet|tequila|prosecco|sekt|cider|aperol|mojito|spritz|lezak|radler)\b/.test(n)) {
    out.push({ id: 'alkohol', ikona: '🍺', stitek: 'alkohol', text: 'U lidí s rosaceou umí alkohol spustit zarudnutí obličeje, nejčastěji červené víno.', sila: 'běžný spouštěč, ne u všech', zdroj: ZDROJE.rosacea });
  }
  if (/chilli|chili|paliv[eay]|jalapen|wasabi|tabasco|habanero|sriracha|kimchi/.test(n)) {
    out.push({ id: 'palive', ikona: '🌶️', stitek: 'pálivé', text: 'U lidí s rosaceou patří pálivé jídlo k běžným spouštěčům zarudnutí.', sila: 'běžný spouštěč, ne u všech', zdroj: ZDROJE.rosacea });
  }
  return out;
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
    const stitky = [...new Set(podleDne[datum].flatMap((z) => priznaky(z.nazev, skaluj(z.hodnoty, z.mnozstvi, z.zaklad)).map((p) => p.id)))];
    return { datum, ...s, stitky };
  });
  const v = vahy.filter((x) => x.datum.startsWith(rm)).sort((a, b) => a.datum.localeCompare(b.datum));
  // dnešek ještě neskončil: když jsou i jiné dny, do průměru nepatří
  const cele = dnyZapisu.filter((d) => d.datum !== dnes);
  const doPrumeru = cele.length ? cele : dnyZapisu;
  const prum = Object.fromEntries(HODNOTY.map((k) => [k, prumer(doPrumeru.map((d) => d[k]))]));
  const chybi = [...new Set(doPrumeru.flatMap((d) => d.chybi))];
  const vysledek = { delka, ubehlo, dny: dnyZapisu, prum, chybi, vahy: v, vety: [] };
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
      if (!chybi.includes('bilkoviny') && prum.bilkoviny < c.bilkovinyOd) vety.push(`Bílkovin je méně, než WHO uvádí jako obvykle dostatečné (${c.bilkovinyOd} g).`);
    }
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
