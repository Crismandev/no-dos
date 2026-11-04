import React, { Suspense, useEffect } from 'react';
import { Sidebar } from '../components/sidebar/Sidebar';
import { EditorPanel } from '../components/editor/EditorPanel';
import { MenuBar } from '../components/layout/MenuBar';
import { TemplateModal } from '../components/ui/TemplateModal';
import { CommandPalette } from '../components/ui/CommandPalette';
import { DialogHost } from '../components/ui/Dialogs';
import { Toaster } from '../components/ui/Toaster';
import { useNodeStore } from '../store/nodeStore';
import { useUiStore } from '../store/uiStore';
import { useGlobalShortcuts } from '../hooks/useShortcuts';
import { seedData } from '../utils/seed';

const Map3DView = React.lazy(() => import('../components/map/Map3DView'));

function MapLoadingFallback() {
  return (
    <div className="map-loading" role="status">
      <div className="map-loading-orb" aria-hidden="true" />
      <span>Cargando Mapa Mental 3D…</span>
    </div>
  );
}

export const App = () => {
  const viewMode = useNodeStore(s => s.viewMode);
  const theme = useUiStore(s => s.theme);
  const sidebarOpen = useUiStore(s => s.sidebarOpen);

  useGlobalShortcuts();

  // El mapa 3D pesa mucho: se descarga en idle, después de que el editor ya responde.
  useEffect(() => {
    const prefetch = () => { void import('../components/map/Map3DView'); };
    const ric = window.requestIdleCallback;
    if (typeof ric === 'function') {
      const id = ric(prefetch, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(prefetch, 1600);
    return () => window.clearTimeout(id);
  }, []);

  // Primera visita: cargar el proyecto de ejemplo. (client:only → no hace falta esperar hidratación)
  useEffect(() => {
    const s = useNodeStore.getState();
    if (Object.keys(s.nodes).length === 0) s.importData(seedData());
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="app-shell">
      <a href="#editor-panel" className="skip-link">Saltar al contenido</a>
      {viewMode === 'map' ? (
        <Suspense fallback={<MapLoadingFallback />}>
          <Map3DView />
        </Suspense>
      ) : (
        <>
          <MenuBar />
          <div id="app" className={sidebarOpen ? '' : 'sidebar-collapsed'}>
            <Sidebar />
            {/* Overlay del drawer en móvil */}
            <div className="sidebar-scrim" onClick={() => useUiStore.getState().setSidebarOpen(false)} aria-hidden="true" />
            <EditorPanel />
          </div>
        </>
      )}
      <TemplateModal />
      <CommandPalette />
      <DialogHost />
      <Toaster />
    </div>
  );
};
