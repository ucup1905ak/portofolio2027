// motion.js — JS styling layer: scroll reveal, hover spotlight, reading progress.
// Styles live in css/animations.css; this module only sets state (classes and
// CSS custom properties) so the CSS drives the transition.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initMotion() {
  const main = document.getElementById("app");
  if (!main || reduceMotion) return;
  document.documentElement.classList.add("motion-ready");

  // reading progress: --scroll 0..1 on :root (css/animations.css .nav::after)
  const setScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const v = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    document.documentElement.style.setProperty("--scroll", v.toFixed(4));
  };
  window.addEventListener("scroll", setScroll, { passive: true });
  window.addEventListener("resize", setScroll);
  setScroll();

  // scroll reveal: .reveal -> .is-in when the element scrolls into view
  if ("IntersectionObserver" in window) {
    const targets = main.querySelectorAll("section, .now__item, .creative, .timeline__item, .post-row, .doc-section");
    targets.forEach((el, i) => {
      el.classList.add("reveal");
      el.style.setProperty("--reveal-i", String(i % 4));
    });
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    targets.forEach((el) => io.observe(el));
  }

  // hover spotlight: pointer position -> --mx / --my (%), .is-hover toggles the glow
  main.querySelectorAll(".card, .tcard").forEach((el) => {
    el.addEventListener("pointerenter", () => el.classList.add("is-hover"));
    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-hover");
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    });
    el.addEventListener("pointermove", (ev) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (((ev.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (((ev.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
    });
  });
}
