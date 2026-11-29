// ================= ANUNȚURI =================
// Pentru a adăuga un anunț nou, copiați un bloc { ... } și modificați data, titlul și textul.
// Anunțurile se afișează automat în ordinea datei.
const ANUNTURI = [
  {
    data: "2027-01-10",
    titlu: "Sfințirea paraclisului",
    text: "Duminică, 10 ianuarie 2027, va avea loc slujba de sfințire a paraclisului „Sfânta Cuvioasă Teodora de la Sihla”, urmată de Sfânta Liturghie. Sunt așteptați toți credincioșii, ctitorii și binefăcătorii care au ajutat la ridicarea locașului.",
    important: true
  },
  {
    data: "2026-12-06",
    titlu: "Sfântul Ierarh Nicolae",
    text: "Sfânta Liturghie în ziua prăznuirii. Ora va fi anunțată de părintele paroh."
  },
  {
    data: "2026-12-25",
    titlu: "Nașterea Domnului",
    text: "Programul slujbelor din perioada sărbătorilor va fi afișat la pangar și pe această pagină."
  },
  {
    data: "2027-08-07",
    titlu: "Hramul paraclisului",
    text: "Prăznuirea Sfintei Cuvioase Teodora de la Sihla, ocrotitoarea parohiei noastre."
  }
];

const luni = ["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
function formatData(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${luni[m - 1]} ${y}`;
}

const list = document.getElementById("news-list");
ANUNTURI.slice()
  .sort((a, b) => (b.important ? 1 : 0) - (a.important ? 1 : 0) || a.data.localeCompare(b.data))
  .forEach(a => {
    const el = document.createElement("article");
    if (a.important) el.className = "news--important";
    el.innerHTML = `<time datetime="${a.data}">${formatData(a.data)}</time><h3></h3><p></p>`;
    el.querySelector("h3").textContent = a.titlu;
    el.querySelector("p").textContent = a.text;
    list.appendChild(el);
  });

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
