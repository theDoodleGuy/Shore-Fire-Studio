# Launch guide: shorefirestudio.com on Cloudflare

Everything here is on Cloudflare's free plan. Total running cost: £0/month (you already pay for the domain).

**How it works:** the site is hosted as a Cloudflare Worker with static assets. Cloudflare serves the HTML/CSS/JS straight from this repo. Only the quote form runs code (`worker/index.js`): it emails each enquiry to your inbox via Cloudflare Email Routing. Every push to `main` redeploys automatically.

Do the steps in order. About 20 minutes in total.

---

## 1. Set up hello@shorefirestudio.com (Email Routing, ~5 min)

1. Cloudflare dashboard → click **shorefirestudio.com** → left menu **Email → Email Routing** → **Get started**.
2. Custom address: `hello` → Destination: your personal inbox (e.g. your Gmail) → **Create and continue**.
3. Open the verification email Cloudflare sends to that inbox and click the link.
4. Back in Cloudflare, click **Add records and enable**. This adds the MX/SPF records for you.
5. Test: email `hello@shorefirestudio.com` from another account. It should land in your inbox.

> Email Routing only **receives**. When you reply from Gmail, the customer sees your Gmail address. Step 7 below sets up replying *as* hello@.

## 2. Get the code onto `main`

The work is on branch `ccr-07242b2f-wy2xq5`. Merge it into `main` (ask Claude to open a PR, or merge on GitHub).

## 3. Deploy the site (~5 min)

1. Cloudflare dashboard (account home) → **Compute (Workers) → Workers & Pages → Create** → **Import a repository**.
2. Connect GitHub if asked, then pick **theDoodleGuy/Shore-Fire-Studio**.
3. Settings:
   - Project name: `shore-fire-studio`
   - Production branch: `main`
   - Build command: *(leave empty)*
   - Deploy command: `npx wrangler deploy` (the default)
4. **Deploy**. It reads `wrangler.jsonc` and attaches `shorefirestudio.com` and `www.shorefirestudio.com` automatically.

**If the deploy fails on the domains:** an old DNS record (parking page, old host) is in the way. Go to **shorefirestudio.com → DNS → Records**, delete any `A`, `AAAA` or `CNAME` record for `shorefirestudio.com` or `www`. **Don't touch the MX/TXT records** that Email Routing added. Then hit **Retry deployment**.

## 4. Tell the form where to send enquiries (~2 min)

1. Workers & Pages → **shore-fire-studio → Settings → Variables and Secrets → Add**.
2. Type: **Secret**. Name: `CONTACT_TO`. Value: the same inbox you verified in step 1.
3. **Deploy**.

It's a secret so your personal email never appears in the public repo. It must be a *verified destination* from step 1, or the email won't send.

## 5. Check it's live

- [ ] https://shorefirestudio.com loads (padlock shows, HTTPS is automatic)
- [ ] https://www.shorefirestudio.com loads too
- [ ] Fill in the quote form → "Thanks …, that's with us" → email arrives (check spam the first time and mark "not spam")
- [ ] Hit reply on that email → it addresses the customer (when they gave an email)

If the form ever fails, visitors automatically fall back to their own email app, so you never lose an enquiry.

## 6. Nice free extras (optional, 2 min each)

- **Web Analytics:** Workers & Pages → shore-fire-studio → **Metrics**, or dashboard → **Analytics & Logs → Web Analytics → Add a site**. Privacy-friendly, no cookie banner needed.
- **Spam:** see step 8. The form already blocks most bots; Turnstile adds Cloudflare's human check on top.
- **Google Business Profile + Search Console:** add the site to both. This is the biggest "get found" win for a local business.

---

## 7. Reply as hello@shorefirestudio.com from Gmail (free, ~20 min)

Email Routing (step 1) only *receives*. To *send* as hello@ you need an outgoing mail server (SMTP). **Brevo**'s free plan provides one: about 300 emails a day, plenty for replies. (That figure is from a 2026 guide, so check Brevo's pricing page.) Gmail then sends through Brevo, so customers see `hello@shorefirestudio.com` and it passes spam checks.

Email Routing, the website form and your Gmail inbox all stay as they are. Needs step 1 done first.

### A. Brevo: create an account and prove you own the domain
1. Sign up free at brevo.com. Skip any marketing or "import contacts" prompts.
2. Go to **Senders, Domains & Dedicated IPs → Domains → Add a domain** and enter `shorefirestudio.com`.
3. Brevo shows DNS records to add: a `brevo-code` TXT, DKIM records, and possibly a DMARC record.
   - If it offers **"Authenticate with Cloudflare"** (automatic set-up), use that.
   - Otherwise, add each record in Cloudflare (**shorefirestudio.com → DNS → Records → Add record**). Set any CNAME records to **DNS only** (grey cloud).
