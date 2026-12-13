/* Reproductor de una canción: letra con acordes, diagramas, requintos/adornos y línea de tiempo.
   Los datos de la canción llegan como JSON en #song-data (los escribe src/pages/songs/[id].astro). */
import * as S from "../lib/sheet.js";
import {voicings, svgChord} from "../lib/chords.js";
const SONG = JSON.parse(document.getElementById("song-data").textContent);
const TIMING = SONG.timing || null;
const BPM = SONG.bpm || 90, METER = SONG.meter || 4;
const BAR = METER * 60 / BPM;
let SECTIONS = [], DUR = 0, AUDIO_DUR = 0;
const tr = S.transpose;
const esc = x => String(x).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const fmt = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

/* ================= TABS ================= */
const tabHTML = systems => !systems.length ? "" : `<div class="tab">${systems.map(p => {
  if (p.t === "note") return `<p class="tnote">${esc(p.text)}</p>`;
  const lab = p.lines.map(l => (l.match(/^\s*([a-zA-Z]{1,2})/) || ["", " "])[1].toUpperCase().padEnd(1));
  const body = p.lines.map(l => l.replace(/^\s*[a-zA-Z]{1,2}\s?\|?/, ""));
  return `<div class="sys"><div class="lab">${lab.join("\n")}</div><div class="tw"><pre>${esc(body.join("\n"))}</pre></div></div>`;
}).join("")}</div>`;

/* ================= ARMADO ================= */
const SHEET = S.parseSheet(SONG.sheet);
const REFS = SHEET.refs;            // secciones citadas con {Nombre}: van solo al panel
const LINES = [], EVENTS = [];
const countChords = src => (src.match(/\[[^\]]+\]/g) || []).length;
function build(){
  LINES.length = 0; EVENTS.length = 0; SECTIONS = [];
  const flow = SHEET.sections.filter(s => !REFS.has(s.name));
  const nItems = flow.reduce((a, s) => a + (s.prog ? 1 : 0) + s.parts.filter(p => p.t === "line" || p.t === "chords").length
    + (!s.prog && !s.parts.some(p => p.t === "line" || p.t === "chords") ? 1 : 0), 0);
  // tiempos medidos del audio (si la letra cuadra con ellos) o estimados por compases
  const AUTO = !!TIMING && TIMING.items.length === nItems;
  let t = 0, idx = 0;
  const slot = n => {
    if (AUTO){ const T = TIMING.items[idx++]; t = T.b; return [T.a, T.b, T]; }
    const start = t; t += Math.max(1, n) * BAR; idx++; return [start, t, null];
  };
  flow.forEach(src => {
    const si = SECTIONS.length, s = {name: src.name, src, items: [], tabs: src.parts.filter(p => p.t === "tab" || (p.t === "note" && src.parts.some(q => q.t === "tab")))};
    s.hasTab = src.parts.some(p => p.t === "tab");
    if (src.prog){
      const cs = src.prog, [a, b, T] = slot(cs.length), d = (b - a) / cs.length;
      s.prog = cs; s.ct = cs.map((c, i) => T && T.c[i] != null ? T.c[i] : a + i * d);
      s.t0 = a; s.t1 = b;
      cs.forEach((c, i) => EVENTS.push({t: s.ct[i], ch: c, prog: si, i}));
    }
    src.parts.forEach(p => {
      if (p.t !== "line" && p.t !== "chords") return;
      const pr = S.parseLine(p.src), [a, b, T] = slot(countChords(p.src)), L = pr.text.length || 1;
      if (s.t0 == null) s.t0 = a;
      s.t1 = b;
      const ct = [];
      pr.segs.forEach(g => { if (g.ch){ const tc = T && T.c[ct.length] != null ? T.c[ct.length] : a + g.at / L * (b - a); ct.push(tc); EVENTS.push({t: tc, ch: g.ch}); } });
      const nW = pr.text.trim() ? pr.text.trim().split(/\s+/).length : 0;
      p.li = LINES.length;
      LINES.push({si, t0: a, t1: b, ct, wt: T && T.w && T.w.length === nW ? T.w : null, ...pr});
    });
    if (s.t0 == null){ // sección solo de tab o de notas
      const n = s.hasTab ? 2 * src.parts.filter(p => p.t === "tab").length : 1, [a, b] = slot(n);
      s.t0 = a; s.t1 = b;
    }
    SECTIONS.push(s);
  });
  DUR = Math.max(AUDIO_DUR, SECTIONS.length ? SECTIONS[SECTIONS.length - 1].t1 : 0, 1);
  SECTIONS.forEach((s, i) => { s.t1 = i + 1 < SECTIONS.length ? SECTIONS[i + 1].t0 : DUR; });
  EVENTS.sort((a, b) => a.t - b.t);
  // secciones sin acordes escritos: no se marca ningún acorde mientras suenan
  SECTIONS.forEach(s => { s.noCh = !EVENTS.some(e => e.t >= s.t0 && e.t < s.t1); });
}
build();

