import { create } from 'zustand';
import { produce, enableMapSet } from 'immer';

// El estado usa Set (collapsedSet): Immer necesita el plugin MapSet para
// proxy Map/Set dentro de produce; sin él, colapsar/expandir lanzaba una excepción.
enableMapSet();
import type { StoreState, NodeData, GraphData, GraphNode, GraphLink, ExportData } from '../types';
import { newId, resetIdCounter, getIdCounter } from '../utils/id';
import { getBranchColor, findRootBranch, CENTER_COLOR } from '../utils/mindmapColors';
import { findNodeIdByTitle, buildGraphLinks, parseWikilinks } from '../utils/wikilinks';
import { stripHtml } from '../utils/markdown';
import { seedData as seedDataUtil } from '../utils/seed';

function computeGraphData(state: StoreState): GraphData {
  const graphNodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const nodeDepth = new Map<string, number>();

  const computeDepth = (id: string, depth: number) => {
    nodeDepth.set(id, depth);
    if (state.nodes[id]?.children) {
      state.nodes[id].children.forEach(cid => computeDepth(cid, depth + 1));
    }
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

    let nodeColor = branchCol.main;
    if (node.id === state.selectedId) {
      nodeColor = '#d9a441';
    }

    // Build breadcrumb for node
    const breadcrumbPath: string[] = [];
    let curr: string | null = node.id;
    while (curr && state.nodes[curr]) {
      breadcrumbPath.unshift(state.nodes[curr].title);
      curr = state.nodes[curr].parentId;
    }
    const breadcrumb = breadcrumbPath.join(' › ');

    // Extract clean content snippet
    const rawText = stripHtml(node.content || '').trim();
    const contentSnippet = rawText.length > 180 ? rawText.slice(0, 180) + '…' : rawText;

    // Outbound wikilinks
    const wikilinks = parseWikilinks(node.content || '');

    graphNodes.push({
      id: node.id,
      name: node.title,
      val: depth === 0 ? 6 : depth === 1 ? 3 : 1.5,
      color: nodeColor,
      isRoot: !node.parentId,
      depth,
      icon: node.icon,
      branchColor: branchCol.main,
      childCount: node.children.length,
      contentSnippet,
      breadcrumb,
      wikilinks,
    });
  });

  // Hierarchy links with branch color
  Object.values(state.nodes).forEach(node => {
    if (node.parentId && state.nodes[node.parentId]) {
      const branchId = getGoverningBranchId(node.id);
      const branchIdx = branchColorMap.get(branchId) ?? 0;
      const branchCol = getBranchColor(branchIdx);
      links.push({ source: node.parentId, target: node.id, type: 'hierarchy', color: branchCol.main });
    }
  });

  // Wikilinks
  const wikilinks = buildGraphLinks(state.nodes);
  wikilinks.forEach(l => links.push({ ...l, type: 'wikilink', color: '#d9a441' }));

  return { nodes: graphNodes, links };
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

const PERSIST_KEY = 'nodos_app_store_v1';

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
  } catch {}
}

function loadStateFromStorage(): { nodes: Record<string, NodeData>; rootIds: string[]; selectedId: string | null; idCounter: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PERSIST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.nodes && Object.keys(parsed.nodes).length > 0) {
      resetIdCounter(parsed.idCounter || 1);
      return {
        nodes: parsed.nodes,
        rootIds: parsed.rootIds || [],
        selectedId: parsed.selectedId || null,
        idCounter: parsed.idCounter || 1,
      };
    }
  } catch {}
  return null;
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
      })
    );
    return id;
  },

  selectNode: (id) => {
    set({ selectedId: id });
  },

  deleteNode: (id) => {
    set(
      produce((draft: StoreState) => {
        const node = draft.nodes[id];
        if (!node) return;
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
        if (draft.selectedId === id) {
          draft.selectedId = draft.rootIds[0] || Object.keys(draft.nodes)[0] || null;
        }
      })
    );
  },

  updateNodeTitle: (id, title) => {
    set(
      produce((draft: StoreState) => {
        if (draft.nodes[id]) draft.nodes[id].title = title;
      })
    );
  },

  updateNodeContent: (id, content) => {
    set(
      produce((draft: StoreState) => {
        if (draft.nodes[id]) draft.nodes[id].content = content;
      })
    );
  },

  toggleCollapse: (id) => {
    set(
      produce((draft: StoreState) => {
        const newSet = new Set(draft.collapsedSet);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        draft.collapsedSet = newSet;
      })
    );
  },

  expandNode: (id) => {
    set(
      produce((draft: StoreState) => {
        if (draft.collapsedSet.has(id)) {
          const newSet = new Set(draft.collapsedSet);
          newSet.delete(id);
          draft.collapsedSet = newSet;
        }
      })
    );
  },

  renameNode: (id, newTitle) => {
    set(
      produce((draft: StoreState) => {
        if (draft.nodes[id]) {
          draft.nodes[id].title = newTitle.trim() || draft.nodes[id].title;
        }
      })
    );
  },

  importData: (data) => {
    resetIdCounter(data.idCounter || getIdCounter());
    set({
      nodes: data.nodes || {},
      rootIds: data.rootIds || [],
      selectedId: (data.rootIds && data.rootIds[0]) || Object.keys(data.nodes || {})[0] || null,
      collapsedSet: new Set()
    });
  },

  exportData: (): ExportData => ({
    nodes: get().nodes,
    rootIds: get().rootIds,
    idCounter: getIdCounter()
  }),

  getGraphData: (): GraphData => computeGraphData(get()),

  getBreadcrumb: (): string => getBreadcrumb(get())
}));

// Subscribe to save changes to localStorage automatically
useNodeStore.subscribe((state) => {
  saveStateToStorage(state);
});

// Export functions for external use
export const seedData = () => seedDataUtil();
export const importData = (data: ExportData) => useNodeStore.getState().importData(data);
export const getGraphData = () => useNodeStore.getState().getGraphData();
export const selectNode = (id: string | null) => useNodeStore.getState().selectNode(id);