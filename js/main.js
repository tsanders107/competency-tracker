// MAIN: wires state, rendering, and events together.
import "../css/base.css";
import "../css/layout.css";
import "../css/components.css";
import { getCompetencies, getChecked, subscribe, setChecked, addSlice, updateSliceText, deleteSlice, setReview, setProfessorReview, tidyCard } from "./state.js";
import { overallProgress, competencyProgress } from "./progress.js";
import { buildDonut, updateDonut } from "./render/donut.js";
import { buildSummary, updateSummary } from "./render/summary.js";
import { buildCards, updateCards, renderRows, renderEditor, isEditing, setEditing, autosize, deleteLabel, focusEditRow, focusToggle } from "./render/cards.js";
import { initNavigation } from "./navigation.js";

const donutHost = document.getElementById("donut");
const summaryList = document.getElementById("summary-list");
const cardsHost = document.getElementById("cards");
const status = document.getElementById("status");
const editDialog = document.getElementById("edit-dialog");
const editDialogTitle = document.getElementById("edit-dialog-title");
const editDialogBody = document.getElementById("edit-dialog-body");
const editDialogAdd = document.getElementById("edit-dialog-add");
let activeEditId = null;

initNavigation();

const findCompetency = (id) => getCompetencies().find((c) => c.id === id);

// 1. Build the markup once from state.
buildDonut(donutHost, getCompetencies());
buildSummary(summaryList, getCompetencies());
buildCards(cardsHost, getCompetencies(), getChecked());

// 2. Redraw whenever state changes.
function renderAll() {
  updateCards(getCompetencies(), getChecked());
  updateSummary(getCompetencies(), getChecked());
  updateDonut(getCompetencies(), getChecked());
}

subscribe((change) => {
  if (change.kind === "text" || change.kind === "review") return; // the field already shows it
  if (change.kind === "structure") {
    const competency = findCompetency(change.competencyId);
    if (activeEditId === change.competencyId && editDialog.open) renderEditor(editDialogBody, competency);
    else renderRows(competency, getChecked());
  }
  renderAll();
});
renderAll();

function announce(message) {
  // Clear first so repeated identical messages are still read out.
  status.textContent = "";
  requestAnimationFrame(() => { status.textContent = message; });
}

function moveFocus(items, current, direction) {
  const index = items.indexOf(current);
  if (index === -1) return;
  items[Math.max(0, Math.min(items.length - 1, index + direction))]?.focus();
}

// Allow the progress navigation to be explored without tabbing through every link.
summaryList.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const link = event.target.closest("a.summary-link");
  if (!link) return;

  const links = [...summaryList.querySelectorAll("a.summary-link")];
  if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    event.preventDefault();
    moveFocus(links, link, 1);
  } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    event.preventDefault();
    moveFocus(links, link, -1);
  } else if (event.key === "Home") {
    event.preventDefault();
    links[0]?.focus();
  } else if (event.key === "End") {
    event.preventDefault();
    links.at(-1)?.focus();
  }
});

// 3. Edit mode actions.
function startEdit(competencyId) {
  const c = findCompetency(competencyId);
  activeEditId = competencyId;
  setEditing(competencyId, true);
  editDialogTitle.textContent = `Edit ${c.title}`;
  editDialogAdd.dataset.addSlice = competencyId;
  renderEditor(editDialogBody, c);
  editDialog.showModal();
  renderAll();
  c.slices.length ? focusEditRow(c.slices[0].id) : editDialogAdd.focus();
  announce(`Editing ${c.title}. Enter adds a slice below. Escape finishes editing.`);
}

function finishEdit(competencyId) {
  const c = findCompetency(competencyId);
  setEditing(competencyId, false);
  tidyCard(competencyId); // drops blank slices, tidies the reviewer name, and redraws
  renderRows(c, getChecked());
  renderAll();
  activeEditId = null;
  if (editDialog.open) editDialog.close();
  focusToggle(competencyId);
  const p = competencyProgress(c, getChecked());
  announce(`Finished editing ${c.title}. ${p.done} of ${p.total} done.`);
}

function addRow(competencyId, afterSliceId) {
  const c = findCompetency(competencyId);
  const after = c.slices.findIndex((s) => s.id === afterSliceId);
  const index = after === -1 ? c.slices.length : after + 1;
  const id = addSlice(competencyId, index);
  focusEditRow(id);
  announce(`Added slice ${index + 1} of ${c.slices.length}.`);
}

