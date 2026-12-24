// js/nav.js — mobile menu toggle for the sticky navbar.
//
// The shell has a <button class="nav__toggle" aria-expanded="false"
// aria-controls="nav-links"> and a <nav id="nav-links" class="nav__links">.
// Under 820px css/components.css hides .nav__links; clicking the button adds
// the class "is-open" (which shows it) and mirrors the state into aria-expanded.

const toggle = document.querySelector(".nav__toggle");   // the menu button
const links = document.getElementById("nav-links");       // the link list it controls

if (toggle && links) {
  // set(open) adds / removes the class and mirrors it into aria-expanded.
  const set = (open) => {
    links.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => set(!links.classList.contains("is-open")));
  // A tap on a link, outside the menu, or Escape closes it again.
  links.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".nav")) set(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
}
