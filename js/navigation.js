import { loadUsername } from "./storage.js";

export function updateUsernameDisplays(username = loadUsername()) {
  document.querySelectorAll("[data-username]").forEach((element) => {
    element.textContent = username;
  });
  document.querySelectorAll(".user-profile").forEach((profile) => {
    profile.setAttribute("aria-label", `View user page for ${username}`);
  });
}

export function initNavigation() {
  updateUsernameDisplays();
  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    nav.hidden = isOpen;
    if (!isOpen) nav.querySelector("a")?.focus();
  });

  nav.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      toggle.click();
      toggle.focus();
    }
  });
}
