import { LayoutTemplate, ChevronRight } from 'lucide-react';
import { PRESET_TEMPLATES } from '../../utils/templates';
import { useUiStore } from '../../store/uiStore';
import { nodeActions } from '../../hooks/useNodeActions';
import { Modal } from './Modal';

export const TemplateModal = () => {
  const open = useUiStore(s => s.templatesOpen);
  const setOpen = useUiStore(s => s.setTemplatesOpen);

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Elegir plantilla de trabajo" icon={<LayoutTemplate size={18} />} size="lg">
      <p className="modal-lead">
        Empieza con una estructura de nodos y enlaces ya interconectados.
      </p>
      <ul className="template-grid">
        {PRESET_TEMPLATES.map(tpl => (
          <li key={tpl.id}>
            <button
              type="button"
              className="template-card"
              onClick={async () => {
                setOpen(false);
                const loaded = await nodeActions.loadTemplate(tpl);
                if (!loaded) setOpen(true);
              }}
            >
              <span className="template-icon" aria-hidden="true">{tpl.icon}</span>
              <span className="template-text">
                <span className="template-name">{tpl.name}</span>
                <span className="template-desc">{tpl.description}</span>
              </span>
              <ChevronRight size={18} className="template-chevron" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
};
