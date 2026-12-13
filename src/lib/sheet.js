/* Lector del formato de canciones (ver songs/FORMATO.md).
   Lo usan las páginas de Astro, el reproductor y el validador (scripts/check.mjs). */

/* ---------- acordes ---------- */
const NOTES = ["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];
const ALIAS = {Db:"C#","D#":"Eb",Gb:"F#","G#":"Ab","A#":"Bb",Cb:"B","E#":"F",Fb:"E","B#":"C"};
// raíz + calidad + bajo opcional: C, Cm, C7, Cmaj7, C7M, Cm7b5, Csus4, D2, Cadd9, Bº, C+, D/F#
const CHORD = /^([A-G][#b]?)((?:maj|min|m|M|dim|aug|sus|add|º|°|ø|\+|-)?[0-9]*(?:M|maj[0-9]*|(?:sus|add|b|#)[0-9]+|sus)*)(?:\/([A-G][#b]?))?$/;
const isChord = t => CHORD.test(t);
const noteIdx = n => NOTES.indexOf(ALIAS[n] || n);
function parseChord(c){
  const m = c.match(CHORD); if (!m) return null;
  return {root: noteIdx(m[1]), rootName: m[1], q: m[2] || "", bass: m[3] ? noteIdx(m[3]) : -1, bassName: m[3] || ""};
}
// transpone raíz y bajo; con n = 0 deja el nombre tal como está escrito
function transpose(c, n){
  if (!n) return c;
  const p = parseChord(c); if (!p) return c;
  const nm = i => NOTES[(i + n + 120) % 12];
  return nm(p.root) + p.q + (p.bass >= 0 ? "/" + nm(p.bass) : "");
}
// calidad normalizada para elegir la forma del diagrama
function shapeOf(q){
  const Q = {"":"", M:"", m:"m", min:"m", "-":"m", "7":"7", m7:"m7", min7:"m7", "-7":"m7",
    maj7:"maj7", M7:"maj7", "7M":"maj7", maj:"", sus4:"sus4", sus:"sus4", sus2:"sus2", "2":"sus2",
    add9:"add9", "6":"6", m6:"m6", dim:"dim", "º":"dim", "°":"dim", dim7:"dim", "º7":"dim",
    m7b5:"m7b5", "ø":"m7b5", "7sus4":"7sus4", "9":"9", "5":"5"};
  if (q in Q) return {k: Q[q], exact: true};
  return {k: /^(m|min|-)(?!aj)/.test(q) ? "m" : "", exact: false};
}

/* ---------- formato ---------- */
const TABLINE = /^\s*[eEBGDAbgda]\s?\|.*-/;
const HEADER = /^\s*\[([^\]]+)\]\s*(.*)$/;
const MARK = /\{([^}]+)\}/g;
const EXTRA = /^(\|+|x\d+|\(x\d+\)|-+|%|\(|\)|N\.?C\.?)$/i;   // se permiten en renglones de solo acordes
const toks = l => l.replace(/,/g, " ").trim().split(/\s+/);
const isChordLine = l => {
  if (!l || !l.trim() || TABLINE.test(l)) return false;
  const t = toks(l); return t.some(isChord) && t.every(x => isChord(x) || EXTRA.test(x));
};
const PAD = "     ";

// junta un renglón de acordes con el de letra según la columna de cada acorde
function merge(cl, ly){
  const ins = []; let m; const re = /\S+/g;
  // marcadores {Adorno 3}: se sacan de la letra y se vuelven a meter en su posición
  let clean = "", last = 0;
  ly.replace(MARK, (all, name, off) => { clean += ly.slice(last, off); ins.push({i: clean.length, s: `{${name.trim()}}`, o: 1}); last = off + all.length; return all; });
  clean += ly.slice(last);
  while ((m = re.exec(cl))){ const c = m[0].replace(/,/g, ""); if (isChord(c)) ins.push({i: m.index, s: `[${c}]`, o: 0}); }
  let out = clean.replace(/\s+$/, "");
  const end = Math.max(0, ...ins.map(p => p.i));
  if (out.length < end) out = out.padEnd(end, " ");
  ins.sort((a, b) => b.i - a.i || b.o - a.o).forEach(p => { out = out.slice(0, p.i) + p.s + out.slice(p.i); });
  return out.replace(/^\s+/, "").replace(/ {2,}/g, " ");
}
const chordRow = cl => toks(cl).map(c => isChord(c) ? `[${c}]${PAD}` : `${c} `).join("");

// renglón ya combinado -> segmentos {ch, mk, text, at}
function parseLine(src){
  const segs = []; let text = "", last = 0, m, pend = null; const re = /\[([^\]]+)\]|\{([^}]+)\}/g;
  while ((m = re.exec(src))){
    const t = src.slice(last, m.index);
    if (t || pend !== null) segs.push({ch: pend, text: t, at: text.length});
    text += t; pend = null; last = re.lastIndex;
    if (m[1] != null) pend = m[1];
    else segs.push({ch: null, mk: m[2].trim(), text: "", at: text.length});
  }
  const t = src.slice(last); if (t || pend !== null || !segs.length) segs.push({ch: pend, text: t, at: text.length}); text += t;
  return {segs, text};
}