/* ================= ESTADO ================= */
// volumen 0–100 de cada canal y si está silenciado; se recuerda entre visitas
const VOL = (() => { try { return Object.assign({song: 100, metro: 85, songOff: false, metroOff: false}, JSON.parse(localStorage.getItem("acordes-vol") || "{}")); } catch(e){ return {song: 100, metro: 85, songOff: false, metroOff: false}; } })();
const saveVol = () => { try { localStorage.setItem("acordes-vol", JSON.stringify(VOL)); } catch(e){} };
const songGain = () => VOL.songOff ? 0 : VOL.song / 100;   // volumen del audio de la canción
const metroGain = () => VOL.metroOff ? 0 : VOL.metro / 100;
// en celular la tab va dentro de la letra (el panel quedaría debajo de toda la canción)
const MOBILE = matchMedia("(max-width:760px)");
const st = {hasAudio:false, metro:false, t:0, playing:false, speed:1, trans:0, mode: MOBILE.matches ? "inline" : "panel", loop:false, vIdx:{}};
const $ = id => document.getElementById(id);
const el = {lyrics:$("lyrics"), blocks:$("blocks"), strip:$("strip"), main:$("main"), pop:$("pop")};
const songChords = () => [...new Set(EVENTS.map(e => tr(e.ch, st.trans)))];
const voiceOf = name => { const v = voicings(name); return v[(st.vIdx[name] || 0) % v.length]; };

