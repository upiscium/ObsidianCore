import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");
const expression = relativePath => new Function(`"use strict"; return (${read(relativePath)});`)();

test("the remaining Dataview Task view (recurring_tasks) compiles", () => {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  for (const relativePath of [
    "98-System/04-view/tasks/recurring_tasks.js",
  ]) {
    assert.doesNotThrow(() => new AsyncFunction(
      "dv", "input", "app", "document", "Notice", "window",
      read(relativePath),
    ));
  }
});

