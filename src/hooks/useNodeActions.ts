import { useNodeStore } from '../store/nodeStore';
import { useUiStore, ui } from '../store/uiStore';
import { download, importJson } from '../utils/json';
import { nodesToMarkdown } from '../utils/markdown';
import { insertTextInEditor, saveSelection, focusTitle } from '../utils/editorBridge';
import type { TemplateInfo } from '../utils/templates';

/**
 * Acciones de alto nivel compartidas por MenuBar, Sidebar, paleta de comandos y
 * atajos de teclado. Antes estaban duplicadas en varios componentes.
 * Usan getState() para no suscribir a nadie a cambios del store.
 */

const nodes = () => useNodeStore.getState();

export const nodeActions = {
  newRoot() {
    const s = nodes();
    const id = s.addRoot('Nuevo nodo raíz', '');
    s.selectNode(id);
    s.setViewMode('editor');
    focusTitle();
  },

  newChild() {
    const s = nodes();
    if (!s.selectedId) {
      ui.toast('Selecciona un nodo padre primero.', { tone: 'error' });
      return;
    }
    const id = s.addChild(s.selectedId, 'Nuevo hijo', '');
    s.selectNode(id);
    s.setViewMode('editor');
    focusTitle();
  },

  async renameSelected() {
    const s = nodes();
    const node = s.selectedId ? s.nodes[s.selectedId] : null;
    if (!node) return ui.toast('Selecciona un nodo primero.', { tone: 'error' });
    const title = await ui.prompt({ title: 'Renombrar nodo', label: 'Nuevo título', initialValue: node.title, confirmLabel: 'Renombrar' });
    if (title !== null) nodes().renameNode(node.id, title);
  },

  async deleteSelected() {
    const s = nodes();
    const node = s.selectedId ? s.nodes[s.selectedId] : null;
    if (!node) return ui.toast('Selecciona un nodo primero.', { tone: 'error' });
    const descendants = countDescendants(node.id);
    const ok = await ui.confirm({
      title: 'Eliminar nodo',
      message: descendants
        ? `Se eliminará «${node.title}» y ${descendants} sub-nodo${descendants === 1 ? '' : 's'}.`
        : `Se eliminará «${node.title}».`,
      confirmLabel: 'Eliminar',
      danger: true,
    });
    if (!ok) return;
    const snapshot = nodes().deleteNode(node.id);
    if (snapshot) {
      ui.toast(`«${node.title}» eliminado`, {
        action: { label: 'Deshacer', onClick: () => nodes().restoreSnapshot(snapshot) },
      });
    }
  },

  async insertWikilink() {
    const s = nodes();
    if (!s.selectedId) return ui.toast('Selecciona una nota primero.', { tone: 'error' });
    if (Object.keys(s.nodes).length < 2) return ui.toast('No hay otros nodos para enlazar.');
    saveSelection();
    const targetId = await ui.pickNode({ title: 'Enlazar a nodo', excludeId: s.selectedId });
    const target = targetId ? nodes().nodes[targetId] : null;
    if (target) insertTextInEditor(`[[${target.title}]]`);
  },

  exportJson() {
    download('nodos-export.json', JSON.stringify(nodes().exportData(), null, 2), 'application/json');
    ui.toast('JSON exportado', { tone: 'success' });
  },

  exportMarkdown() {
    const s = nodes();
    download('nodos-documentacion.md', nodesToMarkdown(s.nodes, s.rootIds), 'text/markdown');
    ui.toast('Markdown exportado', { tone: 'success' });
  },

  async importFile(file: File) {
    const result = await importJson(file);
    if (!result.ok) {
      ui.toast(`No se pudo importar: ${result.error}`, { tone: 'error' });
      return;
    }
    const proceed = Object.keys(nodes().nodes).length === 0 || await ui.confirm({
      title: 'Importar documento',
      message: 'Esto reemplazará los nodos actuales. Te recomendamos exportar antes una copia.',
      confirmLabel: 'Importar',
    });
    if (!proceed) return;
    const snapshot = { nodes: nodes().nodes, rootIds: nodes().rootIds, selectedId: nodes().selectedId };
    nodes().importData(result.data);
    ui.toast(`${Object.keys(result.data.nodes).length} nodos importados`, {
      tone: 'success',
      action: { label: 'Deshacer', onClick: () => nodes().restoreSnapshot(snapshot) },
    });
  },

  async loadTemplate(tpl: TemplateInfo) {
    const ok = await ui.confirm({
      title: `Cargar «${tpl.name}»`,
      message: 'La plantilla reemplazará los nodos actuales.',
      confirmLabel: 'Cargar plantilla',
    });
    if (!ok) return false;
    const snapshot = { nodes: nodes().nodes, rootIds: nodes().rootIds, selectedId: nodes().selectedId };
    nodes().importData(tpl.getData());
    nodes().setViewMode('editor');
    ui.toast(`Plantilla «${tpl.name}» cargada`, {
      tone: 'success',
      action: { label: 'Deshacer', onClick: () => nodes().restoreSnapshot(snapshot) },
    });
    return true;
  },

  goTo(id: string) {
    const s = nodes();
    if (!s.nodes[id]) return;
    // Expandir ancestros para que el nodo sea visible en el árbol.
    let p = s.nodes[id].parentId;
    while (p) { s.expandNode(p); p = s.nodes[p]?.parentId ?? null; }
    s.selectNode(id);
  },

  openMap: () => nodes().setViewMode('map'),
  openEditor: () => nodes().setViewMode('editor'),
  toggleSidebar: () => useUiStore.getState().toggleSidebar(),
  toggleTheme: () => useUiStore.getState().toggleTheme(),
  openTemplates: () => useUiStore.getState().setTemplatesOpen(true),
  openPalette: () => useUiStore.getState().setPaletteOpen(true),
  openShortcuts: () => useUiStore.getState().setShortcutsOpen(true),
};

function countDescendants(id: string): number {
  const all = nodes().nodes;
  let count = 0;
  const stack = [...(all[id]?.children ?? [])];
  while (stack.length) {
    const cur = stack.pop()!;
    count++;
    stack.push(...(all[cur]?.children ?? []));
  }
  return count;
}

export const useNodeActions = () => nodeActions;
