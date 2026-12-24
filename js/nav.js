// js/nav.js — mobile menu toggle for the sticky navbar.
//
// The shell has a <button class="nav__toggle" aria-expanded="false"
// aria-controls="nav-links"> and a <nav id="nav-links" class="nav__links">.
// Under 820px css/components.css hides .nav__links; clicking the button adds
// the class "is-open" (which shows it) and mirrors the state into aria-expanded.

const toggle = document.querySelector(".nav__toggle");   // the menu button
const links = document.getElementById("nav-links");       // the link list it controls

if (toggle && links) {
  toggle.addEventListener("click", () => {
    // classList.toggle returns true when the class was ADDED, false when removed.
    const open = links.classList.toggle("is-open");
    // Accessibility: tell screen readers the menu is expanded / collapsed.
    toggle.setAttribute("aria-expanded", String(open));
  });
}
