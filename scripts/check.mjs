/* Valida las canciones de src/songs. `npm run build` lo corre antes de compilar.
   Uso:  npm run check              -> todas
         npm run check -- el-karma  -> una, con el detalle de sus secciones */
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL, fileURLToPath} from "node:url";
import {validate} from "../src/lib/catalog.js";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "songs");
const only = process.argv[2] && process.argv[2].replace(/\.js$/, "");
const files = fs.readdirSync(DIR).filter(f => f.endsWith(".js")).sort();
const ids = new Set(); let bad = 0;

for (const f of files){
  let s;
  try { s = (await import(pathToFileURL(path.join(DIR, f)).href)).default; }
  catch (e){ console.log(`✗ ${f}: no se pudo leer: ${e.message}`); bad++; continue; }
  const v = validate(s || {}, f);
  if (s && ids.has(s.id)) v.errors.push(`id repetido "${s.id}"`);
  if (s) ids.add(s.id);
  if (v.errors.length) bad++;
  const flag = v.errors.length ? "✗" : v.warnings.length ? "!" : "✓";
  console.log(`${flag} ${f.padEnd(34)} ${String(v.sections.length).padStart(3)} secc  ${String(v.lines).padStart(3)} renglones  ${String(v.tabs).padStart(3)} sistemas de tab${v.errors.length ? "  " + v.errors.join("; ") : ""}`);
  const mine = only && (only === (s && s.id) || only === f.replace(/\.js$/, ""));
  if (mine) v.sections.forEach(x => console.log(`    [${x.name}]${x.prog ? " " + x.prog.join(" ") : ""}  ${x.parts.filter(p => p.t === "line").length} letra, ${x.parts.filter(p => p.t === "chords").length} acordes, ${x.parts.filter(p => p.t === "tab").length} tab, ${x.parts.filter(p => p.t === "note").length} notas${v.refs.has(x.name) ? "  (citada en la letra)" : ""}`));
  if (!only || mine) v.warnings.slice(0, mine ? 999 : 8).forEach(w => console.log(`    línea ${w.line}: ${w.msg}${w.text ? `  «${w.text}»` : ""}`));
}
console.log(`\n${files.length} canciones, ${bad} con errores.`);
process.exitCode = bad ? 1 : 0;
