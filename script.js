// ================= ANUNȚURI și ARTICOLE =================
// Se scriu din panoul de administrare (Pages CMS) și ajung în data/anunturi.json și data/articole.json.
const luni = ["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
function formatData(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return d && m && y ? `${d} ${luni[m - 1]} ${y}` : "";
}

const list = document.getElementById("news-list");
fetch("data/anunturi.json", { cache: "no-cache" })
  .then(r => (r.ok ? r.json() : []))
  .catch(() => [])
  .then(anunturi => {
    // Banda din capul paginii: anunțul important care urmează, altfel cel mai apropiat anunț viitor.
    const azi = new Date().toISOString().slice(0, 10);
    const viitoare = anunturi.filter(a => a.data && a.data >= azi).sort((a, b) => a.data.localeCompare(b.data));
    const banda = viitoare.find(a => a.important) || viitoare[0];
    const hero = document.getElementById("hero-notice");
    if (banda && hero) {
      const zile = ["Duminică", "Luni", "Marți", "Miercuri", "Joi", "Vineri", "Sâmbătă"];
      const [y, m, d] = banda.data.split("-").map(Number);
      const zi = zile[new Date(y, m - 1, d).getDay()];
      hero.textContent = `✦ ${zi}, `;
      const b = document.createElement("strong");
      b.textContent = formatData(banda.data);
      hero.append(b, ` – ${banda.titlu}`);
      hero.hidden = false;
    }

    // Anunțurile al căror eveniment a trecut de mai mult de o săptămână nu mai sunt afișate.
    const prag = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    const vizibile = anunturi.filter(a => !a.data || a.data >= prag || a.important);
    if (!vizibile.length) {
      list.innerHTML = `<article><h3>Nu sunt anunțuri noi</h3><p>Programul obișnuit al slujbelor este afișat mai jos.</p></article>`;
      return;
    }
    vizibile
      .sort((a, b) => (b.important ? 1 : 0) - (a.important ? 1 : 0) || String(a.data).localeCompare(String(b.data)))
      .forEach(a => {
        const el = document.createElement("article");
        el.className = "reveal visible" + (a.important ? " news--important" : "");
        el.innerHTML = `<time></time><h3></h3><p></p>`;
        el.querySelector("time").dateTime = a.data;
        el.querySelector("time").textContent = formatData(a.data);
        el.querySelector("h3").textContent = a.titlu;
        el.querySelector("p").textContent = a.text;
        list.appendChild(el);
      });
  });

const artBox = document.getElementById("articole-list");
if (artBox) {
  fetch("data/articole.json", { cache: "no-cache" })
    .then(r => (r.ok ? r.json() : []))
    .catch(() => [])
    .then(articole => {
      if (!articole.length) { document.getElementById("articole").hidden = true; return; }
      articole.slice(0, 6).forEach(a => {
        const el = document.createElement("a");
        el.className = "artcard reveal visible";
        // Pe site-ul publicat există pagini statice (bune pentru Google); local se folosește articol.html.
        el.href = location.hostname === "localhost" || location.protocol === "file:"
          ? `articol.html?id=${encodeURIComponent(a.id)}`
          : `articole/${encodeURIComponent(a.id)}.html`;
        if (a.imagine) {
          const img = document.createElement("img");
          img.src = a.imagine; img.alt = ""; img.loading = "lazy";
          el.appendChild(img);
        }
        const body = document.createElement("div");
        body.className = "artcard__body";
        body.innerHTML = `<time></time><h3></h3><p></p><span class="artcard__more">Citește articolul →</span>`;
        body.querySelector("time").textContent = formatData(a.data);
        body.querySelector("h3").textContent = a.titlu;
        const txt = a.rezumat || a.continut.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180) + "…";
        body.querySelector("p").textContent = txt;
        el.appendChild(body);
        artBox.appendChild(el);
      });
    });
}

// ================= POSTĂRI FACEBOOK =================
// Postările sunt descărcate automat din pagina de Facebook în data/posts.json (vezi scripts/fetch-facebook.mjs).
const fbBox = document.getElementById("fb-posts");
const FB_PAGE_URL = "https://www.facebook.com/profile.php?id=61573482935109";
const FB_MAX_CHARS = 420;

function fbEmpty() {
  fbBox.innerHTML = `<article class="fbpost fbpost--empty"><div class="fbpost__body"><h3>Urmăriți-ne pe Facebook</h3><p>Anunțurile, fotografiile și transmisiunile parohiei sunt publicate pe pagina noastră de Facebook.</p></div></article>`;
}

