// ============================================
// ДИАЛОГИ
// ============================================
// Простая очередь реплик в state.dialogue. Отрисовка — в render/dialogue.js.

import { state } from "../core/state.js";

export function openDialogue(speaker, lines, options = {}) {
  const cleaned = Array.isArray(lines)
    ? lines.filter(line => typeof line === "string" && line.length > 0)
    : [];

  if (cleaned.length === 0) {
    state.dialogue = null;
    return null;
  }

  state.dialogue = {
    speaker: speaker || "",
    lines: cleaned,
    index: 0,
    after: options.after || null
  };

  return state.dialogue;
}

export function isDialogueOpen() {
  return Boolean(state.dialogue);
}

// null — диалог ещё открыт (показана следующая строка);
// { after } — диалог закрыт последней строкой или его не было вовсе.
export function advanceDialogue() {
  const dialogue = state.dialogue;

  if (!dialogue) {
    return { after: null };
  }

  if (dialogue.index + 1 < dialogue.lines.length) {
    dialogue.index += 1;
    return null;
  }

  const after = dialogue.after || null;
  state.dialogue = null;

  return { after };
}
