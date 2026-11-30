<%*
const safeNotice = tp?.obsidian?.Notice ?? globalThis.Notice;
try {
  if (!tp) throw new Error("Templater unavailable");
  const scriptPath = "98-System/01-script/create_idea.js";
  if (tp.obsidian?.Platform?.isMobile === true || typeof tp.user?.create_idea !== "function") {
    const appRef = tp.app ?? globalThis.app;
    const file = appRef?.vault?.getAbstractFileByPath(scriptPath);
    if (!file || file.path !== scriptPath || file.extension !== "js") throw new Error("script unavailable");
    const source = await appRef.vault.read(file);
    if (typeof source !== "string" || source.length === 0 || source.length > 200000) throw new Error("invalid script");
    const mod = { exports: {} };
    new Function("module", "exports", "app", "window", "Notice", source)(mod, mod.exports, appRef, globalThis.window, safeNotice);
    if (typeof mod.exports !== "function") throw new Error("script unavailable");
    await mod.exports(tp);
  } else {
    await tp.user.create_idea(tp);
  }
} catch {
  if (typeof safeNotice === "function") new safeNotice("Ideaを作成できませんでした。設定を確認してください。", 8000);
}
-%>
