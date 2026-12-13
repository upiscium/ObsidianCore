import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const file = "98-System/04-view/ideas/idea_table.js";
const source = fs.readFileSync(path.join(root, file), "utf8");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

function date(value) {
  return value === null ? null : { toFormat: pattern => {
    assert.equal(pattern, "yyyy-MM-dd");
    return value;
  } };
}
function idea(name, { status = "active", workspace = "[[03-Workspace/Research|Research]]",
    project = null, adopted_project = null, adopted_at = null, mday = "2026-10-27" } = {}) {
  return {
    type: "idea", status, workspace, project, adopted_project, adopted_at,
    file: { path: "05-Idea/" + name + ".md", link: { path: "05-Idea/" + name + ".md" },
      mtime: date(mday), mday: date(mday) },
  };
}
function entity(type, folder, name) {
  return { type, file: { path: `${folder}/${name}.md`, name, basename: name } };
}
const research = entity("workspace", "03-Workspace", "Research");
const alpha = entity("project", "10-Project", "Alpha");
const beta = entity("project", "10-Project", "Beta");

async function render(input, ideas, { workspaces = [research], projects = [alpha, beta] } = {}) {
  const output = { tables: [], paragraphs: [], sources: [] };
  const list = items => {
    let selected = [...items];
    return {
      where(predicate) { selected = selected.filter(predicate); return this; },
      [Symbol.iterator]() { return selected[Symbol.iterator](); },
    };
  };
  const dv = {
    io: { async load(name) { return fs.readFileSync(path.join(root, name), "utf8"); } },
    pages(query) {
      output.sources.push(query);
      return list(query === '"03-Workspace"' ? workspaces : query === '"10-Project"' ? projects : ideas);
    },
    fileLink(target, embed, label) { return { link: target, label }; },
    compare(a, b) {
      return String(a?.toFormat?.("yyyy-MM-dd") ?? a ?? "")
        .localeCompare(String(b?.toFormat?.("yyyy-MM-dd") ?? b ?? ""));
    },
    table(headers, rows) { output.tables.push({ headers, rows }); },
    paragraph(text) { output.paragraphs.push(text); },
  };
  await new AsyncFunction("dv", "input", source)(dv, input);
  return output;
}

test("Idea table renders nonempty active inventory with safe date formatting", async () => {
  const items = [
    idea("Earlier", { mday: "2026-10-12" }),
    idea("Latest", { mday: "2026-10-27" }),
    idea("Archived", { status: "archived" }),
  ];
  const result = await render({ mode: "active" }, items);
  assert.ok(result.sources.includes('"05-Idea"'));
  assert.equal(result.tables.length, 1);
  assert.deepEqual(result.tables[0].headers, ["Idea", "Workspace", "関連Project", "Status", "最終更新日"]);
  assert.deepEqual(result.tables[0].rows.map(r => r[0].path), ["05-Idea/Latest.md", "05-Idea/Earlier.md"]);
  assert.deepEqual(result.tables[0].rows.map(r => r[4]), ["2026-10-27", "2026-10-12"]);
  assert.deepEqual(result.paragraphs, []);
});

test("Workspace and related Project are clickable only when they resolve to exactly one page", async () => {
  const items = [
    idea("Linked", { project: "[[10-Project/Alpha|Alpha]]" }),
    idea("ByName", { project: "[[Alpha]]" }),
    idea("Missing", { project: "[[10-Project/Nope]]", workspace: "[[03-Workspace/Nowhere]]" }),
    idea("Unset"),
  ];
  const result = await render({ mode: "active", limit: null }, items);
  const rows = Object.fromEntries(result.tables[0].rows.map(r => [r[0].path.split("/")[1].replace(".md", ""), r]));
  assert.deepEqual(rows.Linked[1], { link: "03-Workspace/Research.md", label: "Research" });
  assert.deepEqual(rows.Linked[2], { link: "10-Project/Alpha.md", label: "Alpha" });
  assert.deepEqual(rows.ByName[2], { link: "10-Project/Alpha.md", label: "Alpha" });
  assert.equal(rows.Missing[1], "Nowhere（未解決）");   // no guessed link
  assert.equal(rows.Missing[2], "Nope（未解決）");
  assert.equal(rows.Unset[2], "—");
});

