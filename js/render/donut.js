// RENDER: the donut. Each competency's arc size is based on
// how many checklist rows it contains.
// The colored part shows how many rows are completed.

import { competencyProgress, overallProgress } from "../progress.js";
import { el, svgEl } from "../dom.js";

const R = 76;
const CIRC = 2 * Math.PI * R;
const GAP_DEG = 3;

let fills = [];
let tracks = [];
let percentEl;
let host;

// Build the donut chart.
export function buildDonut(container, competencies) {
  host = container;
  host.setAttribute("role", "img");

  const svg = svgEl("svg", {
    viewBox: "0 0 200 200",
    "aria-hidden": "true",
    focusable: "false"
  });

  fills = [];
  tracks = [];

  competencies.forEach((c) => {
    const common = {
      cx: 100,
      cy: 100,
      r: R,
      fill: "none",
      "stroke-width": 22,
      stroke: c.color
    };

    // Background track for each competency.
    const track = svgEl("circle", {
      ...common,
      class: "donut-track",
      "stroke-dasharray": `0 ${CIRC}`
    });

    // Colored progress for each competency.
    const fill = svgEl("circle", {
      ...common,
      class: "donut-fill",
      "stroke-dasharray": `0 ${CIRC}`
    });

    tracks.push(track);
    fills.push(fill);

    svg.append(track, fill);
  });

  percentEl = el("span", { class: "donut-percent" });

  host.append(
    svg,
    el("div", {
      class: "donut-center",
      "aria-hidden": "true"
    }, [
      percentEl,
      el("span", {
        class: "donut-label",
        text: "OVERALL"
      })
    ])
  );
}

// Update the donut whenever progress or rows change.
export function updateDonut(competencies, checked) {
  const totalRows = competencies.reduce(
    (sum, c) => sum + c.slices.length,
    0
  );

  let currentAngle = -90;

  // Prevent gaps from becoming too large for small sections.
  const gap = totalRows > 0
    ? Math.min(GAP_DEG, 180 / totalRows)
    : GAP_DEG;

  competencies.forEach((c, i) => {
    const { percent } = competencyProgress(c, checked);

    // Calculate section size based on number of rows.
    const sectionAngle = totalRows > 0
      ? (c.slices.length / totalRows) * 360
      : 0;

    // Leave a small gap between competency sections.
    const visibleAngle = sectionAngle > 0
      ? Math.max(0, sectionAngle - gap)
      : 0;

    const arcLength = (CIRC * visibleAngle) / 360;

    const rotate = currentAngle + gap / 2;

    const transform = `rotate(${rotate} 100 100)`;

    // Position each competency section.
    tracks[i].setAttribute("transform", transform);
    fills[i].setAttribute("transform", transform);

    // Set the background section size.
    tracks[i].setAttribute(
      "stroke-dasharray",
      `${arcLength} ${CIRC}`
    );

    // Fill the section according to completed rows.
    fills[i].setAttribute(
      "stroke-dasharray",
      `${(arcLength * percent) / 100} ${CIRC}`
    );

    // Move to the next section.
    currentAngle += sectionAngle;
  });

  // Update the overall percentage in the center.
  const overall = overallProgress(competencies, checked);

  percentEl.textContent = `${overall.percent}%`;

  host.setAttribute(
    "aria-label",
    `Overall progress: ${overall.percent} percent, ${overall.done} of ${overall.total} rows checked off`
  );
}
