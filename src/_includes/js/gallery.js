// Listing photo gallery + lightbox (src/listing-detail.njk). No-ops
// entirely when a listing has no photos (samples show the illustrated
// placeholder instead, which isn't part of this gallery at all).
//
// The lightbox is a native <dialog> opened with showModal(), so the browser
// handles the hard accessibility parts: focus stays inside it, the page
// behind is inert to screen readers, and Escape closes it. This script
// adds the rest: focus starts on the Close button and returns to the photo
// that opened it, Left/Right arrow keys step through photos, and every
// photo's alt text says which one it is ("Photo 2 of 8, <address>") in the
// current language.
(function () {
  const root = document.getElementById("listing-gallery");
  if (!root) return;

  const mainBtn = root.querySelector("[data-gallery-open]");
  const mainImg = root.querySelector("[data-gallery-main-img]");
  const thumbs = Array.from(root.querySelectorAll("[data-gallery-thumb]"));
  if (!mainImg) return;

  const address = mainImg.dataset.address || "";
  // Take each photo's URL from the thumbnail's own <img src>, not its
  // data-src: html-base-plugin adds the GitHub Pages pathPrefix (and the CI
  // build's optimize-media step swaps in the WebP) only on real src
  // attributes, so a raw data-src would point at a missing file once deployed.
  const images = thumbs.length
    ? thumbs.map((t) => {
        const img = t.querySelector("img");
        return img ? img.src : t.dataset.src;
      })
    : [mainImg.src];
  let currentIndex = 0;

  function t(key, vars) {
    return typeof window.t === "function" ? window.t(key, vars) : "";
  }

  // A single photo just uses the address; "Photo 1 of 1" adds nothing.
  function altText(index) {
    if (images.length <= 1) return address;
    return t("gallery.photoAlt", { n: index + 1, total: images.length, address: address }) || address;
  }

  function setActive(index) {
    currentIndex = (index + images.length) % images.length;
    mainImg.src = images[currentIndex];
    mainImg.alt = altText(currentIndex);
    thumbs.forEach((thumb, i) => {
      const isActive = i === currentIndex;
      thumb.classList.toggle("is-active", isActive);
      if (isActive) thumb.setAttribute("aria-current", "true");
      else thumb.removeAttribute("aria-current");
    });
  }

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener("click", function () {
      setActive(i);
    });
  });

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxStatus = document.getElementById("lightbox-status");
  const closeBtn = lightbox ? lightbox.querySelector("[data-lightbox-close]") : null;

  function syncLightbox(announce) {
    if (!lightboxImg) return;
    lightboxImg.src = images[currentIndex];
    lightboxImg.alt = altText(currentIndex);
    // Focus stays on the Prev/Next button while stepping, so the new
    // photo's alt text would otherwise go unannounced.
    if (announce && lightboxStatus) lightboxStatus.textContent = lightboxImg.alt;
  }

  // i18n.js's first pass (and its lang:changed event) ran before this
  // script loaded, so translate the main photo's alt once now, then keep it
  // in the visitor's language after each toggle.
  mainImg.alt = altText(currentIndex);
  window.addEventListener("lang:changed", function () {
    mainImg.alt = altText(currentIndex);
    if (lightbox && lightbox.open) syncLightbox(false);
  });

  // No <dialog> support (very old browsers): leave the main photo as a
  // plain image rather than a button that does nothing.
  if (!lightbox || !lightboxImg || !closeBtn || typeof lightbox.showModal !== "function") {
    if (mainBtn) mainBtn.disabled = true;
    return;
  }

  const prevBtn = lightbox.querySelector("[data-lightbox-prev]");
  const nextBtn = lightbox.querySelector("[data-lightbox-next]");
  if (images.length <= 1) {
    if (prevBtn) prevBtn.hidden = true;
    if (nextBtn) nextBtn.hidden = true;
  }

  function openLightbox() {
    syncLightbox(false);
    if (lightboxStatus) lightboxStatus.textContent = "";
    lightbox.showModal();
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  }

  function step(delta) {
    if (images.length <= 1) return;
    setActive(currentIndex + delta);
    syncLightbox(true);
  }

  // Fires however the dialog closes: the Close button, Escape, or a click
  // on the dark backdrop. Focus goes back to the main photo button (the
  // only thing that opens the lightbox) explicitly, rather than relying on
  // the browser to remember it — Safari doesn't focus a clicked button.
  lightbox.addEventListener("close", function () {
    document.body.style.overflow = "";
    if (mainBtn) mainBtn.focus();
  });

  if (mainBtn) mainBtn.addEventListener("click", openLightbox);
  closeBtn.addEventListener("click", function () {
    lightbox.close();
  });
  if (prevBtn) prevBtn.addEventListener("click", function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { step(1); });
  // The dialog fills the screen, so a click that lands on the dialog itself
  // (not the photo or a button) is a click on the backdrop.
  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  });
})();
