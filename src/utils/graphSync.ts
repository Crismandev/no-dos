import { useNodeStore } from '../store/nodeStore';

/** Abre la vista del mapa 3D de forma interna (lazy-loaded) sin abrir nuevas pestañas. */
export function openMapTab(): void {
  useNodeStore.getState().setViewMode('map');
}
