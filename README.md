# Shore Fire Studio — website

Storefront site for Shore Fire Studio: web design and AI mentoring for small businesses across Waterside and Southampton.

**Status:** v0.2 "The living waterline". Static HTML/CSS/JS, no build step. Open `index.html` in a browser.

**Hosting:** Cloudflare Workers (free plan) at shorefirestudio.com. Pushes to `main` deploy automatically. Set-up steps are in [`docs/LAUNCH.md`](docs/LAUNCH.md).

## Structure
- `index.html` — single page: hero, services, packages, work, how it works, local area, FAQ, contact
- `styles.css` — design tokens from the approved Shore Fire design system (Signal palette, Unbounded + Instrument Sans)
- `main.js` — mobile menu, package-to-form preselect, quote form (posts to `/api/quote`, falls back to email app)
- `worker/index.js` — handles `/api/quote`: bot checks (same-site, rate limit, honeypot, speed trap, link filter, optional Turnstile), then emails the enquiry via Cloudflare Email Routing
- `wrangler.jsonc` — Cloudflare config (domains, email binding). `.assetsignore` keeps repo files off the public site
- `_headers` — security headers and cache rules for the static files
- `assets/fonts/` — self-hosted fonts (faster than Google Fonts, no visitor data sent to Google)
- `assets/work/` — Work reel screenshots: `.jpg` originals plus WebP sizes made by `tools/optimise-images.py`
- `analytics.js` — Google Analytics 4 behind a cookie banner (loads only after consent; set the ID in the `ga-id` meta tag)
- `privacy.html` — privacy and cookies notice
- `404.html`, `robots.txt`, `sitemap.xml`, `assets/og.jpg` (link-preview image), `assets/apple-touch-icon.png`
- `docs/` — launch guide and pricing research
- `assets/` — cut-circle S marks (construction drafts) and favicon

## Before launch
- [x] Set package prices (Launch £595, Showcase £1,450, Kickstart £495, Partner £95/mo, care £30/mo). Reasoning in `docs/PRICING.md`
- [x] Hook the quote form to a form service (Cloudflare Worker + Email Routing)
- [ ] Set up `hello@shorefirestudio.com` (Email Routing, step 1 of `docs/LAUNCH.md`)
- [ ] Replace work placeholder with the builder project photos
- [ ] Swap in final vector mark and wordmark artwork when redrawn
- [ ] Add real, graded Solent photography
