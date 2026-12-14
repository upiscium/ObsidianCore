import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");
const expression = relativePath =>
  new Function(`"use strict"; return (${read(relativePath)});`)();

function compileDvjs(relativePath) {
  const source = read(relativePath);
  const match = source.match(/^\`\`\`dvjs\r?\n([\s\S]*?)\r?\n\`\`\`\s*$/);
  assert.ok(match, `${relativePath} must contain one dvjs block`);
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  assert.doesNotThrow(() => new AsyncFunction(
    "dv", "input", "app", "moment", "document", "Notice",
    match[1],
  ));
}

function compileView(relativePath) {
  const source = read(relativePath);
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  assert.doesNotThrow(() => new AsyncFunction(
    "dv", "input", "app", "moment", "document", "Notice",
    source,
  ));
}

test("Finance embeds draw the plugins' code blocks (and the Subscription table the views plugin's)", () => {
  const blocks = new Map([
    ["98-System/02-embed/04-viz/budget-visualiser.md", "ledger-summary"],
    ["98-System/02-embed/04-viz/daily-budget.md", "ledger-daily"],
    ["98-System/02-embed/04-viz/per-day-budget.md", "ledger-per-day"],
    ["98-System/02-embed/04-viz/categorized-expense-visualiser.md", "ledger-categories"],
    ["98-System/02-embed/04-viz/categorized-income-visualiser.md", "ledger-income-categories"],
    ["98-System/02-embed/dashboard/finance-summary.md", "ledger-dashboard"],
    ["98-System/02-embed/03-table/subscription-table.md", "core-subscriptions"],
  ]);
  for (const [embed, block] of blocks) {
    assert.equal(read(embed), `\`\`\`${block}\n\`\`\`\n`);
  }

});

test("Finance/Subscription public interfaces are explicitly protected", () => {
  const registry = JSON.parse(read("98-System/99-dev/setup/system-interfaces.json"));
  const basename = new Set(
    registry.groups
      .filter(group => group.resolution === "basename")
      .flatMap(group => group.paths ?? []),
  );

  for (const publicPath of [
    "98-System/02-embed/03-table/subscription-table.md",
    "98-System/02-embed/04-viz/budget-visualiser.md",
    "98-System/02-embed/04-viz/categorized-expense-visualiser.md",
    "98-System/02-embed/04-viz/categorized-income-visualiser.md",
    "98-System/02-embed/04-viz/daily-budget.md",
    "98-System/02-embed/04-viz/per-day-budget.md",
    "98-System/02-embed/01-button/dashboard-subscription-buttons.md",
    "98-System/02-embed/00-meta/subscription-meta.md",
  ]) {
    assert.equal(basename.has(publicPath), true, `${publicPath} must remain a basename interface`);
  }

  const exactCommandGroup = registry.groups.find(group =>
    group.resolution === "exact" &&
    (group.paths ?? []).includes("98-System/00-command/create_subscription.md")
  );
  assert.ok(exactCommandGroup);
  assert.equal((exactCommandGroup.known_empty ?? []).includes("98-System/00-command/create_subscription.md"), false);

  const userFunctions = new Set(
    registry.groups
      .filter(group => group.resolution === "user_function")
      .flatMap(group => group.paths ?? []),
  );
  assert.equal(userFunctions.has("98-System/01-script/create_subscription.js"), true);
  assert.equal(userFunctions.has("98-System/01-script/sync_subscriptions.js"), true);
  assert.equal(userFunctions.has("98-System/01-script/sync_subscription.js"), false);
  assert.equal(
    fs.existsSync(path.join(root, "98-System/01-script/sync_subscription.js")),
    false,
    "legacy singular sync implementation must remain retired"
  );
});

test("Subscription actions delegate to canonical user functions and runtime schema", () => {
  const buttons = read("98-System/02-embed/01-button/dashboard-subscription-buttons.md");
  const syncCommand = read("98-System/00-command/sync_subscriptions.md");
  const createCommand = read("98-System/00-command/create_subscription.md");
  const syncScript = read("98-System/01-script/sync_subscriptions.js");
  const createScript = read("98-System/01-script/create_subscription.js");
  const runtime = read("98-System/05-lib/finance/subscription_runtime_utils.js");

  assert.match(buttons, /id: "sync-subscriptions"/);
  assert.match(buttons, /templateFile: 98-System\/00-command\/sync_subscriptions\.md/);
  assert.match(buttons, /id: "create-subscription"/);
  assert.match(buttons, /templateFile: 98-System\/00-command\/create_subscription\.md/);

  assert.match(syncCommand, /tp\.user\.sync_subscriptions\(tp\)/,
    "desktop must preserve the canonical user function");
  assert.match(syncCommand, /98-System\/01-script\/sync_subscriptions\.js/,
    "mobile must dispatch the same canonical script");
  assert.match(syncCommand, /Platform\?\.isMobile === true/);
  assert.equal(createCommand, "<%* await tp.user.create_subscription(tp); %>\n");

  assert.match(syncScript, /subscription_runtime_utils\.js/);
  assert.match(createScript, /subscription_runtime_utils\.js/);
  assert.match(runtime, /registryFolder: "96-Global\/00-subscription"/);
  assert.match(runtime, /monthlyFolder: "01-MonthlyNote"/);
  assert.match(runtime, /expenseHeading: "# 今月の支出"/);
});

test("Dashboard keeps Finance summary/actions and embeds Subscription registry", () => {
  const dashboardFinance = read("98-System/02-embed/dashboard/work-finance.md");
  const daily = read("98-System/03-template/01-note/daily-note-template.md");
  const monthly = read("98-System/03-template/01-note/monthly-note-template.md");

  const expectedDashboard = [
    "[[work-summary]]",
    "[[98-System/02-embed/dashboard/finance-summary|dashboard-finance-summary]]",
    "[[dashboard-subscription-buttons]]",
    "[[subscription-table]]",
  ];
  let previous = -1;
  for (const embed of expectedDashboard) {
    const index = dashboardFinance.indexOf(embed);
    assert.ok(index > previous, `${embed} must keep Dashboard ordering`);
    previous = index;
  }
  assert.match(dashboardFinance, /```meta-bind-embed\r?\n\[\[subscription-table\]\]\r?\n```/);
  assert.doesNotMatch(dashboardFinance, /\[\[budget-visualiser\]\]/);

  assert.match(daily, /\[\[daily-budget\]\]/);
  assert.match(monthly, /target_month: "<% tp\.file\.title %>"/);
  assert.match(monthly, /\[\[budget-visualiser\]\]/);
  assert.match(monthly, /\[\[per-day-budget\]\]/);
  assert.match(monthly, /\[\[categorized-expense-visualiser\]\]/);
  assert.match(monthly, /\[\[categorized-income-visualiser\]\]/);
});