function fbRender(posts) {
  fbBox.textContent = "";
  posts.slice(0, 9).forEach(p => {
    const el = document.createElement("article");
    el.className = "fbpost reveal";
    const link = p.url || FB_PAGE_URL;

    if (p.images && p.images.length) {
      const a = document.createElement("a");
      a.className = "fbpost__img";
      a.href = link; a.target = "_blank"; a.rel = "noopener";
      const img = document.createElement("img");
      img.src = p.images[0]; img.alt = ""; img.loading = "lazy";
      a.appendChild(img);
      if (p.images.length > 1) {
        const n = document.createElement("span");
        n.className = "fbpost__count";
        n.textContent = `+${p.images.length - 1}`;
        a.appendChild(n);
      }
      el.appendChild(a);
    }

    const body = document.createElement("div");
    body.className = "fbpost__body";
    const t = document.createElement("time");
    t.dateTime = p.date;
    const d = new Date(p.date);
    t.textContent = `${d.getDate()} ${luni[d.getMonth()]} ${d.getFullYear()}`;
    body.appendChild(t);

    if (p.text) {
      const txt = document.createElement("p");
      txt.textContent = p.text.length > FB_MAX_CHARS ? p.text.slice(0, FB_MAX_CHARS).replace(/\s+\S*$/, "") + "…" : p.text;
      body.appendChild(txt);
    }
    const more = document.createElement("a");
    more.href = link; more.target = "_blank"; more.rel = "noopener";
    more.className = "fbpost__link";
    more.textContent = p.video ? "Vezi videoclipul pe Facebook →" : "Vezi pe Facebook →";
    body.appendChild(more);

    el.appendChild(body);
    fbBox.appendChild(el);
    el.classList.add("visible");
  });
}

fetch("data/posts.json", { cache: "no-cache" })
  .then(r => (r.ok ? r.json() : Promise.reject()))
  .then(data => (data.posts && data.posts.length ? fbRender(data.posts) : fbEmpty()))
  .catch(fbEmpty);

// ================= MENIU MOBIL =================
const toggle = document.querySelector(".nav__toggle");
const links = document.querySelector(".nav__links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
links.addEventListener("click", e => {
  if (e.target.tagName === "A") links.classList.remove("open");
});

// ================= COPIERE IBAN =================
document.querySelectorAll(".copy").forEach(btn => {
  btn.addEventListener("click", async () => {
    const text = document.getElementById(btn.dataset.copy).textContent.replace(/\s/g, "");
    try { await navigator.clipboard.writeText(text); btn.textContent = "Copiat ✓"; }
    catch { btn.textContent = "Selectați manual"; }
    setTimeout(() => (btn.textContent = "Copiază"), 2000);
  });
});

// ================= LIGHTBOX (galerie + istoric) =================
const lb = document.querySelector(".lightbox");
const lbImg = lb.querySelector("img");
const lbCap = lb.querySelector("figcaption");
let group = [], idx = 0;

function show(i) {
  idx = (i + group.length) % group.length;
  const a = group[idx];
  lbImg.src = a.href;
  lbImg.alt = lbCap.textContent = a.querySelector("img").alt;
}
document.querySelectorAll(".gallery a, .strip a, a.project__img").forEach(a => {
  a.addEventListener("click", e => {
    e.preventDefault();
    group = [...a.parentElement.querySelectorAll("a")];
    show(group.indexOf(a));
    lb.hidden = false;
  });
});
lb.querySelector(".lightbox__prev").addEventListener("click", e => { e.stopPropagation(); show(idx - 1); });
lb.querySelector(".lightbox__next").addEventListener("click", e => { e.stopPropagation(); show(idx + 1); });
lb.addEventListener("click", e => { if (e.target === lb || e.target.classList.contains("lightbox__close")) lb.hidden = true; });
document.addEventListener("keydown", e => {
  if (lb.hidden) return;
  if (e.key === "Escape") lb.hidden = true;
  if (e.key === "ArrowLeft") show(idx - 1);
  if (e.key === "ArrowRight") show(idx + 1);
});

// ================= ANIMAȚII LA DERULARE =================
document.querySelectorAll(".section h2, .card, .timeline__item, .history__item, .gallery a, .donate__card, .project, .news article")
  .forEach(el => el.classList.add("reveal"));
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
}, { threshold: 0.08 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

document.getElementById("year").textContent = new Date().getFullYear();
