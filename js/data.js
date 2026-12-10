// DATA ONLY: the 9 competencies and their slices (checklist rows).
// `done: true` marks the rows that were already checked off in the course requirements.
// Saved progress in localStorage overrides these starting values.

const slice = (text, done = false) => ({ text, done });

export const COMPETENCIES = [
  {
    id: "html",
    title: "Semantic and accessible HTML",
    focus: "Meaningful structure, labels, and a page anyone can use with a keyboard.",
    color: "#631722",
    slices: [
      slice("Choose HTML elements according to meaning and structure."),
      slice("Create headings, landmarks, navigation, forms, labels, buttons, and meaningful links."),
      slice("Support keyboard navigation, visible focus, readable text, useful alt text, and appropriate names for interactive controls."),
      slice("Check a page with keyboard-only navigation, browser tools, and an accessibility checker."),
    ],
  },
  {
    id: "css",
    title: "Responsive CSS and inclusive visual design",
    focus: "Layouts that hold up on every screen, zoom level, and text size.",
    color: "#8A2635",
    slices: [
      slice("Build a mobile-first layout with Flexbox, Grid, media queries, and relative sizing."),
      slice("Create a visual system with custom properties, spacing, typography, and color choices."),
      slice("Handle long text, different images, narrow screens, and wider screens without breaking the layout."),
      slice("Organize shared and component-specific styles so they are easy to find and change."),
      slice("Check color contrast, readable text sizing, and spacing that supports comprehension and comfortable interaction."),
      slice("Test reflow, zoom, and text enlargement."),
      slice("Consider motion, animation, and touch-target size as part of an inclusive interface."),
    ],
  },
  {
    id: "js-dom",
    title: "JavaScript, the DOM, and events",
    focus: "Turn data into page updates and respond to what people do.",
    color: "#83521A",
    slices: [
      slice("Use variables, functions, arrays, objects, conditionals, and loops to represent and process information."),
      slice("Select DOM elements and update content, attributes, classes, and generated markup."),
      slice("Respond to click, input, submit, and change events as appropriate."),
      slice("Separate data, rendering, and event-handling responsibilities into understandable functions."),
    ],
  },
  {
    id: "modules",
    title: "Data-driven rendering and modules",
    focus: "Describe repeated content as data and render it with reusable code.",
    color: "#B86B3E",
    slices: [
      slice("Represent repeated content as arrays or objects rather than duplicating markup."),
      slice("Create reusable rendering functions or templates for repeated UI patterns."),
      slice("Split code into modules with clear responsibilities and imports/exports."),
      slice("Keep data, application logic, and presentation concerns reasonably separated."),
    ],
  },
  {
    id: "apis",
    title: "APIs and asynchronous programming",
    focus: "Fetch data safely and show every state the request can be in.",
    color: "#F2AB61",
    slices: [
      slice("Make requests with `fetch` and use promises or `async`/`await` correctly."),
      slice("Read the response status and convert response data from JSON."),
      slice("Represent loading, success, empty, and error states in the interface."),
      slice("Keep secrets out of source code and follow the API's documented requirements."),
      slice("Inspect requests and responses with browser developer tools."),
    ],
  },
  {
    id: "state",
    title: "Application state, navigation, and interaction",
    focus: "Remember what matters, keep the UI in sync, and handle bad input gracefully.",
    color: "#3B513E",
    slices: [
      slice("Identify information the interface needs to remember during a session."),
      slice("Manage state so changes are reflected consistently in the interface."),
      slice("Save and retrieve appropriate data with `localStorage` when persistence is useful."),
      slice("Validate stored data and handle missing, malformed, or outdated values."),
      slice("Create links that carry an identifier or other context in the URL."),
      slice("Read and validate search parameters with browser APIs."),
      slice("Fetch or select detail data based on a URL parameter."),
      slice("Handle missing, invalid, or unknown parameters with a useful user experience."),
      slice("Model open and closed states clearly in JavaScript and CSS."),
      slice("Keep visual state, keyboard behavior, and ARIA state synchronized."),
      slice("Support Escape, focus movement, click-away behavior, or other appropriate interaction details."),
      slice("Reuse interaction logic across pages or components."),
    ],
  },
  {
    id: "seo",
    title: "SEO",
    focus: "Pages that people and search engines can both understand.",
    color: "#8CA383",
    slices: [
      slice("Provide useful titles, descriptions, headings, links, and other discoverability information."),
      slice("Use meaningful page structure and link text to help people and search engines understand the content."),
      slice("Check that metadata, headings, images, and links support the page's purpose."),
    ],
  },
  {
    id: "collab",
    title: "Collaboration and technical communication",
    focus: "Clear tasks, early communication, and respectful, useful feedback.",
    color: "#A77F86",
    slices: [
      slice("Break work into a useful issue, task, or milestone with a clear definition of done."),
      slice("Communicate progress, questions, blockers, and integration needs early."),
      slice("Review another person's work with specific, respectful, actionable feedback."),
      slice("Record important decisions, alternatives considered, and reasons for the final choice."),
      slice("Integrate team changes while maintaining quality and ownership of your contribution."),
    ],
  },
  {
    id: "deploy",
    title: "Performance and deployment",
    focus: "Ship a fast, working site and know why local and production differ.",
    color: "#D8C1C0",
    optional: true,
    slices: [
      slice("Check page performance, image behavior, and unnecessary network or script work."),
      slice("Run lint, build, preview, and other project checks consistently."),
      slice("Deploy a working site and recognize differences between local and production environments."),
      slice("Investigate an incorrect asset path, missing environment variable, or build failure."),
    ],
  },
];

// Give every slice a stable id like "html-1", "css-3".
COMPETENCIES.forEach((c) => c.slices.forEach((s, i) => { s.id = `${c.id}-${i + 1}`; }));

// Longest allowed slice text.
export const MAX_SLICE_LENGTH = 300;

// Longest allowed peer reviewer name.
export const MAX_REVIEWER_LENGTH = 80;