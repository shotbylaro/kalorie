// Čisté zpracování stránek zdrojů a odpovědí modelu. Co na stránce není, zůstane null (nic se nedomýšlí).
export const HODNOTY = ['kcal', 'bilkoviny', 'tuky', 'nasycene', 'sacharidy', 'cukry', 'vlaknina', 'sul'];

export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]|[®™©]/g, '');

const ENTITY = { amp: '&', nbsp: ' ', quot: '"', lt: '<', gt: '>' };
const text = (html) => String(html).replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&(amp|nbsp|quot|lt|gt);/g, (_, e) => ENTITY[e])
  .replace(/\s+/g, ' ').trim();

function cislo(s) {
  const m = String(s).match(/^<?\s*(\d+(?:[.,]\d+)?)/);
  return m ? Number(m[1].replace(',', '.')) : null;
}
const prazdne = () => Object.fromEntries(HODNOTY.map((k) => [k, null]));
const radky = (html) => [...String(html).matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
  .map((r) => [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((b) => text(b[1])));

// Všechna slova dotazu musí být v názvu; přesnější a kratší názvy napřed.
// U slov od 4 písmen se nebere poslední, aby „houskové knedlíky“ našly „Knedlík houskový“.
export function vyber(seznam, dotaz, max = 8) {
  const q = norm(dotaz).trim();
  const slova = q.split(/\s+/).filter((s) => s.length > 1).map((s) => (s.length >= 4 ? s.slice(0, -1) : s));
  if (!slova.length) return [];
  const body = (n) => (n === q ? 0 : n.startsWith(q) ? 1 : 2);
  return seznam
    .map((p) => ({ p, n: norm(p.nazev) }))
    .filter(({ n }) => slova.every((s) => n.includes(s)))
    .sort((a, b) => body(a.n) - body(b.n) || a.n.length - b.n.length)
    .slice(0, max)
    .map(({ p }) => p);
}

// ---------- McDonald's ČR ----------
export const kategorieMcd = (html) => [...new Set([...String(html).matchAll(/href="(\/menu\/[a-z0-9-]+\/)"/g)].map((m) => m[1]))];

export function odkazyMcd(html) {
  const out = new Map();
  for (const m of String(html).matchAll(/<a[^>]+href="(\/menu\/[a-z0-9-]+\/[a-z0-9-]+\/)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const nazev = text(m[2]).slice(0, 90);
    if (nazev) out.set(m[1], { id: m[1], nazev });
  }
  return [...out.values()];
}

const RADKY_MCD = { 'Tuky': 'tuky', 'Nasycené mastné kyseliny': 'nasycene', 'Sacharidy': 'sacharidy', 'Cukry': 'cukry', 'Vláknina': 'vlaknina', 'Bílkoviny': 'bilkoviny', 'Sůl': 'sul' };

// Hodnoty z první tabulky v kusu stránky: sloupec 1 je na porci, 2 na 100 g.
function tabulkaMcd(kus, sloupec = 1) {
  const t = kus.match(/<table[\s\S]*?<\/table>/);
  const h = prazdne();
  for (const bunky of radky(t ? t[0] : '')) {
    const jmeno = bunky[0], porce = bunky[sloupec];
    if (jmeno === 'Energie' && porce?.endsWith('kcal')) h.kcal = cislo(porce);
    else if (Object.hasOwn(RADKY_MCD, jmeno)) h[RADKY_MCD[jmeno]] = cislo(porce);
  }
  return h.kcal === null ? null : h;
}

// [{nazev, hodnoty}] na porci; víc velikostí = víc položek.
export function variantyMcd(stranka) {
  const h1 = stranka.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  if (!h1) return [];
  const nazev = text(h1[1]);
  const prepinac = stranka.match(/<select class="variantSelect">([\s\S]*?)<\/select>/);
  const velikosti = prepinac ? [...prepinac[1].matchAll(/<option\s+value="([\w-]+)"[^>]*>([\s\S]*?)<\/option>/g)] : [];
  if (velikosti.length < 2) {
    const hodnoty = tabulkaMcd(stranka);
    return hodnoty ? [{ nazev, hodnoty, na100: tabulkaMcd(stranka, 2) }] : [];
  }
  const zacatky = velikosti
    .map(([, hodnota, popis]) => ({ od: stranka.search(new RegExp(`<div class="row ${hodnota}[ "]`)), popis: text(popis) }))
    .filter((z) => z.od >= 0)
    .sort((a, b) => a.od - b.od);
  return zacatky.flatMap(({ od, popis }, i) => {
    const kus = stranka.slice(od, zacatky[i + 1]?.od), hodnoty = tabulkaMcd(kus);
    if (!hodnoty) return [];
    // polevy a posypky mají tabulku jen samy pro sebe
    const samostatne = popis === nazev || /poleva|posypka/i.test(popis);
    return [{ nazev: samostatne ? popis : `${nazev}, ${popis}`, hodnoty, na100: tabulkaMcd(kus, 2) }];
  });
}

// ---------- NutriDatabaze.cz ----------
export function seznamNdb(html) {
  const out = new Map();
  for (const m of String(html).matchAll(/<a[^>]+href="\/potraviny\/\?id=(\d+)"[^>]*>([^<]+)<\/a>/g)) {
    const nazev = text(m[2]);
    if (!/^\d+$/.test(nazev)) out.set(m[1], { id: m[1], nazev });
  }
  return [...out.values()];
}

const KODY_NDB = { PROT: 'bilkoviny', FAT: 'tuky', FASAT: 'nasycene', CHO: 'sacharidy', SUGAR: 'cukry', FIBT: 'vlaknina', NACL: 'sul' };

// Hodnoty na 100 g z rozšířené tabulky (sloupce: název, kód EuroFIR, jednotka, hodnota, citace).
export function detailNdb(html) {
  const nazev = String(html).match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  const h = prazdne();
  for (const [, kod, jednotka, hodnota] of radky(html)) {
    if (kod === 'ENERC' && jednotka === 'kcal') h.kcal = cislo(hodnota);
    else if (Object.hasOwn(KODY_NDB, kod)) h[KODY_NDB[kod]] = cislo(hodnota);
  }
  const verze = String(html).match(/verze\s+(\d+(?:\.\d+)?)/);
  return nazev && h.kcal !== null ? { nazev: text(nazev[1]), hodnoty: h, verze: verze ? verze[1] : '' } : null;
}

// ---------- Odhad modelu ----------
const MEZE = { kcal: 900, bilkoviny: 100, tuky: 100, nasycene: 100, sacharidy: 100, cukry: 100, vlaknina: 100, sul: 100 };
const vMezich = (x, max) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? Math.round(x * 10) / 10 : null);

export function zAi(odpoved) {
  const j = JSON.parse(String(odpoved).replace(/^\s*```(?:json)?|```\s*$/g, ''));
  return (Array.isArray(j?.polozky) ? j.polozky : []).slice(0, 8).flatMap((p) => {
    const nazev = typeof p?.nazev === 'string' ? p.nazev.trim().slice(0, 90) : '';
    const hodnoty = Object.fromEntries(HODNOTY.map((k) => [k, vMezich(p?.na100?.[k], MEZE[k])]));
    if (!nazev || hodnoty.kcal === null) return [];
    const gramy = vMezich(p.gramy, 3000);
    return [{ nazev, gramy: gramy ? Math.round(gramy) : 100, hodnoty }];
  });
}

// lednice: co model na fotce vidí a recepty z toho
export function zLednice(text) {
  const s = JSON.parse(text).suroviny;
  return { suroviny: (Array.isArray(s) ? s : []).filter((x) => typeof x === 'string').slice(0, 30).map((x) => x.slice(0, 40)), tipy: zTip(text) };
}

// tipy od AI: jen to, co má čekaný tvar
export function zTip(text) {
  const tipy = JSON.parse(text).tipy;
  const cislo = (x) => (typeof x === 'number' && x >= 0 && x < 5000 ? Math.round(x) : null);
  return (Array.isArray(tipy) ? tipy : []).slice(0, 3)
    .filter((t) => t && typeof t.nazev === 'string')
    .map((t) => ({ nazev: t.nazev.slice(0, 80), postup: String(t.postup ?? '').slice(0, 300), kcal: cislo(t.kcal), bilkoviny: cislo(t.bilkoviny), cena: cislo(t.cena) }));
}

// odpověď trenéra: text a případně nový seznam cviků na dnešek, čísla v rozumných mezích
export function zTrener(text) {
  const j = JSON.parse(text);
  const cislo = (x, min, max, jinak) => (Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : jinak);
  const cviky = (Array.isArray(j?.cviky) ? j.cviky : []).filter((c) => typeof c?.nazev === 'string' && c.nazev.trim()).slice(0, 10)
    .map((c) => { const od = cislo(c.od, 1, 60, 8); return { nazev: c.nazev.trim().slice(0, 60), serie: cislo(c.serie, 1, 6, 3), od, az: cislo(c.az, od, 100, od + 4) }; });
  return { odpoved: typeof j?.odpoved === 'string' ? j.odpoved.slice(0, 1500) : '', cviky };
}
