import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");
const expression = relativePath => new Function(`"use strict"; return (${read(relativePath)});`)();

test("stable Project and Workspace entry basenames delegate to organized composition", () => {
  assert.equal(
    read("98-System/02-embed/02-entry/project-entry.md"),
    "```meta-bind-embed\n[[98-System/02-embed/projects/project-entry-content|project-entry-content]]\n```\n",
  );
  assert.equal(
    read("98-System/02-embed/02-entry/workspace-entry.md"),
    "```meta-bind-embed\n[[98-System/02-embed/projects/workspace-entry-content|workspace-entry-content]]\n```\n",
  );
  assert.match(read("98-System/02-embed/projects/project-entry-content.md"), /\[\[project-github-status\]\]/);
  assert.doesNotMatch(read("98-System/02-embed/projects/project-entry-content.md"), /entity-task-health|Task Health/);
  assert.match(read("98-System/02-embed/projects/workspace-entry-content.md"), /\[\[active-project-table\]\]/);
  assert.doesNotMatch(read("98-System/02-embed/projects/workspace-entry-content.md"), /entity-task-health|Task Health/);
});

test("public interface registry protects Project Workspace basename surfaces", () => {
  const registry = JSON.parse(read("98-System/99-dev/setup/system-interfaces.json"));
  const basename = new Set(registry.groups.filter(group => group.resolution === "basename").flatMap(group => group.paths ?? []));
  for (const publicEmbed of [
    "98-System/02-embed/02-entry/project-entry.md",
    "98-System/02-embed/02-entry/workspace-entry.md",
    "98-System/02-embed/03-table/active-project-table.md",
    "98-System/02-embed/03-table/archived-project-table.md",
    "98-System/02-embed/03-table/workspace-table.md",
    "98-System/02-embed/03-table/high-priority-project-table.md",
    "98-System/02-embed/03-table/project-github-status.md",
  ]) assert.equal(basename.has(publicEmbed), true, `${publicEmbed} must remain protected`);
});
