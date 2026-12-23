# How to Be Happy

An interactive, research-based model of life satisfaction by **Rhys Bentham** (Economics, Yale University).

**Live site:** https://rbentham05.github.io/how-to-be-happy/

Set your work, money, relationships and health, weight each by how much it matters to you, and see your modelled life satisfaction on a 0–10 scale. Test what-if scenarios, compare careers side by side, and add up a whole career path with a discount factor.

The score is an illustrative, research-informed estimate. It is not a psychological assessment or a prediction of anyone's happiness.

## How it works

```
U_t      = 7.16 + Floor_t + Σ_i w_i · x_i,t
Floor_t  = job + partner + money worries + mental health + physical health
Lifetime = Σ_t β^t U_t ÷ Σ_t β^t
```

- **7.16** is mean life satisfaction in the German Socio-Economic Panel, calculated from Clark et al. (2008), Table 1. Its SD, **1.81**, converts results reported in standard deviations into points.
- **x** is each study's estimate for your answer, in points. **w** is your 0–10 weight ÷ 5 (5 = the average person).
- Every parameter, its source, table/page and conversion is listed on the site's **Method** page and in `js/data.js`.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page |
| `css/styles.css` | Styles |
| `js/model.js` | The model: pure functions, no dependencies |
| `js/data.js` | Sources, parameter documentation, career presets |
| `js/charts.js` | Small SVG charts |
| `js/app.js` | Interface |
| `fonts/` | Self-hosted Newsreader and IBM Plex (SIL Open Font License) |
| `tests/` | Tests (see below) |

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Tests

```bash
node tests/model.test.mjs                                   # recomputes every constant from the studies' printed numbers
node tests/equivalence.mjs tests/fixtures/previous-site.html  # new model = previous version of the site, 20,000 random cases
python3 tests/e2e.py http://localhost:8000/                 # moves every control (needs Playwright + Chrome)
```

## Privacy

Everything runs in the browser. Nothing is sent anywhere; answers are saved only in the visitor's own browser (localStorage) and can be cleared from the Method page.

## Deploy

The site is static. GitHub Pages serves it from the `main` branch root (Settings → Pages → Deploy from a branch → `main` / root).

© 2026 Rhys Bentham. All rights reserved unless a license is added.
