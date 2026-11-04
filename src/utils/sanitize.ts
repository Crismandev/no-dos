/**
 * Sanitizado de HTML por lista blanca.
 *
 * Todo el HTML que entra al editor (localStorage, importación JSON, plantillas,
 * pegado desde el portapapeles) pasa por aquí. Se parsea con DOMParser, que crea
 * un documento inerte: ni scripts ni handlers (`onerror`, `onload`…) se ejecutan
 * durante el parseo, a diferencia de `div.innerHTML` en el documento activo.
 */

const ALLOWED_TAGS = new Set([
  'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'CODE', 'PRE', 'BLOCKQUOTE',
  'H1', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'A', 'SPAN', 'DIV', 'HR',
]);

/** Etiquetas cuyo contenido se descarta por completo (no solo la etiqueta). */
const DROP_WITH_CONTENT = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH']);

const SAFE_URL = /^(https?:|mailto:|#|\/)/i;

function parse(html: string): Document | null {
  if (typeof DOMParser === 'undefined') return null;
  return new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
}

function cleanNode(node: Node, doc: Document): void {
  // Recorremos una copia porque vamos a mutar la lista de hijos.
  Array.from(node.childNodes).forEach(child => {
    if (child.nodeType === Node.COMMENT_NODE) {
      child.remove();
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;

    const el = child as Element;
    const tag = el.tagName.toUpperCase();

    if (DROP_WITH_CONTENT.has(tag)) {
      el.remove();
      return;
    }

    cleanNode(el, doc);

    if (!ALLOWED_TAGS.has(tag)) {
      // Desenvolver: conservar el texto/hijos, eliminar la etiqueta.
      const frag = doc.createDocumentFragment();
      while (el.firstChild) frag.appendChild(el.firstChild);
      el.replaceWith(frag);
      return;
    }

    // Eliminar todos los atributos salvo href seguro en <a>.
    Array.from(el.attributes).forEach(attr => {
      const keep = tag === 'A' && attr.name === 'href' && SAFE_URL.test(attr.value.trim());
      if (!keep) el.removeAttribute(attr.name);
    });
    if (tag === 'A') {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });
}

export function sanitizeHtml(html: string): string {
  if (!html) return '';
  const doc = parse(html);
  if (!doc) {
    // Entorno sin DOM (SSR): eliminar etiquetas por completo como último recurso.
    return html.replace(/<[^>]*>/g, '');
  }
  cleanNode(doc.body, doc);
  return doc.body.innerHTML;
}

/** Texto plano a partir de HTML, sin ejecutar nada. */
export function htmlToText(html: string): string {
  if (!html) return '';
  const doc = parse(html);
  if (!doc) return html.replace(/<[^>]*>/g, '');
  // Separar bloques con espacios para que "<p>a</p><p>b</p>" no quede "ab".
  doc.body.querySelectorAll('p,li,h1,h2,h3,h4,br,div').forEach(el => el.append(' '));
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}
