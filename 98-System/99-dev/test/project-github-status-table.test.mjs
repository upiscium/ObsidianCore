import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");

const entryPath = "98-System/02-embed/projects/project-entry-content.md";
const embedPath = "98-System/02-embed/03-table/project-github-status.md";
const viewPath = "98-System/04-view/projects/project_github_status.js";


test("Project Entry wires the GitHub Status Dataview embed", () => {
  const entry = read(entryPath);
  const embed = read(embedPath);

  assert.match(entry, /\[\[project-github-status\]\]/);
  assert.equal(embed, "```core-github-status\n```\n");   // drawn by the views plugin
});


