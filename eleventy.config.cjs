const { DateTime } = require("luxon");
const { createHash } = require("node:crypto");
const { readFileSync, existsSync } = require("node:fs");
const pluginRss = require("@11ty/eleventy-plugin-rss").default;
const pluginNavigation = require("@11ty/eleventy-navigation");
const markdownIt = require("markdown-it");
const markdownItAnchor = require("markdown-it-anchor");
const sitemap = require("@quasibit/eleventy-plugin-sitemap");

const isProduction = process.env.ELEVENTY_ENV === "production";
const outputDirectory = isProduction ? "docs" : "dev";

// Content-address an asset so production caching can be immutable and
// far-future without ever serving a stale file after a deploy.
function contentHash(filePath) {
  if (!existsSync(filePath)) return "dev";
  return createHash("sha256").update(readFileSync(filePath)).digest("hex").slice(0, 12);
}

// Note: GitHub Pages itself can't set a far-future/immutable Cache-Control
// header (it always sends max-age=600), so today these hashes mainly
// guarantee a deploy never pairs new HTML with a stale cached file; the
// long-lived caching pays off once the site sits behind a CDN that can.
const assetFiles = {
  stylesheet: "src/_includes/css/index.css",
  i18n: "src/_data/i18n.json",
};
const assetPaths = {
  stylesheet: `/assets/css/index.${contentHash(assetFiles.stylesheet)}.css`,
};

// Leaflet (the /listings/ map) is self-hosted out of node_modules rather than
// loaded from a CDN — see the passthrough below. The version is part of the
// path so upgrading the package busts any cached copy.
const leafletVersion = JSON.parse(readFileSync("node_modules/leaflet/package.json", "utf8")).version;
const leafletDir = `/assets/leaflet-${leafletVersion}`;

// "/js/nav.js" → "/js/nav.js?v=<content hash>". Scripts under /js/ keep
// stable filenames (they're plain passthrough copies), so the query string
// is what makes a deploy's HTML fetch that deploy's JS instead of a copy
// cached from the previous one. Cached per build in production; recomputed
// on every render in dev so an edited script is picked up by hot reload.
const versionCache = new Map();
function versionedAsset(urlPath) {
  const match = /^\/js\/([\w.-]+\.js)$/.exec(urlPath || "");
  if (!match) return urlPath;
  if (isProduction && versionCache.has(urlPath)) return versionCache.get(urlPath);
  const versioned = `${urlPath}?v=${contentHash(`src/_includes/js/${match[1]}`)}`;
  if (isProduction) versionCache.set(urlPath, versioned);
  return versioned;
}

// ONE source of truth for where the site lives. Changing domains is an edit to
// these two constants (plus the CNAME + pathPrefix steps in README.md's
// "Adding a custom domain"):
//   siteOrigin     — scheme + host, no path, no trailing slash
//   sitePathPrefix — "" on its own domain, "/repo-name" on a GitHub Pages
//                    project URL (no trailing slash)
// Everything else derives from them: `siteUrl` (canonical links, Open Graph,
// JSON-LD, sitemap, feed, robots.txt) and the `pathPrefix` Eleventy returns
// below, which html-base-plugin uses to rewrite root-relative hrefs/src.
const siteOrigin = "https://sebastiansells13-bot.github.io";
// Exposed as global data so base.njk can hand it to client-side scripts as
// `window.SITE_BASE`. JS-constructed URLs (recently-viewed, compare) build
// links from data read out of localStorage at runtime, so they can't rely
// on html-base-plugin's build-time rewriting the way server-rendered hrefs
// do — they need this to prefix their own links correctly.
const sitePathPrefix = "/julia-ketsaa-remax";
// Absolute site URL (origin + pathPrefix), no trailing slash.
const siteUrl = `${siteOrigin}${sitePathPrefix}`;

// Powers the "What's My Home Worth?" address autocomplete
// (src/_includes/js/address-autocomplete.js) via the Google Maps
// JavaScript API's Places library. Read from the environment rather than
// hardcoded so the key never has to be committed to this public repo — set
// it as a GOOGLE_MAPS_API_KEY repository secret for CI builds (see
// .github/workflows/build-deploy.yml) or export it locally before
// `npm start`. Left empty, the address field just behaves as a plain text
// input — no key, no script load, no broken page.
const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY || "";

