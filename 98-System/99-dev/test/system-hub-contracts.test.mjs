import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");

const hubs = {
  task: "98-System/02-embed/hub/task-hub.md",
  project: "98-System/02-embed/hub/project-hub.md",
  idea: "98-System/02-embed/hub/idea-hub.md",
  knowledge: "98-System/02-embed/hub/knowledge-hub.md",
  ai: "98-System/02-embed/hub/ai-hub.md",
};

test("system-owned Hubs live under 98-System and are registered public interfaces", () => {
  const registry = JSON.parse(read("98-System/99-dev/setup/system-interfaces.json"));
  const exact = new Set(
    registry.groups.filter(group => group.resolution === "exact").flatMap(group => group.paths ?? [])
  );
  for (const hub of Object.values(hubs)) {
    assert.equal(fs.existsSync(path.join(root, hub)), true, hub);
    assert.equal(exact.has(hub), true, hub + " must remain a protected public UI");
  }
});

test("Task HUB pins all reusable detail embeds to canonical exact paths", () => {
  const source = read(hubs.task);
  for (const target of [
    "98-System/02-embed/01-button/task-hub-buttons|task-hub-buttons",
    "98-System/02-embed/05-task/inbox|inbox",
    "98-System/02-embed/05-task/backlog|backlog",
    "98-System/02-embed/05-task/next-7-days|next-7-days",
    "98-System/02-embed/05-task/next-30-days|next-30-days",
    "98-System/02-embed/05-task/later|later",
    "98-System/02-embed/05-task/task-attention|task-attention",
    "98-System/02-embed/05-task/recurring-tasks|recurring-tasks",
  ]) {
    assert.ok(source.includes("[[" + target + "]]"), target);
  }
  assert.doesNotMatch(source, /\[\[(?:backlog|inbox|later)\]\]/);
  assert.doesNotMatch(source, /weekly-review/);
});

test("AI HUB lists only the pending AI proposals and the old pipeline is retired", () => {
  const source = read(hubs.ai);
  assert.match(source, /^# AI HUB$/m);
  assert.match(source, /core-proposals/);
  assert.doesNotMatch(source, /ai_stage_table|ai_dashboard_summary|mode: "(review|processing|delivery|completed|failed)"/);
  assert.doesNotMatch(source, /BUTTON\[/);

  for (const retired of [
    "98-System/04-view/ai/ai_dashboard_summary.js",
    "98-System/04-view/ai/ai_stage_table.js",
    "98-System/05-lib/ai/projection_utils.js",
    "98-System/00-command/keep_ai_candidate_as_idea.md",
    "98-System/01-script/keep_ai_candidate_as_idea.js",
    "98-System/01-script/ai_review_idea_utils.js",
    "98-System/02-embed/01-button/ai-review-buttons.md",
  ]) {
    assert.equal(fs.existsSync(path.join(root, retired)), false, `${retired} must stay retired`);
  }
});

test("Core navigation buttons no longer depend on data-directory system UI files", () => {
  const contracts = [
    ["98-System/02-embed/01-button/dashboard-task-buttons.md", "98-System/02-embed/hub/task-hub", "02-Task/backlog"],
    ["98-System/02-embed/01-button/dashboard-workspace-buttons.md", "98-System/02-embed/hub/project-hub", "10-Project/hub"],
    ["98-System/02-embed/01-button/workspace-buttons.md", "98-System/02-embed/hub/project-hub", "10-Project/hub"],
    ["98-System/02-embed/01-button/dashboard-knowledge-buttons.md", "98-System/02-embed/hub/knowledge-hub", "11-Knowledge/hub"],
    ["98-System/02-embed/01-button/dashboard-ai-buttons.md", "98-System/02-embed/hub/ai-hub", "03-AI/Hub"],
  ];
  for (const [file, canonical, legacy] of contracts) {
    const source = read(file);
    assert.ok(source.includes(canonical), file + " must use canonical Hub");
    assert.equal(source.includes(legacy), false, file + " must not use legacy Hub");
  }
  const aiButtons = read("98-System/02-embed/01-button/dashboard-ai-buttons.md");
  assert.equal(aiButtons.includes("04-AI/Hub"), false, "04-AI remains data-only");
});

test("Core styles contain only canonical Hub selectors", () => {
  const base = read("98-System/90-config/styles/obsidian-core.css");
  const mobile = read("98-System/90-config/styles/obsidian-core-mobile.css");
  for (const canonical of [
    "98-System/02-embed/hub/task-hub",
    "98-System/02-embed/hub/project-hub",
    "98-System/02-embed/hub/knowledge-hub",
    "98-System/02-embed/hub/ai-hub",
  ]) {
    assert.ok(base.includes(canonical), canonical + " missing from base bundle");
    assert.ok(mobile.includes(canonical), canonical + " missing from mobile override");
  }
  for (const legacy of ["11-Knowledge/hub", "02-Memo/hub", "10-Project/hub"]) {
    assert.equal(base.includes(legacy), false, legacy + " must be retired from base bundle");
    assert.equal(mobile.includes(legacy), false, legacy + " must be retired from mobile override");
  }
});
