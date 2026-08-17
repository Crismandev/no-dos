/** Mind map branch color palette — vibrant, distinct colors for each root branch */
export const BRANCH_COLORS = [
  { main: '#10b981', light: '#d1fae5', label: 'Esmeralda' },
  { main: '#0ea5e9', light: '#e0f2fe', label: 'Azul Celeste' },
  { main: '#8b5cf6', light: '#ede9fe', label: 'Violeta' },
  { main: '#f59e0b', light: '#fef3c7', label: 'Ámbar Dorado' },
  { main: '#ec4899', light: '#fce7f3', label: 'Rosa Fucsia' },
  { main: '#ef4444', light: '#fee2e2', label: 'Rojo Carmesí' },
  { main: '#84cc16', light: '#ecfccb', label: 'Verde Lima' },
  { main: '#6366f1', light: '#e0e7ff', label: 'Índigo' },
];

export const CENTER_COLOR = { main: '#1a365d', gradient: '#2d5a87', light: '#e8f0fe' };

/** Returns the branch color for a given root index */
export function getBranchColor(rootIndex: number): typeof BRANCH_COLORS[0] {
  return BRANCH_COLORS[rootIndex % BRANCH_COLORS.length];
}

/** Find which root branch a node belongs to */
export function findRootBranch(
  nodeId: string,
  nodes: Record<string, { parentId: string | null }>
): string | null {
  let current = nodeId;
  while (nodes[current]?.parentId) {
    current = nodes[current].parentId!;
  }
  return nodes[current] ? current : null;
}

/** Lighten a hex color by a given amount (0-1) */
export function lightenColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, ((num >> 16) & 0xff) + Math.round(255 * amount));
  const g = Math.min(255, ((num >> 8) & 0xff) + Math.round(255 * amount));
  const b = Math.min(255, (num & 0xff) + Math.round(255 * amount));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