function renderStrip(){
  const cs = songChords();
  el.strip.innerHTML = cs.map(c => {
    const v = voicings(c), i = (st.vIdx[c] || 0) % v.length;
    return `<button class="cd" data-c="${esc(c)}" data-tip="${esc(v[i].label)}" aria-label="${esc(c)}, ${esc(v[i].label)}"><span class="nm">${esc(c)}${v.length > 1 ? `<small>${i + 1}/${v.length}</small>` : ""}</span>${svgChord(v[i])}</button>`;
  }).join("");
  $("mini").innerHTML = cs.map(c => `<span class="mc" data-c="${esc(c)}">${esc(c)}</span>`).join("");
  document.querySelector(".chords").hidden = !cs.length;
}
const goIco = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>`;
function lineHTML(L){
  const len = L.text.length || 1;
  // índice de palabra por posición (una palabra partida por un acorde conserva su índice)
  const wIdx = []; let wn = -1;
  for (let i = 0; i < L.text.length; i++){ if (/\S/.test(L.text[i]) && (i === 0 || /\s/.test(L.text[i - 1]))) wn++; wIdx[i] = wn; }
  const wTime = pos => L.wt ? L.wt[Math.max(0, wIdx[pos] || 0)] : L.t0 + Math.max(0, pos / len - .02) * (L.t1 - L.t0);
  // un segmento por acorde; los segmentos que comparten una palabra (acorde a media palabra)
  // se agrupan para que en pantallas angostas el renglón solo se corte entre palabras completas.
  const items = [];
  L.segs.forEach(g => {
    if (g.mk){ items.push({mk: g.mk}); return; }
    // el acorde se queda con las primeras palabras (las que cubran su ancho, para que no deje hueco);
    // el resto del segmento se puede cortar en cada espacio
    const toks = g.text.match(/\s+|\S+\s*/g) || [""], need = g.ch ? g.ch.length + 1 : 0;
    let first = "", k = 0;
    while (k < toks.length && (k === 0 || first.length < need)) first += toks[k++];
    items.push({ch: g.ch, text: first, at: g.at});
    let pos = g.at + first.length;
    for (; k < toks.length; k++){ items.push({ch: null, text: toks[k], at: pos}); pos += toks[k].length; }
  });
  let ci = 0;
  const sg = it => {
    if (it.mk) return `<span class="sg"><span class="ch">&nbsp;</span><span class="mk" data-ref="${esc(it.mk)}" data-tip="Ver ${esc(it.mk)}">${esc(it.mk.replace(/^adorno\s*/i, "A"))}</span></span>`;
    let pos = it.at;
    const word = it.text.split(/(\s+)/).map(w => { const p0 = pos; pos += w.length; return w.trim() ? `<span class="w" data-t="${wTime(p0).toFixed(3)}">${esc(w)}</span>` : w; }).join("");
    return `<span class="sg">${it.ch ? `<span class="ch" data-t="${L.ct[ci++].toFixed(3)}">${esc(tr(it.ch, st.trans))}</span>` : `<span class="ch e"></span>`}<span class="tx">${word || "&nbsp;"}</span></span>`;
  };
  let h = "", open = false;
  items.forEach((it, k) => {
    const prev = items[k - 1], brk = !prev || (prev.text != null && /\s$/.test(prev.text)) || (it.text != null && /^\s/.test(it.text));
    if (brk){ if (open) h += "</span>"; h += `<span class="wg">`; open = true; }
    h += sg(it);
  });
  if (open) h += "</span>";
  return `<button class="ln${L.text.trim() ? "" : " only"}" data-li="${LINES.indexOf(L)}"><span class="row">${h}</span></button>`;
}
function renderLyrics(){
  let h = "";
  SECTIONS.forEach((s, si) => {
    h += `<div class="sec" data-sec="${si}"><div class="sec-h"><b>${esc(s.name)}</b><time>${fmt(s.t0)}</time></div>`;
    if (s.prog || s.hasTab){
      const pills = s.prog ? `<span class="pills">${s.prog.map((c, i) => `<span class="pill" data-ev="${si}-${i}">${esc(tr(c, st.trans))}</span>`).join("")}</span>` : `<span>Requinto</span>`;
      h += `<div class="ins" data-sec="${si}"><div class="ins-h">${pills}${st.mode === "panel" && s.hasTab ? `<button class="go" data-goto="${si}" data-tip="Ir al requinto">Ver tab ${goIco}</button>` : ""}</div>${st.mode === "inline" ? tabHTML(s.tabs) : ""}</div>`;
    }
    // en la letra van los renglones, las notas sueltas y los espacios entre ellos (la tab va aparte)
    const shown = s.src.parts.filter(p => p.t === "line" || p.t === "chords" || p.t === "gap" || (p.t === "note" && !s.hasTab));
    shown.forEach((p, i) => {
      if (p.t === "line" || p.t === "chords") h += lineHTML(LINES[p.li]);
      else if (p.t === "note") h += `<p class="note">${esc(p.text)}</p>`;
      else if (i > 0 && i < shown.length - 1 && shown[i - 1].t !== "gap") h += `<div class="gap"></div>`;
    });
    h += `</div>`;
  });
  el.lyrics.innerHTML = `<div class="lw">${h}</div>`;
  fitChords();
}
/* Espaciado de acordes, medido en la página:
   - un acorde más ancho que su sílaba no deja hueco: el texto siguiente se acerca por debajo de él;
   - dos acordes seguidos nunca se tocan (p. ej. "D7 Am7 D7" al final de un renglón). */
function fitChords(){
  el.lyrics.querySelectorAll(".ln").forEach(ln => {
    const sgs = [...ln.querySelectorAll(".sg")];
    sgs.forEach(sg => sg.style.marginRight = "");
    const m = sgs.map(sg => { const ch = sg.querySelector(".ch:not(.e)"), tx = sg.querySelector(".tx,.mk"), r = sg.getBoundingClientRect();
      return {sg, nat: r.width, cw: ch ? ch.getBoundingClientRect().width : 0, tw: tx && tx.offsetParent ? tx.getBoundingClientRect().width : 0}; });
    m.forEach((x, i) => {
      if (!x.cw) return;
      let room = 0, j = i + 1;
      for (; j < m.length && !m[j].cw; j++) room += m[j].tw;
      // ancho que debe ocupar esta pieza: lo que pide su texto o lo necesario para no tocar el siguiente acorde
      const want = j < m.length ? Math.max(x.tw, x.cw + 8 - room) : x.tw;
      const d = want - x.nat;
      if (Math.abs(d) > .5) x.sg.style.marginRight = d + "px";
    });
  });
}
if (document.fonts) document.fonts.ready.then(() => fitChords());
const loopIco = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3"/></svg>`;
function renderBlocks(){
  const flowBlk = SECTIONS.map((s, si) => !s.hasTab ? "" :
    `<div class="blk" data-sec="${si}"><div class="blk-h"><h3>${esc(s.name)}</h3><time>${fmt(s.t0)}</time>
      <button class="loopb" data-loop="${si}" data-tip="Repetir este fragmento">${loopIco}Practicar</button>
      ${s.prog ? `<span class="pills">${s.prog.map((c, i) => `<span class="pill" data-ev="${si}-${i}">${esc(tr(c, st.trans))}</span>`).join("")}</span>` : ""}</div>${tabHTML(s.tabs)}</div>`).join("");
  const refBlk = SHEET.sections.filter(x => REFS.has(x.name)).map(x =>
    `<div class="blk ref" data-ref="${esc(x.name)}"><div class="blk-h"><h3>${esc(x.name)}</h3></div>${tabHTML(x.parts.filter(p => p.t === "tab" || p.t === "note"))}</div>`).join("");
  el.blocks.innerHTML = (flowBlk + (refBlk ? `<div class="refs-h">Adornos <span>se citan en la letra con su número</span></div>` + refBlk : "")) || `<p class="empty">Esta canción no trae requinto ni adornos.</p>`;
  $("tabNote").textContent = st.trans ? `Tabs en el tono original (${SONG.key})` : "";
}
function renderSecs(){
  $("secs").innerHTML = SECTIONS.map((s, i) => s.t0 >= DUR ? "" : `<span data-i="${i}" style="left:${s.t0 / DUR * 100}%;width:${(s.t1 - s.t0) / DUR * 100}%">${esc(s.name)}</span>`).join("");
  $("ticks").innerHTML = SECTIONS.slice(1).filter(s => s.t0 < DUR).map(s => `<i class="tick" style="left:${s.t0 / DUR * 100}%"></i>`).join("");
  $("dur").textContent = fmt(DUR);
}
function renderAll(){
  renderStrip(); renderLyrics(); renderBlocks();
  el.main.classList.toggle("inline", st.mode === "inline");
  const key = tr(SONG.key, st.trans);
  $("keyTag").textContent = key;
  $("tVal").innerHTML = esc(key) + (st.trans ? `<small>${st.trans > 0 ? "+" : ""}${st.trans}</small>` : "");
  last = {}; update(true);
}
function renderHeader(){
  document.title = `${SONG.title} de ${SONG.artist}`;
  $("songTitle").textContent = SONG.title;
  const m = [`<span>${esc(SONG.artist)}</span>`];
  if (SONG.version) m.push(`<span>${esc(SONG.version)}</span>`);
  m.push(SONG.scaleUrl ? `<span>Tono <a class="keyl" href="${SONG.scaleUrl}" data-tip="Ver la escala de ${esc(SONG.key)}"><b id="keyTag">${esc(SONG.key)}</b></a></span>` : `<span>Tono <b id="keyTag">${esc(SONG.key)}</b></span>`, `<span>Capo <b>${SONG.capo || 0}</b></span>`);
  if (SONG.bpm) m.push(`<span><b>${SONG.bpm}</b> BPM</span>`);
  if (SONG.meter) m.push(`<span>Compás <b>${SONG.meter}/4</b></span>`);
  m.push(`<span>Afinación <b>${esc(SONG.tuning || "estándar")}</b></span>`);
  $("meta").innerHTML = m.join("");
  $("songNote").textContent = SONG.notes || "";
  $("metroBtn").hidden = !SONG.bpm;
}

