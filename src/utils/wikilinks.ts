import type { NodeData } from '../types';

const WIKILINK_RE = /\[\[([^\]]+)\]\]/g;

const norm = (s: string) => s.trim().toLowerCase();

/** Índice título normalizado → id. Construirlo una vez hace el cálculo de enlaces O(n). */
export function buildTitleIndex(nodes: Record<string, NodeData>): Map<string, string> {
  const index = new Map<string, string>();
  Object.values(nodes).forEach(n => {
    const key = norm(n.title);
    if (key && !index.has(key)) index.set(key, n.id);
  });
  return index;
}

export function findNodeIdByTitle(nodes: Record<string, NodeData>, title: string): string | null {
  const target = norm(title);
  return Object.values(nodes).find(n => norm(n.title) === target)?.id || null;
}

export function parseWikilinks(content: string): string[] {
  const out: string[] = [];
  for (const m of (content || '').matchAll(WIKILINK_RE)) out.push(m[1].trim());
  return out;
}

export function buildGraphLinks(
  nodes: Record<string, NodeData>,
  index: Map<string, string> = buildTitleIndex(nodes)
): Array<{ source: string; target: string }> {
  const links: Array<{ source: string; target: string }> = [];
  const seen = new Set<string>();
  Object.values(nodes).forEach(node => {
    parseWikilinks(node.content).forEach(targetTitle => {
      const targetId = index.get(norm(targetTitle));
      const key = `${node.id}->${targetId}`;
      if (targetId && targetId !== node.id && !seen.has(key)) {
        seen.add(key);
        links.push({ source: node.id, target: targetId });
      }
    });
  });
  return links;
}

/** Nodos que enlazan al nodo `id` mediante [[Título]]. */
export function findBacklinks(nodes: Record<string, NodeData>, id: string): NodeData[] {
  const target = nodes[id];
  if (!target) return [];
  const key = norm(target.title);
  return Object.values(nodes).filter(
    n => n.id !== id && parseWikilinks(n.content).some(t => norm(t) === key)
  );
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Reescribe [[oldTitle]] → [[newTitle]] (sin distinguir mayúsculas) en un contenido. */
export function renameWikilinksInContent(content: string, oldTitle: string, newTitle: string): string {
  if (!content || !oldTitle.trim()) return content;
  const re = new RegExp(`\\[\\[\\s*${escapeRegExp(oldTitle.trim())}\\s*\\]\\]`, 'gi');
  return content.replace(re, `[[${newTitle.trim()}]]`);
}