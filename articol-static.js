// Galeria (lightbox) pe paginile statice de articol din /articole/.
const g = document.querySelector(".article__gallery");
if (g) {
  const lb = document.querySelector(".lightbox");
  const lbImg = lb.querySelector("img");
  const lbCap = lb.querySelector("figcaption");
  const group = [...g.querySelectorAll("a")];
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
