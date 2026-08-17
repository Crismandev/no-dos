import type { NodeData } from '../types';

export function findNodeIdByTitle(nodes: Record<string, NodeData>, title: string): string | null {
  const target = title.trim().toLowerCase();
  return Object.values(nodes).find(n => n.title.trim().toLowerCase() === target)?.id || null;
}

export function parseWikilinks(content: string): string[] {
  const matches = content.match(/\[\[([^\]]+)\]\]/g);
  return matches ? matches.map(m => m.slice(2, -2).trim()) : [];
}

export function buildGraphLinks(nodes: Record<string, NodeData>): Array<{source: string; target: string}> {
  const links: Array<{source: string; target: string}> = [];
  Object.values(nodes).forEach(node => {
    const wikilinks = parseWikilinks(node.content || '');
    wikilinks.forEach(targetTitle => {
      const targetId = findNodeIdByTitle(nodes, targetTitle);
      if (targetId && targetId !== node.id) {
        links.push({ source: node.id, target: targetId });
      }
    });
  });
  return links;
}