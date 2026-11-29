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

// ---------- SEO: doar la publicare (când se dă un folder de ieșire) ----------
if (process.argv[2]) {
  const SITE = "https://sfteodoravisan.ro";
  const azi = new Date().toISOString().slice(0, 10);
  const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const plain = (html = "") => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const luni = ["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
  const fmt = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return d && m && y ? `${d} ${luni[m - 1]} ${y}` : ""; };
  const abs = (p) => (p ? `${SITE}/${rel(p)}` : `${SITE}/img/istoric/g10.jpg`);

  // 1) O pagină HTML statică pentru fiecare articol (Google le indexează mai sigur decât conținutul încărcat prin script).
  await mkdir(join(OUT, "articole"), { recursive: true });
  for (const a of articole) {
    const desc = (a.rezumat || plain(a.continut)).slice(0, 160);
    const url = `${SITE}/articole/${a.id}.html`;
    const body = a.continut.replace(/(src|href)=(["'])(?!https?:|\/\/|#|mailto:|tel:)/gi, "$1=$2../");
    const ld = {
      "@context": "https://schema.org", "@type": "Article", headline: a.titlu, datePublished: a.data || undefined,
      image: [abs(a.imagine)], description: desc, mainEntityOfPage: url,
      author: { "@type": "Organization", name: "Parohia „Sfânta Cuvioasă Teodora de la Sihla” Vișan III", url: SITE + "/" },
      publisher: { "@id": `${SITE}/#parohie` },
    };
    const gal = a.galerie.length
      ? `<div class="gallery article__gallery">${a.galerie.map((g) => `<a href="../${esc(g)}"><img src="../${esc(g)}" alt="${esc(a.titlu)}" loading="lazy"></a>`).join("")}</div>`
      : "";
    const html = `<!DOCTYPE html>
<html lang="ro">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(a.titlu)} – Paraclisul Sf. Teodora de la Sihla, Vișan III, Iași</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="ro_RO">
  <meta property="og:title" content="${esc(a.titlu)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${abs(a.imagine)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../styles.css">
  <link rel="icon" type="image/svg+xml" href="../img/cruce-moldoveneasca.svg">
</head>
<body>
<header class="nav" id="top">
  <div class="wrap nav__inner">
    <a href="../index.html" class="brand">
      <img class="brand__cross" src="../img/cruce-moldoveneasca.svg" alt="" aria-hidden="true">
      <span>Sf. Teodora de la Sihla<small>Paraclisul Vișan III · Bârnova</small></span>
    </a>
    <nav class="nav__links nav__links--static"><a href="../index.html#articole">← Toate articolele</a></nav>
  </div>
</header>
<main class="section article-page">
  <article class="wrap article">
    <time class="article__date" datetime="${esc(a.data)}">${fmt(a.data)}</time>
    <h1>${esc(a.titlu)}</h1>
    ${a.imagine ? `<img class="article__cover" src="../${esc(a.imagine)}" alt="${esc(a.titlu)}">` : ""}
    <div class="article__body">${body}</div>
    ${gal}
  </article>
</main>
<footer class="footer">
  <div class="wrap">
    <p>Parohia „Sfânta Cuvioasă Teodora de la Sihla” Vișan III · Str. Regina Maria nr. 107A, Vișan, Bârnova, jud. Iași</p>
    <p class="footer__small"><a href="../index.html">Pagina principală</a> · <a href="https://www.facebook.com/profile.php?id=61573482935109" target="_blank" rel="noopener">Facebook</a></p>
  </div>
</footer>
<div class="lightbox" hidden>
  <button class="lightbox__close" aria-label="Închide">×</button>
  <button class="lightbox__nav lightbox__prev" aria-label="Anterioara">‹</button>
  <figure><img alt=""><figcaption></figcaption></figure>
  <button class="lightbox__nav lightbox__next" aria-label="Următoarea">›</button>
</div>
<script src="../articol-static.js"></script>
</body>
</html>
`;
    await writeFile(join(OUT, "articole", `${a.id}.html`), html);
  }

  // 2) Evenimentele viitoare (din anunțuri) în datele structurate ale paginii principale.
  const idx = join(OUT, "index.html");
  let page = await readFile(idx, "utf8");
  page = page.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (m, open, json, close) => {
    const data = JSON.parse(json);
    data.event = anunturi.filter((a) => a.data && a.data >= azi).map((a) => ({
      "@type": "Event", name: a.titlu, startDate: a.data, description: a.text || a.titlu,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@id": `${SITE}/#parohie` }, organizer: { "@id": `${SITE}/#parohie` },
      image: `${SITE}/img/istoric/acum1.jpg`,
    }));
    return open + "\n" + JSON.stringify(data, null, 2) + "\n" + close;
  });
  await writeFile(idx, page);

  // 3) sitemap.xml și robots.txt
  const urls = [
    { loc: `${SITE}/`, lastmod: azi, prio: "1.0" },
    { loc: `${SITE}/formular-230.html`, prio: "0.5" },
    ...articole.map((a) => ({ loc: `${SITE}/articole/${a.id}.html`, lastmod: a.data, prio: "0.7" })),
  ];
  await writeFile(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}<priority>${u.prio}</priority></url>`).join("\n")}
</urlset>
`);
  await writeFile(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  console.log(`SEO: ${articole.length} pagini de articol, sitemap cu ${urls.length} adrese.`);
}
