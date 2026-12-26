# ObsidianCore system map

System files provide the UI and automation inside Obsidian; normal user notes
remain in their existing numbered data folders. This map is not a migration.

| Location | Current responsibility | Refactoring boundary |
| --- | --- | --- |
| `00-command/` | Templater commands. Buttons use them only where no plugin command exists (recurring Tasks, subscriptions, Create knowledge, Monthly note); the other buttons run the commands of `upiscium-core-tasks` / `-entities` / `-review` / `-ledger` / `-doctor-fix`, which must be enabled on each device | Keep public paths stable |
| `01-script/` | Templater/QuickAdd scripts and utility implementations | Preserve registered function names; split internals gradually |
| `02-embed/` | Metadata controls, buttons, sections, table wrappers | Preserve public embeds such as knowledge-meta |
| `03-template/` | Initial note content and startup templates | Do not silently change note schema or plugin registrations |
| `04-view/` | The two remaining Dataview views (`tasks/recurring_tasks`, `task_dependencies`); every list / table / chart is drawn by the plugins ([legacy view retirement](99-dev/design/legacy-view-retirement.md)) | Do not add Dataview views; use the plugins' code blocks |
| `90-config/` | Portable configuration payloads that must travel through ordinary Vault sync | Do not place credentials or device-local plugin state here |
| `99-dev/` | Setup contract, validation, tests and design | Run tools from public Core checkout, not the Live Vault |
| `.obsidian/snippets/` (Vault root) | Live/config mirror of the generated Core CSS bundle | Keep byte-identical with the normal-sync distribution copy |

`90-config/styles/obsidian-core.css` is the ordinary-sync delivery copy of the
Core stylesheet. The existing Templater Startup Template copies that exact file
into `<vault.configDir>/snippets/obsidian-core.css` on each device. This avoids
requiring Remotely Save to synchronize the whole Obsidian config directory.
Snippet activation remains a one-time device-local Appearance setting.

Future `05-lib/` remains a reserved direction. Start with the
[ordered renewal plan](99-dev/design/core-renewal.md), the
[public interface registry](99-dev/setup/system-interfaces.json), and the
[automation setup contract](99-dev/setup/README.md).

See [feature consolidation inventory](99-dev/design/feature-consolidation-2026-11.md)
for current keep/merge/retire decisions. `Task: Quick` is retired. The new
`Task: New` QuickAdd UI chooses normal Task / Backlog, while the legacy
`Task: Create` and `Task: Backlog` entrypoints remain functional.

## Task lifecycle

The Task note metadata panel and Task tables offer a **削除** action that moves
only the selected `type: task` note under `02-Task/` into the Obsidian local
trash after confirmation. It never permanently deletes files, modifies
dependent Tasks, or deletes a Recurring Definition. Check `depends_on` on
other Tasks before deleting a parent Task.

Task HUB, Project and Workspace Task panels include **Completed** views,
showing `status: done` Tasks newest-completion-date first. These views also
allow individual deletion. Completed history is shown even when a Task's
Workspace is archived; normal actionable lists keep their existing visibility
rules. Legacy `status: cancelled` remains readable as a closed state, but the
Cancel action is no longer offered and existing notes are not migrated.

**Recurring caveat:** deleting a generated occurrence alone does not suppress
its recurrence; Startup/Generate may recreate the Task while the definition
still schedules that occurrence. Disable or change its Recurring Definition if
it should not be generated again.

To inspect the public system without executing it:

```sh
node 98-System/99-dev/tools/system-reference-audit.mjs --json
```

The output inventories static reference CANDIDATES and registered public
entrypoints. It does not prove that a file is unused or safe to remove. Private
notes, other repositories, actual plugin-local settings, dynamic calls and UI
behaviour are separate checks. See the design document for scope and limits.
