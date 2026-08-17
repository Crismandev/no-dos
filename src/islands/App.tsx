import React, { useEffect, useRef, useState, Suspense } from 'react';
import { Sidebar } from '../components/sidebar/Sidebar';
import { EditorPanel } from '../components/editor/EditorPanel';
import { MenuBar } from '../components/layout/MenuBar';
import { useNodeStore } from '../store/nodeStore';
import { seedData } from '../utils/seed';

const Map3DView = React.lazy(() => import('../components/map/Map3DView'));

function MapLoadingFallback() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#070b16', color: '#3f9484', fontFamily: 'IBM Plex Mono, monospace', gap: 12 }}>
      <div style={{ fontSize: 32 }}>🧠</div>
      <div>Cargando Mapa Mental 3D (Lazy Loading)...</div>
    </div>
  );
}

export const App = () => {
  const { nodes, importData, viewMode } = useNodeStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => { setHydrated(true); }, []);
  useEffect(() => { if (hydrated && Object.keys(nodes).length === 0) { importData(seedData()); } }, [hydrated]);

  if (!hydrated) return <div id="app" style={{ height: '100vh' }} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {viewMode === 'map' ? (
        <Suspense fallback={<MapLoadingFallback />}>
          <Map3DView />
        </Suspense>
      ) : (
        <>
          <MenuBar />
          <div id="app" style={{ flex: 1, minHeight: 0 }}>
            <Sidebar />
            <EditorPanel />
          </div>
        </>
      )}
    </div>
  );
};
