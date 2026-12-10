// STORAGE: save and load checked rows, edited slices, and peer reviews with localStorage,
// validating everything that comes back (missing, malformed, or outdated values).
import { MAX_SLICE_LENGTH, MAX_REVIEWER_LENGTH } from "./data.js";

const KEY = "competency-tracker:v1";
const USERNAME_KEY = "competency-tracker:username";
const DEFAULT_USERNAME = "user name";
const MAX_USERNAME_LENGTH = 40;
const ID_PATTERN = /^[a-z0-9-]{1,40}$/i;

const cleanUsername = (value) => typeof value === "string"
  ? value.replace(/\s+/g, " ").trim().slice(0, MAX_USERNAME_LENGTH)
  : "";

export function loadUsername() {
  try {
    return cleanUsername(localStorage.getItem(USERNAME_KEY)) || DEFAULT_USERNAME;
  } catch {
    return DEFAULT_USERNAME;
  }
}

export function saveUsername(value) {
  const username = cleanUsername(value) || DEFAULT_USERNAME;
  try {
    localStorage.setItem(USERNAME_KEY, username);
  } catch {
    /* storage unavailable: the default remains usable for this session */
  }
  return username;
}

const isRealDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

/** Keeps only well-formed slices: string id and non-empty text, ids unique across everything. */
function cleanSlices(list, seen) {
  if (!Array.isArray(list)) return null;
  const out = [];
  for (const item of list) {
    if (!item || typeof item.id !== "string" || typeof item.text !== "string") continue;
    const text = item.text.replace(/\s+/g, " ").trim().slice(0, MAX_SLICE_LENGTH);
    if (!text || !ID_PATTERN.test(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push({ id: item.id, text });
  }
  return out;
}

/** A peer review is a reviewer name and/or a real YYYY-MM-DD date; anything else is dropped. */
function cleanReview(item) {
  if (!item || typeof item !== "object") return null;
  const reviewer = typeof item.reviewer === "string" ? item.reviewer.replace(/\s+/g, " ").trim().slice(0, MAX_REVIEWER_LENGTH) : "";
  const date = isRealDate(item.date) ? item.date : "";
  return reviewer || date ? { reviewer, date } : null;
}

function cleanProfessorReview(item) {
  const date = isRealDate(item?.date) ? item.date : "";
  return date ? { date } : null;
}

const isPlainObject = (value) => value && typeof value === "object" && !Array.isArray(value);

/**
 * Returns { checked, slices, reviews }, or null if nothing usable is saved.
 *   checked: string[] | null (checked again against real ids in state.js)
 *   slices:  { [competencyId]: {id, text}[] }
 *   reviews: { [competencyId]: {reviewer, date} }
 *   professorReviews: { [competencyId]: {date} }
 */
export function loadSaved() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return null;
    const data = JSON.parse(raw);
    if (!isPlainObject(data)) return null;

    const checked = Array.isArray(data.checked) ? data.checked.filter((id) => typeof id === "string") : null;

    const slices = Object.create(null);
    const seen = new Set();
    if (isPlainObject(data.slices)) {
      for (const [competencyId, list] of Object.entries(data.slices)) {
        const clean = cleanSlices(list, seen);
        if (clean) slices[competencyId] = clean;
      }
    }

    const reviews = Object.create(null);
    if (isPlainObject(data.reviews)) {
      for (const [competencyId, item] of Object.entries(data.reviews)) {
        const clean = cleanReview(item);
        if (clean) reviews[competencyId] = clean;
      }
    }

    const professorReviews = Object.create(null);
    if (isPlainObject(data.professorReviews)) {
      for (const [competencyId, item] of Object.entries(data.professorReviews)) {
        const clean = cleanProfessorReview(item);
        if (clean) professorReviews[competencyId] = clean;
      }
    }

    return { checked, slices, reviews, professorReviews };
  } catch {
    return null; // storage blocked or JSON malformed
  }
}

export function saveState({ checked, slices, reviews, professorReviews }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ checked: [...checked], slices, reviews, professorReviews }));
  } catch {
    /* storage unavailable: the tracker still works for this session */
  }
}
