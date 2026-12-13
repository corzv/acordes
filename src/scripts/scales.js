/* Página de una tonalidad: escala, diapasón, acordes, diatónica para requinto, patrones y canciones.
   Datos iniciales en #scale-data (src/pages/scales/[key].astro). */
import * as T from "../lib/theory.js";
import {transpose} from "../lib/sheet.js";
import {voicings, svgChord} from "../lib/chords.js";
import {drawNeck} from "../lib/fretboard.js";
import {hideTip} from "./tip.js";

const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
const DATA = JSON.parse(document.getElementById("scale-data").textContent);
const BASE = DATA.base, SONGS = DATA.songs;
const $ = id => document.getElementById(id);
const esc = x => String(x).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch(e){ return null; } };

const qs = new URLSearchParams(location.search);
const st = {
  key: T.keyIndex(DATA.key),
  scale: T.scaleById(qs.get("scale") || store("acordes-escala") || "major").id,
  tuning: T.TUNINGS.find(t => t.id === store("acordes-afinacion")) || T.TUNINGS[0],
  label: store("acordes-etiqueta") || "notes",           // notes | degrees | es
  sevenths: false,
  pair: "12",                                             // dobles cuerdas: 12, 23, 13
};
const tonic = () => T.KEYS[st.key].name;
const scale = () => T.scaleById(st.scale);
const text = n => st.label === "degrees" ? n.deg : st.label === "es" ? T.toEs(n.name) : n.name;
const shift = () => st.tuning.off[1];                     // corrimiento de las cuerdas (para nombrar formas)

/* ---------- controles ---------- */
function renderControls(){
  $("scaleTabs").innerHTML = T.SCALES.map(s => `<button class="chip" data-scale="${s.id}" aria-pressed="${s.id === st.scale}">${s.short}</button>`).join("");
  $("tuningVal").textContent = st.tuning.name.split(" (")[0];
  $("tuningMenu").innerHTML = T.TUNINGS.map(t => { const [a, b] = t.name.split(" ("); return `<button role="option" data-tuning="${t.id}" aria-selected="${t === st.tuning}">${esc(a)}${b ? `<small>${esc(b.replace(")", ""))}</small>` : ""}${CHECK}</button>`; }).join("");
  document.querySelectorAll("[data-label]").forEach(b => b.classList.toggle("on", b.dataset.label === st.label));
}
function renderHeader(){
  const k = tonic(), sc = scale(), notes = T.scaleNotes(k, sc);
  const title = `${k} ${sc.name.toLowerCase()}`;
  $("scTitle").textContent = `Escala de ${k} ${sc.short === "Mayor" ? "mayor" : sc.name.toLowerCase()}`;
  $("scMeta").innerHTML = `<span><b>${T.toEs(k)}</b> ${sc.name.toLowerCase()}</span><span class="nl">${notes.map(n => `<span>${esc(n.name)}</span>`).join("")}</span>`
    + (st.tuning.id !== "std" ? `<span>Afinación <b>${esc(st.tuning.name.split(" (")[0])}</b></span>` : "");
  $("tVal").textContent = k;
  document.title = `Escala de ${title}`;
  const url = `${BASE}scales/${T.KEYS[st.key].slug}/${st.scale !== "major" ? `?scale=${st.scale}` : ""}`;
  if (location.pathname + location.search !== url) history.replaceState(null, "", url);
}

/* ---------- secciones ---------- */
function renderNotes(){
  const notes = T.scaleNotes(tonic(), scale());
  $("notes").innerHTML = notes.map(n => `<div class="nt${n.root ? " root" : ""}"><b>${esc(n.name)}</b><span>${esc(T.toEs(n.name))}</span><small>${esc(n.deg)}</small></div>`).join("");
}
function renderNeck(){
  const dots = T.neck(tonic(), scale(), st.tuning, 15).map(d => ({...d, text: esc(text(d)), blue: scale().id === "blues" && d.step === 6}));
  $("neck").innerHTML = drawNeck({from: 0, to: 15, dots, fretW: 50, title: "Escala en todo el diapasón"});
}
function renderChords(){
  const ch = T.diatonicChords(tonic(), scale(), st.sevenths), box = $("chordsBox");
  box.hidden = !ch.length;
  if (!ch.length) return;
  const fn = T.FUNC[scale().parent] || [], sh = shift();
  $("chords").innerHTML = ch.map((c, i) => {
    const shape = sh ? transpose(c.name, -sh) : c.name, v = voicings(shape)[0];
    return `<div class="crd"><div class="crd-h"><span class="rn">${esc(c.roman)}</span><b>${esc(c.name)}</b></div>
      <small>${esc(c.label)}</small>${fn[i] ? `<small class="fn">${fn[i]}</small>` : ""}${svgChord(v)}${sh ? `<small class="shape">Forma de ${esc(shape)}</small>` : ""}</div>`;
  }).join("");
  document.querySelectorAll("[data-sev]").forEach(b => b.classList.toggle("on", (b.dataset.sev === "1") === st.sevenths));
}
const PAIRS = {"12": {pair: [4, 5], iv: 2, name: "Terceras en 1ª y 2ª cuerda"},
               "23": {pair: [3, 4], iv: 2, name: "Terceras en 2ª y 3ª cuerda"},
               "13": {pair: [3, 5], iv: 5, name: "Sextas en 1ª y 3ª cuerda"}};