/* ================= AUDIO ================= */
let ac = null;
function click(accent, at){
  if (!ac) return;
  const t = Math.max(ac.currentTime, at || 0), o = ac.createOscillator(), g = ac.createGain();
  const v = metroGain(); if (!v) return;
  o.type = "sine"; o.frequency.value = accent ? 1760 : 1180;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((accent ? .78 : .52) * v, t + .002); g.gain.exponentialRampToValueAtTime(.0005, t + .06);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .07);
}
/* Pulsos: los medidos en la grabación (siguen sus cambios de tempo) o una rejilla fija de BPM.
   Se programan con ~120 ms de anticipación en el reloj de audio. */
function beatList(){
  if (TIMING && TIMING.beats) return {at: i => TIMING.beats[i], n: TIMING.beats.length, acc: i => TIMING.cnt[i] === "0"};
  const p = 60 / BPM, off = SONG.beat0 || 0;
  return {at: i => off + i * p, n: Math.max(0, Math.ceil((DUR - off) / p)), acc: i => i % METER === 0};
}
let nextBeat = -1;
const resetMetro = () => { nextBeat = -1; };
function tickMetro(){
  if (!st.metro || !st.playing || !ac || st.drag) return;
  const B = beatList(), now = st.hasAudio ? audio.currentTime : st.t, ahead = .12 * st.speed;
  if (nextBeat < 0){ let lo = 0, hi = B.n; while (lo < hi){ const m = (lo + hi) >> 1; if (B.at(m) < now - .01) lo = m + 1; else hi = m; } nextBeat = lo; }
  while (nextBeat < B.n && B.at(nextBeat) < now - .05) nextBeat++;
  while (nextBeat < B.n && B.at(nextBeat) <= now + ahead){
    click(B.acc(nextBeat), ac.currentTime + Math.max(0, (B.at(nextBeat) - now) / st.speed));
    nextBeat++;
  }
}

