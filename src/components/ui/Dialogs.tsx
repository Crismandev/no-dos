import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Link2, Search } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { useUiStore } from '../../store/uiStore';
import { useNodeStore } from '../../store/nodeStore';
import { fuzzyFilterNodes } from '../../utils/search';

/** Host único de diálogos (confirm / prompt / selector de nodos) basados en promesas. */
export function DialogHost() {
  const dialog = useUiStore(s => s.dialog);
  if (!dialog) return null;
  if (dialog.kind === 'confirm') return <ConfirmDialog d={dialog} />;
  if (dialog.kind === 'prompt') return <PromptDialog key={dialog.title} d={dialog} />;
  return <NodePickerDialog d={dialog} />;
}

type D<K> = Extract<ReturnType<typeof useUiStore.getState>['dialog'] & {}, { kind: K }>;

function ConfirmDialog({ d }: { d: D<'confirm'> }) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  return (
    <Modal
      open
      size="sm"
      onClose={() => d.resolve(false)}
      title={d.title}
      icon={d.danger ? <AlertTriangle size={18} /> : undefined}
      initialFocusRef={confirmRef}
      footer={
        <>
          <Button onClick={() => d.resolve(false)}>Cancelar</Button>
          <Button ref={confirmRef} variant={d.danger ? 'danger' : 'primary'} onClick={() => d.resolve(true)}>
            {d.confirmLabel ?? 'Aceptar'}
          </Button>
        </>
      }
    >
      <p className="dialog-message">{d.message}</p>
    </Modal>
  );
}

function PromptDialog({ d }: { d: D<'prompt'> }) {
  const [value, setValue] = useState(d.initialValue ?? '');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { requestAnimationFrame(() => inputRef.current?.select()); }, []);
  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (value.trim()) d.resolve(value.trim());
  };
  return (
    <Modal
      open
      size="sm"
      onClose={() => d.resolve(null)}
      title={d.title}
      initialFocusRef={inputRef}
      footer={
        <>
          <Button onClick={() => d.resolve(null)}>Cancelar</Button>
          <Button variant="primary" onClick={() => submit()} disabled={!value.trim()}>
            {d.confirmLabel ?? 'Aceptar'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="field">
        <label htmlFor="prompt-input" className="field-label">{d.label}</label>
        <input id="prompt-input" ref={inputRef} className="input" value={value} onChange={e => setValue(e.target.value)} autoComplete="off" />
        {!value.trim() && <span className="field-error" role="alert">El título no puede estar vacío.</span>}
      </form>
    </Modal>
  );
}

function NodePickerDialog({ d }: { d: D<'nodePicker'> }) {
  const nodes = useNodeStore(s => s.nodes);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(
    () => fuzzyFilterNodes(nodes, query).filter(n => n.id !== d.excludeId).slice(0, 50),
    [nodes, query, d.excludeId]
  );
  useEffect(() => setActive(0), [query]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && results[active]) { e.preventDefault(); d.resolve(results[active].id); }
  };

  return (
    <Modal open variant="palette" onClose={() => d.resolve(null)} title={d.title} initialFocusRef={inputRef}>
      <div className="palette-search">
        <Link2 size={18} aria-hidden="true" />
        <input
          ref={inputRef}
          className="palette-input"
          placeholder="Buscar nodo a enlazar…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={onKey}
          role="combobox"
          aria-expanded="true"
          aria-controls="picker-list"
          aria-activedescendant={results[active] ? `pick-${results[active].id}` : undefined}
        />
      </div>
      <ul id="picker-list" className="palette-list" role="listbox">
        {results.length === 0 && <li className="palette-empty"><Search size={16} /> Sin coincidencias</li>}
        {results.map((n, i) => (
          <li
            key={n.id}
            id={`pick-${n.id}`}
            role="option"
            aria-selected={i === active}
            className={`palette-item ${i === active ? 'active' : ''}`}
            onMouseEnter={() => setActive(i)}
            onClick={() => d.resolve(n.id)}
          >
            <span className="palette-item-icon" aria-hidden="true">{n.icon || '•'}</span>
            <span className="palette-item-title">{n.title}</span>
            <span className="palette-item-meta">{n.path}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
