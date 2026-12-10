// STATE: the one place that knows the slices and which rows are checked.
// Every change is saved, then listeners are told what kind of change it was:
//   { kind: "checks" }                       a box was ticked or checks were reset
//   { kind: "structure", competencyId }      a slice was added, deleted, or tidied
//   { kind: "text", competencyId }           a slice's wording changed (no redraw needed)
//   { kind: "review", competencyId }         a review date or reviewer changed (no redraw needed)
import { COMPETENCIES as DEFAULTS, MAX_SLICE_LENGTH, MAX_REVIEWER_LENGTH } from "./data.js";
import { loadSaved, saveState } from "./storage.js";

const startingIds = () => DEFAULTS.flatMap((c) => c.slices.filter((s) => s.done).map((s) => s.id));

const saved = loadSaved();

// Only competencies the user has edited are saved, so untouched ones keep following data.js.
const customized = new Set();

const competencies = DEFAULTS.map((c) => {
  const custom = saved?.slices[c.id];
  if (custom) customized.add(c.id);
  const review = saved?.reviews[c.id];
  const professorReview = saved?.professorReviews?.[c.id];
  return {
    ...c,
    slices: (custom ?? c.slices).map(({ id, text }) => ({ id, text })),
    review: { reviewer: review?.reviewer ?? "", date: review?.date ?? "" }, // one peer review per competency
    professorReview: { date: professorReview?.date ?? "" },
  };
});

// Guard against the same id showing up twice (for example from hand-edited storage).
const seen = new Set();
for (const c of competencies) c.slices = c.slices.filter((s) => !seen.has(s.id) && seen.add(s.id));

// New slices get ids like "html-n3". Start counting above any id already in use.
let counter = 0;
for (const c of competencies) {
  for (const s of c.slices) {
    const match = /-n(\d+)$/.exec(s.id);
    if (match) counter = Math.max(counter, Number(match[1]));
  }
}

const allIds = () => new Set(competencies.flatMap((c) => c.slices.map((s) => s.id)));

let checked = new Set((saved?.checked ?? startingIds()).filter((id) => allIds().has(id)));
const listeners = new Set();

const findCompetency = (id) => competencies.find((c) => c.id === id);

export const getCompetencies = () => competencies;
export const getChecked = () => checked;

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function persist() {
  const slices = {};
  for (const c of competencies) {
    if (customized.has(c.id)) slices[c.id] = c.slices.map(({ id, text }) => ({ id, text }));
  }
  const reviews = {};
  for (const c of competencies) {
    if (c.review.reviewer || c.review.date) reviews[c.id] = { ...c.review };
  }
  const professorReviews = {};
  for (const c of competencies) {
    if (c.professorReview.date) professorReviews[c.id] = { ...c.professorReview };
  }
  saveState({ checked, slices, reviews, professorReviews });
}

function commit(change) {
  persist();
  listeners.forEach((fn) => fn(change));
}

// ---------- Checks ----------

export function setChecked(id, isChecked) {
  if (!allIds().has(id)) return;
  const next = new Set(checked);
  isChecked ? next.add(id) : next.delete(id);
  checked = next;
  commit({ kind: "checks" });
}

export function resetToStart() {
  const ids = allIds();
  checked = new Set(startingIds().filter((id) => ids.has(id)));
  commit({ kind: "checks" });
}

// ---------- Peer review (one per competency) ----------

/** Called on every keystroke while editing; does not ask for a redraw. */
export function setReview(competencyId, { reviewer, date }) {
  const c = findCompetency(competencyId);
  if (!c) return;
  c.review = {
    reviewer: String(reviewer).slice(0, MAX_REVIEWER_LENGTH),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
  };
  commit({ kind: "review", competencyId });
}

export function setProfessorReview(competencyId, { date }) {
  const c = findCompetency(competencyId);
  if (!c) return;
  c.professorReview = {
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
  };
  commit({ kind: "review", competencyId });
}

// ---------- Slices ----------

/** Adds an empty slice at `index` (default: the end) and returns its id. */
export function addSlice(competencyId, index) {
  const c = findCompetency(competencyId);
  if (!c) return null;
  const slice = { id: `${competencyId}-n${++counter}`, text: "" };
  const at = Number.isInteger(index) ? Math.max(0, Math.min(index, c.slices.length)) : c.slices.length;
  c.slices.splice(at, 0, slice);
  customized.add(competencyId);
  commit({ kind: "structure", competencyId });
  return slice.id;
}

/** Called on every keystroke while editing; does not ask for a redraw. */
export function updateSliceText(competencyId, sliceId, text) {
  const slice = findCompetency(competencyId)?.slices.find((s) => s.id === sliceId);
  if (!slice) return;
  slice.text = text.slice(0, MAX_SLICE_LENGTH);
  customized.add(competencyId);
  commit({ kind: "text", competencyId });
}

export function deleteSlice(competencyId, sliceId) {
  const c = findCompetency(competencyId);
  if (!c || !c.slices.some((s) => s.id === sliceId)) return;
  c.slices = c.slices.filter((s) => s.id !== sliceId);
  checked = new Set([...checked].filter((id) => id !== sliceId));
  customized.add(competencyId);
  commit({ kind: "structure", competencyId });
}

/** Run when editing ends: tidy whitespace, drop slices left blank, tidy the reviewer name. */
export function tidyCard(competencyId) {
  const c = findCompetency(competencyId);
  if (!c) return;
  c.review.reviewer = c.review.reviewer.replace(/\s+/g, " ").trim();
  for (const s of c.slices) s.text = s.text.replace(/\s+/g, " ").trim();
  const removed = c.slices.filter((s) => !s.text).map((s) => s.id);
  c.slices = c.slices.filter((s) => s.text);
  if (removed.length) checked = new Set([...checked].filter((id) => !removed.includes(id)));
  customized.add(competencyId);
  commit({ kind: "structure", competencyId });
}