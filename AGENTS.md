# AGENTS.md

Instructions for AI coding assistants (Claude Code, Copilot, etc.) working in this repo.
This file describes **this specific client site**, cloned from `client-site-starter`.
Keep it up to date as the site diverges from the template.

## Commands

- **Dev**: `npm start` (runs Sass + Eleventy with hot reload at http://localhost:8080/;
  writes generated pages to `dev/`, serves images/CSS/fonts straight from `src/`, and
  cleans `dev/` and `docs/` on startup and shutdown)
- **Build**: `npm run build` (cleans output, compiles Sass, builds the Eleventy site with
  original, unoptimized media into `docs/`)
- **CI build**: `npm run build:ci` (GitHub Actions only — runs `npm run build`, then
  `scripts/optimize-media.mjs`: every JPG/PNG under `docs/img/` gets a WebP copy with
  its longest edge capped at 1600px, and `src`/`srcset` references in the HTML are
  rewritten to it. It skips any image that already has a `.webp` sibling (and leaves
  its references alone) and any image whose WebP would be larger than the original)
- **Node**: 22 or newer (`.nvmrc`, `engines` in `package.json`; CI uses 22)

## Architecture

- **SSG**: Eleventy (11ty) v3, static output, no server runtime
- **Input**: `src/` — Markdown and Nunjucks (`.njk`) templates
- **Dev output**: `dev/` (generated pages only; removed when `npm start` stops)
- **Production output**: `docs/` (generated, not committed; built in CI, deployed via
  GitHub Actions to GitHub Pages)
- **Templates**: Nunjucks for layouts and pages; Markdown for blog posts
- **Styling**: Sass, compiled from `src/_includes/css/index.scss` to a content-hashed,
  cache-busted `index.<hash>.css` (see `assetPaths` in `eleventy.config.cjs`). Module
  system only: each partial starts with `@use "variables" as *;` (plus `@use "sass:color";`
  where it needs `color.adjust`/`color.scale`), and `index.scss` `@use`s them in output
  order. No `@import` and no global color functions (`darken()` etc.) — `npm run sass`
  compiles with zero deprecation warnings; keep it that way.
- **Asset cache-busting**: the stylesheet (`index.<hash>.css`) and the EN/ES dictionary
  (`/assets/js/i18n.<hash>.js`) carry a content hash in their file names; every `/js/*.js`
  script tag in `base.njk` goes through the `versionedAsset` filter (`?v=<content hash>`);
  self-hosted Leaflet lives under a versioned `/assets/leaflet-<version>/` folder. Add any
  new `/js/` script through `versionedAsset` too, so a deploy never mixes new HTML with
  old JS. Note GitHub Pages always sends `Cache-Control: max-age=600` and can't be told
  to cache "far-future/immutable" — today the hashes mean a deploy is picked up as a
  whole; the long-lived caching only pays off once the site sits behind a CDN that can
  set that header.
- **Hero image**: `src/index.njk` serves the homepage photo through a `<picture>` with
  pre-sized width variants committed under `src/_includes/img/hero/`
  (`realty-hero-{640,1024,1600}.{webp,jpg}` plus the 1920px `realty-hero.jpg`/`.webp`),
  `sizes="100vw"`, `fetchpriority="high"`. `realty-hero.jpg` stays the `og:image`.
  Replacing the photo means regenerating all eight files with sharp (see README.md's
  "Hero image").
- **Content editing**: Pages CMS (`.pages.yml`) — the client edits structured content
  (posts, listings, services, testimonials, business info) through a GitHub-authenticated
  web UI with no code exposure. See `CMS-GUIDE.md` for the client-facing walkthrough.
  The FAQ, mortgage calculator defaults, and Home Value/Privacy page copy are template
  content, not CMS-managed — editing those needs a code change.