function deleteRow(competencyId, sliceId) {
  const c = findCompetency(competencyId);
  const index = c.slices.findIndex((s) => s.id === sliceId);
  if (index === -1) return;
  const slice = c.slices[index];
  if (getChecked().has(sliceId) && !window.confirm("This slice is checked off. Delete it and lose that progress?")) return;

  deleteSlice(competencyId, sliceId);

  // Keep focus close to where the person was working.
  const next = c.slices[index] ?? c.slices[index - 1];
  next ? focusEditRow(next.id) : editDialogAdd.focus();
  announce(`Deleted slice: ${slice.text || "empty slice"}. ${c.slices.length} left.`);
}

// 4. Events (delegated, so one listener covers every card).
document.addEventListener("change", (event) => {
  const input = event.target.closest("input[data-slice]");
  if (!input) return;
  setChecked(input.dataset.slice, input.checked);

  const comp = getCompetencies().find((c) => c.slices.some((s) => s.id === input.dataset.slice));
  const p = competencyProgress(comp, getChecked());
  const o = overallProgress(getCompetencies(), getChecked());
  announce(`${comp.title}: ${p.done} of ${p.total} done. Overall ${o.percent} percent.`);
});

// Within a card, arrow keys move between checklist checkboxes. Tab still follows
// the browser's normal page order, and Space continues to toggle the focused row.
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const input = event.target.closest('input[type="checkbox"][data-slice]');
  if (!input) return;

  const card = input.closest(".card");
  const inputs = [...card.querySelectorAll('input[type="checkbox"][data-slice]')];
  if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    event.preventDefault();
    moveFocus(inputs, input, 1);
  } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    event.preventDefault();
    moveFocus(inputs, input, -1);
  } else if (event.key === "Home") {
    event.preventDefault();
    inputs[0]?.focus();
  } else if (event.key === "End") {
    event.preventDefault();
    inputs.at(-1)?.focus();
  }
});

document.getElementById("edit-dialog-done").addEventListener("click", () => {
  if (activeEditId) finishEdit(activeEditId);
});

document.getElementById("edit-dialog-close").addEventListener("click", () => {
  if (activeEditId) finishEdit(activeEditId);
});

editDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (activeEditId) finishEdit(activeEditId);
});

document.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-toggle-edit]");
  if (toggle) {
    const id = toggle.dataset.toggleEdit;
    isEditing(id) ? finishEdit(id) : startEdit(id);
    return;
  }
  const add = event.target.closest("[data-add-slice]");
  if (add) {
    addRow(add.dataset.addSlice);
    return;
  }
  const remove = event.target.closest("[data-delete-slice]");
  if (remove) deleteRow(remove.dataset.comp, remove.dataset.deleteSlice);
});

document.addEventListener("input", (event) => {
  const professorField = event.target.closest("input[data-professor-review-field]");
  if (professorField) {
    setProfessorReview(professorField.dataset.professorReviewField, { date: professorField.value });
    return;
  }

  const field = event.target.closest("input[data-review-field]");
  if (field) {
    const box = field.closest(".review-edit");
    setReview(field.dataset.reviewField, {
      reviewer: box.querySelector('input[type="text"]').value,
      date: box.querySelector('input[type="date"]').value,
    });
    return;
  }

  const area = event.target.closest("textarea[data-edit-slice]");
  if (!area) return;
  autosize(area);
  updateSliceText(area.dataset.comp, area.dataset.editSlice, area.value);
  area.closest("li").querySelector("[data-delete-slice]").setAttribute("aria-label", deleteLabel(area.value));
});

document.addEventListener("keydown", (event) => {
  const field = event.target.closest("input[data-review-field]");
  if (field && event.key === "Escape" && !event.isComposing) {
    event.preventDefault();
    finishEdit(field.dataset.reviewField);
    return;
  }

  const area = event.target.closest("textarea[data-edit-slice]");
  if (!area || event.isComposing) return;

  if (event.key === "Enter") {
    event.preventDefault(); // slices are single paragraphs, so Enter never inserts a line break
    if (!event.shiftKey && area.value.trim()) addRow(area.dataset.comp, area.dataset.editSlice);
  } else if (event.key === "Escape") {
    event.preventDefault();
    finishEdit(area.dataset.comp);
  }
});