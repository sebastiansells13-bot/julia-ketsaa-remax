// Mobile nav toggle. The nav is a plain, always-in-the-DOM list — this just
// shows/hides it below the header's mobile breakpoint (see .site-header in
// components.scss) and keeps the toggle button's aria-expanded in sync.
//
// Keyboard behavior while the menu is open: Escape closes it and puts focus
// back on the Menu button, and tabbing out of the header closes it too, so
// it never sits open over the page behind a keyboard user's focus.
(function () {
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;
  const header = toggle.closest(".site-header") || nav.parentElement;

  // The open menu is in the sticky header's flow, so on a short screen it
  // could run past the bottom of the viewport with no way to scroll to the
  // last items. CSS caps its height using --nav-offset (how far down the
  // screen the menu starts); this measures the real value, since the
  // header's height varies with font size and zoom.
  function measureOffset() {
    if (!nav.classList.contains("is-open")) return;
    nav.style.setProperty("--nav-offset", Math.max(0, nav.getBoundingClientRect().top) + "px");
  }

  function isOpen() {
    return nav.classList.contains("is-open");
  }

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      measureOffset();
      nav.scrollTop = 0;
    }
  }

  // The toggle is display:none above the mobile breakpoint, where the nav is
  // always shown and there's no menu to close.
  function toggleVisible() {
    return toggle.offsetParent !== null;
  }

  toggle.addEventListener("click", function () {
    setOpen(!isOpen());
  });

  // Tapping a link closes the menu (helpful once it's a full-screen-ish
  // dropdown rather than a persistent inline bar).
  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape" || !isOpen() || !toggleVisible()) return;
    setOpen(false);
    toggle.focus();
  });

  // relatedTarget is where focus is going; null means it isn't moving to
  // another element (e.g. the window lost focus), so leave the menu alone.
  header.addEventListener("focusout", function (event) {
    if (!isOpen() || !toggleVisible()) return;
    const next = event.relatedTarget;
    if (next && !header.contains(next)) setOpen(false);
  });

  window.addEventListener("resize", measureOffset);
})();
