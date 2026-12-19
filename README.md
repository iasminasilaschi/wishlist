# Wishlist Iasmi 🍯

Iasmi's wishlists: Christmas, birthday and "anytime", with photos, prices, links and a theme
for each occasion. The site itself is in Romanian.

## Updating

Iasmi tells Claude Code what to change, for example:

- "Adaugă pe lista de Crăciun pijamalele astea, mărimea S" + a photo
- "Am primit cartea, scoate-o"
- "Fă o listă nouă pentru ziua mea și pune-o ca principală"

Claude edits the data, validates it and pushes to `main`. GitHub Actions publishes the site in
about a minute. The full instructions for Claude are in [`CLAUDE.md`](CLAUDE.md).

## Running locally

```sh
node scripts/check.mjs                            # validate the data
python3 -m http.server 8000 --directory site      # open http://localhost:8000
```

## Deploying

On every push to `main`, `.github/workflows/deploy.yml` validates the data and publishes the
`site/` folder to GitHub Pages. If the data has an error, nothing is published and the
previous version stays online.
