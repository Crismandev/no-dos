'use client';

import { useState, useEffect, useRef } from 'react';
import { useNodeStore } from '../../store/nodeStore';
import { exportJson, exportMarkdown, importJson, download } from '../../utils/json';
import { nodesToMarkdown } from '../../utils/markdown';
import { openMapTab } from '../../utils/graphSync';
import { TemplateModal } from '../ui/TemplateModal';

export const MenuBar = () => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  
  const menuRef = useRef<HTMLDivElement>(null);
  const { nodes, rootIds, selectedId, addRoot, addChild, selectNode, renameNode, deleteNode, exportData, expandNode } = useNodeStore();

  // Close dropdown menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const closeMenu = () => setActiveMenu(null);

  // Actions
  const handleNewRoot = () => {
    closeMenu();
    const id = addRoot('Nuevo nodo raíz', '');
    selectNode(id);
  };

  const handleNewChild = () => {
    closeMenu();
    if (!selectedId) return alert('Selecciona un nodo padre primero.');
    const id = addChild(selectedId, 'Nuevo hijo', '');
    expandNode(selectedId);
    selectNode(id);
  };

  const handleExportJson = () => {
    closeMenu();
    const data = exportData();
    download('nodos-export.json', JSON.stringify(data, null, 2), 'application/json');
  };

  const handleExportMd = () => {
    closeMenu();
    const md = nodesToMarkdown(nodes, rootIds);
    download('nodos-documentacion.md', md, 'text/markdown');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    closeMenu();
    const file = e.target.files?.[0];
    if (!file) return;
    const data = await importJson(file);
    if (data) useNodeStore.getState().importData(data);
    e.target.value = '';
  };

  const handleRenameSelected = () => {
    closeMenu();
    if (!selectedId || !nodes[selectedId]) return alert('Selecciona un nodo primero.');
    const current = nodes[selectedId].title;
    const newTitle = prompt('Nuevo título para el nodo:', current);
    if (newTitle !== null) {
      renameNode(selectedId, newTitle);
    }
  };

  const handleDeleteSelected = () => {
    closeMenu();
    if (!selectedId || !nodes[selectedId]) return alert('Selecciona un nodo primero.');
    if (confirm(`¿Eliminar "${nodes[selectedId].title}" y todas sus sub-notas?`)) {
      deleteNode(selectedId);
    }
  };

  const handleFormat = (cmd: string, val?: string) => {
    closeMenu();
    const contentRef = document.getElementById('content-editable');
    if (contentRef) {
      contentRef.focus();
      document.execCommand(cmd, false, val);
    }
  };

  const handleInsertLink = () => {
    closeMenu();
    if (!selectedId) return alert('Selecciona una nota para editar primero.');
    const titles = Object.values(nodes).map(n => n.title).filter(t => t !== nodes[selectedId].title);
    if (titles.length === 0) return alert('No hay otros nodos para enlazar.');
    const choice = prompt('Enlazar a nodo:\n' + titles.join('\n'));
    if (choice && titles.includes(choice)) {
      const contentRef = document.getElementById('content-editable');
      if (contentRef) {
        contentRef.focus();
        document.execCommand('insertText', false, '[[' + choice + ']]');
      }
    }
  };

  const toggleSidebar = () => {
    closeMenu();
    document.getElementById('app')?.classList.toggle('sidebar-collapsed');
  };

  const handleOpenMap = () => {
    closeMenu();
    openMapTab();
  };

  return (
    <nav className="top-menubar" ref={menuRef}>
      <div className="menubar-brand">
        <span className="brand-logo">🧠</span>
        <span className="brand-title">Nodos</span>
      </div>

      <div className="menubar-items">
        {/* ARCHIVO */}
        <div className={`menu-dropdown ${activeMenu === 'archivo' ? 'open' : ''}`}>
          <button
            className="menu-button"
            onClick={() => setActiveMenu(activeMenu === 'archivo' ? null : 'archivo')}
            onMouseEnter={() => activeMenu && setActiveMenu('archivo')}
          >
            Archivo
          </button>
          {activeMenu === 'archivo' && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={handleNewRoot}>
                <span className="item-icon">➕</span> Nuevo Nodo Raíz
              </button>
              <button className="dropdown-item" onClick={handleNewChild}>
                <span className="item-icon">🌿</span> Nuevo Nodo Hijo
              </button>
              <button className="dropdown-item" onClick={() => { closeMenu(); setShowTemplateModal(true); }}>
                <span className="item-icon">📋</span> Cargar Plantilla...
              </button>
              <div className="dropdown-divider" />
              <button className="dropdown-item" onClick={handleExportJson}>
                <span className="item-icon">⭳</span> Exportar JSON
              </button>
              <button className="dropdown-item" onClick={handleExportMd}>
                <span className="item-icon">📄</span> Exportar Markdown
              </button>
              <label className="dropdown-item" style={{ cursor: 'pointer' }}>
                <span className="item-icon">⭱</span> Importar JSON...
                <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />
              </label>
            </div>
          )}
        </div>

        {/* EDITAR */}
        <div className={`menu-dropdown ${activeMenu === 'editar' ? 'open' : ''}`}>
          <button
            className="menu-button"
            onClick={() => setActiveMenu(activeMenu === 'editar' ? null : 'editar')}
            onMouseEnter={() => activeMenu && setActiveMenu('editar')}
          >
            Editar
          </button>
          {activeMenu === 'editar' && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={handleRenameSelected} disabled={!selectedId}>
                <span className="item-icon">✏️</span> Renombrar Nodo
              </button>
              <button className="dropdown-item danger" onClick={handleDeleteSelected} disabled={!selectedId}>
                <span className="item-icon">🗑️</span> Eliminar Nodo
              </button>
              <div className="dropdown-divider" />
              <button className="dropdown-item" onClick={handleInsertLink} disabled={!selectedId}>
                <span className="item-icon">🔗</span> Insertar Enlace [[ ]]
              </button>
              <div className="dropdown-divider" />
              <button className="dropdown-item" onClick={() => handleFormat('bold')}>
                <span className="item-icon"><b>B</b></span> Negrita
              </button>
              <button className="dropdown-item" onClick={() => handleFormat('italic')}>
                <span className="item-icon"><i>I</i></span> Cursiva
              </button>
              <button className="dropdown-item" onClick={() => handleFormat('underline')}>
                <span className="item-icon"><u>U</u></span> Subrayado
              </button>
            </div>
          )}
        </div>

        {/* VISTAS */}
        <div className={`menu-dropdown ${activeMenu === 'vistas' ? 'open' : ''}`}>
          <button
            className="menu-button"
            onClick={() => setActiveMenu(activeMenu === 'vistas' ? null : 'vistas')}
            onMouseEnter={() => activeMenu && setActiveMenu('vistas')}
          >
            Vistas
          </button>
          {activeMenu === 'vistas' && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={toggleSidebar}>
                <span className="item-icon">📁</span> Mostrar / Ocultar Barra Lateral
              </button>
              <div className="dropdown-divider" />
              <button className="dropdown-item" onClick={handleOpenMap}>
                <span className="item-icon">🗺️</span> Abrir Mapa Mental 3D
              </button>
            </div>
          )}
        </div>

        {/* INFO */}
        <div className={`menu-dropdown ${activeMenu === 'info' ? 'open' : ''}`}>
          <button
            className="menu-button"
            onClick={() => setActiveMenu(activeMenu === 'info' ? null : 'info')}
            onMouseEnter={() => activeMenu && setActiveMenu('info')}
          >
            Info
          </button>
          {activeMenu === 'info' && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={() => { closeMenu(); setShowAboutModal(true); }}>
                <span className="item-icon">ℹ️</span> Acerca de Nodos...
              </button>
              <button className="dropdown-item" onClick={() => { closeMenu(); setShowShortcutsModal(true); }}>
                <span className="item-icon">⌨️</span> Atajos de Teclado...
              </button>
            </div>
          )}
        </div>

        <div className="menubar-spacer" />

        {/* ACCESO DIRECTO AL MAPA 3D (siempre visible) */}
        <button className="menubar-map-btn" onClick={handleOpenMap} title="Ver el Mapa Mental 3D">
          <span className="map-btn-icon">🗺️</span>
          <span>Mapa 3D</span>
        </button>
      </div>

      {/* Modal de Plantillas */}
      <TemplateModal isOpen={showTemplateModal} onClose={() => setShowTemplateModal(false)} />

      {/* Modal Acerca de */}
      {showAboutModal && (
        <div className="modal-backdrop" onClick={() => setShowAboutModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🧠 Acerca de Nodos</h2>
              <button className="modal-close" onClick={() => setShowAboutModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p><b>Nodos v2.0</b> — Sistema de documentación enlazada y visualización de Mapas Mentales 3D.</p>
              <p>Construido con Astro, React y Zustand. El Mapa Mental 3D corre como microservicio independiente (Three.js + 3d-force-graph) y se genera desde un archivo JSON sincronizado con el árbol.</p>
              <ul style={{ paddingLeft: '20px', fontSize: '13px', lineHeight: '1.8' }}>
                <li><b>Layout Radial 3D</b>: Formas hexagonales y curvas de nivel por cada categoría.</li>
                <li><b>[[Wikilinks]]</b>: Enlazado bidireccional entre notas.</li>
                <li><b>Exportación flexible</b>: Descarga tus proyectos en JSON o Markdown.</li>
              </ul>
            </div>
            <div className="modal-footer">
              <button className="icon-btn primary" onClick={() => setShowAboutModal(false)}>Entendido</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Atajos de Teclado */}
      {showShortcutsModal && (
        <div className="modal-backdrop" onClick={() => setShowShortcutsModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⌨️ Atajos de Teclado</h2>
              <button className="modal-close" onClick={() => setShowShortcutsModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <table style={{ width: '100%', fontSize: '13px', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--line-dark)' }}>
                    <td style={{ padding: '8px 0' }}><code>[[Título]]</code></td>
                    <td style={{ padding: '8px 0', color: 'var(--slate-light)' }}>Enlazar a otra nota en el editor</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--line-dark)' }}>
                    <td style={{ padding: '8px 0' }}>Doble Clic (Árbol)</td>
                    <td style={{ padding: '8px 0', color: 'var(--slate-light)' }}>Renombrar nodo en la barra lateral</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--line-dark)' }}>
                    <td style={{ padding: '8px 0' }}>Clic (Mapa 3D)</td>
                    <td style={{ padding: '8px 0', color: 'var(--slate-light)' }}>Abrir y seleccionar nota en el editor</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '8px 0' }}>Arrastrar / Rueda</td>
                    <td style={{ padding: '8px 0', color: 'var(--slate-light)' }}>Rotar y zoom en el Mapa Mental 3D</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="modal-footer">
              <button className="icon-btn primary" onClick={() => setShowShortcutsModal(false)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