- **Data**: `src/_data/business.json` holds the agent's real name, brokerage, contact
  info (`phoneCell`/`phoneOffice`, not a single `phone` field), license text and number
  (`license`/`licenseNumber`), RE/MAX disclaimer, and social links — taken from Julia's
  actual business card and her RE/MAX Classic Realty broker profile, not an intake
  worksheet placeholder. Reference it in templates rather than hardcoding business details.
  `src/_data/i18n.json` holds the English/Spanish dictionary for the language toggle —
  see the "Language toggle" bullet below.
- **Eleventy filters** (all in `eleventy.config.cjs`): `slugify`, `listingsWithSlugs`
  (adds a precomputed `slug` to each listing, used by the `#listings-data` JSON island
  in `base.njk` — rendered only on `/listings/` and `/compare/`, the pages whose scripts
  read it), `galleryImages` (combines a listing's cover `image` + `images` into
  one gallery array), `embedVideoUrl` (normalizes a YouTube/Vimeo URL to an embed src),
  `businessSchema`/`listingSchema`/`faqSchema`/`breadcrumbSchema` (JSON-LD builders).
- **Client-side scripts needing the pathPrefix**: any script that builds a link at
  runtime (recently-viewed.js, compare.js) can't rely on html-base-plugin's build-time
  href rewriting — it isn't HTML the plugin ever sees. Use `window.SITE_BASE` (set
  inline in `base.njk` from the `sitePathPrefix` global) to prefix those links. Getting
  this wrong silently double- or zero-prefixes the link; it's bitten this project before.
- **Shared listing-card markup**: `macros/listing-card.njk`'s `listingCard(listing,
  options)` is the one copy of the `.listing-card` grid markup, used by the homepage's
  "Featured Listings", the full `/listings/` grid, and a listing's own "Similar
  Properties" — these three used to each carry their own near-identical copy, which had
  already drifted out of sync. `options` toggles what differs per call site (`showSave`,
  `showNewTag`, `showOpenHouse`, `showLocation`, `showBlurb`, `filterAttrs`,
  `placeholderSeed`) — see that file's own comment before adding a fourth listing-card
  call site or changing the markup, so all three don't need editing separately again.
- **Shared listings-data/localStorage helpers**: `src/_includes/js/site-data.js` (loads
  first, before i18n) exposes `window.getListingsData()` (parses the `#listings-data`
  JSON island — used by `compare.js`, `listings-map.js`, `recently-viewed.js`'s strip;
  returns `[]` on pages without the island, so add a page to the island's
  `{% if page.url == ... %}` in `base.njk` if a new script there needs the data) and
  `window.readJSONArray`/`writeJSONArray` (a JSON array in localStorage with silent
  failure in private mode/disabled storage/quota — used by `saved-listings.js` and
  `recently-viewed.js`). Add to these rather than re-inlining the same parse/try-catch
  in a new script.
- **Lead-capture forms**: any form collecting visitor contact info uses the shared
  `src/_includes/js/lead-form.js` handler via `data-lead-form` + `data-endpoint` +
  `data-not-connected-key`/`data-success-key` (i18n.json keys, looked up through
  `window.t()` so the message respects the language toggle — `data-message-vars` for
  a `{name}`-style substitution) + a `[data-lead-form-status]` element — see
  `contact-form.njk` or `home-value.njk` for the pattern. Don't duplicate its
  validate/submit/honesty logic in a new one-off script, and don't hardcode an English
  message string into a form's markup — add a dictionary key instead (see README.md's
  "How the language toggle works").
  While a form isn't connected, submitting does NOT reset it: `lead-form.js` (and
  `newsletter.js`) show the not-connected message plus Call / Text / Email links built by
  `window.renderContactFallback` (in `site-data.js`), with the mailto: subject/body
  prefilled from what the visitor typed (`data-mail-subject` on the form, `{fieldName}`
  placeholders). The phone/email come from `window.SITE_CONTACT` (set in `base.njk` from
  `business.json`) — never hardcode them. A muted `[data-lead-form-note]` line above the
  submit button ("call or text is fastest") is un-hidden only while there's no real
  endpoint. The header has a Call/Text pill (`.site-header__call`) at all widths, and
  the footer and listing agent card carry `sms:` links beside the phone numbers.
