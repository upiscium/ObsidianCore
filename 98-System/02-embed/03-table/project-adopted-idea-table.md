```dvjs
await dv.view("98-System/04-view/ideas/idea_table", {
  mode: "adopted",
  adoptedProject: dv.current().file.path,
  emptyMessage: "このProjectへ正式に採用されたIdeaはありません。"
});
```
