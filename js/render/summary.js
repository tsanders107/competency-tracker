// RENDER: the list of competency names with percent and a progress bar.
import { competencyProgress } from "../progress.js";
import { el } from "../dom.js";

const refs = new Map();

export function buildSummary(list, competencies) {
  for (const c of competencies) {
    const percent = el("span", { class: "summary-percent" });
    const detail = el("span", { class: "visually-hidden" });
    const fill = el("span", { class: "bar-fill" });

    const item = el("li", { class: "summary-item", style: `--accent:${c.color}` }, [
      el("span", { class: "dot", "aria-hidden": "true" }),
      el("a", { class: "summary-link", href: `#card-${c.id}`, text: c.title }),
      el("span", {}, [percent, detail]),
      el("span", { class: "bar", "aria-hidden": "true" }, [fill]),
    ]);
    list.append(item);
    refs.set(c.id, { percent, detail, fill });
  }
}

export function updateSummary(competencies, checked) {
  for (const c of competencies) {
    const { done, total, percent } = competencyProgress(c, checked);
    const r = refs.get(c.id);
    r.percent.textContent = `${percent}%`;
    r.detail.textContent = ` (${done} of ${total} rows)`;
    r.fill.style.setProperty("--value", `${percent}%`);
  }
}
