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

export interface ExportData {
  nodes: Record<string, NodeData>;
  rootIds: string[];
  idCounter: number;
}

export interface StoreState {
  nodes: Record<string, NodeData>;
  rootIds: string[];
  selectedId: string | null;
  collapsedSet: Set<string>;
  idCounter: number;
  viewMode: 'editor' | 'map';
  setViewMode: (mode: 'editor' | 'map') => void;
  addRoot: (title: string, content: string) => string;
  addChild: (parentId: string, title: string, content: string) => string;
  selectNode: (id: string | null) => void;
  deleteNode: (id: string) => void;
  updateNodeTitle: (id: string, title: string) => void;
  updateNodeContent: (id: string, content: string) => void;
  toggleCollapse: (id: string) => void;
  expandNode: (id: string) => void;
  renameNode: (id: string, newTitle: string) => void;
  importData: (data: ExportData) => void;
  exportData: () => ExportData;
  getGraphData: () => GraphData;
  getBreadcrumb: () => string;
}