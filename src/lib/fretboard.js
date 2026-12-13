/* Dibuja un tramo del diapasón en SVG: cuerdas horizontales (1ª arriba, como en la tablatura),
   trastes verticales, marcas de posición y notas como círculos con su etiqueta. */
const MARKS = [3, 5, 7, 9, 15, 17, 19, 21];

/* o: {from, to, strings:[índices 0=6ª … 5=1ª a dibujar], dots:[{s,f,text,root,blue,pair}],
       fretW, gap, numbers:true, title} */
export function drawNeck(o){
  const strings = o.strings || [0, 1, 2, 3, 4, 5];
  const lo = o.from, hi = o.to, cols = hi - lo + 1;
  const w = o.fretW || 46, gap = o.gap || 26, r = o.r || 11;
  const padL = lo === 0 ? 6 : 22, padT = o.numbers === false ? 14 : 30, padB = 18;
  const W = padL + cols * w + 10, H = padT + (strings.length - 1) * gap + padB;
  const x = c => padL + c * w;                       // borde izquierdo de la columna c
  const cx = f => x(f - lo) + w / 2;                 // centro del traste f
  const row = s => strings.length - 1 - strings.indexOf(s);   // la 1ª cuerda queda arriba
  const cy = s => padT + row(s) * gap;
  let g = `<svg class="neck" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${o.title || "Diapasón"}">`;
  // marcas de posición
  for (let f = Math.max(1, lo); f <= hi; f++){
    const mid = padT + (strings.length - 1) * gap / 2;
    if (MARKS.includes(f)) g += `<circle cx="${cx(f)}" cy="${mid}" r="4" class="nk-mark"/>`;
    if (f === 12) g += `<circle cx="${cx(f)}" cy="${mid - gap * .9}" r="4" class="nk-mark"/><circle cx="${cx(f)}" cy="${mid + gap * .9}" r="4" class="nk-mark"/>`;
  }
  // trastes
  for (let c = lo === 0 ? 1 : 0; c <= cols; c++){
    const nut = lo === 0 && c === 1;
    g += `<line x1="${x(c)}" x2="${x(c)}" y1="${padT - 6}" y2="${padT + (strings.length - 1) * gap + 6}" class="${nut ? "nk-nut" : "nk-fret"}"/>`;
  }
  // números de traste
  if (o.numbers !== false) for (let f = Math.max(lo, 1); f <= hi; f++) g += `<text x="${cx(f)}" y="${padT - 14}" class="nk-num">${f}</text>`;
  // cuerdas (las graves más gruesas)
  strings.forEach(s => g += `<line x1="${lo === 0 ? x(1) : x(0)}" x2="${x(cols)}" y1="${cy(s)}" y2="${cy(s)}" class="nk-str" stroke-width="${(1 + (5 - s) * .28).toFixed(2)}"/>`);
  // líneas que unen las dobles cuerdas
  (o.dots || []).forEach(d => { if (d.pair) g += `<line x1="${cx(d.f)}" y1="${cy(d.s)}" x2="${cx(d.pair.f)}" y2="${cy(d.pair.s)}" class="nk-pair"/>`; });
  // notas
  (o.dots || []).forEach(d => {
    if (d.f < lo || d.f > hi || !strings.includes(d.s)) return;
    const cls = d.root ? "nk-dot root" : d.blue ? "nk-dot blue" : "nk-dot";
    const t = String(d.text ?? ""), fs = t.length > 3 ? 8.5 : t.length > 2 ? 9.5 : 11;
    g += `<g class="${cls}"${d.key != null ? ` data-k="${d.key}"` : ""}><circle cx="${cx(d.f)}" cy="${cy(d.s)}" r="${r}"/><text x="${cx(d.f)}" y="${cy(d.s) + fs * .36}" font-size="${fs}">${t}</text></g>`;
  });
  return g + `</svg>`;
}
