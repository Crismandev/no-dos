import { create } from 'zustand';
import { produce, enableMapSet } from 'immer';

// El estado usa Set (collapsedSet): Immer necesita el plugin MapSet para
// proxy Map/Set dentro de produce; sin él, colapsar/expandir lanzaba una excepción.
enableMapSet();
import type { StoreState, NodeData, GraphData, GraphNode, GraphLink, ExportData, DocSnapshot } from '../types';
import { newId, resetIdCounter, getIdCounter } from '../utils/id';
import { getBranchColor } from '../utils/mindmapColors';
import { buildTitleIndex, buildGraphLinks, parseWikilinks, renameWikilinksInContent } from '../utils/wikilinks';
import { stripHtml } from '../utils/markdown';
import { sanitizeHtml } from '../utils/sanitize';
import { validateExportData } from '../utils/json';
import { seedData as seedDataUtil } from '../utils/seed';
import { useUiStore } from './uiStore';

type GraphInput = Pick<StoreState, 'nodes' | 'rootIds' | 'selectedId'>;

function computeGraphData(state: GraphInput): GraphData {
  const graphNodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const nodeDepth = new Map<string, number>();

  const computeDepth = (id: string, depth: number) => {
    nodeDepth.set(id, depth);
    state.nodes[id]?.children.forEach(cid => computeDepth(cid, depth + 1));
  };
  state.rootIds.forEach(id => computeDepth(id, 0));

  // Asigna colores vibrantes diferenciados a cada rama principal
  const branchColorMap = new Map<string, number>();
  let branchCounter = 0;

  state.rootIds.forEach((rid) => {
    const rootNode = state.nodes[rid];
    if (rootNode) {
      if (rootNode.children.length === 0) {
        branchColorMap.set(rid, branchCounter++);
      } else {
        branchColorMap.set(rid, 0);
        rootNode.children.forEach((childId) => {
          branchColorMap.set(childId, branchCounter++);
        });
      }
    }
  });

  const getGoverningBranchId = (nodeId: string): string => {
    let current = nodeId;
    while (current && state.nodes[current]) {
      const parentId = state.nodes[current].parentId;
      if (!parentId) return current;
      if (state.nodes[parentId] && !state.nodes[parentId].parentId) return current;
      current = parentId;
    }
    return nodeId;
  };

  Object.values(state.nodes).forEach(node => {
    const depth = nodeDepth.get(node.id) || 0;
    const branchId = getGoverningBranchId(node.id);
    const branchIdx = branchColorMap.get(branchId) ?? 0;
    const branchCol = getBranchColor(branchIdx);

    // Build breadcrumb for node
    const breadcrumbPath: string[] = [];
    let curr: string | null = node.id;
    while (curr && state.nodes[curr]) {
      breadcrumbPath.unshift(state.nodes[curr].title);
      curr = state.nodes[curr].parentId;
    }

    // Extract clean content snippet
    const rawText = stripHtml(node.content || '').trim();
    const contentSnippet = rawText.length > 180 ? rawText.slice(0, 180) + '…' : rawText;

    graphNodes.push({
      id: node.id,
      name: node.title,
      val: depth === 0 ? 6 : depth === 1 ? 3 : 1.5,
      color: node.id === state.selectedId ? '#d9a441' : branchCol.main,
      isRoot: !node.parentId,
      depth,
      icon: node.icon,
      branchColor: branchCol.main,
      childCount: node.children.length,
      contentSnippet,
      breadcrumb: breadcrumbPath.join(' › '),
      wikilinks: parseWikilinks(node.content || ''),
    });

    // Hierarchy links with branch color
    if (node.parentId && state.nodes[node.parentId]) {
      links.push({ source: node.parentId, target: node.id, type: 'hierarchy', color: branchCol.main });
    }
  });

  // Wikilinks (índice de títulos → O(n))
  const index = buildTitleIndex(state.nodes);
  buildGraphLinks(state.nodes, index).forEach(l => links.push({ ...l, type: 'wikilink', color: '#d9a441' }));

  return { nodes: graphNodes, links };
}

