'use client';
import { PRESET_TEMPLATES, type TemplateInfo } from '../../utils/templates';
import { useNodeStore } from '../../store/nodeStore';
import { Button } from './Button';

interface TemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TemplateModal = ({ isOpen, onClose }: TemplateModalProps) => {
  const { importData } = useNodeStore();

  if (!isOpen) return null;

  const handleSelectTemplate = (template: TemplateInfo) => {
    if (confirm(`¿Cargar la plantilla "${template.name}"? Esto reemplazará los nodos actuales.`)) {
      importData(template.getData());
      onClose();
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      backdropFilter: 'blur(4px)'
    }}>
      <div style={{
        background: 'var(--charcoal)',
        border: '1px solid var(--line-dark)',
        borderRadius: '12px',
        padding: '24px',
        maxWidth: '540px',
        width: '90%',
        color: 'var(--paper)',
        boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontFamily: 'Fraunces, serif', margin: 0, fontSize: '22px' }}>📋 Elegir Plantilla de Trabajo</h2>
          <Button onClick={onClose} icon="✕" />
        </div>
        <p style={{ fontSize: '13px', color: 'var(--slate-light)', marginBottom: '20px' }}>
          Selecciona una plantilla prediseñada para iniciar tu proyecto con nodos y enlaces interconectados listos.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {PRESET_TEMPLATES.map(tpl => (
            <div
              key={tpl.id}
              onClick={() => handleSelectTemplate(tpl)}
              style={{
                background: 'var(--ink-soft)',
                border: '1px solid var(--line-dark)',
                borderRadius: '8px',
                padding: '14px 16px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '14px'
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--gold)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--line-dark)')}
            >
              <span style={{ fontSize: '28px' }}>{tpl.icon}</span>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '15px', fontFamily: 'Inter, sans-serif' }}>{tpl.name}</h3>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--slate-light)' }}>{tpl.description}</p>
              </div>
              <Button variant="primary" style={{ pointerEvents: 'none' }}>Cargar</Button>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '20px', textAlign: 'right' }}>
          <Button onClick={onClose}>Cancelar</Button>
        </div>
      </div>
    </div>
  );
};
