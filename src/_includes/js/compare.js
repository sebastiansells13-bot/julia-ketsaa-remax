// Renders the /compare/ page: a side-by-side table of whatever listings
// are currently saved (localStorage, via saved-listings.js), looked up
// from the #listings-data JSON island in base.njk.
(function () {
  const wrap = document.getElementById("compare-table-wrap");
  const emptyState = document.getElementById("compare-empty");
  if (!wrap || !emptyState || typeof window.t !== "function") return;

  const allListings = window.getListingsData();
  if (!allListings) return;

  function statusKey(status) {
    return "status." + String(status || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function rows() {
    return [
      { label: window.t("listings.statusLabel"), get: (l) => window.t(statusKey(l.status)) + window.sampleSuffix(l) },
      { label: window.t("listingdetail.priceLabel"), get: (l) => l.price },
      { label: window.t("listingdetail.beds"), get: (l) => l.beds },
      { label: window.t("listingdetail.baths"), get: (l) => l.baths },
      { label: window.t("listingdetail.sqft"), get: (l) => l.sqft },
      { label: window.t("listingdetail.yearBuilt"), get: (l) => l.yearBuilt || "—" },
      { label: window.t("listingdetail.lotSize"), get: (l) => l.lotSize || "—" },
      { label: window.t("compare.location"), get: (l) => l.location },
    ];
  }

  function render() {
    const saved = (window.SavedListings && window.SavedListings.getAll()) || [];
    const listings = saved
      .map(function (slug) {
        return allListings.find(function (item) {
          return item.slug === slug;
        });
      })
      .filter(Boolean);

    if (!listings.length) {
      wrap.hidden = true;
      emptyState.hidden = false;
      return;
    }
    emptyState.hidden = true;
    wrap.hidden = false;

    const table = document.getElementById("compare-table");
    const thead = table.querySelector("thead");
    const tbody = table.querySelector("tbody");
    thead.innerHTML = "";
    tbody.innerHTML = "";

    const headRow = document.createElement("tr");
    headRow.appendChild(document.createElement("td"));
    listings.forEach(function (item, index) {
      const th = document.createElement("th");
      th.scope = "col";
      const a = document.createElement("a");
      a.href = (window.SITE_BASE || "") + "/listings/" + item.slug + "/";
      a.textContent = item.address;
      th.appendChild(a);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "compare-table__remove";
      removeBtn.textContent = window.t("compare.remove");
      removeBtn.setAttribute("aria-label", window.t("compare.removeAria", { address: item.address }));
      removeBtn.addEventListener("click", function () {
        window.SavedListings.toggle(item.slug);
        // The table was just rebuilt without this button; keep keyboard
        // focus nearby instead of dropping it to the top of the page.
        const next = wrap.hidden
          ? emptyState.querySelector("a")
          : table.querySelectorAll(".compare-table__remove")[Math.min(index, listings.length - 2)];
        if (next) next.focus();
      });
      th.appendChild(removeBtn);
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);

    rows().forEach(function (row) {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = row.label;
      tr.appendChild(th);
      listings.forEach(function (item) {
        const td = document.createElement("td");
        td.textContent = row.get(item);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  render();
  // Removing a listing (here or on any other page) should re-render live.
  window.addEventListener("savedlistings:change", render);
  // Rebuild with translated labels/status values on a language switch.
  window.addEventListener("lang:changed", render);
})();
