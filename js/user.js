import "../css/base.css";
import "../css/layout.css";
import "../css/components.css";
import { initNavigation, updateUsernameDisplays } from "./navigation.js";
import { resetToStart } from "./state.js";
import { loadUsername, saveUsername } from "./storage.js";

initNavigation();

const status = document.getElementById("status");
const usernameInput = document.getElementById("username");
usernameInput.value = loadUsername();

document.getElementById("user-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const username = saveUsername(usernameInput.value);
  usernameInput.value = username;
  updateUsernameDisplays(username);
  status.textContent = `Username saved as ${username}.`;
});

document.getElementById("reset-btn").addEventListener("click", () => {
  if (window.confirm("Reset all checkboxes back to the starting checks? Your edited slices are kept.")) {
    resetToStart();
    status.textContent = "Checks reset to the starting state.";
  }
});