/* Memo de un solo elemento: se recalcula solo si cambian las referencias de entrada. */
let graphCache: { nodes: unknown; rootIds: unknown; selectedId: unknown; data: GraphData } | null = null;
function memoGraphData(state: GraphInput): GraphData {
  if (graphCache && graphCache.nodes === state.nodes && graphCache.rootIds === state.rootIds && graphCache.selectedId === state.selectedId) {
    return graphCache.data;
  }
  const data = computeGraphData(state);
  graphCache = { nodes: state.nodes, rootIds: state.rootIds, selectedId: state.selectedId, data };
  return data;
}

function getBreadcrumb(state: StoreState): string {
  const path: string[] = [];
  let current = state.selectedId;
  while (current && state.nodes[current]) {
    path.unshift(state.nodes[current].title);
    current = state.nodes[current].parentId;
  }
  return path.join(' › ');
}

/* ------------------------------------------------------------------------- */
/* Persistencia                                                               */
/* ------------------------------------------------------------------------- */

const PERSIST_KEY = 'nodos_app_store_v1';
const PERSIST_DELAY = 400;

function saveStateToStorage(state: StoreState): void {
  if (typeof window === 'undefined') return;
  try {
    const data = {
      nodes: state.nodes,
      rootIds: state.rootIds,
      selectedId: state.selectedId,
      idCounter: getIdCounter(),
    };
    localStorage.setItem(PERSIST_KEY, JSON.stringify(data));
    useUiStore.getState().setSaveStatus('saved');
  } catch {
    useUiStore.getState().setSaveStatus('error');
  }
}

function loadStateFromStorage(): { nodes: Record<string, NodeData>; rootIds: string[]; selectedId: string | null; idCounter: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PERSIST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const result = validateExportData(parsed);
    if (!result.ok || Object.keys(result.data.nodes).length === 0) {
      if (!result.ok) {
        console.warn('Datos corruptos en localStorage, se ignoran:', result.error);
        // Se conserva una copia por si el usuario quiere recuperarla manualmente.
        localStorage.setItem(`${PERSIST_KEY}_corrupt`, raw);
        localStorage.removeItem(PERSIST_KEY);
      }
      return null;
    }
    const { nodes, rootIds, idCounter } = result.data;
    resetIdCounter(idCounter);
    const selectedId = typeof parsed.selectedId === 'string' && nodes[parsed.selectedId] ? parsed.selectedId : null;
    return { nodes, rootIds, selectedId, idCounter };
  } catch {
    return null;
  }
}

const savedState = loadStateFromStorage();

