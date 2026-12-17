import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");
const expression = relativePath => new Function(`"use strict"; return (${read(relativePath)});`)();

test("stable knowledge-meta basename delegates to organized Knowledge metadata content", () => {
  assert.equal(
    read("98-System/02-embed/00-meta/knowledge-meta.md"),
    "~~~meta-bind-embed\n[[98-System/02-embed/knowledge/knowledge-meta-content|knowledge-meta-content]]\n~~~\n".replaceAll("~~~", "```"),
  );
  const content = read("98-System/02-embed/knowledge/knowledge-meta-content.md");
  assert.match(content, /knowledge-status-active/);
  assert.match(content, /knowledge-maturity-stable/);
  assert.match(content, /\[\[knowledge-category-dropdown\]\]/);
  assert.match(content, /\[\[knowledge-source-dropdown\]\]/);
});

test("stable updated-knowledge-table is drawn by the views plugin", () => {
  assert.equal(
    read("98-System/02-embed/03-table/updated-knowledge-table.md"),
    "```core-recent-knowledge\n```\n",
  );
});

test("Knowledge public interfaces remain registered and promotion still emits the stable basename", () => {
  const registry = JSON.parse(read("98-System/99-dev/setup/system-interfaces.json"));
  const basename = new Set(
    registry.groups
      .filter(group => group.resolution === "basename")
      .flatMap(group => group.paths ?? []),
  );

  assert.equal(basename.has("98-System/02-embed/00-meta/knowledge-meta.md"), true);
  assert.equal(basename.has("98-System/02-embed/03-table/updated-knowledge-table.md"), true);

  const promotion = read("98-System/01-script/knowledge_promotion_utils.js");
  assert.match(promotion, /const replacement = "```meta-bind-embed\\n\[\[knowledge-meta\]\]\\n```";/);
});
