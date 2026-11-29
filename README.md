# Site parohie, Paraclisul Sf. Teodora de la Sihla, Vișan III

Site static publicat pe GitHub Pages. Postările de pe Facebook se sincronizează automat (în fiecare oră) în `data/posts.json`.

## Cum se activează sincronizarea cu Facebook
Cineva cu rol de administrator pe pagina de Facebook trebuie să genereze un token de pagină (permisiuni `pages_show_list` și `pages_read_engagement`), apoi:

```
gh secret set FB_PAGE_TOKEN
```

Până atunci, secțiunea „Ultimele postări” afișează un buton către pagina de Facebook. Pentru a rula manual: fila Actions, apoi „Sincronizare Facebook și publicare site”, apoi Run workflow.

## Structură
- `index.html`, `styles.css`, `script.js`: site-ul
- `scripts/fetch-facebook.mjs`: descarcă postările (Graph API)
- `.github/workflows/deploy.yml`: rulează orar sincronizarea și publică site-ul