/* Devuelve {sections:[{name, prog, parts}], refs:Set, warnings:[]}
   parts: {t:"line", src} | {t:"chords", src} | {t:"tab", lines:[6]} | {t:"note", text} | {t:"gap"} */
function parseSheet(text){
  const L = String(text).replace(/\r/g, "").replace(/\t/g, "    ").split("\n");
  const sections = [], warnings = [], refs = new Set();
  let cur = null;
  const warn = (i, msg) => warnings.push({line: i + 1, msg, text: (L[i] || "").slice(0, 80)});
  const sec = (name, i) => { cur = {name, prog: null, parts: [], line: i + 1}; sections.push(cur); return cur; };
  const need = i => cur || sec("Inicio", i);
  const push = p => { const s = cur; if (p.t === "gap" && (!s.parts.length || s.parts[s.parts.length - 1].t === "gap")) return; s.parts.push(p); };
  for (let i = 0; i < L.length; i++){
    const l = L[i], tr = l.trim();
    if (tr.startsWith("//")) continue;
    if (!tr){ if (cur) push({t: "gap"}); continue; }
    const h = l.match(HEADER);
    if (h && !isChord(h[1].trim())){
      sec(h[1].trim(), i);
      const rest = h[2].trim();
      if (rest){ if (isChordLine(rest)) cur.prog = toks(rest).filter(isChord); else { warn(i, "texto después del nombre de sección (se toma como nota)"); push({t: "note", text: rest}); } }
      continue;
    }
    need(i);
    if (tr.startsWith(">")){ push({t: "note", text: tr.replace(/^>\s?/, "")}); continue; }
    if (TABLINE.test(l)){
      const g = []; while (i < L.length && TABLINE.test(L[i])) g.push(L[i++].replace(/\s+$/, "").replace(/^\s+/, "")); i--;
      for (let k = 0; k < g.length; k += 6){
        const sys = g.slice(k, k + 6);
        if (sys.length !== 6) warn(i, `tab con ${sys.length} cuerdas (deben ser 6)`);
        push({t: "tab", lines: sys});
      }
      continue;
    }
    if (isChordLine(l)){
      const nx = L[i + 1];
      if (nx != null && nx.trim() && !isChordLine(nx) && !TABLINE.test(nx) && !HEADER.test(nx) && !nx.trim().startsWith(">") && !nx.trim().startsWith("//")){
        push({t: "line", src: merge(l, nx)}); i++;
      } else push({t: "chords", src: chordRow(l)});
      continue;
    }
    push({t: "line", src: l.trim().replace(/ {2,}/g, " ")});
  }
  sections.forEach(s => { while (s.parts.length && s.parts[s.parts.length - 1].t === "gap") s.parts.pop(); });
  sections.forEach(s => s.parts.forEach(p => { if (p.t === "line") (p.src.match(MARK) || []).forEach(m => refs.add(m.slice(1, -1).trim())); }));
  const names = new Set(sections.map(s => s.name));
  refs.forEach(r => { if (!names.has(r)) warnings.push({line: 0, msg: `marcador {${r}} sin sección [${r}]`, text: ""}); });
  sections.forEach(s => { if (!s.prog && !s.parts.length) warnings.push({line: s.line, msg: `sección [${s.name}] vacía`, text: ""}); });
  return {sections, refs, warnings};
}

export {NOTES, CHORD, isChord, parseChord, transpose, shapeOf, parseSheet, parseLine, isChordLine, TABLINE};
