// Which command every Meta Bind button runs. Meta Bind ignores an unknown command id without any message,
// so a typo here would be a button that does nothing.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.join(process.cwd(), "98-System/02-embed");
const files = fs.readdirSync(root, { recursive: true }).filter(name => name.endsWith(".md"));
const buttons = files.flatMap(name => {
  const source = fs.readFileSync(path.join(root, name), "utf8");
  return [...source.matchAll(/^```meta-bind-button\n([\s\S]*?)\n```$/gm)].map(([, yaml]) => ({
    id: yaml.match(/^id: "?([^"\n]+)"?$/m)?.[1],
    commands: [...yaml.matchAll(/^\s+command: "?([^"\n]+)"?$/gm)].map(m => m[1]),
    templates: [...yaml.matchAll(/^\s+templateFile: "?([^"\n]+?)(?:\.md)?"?$/gm)].map(m => m[1]),
  }));
});
const pairs = key => buttons.flatMap(b => b[key].map(target => `${b.id} -> ${target}`)).sort();

const TASKS = "upiscium-core-tasks", ENTITIES = "upiscium-core-entities", REVIEW = "upiscium-core-review", LEDGER = "upiscium-core-ledger";

test("buttons with a plugin equivalent run the plugin command", () => {
  assert.deepEqual(pairs("commands"), [
    "open-daily-note -> daily-notes",
    `task-delete -> ${TASKS}:delete-task`,
    `task-reschedule -> ${TASKS}:reschedule-task`,
    `task-add-dependency -> ${TASKS}:add-parent-dependency`,   // task-note-meta
    `task-add-dependency -> ${TASKS}:add-parent-dependency`,   // task-note-button
    `task-add-child -> ${TASKS}:add-child-dependency`,
    `task-remove-dependency -> ${TASKS}:remove-dependency`,
    `task-select-context -> ${TASKS}:set-task-context`,        // task-note-meta
    `task-select-context -> ${TASKS}:set-task-context`,        // task-group-button
    `create-idea -> ${ENTITIES}:create-idea`,
    `idea-status-adopted -> ${ENTITIES}:adopt-idea`,
    `idea-status-archived -> ${ENTITIES}:archive-idea`,
    `idea-cancel-adoption -> ${ENTITIES}:cancel-idea-adoption`,
    `idea-select-context -> ${ENTITIES}:set-idea-context`,
    `create-workspace -> ${ENTITIES}:create-workspace`,
    `hub-create-workspace -> ${ENTITIES}:create-workspace`,
    `create-workspace-project -> ${ENTITIES}:create-workspace-project`,
    `create-workspace-note -> ${ENTITIES}:create-workspace-note`,
    `create-project-note -> ${ENTITIES}:create-project-note`,
    `rename-project -> ${ENTITIES}:rename-entity`,
    `rename-workspace -> ${ENTITIES}:rename-entity`,
    `delete-project -> ${ENTITIES}:delete-entity`,
    `delete-workspace -> ${ENTITIES}:delete-entity`,
    `promote-to-knowledge -> ${REVIEW}:promote-to-knowledge`,
    `proposal-promote-to-knowledge -> ${REVIEW}:promote-to-knowledge`,
    `proposal-keep-as-idea -> ${REVIEW}:keep-proposal-as-idea`,
    `proposal-discard -> ${REVIEW}:discard-proposal`,
    `add-work -> ${LEDGER}:add-work`,
    `manage-workplaces -> ${LEDGER}:manage-workplaces`,
    "system-doctor-safe-fix -> upiscium-core-doctor-fix:run-safe-fixes",
  ].sort());
});

test("only the buttons without a plugin equivalent still run Templater", () => {
  assert.deepEqual(pairs("templates"), [
    "create-knowledge -> 98-System/00-command/create_knowledge",
    "hub-create-knowledge -> 98-System/00-command/create_knowledge",
    "create-recurring-task -> 98-System/00-command/create_recurring_task",
    "hub-create-recurring-task -> 98-System/00-command/create_recurring_task",
    "generate-recurring-tasks -> 98-System/00-command/generate_recurring_tasks",
    "hub-generate-recurring-tasks -> 98-System/00-command/generate_recurring_tasks",
    "sync-subscriptions -> 98-System/00-command/sync_subscriptions",
    "create-subscription -> 98-System/00-command/create_subscription",
    "open-monthly-note -> 98-System/00-command/open_monthly_note",
  ].sort());
});
