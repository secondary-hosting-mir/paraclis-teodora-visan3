// Descarcă postările paginii de Facebook și le salvează în data/posts.json.
// Rulează în GitHub Actions (vezi .github/workflows/deploy.yml). Fără dependențe, Node 20+.
//
// Variabile de mediu:
//   FB_PAGE_TOKEN  tokenul de acces al paginii (secret GitHub). Dacă lipsește, scriptul nu face nimic.
//   FB_PAGE_ID     ID-ul paginii (implicit 61573482935109)
//   FB_API_BASE    doar pentru teste (implicit https://graph.facebook.com/v21.0)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_JSON = join(ROOT, "data", "posts.json");
const HEARTBEAT = join(ROOT, "data", "heartbeat.txt");
const IMG_DIR = join(ROOT, "img", "fb");

const TOKEN = process.env.FB_PAGE_TOKEN;
const PAGE_ID = process.env.FB_PAGE_ID || "61573482935109";
const API = process.env.FB_API_BASE || "https://graph.facebook.com/v21.0";
const MAX_POSTS = 30;

// GitHub dezactivează workflow-urile programate după 60 de zile fără activitate în depozit.
// Reîmprospătăm un fișier la maxim 5 zile ca să rămână activ.
async function touchHeartbeat() {
  let last = 0;
  try { last = Date.parse((await readFile(HEARTBEAT, "utf8")).trim()) || 0; } catch {}
  if (Date.now() - last > 5 * 24 * 3600 * 1000) {
    await writeFile(HEARTBEAT, new Date().toISOString() + "\n");
  }
}

async function downloadImage(url, name) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "";
    const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const file = `${name}.${ext}`;
    await writeFile(join(IMG_DIR, file), Buffer.from(await res.arrayBuffer()));
    return `img/fb/${file}`;
  } catch {
    return null;
  }
}

const safe = (id) => id.replace(/[^A-Za-z0-9_-]/g, "_");

async function main() {
  await touchHeartbeat();

  if (!TOKEN) {
    console.log("FB_PAGE_TOKEN nu este setat. Sincronizarea cu Facebook este sărită.");
    return;
  }

  const fields = [
    "id", "message", "created_time", "permalink_url", "full_picture",
    "attachments{media_type,url,title,media,subattachments}",
  ].join(",");
  const url = `${API}/${PAGE_ID}/published_posts?fields=${encodeURIComponent(fields)}&limit=${MAX_POSTS}&access_token=${encodeURIComponent(TOKEN)}`;

  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    // Nu stricăm site-ul: păstrăm posts.json existent și raportăm eroarea.
    console.error("Eroare Facebook API:", JSON.stringify(body.error || body));
    process.exitCode = 1;
    return;
  }

  await mkdir(IMG_DIR, { recursive: true });
  const posts = [];
  for (const p of body.data || []) {
    const text = (p.message || "").trim();
    const att = p.attachments?.data?.[0];
    const sources = [];
    const subs = att?.subattachments?.data;
    if (subs?.length) {
      for (const s of subs.slice(0, 6)) if (s.media?.image?.src) sources.push(s.media.image.src);
    }
    if (!sources.length && p.full_picture) sources.push(p.full_picture);
    if (!sources.length && att?.media?.image?.src) sources.push(att.media.image.src);

    const images = [];
    for (let i = 0; i < sources.length; i++) {
      const local = await downloadImage(sources[i], `${safe(p.id)}_${i}`);
      if (local) images.push(local);
    }
    // Sărim postările fără text și fără imagini (ex. evenimente de sistem).
    if (!text && !images.length) continue;

    posts.push({
      id: p.id,
      date: p.created_time,
      text,
      url: p.permalink_url || null,
      video: att?.media_type === "video",
      images,
    });
  }

  const json = JSON.stringify({ updated: new Date().toISOString(), posts }, null, 2) + "\n";
  // Scriem doar dacă s-au schimbat postările (ignorăm câmpul "updated"), ca să nu facem commit-uri inutile.
  let prev = null;
  try { prev = JSON.parse(await readFile(OUT_JSON, "utf8")); } catch {}
  if (!prev || JSON.stringify(prev.posts) !== JSON.stringify(posts)) {
    await writeFile(OUT_JSON, json);
    console.log(`Salvate ${posts.length} postări.`);
  } else {
    console.log("Nicio schimbare în postări.");
  }
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
