import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();

// The Idea table itself is drawn (and tested against the legacy rendering) by the views plugin.
test("Project and Workspace entries list related, adopted and archived Ideas separately", () => {
  const read = name => fs.readFileSync(path.join(root, name), "utf8");
  const project = read("98-System/02-embed/projects/project-entry-content.md");
  assert.match(project, /\[\[project-idea-table\]\]/);
  assert.match(project, /\[\[project-adopted-idea-table\]\]/);
  assert.match(read("98-System/02-embed/03-table/project-adopted-idea-table.md"), /^```core-ideas\nmode: adopted\nadoptedProject: current\n/m);
  const workspace = read("98-System/02-embed/projects/workspace-entry-content.md");
  for (const embed of ["workspace-idea-table", "workspace-adopted-idea-table", "workspace-archived-idea-table"]) {
    assert.match(workspace, new RegExp(`\\[\\[${embed}\\]\\]`));
  }
});
