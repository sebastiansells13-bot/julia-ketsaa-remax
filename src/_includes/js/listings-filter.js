// Client-side filter + sort for the /listings/ page. All listings are still
// server-rendered in the HTML — this just shows/hides and reorders them, so
// it degrades gracefully with JS disabled (everything is simply visible,
// unfiltered, in server order).
(function () {
  const toolbar = document.getElementById("listings-toolbar");
  const grid = document.getElementById("listings-grid");
  if (!toolbar || !grid) return;

  const tabsBar = document.getElementById("listings-tabs");
  const tabButtons = tabsBar ? Array.from(tabsBar.querySelectorAll("[data-tab]")) : [];
  let activeTab = "all";

  const searchInput = document.getElementById("filter-search");
  const statusSelect = document.getElementById("filter-status");
  const bedsSelect = document.getElementById("filter-beds");
  const bathsSelect = document.getElementById("filter-baths");
  const sortSelect = document.getElementById("sort-listings");
  const savedOnlyCheckbox = document.getElementById("filter-saved-only");
  const savedCount = document.getElementById("saved-count");
  const compareLink = document.getElementById("compare-link");
  const emptyMessage = document.getElementById("listings-empty");
  const countStatus = document.getElementById("listings-count");
  let announceTimer = null;

  // Support a `?q=` URL param (used by the 404 page's search box) to land
  // on this page with a search already applied.
  const initialQuery = new URLSearchParams(location.search).get("q");
  if (initialQuery) searchInput.value = initialQuery;

  const cards = Array.from(grid.querySelectorAll(".listing-card"));
  const originalOrder = cards.slice();

  function priceValue(card) {
    return parseFloat((card.dataset.price || "0").replace(/[^0-9.]/g, "")) || 0;
  }

  // Beds/baths/sqft can be fractional (e.g. 2.5 baths) — parseFloat handles
  // both whole and fractional values.
  function numValue(card, key) {
    return parseFloat(card.dataset[key]) || 0;
  }

  // Lowercase and drop accents, so "recamaras" typed on a phone still finds
  // "recámaras".
  function normalize(text) {
    return (text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function isSaved(card) {
    return !!(window.SavedListings && window.SavedListings.isSaved(card.dataset.slug));
  }

  function updateSavedCount() {
    if (!window.SavedListings) return;
    const count = cards.filter(isSaved).length;
    if (savedCount) savedCount.textContent = count ? "(" + count + ")" : "";
    if (compareLink) compareLink.hidden = count < 2;
  }

  // Writes the result count into the visually hidden role="status" region
  // so a screen reader hears what a sighted visitor sees change in the
  // grid. Debounced (and only called after a real filter change, never on
  // page load) so typing in the search box gives one announcement once the
  // visitor pauses, not one per keystroke.
  function countMessage(count) {
    if (!count) return window.t("listings.countNone");
    return window.t(count === 1 ? "listings.countShownOne" : "listings.countShown", { n: count });
  }

  function announce(count, delay) {
    if (!countStatus || typeof window.t !== "function") return;
    clearTimeout(announceTimer);
    announceTimer = setTimeout(function () {
      countStatus.textContent = countMessage(count);
    }, delay);
  }

  // announceDelay: milliseconds to wait before announcing the new count, or
  // undefined to update silently (initial load, a save elsewhere).
  function apply(announceDelay) {
    const search = normalize(searchInput.value).trim();
    const status = statusSelect.value;
    const minBeds = parseFloat(bedsSelect.value) || 0;
    const minBaths = parseFloat(bathsSelect.value) || 0;
    const savedOnly = savedOnlyCheckbox.checked;
    const sort = sortSelect.value;

    const visible = cards.filter(function (card) {
      const matchesSearch = !search || normalize(card.dataset.search).indexOf(search) !== -1;
      const matchesStatus = status === "all" || card.dataset.status === status;
      const matchesBeds = numValue(card, "beds") >= minBeds;
      const matchesBaths = numValue(card, "baths") >= minBaths;
      const matchesSaved = !savedOnly || isSaved(card);
      const matchesTab =
        activeTab === "all" ||
        (activeTab === "just-listed" && card.dataset.justListed === "true") ||
        (activeTab === "open-houses" && card.dataset.openHouse === "true");
      return matchesSearch && matchesStatus && matchesBeds && matchesBaths && matchesSaved && matchesTab;
    });

    let ordered;
    if (sort === "default") {
      ordered = originalOrder.filter(function (card) {
        return visible.indexOf(card) !== -1;
      });
    } else {
      ordered = visible.slice().sort(function (a, b) {
        switch (sort) {
          case "price-asc":
            return priceValue(a) - priceValue(b);
          case "price-desc":
            return priceValue(b) - priceValue(a);
          case "beds-desc":
            return numValue(b, "beds") - numValue(a, "beds");
          case "baths-desc":
            return numValue(b, "baths") - numValue(a, "baths");
          case "sqft-desc":
            return numValue(b, "sqft") - numValue(a, "sqft");
          default:
            return 0;
        }
      });
    }

    cards.forEach(function (card) {
      card.hidden = true;
    });
    ordered.forEach(function (card) {
      card.hidden = false;
      grid.appendChild(card);
    });

    if (emptyMessage) emptyMessage.hidden = ordered.length > 0;
    updateSavedCount();
    if (typeof announceDelay === "number") announce(ordered.length, announceDelay);

    // Lets listings-map.js (if present on this page) hide/show pins to
    // match — the two views should never disagree about what's visible.
    window.dispatchEvent(
      new CustomEvent("listings:filtered", {
        detail: ordered.map(function (card) {
          return card.dataset.slug;
        }),
      })
    );
  }

  tabButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      activeTab = button.dataset.tab;
      tabButtons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", String(btn === button));
      });
      applyAndAnnounce();
    });
  });

  function applyAndAnnounce() {
    apply(150);
  }

  searchInput.addEventListener("input", function () {
    apply(400);
  });
  statusSelect.addEventListener("change", applyAndAnnounce);
  bedsSelect.addEventListener("change", applyAndAnnounce);
  bathsSelect.addEventListener("change", applyAndAnnounce);
  savedOnlyCheckbox.addEventListener("change", applyAndAnnounce);
  sortSelect.addEventListener("change", applyAndAnnounce);
  // A save/unsave anywhere (this page or elsewhere) should refresh the
  // count and, if "Saved only" is checked, the visible set too — only worth
  // announcing in that case, since otherwise nothing in the grid changed.
  window.addEventListener("savedlistings:change", function () {
    apply(savedOnlyCheckbox.checked ? 150 : undefined);
  });
  // Re-word an already-announced count in the new language.
  window.addEventListener("lang:changed", function () {
    if (countStatus && countStatus.textContent) {
      countStatus.textContent = countMessage(cards.filter(function (card) {
        return !card.hidden;
      }).length);
    }
  });

  // A ?q= search from the 404 page is a filter the visitor asked for, so
  // announce its result; a plain page load isn't.
  apply(initialQuery ? 400 : undefined);
})();
