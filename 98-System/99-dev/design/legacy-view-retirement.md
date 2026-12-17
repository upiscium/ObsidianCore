# Legacy Dataview view retirement

Follows [public-dataview-retirement.md](public-dataview-retirement.md) and the embed replacement
(#254, #256, #257, plus the CSS fix #255): every `98-System/02-embed/**` list, table and chart is now a code block of the
plugins in https://github.com/upiscium/obsidian-core-plugins (`core-*` from `upiscium-core-views`, `ledger-*` from the Ledger plugin).
The plugins were compared with these Dataview views cell by cell (and element by element) before the embeds were switched, and the
switch was confirmed on devices.

## Removed
- `04-view/ai/proposal_table`, `finance/*` (7 views), `ideas/idea_table`, `knowledge/*` (2), `projects/*` (6), `tasks/task_table`, `tasks/task_attention`, `work/*` (3).
- Their libraries: `05-lib/finance/finance_view_utils`, `subscription_view_utils`, `05-lib/knowledge/knowledge_view_utils`,
  `05-lib/projects/entity_view_utils`, `05-lib/work/work_time_utils`, `05-lib/tasks/task_table_view_utils`.
- The tests that only exercised those views / libraries (rendering, view-model and source-shape contracts). The same behavior is
  covered in the plugin repository by tests that run the legacy views (kept there as snapshots) against the plugins.
  Tests that also checked embeds, templates, commands or the registry were kept and only lost their view assertions.

## Kept
- `04-view/tasks/recurring_tasks` (editing UI; waits for the ObsidianAutomation design, #654).
- `04-view/task_dependencies`: Task notes created from the template contain `dv.view("98-System/04-view/task_dependencies")`
  in their own body, so removing it would break existing notes. Retire it after those notes are migrated.
- `05-lib/shared/view_utils`, `05-lib/finance/subscription_*_utils`, `05-lib/work/workplace_registry` (used by commands / scripts).
- All `01-script` libraries (commands still use them).

## Going back
This change is one revert. Earlier design documents keep naming the removed files; they are the audit trail.
