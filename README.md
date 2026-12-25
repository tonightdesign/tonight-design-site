# tonight.design

Studio site. React + Vite, served by a Cloudflare Worker with static assets (`wrangler.jsonc`), DNS and domain on Cloudflare, code on GitHub. Every push to `main` builds and deploys through Workers Builds.

## Pages
- `/` studio site, English and Spanish (toggle, or `?lang=es`)
- `/brief` general project brief
- `/brief/<client>` a client's own question set, e.g. `/brief/kin-kakaw`

Question sets live in `src/briefs.js`. Copy a set, give it a new key, push, and the link works.

## Brief answers
`worker/index.js` handles `POST /api/brief`. It receives the brief and emails it through Resend, with Reply going to the client.

Variables (Workers & Pages > tonight-design-site > Settings > Variables and secrets):
- `RESEND_API_KEY` (secret, required)
- `BRIEF_TO` default `julian@tonight.design`
- `BRIEF_FROM` default `tonight.design <briefs@tonight.design>` (domain must be verified in Resend)

The same Worker redirects www.tonight.design to tonight.design and serves everything else from `dist/` as a single-page app.

## Ads previews
Phone mockups of a client's Meta ads (Feed 4:5, Stories and Reels 9:16, EN/ES) at `tonight.design/<brand>/ads`. `/<brand>/adspreview` and `/<brand>/adspreviewer` redirect there too. Pages are unlisted and noindex.

- Engine: `public/ads/previewer.js` and `previewer.css`, shared by every brand.
- One brand = one folder: `public/<brand>/ads/index.html` (the config) plus `img/` for the frames.
- New brand: copy `public/ads/template/` to `public/<brand>/ads/`, set brand name, avatar and ads, drop frames in `img/` (WebP, 1080x1350 feed, 1080x1920 stories and reels), push.
- Inside the site: `AdsPreview.embed(element, config, {controls, lang, label})` mounts the same engine in its own shadow root and returns `{setLang, destroy}`. It never touches the page around it. A placement only shows when the config has a file of that size. Configs live in `ADX` in `public/cube/index.html`.
- Each frame: `{src:'/<brand>/ads/img/x.webp', label:'Name', status:'review'}`. Status: draft, review, approved, live.
- Video frame: `{video:'/<brand>/ads/img/x.mp4', src:'/<brand>/ads/img/x-poster.jpg', ...}` (H.264 720x1280, no audio).
- An ad with only `vert` frames shows them cropped to 4:5 in Feed, as Meta does. Add `feed` frames to use a dedicated 4:5 design.
- Never name classes or ids like ads (`adlist`, `adbtn`, `ad-*`, `ads`, `sponsor*`) or label an element `aria-label="Ads"`: ad blockers (uBlock, Adblock Plus, Brave) hide them, which is why the list vanished in Firefox. Use `c*` / creative names.
- Look: tonight.design base (night ground, grain, mono, cyan). A brand page overrides it with `theme`, `fonts` and `brand.logo`. On phones the phone frame drops away and the Instagram screen fills the display.
- Link to one ad and placement: `.../ads/#a1-stories-es`.

## Develop
```
npm install
npm run dev      # local preview of the site
npm run build && npx wrangler dev   # site plus the brief endpoint
npm run build    # output in dist/
```

## Cloudflare build settings
Build command `npm run build` · deploy command `npx wrangler deploy` · build variable `NODE_VERSION` = `22`.

## DNS (Cloudflare)
- `tonight.design` and `www.tonight.design` are attached as Worker custom domains (Cloudflare creates the records)
- Keep the Google Workspace mail records: MX `smtp.google.com`, SPF TXT, `_dmarc` TXT
