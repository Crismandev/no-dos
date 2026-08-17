'use client';
import { useRef, useEffect } from 'react';
import { useNodeStore } from '../../store/nodeStore';
import { Button } from '../ui/Button';

export const EditorPanel = () => {
  const { nodes, selectedId, updateNodeTitle, updateNodeContent, getBreadcrumb } = useNodeStore();
  const contentRef = useRef<HTMLDivElement>(null);
  const lastWrittenNodeId = useRef<string | null>(null);
  const node = selectedId ? nodes[selectedId] : null;

  useEffect(() => {
    const el = contentRef.current;
    if (!el || !node) return;
    // Solo reescribir el HTML al cambiar de nodo o si el contenido del store
    // difiere del DOM (p.ej. import). Si el DOM ya coincide, no tocarlo:
    // reescribir en cada tecla haría saltar el cursor al inicio del párrafo.
    if (node.id !== lastWrittenNodeId.current || el.innerHTML !== (node.content || '')) {
      el.innerHTML = node.content || '';
      lastWrittenNodeId.current = node.id;
    }
  }, [node?.content, node?.id]);

  if (!node) {
    return (
      <div className="empty-state">
        <h2>Empieza tu documentación</h2>
        <p>Crea un nodo raíz en el panel izquierdo para escribir tu primera idea.<br/>Enlaza nodos entre sí escribiendo <code>[[Título del nodo]]</code> en el texto.</p>
      </div>
    );
  }

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateNodeTitle(node.id, e.target.value);
  };

  const handleContentInput = () => {
    if (contentRef.current) updateNodeContent(node.id, contentRef.current.innerHTML);
  };

  const handleFormat = (cmd: string, val?: string) => {
    document.execCommand(cmd, false, val);
    contentRef.current?.focus();
    handleContentInput();
  };

  const handleInsertLink = () => {
    const titles = Object.values(nodes).map(n => n.title).filter(t => t !== node.title);
    if (titles.length === 0) return alert('No hay otros nodos para enlazar.');
    const choice = prompt('Enlazar a nodo:\n' + titles.join('\n'));
    if (choice && titles.includes(choice)) {
      const selection = window.getSelection();
      if (selection?.rangeCount) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(document.createTextNode('[[' + choice + ']]'));
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      handleContentInput();
    }
  };

  return (
    <main id="editor-panel">
      <div className="editor-topbar">
        <Button onClick={() => document.getElementById('app')?.classList.toggle('sidebar-collapsed')} icon="☰" />
        <input id="title-input" placeholder="Título del nodo…" value={node.title} onChange={handleTitleChange} style={{fontFamily:'Fraunces',fontWeight:600,fontSize:'30px',flex:1,border:'none',background:'transparent',outline:'none',color:'#1a1b1f'}} />
      </div>
      <div className="breadcrumb" id="breadcrumb">{getBreadcrumb()}</div>
      <div className="toolbar">
        <Button onClick={() => handleFormat('bold')}><b>B</b></Button>
        <Button onClick={() => handleFormat('italic')}><i>I</i></Button>
        <Button onClick={() => handleFormat('underline')}><u>U</u></Button>
        <div className="sep" />
        <Button onClick={() => handleFormat('formatBlock', 'H2')}>H2</Button>
        <Button onClick={() => handleFormat('formatBlock', 'H3')}>H3</Button>
        <Button onClick={() => handleFormat('formatBlock', 'P')}>¶</Button>
        <div className="sep" />
        <Button onClick={() => handleFormat('insertUnorderedList')}>•≡</Button>
        <Button onClick={() => handleFormat('insertOrderedList')}>1≡</Button>
        <div className="sep" />
        <Button onClick={handleInsertLink} icon="🔗" />
        <span className="link-hint">usa [[Título]] para enlazar nodos</span>
      </div>
      <div
        ref={contentRef}
        id="content-editable"
        contentEditable
        className="content-editable"
        data-placeholder="Escribe aquí el contenido de este nodo…"
        onInput={handleContentInput}
        onBlur={handleContentInput}
      />
    </main>
  );
};