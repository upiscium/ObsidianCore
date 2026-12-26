```meta-bind-button
label: "Rename Workspace"
icon: "pencil"
style: default
class: oc-action
hidden: true
id: rename-workspace
action:
  type: command
  command: upiscium-core-entities:rename-entity
```
`BUTTON[rename-workspace]`

```meta-bind-button
label: "フォルダ削除 (Workspace)"
icon: "trash-2"
style: destructive
class: oc-action
hidden: true
id: delete-workspace
action:
  type: command
  command: upiscium-core-entities:delete-entity
```
**注意:** このWorkspaceフォルダ全体（配下のNoteを含む）をゴミ箱へ移動します。別フォルダのProjectは残ります。

`BUTTON[delete-workspace]`
