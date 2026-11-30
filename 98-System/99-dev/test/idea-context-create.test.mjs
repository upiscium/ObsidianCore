import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = file => fs.readFileSync(path.join(root, file), "utf8");

function loadCreate(app, notices) {
  const mod = { exports: {} };
  new Function("module", "exports", "app", "window", "Notice", read("98-System/01-script/create_idea.js"))(
    mod, mod.exports, app, { moment: () => ({ format: () => "2026-11-30" }) }, function (m) { notices.push(m); });
  return mod.exports;
}

const files = {};
const sources = ["reference_utils", "entity_reference_utils", "entity_meta_utils"].map(n => `98-System/01-script/${n}.js`);
const template = "---\ntype: idea\n---\n# __TITLE__\n";

function fileObj(p) { return { path: p, basename: p.split("/").pop().replace(/\.md$/, ""), extension: p.split(".").pop() }; }

function makeVault({ active, notes }) {
  const created = [];
  const entries = { ...notes };
  const objs = Object.fromEntries(Object.keys(entries).map(p => [p, fileObj(p)]));
  const app = {
    vault: {
      getMarkdownFiles: () => Object.values(objs),
      getAbstractFileByPath: p => {
        if (sources.includes(p) || p === "98-System/03-template/01-note/idea-note-template.md") return fileObj(p);
        if (p === "05-Idea") return { children: [] };
        return objs[p] ?? null;
      },
      read: async f => sources.includes(f.path) ? read(f.path) : template,
      createFolder: async () => {},
      create: async (p, content) => { created.push({ path: p, content }); return fileObj(p); }
    },
    metadataCache: { getFileCache: f => ({ frontmatter: entries[f.path] }) },
    fileManager: { generateMarkdownLink: (f, _s, _a, alias) => `[[${f.path.replace(/\.md$/, "")}|${alias}]]` },
    workspace: { getActiveFile: () => active ? objs[active] ?? fileObj(active) : null, getLeaf: () => ({ openFile: async () => {} }) }
  };
  return { app, created };
}

const W = "03-Workspace/Research.md", W2 = "03-Workspace/Personal.md", P = "10-Project/Alpha.md", Q = "10-Project/Other.md";
const baseNotes = {
  [W]: { type: "workspace", lifecycle: "active", title: "Research" },
  [W2]: { type: "workspace", lifecycle: "active", title: "Personal" },
  [P]: { type: "project", status: "running", title: "Alpha", workspace: "[[03-Workspace/Research|Research]]" },
  [Q]: { type: "project", status: "running", title: "Other", workspace: "[[03-Workspace/Personal|Personal]]" }
};

function tpFor(answers, calls = []) {
  return { system: {
    prompt: async () => "My Idea",
    suggester: async (labels, values) => { calls.push(labels); const a = answers.shift(); return a === undefined ? null : values[a]; }
  } };
}

async function run(opts, answers = []) {
  const notices = [];
  const { app, created } = makeVault(opts);
  const calls = [];
  const result = await loadCreate(app, notices)(tpFor(answers, calls));
  return { result, created, notices, calls };
}

test("Workspace Entry presets the Workspace and only offers its own Projects", async () => {
  const { created, calls } = await run({ active: W, notes: baseNotes }, [1]);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], ["▫️ Projectを設定しない", "Alpha"]);
  assert.match(created[0].content, /workspace: "\[\[03-Workspace\/Research\|Research\]\]"/);
  assert.match(created[0].content, /project: "\[\[10-Project\/Alpha\|Alpha\]\]"/);
  assert.match(created[0].content, /status: active\nadopted_project:\nadopted_at:\n/);
});

test("Project Entry presets Workspace and related Project without any chooser or adoption", async () => {
  const { created, calls } = await run({ active: P, notes: baseNotes });
  assert.equal(calls.length, 0);
  assert.match(created[0].content, /workspace: "\[\[03-Workspace\/Research\|Research\]\]"/);
  assert.match(created[0].content, /project: "\[\[10-Project\/Alpha\|Alpha\]\]"/);
  assert.match(created[0].content, /adopted_project:\nadopted_at:\n/);
});

