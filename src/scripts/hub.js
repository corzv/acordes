/* Biblioteca: búsqueda y filtros. Los datos llegan como JSON en #songs-data (src/pages/index.astro). */
const DATA = document.getElementById("songs-data");
const ALL = JSON.parse(DATA.textContent), BASE = DATA.dataset.base;
const $ = id => document.getElementById(id);
const esc = x => String(x).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const S = {q: "", artist: null, key: null, flags: new Set(), view: "title", sel: 0};
const FLAGS = [["tab", "Requinto"], ["adornos", "Adornos"], ["audio", "Audio"]];
// el tono se agrupa por raíz + modo (Ab y G# son el mismo)
const ALIAS = {Db:"C#","D#":"Eb",Gb:"F#","G#":"Ab","A#":"Bb"};
const keyOf = k => { const m = String(k).match(/^([A-G][#b]?)(m(?!aj))?/); return m ? (ALIAS[m[1]] || m[1]) + (m[2] ? "m" : "") : k; };
// colaboraciones: "A ft. B", "A & B", "A y Los Plebes…" cuentan para cada artista
const splitArtists = a => String(a).split(/\s*(?:\bft\.?|\bfeat\.?|&|,|\by(?=\s+(?:Los|Las)\s))\s*/i).map(x => x.trim()).filter(Boolean);
ALL.forEach(s => { s._arts = splitArtists(s.artist); s._k = keyOf(s.key); s._t = norm(s.title); s._a = norm(s.artist); s._v = norm(s.version); s._l = norm(s.lyrics); s._lines = (s.lyrics || "").split("\n"); });

// resalta sin perder acentos: se busca en la versión normalizada y se marca el texto original
function hi(text, words){
  text = String(text || ""); if (!words.length) return esc(text);
  const n = norm(text), marks = [];
  words.forEach(w => { let i = n.indexOf(w); while (i >= 0){ marks.push([i, i + w.length]); i = n.indexOf(w, i + w.length); } });
  if (!marks.length) return esc(text);
  marks.sort((a, b) => a[0] - b[0]);
  let out = "", p = 0;
  marks.forEach(([a, b]) => { if (a < p) return; out += esc(text.slice(p, a)) + "<mark>" + esc(text.slice(a, b)) + "</mark>"; p = b; });
  return out + esc(text.slice(p));
}
// cada palabra de la búsqueda debe aparecer en algún campo; un acorde exacto (G#m) también cuenta
function match(s, words, raw){
  const where = new Set();
  for (const w of words){
    let ok = false;
    if (s._t.includes(w)){ where.add("t"); ok = true; }
    if (s._a.includes(w)){ where.add("a"); ok = true; }
    if (s._v.includes(w)){ ok = true; }
    if (s._l.includes(w)){ where.add("l"); ok = true; }
    if (!ok) return null;
  }
  const chordHit = raw.filter(t => /^[A-G][#b]?\S*$/.test(t) && (s.chords || []).includes(t));
  return {where, chordHit, score: (where.has("t") ? 4 : 0) + (where.has("a") ? 2 : 0) + (where.has("l") ? 1 : 0)};
}
function filtered(){
  const raw = S.q.trim().split(/\s+/).filter(Boolean), words = raw.map(norm);
  const out = [];
  ALL.forEach(s => {
    if (S.artist && !s._arts.includes(S.artist)) return;
    if (S.key && s._k !== S.key) return;
    for (const f of S.flags) if (!s[f]) return;
    let m = {where: new Set(), chordHit: [], score: 0};
    if (words.length){
      m = match(s, words, raw);
      if (!m){ // ¿es una búsqueda de acordes? (ej. "G#m F#")
        const cs = raw.filter(t => (s.chords || []).includes(t));
        if (cs.length && cs.length === raw.length) m = {where: new Set(), chordHit: cs, score: .5}; else return;
      }
    }
    out.push({s, m, words});
  });
  if (words.length) out.sort((a, b) => b.m.score - a.m.score || a.s.title.localeCompare(b.s.title, "es"));
  return out;
}
function snippet(s, words){
  const line = s._lines.find(l => words.some(w => norm(l).includes(w)));
  return line ? `<span class="hit">“${hi(line, words)}”</span>` : "";
}
function row({s, m, words}, i){
  const tags = [s.tab && "Requinto", s.adornos && `${s.adornos} adorno${s.adornos > 1 ? "s" : ""}`, s.audio && "Audio"].filter(Boolean);
  const extra = m.where.has("l") && !m.where.has("t") ? snippet(s, words)
    : m.chordHit.length && !m.where.size ? `<span class="hit">Usa ${m.chordHit.map(esc).join(", ")}</span>` : "";
  return `<a class="song${i === S.sel ? " sel" : ""}" data-i="${i}" href="${BASE}songs/${encodeURIComponent(s.id)}/">
    <span class="t"><b>${hi(s.title, words)}</b><span class="a">${hi(s.artist, words)}${s.version ? `<em class="ver">${hi(s.version, words)}</em>` : ""}</span>${extra}</span>
    <span class="tags">${tags.map(t => `<span class="tag">${t}</span>`).join("")}</span>
    <span class="key">${esc(s.key)}${s.capo ? `<small>capo ${s.capo}</small>` : ""}</span></a>`;
}
let RES = [];
function render(){
  RES = filtered();
  const words = S.q.trim() ? S.q.trim().split(/\s+/).map(norm) : [];
  let h = "", i = 0;
  if (!RES.length){
    h = `<p class="none">No hay canciones que coincidan. <button id="reset">Quitar filtros</button></p>`;
  } else if (S.view === "artist"){
    const by = new Map();
    RES.forEach(r => r.s._arts.forEach(a => { if (S.artist && a !== S.artist) return; if (!by.has(a)) by.set(a, []); by.get(a).push(r); }));
    const order = [...by.keys()].sort((a, b) => a.localeCompare(b, "es"));
    RES = order.flatMap(a => by.get(a));
    order.forEach(a => { h += `<div class="sec-h art" data-art="${esc(a)}" data-tip="Ver solo ${esc(a)}"><b>${hi(a, words)}</b><span>${by.get(a).length}</span></div>`; by.get(a).forEach(r => { h += row(r, i++); }); });
  } else if (words.length){
    h += `<div class="sec-h"><b>Resultados</b><span>${RES.length}</span></div>`;
    RES.forEach(r => { h += row(r, i++); });
  } else {
    let L = "";
    RES.forEach(r => {
      const l = r.s._t[0].toUpperCase(), letter = /[A-Z]/.test(l) ? l : "#";
      if (letter !== L){ h += `<div class="sec-h"><b>${letter}</b></div>`; L = letter; }
      h += row(r, i++);
    });
  }
  $("list").innerHTML = h;
  S.sel = Math.min(S.sel, Math.max(0, RES.length - 1));
  paintSel(false);
  const artists = new Set(ALL.flatMap(s => s._arts)).size;
  $("meta").innerHTML = `<span><b>${ALL.length}</b> canciones</span><span><b>${artists}</b> artistas</span>${RES.length !== ALL.length ? `<span>Mostrando <b>${RES.length}</b></span>` : ""}`;
  $("sbox").classList.toggle("has", !!S.q);
  renderSide();
}
const xIco = '<svg class="xx" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function renderSide(){
  const count = (list, f) => list.reduce((m, s) => m.set(f(s), (m.get(f(s)) || 0) + 1), new Map());
  const ORDER = ["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];
  const keys = [...count(ALL, s => s._k)].sort((a, b) => ORDER.indexOf(a[0].replace("m", "")) - ORDER.indexOf(b[0].replace("m", "")) || a[0].length - b[0].length);
  $("keyMenu").innerHTML = `<div class="mh">Tono</div><button class="all" role="option" data-key="" aria-selected="${!S.key}">Todos los tonos</button>` +
    keys.map(([k, n]) => `<button role="option" data-key="${esc(k)}" aria-selected="${S.key === k}">${esc(k)}<small>${n}</small></button>`).join("");
  $("keyBtn").innerHTML = S.key ? `Tono ${esc(S.key)}${xIco}` : `Tono <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>`;
  $("keyBtn").setAttribute("aria-pressed", !!S.key);
  $("flags").innerHTML = FLAGS.map(([f, l]) => `<button class="chip" data-flag="${f}" aria-pressed="${S.flags.has(f)}">${l}<small>${ALL.filter(s => s[f]).length}</small></button>`).join("");
  $("artChip").innerHTML = S.artist ? `<span class="sep"></span><button class="chip" data-art="${esc(S.artist)}" aria-pressed="true">${esc(S.artist)}${xIco}</button>` : "";
}
const keyMenu = open => { $("keyMenu").classList.toggle("open", open); $("keyBtn").setAttribute("aria-expanded", open); };
function paintSel(scroll){
  document.querySelectorAll(".song").forEach(a => a.classList.toggle("sel", +a.dataset.i === S.sel && (S.q || scroll)));
  if (scroll){ const a = document.querySelector(`.song[data-i="${S.sel}"]`); if (a) a.scrollIntoView({block: "nearest"}); }
}
const reset = () => { S.q = ""; $("q").value = ""; S.artist = null; S.key = null; S.flags.clear(); S.sel = 0; render(); };

$("q").addEventListener("input", e => { S.q = e.target.value; S.sel = 0; render(); });
$("clear").onclick = () => { S.q = ""; $("q").value = ""; render(); $("q").focus(); };
document.addEventListener("click", e => {
  const a = e.target.closest("[data-art]"); if (a){ S.artist = S.artist === a.dataset.art ? null : a.dataset.art; S.sel = 0; render(); return; }
  const k = e.target.closest("[data-key]"); if (k){ S.key = k.dataset.key || null; S.sel = 0; keyMenu(false); render(); return; }
  if (e.target.closest("#keyBtn")){ if (S.key){ S.key = null; render(); } else keyMenu(!$("keyMenu").classList.contains("open")); return; }
  if (!e.target.closest(".dd")) keyMenu(false);
  const f = e.target.closest("[data-flag]"); if (f){ const x = f.dataset.flag; S.flags.has(x) ? S.flags.delete(x) : S.flags.add(x); render(); return; }
  const v = e.target.closest("[data-view]"); if (v){ S.view = v.dataset.view; document.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("on", b === v)); S.sel = 0; render(); return; }
  if (e.target.closest("#reset")) reset();
});
document.addEventListener("keydown", e => {
  const inQ = document.activeElement === $("q");
  if (e.key === "/" && !inQ){ e.preventDefault(); $("q").focus(); $("q").select(); return; }
  if (e.key === "Escape" && $("keyMenu").classList.contains("open")){ keyMenu(false); return; }
  if (e.key === "Escape"){ if (S.q || S.artist || S.key || S.flags.size) reset(); $("q").blur(); return; }
  if (!RES.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); S.sel = Math.max(0, Math.min(RES.length - 1, S.sel + (e.key === "ArrowDown" ? 1 : -1))); paintSel(true); }
  if (e.key === "Enter" && inQ){ const a = document.querySelector(`.song[data-i="${S.sel}"]`); if (a) location.href = a.href; }
});
$("theme").onclick = () => {
  const r = document.documentElement, d = r.dataset.theme !== "dark";
  r.classList.add("swap"); r.dataset.theme = d ? "dark" : "light"; void r.offsetHeight;
  requestAnimationFrame(() => requestAnimationFrame(() => r.classList.remove("swap")));
  try { localStorage.setItem("acordes-theme", d ? "dark" : "light"); } catch(e){}
};
render();