/* ================= BUCLE PRINCIPAL ================= */
let last = {};
const secAt = t => SECTIONS.findIndex(s => t >= s.t0 && t < s.t1);
function update(force){
  const t = st.t, si = Math.max(0, secAt(t)), s = SECTIONS[si];
  const pct = t / DUR * 100;
  $("fill").style.width = pct + "%"; $("knob").style.left = pct + "%";
  $("cur").textContent = fmt(t);
  // acorde actual
  let ei = -1; for (let i = 0; i < EVENTS.length && EVENTS[i].t <= t + .001; i++) ei = i;
  const cur = EVENTS[Math.max(0, ei)], nxt = EVENTS[ei + 1], curN = !cur || s.noCh ? "" : tr(cur.ch, st.trans);
  if (force || last.ei !== ei || last.noCh !== s.noCh){
    last.noCh = s.noCh;
    const nxN = nxt ? tr(nxt.ch, st.trans) : "";
    document.querySelectorAll("[data-c]").forEach(c => { c.classList.toggle("act", c.dataset.c === curN); c.classList.toggle("nxt", c.dataset.c === nxN && nxN !== curN); });
    document.querySelectorAll(".ch.act,.pill.act").forEach(c => c.classList.remove("act"));
    if (cur && curN){
      if (cur.prog != null) document.querySelectorAll(`[data-ev="${cur.prog}-${cur.i}"]`).forEach(p => p.classList.add("act"));
      else document.querySelectorAll(".ch[data-t]").forEach(c => { if (Math.abs(+c.dataset.t - cur.t) < .002) c.classList.add("act"); });
    }
    last.ei = ei;
  }
  // sección
  if (force || last.si !== si){
    document.querySelectorAll("[data-sec]").forEach(n => n.classList.toggle("cur", +n.dataset.sec === si));
    document.querySelectorAll("#secs span").forEach(n => n.classList.toggle("cur", +n.dataset.i === si));
    if (s.hasTab && st.mode === "panel" && (st.playing || force === "seek")){
      const b = el.blocks.querySelector(`.blk[data-sec="${si}"]`), pane = $("tabs");
      if (b) pane.scrollTo({top: b.offsetTop - pane.offsetTop - 12});
    }
    if ((s.prog || s.hasTab) && st.playing) scrollLyr(el.lyrics.querySelector(`.ins[data-sec="${si}"]`));
    last.si = si;
  }
  // renglón (karaoke)
  const li = LINES.findIndex(L => t >= L.t0 && t < L.t1);
  if (force || last.li !== li){
    document.querySelectorAll(".ln").forEach(n => { const i = +n.dataset.li; n.classList.toggle("cur", i === li); n.classList.toggle("past", LINES[i].t1 <= t); });
    document.querySelectorAll(".w.on").forEach(w => w.classList.remove("on"));
    if (li >= 0 && (st.playing || force === "seek")) scrollLyr(el.lyrics.querySelector(`.ln[data-li="${li}"]`));
    last.li = li;
  }
  if (li >= 0) el.lyrics.querySelectorAll(`.ln[data-li="${li}"] .w`).forEach(w => w.classList.toggle("on", +w.dataset.t <= t + .04));
  // bucle
  const lz = $("loopz"), ls = SECTIONS[loopSec];
  lz.style.display = st.loop ? "block" : "none";
  if (st.loop){ lz.style.left = ls.t0 / DUR * 100 + "%"; lz.style.width = (ls.t1 - ls.t0) / DUR * 100 + "%"; }
  document.querySelectorAll(".loopb").forEach(b => b.classList.toggle("on", st.loop && +b.dataset.loop === loopSec));
}
function scrollLyr(n){
  if (!n) return;
  const pane = el.lyrics;
  if (getComputedStyle(pane).overflowY !== "auto"){
    // celular: se desplaza la página; el renglón queda a un tercio de la pantalla, debajo de los acordes fijos
    const top = n.getBoundingClientRect().top + scrollY - innerHeight * .33;
    scrollTo({top: Math.max(0, top), behavior: "smooth"});
    return;
  }
  pane.scrollTo({top: n.offsetTop - pane.offsetTop - pane.clientHeight * .35});
}
let prevTs = 0, loopSec = 0;
function frame(ts){
  if (st.playing && !st.drag){
    const dt = prevTs ? (ts - prevTs) / 1000 : 0;
    if (st.hasAudio) st.t = audio.currentTime; else st.t += dt * st.speed;
    if (st.loop && st.t >= SECTIONS[loopSec].t1) { st.t = SECTIONS[loopSec].t0; if (st.hasAudio) audio.currentTime = st.t; last.ei = -2; resetMetro(); }
    if (st.t >= DUR){ st.t = DUR - .001; setPlay(false); }
    tickMetro();
    update();
  }
  prevTs = ts; requestAnimationFrame(frame);
}