export const useNodeStore = create<StoreState>()((set, get) => ({
  nodes: savedState?.nodes || {},
  rootIds: savedState?.rootIds || [],
  selectedId: savedState?.selectedId || null,
  collapsedSet: new Set<string>(),
  idCounter: savedState?.idCounter || 1,
  viewMode: 'editor',

  setViewMode: (viewMode) => set({ viewMode }),

  addRoot: (title, content) => {
    const id = newId();
    set(
      produce((draft: StoreState) => {
        draft.nodes[id] = { id, title, parentId: null, children: [], content };
        draft.rootIds.push(id);
      })
    );
    return id;
  },

  addChild: (parentId, title, content) => {
    const id = newId();
    set(
      produce((draft: StoreState) => {
        draft.nodes[id] = { id, title, parentId, children: [], content };
        if (draft.nodes[parentId]) {
          draft.nodes[parentId].children.push(id);
        }
        draft.collapsedSet.delete(parentId);
      })
    );
    return id;
  },

  selectNode: (id) => {
    if (get().selectedId !== id) set({ selectedId: id });
  },

  deleteNode: (id) => {
    const { nodes, rootIds, selectedId } = get();
    if (!nodes[id]) return null;
    const snapshot: DocSnapshot = { nodes, rootIds, selectedId };
    set(
      produce((draft: StoreState) => {
        const node = draft.nodes[id];
        const rec = (nid: string) => {
          const n = draft.nodes[nid];
          if (n) {
            n.children.forEach(rec);
            delete draft.nodes[nid];
          }
        };
        rec(id);
        if (node.parentId && draft.nodes[node.parentId]) {
          draft.nodes[node.parentId].children = draft.nodes[node.parentId].children.filter(c => c !== id);
        } else {
          draft.rootIds = draft.rootIds.filter(c => c !== id);
        }
        if (!draft.selectedId || !draft.nodes[draft.selectedId]) {
          draft.selectedId = node.parentId && draft.nodes[node.parentId] ? node.parentId : draft.rootIds[0] || null;
        }
      })
    );
    return snapshot;
  },

  restoreSnapshot: (snapshot) => set({ nodes: snapshot.nodes, rootIds: snapshot.rootIds, selectedId: snapshot.selectedId }),

  updateNodeContent: (id, content) => {
    if (get().nodes[id]?.content === content) return;
    set(
      produce((draft: StoreState) => {
        if (draft.nodes[id]) draft.nodes[id].content = content;
      })
    );
  },

  toggleCollapse: (id) => {
    set(
      produce((draft: StoreState) => {
        if (draft.collapsedSet.has(id)) draft.collapsedSet.delete(id);
        else draft.collapsedSet.add(id);
      })
    );
  },

  expandNode: (id) => {
    if (!get().collapsedSet.has(id)) return;
    set(
      produce((draft: StoreState) => {
        draft.collapsedSet.delete(id);
      })
    );
  },

  renameNode: (id, newTitle) => {
    const node = get().nodes[id];
    const title = newTitle.trim();
    if (!node || !title || title === node.title) return;
    const oldTitle = node.title;
    set(
      produce((draft: StoreState) => {
        draft.nodes[id].title = title;
        // Mantener vivos los [[wikilinks]] que apuntaban al título anterior.
        Object.values(draft.nodes).forEach(n => {
          if (n.content && n.content.includes('[[')) {
            const updated = renameWikilinksInContent(n.content, oldTitle, title);
            if (updated !== n.content) n.content = updated;
          }
        });
      })
    );
  },

  importData: (data) => {
    // Toda entrada externa se valida y sanea (las plantillas y la semilla también).
    const result = validateExportData(data);
    const safe: ExportData = result.ok ? result.data : { nodes: {}, rootIds: [], idCounter: 1 };
    resetIdCounter(safe.idCounter || getIdCounter());
    set({
      nodes: safe.nodes,
      rootIds: safe.rootIds,
      selectedId: safe.rootIds[0] || Object.keys(safe.nodes)[0] || null,
      collapsedSet: new Set(),
      defaultLayout: safe.defaultLayout || 'force'
    });
  },

  exportData: (): ExportData => ({
    nodes: get().nodes,
    rootIds: get().rootIds,
    idCounter: getIdCounter()
  }),

  getGraphData: (): GraphData => memoGraphData(get()),

  getBreadcrumb: (): string => getBreadcrumb(get())
}));

/* Guardado con debounce: solo cuando cambian los datos del documento. */
let persistTimer: ReturnType<typeof setTimeout> | null = null;
useNodeStore.subscribe((state, prev) => {
  if (state.nodes === prev.nodes && state.rootIds === prev.rootIds && state.selectedId === prev.selectedId) return;
  useUiStore.getState().setSaveStatus('saving');
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    saveStateToStorage(useNodeStore.getState());
  }, PERSIST_DELAY);
});

/** Fuerza el guardado pendiente (cierre de pestaña, cambio de visibilidad). */
export function flushPersist(): void {
  if (!persistTimer) return;
  clearTimeout(persistTimer);
  persistTimer = null;
  saveStateToStorage(useNodeStore.getState());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flushPersist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPersist();
  });
}

/** Sanea HTML proveniente del editor (pegado, execCommand) antes de guardarlo. */
export { sanitizeHtml };

// Export functions for external use
export const seedData = () => seedDataUtil();
export const importData = (data: ExportData) => useNodeStore.getState().importData(data);
export const getGraphData = () => useNodeStore.getState().getGraphData();
export const selectNode = (id: string | null) => useNodeStore.getState().selectNode(id);