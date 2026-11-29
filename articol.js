// Afișează un articol din data/articole.json, după parametrul ?id= din adresă.
const luni = ["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
function formatData(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return d && m && y ? `${d} ${luni[m - 1]} ${y}` : "";
}

const box = document.getElementById("articol");
const id = new URLSearchParams(location.search).get("id");
document.getElementById("year").textContent = new Date().getFullYear();

function notFound() {
  box.innerHTML = `<h1>Articolul nu a fost găsit</h1><p>Este posibil să fi fost mutat sau șters.</p><p><a class="btn" href="index.html#articole">Vezi toate articolele</a></p>`;
}

fetch("data/articole.json", { cache: "no-cache" })
  .then(r => (r.ok ? r.json() : Promise.reject()))
  .then(articole => {
    const a = articole.find(x => x.id === id);
    if (!a) return notFound();
    document.title = `${a.titlu} – Paraclisul Sf. Teodora de la Sihla, Vișan III`;

    box.textContent = "";
    const t = document.createElement("time");
    t.className = "article__date"; t.dateTime = a.data; t.textContent = formatData(a.data);
    const h = document.createElement("h1");
    h.textContent = a.titlu;
    box.append(t, h);

    if (a.imagine) {
      const img = document.createElement("img");
      img.className = "article__cover"; img.src = a.imagine; img.alt = a.titlu;
      box.appendChild(img);
    }

    const body = document.createElement("div");
    body.className = "article__body";
    body.innerHTML = a.continut; // curățat la publicare (scripts/build-content.mjs)
    box.appendChild(body);

    if (a.galerie && a.galerie.length) {
      const g = document.createElement("div");
      g.className = "gallery article__gallery";
      a.galerie.forEach(src => {
        const link = document.createElement("a");
        link.href = src;
        const img = document.createElement("img");
        img.src = src; img.alt = a.titlu; img.loading = "lazy";
        link.appendChild(img);
        g.appendChild(link);
      });
      box.appendChild(g);
      setupLightbox(g);
    }
  })
  .catch(notFound);

function setupLightbox(container) {
  const lb = document.querySelector(".lightbox");
  const lbImg = lb.querySelector("img");
  const lbCap = lb.querySelector("figcaption");
  const group = [...container.querySelectorAll("a")];
  let idx = 0;
  const show = i => {
    idx = (i + group.length) % group.length;
    lbImg.src = group[idx].href;
    lbImg.alt = lbCap.textContent = group[idx].querySelector("img").alt;
  };
  group.forEach((a, i) => a.addEventListener("click", e => { e.preventDefault(); show(i); lb.hidden = false; }));
  lb.querySelector(".lightbox__prev").addEventListener("click", e => { e.stopPropagation(); show(idx - 1); });
  lb.querySelector(".lightbox__next").addEventListener("click", e => { e.stopPropagation(); show(idx + 1); });
  lb.addEventListener("click", e => { if (e.target === lb || e.target.classList.contains("lightbox__close")) lb.hidden = true; });
  document.addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "Escape") lb.hidden = true;
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  });
}