test("global places still require a Workspace and keep Project optional; cancel creates nothing", async () => {
  for (const active of [null, "Dashboard.md", "03-Workspace/Research-note.md"]) {
    const notes = { ...baseNotes, "03-Workspace/Research-note.md": { type: "workspace-note" }, "Dashboard.md": {} };
    const r = await run({ active, notes }, [0, 0]);
    assert.equal(r.calls.length, 2, String(active));
    assert.match(r.created[0].content, /workspace: "\[\[03-Workspace\/Personal|workspace: "\[\[03-Workspace\/Research/);
    const cancelled = await run({ active, notes }, []);
    assert.equal(cancelled.created.length, 0);
  }
});

test("archived or ambiguous Entries are refused and never replaced by another context", async () => {
  const cases = {
    archivedWorkspace: { active: W, notes: { ...baseNotes, [W]: { type: "workspace", lifecycle: "archived" } } },
    stoppedProject: { active: P, notes: { ...baseNotes, [P]: { ...baseNotes[P], status: "stopped" } } },
    archivedOwner: { active: P, notes: { ...baseNotes, [W]: { type: "workspace", lifecycle: "archived", title: "Research" } } },
    orphanProject: { active: P, notes: { ...baseNotes, [P]: { ...baseNotes[P], workspace: "[[Missing]]" } } }
  };
  for (const [name, opts] of Object.entries(cases)) {
    const r = await run(opts, [0, 0]);
    assert.equal(r.created.length, 0, name);
    assert.equal(r.calls.length, 0, name);
    assert.equal(r.notices.length, 1, name);
  }
});

test("Project Entry cancelled Workspace-entry Project chooser creates no file", async () => {
  const r = await run({ active: W, notes: baseNotes }, []);
  assert.equal(r.created.length, 0);
});

test("create command loads the fixed-path script on mobile or when tp.user is missing", async () => {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const text = read("98-System/00-command/create_idea.md").replace(/^<%\*\s*/, "").replace(/\s*-%>\s*$/, "");
  async function exec({ mobile, userFn, source = "module.exports = async () => { globalThis.__created = true; };", missing = false }) {
    const notices = []; let userCalls = 0;
    globalThis.__created = false;
    const app = { vault: {
      getAbstractFileByPath: p => missing ? null : { path: p, extension: "js" },
      read: async () => source } };
    const tp = { app, obsidian: { Platform: { isMobile: mobile }, Notice: function (m) { notices.push(m); } },
      user: userFn ? { create_idea: async () => { userCalls++; } } : {} };
    await new AsyncFunction("tp", "app", "globalThis", text)(tp, app, globalThis);
    return { notices, userCalls, created: globalThis.__created };
  }
  assert.deepEqual(await exec({ mobile: false, userFn: true }), { notices: [], userCalls: 1, created: false });
  assert.equal((await exec({ mobile: true, userFn: true })).created, true);
  assert.equal((await exec({ mobile: false, userFn: false })).created, true);
  assert.equal((await exec({ mobile: true, missing: true })).notices.length, 1);
});

test("Knowledge Promotion drops Idea-only relation and adoption metadata but keeps user metadata", async () => {
  const U = new Function(`"use strict"; return (${read("98-System/01-script/knowledge_promotion_utils.js")});`)();
  const fm = { type: "idea", status: "adopted", workspace: "[[W]]", project: "[[P]]", adopted_project: "[[P]]", adopted_at: "2026-11-01", tags: ["t"], aliases: ["a"], custom: "keep" };
  const next = U.promotedFrontmatter(fm);
  for (const key of ["workspace", "project", "adopted_project", "adopted_at"]) assert.equal(key in next, false, key);
  assert.equal(next.status, "active");
  assert.deepEqual(next.tags, ["t"]);
  assert.equal(next.custom, "keep");
});
