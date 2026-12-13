/* Diagramas de acordes: posiciones (al aire y con cejilla) y su dibujo en SVG.
   Lo usan la página de canción y la de escalas. */
import * as S from "./sheet.js";

// cuerdas: 6ª(E grave) -> 1ª(e aguda). -1 = no se toca, 0 = al aire
const OPEN = {
  C:{f:[-1,3,2,0,1,0],d:[0,3,2,0,1,0]}, G:{f:[3,2,0,0,0,3],d:[2,1,0,0,0,3]},
  D:{f:[-1,-1,0,2,3,2],d:[0,0,0,1,3,2]}, Dm:{f:[-1,-1,0,2,3,1],d:[0,0,0,2,3,1]},
  Am:{f:[-1,0,2,2,1,0],d:[0,0,2,3,1,0]}, A:{f:[-1,0,2,2,2,0],d:[0,0,1,2,3,0]},
  E:{f:[0,2,2,1,0,0],d:[0,2,3,1,0,0]}, Em:{f:[0,2,2,0,0,0],d:[0,2,3,0,0,0]},
  A7:{f:[-1,0,2,0,2,0],d:[0,0,2,0,3,0]}, E7:{f:[0,2,0,1,0,0],d:[0,2,0,1,0,0]},
  D7:{f:[-1,-1,0,2,1,2],d:[0,0,0,2,1,3]}, Am7:{f:[-1,0,2,0,1,0],d:[0,0,2,0,1,0]},
  G7:{f:[3,2,0,0,0,1],d:[3,2,0,0,0,1]}, C7:{f:[-1,3,2,3,1,0],d:[0,3,2,4,1,0]},
  B7:{f:[-1,2,1,2,0,2],d:[0,2,1,3,0,4]}, Em7:{f:[0,2,0,0,0,0],d:[0,2,0,0,0,0]},
  Dm7:{f:[-1,-1,0,2,1,1],d:[0,0,0,2,1,1]}, Cmaj7:{f:[-1,3,2,0,0,0],d:[0,3,2,0,0,0]},
  Fmaj7:{f:[-1,-1,3,2,1,0],d:[0,0,3,2,1,0]}, Dmaj7:{f:[-1,-1,0,2,2,2],d:[0,0,0,1,1,1]},
  Dsus2:{f:[-1,-1,0,2,3,0],d:[0,0,0,1,3,0]}, D2:{f:[-1,-1,0,2,3,0],d:[0,0,0,1,3,0]},
  Dsus4:{f:[-1,-1,0,2,3,3],d:[0,0,0,1,3,4]}, Asus2:{f:[-1,0,2,2,0,0],d:[0,0,1,2,0,0]},
  Asus4:{f:[-1,0,2,2,3,0],d:[0,0,1,2,3,0]}, Esus4:{f:[0,2,2,2,0,0],d:[0,2,3,4,0,0]},
  Cadd9:{f:[-1,3,2,0,3,0],d:[0,2,1,0,3,0]}, Csus2:{f:[-1,3,0,0,1,3],d:[0,3,0,0,1,4]},
  A2:{f:[-1,0,2,2,0,0],d:[0,0,1,2,0,0]}, E5:{f:[0,2,2,-1,-1,-1],d:[0,1,2,0,0,0]}, A5:{f:[-1,0,2,2,-1,-1],d:[0,0,1,2,0,0]}
};
// formas movibles: [trastes relativos, dedos]. ESH = con raíz en la 6ª, ASH = en la 5ª
const ESH = {"":[[0,2,2,1,0,0],[1,3,4,2,1,1]], m:[[0,2,2,0,0,0],[1,3,4,1,1,1]], "7":[[0,2,0,1,0,0],[1,3,1,2,1,1]], m7:[[0,2,0,0,0,0],[1,3,1,1,1,1]],
  maj7:[[0,-1,1,1,0,-1],[1,0,3,4,2,0]], sus4:[[0,2,2,2,0,0],[1,2,3,4,1,1]], "6":[[0,-1,-1,1,2,0],[1,0,0,2,3,1]], m6:[[0,-1,-1,0,2,0],[1,0,0,1,3,1]],
  "7sus4":[[0,2,0,2,0,0],[1,3,1,4,1,1]], "9":[[0,2,0,1,0,2],[1,3,1,2,1,4]], "5":[[0,2,2,-1,-1,-1],[1,3,4,0,0,0]]};
