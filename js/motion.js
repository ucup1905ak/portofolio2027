// js/motion.js — the JS styling / animation layer.
//
// It does NOT define any colours or transitions itself: css/animations.css
// holds the styles. This module only sets STATE (classes + CSS custom
// properties) on elements, and the CSS reacts to that state:
//
//   state set here              -> what css/animations.css does with it
//   documentElement.motion-ready   -> reveals the 2px reading-progress line
//   --scroll (0..1, on :root)      -> scaleX of the .nav::after progress line
//   .reveal  -> .is-in             -> fades/slides an element into view
//   --reveal-i (0..3)              -> stagger delay for the reveal
//   .is-hover + --mx / --my (%)    -> the radial spotlight glow on .card/.tcard
//
// If JS never runs, no class is added, so nothing is hidden (content is
// visible by default). Under prefers-reduced-motion the whole module is skipped.

// reduceMotion — true when the user asked the OS to reduce motion.
// When true, initMotion() returns before touching anything.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * initMotion() — call once after a page has been rendered into <main>.
 * Sets up: reading progress, scroll reveal, hover spotlight.
 */
function initMotion() {
  const main = document.getElementById("app");   // the <main> holding the page
  if (!main || reduceMotion) return;             // nothing to do / user opted out
  document.documentElement.classList.add("motion-ready");   // shows .nav::after

  // ---- reading progress ----------------------------------------------------
  // setScroll() writes how far the page is scrolled (0..1) into the CSS
  // custom property --scroll on <html>. css/animations.css: .nav::after {
  // transform: scaleX(var(--scroll)) }.
  const setScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight; // scrollable px
    const v = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;  // clamp 0..1
    document.documentElement.style.setProperty("--scroll", v.toFixed(4));
  };
  window.addEventListener("scroll", setScroll, { passive: true }); // passive = no preventDefault
  window.addEventListener("resize", setScroll);                     // page height can change
  setScroll();                                                      // set the first value

  // ---- scroll reveal --------------------------------------------------------
  // Every big block gets class "reveal" (hidden + shifted down by CSS) and
  // --reveal-i (stagger index 0..3). An IntersectionObserver adds ".is-in"
  // when the block enters the viewport — CSS then transitions it in. Each
  // element is unobserved after it appears (runs once).
  if ("IntersectionObserver" in window) {
    const targets = main.querySelectorAll(
      "section, .now__item, .creative, .timeline__item, .post-row, .doc-section"
    );
    targets.forEach((el, i) => {
      el.classList.add("reveal");
      el.style.setProperty("--reveal-i", String(i % 4));  // stagger 0,1,2,3,0,…
    });
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {           // element is (partly) on screen
          entry.target.classList.add("is-in"); // CSS: opacity 1, transform none
          io.unobserve(entry.target);         // done with this one
        }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }); // trigger a little before the edge
    targets.forEach((el) => io.observe(el));
  }

  // ---- hover spotlight ------------------------------------------------------
  // On every .card and .tcard: pointerenter adds .is-hover (CSS shows the
  // ::after glow), pointermove writes the pointer position as --mx / --my as a
  // percentage of the element box, pointerleave removes the class and the vars.
  main.querySelectorAll(".card, .tcard").forEach((el) => {
    el.addEventListener("pointerenter", () => el.classList.add("is-hover"));
    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-hover");
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    });
    el.addEventListener("pointermove", (ev) => {
      const r = el.getBoundingClientRect();   // element box in viewport px
      const x = ((ev.clientX - r.left) / r.width) * 100;   // 0..100 %
      const y = ((ev.clientY - r.top) / r.height) * 100;   // 0..100 %
      el.style.setProperty("--mx", x.toFixed(1) + "%");
      el.style.setProperty("--my", y.toFixed(1) + "%");
    });
  });
}

// Pages are pre-baked HTML; this script is loaded with defer, so the DOM is ready.
initMotion();
