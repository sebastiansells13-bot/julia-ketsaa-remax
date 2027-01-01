# julia-ketsaa-remax

Website for Julia Ketsaa, REALTOR® Associate Broker with RE/MAX Classic Realty
(Las Cruces, NM), built from
[client-site-starter](https://github.com/sebastiansells13-bot/client-site-starter)
and styled after this portfolio's [realty-agent-example](https://github.com/sebastiansells13-bot/realty-agent-example)
mockup.

**Live site:** https://sebastiansells13-bot.github.io/julia-ketsaa-remax/

This is a real client site, not a demo. Every name, phone number, email, and
license number in `src/_data/business.json` was taken from Julia's own RE/MAX
business card. Nothing here is a placeholder.

## RE/MAX branding

This site uses RE/MAX's real brand colors (red `#e4002b`, blue `#003da5`) and
a text-based "RE/MAX" wordmark, not a copy of the official RE/MAX logo
artwork — that logo file is a registered trademark this project has no
license to embed as a graphic. If Julia's broker can provide the official
RE/MAX logo files (balloon mark, approved lockups), swap them in for the
wordmark in `src/_includes/components/header.njk`; RE/MAX's brand guidelines
require any agent use of the mark to follow their official identity
standards, so check with the broker/franchise before substituting anything
that isn't provided directly by RE/MAX.

### Visual design

The look is "desert modern": warm adobe-white and sand neutrals with a deep
dusk-navy for the newsletter band and footer, drawn from Las Cruces itself,
with RE/MAX red and blue kept as the accents (primary buttons, links,
badges). Headings are set in Fraunces and body text in Inter, both OFL-1.1
variable fonts **self-hosted** from the `@fontsource-variable/*` npm
packages (copied into `/assets/fonts/` by a passthrough in
`eleventy.config.cjs`) — no Google Fonts request, so the Privacy Notice,
which names the maps as the only outside services, stays accurate. The jagged ridgeline above
the newsletter band is an inline SVG echoing the Organ Mountains skyline.
All colors, radii, and shadows are tokens in
`src/_includes/css/variables.scss`.

Two disclosures required on real-estate marketing appear in the site footer
(`src/_includes/components/footer.njk`) on every page:

- **Equal Housing Opportunity** statement + icon (`components/equal-housing-icon.njk`)
- **"Each RE/MAX® office is independently owned and operated."** — the
  standard RE/MAX franchise disclaimer, from `business.disclaimer` in the CMS

Don't remove either without checking with Julia's broker first — both are
standard, typically required elements of real-estate marketing materials.

## What's on the site

**Listings** (`/listings/`) — search, status/beds/baths filters, sort, a
"Just Listed"/"Open Houses"/"All Listings" filter-button bar, an interactive map
showing every geocoded listing (see "All-listings map" below), a "Saved
only" toggle, and a live-updating count/compare link. Each card links to a
full detail page — see "Listing detail page layout" below for what's on
it.

**Tools reachable from anywhere** — a standalone
[mortgage calculator](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/mortgage-calculator/)
(nav), a [saved-listings compare table](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/compare/)
(shows once 2+ listings are saved), a "recently viewed" strip on the
listings page, and a printable one-page flyer for any listing (browser
print/Ctrl+P — chrome and interactive widgets are hidden via
`src/_includes/css/print.scss`).

**Lead capture** — the general [Contact](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/contact/)
form, the seller-focused [What's My Home Worth?](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/home-value/)
form, the footer newsletter signup, and each listing's "Ask Julia About
This Property" form (which also carries an "I'd also like to schedule a
tour" checkbox that reveals tour-specific fields — a combined form,
kept as one section instead of two, to keep the listing page shorter).
All four are fully built and validated but **not connected to a real
backend yet** — see "What isn't connected yet" below. Until then, a form
keeps what the visitor typed and offers Call / Text / Email links (the
email prefilled from the form), and a short note above each submit button
says calling or texting is the fastest way to reach Julia.

**Other pages** — [FAQ](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/faq/)
(generic buying/selling questions, `FAQPage` schema), [Why Live in Las Cruces](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/why-las-cruces/)
(a local-appeal page — climate, affordability, outdoor life, food, and more),
[Neighborhood Guides](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/neighborhoods/)
(a CMS collection in `src/neighborhoods/*.md` — Mesilla, Downtown & the
Historic Districts, Near NMSU, Sonoma Ranch, Picacho Hills, Talavera, Metro
Verde — shown in their `order`, first three also on the homepage),
[Relocating to Las Cruces](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/relocating/)
(template content: commutes to NMSU, White Sands Missile Range, Spaceport
America, Fort Bliss and Holloman; utilities, MVD, and school districts with
links to each official source; buying from a distance),
[Fair Housing Statement](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/fair-housing/),
[Accessibility Statement](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/accessibility/),
[Privacy Notice](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/privacy/)
(plain-language, accurate to what the site actually does), a rebuilt 404
page (quick links + a listings search box), and a blog with a few generic
buyer/seller-tips posts.

**SEO** — canonical links, Open Graph/Twitter cards, a `RealEstateAgent`
JSON-LD block sitewide, a `RealEstateListing` block per listing, a
`BreadcrumbList` block per listing, and `FAQPage` on the FAQ page.

**Accessibility** (targets WCAG 2.2 AA) — a skip-to-content link, a labeled
nav landmark, `alt` text on real content images, `loading="lazy"` on
below-the-fold images, a mobile menu that scrolls within the screen and
closes on Escape or when focus leaves it, a listing photo lightbox built on
a native modal `<dialog>` (focus trapped, Escape closes, arrow keys step
through photos, "Photo 2 of 8, <address>" alt text), toggle-button
listing filters with a screen-reader result count, a "Skip map" link before
the Listings map, and a `prefers-reduced-motion` override in `global.scss`
that turns off transitions and hover lifts. There's a dedicated
[Accessibility Statement](https://sebastiansells13-bot.github.io/julia-ketsaa-remax/accessibility/)
(with a "Known limitations" list and a "Last reviewed" date — update that
date when you re-check the site) and a footer note pointing visitors to the
office phone number for help.

**English/Spanish toggle** — an EN/ES switch in the header (persisted per
visitor via `localStorage`) translates this site's own chrome: nav, footer,
every form's labels/buttons, and the static marketing pages (Home, About,
Contact, Home Value, FAQ intro, 404, Why Live in Las Cruces, Relocating,
Mortgage Calculator, Fair Housing, Accessibility), plus Julia's optional
`*Es` Spanish fields on CMS content (bio, services, listings, blog posts,
neighborhood guides). See "How the language toggle
works" below for exactly what is and isn't covered, and why.

## Listings: 4 samples, clearly marked — testimonials still empty

`src/_data/listings.json` ships with 4 example properties so the listings
feature has something to show and can be reviewed before real listings
exist. Every one of them:

- Has `isSample: true`, which renders a visible **"Sample"** badge on the
  card and a banner on its detail page ("This is a sample listing for
  demonstration — not a real property for sale.")
- Uses an illustrated placeholder instead of a real photo (`image` is left
  blank), so it can never be mistaken for an actual photographed house.
  Real photos go in `image` (cover) and optionally `images` (additional
  gallery photos) — see CMS-GUIDE.md.
- Gets `<meta name="robots" content="noindex, nofollow">` and is excluded
  from the sitemap (real listings are added to it automatically), so none of
  it turns up in Google. The Compare table, map popups, and Recently Viewed
  strip mark it "Sample" too (`window.sampleSuffix` in `site-data.js`)

Two of the four samples also demonstrate the optional `justListed` (boolean)
and `openHouse` (free-text date/time) fields — set `justListed: true` on a
listing to show it under the "Just Listed" tab and a small "New" tag on its
card, and fill in `openHouse` (e.g. `"Sat, Sep 13 · 1–3 PM"`) to show it
under "Open Houses" with a banner on its own page. Both are manual flags,
same as `isSample` — nothing dates itself out automatically, so uncheck
"Just Listed" yourself once a listing isn't new anymore.

**To add a real listing:** in the CMS, add a new entry, leave "This is a
sample listing" **unchecked**, and upload a real photo — the placeholder
illustration and badge only appear when those are left blank/unchecked.
**To remove the samples:** delete their entries in the CMS or in
`src/_data/listings.json` once real ones exist.

`src/_data/testimonials.json` starts empty — nothing was fabricated under
Julia's real name for reviews, since a fake client quote is a different
order of misleading than a labeled sample listing. Add real ones any time
through the CMS.

## What isn't connected yet

Five forms are fully built and validated, but each shows an honest
on-page message instead of submitting until it's pointed at a real backend:

- **Newsletter** (footer) — see the comment atop `src/_includes/js/newsletter.js`
- **Contact form**, **Home Value form**, and each listing's combined **Ask
  Julia About This Property** form (general question or, with its checkbox,
  a tour request) — all three share `src/_includes/js/lead-form.js`; point
  a form's `data-endpoint` attribute (in `contact-form.njk`, `home-value.njk`,
  or `listing-inquiry-form.njk`) at a real service (Formspree, Netlify Forms,
  etc.) to go live

While unconnected, submitting doesn't clear the form: the status message is
followed by Call / Text / Email links (`window.renderContactFallback` in
`src/_includes/js/site-data.js`; phone and email come from `business.json`
via `window.SITE_CONTACT` in `base.njk`). A form sets its email subject with
`data-mail-subject`. Once a real `data-endpoint` is set, the note and
fallback links stop appearing and the form submits normally.

`src/privacy.njk` describes this accurately today — update it when any of
the above gets connected, or if analytics gets added.

## CMS

This site uses [Pages CMS](https://pagescms.org) (`.pages.yml`) — a free,
GitHub-authenticated web CMS that edits the site's content files directly in
this repo, no separate hosting or database. Julia (or anyone given repo
access) can log in at https://app.pagescms.org, connect this repo, and edit:

- **Agent & Business Info** — name, title, phone numbers, email, address,
  license text and number, bio, disclaimer, agent photo, social links (any of
  Instagram/Facebook/LinkedIn left blank simply doesn't appear — the row of
  links in the site footer only shows the ones that are filled in)
- **Listings** — add/edit/remove property listings, including the photo
  gallery, video tour URL, property type, Just Listed flag, Open House
  date/time, and map coordinates for its pin on the Listings page map
- **Testimonials** — add/edit/remove client quotes
- **How I Can Help** — the services list
- **Blog Posts** — market updates, tips, announcements
- **Neighborhood Guides** — add/edit/reorder guides, each with a summary,
  "At a Glance" bullets, an optional photo, the guide itself, and optional
  Spanish versions of each

**Not CMS-editable** (template/code content — ask the developer to change
these): the FAQ questions/answers, the mortgage calculator's defaults, the
wording on the Home Value, Relocating, Privacy, Fair Housing, and Accessibility pages,
and the Spanish translations behind the language toggle (see below).

Every CMS save commits directly to this repo and triggers a new deploy
automatically. See [CMS-GUIDE.md](CMS-GUIDE.md) for a walkthrough.

## Agent photo

`business.photo` is currently empty — the About page renders without a
photo until Julia sends a real headshot. Add it via the CMS, or drop a file
in `src/_includes/img/agent/` and set the `photo` field in
`src/_data/business.json` to match.

## SEO: titles, structured data, and the domain

- **Titles.** `base.njk` builds `<title>` as "Page · Julia Ketsaa" by default.
  A page can set an optional `seoTitle` in its front matter to use a full
  keyword title instead ("Las Cruces" + service, brand last, under about 60
  characters); it's also used as `og:title`/`twitter:title`. Neighborhood
  guides get one automatically ("Homes in <name>, Las Cruces NM · Julia
  Ketsaa", from `src/neighborhoods/neighborhoods.json`); a guide can override
  it with its own `seoTitle`/`seoDescription` (CMS fields), and the
  description falls back to the summary. Keep the " · Julia Ketsaa" ending
  by hand, since `seoTitle` is used verbatim.
- **Spanish tab title.** Pages with a `seoTitle` have no per-page dictionary
  key, so `seoTitleEs` (the complete Spanish title) is swapped in whole by
  `i18n.js` (`data-i18n-title-full-es`). A `seoTitle` page without a
  `seoTitleEs` simply keeps its English title in Spanish mode. Pages without
  `seoTitle` still use `titleKey`/`titleEs` and swap only the part before
  " · ".
- **Structured data.** `RealEstateAgent` (sitewide, with `areaServed`,
  `parentOrganization` RE/MAX Classic Realty, and `sameAs`/`image` once
  `business.social`/`business.photo` are filled in), `BreadcrumbList` on
  neighborhood guides and listings, `BlogPosting` on posts (`og:type`
  "article"), `FAQPage`, and `RealEstateListing`. Builders live in
  `eleventy.config.cjs`.
- **robots.txt.** On a GitHub Pages project URL (`/julia-ketsaa-remax/`)
  crawlers only read `robots.txt` at the host root, so ours is ignored until
  a custom domain is set. Meanwhile, submit
  `https://sebastiansells13-bot.github.io/julia-ketsaa-remax/sitemap.xml` in
  Google Search Console (and Bing Webmaster Tools) directly.
- **Adding a custom domain.** The site origin lives in one place,
  `eleventy.config.cjs`; the sitemap, feed, robots.txt, canonical links,
  Open Graph tags, and JSON-LD all derive from it. When Julia picks a domain:
  1. Set `siteOrigin` to `https://<her-domain>` and `sitePathPrefix` to `""`.
  2. Add a `CNAME` file containing the domain and pass it through
     (`addPassthroughCopy("CNAME")`, next to `.nojekyll`).
  3. Set the domain in the repo's Settings > Pages and wait for the
     certificate; update the Google Maps key's allowed referrers.
  4. Re-submit the sitemap in Search Console.

## Address autocomplete (optional)

The Home Value form's Property Address field can offer Google-style
address suggestions as Julia's client types, via the Google Maps
JavaScript API's Places library (`src/_includes/js/address-autocomplete.js`).
It's off by default — no key, no script load, and the field just behaves
as a plain text input; nothing breaks either way.

To turn it on:

1. In [Google Cloud Console](https://console.cloud.google.com/), create a
   project (or use an existing one) and enable the **Places API**.
2. Create an API key under **APIs & Services → Credentials**, then
   restrict it (**Application restrictions → Websites**) to this site's
   domain(s) — e.g. `sebastiansells13-bot.github.io/julia-ketsaa-remax/*`,
   plus `localhost/*` if you want to test locally.
3. Add it as a GitHub repository secret named `GOOGLE_MAPS_API_KEY`
   (**Settings → Secrets and variables → Actions → New repository
   secret**) — `.github/workflows/build-deploy.yml` passes it to the build.
4. To test locally: `GOOGLE_MAPS_API_KEY=your-key npm start`

Google's free monthly credit comfortably covers a low-traffic site like
this one, but a billing profile has to be on file with Google regardless.

This is the only address field wired up this way — the Listings and 404
search boxes filter Julia's own small local listing list by plain
substring match, not a real address lookup, so a Google-picked formatted
address wouldn't reliably match any of them.

## All-listings map

The Listings page (`/listings/`) shows an interactive map with a pin for
every listing that has `lat`/`lng` set, alongside the card grid — click a
pin's popup link to go straight to that listing's page. It's built on
[Leaflet](https://leafletjs.com/) + free OpenStreetMap tiles
(`src/_includes/js/listings-map.js`), loaded only on this one page (not
sitewide) since no other page needs a map library. Leaflet itself is
self-hosted (the `leaflet` npm package, copied to
`/assets/leaflet-<version>/` at build time) rather than pulled from a CDN;
only the map tiles come from OpenStreetMap, as the Privacy Notice says. This needs **no API
key and no billing account** — unlike the address autocomplete above, it
just works, the same free approach Julia's own RE/MAX Classic Realty
broker site (BoldTrail) uses for its map search.

**Adding a pin to a listing:** set the **Map Latitude**/**Map Longitude**
fields in the CMS (right-click the property's location on Google Maps →
"What's here?" → copy the two numbers). Leave both blank and that listing
just doesn't get a pin — no guessed or approximate placement.

The map's pins stay in sync with the page's own search/status/beds/baths/
tab/saved-only filters — `listings-filter.js` fires a `listings:filtered`
event after every filter pass, and `listings-map.js` shows/hides pins to
match, so the map and the list are never showing a different set of
listings from each other.

## Listing detail page layout

A listing's own page (`src/listing-detail.njk`) is modeled on the layout
of a real MLS-syndicated listing page — specifically Julia's own RE/MAX
Classic Realty broker site (BoldTrail) — adapted to what a solo agent can
realistically keep accurate by hand through the CMS, without a live MLS
feed:

- Photo gallery, then a labeled **Address**/**Price** header with
  Save/Share buttons
- Two quick-action buttons, "Ask a Question" and "Request a Showing", that
  both jump down to the same combined inquiry form (see below) so a
  visitor sees what they can do without scrolling first — "Request a
  Showing" also pre-checks that form's "schedule a tour" box
- A "Your Agent" mini-card (name, title, phone, photo if `business.photo`
  is set) — reuses `business.json`, nothing listing-specific to maintain
- A labeled property-attributes grid: Property Type (new optional field —
  Single Family/Condo/Townhome/Land/Manufactured), Status, Price, Beds,
  Baths, Sqft, Year Built, Lot Size
- "Property Description" (now an explicit heading, not just a bare
  paragraph), Features, Video Tour, Zillow/Redfin links, the combined **Ask
  Julia About This Property** form (`components/listing-inquiry-form.njk`
  — general question fields plus an "I'd also like to schedule a tour"
  checkbox that reveals Tour Type/Preferred Date/Preferred Time; this used
  to be two separate forms/sections, merged into one to keep the page
  shorter — see `src/_includes/js/listing-inquiry-form.js` for the reveal
  and quick-action wiring), map, mortgage calculator, a "Curious what your
  home is worth?" callout, and — new — a **Similar Properties** section
  (the other current listings, via the `similarListings` filter)

**Deliberately not replicated** from that reference page — each for a
concrete reason, not an oversight:

- **Price history and a "vs. area average" market-stats comparison** —
  these need real historical MLS transaction and market data. Fabricating
  numbers here would be exactly the kind of invented market stat this
  project's own rules (see `AGENTS.md`) already forbid for testimonials.
- **A granular MLS attribute taxonomy** (MLS#, county, zip, HOA fee,
  sewer/heating/roof/construction specifics, a fixed amenities checklist,
  etc.) — dozens of fields Julia would have to hand-enter and keep
  accurate without a real feed behind them; the existing free-text
  Features list already covers this at a scale a solo agent can sustain.
- **Gating full photos behind a forced account signup** — that reference
  site does this ("Resubscribe to see more photos!"); this site's photos
  stay fully visible to every visitor. Contact/valuation forms here are
  opt-in, not a login wall.

## How the language toggle works

The EN/ES buttons in the header (`src/_includes/components/header.njk`) are
powered by two scripts sharing one dictionary, `src/_data/i18n.json`
(`{ "key": { "en": "...", "es": "..." } }`). At build time
`src/i18n-dictionary.njk` turns it into one content-hashed script,
`/assets/js/i18n.<hash>.js` (defining `window.I18N_DATA`), which every page
loads just before `i18n-runtime.js` — so the ~50 KB dictionary is
downloaded once and cached rather than inlined into every page's HTML, and
its file name changes whenever `i18n.json` does:

- **`i18n-runtime.js`** loads first, before every other script, and just
  exposes `window.t(key, vars)` and `window.i18nLang()`. Any script that
  builds its own markup or messages at runtime — form status messages
  (`lead-form.js`, `newsletter.js`), the Compare table (`compare.js`), the
  Listings map's popups (`listings-map.js`), the mortgage calculator's
  "/mo" suffix, a save button's aria-label — calls `window.t(...)` rather
  than keeping its own copy of the dictionary-reading logic.
- **`i18n.js`** loads second and does the static-page work: any element
  with `data-i18n="key"` gets its text swapped on toggle; an input's
  `placeholder` uses `data-i18n-placeholder="key"` instead. Text a
  screen reader announces but a sighted visitor never sees (an
  `aria-label`, an iframe `title`) uses `data-i18n-attr="aria-label:key"`
  (several as `"aria-label:key;title:key2"`). Any of these can take
  `{name}`-style values from `data-i18n-vars='{"address": "..."}'`, built
  in Nunjucks as `{{ {address: listing.address} | dump }}` (not `| safe`).
  A `<time datetime="..." data-i18n-date>` is re-formatted in the current
  language, and a page's browser-tab title follows the toggle when its
  front matter sets `titleKey:` (usually the same key as its `<h1>`).

Either way, the choice is remembered per visitor via `localStorage` and
reapplied on every page load; a `lang:changed` event fires on every switch
so a runtime script (a Leaflet popup that's already open, a rendered
Compare table) can re-render in the new language without a page reload.

**What it translates:** essentially everything Claude/a developer writes
into this site's own templates — nav, footer, every form's labels/buttons/
status messages (including each one's honest "not connected yet" message),
and every static page: Home, About, Contact, Home Value, FAQ (including all
question/answer text — the FAQ is template content, not something Julia
edits live, so keeping it bilingual doesn't create an ongoing translation
burden), 404, Why Live in Las Cruces, Relocating, Mortgage Calculator, Compare, Privacy,
Fair Housing, Accessibility.

A handful of strings come from the CMS instead of the dictionary — the
homepage tagline, the About-page bio, and the RE/MAX franchise disclaimer
(`business.json`), the "How I Can Help" service cards (`services.json`,
`titleEs`/`descriptionEs`), each listing's short/full description, features
and open-house time (`blurbEs`/`descriptionEs`/`featuresEs`/`openHouseEs`),
each blog post's title and body (`titleEs`/`bodyEs` front matter,
rendered through the `markdown` filter), and each neighborhood guide's
`titleEs`/`summaryEs`/`highlightsEs`/`bodyEs` — because Julia writes all of
those through the CMS. Rather than auto-translating (and risking a Spanish version silently
drifting out of sync with an edited English one), each has an optional
`*Es` sibling field (`taglineEs`, `bioEs`, `disclaimerEs`) she can fill in
through the CMS; `macros/bilingual.njk` renders both as `data-i18n-lang`
siblings and lets the toggle pick one, falling back to showing the English
version in both languages if no Spanish one has been provided yet.

**What it deliberately does NOT translate:** testimonials (a client's own
words), and any CMS text whose Spanish field Julia leaves blank — that
falls back to the English. Nothing is machine-translated; a new listing or
post is only bilingual once she fills in its Spanish fields. The template chrome *around* that content
is still translated: the listing stats line ("3 bed · 2 bath · 1850 sqft"),
the listing inquiry form's pre-filled message, blog dates, and the
screen-reader labels on listing cards, maps, and the photo lightbox.
Addresses, names, Julia's license title, and the map's library/OpenStreetMap
credits stay as they are in both languages.

**Known limitation:** this is a client-side toggle, not separate `/es/`
pages — there's nothing here for a Spanish-language Google search to index.
It's a visitor-facing convenience, not an SEO strategy. If Julia later wants
Spanish content to actually rank in Spanish-language search, that needs
real translated pages at their own URLs, which is a bigger project than
this toggle.

**Adding a new translated string:**
- Static template text: add a `key` to `src/_data/i18n.json` with both
  `en` and `es` values, then add `data-i18n="key"` to the element in its
  template — but never put `data-i18n` directly on an element that also
  has non-text children (an `<input>`, a nested `<span>`), since applying a
  translation overwrites `textContent` and would silently delete them;
  wrap just the text in its own `<span data-i18n="...">` instead (see any
  existing form label for the pattern). When splitting a sentence across
  several spans/links for this reason, put any language-specific spacing
  or punctuation *inside* the translated string, not as literal characters
  between the tags in the template — English and Spanish don't always
  break the same way, and a fixed space or period in the template will be
  wrong for whichever language didn't need it there (see the comment in
  `src/privacy.njk`'s "Maps and location services" paragraph for a worked
  example of this biting once already).
- A runtime script's own message: add the key to `i18n.json`, then call
  `window.t("that.key")` (or `window.t("that.key", {name: "value"})` for a
  `{name}`-style placeholder) — don't touch the DOM directly with a
  hardcoded English string.
- Content from `business.json` (bio-like fields only): add a `*Es` field
  next to it, wire it through `{{ bilingual(en, es) }}` (see
  `macros/bilingual.njk`), and document the new field in `.pages.yml` and
  `CMS-GUIDE.md`.

## Local development

Needs Node 22 or newer (`.nvmrc`; `nvm use` picks it up).

```bash
npm install
npm start
```

## Hero image

The homepage photo (`src/index.njk`) is a `<picture>` with pre-sized width
variants committed under `src/_includes/img/hero/`: `realty-hero-640`,
`-1024` and `-1600` as both `.webp` and `.jpg`, plus the 1920px original
`realty-hero.jpg` and its `realty-hero.webp`. Browsers that support WebP
pick from the WebP `srcset`, others from the JPG one (`sizes="100vw"`), so
a phone downloads a ~30–70 KB file instead of the ~400 KB original.
`realty-hero.jpg` is also the social-preview `og:image`, so keep that name.

To swap the photo, replace `realty-hero.jpg` (1920px wide) and regenerate
the other seven files with sharp at the same widths (WebP quality ~75, JPG
quality ~78 with mozjpeg), keeping the `width`/`height` attributes in
`src/index.njk` in line with the new photo's aspect ratio. Because every
JPG there has a `.webp` sibling, the CI image step
(`scripts/optimize-media.mjs`) leaves them alone instead of converting them
a second time. Every other image under `img/` gets a WebP copy in CI, with
its longest edge capped at 1600px (and is kept as-is if the WebP would be
larger).

## Caching

GitHub Pages serves every file with `Cache-Control: max-age=600` and
doesn't let a site change that. So that a deploy never pairs new HTML with
a stale CSS or JS file from the previous one, the stylesheet and the
translation dictionary carry a content hash in their file names, every
`/js/` script URL gets a `?v=<content hash>` (the `versionedAsset` filter
in `eleventy.config.cjs`), and Leaflet lives under a version-numbered
folder. The same hashes make far-future/immutable caching safe once the
site moves behind a CDN that can set that header.

## Deploy

Pushing to `main` runs `.github/workflows/build-deploy.yml`, which builds
the site and deploys it to GitHub Pages automatically.
