// Animovaní panáčci ke cvikům: dvě polohy a plynulý přechod mezi nimi. Vlastní kresba, žádné cizí obrázky.

// druh pohybu podle názvu cviku (i cviků od trenéra); pořadí rozhoduje
const DRUHY = [
  ['visZved', /nohou ve visu/i],
  ['nohyZved', /zvedání nohou|sklapov|břich|leh-sed/i],
  ['plank', /plank|prkno|výdrž/i],
  ['pritah', /přítah|veslov/i],
  ['shyb', /shyb/i],
  ['stahovani', /stahov|kladky/i],
  ['zadni', /zadní ramen|rozpažov/i],
  ['upazovani', /upažov/i],
  ['biceps', /bicep|zdvih/i],
  ['triceps', /tricep/i],
  ['tlakHlava', /nad hlavu|tlaky.*vestoje|military|pike|ve střeše/i],
  ['klik', /klik(?!.*bradl)/i],
  ['dipy', /bradl|dip/i],
  ['bench', /bench|tlak/i],
  ['lytka', /výpon|lýtk/i],
  ['hip', /hip thrust|pánv|most/i],
  ['rdl', /rumun|mrtvý/i],
  ['legpress', /leg press/i],
  ['vypad', /výpad|bulhar/i],
  ['drep', /dřep|squat/i],
];
export const druh = (nazev) => DRUHY.find(([, r]) => r.test(nazev))?.[0] || '';

const TIPY = {
  drep: 'Celé chodidlo na zemi, kolena jdou za špičkami, hrudník nahoru.',
  vypad: 'Trup zpříma, přední koleno nad chodidlem, zadní koleno k zemi.',
  legpress: 'Záda i zadek opřené, kolena nahoře nepropínej natvrdo.',
  rdl: 'Rovná záda, zadek dozadu, činky po nohách. Táhni za zadní stranu stehen.',
  hip: 'Lopatky opřené, nahoře zatni zadek, neprohýbej bedra.',
  lytka: 'Úplně dolů, nahoře vteřinu podrž.',
  bench: 'Lopatky k sobě, chodidla na zemi, spouštěj pomalu k hrudníku.',
  klik: 'Tělo v jedné rovině, lokty šikmo dozadu, hrudník skoro k zemi.',
  dipy: 'Ramena dolů od uší, dolů jen kam to nebolí.',
  tlakHlava: 'Zpevni břicho a zadek, tlač rovně nahoru, neprohýbej se.',
  shyb: 'Začni z natažených rukou, lokty táhni k bokům.',
  stahovani: 'Stahuj k horní části hrudníku, nehoupej se.',
  pritah: 'Rovná záda, lokty k bokům, nahoře stáhni lopatky.',
  upazovani: 'Lehká váha, lokty mírně pokrčené, nahoru jen do výšky ramen.',
  zadni: 'Předkloň se, ruce do stran, hýbou se ramena, ne záda.',
  biceps: 'Lokty u těla, nehoupej trupem.',
  triceps: 'Lokty drž na místě, propni až dolů.',
  visZved: 'Nezhoupnout se, podsaď pánev a zvedej pomalu.',
  nohyZved: 'Bedra tlač do země, nohy spouštěj pomalu.',
  plank: 'Zadek ani nahoru, ani dolů, dýchej dál.',
};
export const tip = (nazev) => TIPY[druh(nazev)] || '';
const PARTIE_DRUHU = { drep: 'nohy', vypad: 'nohy', legpress: 'nohy', lytka: 'nohy', rdl: 'nohy', hip: 'nohy', bench: 'hrudnik', klik: 'hrudnik', dipy: 'hrudnik', pritah: 'zada', shyb: 'zada', stahovani: 'zada', tlakHlava: 'ramena', upazovani: 'ramena', zadni: 'ramena', biceps: 'ruce', triceps: 'ruce', visZved: 'bricho', nohyZved: 'bricho', plank: 'bricho' };
export const partie = (nazev) => PARTIE_DRUHU[druh(nazev)] || '';

