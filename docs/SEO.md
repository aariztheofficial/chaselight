# ChaseLight SEO guide

## What is already in the code
| Item | Where | What it does |
|------|-------|--------------|
| Title (47 characters) and meta description (141 characters) | `index.html`, `src/lib/seo.ts` | What Google shows in search results: "ChaseLight: Invoice Tracker & Payment Reminders" |
| Open Graph and X (Twitter) tags, 1200x630 share image | `index.html`, `public/og-image.png` | The picture, title and text shown when the link is shared on WhatsApp, Facebook, LinkedIn, Telegram or X |
| Canonical link | `index.html`, `seo.ts` | Tells Google the official address of each page |
| Structured data (JSON-LD) | `index.html` | Tells Google ChaseLight is a free web application, and who founded it |
| Per-page title, description and address | Landing, Privacy, Terms, Cookies | Each public page describes itself. Titles also change on every app screen, which helps screen readers |
| "Do not index" on private pages | Login, registration, reset pages, dashboard, invoices and every other app screen | Keeps private and thin pages out of search results |
| `robots.txt` | `public/robots.txt` | Blocks crawling of private areas, allows the public pages, points to the sitemap |
| `sitemap.xml` | `public/sitemap.xml` | Lists the 4 public pages: home, privacy, terms, cookies |

## Submit the site to Google (free, 10 minutes, on your phone)
1. Open search.google.com/search-console and sign in with a Google account.
2. **Add property** > **URL prefix** > `https://chaselight.netlify.app/`
3. Choose **HTML tag** verification. Google shows a line starting `<meta name="google-site-verification" ...`.
4. In your Codespace open `index.html`, find the commented line `<!-- <meta name="google-site-verification" content="YOUR-CODE" /> -->`, replace it with Google's line (remove the `<!--` and `-->`), then `git add -A`, `git commit -m "Search Console"`, `git push`. Wait for Netlify to publish, then tap **Verify**.
5. In Search Console open **Sitemaps**, type `sitemap.xml` and **Submit**.
6. Open **URL inspection**, paste `https://chaselight.netlify.app/` and tap **Request indexing**.
Indexing usually takes days, sometimes weeks. No one can promise a ranking.

## Check the share preview
- Send the link to yourself on WhatsApp. If an old preview shows, WhatsApp cached it: add `?v=2` to the link to test.
- developers.facebook.com/tools/debug (paste the address, tap **Scrape Again**) shows the preview that Facebook and WhatsApp read.
- search.google.com/test/rich-results checks the structured data.

## Honest limits
- ChaseLight is a single-page app. Google runs the JavaScript and reads the page, but some other crawlers do not. That is why the home page's title, description and share tags are written directly into `index.html`, so every crawler sees them. The other pages' tags are set by the app after it loads.
- A `netlify.app` address starts with little search authority. A custom domain you own helps rankings and trust, and it is also easier for Google's Gmail verification.
- The page text matters most. The landing page already has one clear H1, section headings and an FAQ. Adding real examples, a short blog or guides on invoicing and late payments later will help more than any tag.
- Meta "keywords" are not used: Google ignores them.

## If the web address ever changes (for example a custom domain)
Replace `https://chaselight.netlify.app` in these places, then redeploy and resubmit the sitemap:
1. `src/config/business.ts` (`siteUrl`)
2. `index.html` (canonical, Open Graph, Twitter and JSON-LD blocks)
3. `public/robots.txt` (Sitemap line)
4. `public/sitemap.xml` (every `<loc>`)
5. Supabase URL Configuration, Google Cloud redirect URIs (login and Gmail), and `PUBLIC_SITE_URL` if you set it in Netlify

## Keeping the sitemap fresh
When the Privacy Policy or Terms change, update that page's `<lastmod>` date in `public/sitemap.xml`.
