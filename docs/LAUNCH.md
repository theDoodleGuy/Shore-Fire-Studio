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

> Email Routing only **receives**. When you reply from Gmail, the customer sees your Gmail address. See "Later" below if you want replies to come *from* hello@.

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
- **Spam:** the form has a hidden honeypot field that catches most bots. If spam still gets through, add **Turnstile** (free). Ask Claude, it's a small change.
- **Google Business Profile + Search Console:** add the site to both. This is the biggest "get found" win for a local business.

---

## Later: content to add after launch

The site launches without these. Here's what each needs.

| What | Where on the site | What to supply | Notes |
|---|---|---|---|
| **Prices** | Packages section (`index.html`, `.b-price`) | Three numbers + a care-plan price | See `docs/PRICING.md`. Currently shows "Fixed price · quoted after a chat". |
| **Builder project photos** | Work reel (`assets/work/`) | 2 images per project: desktop screenshot (`*-d.jpg`, ~1600px wide) and phone screenshot (`*-m.jpg`, ~800px tall) | Same naming as the existing ones. Compress to under 300 KB each (squoosh.app). |
| **Solent photography** | Hero / local section | 3 to 6 landscape shots, ~2400px wide, graded to the Signal palette (midnight, sodium orange, paper) | Your own shots, or commission a local photographer. Avoid stock: being local is your selling point. |
| **Final mark and wordmark** | `assets/*.svg`, inline SVGs in `index.html` | Clean vector SVGs once redrawn | Drop-in replacements. Keep the same file names. |
| **Testimonials** | (new section) | 2 or 3 short quotes with name, trade and town | Ask your first clients. See the "founding client" idea in PRICING.md. |
| **Social links** | Footer | Confirm the Instagram and Facebook handles exist | Currently links to `/shorefirestudio` on both. |

To update anything: change the file, commit and push to `main`. Cloudflare redeploys in about 30 seconds.

## Later: sending email as hello@

If you want replies to come *from* hello@shorefirestudio.com:
- **Free:** Zoho Mail free plan (1 domain, up to 5 users). Replaces Email Routing for that address.
- **Paid (~£7/user/month):** Google Workspace. Gmail you already know, on your domain.

Either way, you'd turn off Email Routing for `hello@` and add that provider's MX records. The quote form keeps working as long as one Email Routing address and verified destination remain. If you switch fully, ask Claude to change the form's sender.
