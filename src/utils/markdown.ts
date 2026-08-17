import type { NodeData } from '../types';

export function stripHtml(html: string): string {
  if (typeof document === 'undefined') return html.replace(/<[^>]*>/g, '');
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

export function nodeToMarkdown(
  nodes: Record<string, NodeData>,
  id: string,
  depth: number
): string {
  const node = nodes[id];
  if (!node) return '';
  const hashes = '#'.repeat(Math.min(depth + 1, 6));
  let md = `${hashes} ${node.title}\n\n`;
  const text = stripHtml(node.content).trim();
  if (text) md += `${text}\n\n`;
  node.children.forEach(cid => md += nodeToMarkdown(nodes, cid, depth + 1));
  return md;
}

export function nodesToMarkdown(nodes: Record<string, NodeData>, rootIds: string[]): string {
  let md = '';
  rootIds.forEach(id => md += nodeToMarkdown(nodes, id, 0));
  return md;
}