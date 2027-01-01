// Small shared helpers a handful of the scripts below all needed their own
// copy of: reading the listings array out of base.njk's #listings-data JSON
// island (compare.js, listings-map.js, recently-viewed.js all did this
// identically), and reading/writing a JSON array in localStorage with the
// same silent-failure behavior (saved-listings.js, recently-viewed.js) —
// private browsing, disabled storage, or a full quota should degrade a
// feature, not throw. No dependency on i18n or anything else here, so this
// loads first.
(function () {
  // The island is only rendered on pages whose scripts need it (/listings/
  // and /compare/ — see base.njk); everywhere else this is an empty list.
  window.getListingsData = function () {
    var dataEl = document.getElementById("listings-data");
    if (!dataEl) return [];
    try {
      var parsed = JSON.parse(dataEl.textContent);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  };

  // " · Sample" after the price/status of an `isSample` listing, for the
  // places scripts show one without its card's badge (Compare table, map
  // popups, Recently Viewed) — "" for a real listing.
  window.sampleSuffix = function (listing) {
    return listing.isSample && window.t ? " · " + window.t("listings.sampleBadge") : "";
  };

  window.readJSONArray = function (key) {
    try {
      var raw = window.localStorage.getItem(key);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  };

  window.writeJSONArray = function (key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Storage unavailable (private mode, disabled, quota) — fail
      // silently; callers just won't persist state across reloads.
    }
  };
  // Honest fallback for a form that isn't connected to a backend yet: show
  // `message` in `statusEl`, followed by Call / Text / Email links (from
  // window.SITE_CONTACT, set in base.njk from business.json) so a visitor
  // can reach Julia right away without retyping anything. `mail` is
  // {subject, body}, used to prefill the mailto: link. Link labels go
  // through window.t(), so callers re-invoke this on `lang:changed` if the
  // message is still on screen (lead-form.js and newsletter.js do).
  window.renderContactFallback = function (statusEl, message, mail) {
    if (!statusEl) return;
    var tr = function (key) {
      return window.t ? window.t(key) : key;
    };
    var contact = window.SITE_CONTACT || {};
    statusEl.textContent = message;
    var links = [];
    var digits = (contact.phone || "").replace(/\D/g, "");
    if (digits) {
      links.push(["tel:" + digits, tr("form.fallbackCall")]);
      links.push(["sms:" + digits, tr("form.fallbackText")]);
    }
    if (contact.email) {
      var href = "mailto:" + contact.email;
      if (mail) {
        href += "?subject=" + encodeURIComponent(mail.subject || "") + "&body=" + encodeURIComponent(mail.body || "");
      }
      links.push([href, tr("form.fallbackEmail")]);
    }
    if (!links.length) return;
    var wrap = document.createElement("span");
    wrap.className = "contact-fallback";
    links.forEach(function (item) {
      var a = document.createElement("a");
      a.href = item[0];
      a.textContent = item[1];
      wrap.appendChild(a);
    });
    statusEl.appendChild(wrap);
  };
})();
