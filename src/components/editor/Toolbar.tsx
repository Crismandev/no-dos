import { useNodeStore } from '../../store/nodeStore';
import { Button } from '../ui/Button';

export const Toolbar = () => {
  const { selectedId, nodes } = useNodeStore();
  const node = selectedId ? nodes[selectedId] : null;
  const contentRef = node ? document.getElementById('content-editable') : null;

  const format = (cmd: string, val?: string) => {
    if (!contentRef) return;
    contentRef.focus();
    document.execCommand(cmd, false, val);
  };

  const insertWikilink = () => {
    if (!selectedId) return;
    const titles = Object.values(nodes).map(n => n.title).filter(t => t !== nodes[selectedId].title);
    if (titles.length === 0) return alert('No hay otros nodos para enlazar.');
    const choice = prompt('Enlazar a nodo:\n' + titles.join('\n'));
    if (choice && titles.includes(choice)) {
      contentRef?.focus();
      document.execCommand('insertText', false, '[[' + choice + ']]');
    }
  };

  return (
    <div className="toolbar">
      <Button data-cmd="bold" onClick={() => format('bold')} title="Negrita"><b>B</b></Button>
      <Button data-cmd="italic" onClick={() => format('italic')} title="Cursiva"><i>I</i></Button>
      <Button data-cmd="underline" onClick={() => format('underline')} title="Subrayado"><u>U</u></Button>
      <div className="sep" />
      <Button data-cmd="formatBlock" data-val="H2" onClick={() => format('formatBlock', 'H2')} title="Título">H2</Button>
      <Button data-cmd="formatBlock" data-val="H3" onClick={() => format('formatBlock', 'H3')} title="Subtítulo">H3</Button>
      <Button data-cmd="formatBlock" data-val="P" onClick={() => format('formatBlock', 'P')} title="Párrafo">¶</Button>
      <div className="sep" />
      <Button data-cmd="insertUnorderedList" onClick={() => format('insertUnorderedList')} title="Lista">•≡</Button>
      <Button data-cmd="insertOrderedList" onClick={() => format('insertOrderedList')} title="Lista numerada">1≡</Button>
      <div className="sep" />
      <Button id="btn-insert-link" onClick={insertWikilink} title="Insertar enlace a otro nodo">🔗</Button>
      <span className="link-hint">usa [[Título]] para enlazar nodos</span>
    </div>
  );
};