// poloha: h hlava, s rameno, e loket, r ruka, k bok, n koleno, c chodidlo; [x, y] v poli 100 × 100
const STOJ = { h: [50, 18], s: [50, 30], e: [50, 45], r: [50, 58], k: [50, 56], n: [50, 73], c: [50, 90] };
const p = (zmeny) => ({ ...STOJ, ...zmeny });
const podlaha = 'M8 92H92';
const POHYBY = {
  drep: { a: p({ r: [62, 30], e: [58, 40] }), b: p({ h: [46, 36], s: [44, 47], e: [54, 56], r: [62, 47], k: [36, 70], n: [58, 72] }), zavazi: true },
  vypad: { a: p({ n: [58, 73], c: [62, 90], n2: [42, 73], c2: [36, 90] }), b: p({ h: [50, 32], s: [50, 44], e: [50, 58], r: [50, 70], k: [50, 68], n: [66, 70], c: [66, 90], n2: [42, 86], c2: [26, 86] }), zavazi: true },
  legpress: { a: { h: [18, 40], s: [24, 50], e: [30, 62], r: [40, 68], k: [38, 76], n: [56, 58], c: [62, 70] }, b: { h: [18, 40], s: [24, 50], e: [30, 62], r: [40, 68], k: [38, 76], n: [58, 60], c: [78, 46] }, scena: 'M12 44L40 84' },
  rdl: { a: p({}), b: p({ h: [76, 42], s: [66, 46], e: [66, 60], r: [66, 72], k: [42, 58], n: [48, 74] }), zavazi: true },
  hip: { a: { h: [18, 56], s: [28, 62], e: [34, 72], r: [46, 76], k: [48, 80], n: [64, 62], c: [70, 90] }, b: { h: [18, 56], s: [28, 62], e: [40, 62], r: [50, 58], k: [50, 62], n: [70, 62], c: [70, 90] }, scena: 'M12 66H30V92', zavazi: true },
  lytka: { a: p({}), b: p({ h: [50, 10], s: [50, 22], e: [50, 37], r: [50, 50], k: [50, 48], n: [50, 65], c: [52, 82] }), scena: 'M50 90H66' },
  bench: { a: { h: [20, 62], s: [32, 64], e: [34, 76], r: [34, 58], k: [60, 66], n: [74, 56], c: [78, 90] }, b: { h: [20, 62], s: [32, 64], e: [33, 48], r: [34, 32], k: [60, 66], n: [74, 56], c: [78, 90] }, scena: 'M14 70H64M22 70V92M58 70V92', zavazi: true },
  klik: { a: { h: [22, 56], s: [32, 62], e: [32, 76], r: [32, 90], k: [58, 72], n: [72, 80], c: [88, 90] }, b: { h: [20, 76], s: [30, 80], e: [44, 78], r: [32, 90], k: [58, 84], n: [72, 87], c: [88, 90] } },
  plank: { a: { h: [22, 64], s: [32, 70], e: [32, 90], r: [46, 90], k: [58, 76], n: [72, 82], c: [88, 90] }, b: { h: [22, 66], s: [32, 72], e: [32, 90], r: [46, 90], k: [58, 78], n: [72, 83], c: [88, 90] } },
  dipy: { a: p({ e: [50, 44], r: [50, 58], n: [42, 70], c: [32, 76] }), b: p({ h: [52, 34], s: [52, 46], e: [34, 52], r: [50, 58], k: [50, 72], n: [42, 84], c: [32, 88] }), scena: 'M38 59H66M62 59V92' },
  tlakHlava: { a: p({ e: [62, 36], r: [56, 24] }), b: p({ e: [56, 16], r: [54, 3] }), zavazi: true },
  shyb: { a: { h: [50, 36], s: [50, 47], e: [52, 30], r: [52, 12], k: [50, 70], n: [46, 82], c: [36, 88] }, b: { h: [42, 14], s: [46, 25], e: [66, 28], r: [52, 12], k: [46, 49], n: [42, 62], c: [32, 68] }, scena: 'M28 12H76' },
  stahovani: { a: { h: [46, 36], s: [46, 48], e: [54, 32], r: [60, 16], k: [46, 70], n: [64, 70], c: [64, 90] }, b: { h: [46, 36], s: [46, 48], e: [36, 62], r: [56, 46], k: [46, 70], n: [64, 70], c: [64, 90] }, scena: 'M36 72H58M46 72V92', zavazi: true },
  pritah: { a: p({ h: [74, 38], s: [64, 44], e: [64, 58], r: [64, 72], k: [40, 56], n: [48, 72] }), b: p({ h: [74, 38], s: [64, 44], e: [46, 44], r: [58, 56], k: [40, 56], n: [48, 72] }), zavazi: true },
  upazovani: { a: p({ e: [40, 44], r: [36, 58], e2: [60, 44], r2: [64, 58] }), b: p({ e: [34, 30], r: [18, 28], e2: [66, 30], r2: [82, 28] }), zavazi: true },
  zadni: { a: p({ h: [50, 32], s: [50, 44], e: [46, 58], r: [46, 70], e2: [54, 58], r2: [54, 70], k: [50, 60] }), b: p({ h: [50, 32], s: [50, 44], e: [32, 46], r: [18, 40], e2: [68, 46], r2: [82, 40], k: [50, 60] }), zavazi: true },
  biceps: { a: p({}), b: p({ e: [50, 45], r: [63, 34] }), zavazi: true },
  triceps: { a: p({ e: [52, 45], r: [64, 36] }), b: p({ e: [52, 45], r: [56, 60] }), scena: 'M70 8V30', zavazi: true },
  visZved: { a: { h: [50, 32], s: [50, 43], e: [52, 28], r: [52, 12], k: [50, 64], n: [50, 77], c: [50, 89] }, b: { h: [46, 32], s: [48, 43], e: [52, 28], r: [52, 12], k: [50, 63], n: [66, 56], c: [80, 52] }, scena: 'M28 12H76' },
  nohyZved: { a: { h: [16, 82], s: [28, 84], e: [40, 88], r: [50, 90], k: [52, 86], n: [68, 86], c: [86, 86] }, b: { h: [16, 82], s: [28, 84], e: [40, 88], r: [50, 90], k: [52, 86], n: [56, 66], c: [60, 46] } },
};

