// RENDER: one card per competency. The card shell is built once; its list of rows is
// redrawn from state whenever slices are added or removed, or edit mode is switched.
import { MAX_SLICE_LENGTH, MAX_REVIEWER_LENGTH } from "../data.js";
import { competencyProgress } from "../progress.js";
import { el, svgEl, textWithCode, isLight } from "../dom.js";

const refs = new Map();
const editing = new Set(); // ids of competencies currently in edit mode

const ICONS = {
  edit: ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"],
  done: ["M20 6 9 17l-5-5"],
  trash: ["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6", "M10 11v6", "M14 11v6"],
  plus: ["M12 5v14", "M5 12h14"],
  apple: [
    "M19.5 12.5c0 4.5-3 8.5-7.5 8.5s-7.5-4-7.5-8.5C4.5 8 7.5 6 12 8c4.5-2 7.5 0 7.5 4.5Z",
    "M12 8c0-2 1-3.5 2.5-4.5",
    "M13.5 4.5c1.5-1.5 3.5-1.5 4.5-1",
  ],
  cap: [
    "M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z",
    "M22 10v6",
    "M6 12.5V16a6 3 0 0 0 12 0v-3.5",
  ],
  pie: [
    "M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z",
    "M21.21 15.89A10 10 0 1 1 8 2.83",
  ],
};

function icon(name) {
  const svg = svgEl("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" });
  for (const d of ICONS[name]) svg.append(svgEl("path", { d }));
  return svg;
}

export const isEditing = (competencyId) => editing.has(competencyId);

export function setEditing(competencyId, on) {
  on ? editing.add(competencyId) : editing.delete(competencyId);
}

export const deleteLabel = (text) => `Delete slice: ${text.trim().slice(0, 60) || "empty slice"}`;

/** Grows a textarea to fit its text. */
export function autosize(area) {
  area.style.height = "auto";
  area.style.height = `${area.scrollHeight + area.offsetHeight - area.clientHeight}px`;
}

// ---------- Rows ----------

function viewRow(slice, checked) {
  const input = el("input", { type: "checkbox", id: `row-${slice.id}`, "data-slice": slice.id });
  input.checked = checked.has(slice.id);
  const text = el("span", { class: "row-text" }, [textWithCode(slice.text)]);
  return el("li", { class: "row" }, [el("label", {}, [input, text])]);
}

function editRow(competency, slice, index) {
  const id = `edit-${slice.id}`;
  const area = el("textarea", { id, class: "edit-input", rows: "2", maxlength: String(MAX_SLICE_LENGTH), "data-edit-slice": slice.id, "data-comp": competency.id });
  area.value = slice.text;
  const remove = el("button", { type: "button", class: "btn-icon", "data-delete-slice": slice.id, "data-comp": competency.id, "aria-label": deleteLabel(slice.text) }, [icon("trash")]);
  return el("li", { class: "row row-edit" }, [
    el("label", { class: "visually-hidden", for: id, text: `Slice ${index + 1} of ${competency.slices.length}` }),
    area,
    remove,
  ]);
}

// ---------- Peer review (one per card, under the focus line) ----------

function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function renderProfessorReview(competency, host, isEdit) {
  const review = competency.professorReview;

  if (isEdit) {
    const dateId = `professor-review-date-${competency.id}`;
    const date = el("input", { type: "date", id: dateId, class: "edit-input", "data-professor-review-field": competency.id });
    date.value = review.date;
    host.className = "card-review review-edit";
    host.replaceChildren(
      el("div", { class: "field" }, [el("label", { for: dateId, text: "Professor review date" }), date]),
    );
    return;
  }

  const reviewed = Boolean(review.date);
  const text = reviewed
    ? ["Professor reviewed on: ", el("time", { datetime: review.date, text: formatDate(review.date) })]
    : ["Professor review: not yet reviewed"];
  host.className = "card-review";
  host.replaceChildren(el("p", { class: `review-line${reviewed ? " is-reviewed" : ""}` }, [icon("apple"), ...text]));
}

function renderReview(competency, r, isEdit) {
  const review = competency.review;

  if (isEdit) {
    const nameId = `review-name-${competency.id}`;
    const dateId = `review-date-${competency.id}`;
    const name = el("input", { type: "text", id: nameId, class: "edit-input", maxlength: String(MAX_REVIEWER_LENGTH), autocomplete: "off", "data-review-field": competency.id });
    name.value = review.reviewer;
    const date = el("input", { type: "date", id: dateId, class: "edit-input", "data-review-field": competency.id });
    date.value = review.date;
    r.review.className = "card-review review-edit";
    r.review.replaceChildren(
      el("div", { class: "field" }, [el("label", { for: nameId, text: "Peer reviewed by" }), name]),
      el("div", { class: "field" }, [el("label", { for: dateId, text: "Date reviewed" }), date]),
    );
    return;
  }

  const reviewed = Boolean(review.reviewer || review.date);
  const text = el("span");
  if (!reviewed) {
    text.textContent = "Peer review: not yet reviewed";
  } else {
    text.append(review.reviewer ? "Peer reviewed by: " : "Peer reviewed on: ");
    if (review.reviewer) text.append(el("strong", { text: review.reviewer }));
    if (review.date) {
      if (review.reviewer) text.append(" on ");
      text.append(el("time", { datetime: review.date, text: formatDate(review.date) }));
    }
  }
  r.review.className = "card-review";
  r.review.replaceChildren(el("p", { class: `review-line${reviewed ? " is-reviewed" : ""}` }, [icon("cap"), text]));
}

