import { useEffect } from 'react';
import { nodeActions } from './useNodeActions';
import { useUiStore } from '../store/uiStore';
import { useNodeStore } from '../store/nodeStore';

/**
 * Atajos globales. Se evitan combinaciones reservadas por el navegador
 * (Ctrl+N, Ctrl+T, Ctrl+W) usando Alt para las acciones de creación.
 */
export interface ShortcutDef {
  keys: string;
  label: string;
}

export const SHORTCUTS: ShortcutDef[] = [
  { keys: 'Ctrl K', label: 'Paleta de comandos / buscar nodo' },
  { keys: 'Alt N', label: 'Nuevo nodo hijo' },
  { keys: 'Alt Shift N', label: 'Nuevo nodo raíz' },
  { keys: 'F2', label: 'Renombrar nodo seleccionado' },
  { keys: 'Supr', label: 'Eliminar nodo (fuera del editor)' },
  { keys: 'Alt L', label: 'Insertar enlace [[ ]]' },
  { keys: 'Alt M', label: 'Alternar Mapa 3D / Editor' },
  { keys: 'Ctrl \\', label: 'Mostrar / ocultar barra lateral' },
  { keys: 'Ctrl B · I · U', label: 'Negrita · cursiva · subrayado' },
  { keys: '↑ ↓ ← →', label: 'Navegar el árbol (con foco en el árbol)' },
  { keys: 'Esc', label: 'Cerrar diálogos y paneles' },
];

function isEditable(el: EventTarget | null): boolean {
  const t = el as HTMLElement | null;
  if (!t) return false;
  return t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT';
}

export function useGlobalShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Con un diálogo abierto, el propio diálogo gestiona el teclado.
      if (useUiStore.getState().dialog) return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'k') {
        e.preventDefault();
        const ui = useUiStore.getState();
        ui.setPaletteOpen(!ui.paletteOpen);
        return;
      }
      if (mod && e.key === '\\') {
        e.preventDefault();
        nodeActions.toggleSidebar();
        return;
      }
      if (e.altKey && !mod && e.code === 'KeyN') {
        e.preventDefault();
        if (e.shiftKey) nodeActions.newRoot();
        else nodeActions.newChild();
        return;
      }
      if (e.altKey && !mod && e.code === 'KeyM') {
        e.preventDefault();
        const s = useNodeStore.getState();
        s.setViewMode(s.viewMode === 'map' ? 'editor' : 'map');
        return;
      }
      if (e.altKey && !mod && e.code === 'KeyL') {
        e.preventDefault();
        nodeActions.insertWikilink();
        return;
      }
      if (e.key === 'F2') {
        e.preventDefault();
        nodeActions.renameSelected();
        return;
      }
      if ((e.key === 'Delete') && !isEditable(e.target) && useNodeStore.getState().viewMode === 'editor') {
        e.preventDefault();
        nodeActions.deleteSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
