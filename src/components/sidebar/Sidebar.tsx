import { useMemo, useRef, useState } from 'react';
import { Plus, GitBranchPlus, LayoutTemplate, Search, X, Download, FileText, Upload, Network } from 'lucide-react';
import { useNodeStore } from '../../store/nodeStore';
import { useUiStore } from '../../store/uiStore';
import { nodeActions } from '../../hooks/useNodeActions';
import { TreeNode } from './TreeNode';
import { Button } from '../ui/Button';

export const Sidebar = () => {
  const [filter, setFilter] = useState('');
  const rootIds = useNodeStore(s => s.rootIds);
  // Sin filtro no hace falta el mapa completo: escribir en el editor no repinta el árbol.
  const nodes = useNodeStore(s => (filter ? s.nodes : null));
  const sidebarOpen = useUiStore(s => s.sidebarOpen);
  const fileRef = useRef<HTMLInputElement>(null);
  const treeRef = useRef<HTMLUListElement>(null);

  // Ids visibles con filtro: coincidencias + todos sus ancestros.
  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q || !nodes) return null;
    const set = new Set<string>();
    Object.values(nodes).forEach(n => {
      if (n.title.toLowerCase().includes(q)) {
        let cur: string | null = n.id;
        while (cur && !set.has(cur)) { set.add(cur); cur = nodes[cur]?.parentId ?? null; }
      }
    });
    return set;
  }, [filter, nodes]);

  /** Navegación ↑/↓ entre filas visibles del árbol (patrón roving tabindex). */
  const onTreeKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    const rows = Array.from(treeRef.current?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? []);
    if (!rows.length) return;
    e.preventDefault();
    const idx = rows.findIndex(r => r === document.activeElement);
    let next = idx;
    if (e.key === 'ArrowDown') next = Math.min(idx + 1, rows.length - 1);
    if (e.key === 'ArrowUp') next = Math.max(idx - 1, 0);
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = rows.length - 1;
    const id = rows[next]?.dataset.nodeId;
    if (id) {
      useNodeStore.getState().selectNode(id);
      requestAnimationFrame(() => treeRef.current?.querySelector<HTMLElement>(`[data-node-id="${id}"]`)?.focus());
    }
  };

  const noMatches = visible && visible.size === 0;

  return (
    <aside id="sidebar" className={sidebarOpen ? 'open' : ''} aria-label="Árbol de nodos" aria-hidden={!sidebarOpen || undefined}>
      <div className="sidebar-actions">
        <Button variant="primary" icon={<Plus size={15} />} onClick={nodeActions.newRoot} title="Nuevo nodo raíz (Alt Shift N)">Raíz</Button>
        <Button icon={<GitBranchPlus size={15} />} onClick={nodeActions.newChild} title="Nuevo nodo hijo (Alt N)">Hijo</Button>
        <Button icon={<LayoutTemplate size={15} />} onClick={nodeActions.openTemplates} label="Plantillas" />
      </div>

      <div className="tree-filter">
        <Search size={14} aria-hidden="true" className="tree-filter-icon" />
        <input
          className="tree-filter-input"
          placeholder="Filtrar nodos…"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          onKeyDown={e => e.key === 'Escape' && setFilter('')}
          aria-label="Filtrar nodos del árbol"
        />
        {filter && (
          <button type="button" className="tree-filter-clear" onClick={() => setFilter('')} aria-label="Limpiar filtro">
            <X size={14} />
          </button>
        )}
      </div>

      <div className="tree-scroll">
        {rootIds.length === 0 ? (
          <div className="tree-empty">
            <p>Aún no hay nodos.</p>
            <Button variant="primary" icon={<Plus size={15} />} onClick={nodeActions.newRoot}>Crear el primero</Button>
          </div>
        ) : noMatches ? (
          <p className="tree-empty">Sin coincidencias para «{filter}».</p>
        ) : (
          <ul ref={treeRef} role="tree" aria-label="Nodos" className="tree-root" onKeyDown={onTreeKey}>
            {rootIds.map(id => <TreeNode key={id} id={id} depth={0} visible={visible} />)}
          </ul>
        )}
      </div>

      <div className="sidebar-footer">
        <Button size="sm" icon={<Download size={14} />} onClick={nodeActions.exportJson} title="Exportar JSON">JSON</Button>
        <Button size="sm" icon={<FileText size={14} />} onClick={nodeActions.exportMarkdown} title="Exportar Markdown">MD</Button>
        <Button size="sm" icon={<Upload size={14} />} onClick={() => fileRef.current?.click()} title="Importar JSON">Importar</Button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={e => {
            const f = e.target.files?.[0];
            if (f) nodeActions.importFile(f);
            e.target.value = '';
          }}
        />
        <Button size="sm" variant="subtle" icon={<Network size={14} />} onClick={nodeActions.openMap} className="sidebar-map-btn">Mapa 3D</Button>
      </div>
    </aside>
  );
};