/** Redraws one card's rows and edit controls from the current slices. */
export function renderRows(competency, checked) {
  const r = refs.get(competency.id);
  if (!r) return;
  const isEdit = editing.has(competency.id);

  r.card.classList.toggle("is-editing", isEdit);
  r.list.replaceChildren(...competency.slices.map((s, i) => (isEdit ? editRow(competency, s, i) : viewRow(s, checked))));
  r.list.querySelectorAll("textarea").forEach(autosize);

  renderProfessorReview(competency, r.professorReview, isEdit);
  renderReview(competency, { review: r.review }, isEdit);
  r.emptyNote.hidden = isEdit || competency.slices.length > 0;
  r.addBtn.hidden = !isEdit;
  r.hint.hidden = !isEdit;
  r.toggle.replaceChildren(icon(isEdit ? "done" : "edit"), el("span", { text: isEdit ? "Done" : "Edit" }));
  r.toggle.setAttribute("aria-label", `${isEdit ? "Finish editing" : "Edit"} slices for ${competency.title}`);
}

/** Renders the slice and peer-review fields inside the shared edit dialog. */
export function renderEditor(container, competency) {
  const professorReview = el("div", { class: "card-review" });
  const review = el("div", { class: "card-review" });
  const list = el("ul", { class: "checklist edit-dialog-list" });
  container.replaceChildren(professorReview, review, list);
  renderProfessorReview(competency, professorReview, true);
  renderReview(competency, { review }, true);
  list.append(...competency.slices.map((s, i) => editRow(competency, s, i)));
  list.querySelectorAll("textarea").forEach(autosize);
}

// ---------- Card ----------

function buildCard(c) {
  const tag = el("span", { class: "card-tag" });
  const count = el("span");
  const fill = el("span", { class: "bar-fill" });
  const list = el("ul", { class: "checklist" });
  const emptyNote = el("p", { class: "empty-note", text: "No slices yet. Choose Edit to add one." });
  const addBtn = el("button", { type: "button", class: "btn-quiet btn-add", "data-add-slice": c.id }, [icon("plus"), el("span", { text: "Add slice" })]);
  const hint = el("p", { class: "edit-hint", text: "Enter adds a slice below. Escape finishes editing." });
  const toggle = el("button", { type: "button", class: "btn-primary", "data-toggle-edit": c.id });
  const professorReview = el("div", { class: "card-review" });
  const review = el("div", { class: "card-review" });

  const card = el("article", { class: "card", id: `card-${c.id}`, "aria-labelledby": `title-${c.id}`, style: `--accent:${c.color}` }, [
    el("div", { class: "card-head" }, [
      el("div", {}, [
        tag,
        el("h3", { class: "card-title", id: `title-${c.id}`, text: c.title }),
        el("p", { class: "card-focus", text: `Focus: ${c.focus}` }),
      ]),
      el("div", { class: "card-badge", "aria-hidden": "true", "data-tone": isLight(c.color) ? "light" : "dark" }, [icon("pie")]),
    ]),
    professorReview,
    review,
    el("div", { class: "card-progress" }, [
      el("div", { class: "card-progress-top" }, [el("span", { text: "Slices passed off" }), count]),
      el("div", { class: "bar", "aria-hidden": "true" }, [fill]),
    ]),
    el("fieldset", {}, [el("legend", { class: "visually-hidden", text: `Slices for ${c.title}` }), list]),
    emptyNote,
    addBtn,
    hint,
    toggle,
  ]);

  refs.set(c.id, { card, tag, count, fill, list, emptyNote, addBtn, hint, toggle, professorReview, review });
  return card;
}

export function buildCards(container, competencies, checked) {
  container.append(...competencies.map(buildCard));
  competencies.forEach((c) => renderRows(c, checked));
}

/** Refreshes counts, bars, tags, and checkbox states (cheap; safe to call on every change). */
export function updateCards(competencies, checked) {
  for (const c of competencies) {
    const { done, total, percent, complete } = competencyProgress(c, checked);
    const r = refs.get(c.id);
    r.count.textContent = `${done} of ${total} Done`;
    r.fill.style.setProperty("--value", `${percent}%`);
    r.tag.textContent = editing.has(c.id) ? "Editing" : complete ? "Complete" : c.optional ? "Optional" : "Required";
    for (const s of c.slices) {
      const input = document.getElementById(`row-${s.id}`); // absent while the card is in edit mode
      if (input && input.checked !== checked.has(s.id)) input.checked = checked.has(s.id);
    }
  }
}

// ---------- Focus helpers ----------

export function focusEditRow(sliceId) {
  const area = document.getElementById(`edit-${sliceId}`);
  if (!area) return;
  area.focus();
  area.setSelectionRange(area.value.length, area.value.length);
}

export const focusAddButton = (competencyId) => refs.get(competencyId)?.addBtn.focus();
export const focusToggle = (competencyId) => refs.get(competencyId)?.toggle.focus();