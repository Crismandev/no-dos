export interface NodeData {
  id: string;
  title: string;
  parentId: string | null;
  children: string[];
  content: string;
  icon?: string;
  color?: string;
}

export interface GraphNode {
  id: string;
  name: string;
  val: number;
  color: string;
  isRoot: boolean;
  depth: number;
  icon?: string;
  branchColor: string;
  childCount: number;
  contentSnippet?: string;
  breadcrumb?: string;
  wikilinks?: string[];
}

export interface GraphLink {
  source: string;
  target: string;
  type: 'hierarchy' | 'wikilink';
  color: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export type LayoutMode = 'force' | 'radial' | 'dag' | 'spiral' | 'pyramid';

export interface ExportData {
  nodes: Record<string, NodeData>;
  rootIds: string[];
  idCounter: number;
  defaultLayout?: LayoutMode;
}

/** Copia del estado documental usada para "Deshacer" tras borrar. */
export interface DocSnapshot {
  nodes: Record<string, NodeData>;
  rootIds: string[];
  selectedId: string | null;
}

export interface StoreState {
  nodes: Record<string, NodeData>;
  rootIds: string[];
  selectedId: string | null;
  collapsedSet: Set<string>;
  idCounter: number;
  viewMode: 'editor' | 'map';
  defaultLayout?: LayoutMode;
  setViewMode: (mode: 'editor' | 'map') => void;
  addRoot: (title: string, content: string) => string;
  addChild: (parentId: string, title: string, content: string) => string;
  selectNode: (id: string | null) => void;
  /** Elimina el nodo y su subárbol. Devuelve una instantánea para poder deshacer. */
  deleteNode: (id: string) => DocSnapshot | null;
  restoreSnapshot: (snapshot: DocSnapshot) => void;
  updateNodeContent: (id: string, content: string) => void;
  toggleCollapse: (id: string) => void;
  expandNode: (id: string) => void;
  /** Renombra (ignora títulos vacíos) y reescribe los [[wikilinks]] que apuntaban al título anterior. */
  renameNode: (id: string, newTitle: string) => void;
  importData: (data: ExportData) => void;
  exportData: () => ExportData;
  getGraphData: () => GraphData;
  getBreadcrumb: () => string;
}