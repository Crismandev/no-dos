import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold, Italic, Underline, Heading2, Heading3, Pilcrow, List, ListOrdered, Link2, ArrowUpLeft,
} from 'lucide-react';
import { useNodeStore } from '../../store/nodeStore';
import { sanitizeHtml } from '../../utils/sanitize';
import { buildTitleIndex, findBacklinks } from '../../utils/wikilinks';
import { nodeActions } from '../../hooks/useNodeActions';
import { execFormat, EDITOR_ID, TITLE_ID } from '../../utils/editorBridge';
import { Button } from '../ui/Button';

const norm = (s: string) => s.trim().toLowerCase();

const TOOLS = [
  { cmd: 'bold', icon: <Bold size={16} />, label: 'Negrita (Ctrl B)' },
  { cmd: 'italic', icon: <Italic size={16} />, label: 'Cursiva (Ctrl I)' },
  { cmd: 'underline', icon: <Underline size={16} />, label: 'Subrayado (Ctrl U)' },
  'sep',
  { cmd: 'formatBlock', val: 'H2', icon: <Heading2 size={16} />, label: 'Título' },
  { cmd: 'formatBlock', val: 'H3', icon: <Heading3 size={16} />, label: 'Subtítulo' },
  { cmd: 'formatBlock', val: 'P', icon: <Pilcrow size={16} />, label: 'Párrafo' },
  'sep',
  { cmd: 'insertUnorderedList', icon: <List size={16} />, label: 'Lista' },
  { cmd: 'insertOrderedList', icon: <ListOrdered size={16} />, label: 'Lista numerada' },
] as const;

/**
 * Título con estado local: se confirma al salir o con Enter, así renombrar no
 * reescribe los wikilinks de todo el documento en cada pulsación.
 */
function TitleField({ id, title }: { id: string; title: string }) {
  const renameNode = useNodeStore(s => s.renameNode);
  const [value, setValue] = useState(title);
  useEffect(() => setValue(title), [title, id]);
  const commit = () => {
    if (!value.trim()) setValue(title);
    else renameNode(id, value);
  };
  return (
    <input
      id={TITLE_ID}
      className="title-input"
      placeholder="Título del nodo…"
      aria-label="Título del nodo"
      value={value}
      onChange={e => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={e => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); document.getElementById(EDITOR_ID)?.focus(); }
        if (e.key === 'Escape') { setValue(title); (e.target as HTMLInputElement).blur(); }
      }}
    />
  );
}