- **Design tokens & fonts**: colors (`$color-bg`/`$color-surface`/`$color-sand`/
  `$color-dark`…), radii (`$radius-sm/md/lg/pill`), and shadows (`$shadow-sm/md`) live in
  `src/_includes/css/variables.scss` — use them rather than new literal values. Fonts
  (Fraunces headings, Inter body) are self-hosted from `@fontsource-variable/*` via a
  passthrough in `eleventy.config.cjs` and `@font-face` in `global.scss`; don't switch to a
  Google Fonts `<link>` (a third-party service the Privacy Notice doesn't list — it
  names only the maps). The header is sticky (`html { scroll-padding-top }` in `global.scss` keeps
  anchors clear of it) and collapses to the menu button below 72rem — the Spanish nav
  labels need that much room on one line, so re-check both languages if you add a nav item.
  The open mobile menu is capped to the space under the header bar and scrolls on its
  own (`max-height` from the `--nav-offset` that `nav.js` measures, `overflow-y: auto`,
  `overscroll-behavior: contain`); `nav.js` also closes it on Escape (focus returns to
  `#nav-toggle`) and when focus moves to something outside the header, and keeps
  `aria-expanded` in sync. Anything new you add inside the header stays "in" the menu
  for that focus check. The EN/ES buttons are named "EN, English"/"ES, Español"
  (`aria-label` + `lang`) — fixed in each language's own name, not translated, and
  starting with the visible text so voice control can target it (WCAG 2.5.3).
- **Reduced motion**: `global.scss` ends with a `prefers-reduced-motion: reduce` block
  that zeroes transitions/animations and cancels the hover "lift" (`translateY`) on
  cards and buttons by selector name. Add any new hover-lift selector to that list.
- **Photo lightbox**: `listing-detail.njk`'s `#lightbox` is a native `<dialog>` opened
  with `showModal()` by `gallery.js` (the browser traps focus and handles Escape; the
  scrim is `.lightbox::backdrop`). Focus goes to Close on open and back to the main
  photo button on close; Left/Right arrows step photos; alt text is
  `gallery.photoAlt` ("Photo 2 of 8, <address>"), set at runtime and re-set on
  `lang:changed` (so not via `data-i18n-attr`, whose cached English would fight it).
  Photo URLs come from each thumbnail's own `<img src>` (pathPrefixed/WebP-rewritten at
  build), not its `data-src`.
- **Print styles**: `src/_includes/css/print.scss` hides chrome/interactive widgets on
  `listing-detail.njk` for a clean printable flyer. If you rename or add a class there
  (a new interactive block, a new nav item, etc.), update the hide-list in that file too.
