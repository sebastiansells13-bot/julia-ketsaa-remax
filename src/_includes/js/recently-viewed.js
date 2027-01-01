// Tracks recently-viewed listings in localStorage (most-recent-first, capped)
// and renders a compact strip of them on the Listings page. Purely
// client-side, same as saved-listings.js.
(function () {
  const STORAGE_KEY = "julia-ketsaa-remax:recently-viewed";
  const MAX_ENTRIES = 6;

  // See site-data.js for the shared read/write-a-JSON-array-in-localStorage
  // behavior (silent failure in private mode / disabled storage / quota).
  function readViewed() {
    return window.readJSONArray(STORAGE_KEY);
  }

  function writeViewed(slugs) {
    window.writeJSONArray(STORAGE_KEY, slugs);
  }

  // On a listing's own detail page: record it as viewed.
  const detailEl = document.querySelector(".listing-detail[data-listing-slug]");
  if (detailEl) {
    const slug = detailEl.dataset.listingSlug;
    if (slug) {
      const viewed = readViewed().filter(function (s) {
        return s !== slug;
      });
      viewed.unshift(slug);
      writeViewed(viewed.slice(0, MAX_ENTRIES));
    }
  }

  // On the Listings page: render a strip of them, if any.
  const strip = document.getElementById("recently-viewed");
  if (!strip) return;

  const allListings = window.getListingsData();
  if (!allListings) return;

  const viewedSlugs = readViewed();
  const viewedListings = viewedSlugs
    .map(function (slug) {
      return allListings.find(function (item) {
        return item.slug === slug;
      });
    })
    .filter(Boolean);

  if (!viewedListings.length) return;

  const list = strip.querySelector("ul");
  function render() {
    list.innerHTML = "";
    viewedListings.forEach(function (item) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = (window.SITE_BASE || "") + "/listings/" + item.slug + "/";
      a.innerHTML =
        '<span class="recently-viewed__address">' +
        item.address +
        '</span><span class="recently-viewed__price">' +
        item.price +
        window.sampleSuffix(item) +
        "</span>";
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  render();
  // Only the sample marker is ever translated.
  window.addEventListener("lang:changed", render);

  strip.hidden = false;
})();
