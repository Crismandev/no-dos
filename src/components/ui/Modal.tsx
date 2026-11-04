import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Paleta de comandos: sin cabecera, anclada arriba. */
  variant?: 'default' | 'palette';
  initialFocusRef?: React.RefObject<HTMLElement | null>;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * Modal accesible: portal, cierre con Esc / clic fuera, trampa de foco y
 * restauración del foco al elemento que lo abrió.
 */
export function Modal({ open, onClose, title, icon, children, footer, size = 'md', variant = 'default', initialFocusRef }: ModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const focusFirst = () => {
      const target = initialFocusRef?.current ?? cardRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      target?.focus();
    };
    const raf = requestAnimationFrame(focusFirst);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !cardRef.current) return;
      const items = Array.from(cardRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey, true);
      previouslyFocused?.focus?.();
    };
  }, [open, initialFocusRef]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className={`modal-backdrop ${variant === 'palette' ? 'is-palette' : ''}`} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={cardRef}
        className={`modal-card modal-${size} ${variant === 'palette' ? 'modal-palette' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {variant === 'palette' ? (
          <h2 id={titleId} className="sr-only">{title}</h2>
        ) : (
          <header className="modal-header">
            <h2 id={titleId}>
              {icon && <span className="modal-icon" aria-hidden="true">{icon}</span>}
              {title}
            </h2>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar">
              <X size={18} />
            </button>
          </header>
        )}
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>,
    document.body
  );
}