4. **SPF:** if Brevo asks for an SPF record, **edit the existing one** that Email Routing created (it starts `v=spf1 include:_spf.mx.cloudflare.net`). Don't add a second one, because a domain may only have one SPF record. Add `include:spf.brevo.com` before the `~all` at the end.
5. **DMARC:** if there's no `_dmarc` TXT record yet, add one. Name: `_dmarc`, content: `v=DMARC1; p=none; rua=mailto:hello@shorefirestudio.com`.
6. Back in Brevo, click **Authenticate**. DNS changes on Cloudflare usually show up within minutes.
7. Go to **Senders → Add a sender**: name `Shore Fire Studio`, email `hello@shorefirestudio.com`.

### B. Brevo: get your SMTP login
1. Go to **SMTP & API → SMTP** tab.
2. Note the **server** (`smtp-relay.brevo.com`), **port** (`587`) and **login** (looks like `xxxxx@smtp-brevo.com`).
3. **Generate a new SMTP key** and copy it. This is the password, and Brevo only shows it once.

### C. Gmail: add hello@ as a "Send mail as" address (do this on a computer)
1. Gmail → cog icon → **See all settings → Accounts and Import → Send mail as → Add another email address**.
2. Name: `Shore Fire Studio` (or your name). Email: `hello@shorefirestudio.com`. Leave "Treat as an alias" ticked → **Next**.
3. SMTP server: `smtp-relay.brevo.com`, port `587`, username: your Brevo **login**, password: the **SMTP key**, and choose **TLS** → **Add account**.
4. Gmail emails a confirmation code to hello@. Email Routing forwards it to your Gmail. Enter the code.
5. Still in **Accounts and Import**, set **"When replying to a message"** to **Reply from the same address the message was sent to**. Optionally click **make default** next to hello@ so new emails start from it too.