- **Address autocomplete**: `src/_includes/js/address-autocomplete.js` wires Google's
  Places Autocomplete onto any `[data-address-autocomplete]` input (currently just the
  Home Value form's address field — see README.md's "Address autocomplete" section for
  why the Listings/404 search boxes don't get it). Reads the key from
  `window.GOOGLE_MAPS_API_KEY`, set in `base.njk` from the `googleMapsApiKey` global data
  (an env var, `GOOGLE_MAPS_API_KEY` — never hardcode a real key into `eleventy.config.cjs`
  or a template). No key, no script load — the field just stays a plain input.
- **Language toggle**: `src/_includes/js/i18n-runtime.js` (loads first; exposes
  `window.t(key, vars)` / `window.i18nLang()` from `window.I18N_DATA`, which the
  content-hashed `/assets/js/i18n.<hash>.js` script — built from `src/_data/i18n.json` by
  `src/i18n-dictionary.njk`, loaded right before it — defines; the dictionary is no longer
  inlined into every page) and
  `src/_includes/js/i18n.js` (loads second; applies `[data-i18n]`/`[data-i18n-placeholder]`/
  `[data-i18n-lang]`, plus `data-i18n-attr`/`data-i18n-vars`/`data-i18n-date` and a
page's `titleKey` front matter — see README.md — to the DOM) power the EN/ES buttons in the header, backed by the flat
  dictionary at `src/_data/i18n.json`. Any script that builds its own markup or messages at
  runtime (`lead-form.js`, `newsletter.js`, `saved-listings.js`, `share-listing.js`,
  `mortgage-calculator.js`, `compare.js`, `listings-map.js`) calls `window.t(...)` rather than
  re-reading the dictionary itself, and listens for the `lang:changed` event (dispatched by
  `i18n.js` on every switch) to re-render if it has something already on screen. The choice
  persists per visitor via `localStorage`. It covers this site's own template chrome and
  every static page (including the full FAQ Q&A and Privacy, both template content Julia
  doesn't edit live) — but never CMS-authored content through the dictionary. Instead,
  CMS text gets an optional Julia-written `*Es` sibling field —
  `business.json`'s `tagline`/`bio`/`disclaimer`, each service's `titleEs`/`descriptionEs`,
  each listing's `blurbEs`/`descriptionEs`/`featuresEs`/`openHouseEs`, and each blog post's
  `titleEs`/`bodyEs` front matter (rendered with the `markdown` filter) — with the English
  shown in both languages whenever one is blank. Testimonials are the one exception (a
  client's quote shouldn't be re-worded). They're rendered via `{{ bilingual(en, es) }}`
  (`macros/bilingual.njk`) — see README.md before adding another one. See README.md's "How
  the language toggle works" before adding any new translated string — in particular, never
  put `data-i18n` on an element that also has non-text children (an `<input>`, a nested
  `<span>`), and never put a fixed separator character between two translated tags in a
  template (put it inside whichever language's string needs it — see the comment in
  `src/privacy.njk`'s "Maps and location services" paragraph). Reuse an existing key
  (`nav.home`, `form.email`, `common.julia`, etc.) before adding a new one for the same word.
- **Neighborhood guides & relocation**: `src/neighborhoods/*.md` is a CMS collection
  (`.pages.yml` "Neighborhood Guides"; `neighborhoods` collection in
  `eleventy.config.cjs`, sorted by each file's `order`), rendered by
  `layouts/neighborhood.njk` at `/neighborhoods/<slug>/`, listed at `/neighborhoods/`
  (`src/neighborhoods.njk`) and — first three — on the homepage, both through
  `macros/neighborhood-card.njk`. `/relocating/` (`src/relocating.njk`) is template
  content on `relocate.*` i18n keys. Both are written to fair-housing norms: describe
  places, housing, and amenities, never who lives there (no "great for families",
  "popular with retirees"); keep distances rounded ("about", "roughly"); and point to
  the official source for anything that changes (MVD deadlines, school boundaries)
  instead of stating it. Don't add school ratings, crime stats, or price/market
  figures — same rule as the no-invented-stats items under "What NOT to do".
- **Listing tabs**: `justListed` (boolean) and `openHouse` (string) on a listing power
  the "All"/"Just Listed"/"Open Houses" buttons on `/listings/` (`src/_includes/js/listings-filter.js`)
  and the "New" tag / open-house banner on its cards and detail page. Both are manual
  flags, same spirit as `isSample` — nothing expires or clears itself automatically.
  Despite the `listings-tabs` class names, these are a `role="group"` of toggle buttons
  (`aria-pressed`, styled on `[aria-pressed="true"]`), not ARIA tabs — they filter the one
  grid rather than switch tab panels, so don't add `role="tab"` back without real
  tabpanels and arrow-key handling. After a filter change `apply()` writes a translated
  count (`listings.countShown`/`countShownOne`/`countNone`) into the sr-only
  `role="status"` `#listings-count` (debounced 400ms for the search box; never on plain
  page load). The map is a labeled `role="region"` with a focus-revealed "Skip map" link
  (`#listings-map-skip`, hidden by `listings-map.js` when there's nothing to map).
- **All-listings map**: `src/_includes/js/listings-map.js` (Leaflet + OpenStreetMap
  tiles, no API key) renders a pin for every listing with `lat`/`lng` set, on
  `/listings/` only — its `<script>`/`<link>` tags are gated behind
  `{% if page.url == "/listings/" %}` in `base.njk` so no other page pays for the
  ~150KB library. Leaflet is self-hosted: the `leaflet` npm dependency's `dist/` files
  are passed through to `/assets/leaflet-<version>/` (`leafletDir` in
  `eleventy.config.cjs`) — no unpkg/CDN request. If Leaflet fails to load, the script
  hides the map container instead of leaving an empty box. It listens for the `listings:filtered` CustomEvent
  (`listings-filter.js` dispatches it at the end of every `apply()`) to keep pins in
  sync with the page's own filters, and for `lang:changed` (`i18n.js` dispatches it
  from `applyAll()`) to re-translate open popups. Adding a new script that filters or
  translates listings should plug into these same two events rather than re-deriving
  visibility or language state on its own.
- **Listing detail layout**: `src/listing-detail.njk` is modeled on a real MLS-style
  listing page (see README.md's "Listing detail page layout" for the reasoning and
  what was deliberately left out). `similarListings` (`eleventy.config.cjs`) picks up
  to 3 other listings for the "Similar Properties" section — it's a plain `.filter`
  + `.slice`, not a real similarity ranking; don't over-engineer it into one without a
  real signal (price/beds/location) to rank on. The "Your Agent" mini-card
  (`components/listing-agent-card.njk`) reuses `business.*` — don't hardcode agent
  details there or anywhere else that could instead reference the data file.
  `.listing-detail` itself uses the site's full `$max-width` (72rem), not a narrower
  reading-width column — matches the wide, low-whitespace layout of the reference MLS
  page this was modeled on. The photo, attributes grid, and Similar Properties grid all
  benefit from that width; the lead-capture form, the agent card, and the quick-action
  buttons cap their own width instead (`.contact-form`'s existing 34rem,
  `.listing-agent-card`'s 26rem, `.listing-detail__quick-action`'s 16rem flex-basis) so
  they don't get stretched into oversized single-column controls. Don't remove those
  per-element caps to "simplify" the CSS — that's what caused the original whitespace
  complaint's opposite failure mode.
- **Combined inquiry/tour form**: `components/listing-inquiry-form.njk` carries both the
  general "Ask Julia" fields and the "Schedule a Tour" fields (Tour Type/Preferred
  Date/Preferred Time) in one `<form>`, kept short by default behind an "I'd also like
  to schedule a tour" checkbox — these used to be two separate forms/sections
  (`listing-inquiry-form.njk` + a since-deleted `tour-form.njk`), merged into one to make
  the page shorter. `src/_includes/js/listing-inquiry-form.js` toggles the tour fields'
  `hidden` state on that checkbox, and also lets any `[data-reveal-tour]` link (the
  page's "Request a Showing" quick-action button) check the box and reveal the fields on
  click. Don't split this back into two forms without also reverting the quick-action
  buttons, which both point at the merged form's single `#ask-about-listing` anchor now.
- **SEO titles and site origin**: `seoTitle` (optional front matter, used verbatim as
  `<title>`/`og:title`) and `seoTitleEs` (full Spanish title, swapped in by `i18n.js`
  via `data-i18n-title-full-es`; without it a `seoTitle` page stays English in Spanish
  mode). Neighborhood guides compute both in `neighborhoods.json`. The site origin is
  defined once, in `eleventy.config.cjs` (`siteOrigin` + `sitePathPrefix` -> `siteUrl`,
  all exposed as globals); sitemap, feed, robots.txt and JSON-LD use them, so never hardcode
  the host. Adding a domain: set `siteOrigin`, set `sitePathPrefix` to `""`, add and pass
  through a `CNAME` (full steps in README.md's "SEO" section). `robots.txt` is ignored on
  a GitHub Pages project path.
- **Deployment**: pushes to `main` build the site and deploy to GitHub Pages;
  pull requests run the build to catch errors but do not deploy.

## Code style

- 2-space indentation, LF line endings, trim trailing whitespace, UTF-8 (per `.editorconfig`)
- Template formats: `.md`, `.njk`, `.html`
- Dates: UTC, Luxon filters `readableDate` (display) / `htmlDateString` (machine-readable)
- Passthrough assets live under `src/_includes/{img,favicons}`; don't reference images
  from anywhere else or the build won't copy them
- Don't hardcode content that a non-technical client might want to change — put it in
  `src/_data/` or a Pages CMS collection instead

## Adding a new page

1. Create `src/<page-name>.njk` with front matter `layout: layouts/page.njk`
2. Add it to `src/_data/navigation.json` if it belongs in the nav
3. If the client should be able to edit its content, add a matching entry to `.pages.yml`

## Adding a new content type to the CMS

1. Add a `collection` block to `.pages.yml` (see the `posts` entry as a template)
2. Create the corresponding Nunjucks layout under `src/_includes/layouts/`
3. Add a listing/index template if the content type needs its own index page
4. Document the new field set in `CMS-GUIDE.md` in plain language for the client

## What NOT to do

- Don't commit `dev/` or `docs/` — both are build output
- Don't add a runtime backend/server — this is a static site by design
- Don't remove the `assetPaths` content-hashing, the `i18nAssetPath` hash, or the
  `versionedAsset` `?v=` on scripts — they keep a deploy from mixing new HTML with
  cached old CSS/JS, and make far-future/immutable caching safe once a CDN that can set
  it sits in front (GitHub Pages itself can't; it always sends `max-age=600`)
- Don't remove the Equal Housing Opportunity statement or the "independently owned
  and operated" disclaimer from the footer (`components/footer.njk`) — both are
  standard elements of real-estate marketing; check with Julia's broker before
  touching either
- Don't invent fake testimonials or market stats under Julia's real name.
  `testimonials.json` starts empty on purpose — leave it empty (the homepage
  already skips the section when it's empty) until real ones exist
- `listings.json` ships with 4 example properties, each `isSample: true` with no
  `image` (so they render an illustrated placeholder + a visible "Sample" badge and
  get `noindex`ed — see `src/listing-detail.njk`). Don't strip the `isSample` flag,
  the placeholder fallback, or the noindex logic — a real listing is added by setting
  `isSample: false` and a real `image`, not by editing a sample in place to look real
- Don't claim the newsletter, contact, Home Value, or listing inquiry forms are
  "connected" or remove their `data-endpoint`/`data-not-connected-key` checks
  (`newsletter.js` and the shared `lead-form.js`) until a real backend is wired up
- Don't add the official RE/MAX logo graphic without it being supplied directly by
  RE/MAX/the broker — see README.md
- Don't auto-translate CMS-authored content or translate it anywhere but its optional
  `*Es` sibling fields above — there's no translation pipeline
  for content that changes as often as those do; it stays in whatever language Julia
  wrote it in, same as any real i18n setup with a single-language content source
- Don't add a fabricated price-history timeline or a "vs. area average" market-stats
  comparison to `listing-detail.njk` — real MLS-style listing pages show these, but
  doing it here without real historical/market data would be exactly the kind of
  invented market stat this file already forbids for testimonials (see above)
- Don't gate this site's listing photos behind a forced signup/login, even though the
  broker-site listing page this layout is modeled on does — every form here is opt-in
- Don't add a full MLS attribute taxonomy (MLS#, county, zip, HOA fee, sewer/heating/
  roof specifics, a fixed amenities checklist) to a listing either — dozens of fields
  Julia would have to hand-enter with no real feed behind them; the free-text
  `features` list is the sustainable equivalent for a solo agent without an MLS feed
- Don't let `README.md`, `AGENTS.md`, or `CMS-GUIDE.md` drift from reality — this repo
  has a history of going several feature commits without a docs update; when you add or
  change a page/feature, update the relevant doc in the same batch of work, not later