// Shared with the "slugify" template filter below — pulled out to a plain
// function so listingsWithSlugs (also below) can reuse the exact same
// logic when precomputing slugs for the client-side JSON data island,
// instead of a second implementation drifting out of sync in JS.
function slugify(str) {
  if (!str) return "";
  return str
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPlugin(pluginNavigation);
  // Note: @quasibit/eleventy-plugin-sitemap builds <loc> via `new URL(page.url,
  // hostname)`, which drops any path segment in `hostname` (root-relative
  // page.url resolves against the origin only) — fine once this site is on
  // its own domain, but wrong while it's parked at a GitHub Pages project
  // URL. See src/sitemap.xml.njk, which builds the sitemap manually instead
  // of using this plugin's hostname, for that reason.
  eleventyConfig.addPlugin(sitemap, {
    sitemap: {
      hostname: siteOrigin,
    },
  });

  eleventyConfig.setUseGitIgnore(false);
  eleventyConfig.ignores.add("**/.DS_Store");
  eleventyConfig.watchIgnores.add("**/.DS_Store");
  eleventyConfig.setDataDeepMerge(true);
  eleventyConfig.addGlobalData("assetPaths", assetPaths);
  // The EN/ES dictionary (src/_data/i18n.json), emitted once as a
  // content-hashed script (src/i18n-dictionary.njk) instead of being inlined
  // into every page — a function so watch-mode rebuilds re-hash it.
  eleventyConfig.addGlobalData("i18nAssetPath", () => `/assets/js/i18n.${contentHash(assetFiles.i18n)}.js`);
  eleventyConfig.addGlobalData("leafletDir", leafletDir);
  eleventyConfig.addGlobalData("siteUrl", siteUrl);
  eleventyConfig.addGlobalData("siteOrigin", siteOrigin);
  eleventyConfig.addGlobalData("sitePathPrefix", sitePathPrefix);
  eleventyConfig.addGlobalData("googleMapsApiKey", googleMapsApiKey);

  eleventyConfig.addLayoutAlias("page", "layouts/page.njk");
  eleventyConfig.addLayoutAlias("post", "layouts/post.njk");

  eleventyConfig.addFilter("readableDate", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("dd LLL yyyy")
  );

  // https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string
  eleventyConfig.addFilter("htmlDateString", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("yyyy-LL-dd")
  );

  eleventyConfig.addFilter("head", (array, n) => {
    if (n < 0) return array.slice(n);
    return array.slice(0, n);
  });

  eleventyConfig.addFilter("slugify", slugify);
  eleventyConfig.addFilter("versionedAsset", versionedAsset);

  // During `npm start`, serve source images directly instead of copying
  // them into `dev/` on every rebuild. Production media is optimized by
  // the CI pipeline (scripts/optimize-media.mjs) after Eleventy runs.
  eleventyConfig.setServerPassthroughCopyBehavior("passthrough");
  eleventyConfig.addPassthroughCopy({ "src/_includes/img": "img" });
  eleventyConfig.addPassthroughCopy({ "src/_includes/js": "js" });
  eleventyConfig.addPassthroughCopy({
    [assetFiles.stylesheet]: assetPaths.stylesheet.slice(1),
  });
  eleventyConfig.addPassthroughCopy({ "src/_includes/favicons": "favicons" });
  // Self-hosted variable fonts (OFL-1.1), straight out of node_modules so no
  // binary font files live in the repo — see the @font-face rules in
  // src/_includes/css/global.scss. Latin subset only (covers Spanish).
  eleventyConfig.addPassthroughCopy({
    "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2":
      "assets/fonts/inter-latin-wght-normal.woff2",
    "node_modules/@fontsource-variable/fraunces/files/fraunces-latin-standard-normal.woff2":
      "assets/fonts/fraunces-latin-standard-normal.woff2",
  });
  // Self-hosted Leaflet (BSD-2-Clause), same idea: no third-party CDN
  // request. leaflet.css finds its control/marker images through the
  // relative images/ folder, so that's copied alongside it.
  eleventyConfig.addPassthroughCopy({
    "node_modules/leaflet/dist/leaflet.js": `${leafletDir.slice(1)}/leaflet.js`,
    "node_modules/leaflet/dist/leaflet.js.map": `${leafletDir.slice(1)}/leaflet.js.map`,
    "node_modules/leaflet/dist/leaflet.css": `${leafletDir.slice(1)}/leaflet.css`,
    "node_modules/leaflet/dist/images": `${leafletDir.slice(1)}/images`,
  });
  eleventyConfig.addPassthroughCopy(".nojekyll");
  // No CNAME yet — this deploys to the GitHub Pages project URL until Julia
  // has a real domain. Once she does: add a CNAME file with that domain,
  // pass it through here, and set sitePathPrefix (top of this file) to "".

  let markdownLibrary = markdownIt({
    html: true,
    breaks: true,
    linkify: true,
  }).use(markdownItAnchor, {
    permalink: markdownItAnchor.permalink.headerLink({ class: "direct-link", symbol: "#" }),
  });
  eleventyConfig.setLibrary("md", markdownLibrary);
  // For Markdown/rich-text stored in front matter rather than a file body —
  // a blog post's optional Spanish `bodyEs` (see layouts/post.njk).
  eleventyConfig.addFilter("markdown", (str) => (str ? markdownLibrary.render(str) : ""));

  eleventyConfig.addShortcode("year", () => `${new Date().getFullYear()}`);

  // Neighborhood guides (src/neighborhoods/*.md, CMS-editable), in the
  // `order` Julia sets in each guide's front matter.
  eleventyConfig.addCollection("neighborhoods", (collectionApi) =>
    collectionApi
      .getFilteredByGlob("src/neighborhoods/*.md")
      .sort((a, b) => (a.data.order ?? 999) - (b.data.order ?? 999))
  );

  // Renders business.json as a schema.org RealEstateAgent JSON-LD block.
  // Missing/empty fields are dropped automatically by JSON.stringify.
  eleventyConfig.addFilter("businessSchema", (business, absoluteSiteUrl) => {
    const sameAs = Object.values(business.social || {}).filter(Boolean);
    const schema = {
      "@context": "https://schema.org",
      "@type": "RealEstateAgent",
      name: business.name,
      jobTitle: business.title,
      description: business.tagline,
      url: `${absoluteSiteUrl}/`,
      image: business.photo ? `${absoluteSiteUrl}${business.photo}` : undefined,
      telephone: business.phoneCell,
      email: business.email,
      identifier: business.licenseNumber,
      address: {
        "@type": "PostalAddress",
        streetAddress: business.streetAddress,
        addressLocality: business.addressLocality,
        addressRegion: business.addressRegion,
        postalCode: business.postalCode,
        addressCountry: "US",
      },
      // Towns Julia serves: Las Cruces, Mesilla (it has its own neighborhood
      // guide) and the county they sit in.
      areaServed: [
        { "@type": "City", name: "Las Cruces", containedInPlace: { "@type": "State", name: "New Mexico" } },
        { "@type": "City", name: "Mesilla", containedInPlace: { "@type": "State", name: "New Mexico" } },
        { "@type": "AdministrativeArea", name: "Doña Ana County", containedInPlace: { "@type": "State", name: "New Mexico" } },
      ],
      // The brokerage she hangs her license with. Office phone and address
      // come from business.json (it stores only one address).
      parentOrganization: {
        "@type": "Organization",
        name: "RE/MAX Classic Realty",
        telephone: business.phoneOffice,
        address: {
          "@type": "PostalAddress",
          streetAddress: business.streetAddress,
          addressLocality: business.addressLocality,
          addressRegion: business.addressRegion,
          postalCode: business.postalCode,
          addressCountry: "US",
        },
      },
    };
    if (sameAs.length) schema.sameAs = sameAs;
    return JSON.stringify(schema, null, 2);
  });

  // Renders a single listing as a schema.org RealEstateListing JSON-LD
  // block. Only matters once real (indexable) listings exist — sample
  // listings carry noindex, so crawlers skip these pages entirely anyway.
  eleventyConfig.addFilter("listingSchema", (listing, absoluteSiteUrl, slug) => {
    const priceNumber = parseFloat(String(listing.price || "").replace(/[^0-9.]/g, "")) || undefined;
    const availabilityByStatus = {
      "For Sale": "https://schema.org/InStock",
      Pending: "https://schema.org/LimitedAvailability",
      Sold: "https://schema.org/SoldOut",
    };
    // Other places this same property is listed (Zillow, Redfin) — both optional.
    const sameAs = [listing.zillowUrl, listing.redfinUrl].filter(Boolean);
    const schema = {
      "@context": "https://schema.org",
      "@type": "RealEstateListing",
      name: [listing.address, listing.location].filter(Boolean).join(", "),
      description: listing.blurb,
      url: `${absoluteSiteUrl}/listings/${slug}/`,
      sameAs: sameAs.length ? sameAs : undefined,
      about: {
        "@type": "SingleFamilyResidence",
        name: listing.address,
        address: {
          "@type": "PostalAddress",
          streetAddress: listing.address,
          addressLocality: listing.location,
        },
        numberOfBedrooms: listing.beds,
        numberOfBathroomsTotal: listing.baths,
        floorSize: listing.sqft
          ? { "@type": "QuantitativeValue", value: listing.sqft, unitCode: "FTK" }
          : undefined,
      },
      offers: priceNumber
        ? {
            "@type": "Offer",
            price: priceNumber,
            priceCurrency: "USD",
            availability: availabilityByStatus[listing.status],
          }
        : undefined,
    };
    return JSON.stringify(schema, null, 2);
  });

  // Listings, each with a precomputed `slug` — dumped as a JSON data island
  // (see base.njk) so client-side scripts (recently-viewed, compare) can
  // look up full listing details for a slug read out of localStorage
  // without re-deriving the slug themselves.
  eleventyConfig.addFilter("listingsWithSlugs", (list) =>
    (list || []).map((item) => ({ ...item, slug: slugify(item.address) }))
  );

  // Up to `limit` other listings (excludes the one being viewed) — used for
  // the "Similar Properties" section on a listing's own detail page.
  eleventyConfig.addFilter("similarListings", (list, currentAddress, limit) =>
    (list || []).filter((item) => item.address !== currentAddress).slice(0, limit || 3)
  );

  // Renders a list of {question, answer} pairs as a schema.org FAQPage
  // JSON-LD block (src/faq.njk).
  eleventyConfig.addFilter("faqSchema", (faqs, absoluteSiteUrl) => {
    const schema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      url: `${absoluteSiteUrl}/faq/`,
      mainEntity: (faqs || []).map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    };
    return JSON.stringify(schema, null, 2);
  });

  // Combines a listing's cover photo (`image`) with any additional gallery
  // photos (`images`) into one ordered, empty-filtered list for the detail
  // page gallery. Stays empty for every sample listing (no `image`/`images`
  // set), which correctly falls back to the illustrated placeholder.
  eleventyConfig.addFilter("galleryImages", (listing) => {
    const images = [listing && listing.image, ...((listing && listing.images) || [])];
    return images.filter(Boolean);
  });

  // Normalizes a YouTube or Vimeo URL (whatever format an agent is likely
  // to paste — watch?v=, youtu.be, a plain vimeo.com link) into its
  // embeddable iframe-src form. Passes unrecognized-but-plausible URLs
  // through as a best effort; returns null for anything unparseable so the
  // template can skip rendering rather than embed a broken iframe.
  eleventyConfig.addFilter("embedVideoUrl", (url) => {
    if (!url) return null;
    let parsed;
    try {
      parsed = new URL(url);
    } catch (err) {
      return null;
    }
    const host = parsed.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtube.com") {
      const id = parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (parsed.pathname.startsWith("/embed/")) return url;
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://player.vimeo.com/video/${id}`;
    }
    if (host === "player.vimeo.com") return url;
    return url;
  });

  // Renders a list of {name, url} crumbs as a schema.org BreadcrumbList
  // JSON-LD block (src/listing-detail.njk).
  eleventyConfig.addFilter("breadcrumbSchema", (crumbs, absoluteSiteUrl) => {
    const schema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: (crumbs || []).map((crumb, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: crumb.name,
        item: crumb.url ? `${absoluteSiteUrl}${crumb.url}` : undefined,
      })),
    };
    return JSON.stringify(schema, null, 2);
  });

  // Renders a blog post as a schema.org BlogPosting JSON-LD block
  // (layouts/post.njk). dateModified = date: posts carry no separate
  // "updated" field.
  eleventyConfig.addFilter("blogPostingSchema", (post, absoluteSiteUrl, business) => {
    const iso = new Date(post.date).toISOString().slice(0, 10);
    const url = `${absoluteSiteUrl}${post.url}`;
    const schema = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      datePublished: iso,
      dateModified: iso,
      inLanguage: "en",
      url,
      mainEntityOfPage: url,
      image: post.image ? `${absoluteSiteUrl}${post.image}` : undefined,
      author: { "@type": "Person", name: (business && business.name) || "Julia Ketsaa" },
    };
    return JSON.stringify(schema, null, 2);
  });

  return {
    templateFormats: ["md", "njk", "html", "liquid"],
    // GitHub Pages project site (no custom domain yet) serves this at
    // /julia-ketsaa-remax/, so every root-relative href/src needs that
    // prefix. Eleventy's bundled html-base-plugin (registered via the RSS
    // plugin above) rewrites them automatically based on this value. Once
    // Julia has a real domain pointed at this repo (via CNAME), change this
    // to "/" and update the sitemap hostname above to match.
    pathPrefix: `${sitePathPrefix}/`,
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk",
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: outputDirectory,
    },
  };
};