### D. Test
- Send an email from hello@ to a *different* account (a friend, or your partner's) and check that it arrives in their inbox, not spam, showing hello@.
- For a deliverability score out of 10, send one to the address mail-tester.com gives you. Aim for 9 or more.
- On your phone, the Gmail app picks this up automatically: tap the **From** line when writing an email to choose hello@.

### Other options (not needed if the above works)
- **All-Cloudflare:** Cloudflare's own Email Service has an SMTP server you could use instead of Brevo. It needs the Workers Paid plan (about $5/month) and was still in beta in late 2026.
- **Google Workspace (about £7+/user/month):** a proper Gmail mailbox on your domain. It replaces Email Routing, so the website form would need rewiring to send another way (ask Claude). Worth it once you have staff or want shared mailboxes.

---

## 8. Switch on Cloudflare Turnstile, the human check (free, ~5 min)

The form already has these protections built in, with nothing to set up:
- **Same-site check:** only posts from shorefirestudio.com pages are accepted.
- **Rate limit:** at most 3 submissions a minute from one IP address.
- **Honeypot:** a hidden field that bots fill in and people never see.
- **Speed trap:** anything submitted within 2.5 seconds of the page loading is a bot.
- **Link filter:** messages with more than one web link are dropped.

Bots caught by these are told "sent!" so they don't adapt, but nothing reaches your inbox. Your email address is also hidden from scrapers: it's put together by the page's code, so it never appears in the HTML.

**Turnstile** is Cloudflare's free, usually invisible "are you human?" check. Turn it on if spam still gets through, or now for peace of mind. **Do the steps in this order.** If the secret is added before the site key is live, every enquiry gets refused and visitors are sent to their email app instead.

1. Cloudflare dashboard → **Turnstile** (left menu, under Application security / Protect) → **Add widget**.
2. Widget name: `Quote form`. Hostnames: `shorefirestudio.com` and `www.shorefirestudio.com`. Widget mode: **Managed**. Leave the other settings at their defaults → **Create**.
3. Copy the **Site key** (public) and the **Secret key** (private).
4. **Site key:** in `index.html`, put it in this line, then commit and push to `main` (or ask Claude):
   `<meta name="turnstile-sitekey" content="PASTE-SITE-KEY-HERE">`
5. Wait for the deploy to finish (about a minute). Workers & Pages → shore-fire-studio → **Deployments**.
6. **Secret key:** Workers & Pages → shore-fire-studio → **Settings → Variables and Secrets → Add** → type **Secret**, name `TURNSTILE_SECRET`, value: the secret key → **Deploy**.
7. Test the form again (step 5's checklist). Most visitors never see a challenge. If Cloudflare is unsure, a small checkbox appears under the Send button.

**How it fails safely:**
- If Turnstile can't load for a visitor (an ad blocker, for example), the form opens their email app instead, so no enquiry is lost.
- If Cloudflare's checking service is down, the enquiry still goes through. The other protections still apply.

**To turn it off:** delete the `TURNSTILE_SECRET` secret first, then empty the site key in `index.html`.

---

## 9. Google Search Console, Google Analytics and the www redirect (~30 min)

### Search Console: how Google sees the site (free, no cookies)
1. Go to https://search.google.com/search-console → **Add property** → **Domain** → `shorefirestudio.com`.
2. Google shows a TXT record. Add it in Cloudflare: **shorefirestudio.com → DNS → Records → Add record**, type `TXT`, name `@`, content as shown → Save. Then click **Verify** in Google. Don't edit the existing SPF TXT record; this is a new, separate one.
3. **Sitemaps** → submit `https://shorefirestudio.com/sitemap.xml`.
4. **URL inspection** → `https://shorefirestudio.com/` → **Request indexing**.

### Google Analytics 4: visitor stats, only with consent
The site already has the code and a cookie banner. Nothing loads until a visitor clicks "That's fine", and the banner only appears once a Measurement ID is set.
1. Go to https://analytics.google.com → **Start measuring** (or Admin → **Create → Account**). Account: `Shore Fire Studio`.
2. Property: `shorefirestudio.com`, time zone **United Kingdom**, currency **GBP**. Business details: small, "Generate leads".
3. Data stream: **Web**, URL `https://shorefirestudio.com`, name `Website`. Leave **Enhanced measurement** on.
4. Copy the **Measurement ID** (starts `G-`).
5. Put it in `index.html`, then commit and push to `main` (or ask Claude):
   `<meta name="ga-id" content="G-XXXXXXXXXX">`
6. In GA **Admin**:
   - **Data collection and modification → Data collection**: leave **Google signals off**.
   - **Data retention**: set to **14 months**.
   - **Product links → Search Console links → Link**: choose the shorefirestudio.com property.
7. Check it works: open the site in a private window, click "That's fine", and watch **Reports → Realtime** in GA.
8. After your first real enquiry, the `generate_lead` event appears under **Admin → Events**. Mark it as a **key event**, so GA counts quote requests as conversions. Package button clicks are sent as `choose_package`.

What visitors see: a small banner with "No thanks" and "That's fine". Their choice is remembered, and they can change it with **Cookie settings** in the footer. The privacy page (`/privacy.html`) explains it all. Read it and change anything that isn't true for you.

### Redirect www to the main address
At the moment, both `www.shorefirestudio.com` and `shorefirestudio.com` serve the site. A redirect makes Google treat them as one address.
1. Cloudflare → **shorefirestudio.com → Rules → Redirect Rules → Create rule**. If it's offered, use the **"Redirect from WWW to root"** template.
2. Settings: if the hostname equals `www.shorefirestudio.com`, use a dynamic redirect to `concat("https://shorefirestudio.com", http.request.uri.path)`, status **301**, preserve the query string.
3. Deploy, then open `https://www.shorefirestudio.com/privacy.html`. It should land on `https://shorefirestudio.com/privacy.html`.

### Optional: Bing
Go to https://www.bing.com/webmasters → **Import from Google Search Console**. This takes about 2 minutes and also covers DuckDuckGo and ChatGPT search, which use Bing's index.

---

## Later: content to add after launch

The site launches without these. Here's what each needs.

| What | Where on the site | What to supply | Notes |
|---|---|---|---|
| **Prices** | Packages section (`index.html`, `.b-price`) | Done (Nov 2026) | Review every 6 months. See `docs/PRICING.md`. |
| **Builder project photos** | Work reel (`assets/work/`) | 2 images per project: desktop screenshot (`*-d.jpg`, ~1600px wide) and phone screenshot (`*-m.jpg`, ~800px tall) | Same naming as the existing ones (desktop 1200×750, phone 420×840). Then run `python3 tools/optimise-images.py` to make the fast WebP versions, and copy an existing project's `<picture>` block in `index.html` for a new project. Or ask Claude. |
| **Solent photography** | Hero / local section | 3 to 6 landscape shots, ~2400px wide, graded to the Signal palette (midnight, sodium orange, paper) | Your own shots, or commission a local photographer. Avoid stock: being local is your selling point. |
| **Final mark and wordmark** | `assets/*.svg`, inline SVGs in `index.html` | Clean vector SVGs once redrawn | Drop-in replacements. Keep the same file names. |
| **Testimonials** | (new section) | 2 or 3 short quotes with name, trade and town | Ask your first clients. See the "founding client" idea in PRICING.md. |
| **Social links** | Footer | Confirm the Instagram and Facebook handles exist | Currently links to `/shorefirestudio` on both. |

To update anything: change the file, commit and push to `main`. Cloudflare redeploys in about 30 seconds.
