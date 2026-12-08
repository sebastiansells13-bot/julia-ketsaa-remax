// Share button on each listing's detail page. Uses the browser's native
// share sheet (Web Share API) where available — mainly mobile — and falls
// back to copying the link to the clipboard everywhere else. No account,
// no third-party service.
(function () {
  const button = document.querySelector("[data-share-listing]");
  if (!button) return;

  const label = button.querySelector("span");
  // Screen-reader-only role="status" region next to the button
  // (listing-detail.njk), so "Link copied" is announced, not just shown.
  const status = document.getElementById("share-status");
  let revertTimer = null;

  // Read the default label fresh each time (rather than capturing it once at
  // page load) so it comes back in the right language after a toggle.
  function defaultText() {
    return window.t ? window.t("listingdetail.share") : "Share";
  }

  function flash(text) {
    if (status) status.textContent = text;
    if (!label) return;
    label.textContent = text;
    clearTimeout(revertTimer);
    revertTimer = setTimeout(function () {
      label.textContent = defaultText();
      if (status) status.textContent = "";
    }, 2000);
  }

  button.addEventListener("click", async function () {
    const shareData = {
      title: button.dataset.title || document.title,
      url: location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        // AbortError just means the visitor canceled the native share
        // sheet — not an error worth surfacing.
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(location.href);
      flash(window.t ? window.t("share.linkCopied") : "Link copied!");
    } catch (err) {
      flash(window.t ? window.t("share.copyFailed") : "Copy failed — copy from the address bar");
    }
  });
})();
