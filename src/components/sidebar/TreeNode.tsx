import { memo, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useNodeStore } from '../../store/nodeStore';

interface TreeNodeProps {
  id: string;
  depth: number;
  /** Si hay filtro activo: ids visibles (coincidencias + ancestros). */
  visible: Set<string> | null;
}

/**
 * Nodo del árbol. Se suscribe solo a SU nodo y a si está seleccionado/colapsado,
 * por lo que escribir en el editor ya no re-renderiza el árbol completo.
 */
export const TreeNode = memo(({ id, depth, visible }: TreeNodeProps) => {
  const node = useNodeStore(s => s.nodes[id]);
  const isSelected = useNodeStore(s => s.selectedId === id);
  const isCollapsed = useNodeStore(s => s.collapsedSet.has(id));
  const selectNode = useNodeStore(s => s.selectNode);
  const toggleCollapse = useNodeStore(s => s.toggleCollapse);
  const renameNode = useNodeStore(s => s.renameNode);

  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  // Mantener visible el nodo seleccionado (p.ej. al saltar desde la paleta).
  useEffect(() => {
    if (isSelected) rowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [isSelected]);

  if (!node || (visible && !visible.has(id))) return null;

  const hasChildren = node.children.length > 0;
  // Con filtro activo se fuerza la expansión para mostrar las coincidencias.
  const expanded = hasChildren && (visible ? true : !isCollapsed);

  const startEdit = () => { setEditValue(node.title); setEditing(true); };
  const finishEdit = () => { renameNode(id, editValue); setEditing(false); };

  return (
    <li role="none" className="tree-node">
      <div
        ref={rowRef}
        role="treeitem"
        aria-level={depth + 1}
        aria-selected={isSelected}
        aria-expanded={hasChildren ? expanded : undefined}
        tabIndex={isSelected ? 0 : -1}
        data-node-id={id}
        className={`tree-row ${isSelected ? 'selected' : ''}`}
        style={{ paddingLeft: 6 + depth * 14 }}
        onClick={() => selectNode(id)}
        onDoubleClick={startEdit}
        onKeyDown={e => {
          if (editing) return;
          if (e.key === 'Enter') { e.preventDefault(); startEdit(); }
          if (e.key === 'ArrowRight' && hasChildren && !expanded) { e.preventDefault(); toggleCollapse(id); }
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            if (hasChildren && expanded && !visible) toggleCollapse(id);
            else if (node.parentId) selectNode(node.parentId);
          }
        }}
      >
        <button
          type="button"
          tabIndex={-1}
          className={`caret ${hasChildren ? '' : 'empty'} ${expanded ? 'open' : ''}`}
          aria-hidden="true"
          onClick={e => { e.stopPropagation(); if (hasChildren) toggleCollapse(id); }}
        >
          {hasChildren && <ChevronRight size={14} />}
        </button>
        <span className="node-icon" aria-hidden="true">{node.icon || <span className="dot" />}</span>
        {editing ? (
          <input
            ref={inputRef}
            className="rename-input"
            value={editValue}
            aria-label="Nuevo título"
            onChange={e => setEditValue(e.target.value)}
            onBlur={finishEdit}
            onClick={e => e.stopPropagation()}
            onKeyDown={e => {
              e.stopPropagation();
              if (e.key === 'Enter') finishEdit();
              if (e.key === 'Escape') setEditing(false);
            }}
          />
        ) : (
          <span className="node-title-text" title={node.title}>{node.title}</span>
        )}
        {hasChildren && !editing && <span className="node-count" aria-label={`${node.children.length} hijos`}>{node.children.length}</span>}
      </div>
      {expanded && (
        <ul role="group" className="tree-children">
          {node.children.map(cid => <TreeNode key={cid} id={cid} depth={depth + 1} visible={visible} />)}
        </ul>
      )}
    </li>
  );
});
TreeNode.displayName = 'TreeNode';