const b = ([x, y]) => `${x} ${y}`;
const cary = (q) => [
  `M${b(q.s)}L${b(q.k)}`,
  `M${b(q.s)}L${b(q.e)}L${b(q.r)}`,
  `M${b(q.k)}L${b(q.n)}L${b(q.c)}`,
  ...(q.e2 ? [`M${b(q.s)}L${b(q.e2)}L${b(q.r2)}`] : []),
  ...(q.n2 ? [`M${b(q.k)}L${b(q.n2)}L${b(q.c2)}`] : []),
];

// SVG jako text; `hybat` false = dva obrázky vedle sebe nahradí jedna stínovaná koncová poloha
export function piktogram(nazev, hybat = true) {
  const m = POHYBY[druh(nazev)];
  if (!m) return '';
  const anim = (attr, z, na) => (hybat ? `<animate attributeName="${attr}" values="${z};${na};${z}" dur="2.6s" repeatCount="indefinite" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1"/>` : '');
  const cb = cary(m.b);
  const telo = cary(m.a).map((d, i) => `<path d="${d}">${anim('d', d, cb[i])}</path>`).join('');
  const kruh = (klic, r, trida) => `<circle class="${trida}" cx="${m.a[klic][0]}" cy="${m.a[klic][1]}" r="${r}">${anim('cx', m.a[klic][0], m.b[klic][0])}${anim('cy', m.a[klic][1], m.b[klic][1])}</circle>`;
  const stin = hybat ? '' : `<g class="stin">${cb.map((d) => `<path d="${d}"/>`).join('')}<circle cx="${m.b.h[0]}" cy="${m.b.h[1]}" r="7"/></g>`;
  return `<svg class="figurka" viewBox="0 0 100 100" role="img" aria-label="Ukázka pohybu"><path class="scena" d="${podlaha}${m.scena || ''}"/>${stin}<g>${telo}${kruh('h', 7, 'hlavicka')}${m.zavazi ? kruh('r', 5, 'zavazi') + (m.a.r2 ? kruh('r2', 5, 'zavazi') : '') : ''}</g></svg>`;
}