test("an ambiguous short name is never linked", async () => {
  const twin = entity("project", "10-Project/Other", "Alpha");
  const result = await render({ mode: "active" }, [idea("A", { project: "[[Alpha]]" })], { projects: [alpha, twin] });
  assert.equal(result.tables[0].rows[0][2], "Alpha（未解決）");
});

test("adopted view separates the related Project from the formal target and shows the adoption date", async () => {
  const items = [
    idea("Formal", { status: "adopted", project: "[[10-Project/Alpha]]", adopted_project: "[[10-Project/Beta|Beta]]", adopted_at: "2026-10-20" }),
    idea("Old", { status: "adopted" }),
    idea("Active"),
  ];
  const result = await render({ mode: "adopted" }, items);
  assert.deepEqual(result.tables[0].headers,
    ["Idea", "Workspace", "関連Project", "採用先Project", "採用日", "Status", "最終更新日"]);
  const rows = Object.fromEntries(result.tables[0].rows.map(r => [r[0].path.split("/")[1].replace(".md", ""), r]));
  assert.deepEqual(rows.Formal[2], { link: "10-Project/Alpha.md", label: "Alpha" });
  assert.deepEqual(rows.Formal[3], { link: "10-Project/Beta.md", label: "Beta" });
  assert.equal(rows.Formal[4], "2026-10-20");
  assert.equal(rows.Old[3], "未設定（旧形式）");        // shown, not hidden
  assert.equal(rows.Old[4], "—");
  assert.equal(result.tables[0].rows.length, 2);
});

test("related-Project and adopted-Project filters are different filters", async () => {
  const items = [
    idea("RelatedOnly", { project: "[[10-Project/Alpha]]" }),
    idea("AdoptedHere", { status: "adopted", project: "[[10-Project/Beta]]", adopted_project: "[[10-Project/Alpha]]", adopted_at: "2026-10-20" }),
    idea("AdoptedElsewhere", { status: "adopted", adopted_project: "[[10-Project/Beta]]", adopted_at: "2026-10-21" }),
  ];
  const active = await render({ mode: "active", project: "10-Project/Alpha.md" }, items);
  assert.deepEqual(active.tables[0].rows.map(r => r[0].path), ["05-Idea/RelatedOnly.md"]);
  const adopted = await render({ mode: "adopted", adoptedProject: "10-Project/Alpha.md" }, items);
  assert.deepEqual(adopted.tables[0].rows.map(r => r[0].path), ["05-Idea/AdoptedHere.md"]);
  const related = await render({ mode: "adopted", project: "10-Project/Alpha.md" }, items);
  assert.equal(related.tables.length, 0);  // related to Alpha only for the active one, not for adopted ones
});

test("archived and all views keep the adoption history visible", async () => {
  const items = [idea("Kept", { status: "archived", adopted_project: "[[10-Project/Alpha]]", adopted_at: "2026-10-01" })];
  const archived = await render({ mode: "archived" }, items);
  assert.deepEqual(archived.tables[0].rows[0][3], { link: "10-Project/Alpha.md", label: "Alpha" });
  assert.equal(archived.tables[0].rows[0][4], "2026-10-01");
  const all = await render({ mode: "all" }, [...items, idea("Open")]);
  assert.equal(all.tables[0].rows.length, 2);
});

test("Idea table preserves workspace and project filtering and recent limit", async () => {
  const items = [
    idea("Mismatch", { workspace: "[[03-Workspace/Personal]]", mday: "2026-10-31" }),
    idea("Unscoped-Project", { project: null, mday: "2026-10-30" }),
    idea("Older", { project: "[[10-Project/Alpha|Alpha]]", mday: "2026-10-24" }),
    idea("Recent", { project: "[[10-Project/Alpha|Alpha]]", mday: "2026-10-27" }),
  ];
  const result = await render({
    mode: "active",
    workspace: "03-Workspace/Research.md",
    project: "10-Project/Alpha.md",
    limit: 1,
  }, items);
  assert.equal(result.tables.length, 1);
  assert.deepEqual(result.tables[0].rows.map(r => r[0].path), ["05-Idea/Recent.md"]);
});

test("Idea table handles blank modified date and empty adopted inventory", async () => {
  const result = await render({ mode: "active" }, [idea("MissingDate", { mday: null })]);
  assert.equal(result.tables[0].rows[0][4], "—");
  const empty = await render({ mode: "adopted", emptyMessage: "empty" }, [idea("Open")]);
  assert.equal(empty.tables.length, 0);
  assert.deepEqual(empty.paragraphs, ["empty"]);
});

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
