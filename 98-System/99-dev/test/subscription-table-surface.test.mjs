import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");
const tableEmbed = "98-System/02-embed/03-table/subscription-table.md";
const tableView = "98-System/04-view/finance/subscription_table.js";
const tableHelper = "98-System/05-lib/finance/subscription_view_utils.js";
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

function dvjsSource(markdown) {
  const match = markdown.match(/^```dvjs\r?\n([\s\S]*?)\r?\n```\s*$/);
  assert.ok(match, "stable Subscription table must be an executable DataviewJS embed");
  return match[1];
}

test("Subscription renders inline on Dashboard and in new Monthly Notes", () => {
  const dashboard = read("98-System/02-embed/dashboard/work-finance.md");
  const monthly = read("98-System/03-template/01-note/monthly-note-template.md");

  assert.match(dashboard, /\[\[dashboard-subscription-buttons\]\]/);
  const tableDirective = "```meta-bind-embed\n[[subscription-table]]\n```";
  assert.equal(dashboard.split(tableDirective).length - 1, 1,
    "Dashboard must render the public Subscription table exactly once");
  assert.ok(dashboard.indexOf("[[dashboard-subscription-buttons]]") < dashboard.indexOf(tableDirective),
    "Subscription table should follow the Sync/Add controls");
  assert.ok(fs.existsSync(path.join(root, tableEmbed)), "Dashboard table embed must resolve");
  assert.doesNotMatch(dashboard, /\[\[98-System\/02-embed\/03-table\/subscription-table\|/,
    "Dashboard must not fall back to a navigation link");

  const financeIndex = monthly.indexOf("# 💰 今月の家計簿");
  const tableIndex = monthly.indexOf("## サブスクリプション（登録一覧）");
  const workIndex = monthly.indexOf("# 🕒 勤務時間");
  assert.ok(financeIndex >= 0 && financeIndex < tableIndex && tableIndex < workIndex);
  assert.match(monthly, /## サブスクリプション（登録一覧）\r?\n```meta-bind-embed\r?\n\[\[subscription-table\]\]\r?\n```/);
  assert.equal((monthly.match(/\[\[subscription-table\]\]/g) ?? []).length, 1);
  assert.doesNotMatch(monthly, /```meta-bind-embed\r?\n\s*\r?\n```/, "do not leave an empty Meta Bind embed");
});

