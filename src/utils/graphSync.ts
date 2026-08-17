import type { GraphData } from '../types';

/**
 * URL del microservicio del Mapa Mental 3D (opcional).
 */
export const MAP_SERVICE_URL: string =
  (import.meta.env.PUBLIC_MAP_SERVICE_URL as string | undefined) || 'http://localhost:4174';

let lastSent = '';
const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('nodos-graph-sync') : null;

/**
 * Publica el grafo actual:
 * 1. En el canal de difusión BroadcastChannel (sincronización instantánea entre pestañas).
 * 2. En localStorage para carga inicial rápida en la misma aplicación.
 * 3. Al microservicio HTTP (si está levantado en el puerto 4174 o URL personalizada).
 */
export function syncGraph(data: GraphData): void {
  const sig = JSON.stringify(data);
  if (sig === lastSent) return;
  lastSent = sig;

  // 1. Guardar en localStorage para carga inmediata en la ruta /mapa/
  try {
    localStorage.setItem('nodos_graph_data', sig);
  } catch {}

  // 2. Notificar en vivo a pestañas del mapa 3D abiertas
  if (syncChannel) {
    try {
      syncChannel.postMessage(data);
    } catch {}
  }

  // 3. Notificar al microservicio HTTP si está activo
  fetch(`${MAP_SERVICE_URL}/graph`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: sig
  }).catch(err => {
    console.debug('[mapa] microservicio 4174 no responde (usando sincronización directa de pestaña):', err);
  });
}

import { useNodeStore } from '../store/nodeStore';

/** Abre la vista del mapa 3D de forma interna sin abrir nuevas pestañas */
export function openMapTab(): void {
  useNodeStore.getState().setViewMode('map');
}