export const EditorPanel = () => {
  const selectedId = useNodeStore(s => s.selectedId);
  const node = useNodeStore(s => (s.selectedId ? s.nodes[s.selectedId] : null));
  const nodes = useNodeStore(s => s.nodes);
  const updateNodeContent = useNodeStore(s => s.updateNodeContent);
  const contentRef = useRef<HTMLDivElement>(null);
  const lastWrittenNodeId = useRef<string | null>(null);
  const draftRef = useRef<{ id: string; html: string } | null>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateRef = useRef(updateNodeContent);
  updateRef.current = updateNodeContent;

  const flushDraft = () => {
    if (draftTimer.current) {
      clearTimeout(draftTimer.current);
      draftTimer.current = null;
    }
    const draft = draftRef.current;
    if (!draft) return;
    draftRef.current = null;
    updateRef.current(draft.id, draft.html);
  };

  // Vaciar el borrador antes de cambiar de nodo, al cerrar y al salir de la pestaña.
  useEffect(() => {
    return () => { flushDraft(); };
  }, [selectedId]);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flushDraft(); };
    window.addEventListener('beforeunload', flushDraft);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('beforeunload', flushDraft);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);

  // Ruta de ancestros clicable.
  const trail = useMemo(() => {
    const out: { id: string; title: string }[] = [];
    let cur = node?.parentId ?? null;
    while (cur && nodes[cur]) { out.unshift({ id: cur, title: nodes[cur].title }); cur = nodes[cur].parentId; }
    return out;
  }, [node?.parentId, nodes]);

  const backlinks = useMemo(() => (selectedId ? findBacklinks(nodes, selectedId) : []), [nodes, selectedId]);
  const titleIndex = useMemo(() => buildTitleIndex(nodes), [nodes]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el || !node) return;
    // Solo reescribir el HTML al cambiar de nodo o si el contenido del store
    // difiere del DOM (p.ej. import). Si el DOM ya coincide, no tocarlo:
    // reescribir en cada tecla haría saltar el cursor al inicio del párrafo.
    if (node.id !== lastWrittenNodeId.current || el.innerHTML !== (node.content || '')) {
      el.innerHTML = sanitizeHtml(node.content || '');
      lastWrittenNodeId.current = node.id;
    }
  }, [node?.content, node?.id]);

  // Marcar wikilinks rotos/válidos para el resaltado CSS (decoración no destructiva).
  const brokenLinks = useMemo(() => {
    if (!node) return [];
    const out: string[] = [];
    for (const m of (node.content || '').matchAll(/\[\[([^\]]+)\]\]/g)) {
      if (!titleIndex.has(norm(m[1]))) out.push(m[1].trim());
    }
    return Array.from(new Set(out));
  }, [node?.content, titleIndex]);

  if (!node) {
    return (
      <main id="editor-panel" className="editor-empty">
        <div className="empty-state">
          <div className="empty-illustration" aria-hidden="true"><span /><span /><span /></div>
          <h1>Empieza tu documentación</h1>
          <p>Crea un nodo raíz o parte de una plantilla. Enlaza notas escribiendo <code>[[Título del nodo]]</code>.</p>
          <div className="empty-actions">
            <Button variant="primary" onClick={nodeActions.newRoot}>Crear nodo raíz</Button>
            <Button onClick={nodeActions.openTemplates}>Ver plantillas</Button>
          </div>
        </div>
      </main>
    );
  }

  const handleContentInput = () => {
    if (!contentRef.current) return;
    draftRef.current = { id: node.id, html: contentRef.current.innerHTML };
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(flushDraft, 160);
  };

  /** Pegar siempre como HTML saneado (evita scripts y estilos ajenos). */
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    if (html) document.execCommand('insertHTML', false, sanitizeHtml(html));
    else document.execCommand('insertText', false, text);
  };

  /** Ctrl/Cmd + clic sobre [[Título]] navega al nodo enlazado. */
  const handleClick = (e: React.MouseEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const sel = window.getSelection();
    const textNode = sel?.anchorNode;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
    const text = textNode.textContent || '';
    const offset = sel!.anchorOffset;
    const open = text.lastIndexOf('[[', offset);
    const close = text.indexOf(']]', open);
    if (open < 0 || close < 0 || offset > close + 2) return;
    const target = titleIndex.get(norm(text.slice(open + 2, close)));
    if (target) { e.preventDefault(); nodeActions.goTo(target); }
  };

  const outgoing = Array.from(new Set(Array.from((node.content || '').matchAll(/\[\[([^\]]+)\]\]/g), m => m[1].trim())));

  return (
    <main id="editor-panel">
      <div className="editor-inner">
        <nav className="breadcrumb" aria-label="Ruta del nodo">
          {trail.map(t => (
            <span key={t.id} className="crumb">
              <button type="button" onClick={() => nodeActions.goTo(t.id)}>{t.title}</button>
              <span className="crumb-sep" aria-hidden="true">/</span>
            </span>
          ))}
          <span className="crumb current" aria-current="page">{node.title}</span>
        </nav>

        <div className="editor-title-row">
          {node.icon && <span className="title-icon" aria-hidden="true">{node.icon}</span>}
          <TitleField id={node.id} title={node.title} />
        </div>

        <div className="toolbar" role="toolbar" aria-label="Formato de texto">
          {TOOLS.map((t, i) =>
            t === 'sep' ? <span key={i} className="sep" aria-hidden="true" /> : (
              <Button
                key={t.label}
                size="sm"
                icon={t.icon}
                label={t.label}
                onMouseDown={e => e.preventDefault()}
                onClick={() => execFormat(t.cmd, 'val' in t ? t.val : undefined)}
              />
            )
          )}
          <span className="sep" aria-hidden="true" />
          <Button size="sm" icon={<Link2 size={16} />} onMouseDown={e => e.preventDefault()} onClick={nodeActions.insertWikilink} title="Insertar enlace a otro nodo (Alt L)">
            Enlazar
          </Button>
          <span className="link-hint">Ctrl + clic en <code>[[Título]]</code> para navegar</span>
        </div>

        <div
          ref={contentRef}
          id={EDITOR_ID}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={`Contenido de ${node.title}`}
          className="content-editable"
          data-placeholder="Escribe aquí el contenido de este nodo…"
          onInput={handleContentInput}
          onBlur={flushDraft}
          onPaste={handlePaste}
          onClick={handleClick}
        />

        {(outgoing.length > 0 || backlinks.length > 0) && (
          <section className="links-panel" aria-label="Enlaces">
            {outgoing.length > 0 && (
              <div className="links-group">
                <h2 className="links-title"><Link2 size={13} aria-hidden="true" /> Enlaza a</h2>
                <div className="chips">
                  {outgoing.map(t => {
                    const target = titleIndex.get(norm(t));
                    const broken = brokenLinks.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        className={`chip ${broken ? 'chip-broken' : 'chip-link'}`}
                        disabled={!target}
                        title={broken ? 'No existe ningún nodo con ese título' : `Ir a ${t}`}
                        onClick={() => target && nodeActions.goTo(target)}
                      >
                        {t}{broken && ' · no existe'}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {backlinks.length > 0 && (
              <div className="links-group">
                <h2 className="links-title"><ArrowUpLeft size={13} aria-hidden="true" /> Enlazado desde</h2>
                <div className="chips">
                  {backlinks.map(b => (
                    <button key={b.id} type="button" className="chip" onClick={() => nodeActions.goTo(b.id)}>
                      {b.icon && <span aria-hidden="true">{b.icon}</span>} {b.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
};