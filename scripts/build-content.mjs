// Adună articolele și anunțurile scrise în panoul de administrare (content/*/ *.json)
// în câte un singur fișier citit de site: data/articole.json și data/anunturi.json.
// Utilizare: node scripts/build-content.mjs [folder-ieșire]   (implicit: rădăcina depozitului)
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.argv[2] ? resolve(process.argv[2]) : ROOT;

async function readCollection(name) {
  const dir = join(ROOT, "content", name);
  let files = [];
  try { files = (await readdir(dir)).filter((f) => f.endsWith(".json")); } catch { return []; }
  const items = [];
  for (const f of files) {
    try {
      const data = JSON.parse(await readFile(join(dir, f), "utf8"));
      items.push({ id: f.replace(/\.json$/, ""), ...data });
    } catch (e) {
      console.warn(`Fișier ignorat (JSON invalid): content/${name}/${f}: ${e.message}`);
    }
  }
  return items;
}

// Căile salvate de panou pot începe cu "/"; le facem relative ca să meargă și pe sub-adresă.
const rel = (p) => (typeof p === "string" ? p.replace(/^\/+/, "") : p);

// Textul vine din editor; scoatem orice ar putea rula cod în pagină.
function cleanHtml(html = "") {
  return String(html)
    .replace(/<(script|style|iframe|object|embed|form)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|input|button)[^>]*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["']?)\s*javascript:[^"'>\s]*\2/gi, "$1=\"#\"")
    .replace(/(src)\s*=\s*(["'])\/(?!\/)/gi, "$1=$2");
}

const byDateDesc = (a, b) => String(b.data || "").localeCompare(String(a.data || ""));

const articole = (await readCollection("articole"))
  .filter((a) => a.titlu)
  .map((a) => ({
    id: a.id,
    titlu: a.titlu,
    data: a.data || "",
    rezumat: a.rezumat || "",
    imagine: rel(a.imagine) || "",
    continut: cleanHtml(a.continut),
    galerie: (Array.isArray(a.galerie) ? a.galerie : a.galerie ? [a.galerie] : []).map(rel),
  }))
  .sort(byDateDesc);

const anunturi = (await readCollection("anunturi"))
  .filter((a) => a.titlu)
  .map((a) => ({ id: a.id, titlu: a.titlu, data: a.data || "", text: a.text || "", important: !!a.important }));

await mkdir(join(OUT, "data"), { recursive: true });
await writeFile(join(OUT, "data", "articole.json"), JSON.stringify(articole, null, 2) + "\n");
await writeFile(join(OUT, "data", "anunturi.json"), JSON.stringify(anunturi, null, 2) + "\n");
console.log(`Articole: ${articole.length}, anunțuri: ${anunturi.length}`);
