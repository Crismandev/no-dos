'use client';
import { useState, useRef, useEffect } from 'react';
import type { NodeData } from '../../types';
import { useNodeStore } from '../../store/nodeStore';

interface TreeNodeProps {
  node: NodeData;
  depth: number;
}

export const TreeNode = ({ node, depth }: TreeNodeProps) => {
  const { nodes, selectedId, collapsedSet, selectNode, toggleCollapse, renameNode } = useNodeStore();
  const isSelected = selectedId === node.id;
  const isCollapsed = collapsedSet.has(node.id);
  const hasChildren = node.children && node.children.length > 0;
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(node.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setEditValue(node.title);
  }, [node.title]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const finishEdit = () => {
    renameNode(node.id, editValue);
    setEditing(false);
  };

  return (
    <div className="tree-node" style={{ paddingLeft: depth > 0 ? 8 : 0 }}>
      <div
        className={`tree-row ${isSelected ? 'selected' : ''}`}
        onClick={() => selectNode(node.id)}
        onDoubleClick={() => setEditing(true)}
      >
        <span
          className={`caret ${hasChildren ? '' : 'empty'}`}
          onClick={e => {
            e.stopPropagation();
            if (hasChildren) toggleCollapse(node.id);
          }}
        >
          {hasChildren ? (isCollapsed ? '▸' : '▾') : ''}
        </span>
        <span className="dot" />
        {editing ? (
          <input
            ref={inputRef}
            className="rename-input"
            value={editValue}
            onChange={e => setEditValue(e.target.value)}
            onBlur={finishEdit}
            onKeyDown={e => {
              if (e.key === 'Enter') finishEdit();
              if (e.key === 'Escape') setEditing(false);
            }}
          />
        ) : (
          <span className="node-title-text">{node.title}</span>
        )}
      </div>
      {hasChildren && !isCollapsed && (
        <div className="tree-children">
          {node.children.map(childId => {
            const childNode = nodes[childId];
            return childNode ? (
              <TreeNode key={childId} node={childNode} depth={depth + 1} />
            ) : null;
          })}
        </div>
      )}
    </div>
  );
};