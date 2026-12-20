# Wishlist Iasmi

A static site with Iasmi's wishlists (Christmas, birthday, anytime). Iasmi does not edit
files by hand: she asks Claude for a change, Claude edits the data, commits and pushes to
`main`, and GitHub Actions publishes the site in about a minute.

Site: https://iasminasilaschi.github.io/wishlist/

## Language

- Talk to Iasmi in Romanian, short and friendly.
- Everything visible on the site is Romanian (item names, notes, categories, UI text).
- Everything else is English: code, comments, docs, script output, commit messages.

## Workflow

Iasmi wants every request to go **straight live**. This is her explicit preference:
**commit directly to `main` and push**, no feature branches, no pull requests, unless she
asks otherwise.

For every request:

1. Make the change in `site/data/` (and `site/images/` for photos).
2. Set `"updated"` in the changed list to today's date (`YYYY-MM-DD`).
3. Run `node scripts/check.mjs` and fix every error. Never publish with errors.
4. For visual changes (CSS, HTML, JS, a new theme), serve the site locally
   (`python3 -m http.server 8000 --directory site`) and look at it with Playwright on a
   phone and on desktop, in light and dark mode.
5. Commit to `main` with a short English message (e.g. "Add pajamas, size S"), then `git push`.
6. Check the deploy went through (`gh run list --limit 1`, if `gh` is authenticated) and
   tell Iasmi what changed, with a direct link to the item: `<site>/?lista=<list-id>#<item-id>`.

## Layout

```
site/                       everything that gets published
  index.html                page skeleton, the honey-jar mascot and the theme garlands
  assets/css/style.css      styles; each theme's colors are at the top
  assets/js/app.js          loads the data and renders the list
  assets/js/art.js          SVG illustrations for items without a photo
  data/lists.json           which lists exist, their theme, which one opens by default
  data/lists/<id>.json      the items in one list
  images/<item-id>.jpg      item photos
scripts/check.mjs           validates the data (also runs on every deploy)
scripts/image.py            resizes a photo and strips its EXIF data
.github/workflows/deploy.yml  validates the data and publishes to GitHub Pages
```

There is no build step. `site/` is served as is.

## Lists: `site/data/lists.json`

```json
{
  "owner": "Iasmi",
  "default": "craciun-2026",
  "lists": [
    { "id": "craciun-2026", "title": "Crăciun 2026", "theme": "craciun" },
    { "id": "ziua-mea-2027", "title": "Ziua mea", "theme": "aniversare", "intro": "Idei pentru ziua mea." },
    { "id": "craciun-2025", "title": "Crăciun 2025", "theme": "craciun", "archived": true }
  ]
}
```

- `default`: the list shown at the root URL. Switch it when another occasion comes up.
- `theme`: `craciun` (green, snow, fairy lights, Santa hat), `aniversare` (raspberry,
  confetti, bunting, party hat) or `oricand` (honey, honeycomb, plain jar).
- `intro` (optional): one sentence after the title, in the header.
- `archived: true`: hidden from the list menu, but its link still works.
- Other lists open with `?lista=<id>`. The list menu only shows when there are at least
  2 non-archived lists.

A new list = an entry here + a `site/data/lists/<id>.json` file.

## Items: `site/data/lists/<id>.json`

```json
{
  "updated": "2026-12-19",
  "items": [
    {
      "id": "pijamale",
      "name": "Pijamale, orice model",
      "category": "Haine",
      "price": "~100 lei",
      "note": "Mărimea S.",
      "image": "images/pijamale.jpg",
      "art": "pj",
      "link": "https://...",
      "reel": "https://www.instagram.com/reel/...",
      "top": true,
      "options": [{ "name": "Varianta roz", "price": "89 lei", "link": "https://..." }],
      "colors": [{ "name": "Mov", "color": "#8a63c9" }, { "name": "Negru", "color": "#111111", "have": true }],
      "hidden": false,
      "todo": "note for Iasmi, not shown on the site"
    }
  ]
}
```

Required: `id` (lowercase letters, digits, hyphens; unique within the list), `name`, `category`.
Everything else is optional.

- `category`: items are grouped by it, in order of first appearance. Reuse existing
  categories with the exact same spelling; add a new one only when none fits.
- The order of `items` is the order on the site, with one exception: in the "Toate" view, every
  `top` item is shown first, in its own "Top" section, and left out of its category; in a single
  category tab, `top` items come first. "Move it up" means move it in the file.
- `note`: the text for friends. Keep Iasmi's voice; don't rewrite her notes unless asked.
- `image` or `art`: a real photo, or an illustration from `art.js` (`paint`, `brushes`, `bee`,
  `cameo`, `marker`, `pots`, `palette`, `tube`, `pj`, `gym`, `oil`, `book`, `cards`, `airbrush`, `gift`).
  With neither, `gift` is used. New illustrations can go in `art.js` (400×300 SVG, same style).
- `top: true`: the "top" badge, for what she wants most; also puts the item in the "Top" section.
- `options`: variants to choose from (models, shops).
- `colors`: shades. `have: true` = she already has it; listed under "Am deja, deci nu astea".
- `hidden: true`: not shown on the site, kept in the file (ideas she's unsure about).
- `todo`: a note for Iasmi (e.g. "add your size"). Not shown on the site, **but the repo is public**.

When she has received something: delete the item (and its photo in `site/images/`), or set
`hidden: true` if she wants to keep it around.

## Photos

- If Iasmi sends a photo or screenshot: `python3 scripts/image.py <file> <item-id>`.
  It resizes to at most 900 px, strips EXIF (location!) and writes it to `site/images/`.
  If Pillow is missing: `pip install pillow`.
- If she only sends a shop link, try to get the product photo from the page. If that fails,
  use an `art` illustration and tell her she can send a screenshot.
- When you replace an existing photo, save it under a new file name (e.g. `sala-2.jpg`) and
  delete the old one. Browsers and GitHub Pages cache images, so a new photo under the same
  name can keep showing the old one for a while.
- Don't commit large original photos, and ask before adding photos of other people.

## Privacy

The repo and the site are public. Anything in `site/` or in the git history can be read by
anyone. Never put addresses, phone numbers or other personal details in the data, notes or
commit messages. The page has `noindex`, so search engines shouldn't list it, but anyone
with the link can see it.