/* ================= CONTROLES ================= */
function ensureAudio(){
  if (!ac){ try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
  if (ac && ac.state === "suspended") ac.resume().catch(() => {});
}
const audio = new Audio();
audio.preload = "auto";
function setPlay(on){
  st.playing = on;
  if (st.hasAudio){
    if (on){ audio.currentTime = st.t; audio.play().catch(() => { st.playing = false; paintPlay(); }); }
    else audio.pause();
  }
  paintPlay(); resetMetro();
  if (!on) return;
  if (st.metro) ensureAudio();
}
function paintPlay(){
  const on = st.playing;
  $("play").setAttribute("aria-label", on ? "Pausar" : "Reproducir");
  $("play").dataset.tip = on ? "Pausar" : "Reproducir";
  $("playIco").innerHTML = on ? '<rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/>' : '<path d="M7 4.5v15l13-7.5z"/>';
}
function seek(t){ st.t = Math.max(0, Math.min(DUR - .001, t)); resetMetro(); if (st.hasAudio) audio.currentTime = st.t; if (!st.loop) loopSec = Math.max(0, secAt(st.t)); update("seek"); }

$("play").onclick = () => setPlay(!st.playing);
$("prev").onclick = () => { const i = Math.max(0, secAt(st.t)); seek(st.t - SECTIONS[i].t0 > 2 ? SECTIONS[i].t0 : SECTIONS[Math.max(0, i - 1)].t0); };
$("next").onclick = () => { const i = Math.max(0, secAt(st.t)); seek(SECTIONS[Math.min(SECTIONS.length - 1, i + 1)].t0); };
const bar = $("bar");
const posT = e => { const r = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * DUR; };
bar.addEventListener("pointerdown", e => {
  if (e.button !== 0) return;
  e.preventDefault(); bar.setPointerCapture(e.pointerId);
  st.drag = true; bar.classList.add("drag"); seek(posT(e));
});
bar.addEventListener("pointermove", e => { if (st.drag) seek(posT(e)); });
const endDrag = () => { if (!st.drag) return; st.drag = false; bar.classList.remove("drag"); prevTs = 0; };
bar.addEventListener("pointerup", endDrag);
bar.addEventListener("pointercancel", endDrag);
// ---- velocidad (menú propio)
const SPEEDS = [[0.25,"Muy lento"],[0.5,""],[0.6,""],[0.7,""],[0.75,""],[0.8,""],[0.9,""],[1,"Normal"],[1.1,""],[1.25,""],[1.5,""],[2,""]];
const check = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
const sBtn = $("speedBtn"), sMenu = $("speedMenu");
const renderSpeed = () => {
  sMenu.innerHTML = '<div class="mh">Velocidad</div>' + SPEEDS.map(([v, l]) => `<button role="option" data-sp="${v}" aria-selected="${v === st.speed}">${v}×${l ? `<small>${l}</small>` : ""}${check}</button>`).join("");
  $("speedVal").textContent = st.speed + "×";
};
const menu = open => {
  sMenu.classList.toggle("open", open); sBtn.setAttribute("aria-expanded", open); hideTip();
  if (open) (sMenu.querySelector('[aria-selected="true"]') || sMenu.querySelector("button")).focus();
};
sBtn.onclick = e => { e.stopPropagation(); if (!sMenu.classList.contains("open")) volMenu.classList.remove("open"), volBtn.setAttribute("aria-expanded", false); menu(!sMenu.classList.contains("open")); };
sMenu.onclick = e => { const b = e.target.closest("[data-sp]"); if (!b) return; e.stopPropagation(); st.speed = +b.dataset.sp; audio.playbackRate = st.speed; renderSpeed(); menu(false); sBtn.focus(); };
sMenu.onkeydown = e => {
  const opts = [...sMenu.querySelectorAll("button")], i = opts.indexOf(document.activeElement);
  if (e.key === "ArrowDown"){ e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)].focus(); }
  if (e.key === "ArrowUp"){ e.preventDefault(); opts[Math.max(0, i - 1)].focus(); }
  if (e.key === "Escape"){ menu(false); sBtn.focus(); }
};
document.addEventListener("click", e => { if (!e.target.closest(".dd")) menu(false); });
renderSpeed();

// ---- tooltips propios
const tip = $("tip"); let tipT = 0;
function hideTip(){ clearTimeout(tipT); tip.classList.remove("show"); }
document.addEventListener("pointerover", e => {
  const n = e.target.closest("[data-tip]");
  if (!n || e.pointerType === "touch" || (e.relatedTarget && n.contains(e.relatedTarget))) return;
  hideTip();
  tipT = setTimeout(() => {
    if (sMenu.classList.contains("open") && n === sBtn) return;
    tip.textContent = n.dataset.tip; if (n.dataset.key){ const k = document.createElement("kbd"); k.textContent = n.dataset.key; tip.append(k); } tip.classList.add("show");
    const r = n.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    const x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    const y = r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }, 380);
});
document.addEventListener("pointerout", e => { const n = e.target.closest("[data-tip]"); if (n && !(e.relatedTarget && n.contains(e.relatedTarget))) hideTip(); });
document.addEventListener("pointerdown", hideTip);
addEventListener("scroll", hideTip, true);

