// PROGRESS: pure math on the data and the set of checked ids. No DOM here.

export function competencyProgress(competency, checked) {
  const total = competency.slices.length;
  const done = competency.slices.filter((s) => checked.has(s.id)).length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0, complete: total > 0 && done === total };
}

// Every row counts equally, so overall = all checked rows / all rows.
export function overallProgress(competencies, checked) {
  let done = 0;
  let total = 0;
  for (const c of competencies) {
    const p = competencyProgress(c, checked);
    done += p.done;
    total += p.total;
  }
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}
