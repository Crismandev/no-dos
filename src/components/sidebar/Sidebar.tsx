import { useState } from 'react';
import { useNodeStore } from '../../store/nodeStore';
import { TreeNode } from './TreeNode';
import { Button } from '../ui/Button';
import { TemplateModal } from '../ui/TemplateModal';
import { exportJson, exportMarkdown, importJson, download } from '../../utils/json';
import { nodesToMarkdown } from '../../utils/markdown';
import { openMapTab } from '../../utils/graphSync';

export const Sidebar = () => {
  const { nodes, rootIds, selectedId, collapsedSet, selectNode, expandNode, addRoot, addChild, renameNode, exportData } = useNodeStore();
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  const handleExportJson = () => {
    const data = exportData();
    download('nodos-export.json', JSON.stringify(data, null, 2), 'application/json');
  };

  const handleExportMd = () => {
    const md = nodesToMarkdown(nodes, rootIds);
    download('nodos-documentacion.md', md, 'text/markdown');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = await importJson(file);
    if (data) useNodeStore.getState().importData(data);
    e.target.value = '';
  };

  const handleNewRoot = () => {
    const id = addRoot('Nuevo nodo raíz', '');
    selectNode(id);
    setTimeout(() => renameNode(id, 'Nuevo nodo raíz'), 0);
  };

  const handleNewChild = () => {
    if (!selectedId) return alert('Selecciona un nodo padre primero.');
    const id = addChild(selectedId, 'Nuevo hijo', '');
    expandNode(selectedId); // ensure expanded so the new child is visible
    selectNode(id);
    setTimeout(() => renameNode(id, 'Nuevo hijo'), 0);
  };

  return (
    <aside id="sidebar">
      <div className="brand"><h1>Nodos</h1><p>documentación enlazada</p></div>
      <div className="sidebar-actions">
        <Button variant="primary" icon="+" onClick={handleNewRoot}>nodo raíz</Button>
        <Button icon="+" onClick={handleNewChild}>hijo</Button>
        <Button icon="📋" onClick={() => setIsTemplateModalOpen(true)}>plantillas</Button>
      </div>
      <div className="tree-scroll" id="tree-scroll">
        {rootIds.map(id => {
          const node = nodes[id];
          return node ? (
            <TreeNode key={id} node={node} depth={0} />
          ) : null;
        })}
      </div>
      <div className="sidebar-footer">
        <Button onClick={handleExportJson}>⭳ JSON</Button>
        <Button onClick={handleExportMd}>⭳ Markdown</Button>
        <Button onClick={() => document.getElementById('file-import')?.click()}>⭱ importar</Button>
        <input type="file" id="file-import" accept=".json" style={{display:'none'}} onChange={handleImport} />
        <Button icon="🗺️" onClick={openMapTab}>mapa 3D</Button>
      </div>

      <TemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
      />
    </aside>
  );
};