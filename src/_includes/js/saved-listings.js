// Shared "save a listing" helper. Used by listing cards (Home + Listings
// pages) and each listing's own detail page. Purely client-side — saved
// listings live in this browser's localStorage only, nothing is sent
// anywhere or shared across devices.
(function () {
  const STORAGE_KEY = "julia-ketsaa-remax:saved-listings";

  // See site-data.js for the shared read/write-a-JSON-array-in-localStorage
  // behavior (silent failure in private mode / disabled storage / quota).
  function readSaved() {
    return window.readJSONArray(STORAGE_KEY);
  }

  function writeSaved(slugs) {
    window.writeJSONArray(STORAGE_KEY, slugs);
  }

  const SavedListings = {
    getAll: readSaved,
    isSaved: function (slug) {
      return readSaved().indexOf(slug) !== -1;
    },
    toggle: function (slug) {
      const saved = readSaved();
      const index = saved.indexOf(slug);
      if (index === -1) {
        saved.push(slug);
      } else {
        saved.splice(index, 1);
      }
      writeSaved(saved);
      window.dispatchEvent(new CustomEvent("savedlistings:change", { detail: { slugs: saved } }));
      return index === -1; // true if it's now saved
    },
  };
  window.SavedListings = SavedListings;

  function refreshButton(button) {
    const slug = button.dataset.slug;
    const isSaved = SavedListings.isSaved(slug);
    // A toggle button's name stays the same ("Save <address>") and only
    // aria-pressed changes — a screen reader then announces "pressed" /
    // "not pressed". Swapping the name to "Remove…" as well would make the
    // pressed state contradict the label.
    button.setAttribute("aria-pressed", isSaved ? "true" : "false");
    const label = button.dataset.label || "listing";
    button.setAttribute("aria-label", window.t ? window.t("saved.saveAria", { label: label }) : "Save " + label);
  }

  function wireButton(button) {
    refreshButton(button);
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      SavedListings.toggle(button.dataset.slug);
      refreshButton(button);
    });
  }

  document.querySelectorAll("[data-save-toggle]").forEach(wireButton);

  // Keep every save button on the page in sync if state changes elsewhere
  // (e.g. the "Saved only" filter unsaving something from a filtered list).
  window.addEventListener("savedlistings:change", function () {
    document.querySelectorAll("[data-save-toggle]").forEach(refreshButton);
  });
  // Re-translate the aria-label on a language switch.
  window.addEventListener("lang:changed", function () {
    document.querySelectorAll("[data-save-toggle]").forEach(refreshButton);
  });
})();
