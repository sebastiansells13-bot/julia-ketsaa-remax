// Shared handler for every form on the site that collects a visitor's
// contact info (Contact page, "What's My Home Worth?", each listing's
// Schedule a Tour and Ask Julia forms). Same honest "not connected yet"
// pattern as newsletter.js: fully validated, but each form only actually
// submits once its own `data-endpoint` is filled in with a real backend —
// until then it tells the visitor plainly instead of silently discarding
// what they typed.
//
// Markup contract, on any <form data-lead-form>:
//   data-endpoint            required backend URL once one exists
//   data-not-connected-key   src/_data/i18n.json key for the message shown
//                            instead of submitting, while endpoint is a placeholder
//   data-success-key         i18n.json key shown after a real submission succeeds
//   data-message-vars        optional JSON object of {name} substitutions for
//                            either message above, e.g. {"address":"123 Main St"} —
//                            build it with Nunjucks as {{ {"address": listing.address} | dump }},
//                            NOT `| safe` (the HTML-escaping is what keeps the
//                            embedded quotes valid inside the attribute)
//   data-mail-subject        subject for the "Email Julia" fallback link shown while
//                            not connected; {fieldName} placeholders are filled in
//                            from the form's current values (e.g. "Inquiry: {listing}")
//   a [data-lead-form-status] element for status messages
//   an optional [data-lead-form-note] element, un-hidden while the form
//   isn't connected, for the "call or text is fastest" note above the button
// While not connected, submitting keeps what the visitor typed and shows the
// not-connected message plus Call / Text / Email links (the email prefilled
// from the form) — see window.renderContactFallback in site-data.js.
// Messages are looked up through window.t() (i18n-runtime.js, which must
// load before this script) so they respect the site's language toggle —
// don't hardcode an English string in a form's markup for these two.
(function () {
  document.querySelectorAll("form[data-lead-form]").forEach(function (form) {
    const statusEl = form.querySelector("[data-lead-form-status]");
    const button = form.querySelector("button[type='submit']");
    const endpoint = form.dataset.endpoint || "";
    const isConfigured = endpoint && !endpoint.includes("NOT_CONFIGURED");

    let vars = {};
    if (form.dataset.messageVars) {
      try {
        vars = JSON.parse(form.dataset.messageVars);
      } catch (err) {
        vars = {};
      }
    }

    const noteEl = form.querySelector("[data-lead-form-note]");
    if (noteEl && !isConfigured) noteEl.hidden = false;

    function humanize(name) {
      const spaced = name.replace(/([A-Z])/g, " $1");
      return spaced.charAt(0).toUpperCase() + spaced.slice(1);
    }

    // Subject + body for the mailto: fallback, from whatever is typed now.
    function buildMail() {
      const values = {};
      const lines = [];
      // Fields inside a hidden section (e.g. the listing form's tour fields
      // while "I'd also like to schedule a tour" is unticked) aren't part of
      // what the visitor asked, so they stay out of the email.
      const skipped = new Set();
      Array.prototype.forEach.call(form.elements, function (el) {
        if (el.name && el.closest("[hidden]")) skipped.add(el.name);
      });
      new FormData(form).forEach(function (value, key) {
        if (skipped.has(key)) return;
        const text = String(value).trim();
        values[key] = text;
        if (text) lines.push(humanize(key) + ": " + text);
      });
      const template = form.dataset.mailSubject || "Website inquiry";
      const subject = template
        .replace(/\{(\w+)\}/g, function (m, name) {
          return values[name] || "";
        })
        .replace(/\s*\(\s*\)/g, "")
        .replace(/\s+/g, " ")
        .replace(/[:\s]+$/, "")
        .trim();
      return { subject: subject, body: lines.join("\n") };
    }

    let fallbackShown = false;
    function showFallback() {
      fallbackShown = true;
      window.renderContactFallback(statusEl, message("notConnectedKey", "form.notConnectedGeneric"), buildMail());
    }
    window.addEventListener("lang:changed", function () {
      if (fallbackShown) showFallback();
    });

    function message(keyAttr, fallbackKey) {
      const key = form.dataset[keyAttr] || fallbackKey;
      return window.t ? window.t(key, vars) : key;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;

      if (!isConfigured) {
        // Keep what they typed — it's prefilled into the Email link.
        showFallback();
        return;
      }

      fallbackShown = false;
      if (button) button.disabled = true;
      if (statusEl) statusEl.textContent = window.t ? window.t("form.sending") : "Sending...";

      const data = {};
      new FormData(form).forEach(function (value, key) {
        data[key] = value;
      });

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
        .then(function (response) {
          if (!response.ok) throw new Error("Request failed");
          if (statusEl) statusEl.textContent = message("successKey", "form.sentGeneric");
          form.reset();
        })
        .catch(function () {
          if (statusEl) statusEl.textContent = window.t ? window.t("form.somethingWrong") : "Something went wrong. Please try again in a moment.";
        })
        .finally(function () {
          if (button) button.disabled = false;
        });
    });
  });
})();