const ASH = {"":[[-1,0,2,2,2,0],[0,1,2,3,4,1]], m:[[-1,0,2,2,1,0],[0,1,3,4,2,1]], "7":[[-1,0,2,0,2,0],[0,1,3,1,4,1]], m7:[[-1,0,2,0,1,0],[0,1,3,1,2,1]],
  maj7:[[-1,0,2,1,2,0],[0,1,3,2,4,1]], sus2:[[-1,0,2,2,0,0],[0,1,3,4,1,1]], sus4:[[-1,0,2,2,3,0],[0,1,2,3,4,1]], add9:[[-1,0,2,4,2,0],[0,1,2,4,3,1]],
  "6":[[-1,0,2,2,2,2],[0,1,3,3,3,3]], m6:[[-1,0,2,2,1,2],[0,1,3,3,2,4]], dim:[[-1,0,1,2,1,-1],[0,1,2,4,3,0]], m7b5:[[-1,0,1,0,1,-1],[0,1,2,1,3,0]],
  "7sus4":[[-1,0,2,0,3,0],[0,1,3,1,4,1]], "5":[[-1,0,2,2,-1,-1],[0,1,3,4,0,0]]};
const VCACHE = {};
export function voicings(name){
  if (VCACHE[name]) return VCACHE[name];
  const p = S.parseChord(name); if (!p) return VCACHE[name] = [{f:[-1,-1,-1,-1,-1,-1], d:[0,0,0,0,0,0], label:"Sin diagrama"}];
  const base = p.rootName + p.q, sh = S.shapeOf(p.q), out = [];
  const approx = sh.exact ? "" : " (aprox.)", slash = p.bass >= 0 ? `, bajo en ${p.bassName}` : "";
  const nm = Object.keys(OPEN).find(k => { const o = S.parseChord(k); return o.root === p.root && S.shapeOf(o.q).k === sh.k; });
  if (nm) out.push({...OPEN[nm], label: "Al aire" + approx + slash});
  const mk = (s, f, lbl) => ({f: s[0].map(x => x < 0 ? -1 : x + f), d: s[1].map((d, i) => s[0][i] < 0 ? 0 : d), barre: f, label: lbl + approx + slash});
  const fe = (p.root - 4 + 12) % 12, fa = (p.root - 9 + 12) % 12, g = [];
  if (ESH[sh.k]) g.push(mk(ESH[sh.k], fe || 12, "Cejilla 6ª"));
  if (ASH[sh.k]) g.push(mk(ASH[sh.k], fa || 12, "Cejilla 5ª"));
  if (!g.length && !out.length) g.push(mk(ESH[""], fe || 12, "Cejilla 6ª (aprox.)"));
  g.sort((a, b) => a.barre - b.barre);
  return VCACHE[name] = out.concat(g);
}
export function svgChord(v){
  const W = 112, H = 138, x0 = 26, y0 = 26, sx = 13, fy = 17, n = 5;
  const played = v.f.filter(x => x > 0);
  const base = Math.max(...played, 0) <= 5 ? 1 : Math.min(...played);
  const X = i => x0 + i * sx, Y = fr => y0 + (fr - base + 0.5) * fy;
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" font-family="Inter,sans-serif">`;
  for (let i = 0; i <= n; i++) s += `<line x1="${X(0)}" x2="${X(5)}" y1="${y0 + i * fy}" y2="${y0 + i * fy}" stroke="currentColor" stroke-width="1.6"/>`;
  for (let i = 0; i < 6; i++) s += `<line x1="${X(i)}" x2="${X(i)}" y1="${y0}" y2="${y0 + n * fy}" stroke="currentColor" stroke-width="1.6"/>`;
  if (base === 1) s += `<rect x="${X(0) - 1}" y="${y0 - 4}" width="${X(5) - X(0) + 2}" height="5" fill="currentColor"/>`;
  for (let i = 0; i < n; i++) s += `<text x="${x0 - 12}" y="${y0 + (i + .5) * fy + 4}" font-size="11" text-anchor="middle" fill="currentColor">${base + i}</text>`;
  v.f.forEach((fr, i) => {
    if (fr === -1) s += `<path d="M${X(i)-3.5} ${y0-15}l7 7m0-7l-7 7" stroke="currentColor" stroke-width="1.6"/>`;
    if (fr === 0) s += `<circle cx="${X(i)}" cy="${y0 - 11.5}" r="3.8" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
  });
  if (v.barre){
    const idx = v.f.map((fr, i) => fr === v.barre && v.d[i] === 1 ? i : -1).filter(i => i >= 0);
    if (idx.length > 1){ const a = Math.min(...idx), b = Math.max(...idx);
      s += `<rect x="${X(a) - 6}" y="${Y(v.barre) - 6}" width="${X(b) - X(a) + 12}" height="12" rx="6" fill="currentColor"/>`; }
  }
  v.f.forEach((fr, i) => {
    const inBarre = v.barre && fr === v.barre && v.d[i] === 1 && v.f.filter((x, j) => x === v.barre && v.d[j] === 1).length > 1;
    if (fr > 0 && !inBarre) s += `<circle cx="${X(i)}" cy="${Y(fr)}" r="5.6" fill="currentColor"/>`;
    if (v.d[i]) s += `<text x="${X(i)}" y="${y0 + n * fy + 16}" font-size="11" text-anchor="middle" fill="currentColor">${v.d[i]}</text>`;
  });
  return s + `</svg>`;
}

