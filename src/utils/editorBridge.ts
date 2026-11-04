/**
 * Puente mínimo con el editor contentEditable.
 *
 * Al abrir un diálogo (p.ej. el selector de nodos) el editor pierde el foco y la
 * selección. Guardamos el rango antes y lo restauramos al insertar.
 */

let savedRange: Range | null = null;

export const EDITOR_ID = 'content-editable';
export const TITLE_ID = 'title-input';

export function getEditor(): HTMLElement | null {
  return typeof document === 'undefined' ? null : document.getElementById(EDITOR_ID);
}

export function saveSelection(): void {
  const editor = getEditor();
  const sel = window.getSelection();
  if (!editor || !sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if (editor.contains(range.commonAncestorContainer)) savedRange = range.cloneRange();
}

function restoreSelection(editor: HTMLElement): void {
  editor.focus();
  const sel = window.getSelection();
  if (!sel) return;
  if (savedRange && editor.contains(savedRange.commonAncestorContainer)) {
    sel.removeAllRanges();
    sel.addRange(savedRange);
  } else {
    // Sin selección previa: colocar el cursor al final.
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
}

/** Inserta texto en la posición guardada y notifica el cambio al editor (evento input). */
export function insertTextInEditor(text: string): boolean {
  const editor = getEditor();
  if (!editor) return false;
  restoreSelection(editor);
  document.execCommand('insertText', false, text);
  savedRange = null;
  return true;
}

export function execFormat(cmd: string, value?: string): void {
  const editor = getEditor();
  if (!editor) return;
  editor.focus();
  document.execCommand(cmd, false, value);
  editor.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Enfoca y selecciona el campo de título (tras crear un nodo nuevo). */
export function focusTitle(): void {
  requestAnimationFrame(() => {
    const input = document.getElementById(TITLE_ID) as HTMLInputElement | null;
    input?.focus();
    input?.select();
  });
}
