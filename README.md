# Versalo – landing page

Landing page for **Versalo** (fictional), a tool that translates Shopify stores into 30 languages in one click.

**Live:** https://versalo-landing-gamma.vercel.app/

## Stack

- [Astro](https://astro.build) – static output, zero framework JS shipped
- Plain CSS (scoped per component, inlined into the HTML via `build.inlineStylesheets: 'always'`)
- Geist variable font, self-hosted (one 30 KB woff2, preloaded, `font-display: swap`)
- One small inline script for the signup form
- Hosted on Vercel

```
src/
  layouts/Base.astro          <head>: title, description, canonical, Open Graph, dataLayer init
  pages/index.astro           page: hero, social proof, features bento, how it works, comparison, reviews, pricing + form, FAQ, final CTA
  components/HeroMockup.astro hero visual: app in store admin + storefront card cycling DE/FR/JA (HTML/CSS only)
  components/Benefit.astro    benefit card with a small product visual
  components/PricingCard.astro
  components/SignupForm.astro form markup + validation + dataLayer push
public/
  og-image.png                1200×630 Open Graph image
  favicon.svg
tests/check.mjs               end-to-end checks (Playwright + local Chrome)
```

## Requirements → implementation

| Requirement | Where / how |
|---|---|
| Headline "Sell in 30 languages by Friday" | `<h1>` in `index.astro` |
| 3 benefit blocks | `<Benefit>` ×3 in `#benefits` |
| Pricing card Starter $19/month | `<PricingCard>` |
| Name + email form, error next to field, success without reload | `SignupForm.astro` – `novalidate`, custom validation, `preventDefault()`, errors in `<span>` linked via `aria-describedby` |
| `window.dataLayer.push({event: "generate_lead", plan: "starter"})` on success | `SignupForm.astro`, pushed once (guard against double submit) |
| Title, meta description, OG title/description/image, canonical | `Base.astro`, absolute URLs built from `site` in `astro.config.mjs` |
| No horizontal scroll at 390 px | fluid grid with `minmax(min(…, 100%), 1fr)`, `overflow-wrap`, `box-sizing` |
| Mobile PageSpeed ≥ 90 | no raster images (all visuals are HTML/CSS/inline SVG), one preloaded font file, CSS inlined, no framework JS, animations use transform/visibility only (CLS = 0) |

### Note on the form script

The form script uses `<script is:inline>` on purpose. With a normal Astro `<script>` the code is bundled and
minified by Vite, which rewrote the call to `` window.dataLayer.push({event:`generate_lead`,plan:`starter`}) ``.
That is equivalent JavaScript, but the spec asks for the exact call, so the script is kept byte-for-byte.

## Run locally

```bash
npm install
npm run dev            # http://localhost:4321
npm run build && npm run preview
```

## Tests

```bash
npm run preview &                                  # or point at the live URL
npm test                                           # http://localhost:4321/
node tests/check.mjs https://versalo-landing-gamma.vercel.app/
```

The script opens the page at 390 px (mobile emulation) in local Chrome and checks: headline, 3 benefits, pricing,
all meta tags (absolute https URLs, OG image reachable), no horizontal overflow, empty / whitespace / several
invalid emails show the right error and push nothing, valid submit shows success without reload and pushes exactly
one `{event: "generate_lead", plan: "starter"}`, a second submit does not duplicate it, and the exact `push()` call
is present in the page source.

Lighthouse (mobile): Performance 100 · Accessibility 100 · Best Practices 100 · SEO 100.