// ---- tema claro / oscuro
const ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor" stroke="none"/></svg>';
const themeBtn = $("themeBtn"); themeBtn.innerHTML = ICON;
const paintTheme = () => { const d = document.documentElement.dataset.theme === "dark"; themeBtn.dataset.tip = d ? "Modo claro" : "Modo oscuro"; };
themeBtn.onclick = () => {
  const d = document.documentElement.dataset.theme !== "dark", root = document.documentElement;
  root.classList.add("swap");
  root.dataset.theme = d ? "dark" : "light";
  void root.offsetHeight;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("swap")));
  try { localStorage.setItem("acordes-theme", d ? "dark" : "light"); } catch(e){}
  paintTheme(); hideTip();
};
paintTheme();
document.addEventListener("themechange", paintTheme);
$("loopBtn").onclick = e => { st.loop = !st.loop; loopSec = Math.max(0, secAt(st.t)); e.currentTarget.classList.toggle("on", st.loop); update(true); };
$("chTog").onclick = e => {
  const box = e.currentTarget.closest(".chords"), closed = box.classList.toggle("closed");
  e.currentTarget.setAttribute("aria-expanded", !closed);
  $("chHint").textContent = closed ? "Mostrar diagramas" : "Toca uno para otra posición";
};
// ---- sonido de la canción y metrónomo
const SPK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14"/></svg>';
const SPK_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>';
const volBtn = $("volBtn"), volMenu = $("volMenu"), metroBtn = $("metroBtn");
const songLbl = "Canción";
const vrow = (k, lbl) => `<div class="vrow" data-row="${k}"><button class="vm" data-mute="${k}"></button><span class="vl">${lbl}</span>
  <input type="range" min="0" max="100" step="1" data-vol="${k}" aria-label="Volumen de ${lbl.toLowerCase()}"><span class="vv"></span></div>`;
volMenu.innerHTML = `<div class="mh">Volumen</div>${vrow("song", songLbl)}${vrow("metro", "Metrónomo")}`;
volMenu.querySelector('[data-row="metro"]').hidden = !SONG.bpm;
const paintSound = () => {
  ["song", "metro"].forEach(k => {
    const off = VOL[k + "Off"] || !VOL[k], row = volMenu.querySelector(`[data-row="${k}"]`), r = row.querySelector("input"), b = row.querySelector(".vm");
    r.value = VOL[k]; r.style.setProperty("--p", VOL[k] + "%");
    row.querySelector(".vv").textContent = VOL[k];
    row.classList.toggle("off", off);
    b.innerHTML = off ? SPK_OFF : SPK; b.setAttribute("aria-pressed", off);
    b.setAttribute("aria-label", (off ? "Activar " : "Silenciar ") + (k === "song" ? songLbl.toLowerCase() : "metrónomo"));
  });
  volBtn.innerHTML = SONG.audio && songGain() ? SPK : SPK_OFF;
  audio.volume = songGain();
  metroBtn.classList.toggle("on", st.metro);
  metroBtn.setAttribute("aria-pressed", st.metro);
  metroBtn.dataset.tip = st.metro ? "Quitar metrónomo" : "Activar metrónomo"; metroBtn.dataset.key = `${BPM} BPM en ${METER}/4`;
};
const volOpen = open => { volMenu.classList.toggle("open", open); volBtn.setAttribute("aria-expanded", open); hideTip(); if (open){ menu(false); volMenu.querySelector("input").focus(); } };
// sin audio no hay nada que regular: el botón queda deshabilitado
if (!SONG.audio){ volBtn.setAttribute("aria-disabled", "true"); volBtn.setAttribute("aria-label", "Volumen (esta canción aún no tiene audio)"); volBtn.dataset.tip = "Esta canción aún no tiene audio"; }
volBtn.onclick = e => { e.stopPropagation(); if (!SONG.audio) return; volOpen(!volMenu.classList.contains("open")); };
volMenu.addEventListener("input", e => { const k = e.target.dataset.vol; if (!k) return; VOL[k] = +e.target.value; VOL[k + "Off"] = false; saveVol(); paintSound(); });
volMenu.addEventListener("click", e => {
  e.stopPropagation();
  const b = e.target.closest("[data-mute]"); if (!b) return;
  const k = b.dataset.mute;
  if (!VOL[k]){ VOL[k] = k === "song" ? 100 : 85; VOL[k + "Off"] = false; } else VOL[k + "Off"] = !VOL[k + "Off"];
  saveVol(); paintSound();
  if (k === "metro" && !VOL.metroOff){ ensureAudio(); click(true); }   // muestra cómo suena
});
// al soltar el control del metrónomo se escucha un clic con el volumen nuevo
volMenu.addEventListener("change", e => { if (e.target.dataset.vol === "metro"){ ensureAudio(); click(true); } });
volMenu.addEventListener("keydown", e => { if (e.key === "Escape"){ volOpen(false); volBtn.focus(); } });
document.addEventListener("click", e => { if (!e.target.closest(".dd")) volOpen(false); });
metroBtn.onclick = () => { st.metro = !st.metro; ensureAudio(); resetMetro(); paintSound(); hideTip(); };
paintSound();

const rebuild = () => { build(); renderSecs(); renderAll(); };
if (SONG.audio){
  audio.addEventListener("loadedmetadata", () => {
    st.hasAudio = true; AUDIO_DUR = audio.duration || 0;
    audio.playbackRate = st.speed; audio.volume = songGain();
    rebuild();
  });
  audio.addEventListener("error", () => { st.hasAudio = false; AUDIO_DUR = 0; rebuild(); });
  audio.addEventListener("ended", () => setPlay(false));
  audio.src = SONG.audio;
}

