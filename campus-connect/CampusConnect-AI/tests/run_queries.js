/*
 * Runs the 15 assignment test queries through the real engine and records the
 * results as JSON + text. These files feed the "Testing and Results" section of
 * the PDF report, so the report contains real output, not hand-written results.
 *   node tests/run_queries.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const Engine = require("../frontend/js/engine.js");

const QUERIES = [
  ["Hello", "greeting"],
  ["What is this chatbot?", "about_bot"],
  ["How can I apply for admission?", "admission_process"],
  ["What documents are required for admission?", "admission_documents"],
  ["How do semester examinations work?", "exam_semester"],
  ["How can I check my results?", "exam_results"],
  ["What engineering departments are available?", "dept_general"],
  ["Tell me about college events", "events_general"],
  ["Does the college have a library?", "facilities_library"],
  ["Are laboratories available?", "facilities_labs"],
  ["What is the attendance requirement?", "faq_attendance"],
  ["How can I participate in workshops?", "events_participate"],
  ["Can you help me with academic information?", "academic_info"],
  ["Tell me something about the college.", "college_info"],
  ["Random unsupported query", "fallback"]
];

const rows = QUERIES.map(([query, expected], i) => {
  const r = Engine.createBot().reply(query);
  const got = r.type === "fallback" ? "fallback" : r.intent;
  return {
    no: i + 1,
    query,
    expected,
    detected: got,
    category: r.category,
    type: r.type,
    confidence: Number(r.confidence.toFixed(2)),
    title: r.title,
    summary: r.intro,
    items: r.sections.reduce((n, s) => n + s.items.length, 0),
    chips: r.chips.length,
    pass: got === expected && (r.title + r.intro).length > 0
  };
});

const outDir = path.join(__dirname, "results");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "query_results.json"), JSON.stringify(rows, null, 2));

const lines = ["CampusConnect AI — assignment test queries", "=".repeat(60)];
rows.forEach((r) =>
  lines.push(`${String(r.no).padStart(2)}. [${r.pass ? "PASS" : "FAIL"}] ${r.query}\n     intent: ${r.detected}  | reply: ${r.title}`)
);
const passed = rows.filter((r) => r.pass).length;
lines.push("=".repeat(60), `Result: ${passed}/${rows.length} passed`);
fs.writeFileSync(path.join(outDir, "query_results.txt"), lines.join("\n") + "\n");
console.log(lines.join("\n"));
process.exit(passed === rows.length ? 0 : 1);
