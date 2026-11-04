import type { NodeData } from '../types';

export interface SearchHit {
  id: string;
  title: string;
  icon?: string;
  path: string;
  score: number;
}

function pathOf(nodes: Record<string, NodeData>, id: string): string {
  const parts: string[] = [];
  let p = nodes[id]?.parentId;
  while (p && nodes[p]) { parts.unshift(nodes[p].title); p = nodes[p].parentId; }
  return parts.join(' › ');
}

/** Puntuación difusa simple: prefijo > subcadena > subsecuencia. */
function score(title: string, q: string): number {
  const t = title.toLowerCase();
  if (!q) return 1;
  if (t.startsWith(q)) return 100 - t.length * 0.1;
  const idx = t.indexOf(q);
  if (idx >= 0) return 60 - idx;
  let ti = 0;
  for (const ch of q) {
    ti = t.indexOf(ch, ti);
    if (ti < 0) return 0;
    ti++;
  }
  return 20;
}

export function fuzzyFilterNodes(nodes: Record<string, NodeData>, query: string): SearchHit[] {
  const q = query.trim().toLowerCase();
  const hits: SearchHit[] = [];
  for (const n of Object.values(nodes)) {
    const s = score(n.title, q);
    if (s > 0) hits.push({ id: n.id, title: n.title, icon: n.icon, path: pathOf(nodes, n.id), score: s });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}
