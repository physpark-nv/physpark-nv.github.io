# PhySpark project page

Source of <https://physpark-nv.github.io>, the project page of

**PhySpark: Physics-Aligned Post-Training for Video World Models**
Deming Li, Shuang Wu, Yuke Zhu, Yilun Du, Hongyuan Yuan · [arXiv:2612.08573](https://arxiv.org/abs/2612.08573)

The site is static: one page, no build step on GitHub (`.nojekyll`).

```
index.html                the page (equations are pre-rendered KaTeX markup)
sitemap.xml, robots.txt   for search engines
google<id>.html          Google Search Console verification file; keep it at the root
static/css/style.css      styles; the colour and font tokens are at the top
static/css/katex.min.css  KaTeX styles, with its fonts in static/css/fonts
static/js/main.js         video groups, tabs, the teaser and method builds, chart reveals
static/fonts              Geist and Geist Mono (variable, Latin)
static/img                method figure stages, frames of the overview figure, link preview, icon
static/videos             one H.264 clip and one poster per tile
```

Preview locally with `python3 -m http.server` in this folder, then open <http://localhost:8000>.

## Videos

The tiles of one example are separate files of equal length (`<example>_<tile>.mp4`, with a poster of the same name).
The page starts the tiles of an example together, plays them only while they are on screen, and keeps them in step.
A replacement clip must have the same length and frame rate as the other tiles of its example.

## Third-party files

- KaTeX (MIT), `static/css/KaTeX-LICENSE.txt`
- Geist and Geist Mono (SIL Open Font License 1.1), `static/fonts/Geist-LICENSE.txt`, `static/fonts/Geist-Mono-LICENSE.txt`