function renderDiatonic(){
  const box = $("diaBox"), seven = scale().steps.length === 7;
  box.hidden = !seven;
  if (!seven) return;
  const P = PAIRS[st.pair], stops = T.doubleStops(tonic(), scale(), st.tuning, P.pair, P.iv, 17);
  const dots = stops.flatMap(p => [
    {...p.low, text: esc(text(p.low)), pair: p.high},
    {...p.high, text: esc(text(p.high))},
  ]);
  const strings = []; for (let s = P.pair[0]; s <= P.pair[1]; s++) strings.push(s);   // las dos cuerdas y las de en medio
  $("dia").innerHTML = drawNeck({from: 0, to: 17, strings, dots, fretW: 44, gap: 30, title: P.name});
  const tab = T.doubleStopsTab(stops, P.pair);
  $("diaTab").innerHTML = `<div class="sys"><div class="lab">${tab.map(l => l[0].toUpperCase()).join("\n")}</div><pre>${esc(tab.map(l => l.slice(2)).join("\n"))}</pre></div>`;
  document.querySelectorAll("[data-pair]").forEach(b => b.classList.toggle("on", b.dataset.pair === st.pair));
}
function renderPatterns(){
  const ps = T.patterns(tonic(), scale(), st.tuning), seven = scale().steps.length === 7;
  $("patNote").textContent = seven ? "3 notas por cuerda, un patrón por cada grado." : "2 notas por cuerda; las 5 cajas se enciman y cubren todo el mástil.";
  $("patterns").innerHTML = ps.map(p => {
    const lo = Math.max(0, p.from - (p.from > 0 ? 1 : 0)), hi = Math.max(p.to, lo + 4);
    const dots = p.dots.map(d => ({...d, text: esc(text(d))}));
    return `<figure class="pat"><figcaption><b>Patrón ${p.n}</b><span>trastes ${p.from}–${p.to}</span></figcaption>${drawNeck({from: lo, to: hi, dots, fretW: 40, gap: 24, r: 10.5, title: `Patrón ${p.n}`})}</figure>`;
  }).join("");
}
function renderSongs(){
  const pc = T.pcOf(tonic()), minor = scale().parent === "menor";
  const list = SONGS.filter(s => T.pcOf(s.key) === pc).sort((a, b) => (/m$/.test(b.key) === minor) - (/m$/.test(a.key) === minor) || a.title.localeCompare(b.title, "es"));
  $("songs").innerHTML = list.length ? list.map(s => `<a class="song" href="${BASE}songs/${s.id}/"><span class="t"><b>${esc(s.title)}</b><span class="a">${esc(s.artist)}${s.version ? `<em class="ver">${esc(s.version)}</em>` : ""}</span></span><span class="key">${esc(s.key)}${s.capo ? `<small>capo ${s.capo}</small>` : ""}</span></a>`).join("")
    : `<p class="empty">Todavía no hay canciones en ${esc(tonic())}.</p>`;
  $("songsCount").textContent = list.length || "";
}
function render(){
  renderControls(); renderHeader(); renderNotes(); renderNeck(); renderChords(); renderDiatonic(); renderPatterns(); renderSongs();
}

/* ---------- eventos ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.scale){ st.scale = b.dataset.scale; store("acordes-escala", st.scale); render(); }
  else if (b.dataset.label){ st.label = b.dataset.label; store("acordes-etiqueta", st.label); render(); }
  else if (b.dataset.sev){ st.sevenths = b.dataset.sev === "1"; renderChords(); }
  else if (b.dataset.pair){ st.pair = b.dataset.pair; renderDiatonic(); }
  else if (b.id === "tUp" || b.id === "tDown"){ st.key = (st.key + (b.id === "tUp" ? 1 : 11)) % 12; render(); }
});
/* menú de afinación propio (sin el select del navegador) */
const tBtn = $("tuningBtn"), tMenu = $("tuningMenu");
const tOpen = open => {
  tMenu.classList.toggle("open", open); tBtn.setAttribute("aria-expanded", open); hideTip();
  if (open) (tMenu.querySelector('[aria-selected="true"]') || tMenu.querySelector("button")).focus();
};
tBtn.onclick = e => { e.stopPropagation(); tOpen(!tMenu.classList.contains("open")); };
tMenu.onclick = e => {
  const b = e.target.closest("[data-tuning]"); if (!b) return; e.stopPropagation();
  st.tuning = T.TUNINGS.find(t => t.id === b.dataset.tuning); store("acordes-afinacion", st.tuning.id);
  tOpen(false); render(); tBtn.focus();
};
tMenu.onkeydown = e => {
  const o = [...tMenu.querySelectorAll("button")], i = o.indexOf(document.activeElement);
  if (e.key === "ArrowDown"){ e.preventDefault(); o[Math.min(o.length - 1, i + 1)].focus(); }
  if (e.key === "ArrowUp"){ e.preventDefault(); o[Math.max(0, i - 1)].focus(); }
  if (e.key === "Escape" || e.key === "Tab"){ tOpen(false); if (e.key === "Escape") tBtn.focus(); }
};
document.addEventListener("click", e => { if (!e.target.closest(".dd")) tOpen(false); });
$("themeBtn").onclick = () => {
  const r = document.documentElement, d = r.dataset.theme !== "dark";
  r.classList.add("swap"); r.dataset.theme = d ? "dark" : "light"; void r.offsetHeight;
  requestAnimationFrame(() => requestAnimationFrame(() => r.classList.remove("swap")));
  store("acordes-theme", d ? "dark" : "light");
};
render();
