import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useUiStore } from '../../store/uiStore';

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };

/** Notificaciones no intrusivas: no roban el foco y se anuncian vía aria-live. */
export function Toaster() {
  const toasts = useUiStore(s => s.toasts);
  const dismiss = useUiStore(s => s.dismissToast);

  return (
    <div className="toaster" role="status" aria-live="polite">
      {toasts.map(t => {
        const Icon = ICONS[t.tone];
        return (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            <Icon size={16} aria-hidden="true" className="toast-icon" />
            <span className="toast-msg">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => { t.action!.onClick(); dismiss(t.id); }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label="Cerrar notificación">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
