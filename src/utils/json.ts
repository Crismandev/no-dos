import type { ExportData, NodeData } from '../types';
import { sanitizeHtml } from './sanitize';

export function download(filename: string, content: string, mime: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export type ValidationResult =
  | { ok: true; data: ExportData }
  | { ok: false; error: string };

/**
 * Valida y normaliza datos externos (localStorage o archivo importado).
 * Garantiza integridad referencial y sanea el HTML de cada nota.
 */
export function validateExportData(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'El archivo no contiene un objeto JSON.' };
  const input = raw as Record<string, unknown>;
  if (!input.nodes || typeof input.nodes !== 'object') {
    return { ok: false, error: 'Falta la propiedad "nodes".' };
  }

  const nodes: Record<string, NodeData> = {};
  for (const [key, value] of Object.entries(input.nodes as Record<string, unknown>)) {
    const n = value as Partial<NodeData> | null;
    if (!n || typeof n !== 'object' || typeof n.title !== 'string') {
      return { ok: false, error: `El nodo "${key}" no tiene un título válido.` };
    }
    nodes[key] = {
      id: key,
      title: n.title,
      parentId: typeof n.parentId === 'string' ? n.parentId : null,
      children: Array.isArray(n.children) ? n.children.filter((c): c is string => typeof c === 'string') : [],
      content: sanitizeHtml(typeof n.content === 'string' ? n.content : ''),
      ...(typeof n.icon === 'string' ? { icon: n.icon } : {}),
      ...(typeof n.color === 'string' ? { color: n.color } : {}),
    };
  }

  const ids = new Set(Object.keys(nodes));
  for (const n of Object.values(nodes)) {
    if (n.parentId !== null && !ids.has(n.parentId)) {
      return { ok: false, error: `El nodo "${n.title}" apunta a un padre inexistente.` };
    }
    n.children = n.children.filter(c => ids.has(c));
  }

  let rootIds = Array.isArray(input.rootIds)
    ? (input.rootIds as unknown[]).filter((id): id is string => typeof id === 'string' && ids.has(id))
    : [];
  if (rootIds.length === 0) {
    rootIds = Object.values(nodes).filter(n => n.parentId === null).map(n => n.id);
  }

  // Calcular el contador a partir de los ids "nX" existentes para evitar colisiones.
  const maxNumeric = Object.keys(nodes).reduce((max, id) => {
    const m = /^n(\d+)$/.exec(id);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  const idCounter = Math.max(typeof input.idCounter === 'number' ? input.idCounter : 1, maxNumeric + 1);

  const layout = input.defaultLayout;
  const defaultLayout = layout === 'force' || layout === 'radial' || layout === 'dag' || layout === 'spiral' ? layout : undefined;

  return { ok: true, data: { nodes, rootIds, idCounter, ...(defaultLayout ? { defaultLayout } : {}) } };
}

export function importJson(file: File): Promise<ValidationResult> {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(validateExportData(JSON.parse(reader.result as string)));
      } catch {
        resolve({ ok: false, error: 'El archivo no es JSON válido.' });
      }
    };
    reader.onerror = () => resolve({ ok: false, error: 'No se pudo leer el archivo.' });
    reader.readAsText(file);
  });
}