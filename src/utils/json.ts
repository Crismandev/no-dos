import type { ExportData, NodeData } from '../types';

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

export function exportJson(data: ExportData): void {
  download('nodos-export.json', JSON.stringify(data, null, 2), 'application/json');
}

export function exportMarkdown(markdown: string): void {
  download('nodos-documentacion.md', markdown, 'text/markdown');
}

export function importJson(file: File): Promise<ExportData | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        const nodes: Record<string, NodeData> = data.nodes || {};
        const rootIds: string[] = data.rootIds || [];
        const idCounter: number = data.idCounter || 1;
        resolve({ nodes, rootIds, idCounter });
      } catch {
        alert('Archivo JSON no válido.');
        resolve(null);
      }
    };
    reader.readAsText(file);
  });
}