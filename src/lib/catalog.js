/* Resumen y validación de una canción. Lo usan las páginas (al compilar) y scripts/check.mjs. */
import {parseSheet, parseLine, isChord} from "./sheet.js";

// datos que la biblioteca necesita para listar, filtrar y buscar (incluye letra y acordes)
export function summarize(s){
  const r = parseSheet(s.sheet || "");
  return {
    id: s.id, title: s.title, artist: s.artist, key: s.key, capo: s.capo || 0, version: s.version || "",
    tab: r.sections.some(x => !r.refs.has(x.name) && x.parts.some(p => p.t === "tab")),
    adornos: r.refs.size, audio: !!s.audio,
    chords: [...new Set(r.sections.flatMap(x => (x.prog || []).concat(x.parts.flatMap(p => (p.src || "").match(/\[[^\]]+\]/g) || []).map(c => c.slice(1, -1)))))],
    lyrics: r.sections.flatMap(x => x.parts.filter(p => p.t === "line").map(p => parseLine(p.src).text.replace(/\s+/g, " ").trim())).filter(Boolean).join("\n"),
  };
}

export const sortSongs = list => list.sort((a, b) => a.title.localeCompare(b.title, "es") || (a.version || "").localeCompare(b.version || "", "es"));

// errores (impiden publicar) y advertencias (conviene revisar) de una canción
export function validate(s, file){
  const errors = [], r = s.sheet ? parseSheet(s.sheet) : {sections: [], refs: new Set(), warnings: []};
  for (const k of ["id", "title", "artist", "key", "sheet"]) if (!s[k]) errors.push(`falta "${k}"`);
  if (file && s.id && s.id + ".js" !== file) errors.push(`el id "${s.id}" no coincide con el archivo`);
  if (s.id && !/^[a-z0-9-]+$/.test(s.id)) errors.push(`el id "${s.id}" solo puede llevar minúsculas, números y guiones`);
  if (s.key && !isChord(s.key)) errors.push(`tono raro "${s.key}"`);
  const tabs = r.sections.reduce((a, x) => a + x.parts.filter(p => p.t === "tab").length, 0);
  const lines = r.sections.reduce((a, x) => a + x.parts.filter(p => p.t === "line").length, 0);
  r.sections.forEach(x => x.parts.forEach(p => {
    if (p.t !== "tab") return;
    const w = p.lines.map(l => l.length), d = Math.max(...w) - Math.min(...w);
    if (d > 3) r.warnings.push({line: x.line, msg: `[${x.name}] tab con renglones de largo distinto (${Math.min(...w)}–${Math.max(...w)})`, text: p.lines[0].slice(0, 40)});
  }));
  if (!lines && !tabs) errors.push("no tiene letra ni tabs");
  return {errors, warnings: r.warnings, sections: r.sections, refs: r.refs, lines, tabs};
}