$("tUp").onclick = () => { st.trans = Math.min(6, st.trans + 1); renderAll(); };
$("tDown").onclick = () => { st.trans = Math.max(-6, st.trans - 1); renderAll(); };
document.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => {
  st.mode = b.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === b));
  $("modes").dataset.v = st.mode;
  renderAll();
});
/* adorno citado en la letra: en celular se abre en una hoja desde abajo; en escritorio, en el panel */
const refSheet = document.createElement("div");
refSheet.className = "refsheet"; refSheet.setAttribute("role", "dialog"); refSheet.setAttribute("aria-modal", "false");
document.body.append(refSheet);
const closeRef = () => refSheet.classList.remove("open");
refSheet.addEventListener("click", e => { if (e.target.closest(".rs-x")) closeRef(); });
const showRef = name => {
  if (MOBILE.matches){
    const x = SHEET.sections.find(q => q.name === name); if (!x) return;
    refSheet.innerHTML = `<div class="rs-h"><b>${esc(name)}</b><button class="rs-x" aria-label="Cerrar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${tabHTML(x.parts.filter(p => p.t === "tab" || p.t === "note"))}`;
    refSheet.setAttribute("aria-label", name); refSheet.classList.add("open");
    return;
  }
  if (st.mode === "inline"){ document.querySelector('[data-mode="panel"]').click(); }
  const b = [...el.blocks.querySelectorAll(".blk.ref")].find(x => x.dataset.ref === name), pane = $("tabs");
  if (!b) return;
  pane.scrollTo({top: b.offsetTop - pane.offsetTop - 12});
  b.classList.remove("flash"); void b.offsetWidth; b.classList.add("flash");
};

document.addEventListener("click", e => {
  const mk = e.target.closest(".mk"); if (mk){ e.stopPropagation(); showRef(mk.dataset.ref); return; }
  if (!e.target.closest(".refsheet")) closeRef();
  // en pantallas táctiles, tocar un acorde muestra su diagrama (no hay "pasar el mouse")
  const chT = !HOVER.matches && e.target.closest(".ch,.pill");
  if (chT && chT.textContent.trim() && chT.textContent !== "Requinto"){ showPop(chT, 2600); return; }
  if (!HOVER.matches) el.pop.classList.remove("show");
  const ln = e.target.closest(".ln"); if (ln){ seek(LINES[+ln.dataset.li].t0); return; }
  const cd = e.target.closest(".cd"); if (cd){ const c = cd.dataset.c; st.vIdx[c] = (st.vIdx[c] || 0) + 1; renderStrip(); last.ei = -2; update(); return; }
  const lp = e.target.closest("[data-loop]"); if (lp){
    const i = +lp.dataset.loop, on = !(st.loop && loopSec === i);
    st.loop = on; loopSec = i; seek(SECTIONS[i].t0);
    $("loopBtn").classList.toggle("on", on); if (on && !st.playing) setPlay(true); update(true); return;
  }
  const go = e.target.closest("[data-goto]"); if (go){ const i = +go.dataset.goto; seek(SECTIONS[i].t0); }
});
document.addEventListener("keydown", e => {
  if (e.code === "Space" && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !e.target.closest(".dd")){ e.preventDefault(); setPlay(!st.playing); }
});

// diagrama al pasar sobre un acorde de la letra (o al tocarlo en pantallas táctiles)
const HOVER = matchMedia("(hover:hover)");
let popT = 0;
function showPop(c, ms){
  const name = c.textContent.trim(), r = c.getBoundingClientRect();
  el.pop.innerHTML = `<div class="nm">${esc(name)}</div>${svgChord(voiceOf(name))}`;
  el.pop.style.left = Math.max(8, Math.min(innerWidth - 148, r.left - 20)) + "px";
  el.pop.style.top = (r.top > 190 ? r.top - 178 : r.bottom + 8) + "px";
  el.pop.classList.add("show");
  clearTimeout(popT); if (ms) popT = setTimeout(() => el.pop.classList.remove("show"), ms);
}
el.lyrics.addEventListener("mouseover", e => {
  if (!HOVER.matches) return;
  const c = e.target.closest(".ch,.pill"); if (!c || !c.textContent.trim() || c.textContent === "Requinto") return;
  showPop(c);
});
addEventListener("scroll", () => { if (!HOVER.matches) el.pop.classList.remove("show"); }, true);
el.lyrics.addEventListener("mouseout", e => { if (e.target.closest(".ch,.pill")) el.pop.classList.remove("show"); });

// en celular los diagramas empiezan plegados (se ven los nombres) para no tapar la letra
if (MOBILE.matches){ const box = document.querySelector(".chords"); box.classList.add("closed"); $("chTog").setAttribute("aria-expanded", "false"); $("chHint").textContent = "Mostrar diagramas"; }
MOBILE.addEventListener("change", () => { st.mode = MOBILE.matches ? "inline" : "panel"; document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x.dataset.mode === st.mode)); renderAll(); });
document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x.dataset.mode === st.mode));
renderHeader(); renderSecs(); renderAll(); requestAnimationFrame(frame);
