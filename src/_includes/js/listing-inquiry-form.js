// Reveals the "Schedule a Tour" fields inside the combined listing
// inquiry form (components/listing-inquiry-form.njk) when its checkbox
// is checked. The page's "Request a Showing" quick-action link
// (data-reveal-tour) also checks that box and reveals the fields, so a
// visitor who clicks it lands on the same form as "Ask a Question" but
// with the tour fields already open, instead of needing two forms.
(function () {
  const checkbox = document.getElementById("inquiry-wants-tour");
  const tourFields = document.getElementById("inquiry-tour-fields");
  if (!checkbox || !tourFields) return;

  // No tours in the past. (Local date, not toISOString(), which is UTC.)
  const dateInput = document.getElementById("inquiry-tour-date");
  if (dateInput) {
    const now = new Date();
    dateInput.min = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map(function (n) {
        return String(n).padStart(2, "0");
      })
      .join("-");
  }

  // Disabled as well as hidden while unticked: a disabled field is never
  // submitted or validated, so a plain question can't arrive carrying the
  // default "In-Person, Morning" tour the visitor never asked for.
  function sync() {
    tourFields.hidden = !checkbox.checked;
    tourFields.querySelectorAll("input, select").forEach(function (field) {
      field.disabled = !checkbox.checked;
    });
  }

  checkbox.addEventListener("change", sync);
  // "reset" fires before the checkbox is actually cleared.
  checkbox.form.addEventListener("reset", function () {
    setTimeout(sync, 0);
  });

  document.querySelectorAll("[data-reveal-tour]").forEach(function (link) {
    link.addEventListener("click", function () {
      checkbox.checked = true;
      sync();
    });
  });

  sync();
})();
