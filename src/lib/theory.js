/* Teoría para la sección de escalas: tonos, escalas, acordes diatónicos, dobles cuerdas
   (terceras y sextas para requinto) y patrones en el diapasón. Sin dependencias del navegador. */

export const PC = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const ES = {C:"Do", D:"Re", E:"Mi", F:"Fa", G:"Sol", A:"La", B:"Si"};

// las 12 páginas de tono; la ortografía elegida es la más común en la guitarra
export const KEYS = [
  {name:"C",  slug:"c"},       {name:"C#", slug:"c-sharp"}, {name:"D",  slug:"d"},
  {name:"Eb", slug:"e-flat"},  {name:"E",  slug:"e"},       {name:"F",  slug:"f"},
  {name:"F#", slug:"f-sharp"}, {name:"G",  slug:"g"},       {name:"Ab", slug:"a-flat"},
  {name:"A",  slug:"a"},       {name:"Bb", slug:"b-flat"},  {name:"B",  slug:"b"},
];
export const keyBySlug = s => KEYS.find(k => k.slug === s);
export const keyIndex = name => KEYS.findIndex(k => pcOf(k.name) === pcOf(name));

export function pcOf(n){
  const m = String(n).match(/^([A-G])([#b]*)/); if (!m) return -1;
  return (PC[m[1]] + (m[2].match(/#/g) || []).length - (m[2].match(/b/g) || []).length + 120) % 12;
}
// nombre en español: C# -> Do#, Bb -> Sib
export const toEs = n => { const m = String(n).match(/^([A-G])(.*)$/); return m ? ES[m[1]] + m[2] : n; };

/* ---------- escalas ---------- */
// steps: semitonos desde la tónica; deg: grado (para dar nombre con la letra correcta)
export const SCALES = [
  {id:"major",        name:"Mayor",              short:"Mayor",       steps:[0,2,4,5,7,9,11], deg:[1,2,3,4,5,6,7], parent:"mayor"},
  {id:"minor",        name:"Menor natural",      short:"Menor",       steps:[0,2,3,5,7,8,10], deg:[1,2,3,4,5,6,7], parent:"menor"},
  {id:"harmonic-minor",     name:"Menor armónica",     short:"Armónica",    steps:[0,2,3,5,7,8,11], deg:[1,2,3,4,5,6,7], parent:"menor"},
  {id:"major-pentatonic",  name:"Pentatónica mayor",  short:"Penta mayor", steps:[0,2,4,7,9],      deg:[1,2,3,5,6],     parent:"mayor"},
  {id:"minor-pentatonic",  name:"Pentatónica menor",  short:"Penta menor", steps:[0,3,5,7,10],     deg:[1,3,4,5,7],     parent:"menor"},
  {id:"blues",        name:"Blues",              short:"Blues",       steps:[0,3,5,6,7,10],   deg:[1,3,4,5,5,7],   parent:"menor"},
  {id:"mixolydian",    name:"Mixolidia",          short:"Mixolidia",   steps:[0,2,4,5,7,9,10], deg:[1,2,3,4,5,6,7], parent:"mayor"},
  {id:"dorian",       name:"Dórica",             short:"Dórica",      steps:[0,2,3,5,7,9,10], deg:[1,2,3,4,5,6,7], parent:"menor"},
];
export const scaleById = id => SCALES.find(s => s.id === id) || SCALES[0];

// grado como intervalo respecto a la escala mayor: 1, b3, #4…
const MAJ = [0,2,4,5,7,9,11];
export function degreeLabel(step, deg){
  const d = (step - MAJ[deg - 1] + 12) % 12, acc = d === 0 ? "" : d === 1 ? "#" : d === 11 ? "b" : d === 10 ? "bb" : "##";
  return acc + deg;
}
// nombre correcto de cada nota: cada grado usa su propia letra (Bb mayor = Bb C D Eb F G A)
export function spell(tonic, step, deg){
  const L = LETTERS[(LETTERS.indexOf(tonic[0]) + deg - 1) % 7], want = (pcOf(tonic) + step) % 12;
  let d = (want - PC[L] + 12) % 12; if (d > 6) d -= 12;
  if (Math.abs(d) > 1){ // doble alteración: se usa el nombre sencillo
    const sharp = ["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"]; return sharp[want];
  }
  return L + (d === 1 ? "#" : d === -1 ? "b" : "");
}
export function scaleNotes(tonic, scale){
  return scale.steps.map((st, i) => ({step: st, pc: (pcOf(tonic) + st) % 12, name: spell(tonic, st, scale.deg[i]), deg: degreeLabel(st, scale.deg[i]), root: st === 0}));
}

/* ---------- acordes diatónicos ---------- */
const ROMAN = ["I","II","III","IV","V","VI","VII"];
const TRIAD = {"4,7":"", "3,7":"m", "3,6":"dim", "4,8":"aug"};
const SEVENTH = {"4,7,11":"maj7", "3,7,10":"m7", "4,7,10":"7", "3,6,10":"m7b5", "3,6,9":"dim7", "3,7,11":"m(maj7)", "4,8,11":"maj7#5"};
// triadas y cuatriadas apiladas en terceras sobre cada grado (solo escalas de 7 notas)
export function diatonicChords(tonic, scale, sevenths){
  if (scale.steps.length !== 7) return [];
  const notes = scaleNotes(tonic, scale), st = scale.steps;
  return notes.map((n, i) => {
    const iv = k => (st[(i + k) % 7] - st[i] + 12) % 12;
    const t = [iv(2), iv(4)].join(","), q = TRIAD[t] ?? "";
    const q7 = SEVENTH[[iv(2), iv(4), iv(6)].join(",")] ?? "7";
    const qual = sevenths ? q7 : q;
    let roman = ROMAN[i]; if (q === "m" || q === "dim") roman = roman.toLowerCase();
    // en escalas menores los grados se nombran respecto a la menor (III, VI, VII sin bemol)
    const acc = scale.parent === "menor" ? "" : n.deg.replace(/\d/g, "");
    roman = acc + roman + (q === "dim" ? "°" : q === "aug" ? "+" : "");
    const label = {"":"Mayor", m:"Menor", dim:"Disminuido", aug:"Aumentado"}[q];
    return {roman, name: n.name + qual, root: n.name, quality: qual, label};
  });
}
// funciones típicas para guiar (tónica, subdominante, dominante)
export const FUNC = {mayor: ["Tónica","Subdominante","Tónica","Subdominante","Dominante","Tónica","Dominante"],
  menor: ["Tónica","Subdominante","Tónica","Subdominante","Dominante","Subdominante","Dominante"]};

/* ---------- diapasón ---------- */
export const STD = [4, 9, 14, 19, 23, 28];   // E A D G B e en semitonos desde C (E grave = 4)
export const TUNINGS = [
  {id:"std",   name:"Estándar (E A D G B E)",      off:[0,0,0,0,0,0]},
  {id:"half",  name:"½ tono abajo (Eb)",           off:[-1,-1,-1,-1,-1,-1]},
  {id:"whole", name:"1 tono abajo (D)",            off:[-2,-2,-2,-2,-2,-2]},
  {id:"dropd", name:"Drop D (D A D G B E)",        off:[-2,0,0,0,0,0]},
  {id:"up",    name:"½ tono arriba (F)",           off:[1,1,1,1,1,1]},
];
// tono de cada cuerda al aire con la afinación elegida (índice 0 = 6ª cuerda)
export const openPitches = tuning => STD.map((p, i) => p + tuning.off[i]);

// todas las posiciones de la escala en el diapasón: [{s, f, pc}]
export function neck(tonic, scale, tuning, maxFret = 15){
  const set = new Map(scaleNotes(tonic, scale).map(n => [n.pc, n])), open = openPitches(tuning), out = [];
  open.forEach((p, s) => { for (let f = 0; f <= maxFret; f++){ const n = set.get((p + f + 1200) % 12); if (n) out.push({s, f, ...n}); } });
  return out;
}

/* Patrones o "cajas": se recorre la escala en orden desde la 6ª cuerda, con 2 notas por cuerda
   en las pentatónicas y 3 en las de 7 notas. Hay un patrón por cada grado de partida. */
export function patterns(tonic, scale, tuning){
  const notes = scaleNotes(tonic, scale), open = openPitches(tuning), n = notes.length;
  const base = scale.id === "blues" ? scaleById("minor-pentatonic") : scale;
  const bnotes = scaleNotes(tonic, base), per = bnotes.length === 5 ? 2 : 3, t = pcOf(tonic);
  const out = [];
  for (let k = 0; k < bnotes.length; k++){
    // primera nota: grado k en la 6ª cuerda, lo más abajo posible
    let f0 = (t + base.steps[k] - open[0] + 1200) % 12;
    // una sola corrección de octava para todo el patrón, así las notas siguen subiendo en orden
    const O = open[0] + f0 - (t + base.steps[k]);
    let idx = k, dots = [];
    for (let s = 0; s < 6; s++){
      for (let j = 0; j < per; j++){
        const step = base.steps[idx % bnotes.length] + 12 * Math.floor(idx / bnotes.length);
        dots.push({s, f: t + step + O - open[s], ...bnotes[idx % bnotes.length]});
        idx++;
      }
    }
    // ajusta octava para que ninguna nota quede en traste negativo
    let min = Math.min(...dots.map(d => d.f));
    const shift = min < 0 ? 12 : min >= 12 ? -12 : 0;
    dots = dots.map(d => ({...d, f: d.f + shift}));
    if (scale.id === "blues"){ // la blue note (b5) se agrega donde cae dentro de la caja
      const lo = Math.min(...dots.map(d => d.f)), hi = Math.max(...dots.map(d => d.f)), bn = notes.find(x => x.step === 6);
      for (let s = 0; s < 6; s++) for (let f = Math.max(0, lo - 1); f <= hi + 1; f++)
        if ((open[s] + f + 1200) % 12 === bn.pc && !dots.some(d => d.s === s && d.f === f)) dots.push({s, f, ...bn, blue: true});
    }
    out.push({n: k + 1, from: Math.min(...dots.map(d => d.f)), to: Math.max(...dots.map(d => d.f)), dots});
  }
  return out.sort((a, b) => a.from - b.from).map((p, i) => ({...p, n: i + 1}));
}

/* Dobles cuerdas para requinto: cada nota de la escala con su tercera (o sexta) diatónica encima,
   subiendo por el mástil. Es la "diatónica" de los requintos de corridos y sierreño.
   pair: [cuerda grave, cuerda aguda] con 0 = 6ª … 5 = 1ª; interval: 2 = tercera, 5 = sexta (en grados). */
export function doubleStops(tonic, scale, tuning, pair, interval, maxFret = 17){
  if (scale.steps.length !== 7) return [];
  const notes = scaleNotes(tonic, scale), open = openPitches(tuning), [lo, hi] = pair, out = [], t = pcOf(tonic);
  for (let f = 0; f <= maxFret; f++){
    const pc = (open[lo] + f + 1200) % 12, i = notes.findIndex(n => n.pc === pc);
    if (i < 0) continue;
    const j = (i + interval) % 7, up = (notes[j].step - notes[i].step + 12) % 12 + (interval >= 7 ? 12 : 0);
    const fh = open[lo] + f + up - open[hi];
    if (fh < 0 || fh > maxFret + 2) continue;
    out.push({low: {s: lo, f, ...notes[i]}, high: {s: hi, f: fh, ...notes[j]}, deg: i + 1});
  }
  return out;
}
// las mismas dobles cuerdas escritas como tab de 6 renglones (para copiar o leer como requinto)
export function doubleStopsTab(stops, pair){
  const rows = ["e","B","G","D","A","E"].map(l => l + "|"), sIdx = s => 5 - s;
  stops.forEach(p => {
    const a = String(p.low.f), b = String(p.high.f), w = Math.max(a.length, b.length);
    rows.forEach((r, k) => {
      const v = k === sIdx(p.low.s) ? a : k === sIdx(p.high.s) ? b : "";
      rows[k] += "--" + v.padEnd(w, "-");
    });
  });
  return rows.map(r => r + "--|");
}
