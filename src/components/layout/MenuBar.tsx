import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Menu, Search, Network, Sun, Moon, Check, Loader2, AlertCircle,
  FilePlus2, GitBranchPlus, LayoutTemplate, Download, FileText, Upload,
  Pencil, Trash2, Link2, PanelLeft, Info, Keyboard,
} from 'lucide-react';
import { useNodeStore } from '../../store/nodeStore';
import { useUiStore } from '../../store/uiStore';
import { nodeActions } from '../../hooks/useNodeActions';
import { SHORTCUTS } from '../../hooks/useShortcuts';
import { execFormat } from '../../utils/editorBridge';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface MenuItemDef {
  label: string;
  icon?: ReactNode;
  hint?: string;
  danger?: boolean;
  needsSelection?: boolean;
  run: () => void;
}
type MenuDef = { id: string; label: string; items: (MenuItemDef | 'sep')[] };

export const MenuBar = () => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const hasSelection = useNodeStore(s => !!s.selectedId);
  const theme = useUiStore(s => s.theme);
  const saveStatus = useUiStore(s => s.saveStatus);
  const aboutOpen = useUiStore(s => s.aboutOpen);
  const shortcutsOpen = useUiStore(s => s.shortcutsOpen);
  const { setAboutOpen, setShortcutsOpen } = useUiStore.getState();

  useEffect(() => {
    if (!activeMenu) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setActiveMenu(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setActiveMenu(null); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [activeMenu]);

  const menus: MenuDef[] = [
    {
      id: 'archivo', label: 'Archivo', items: [
        { label: 'Nuevo nodo raíz', icon: <FilePlus2 size={15} />, hint: 'Alt⇧N', run: nodeActions.newRoot },
        { label: 'Nuevo nodo hijo', icon: <GitBranchPlus size={15} />, hint: 'Alt N', needsSelection: true, run: nodeActions.newChild },
        { label: 'Cargar plantilla…', icon: <LayoutTemplate size={15} />, run: nodeActions.openTemplates },
        'sep',
        { label: 'Exportar JSON', icon: <Download size={15} />, run: nodeActions.exportJson },
        { label: 'Exportar Markdown', icon: <FileText size={15} />, run: nodeActions.exportMarkdown },
        { label: 'Importar JSON…', icon: <Upload size={15} />, run: () => fileRef.current?.click() },
      ],
    },
    {
      id: 'editar', label: 'Editar', items: [
        { label: 'Renombrar nodo', icon: <Pencil size={15} />, hint: 'F2', needsSelection: true, run: nodeActions.renameSelected },
        { label: 'Insertar enlace [[ ]]', icon: <Link2 size={15} />, hint: 'Alt L', needsSelection: true, run: nodeActions.insertWikilink },
        'sep',
        { label: 'Negrita', icon: <b>B</b>, hint: 'Ctrl B', needsSelection: true, run: () => execFormat('bold') },
        { label: 'Cursiva', icon: <i>I</i>, hint: 'Ctrl I', needsSelection: true, run: () => execFormat('italic') },
        { label: 'Subrayado', icon: <u>U</u>, hint: 'Ctrl U', needsSelection: true, run: () => execFormat('underline') },
        'sep',
        { label: 'Eliminar nodo', icon: <Trash2 size={15} />, hint: 'Supr', danger: true, needsSelection: true, run: nodeActions.deleteSelected },
      ],
    },
    {
      id: 'vistas', label: 'Ver', items: [
        { label: 'Barra lateral', icon: <PanelLeft size={15} />, hint: 'Ctrl \\', run: nodeActions.toggleSidebar },
        { label: theme === 'light' ? 'Tema oscuro' : 'Tema claro', icon: theme === 'light' ? <Moon size={15} /> : <Sun size={15} />, run: nodeActions.toggleTheme },
        'sep',
        { label: 'Mapa Mental 3D', icon: <Network size={15} />, hint: 'Alt M', run: nodeActions.openMap },
      ],
    },
    {
      id: 'ayuda', label: 'Ayuda', items: [
        { label: 'Atajos de teclado', icon: <Keyboard size={15} />, run: () => setShortcutsOpen(true) },
        { label: 'Acerca de Nodos', icon: <Info size={15} />, run: () => setAboutOpen(true) },
      ],
    },
  ];

  const save = {
    saved: { icon: <Check size={13} />, text: 'Guardado' },
    saving: { icon: <Loader2 size={13} className="spin" />, text: 'Guardando…' },
    error: { icon: <AlertCircle size={13} />, text: 'Error al guardar' },
  }[saveStatus];

  return (
    <header className="top-menubar" ref={menuRef}>
      <Button className="menubar-toggle" icon={<Menu size={18} />} onClick={nodeActions.toggleSidebar} label="Mostrar u ocultar barra lateral" />
      <div className="menubar-brand">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-title">Nodos</span>
      </div>

      <nav className="menubar-items" aria-label="Menú principal">
        {menus.map(menu => (
          <div key={menu.id} className={`menu-dropdown ${activeMenu === menu.id ? 'open' : ''}`}>
            <button
              type="button"
              className="menu-button"
              aria-haspopup="menu"
              aria-expanded={activeMenu === menu.id}
              onClick={() => setActiveMenu(activeMenu === menu.id ? null : menu.id)}
              onMouseEnter={() => activeMenu && setActiveMenu(menu.id)}
            >
              {menu.label}
            </button>
            {activeMenu === menu.id && (
              <div className="dropdown-menu" role="menu">
                {menu.items.map((item, i) =>
                  item === 'sep' ? <div key={i} className="dropdown-divider" role="separator" /> : (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      className={`dropdown-item ${item.danger ? 'danger' : ''}`}
                      disabled={item.needsSelection && !hasSelection}
                      onClick={() => { setActiveMenu(null); item.run(); }}
                    >
                      <span className="item-icon" aria-hidden="true">{item.icon}</span>
                      <span className="item-label">{item.label}</span>
                      {item.hint && <kbd className="kbd">{item.hint}</kbd>}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        ))}
      </nav>

      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={e => { const f = e.target.files?.[0]; if (f) nodeActions.importFile(f); e.target.value = ''; }}
      />

      <div className="menubar-spacer" />

      <button type="button" className="search-trigger" onClick={nodeActions.openPalette} aria-label="Buscar nodos y acciones (Ctrl K)">
        <Search size={14} aria-hidden="true" />
        <span className="search-trigger-text">Buscar…</span>
        <kbd className="kbd">Ctrl K</kbd>
      </button>

      <span className={`save-status save-${saveStatus}`} role="status" aria-live="polite">
        {save.icon}<span className="save-text">{save.text}</span>
      </span>

      <Button
        icon={theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        onClick={nodeActions.toggleTheme}
        label={theme === 'light' ? 'Activar tema oscuro' : 'Activar tema claro'}
      />

      <button type="button" className="menubar-map-btn" onClick={nodeActions.openMap} title="Ver el Mapa Mental 3D (Alt M)">
        <Network size={15} aria-hidden="true" />
        <span>Mapa 3D</span>
      </button>

      <Modal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        title="Acerca de Nodos"
        icon={<Info size={18} />}
        footer={<Button variant="primary" onClick={() => setAboutOpen(false)}>Entendido</Button>}
      >
        <p><b>Nodos</b> — documentación enlazada y Mapa Mental 3D.</p>
        <p>Construido con Astro, React y Zustand. El mapa 3D (Three.js + 3d-force-graph) se carga bajo demanda.</p>
        <ul className="about-list">
          <li><b>[[Wikilinks]]</b>: enlaza notas escribiendo su título entre corchetes dobles.</li>
          <li><b>Backlinks</b>: cada nota muestra qué otras la enlazan.</li>
          <li><b>Exportación</b>: JSON o Markdown, todo se guarda localmente.</li>
        </ul>
      </Modal>

      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title="Atajos de teclado"
        icon={<Keyboard size={18} />}
        footer={<Button variant="primary" onClick={() => setShortcutsOpen(false)}>Cerrar</Button>}
      >
        <table className="shortcuts-table">
          <tbody>
            {SHORTCUTS.map(s => (
              <tr key={s.keys}>
                <td><kbd className="kbd">{s.keys}</kbd></td>
                <td>{s.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Modal>
    </header>
  );
};
