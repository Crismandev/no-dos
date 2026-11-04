import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Search, FilePlus2, GitBranchPlus, Pencil, Trash2, Link2, Network, PanelLeft,
  Download, FileText, LayoutTemplate, SunMoon, Keyboard, CornerDownLeft,
} from 'lucide-react';
import { Modal } from './Modal';
import { useUiStore } from '../../store/uiStore';
import { useNodeStore } from '../../store/nodeStore';
import { nodeActions } from '../../hooks/useNodeActions';
import { fuzzyFilterNodes } from '../../utils/search';

interface Item {
  id: string;
  label: string;
  icon: ReactNode;
  meta?: string;
  group: 'Nodos' | 'Acciones';
  run: () => void;
}

const COMMANDS: Omit<Item, 'group'>[] = [
  { id: 'c-child', label: 'Nuevo nodo hijo', meta: 'Alt N', icon: <GitBranchPlus size={16} />, run: nodeActions.newChild },
  { id: 'c-root', label: 'Nuevo nodo raíz', meta: 'Alt Shift N', icon: <FilePlus2 size={16} />, run: nodeActions.newRoot },
  { id: 'c-rename', label: 'Renombrar nodo', meta: 'F2', icon: <Pencil size={16} />, run: nodeActions.renameSelected },
  { id: 'c-delete', label: 'Eliminar nodo', meta: 'Supr', icon: <Trash2 size={16} />, run: nodeActions.deleteSelected },
  { id: 'c-link', label: 'Insertar enlace [[ ]]', meta: 'Alt L', icon: <Link2 size={16} />, run: nodeActions.insertWikilink },
  { id: 'c-map', label: 'Abrir Mapa Mental 3D', meta: 'Alt M', icon: <Network size={16} />, run: nodeActions.openMap },
  { id: 'c-sidebar', label: 'Mostrar / ocultar barra lateral', meta: 'Ctrl \\', icon: <PanelLeft size={16} />, run: nodeActions.toggleSidebar },
  { id: 'c-theme', label: 'Cambiar tema claro / oscuro', icon: <SunMoon size={16} />, run: nodeActions.toggleTheme },
  { id: 'c-tpl', label: 'Cargar plantilla…', icon: <LayoutTemplate size={16} />, run: nodeActions.openTemplates },
  { id: 'c-json', label: 'Exportar JSON', icon: <Download size={16} />, run: nodeActions.exportJson },
  { id: 'c-md', label: 'Exportar Markdown', icon: <FileText size={16} />, run: nodeActions.exportMarkdown },
  { id: 'c-keys', label: 'Ver atajos de teclado', icon: <Keyboard size={16} />, run: nodeActions.openShortcuts },
];

export function CommandPalette() {
  const open = useUiStore(s => s.paletteOpen);
  const setOpen = useUiStore(s => s.setPaletteOpen);
  if (!open) return null;
  return <PaletteBody onClose={() => setOpen(false)} />;
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const nodes = useNodeStore(s => s.nodes);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const cmds = COMMANDS
      .filter(c => !q || c.label.toLowerCase().includes(q))
      .map(c => ({ ...c, group: 'Acciones' as const }));
    const hits = fuzzyFilterNodes(nodes, query).slice(0, q ? 30 : 8).map<Item>(h => ({
      id: h.id,
      label: h.title,
      meta: h.path,
      icon: <span aria-hidden="true">{h.icon || '•'}</span>,
      group: 'Nodos',
      run: () => { nodeActions.goTo(h.id); nodeActions.openEditor(); },
    }));
    // Al escribir, priorizar nodos; sin consulta, mostrar acciones primero.
    return q ? [...hits, ...cmds] : [...cmds, ...hits];
  }, [nodes, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (item?: Item) => {
    if (!item) return;
    onClose();
    // Ejecutar tras cerrar para que el foco vuelva antes de abrir otro diálogo.
    setTimeout(item.run, 0);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => (a + 1) % Math.max(items.length, 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => (a - 1 + items.length) % Math.max(items.length, 1)); }
    if (e.key === 'Enter') { e.preventDefault(); run(items[active]); }
  };

  let lastGroup = '';
  return (
    <Modal open variant="palette" onClose={onClose} title="Paleta de comandos" initialFocusRef={inputRef}>
      <div className="palette-search">
        <Search size={18} aria-hidden="true" />
        <input
          ref={inputRef}
          className="palette-input"
          placeholder="Buscar nodos o acciones…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={onKey}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[active] ? `pal-${items[active].id}` : undefined}
        />
        <kbd className="kbd">Esc</kbd>
      </div>
      <ul id="palette-list" ref={listRef} className="palette-list" role="listbox">
        {items.length === 0 && <li className="palette-empty">Sin resultados para «{query}»</li>}
        {items.map((item, i) => {
          const header = item.group !== lastGroup ? item.group : null;
          lastGroup = item.group;
          return (
            <li key={item.id} role="presentation">
              {header && <div className="palette-group">{header}</div>}
              <div
                id={`pal-${item.id}`}
                role="option"
                aria-selected={i === active}
                className={`palette-item ${i === active ? 'active' : ''}`}
                onMouseMove={() => setActive(i)}
                onClick={() => run(item)}
              >
                <span className="palette-item-icon">{item.icon}</span>
                <span className="palette-item-title">{item.label}</span>
                {item.meta && <span className={item.group === 'Acciones' ? 'kbd' : 'palette-item-meta'}>{item.meta}</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="palette-footer">
        <span><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> navegar</span>
        <span><kbd className="kbd"><CornerDownLeft size={11} /></kbd> abrir</span>
      </div>
    </Modal>
  );
}
