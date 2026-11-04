import { create } from 'zustand';

/**
 * Estado efímero de interfaz (no se persiste junto con los documentos):
 * sidebar, tema, paleta de comandos, toasts y diálogos.
 */

export type Theme = 'light' | 'dark';
export type SaveStatus = 'saved' | 'saving' | 'error';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
  action?: ToastAction;
}

export type DialogRequest =
  | {
      kind: 'confirm';
      title: string;
      message: string;
      confirmLabel?: string;
      danger?: boolean;
      resolve: (ok: boolean) => void;
    }
  | {
      kind: 'prompt';
      title: string;
      label: string;
      initialValue?: string;
      confirmLabel?: string;
      resolve: (value: string | null) => void;
    }
  | {
      kind: 'nodePicker';
      title: string;
      excludeId?: string | null;
      resolve: (nodeId: string | null) => void;
    };

/** Distribuye una unión discriminada para poder omitir `resolve` de cada miembro. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

const THEME_KEY = 'nodos_theme';

function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function initialSidebar(): boolean {
  if (typeof window === 'undefined') return true;
  return window.innerWidth > 900;
}

interface UiState {
  sidebarOpen: boolean;
  theme: Theme;
  paletteOpen: boolean;
  templatesOpen: boolean;
  aboutOpen: boolean;
  shortcutsOpen: boolean;
  saveStatus: SaveStatus;
  toasts: Toast[];
  dialog: DialogRequest | null;

  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  toggleTheme: () => void;
  setPaletteOpen: (open: boolean) => void;
  setTemplatesOpen: (open: boolean) => void;
  setAboutOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setSaveStatus: (s: SaveStatus) => void;
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
  openDialog: (d: DialogRequest) => void;
  closeDialog: () => void;
}

let toastSeq = 1;

export const useUiStore = create<UiState>()((set, get) => ({
  sidebarOpen: initialSidebar(),
  theme: initialTheme(),
  paletteOpen: false,
  templatesOpen: false,
  aboutOpen: false,
  shortcutsOpen: false,
  saveStatus: 'saved',
  toasts: [],
  dialog: null,

  setSidebarOpen: sidebarOpen => set({ sidebarOpen }),
  toggleSidebar: () => set({ sidebarOpen: !get().sidebarOpen }),
  toggleTheme: () => {
    const theme: Theme = get().theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
    set({ theme });
  },
  setPaletteOpen: paletteOpen => set({ paletteOpen }),
  setTemplatesOpen: templatesOpen => set({ templatesOpen }),
  setAboutOpen: aboutOpen => set({ aboutOpen }),
  setShortcutsOpen: shortcutsOpen => set({ shortcutsOpen }),
  setSaveStatus: saveStatus => { if (get().saveStatus !== saveStatus) set({ saveStatus }); },

  pushToast: t => {
    const id = toastSeq++;
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    // Los toasts con acción (p.ej. "Deshacer") duran más para dar tiempo a reaccionar.
    setTimeout(() => get().dismissToast(id), t.action ? 6000 : 3200);
  },
  dismissToast: id => set({ toasts: get().toasts.filter(t => t.id !== id) }),

  openDialog: dialog => {
    // Si había un diálogo abierto, se cancela para no dejar promesas colgando.
    const prev = get().dialog;
    if (prev) cancelDialog(prev);
    set({ dialog });
  },
  closeDialog: () => set({ dialog: null }),
}));

function cancelDialog(d: DialogRequest) {
  if (d.kind === 'confirm') d.resolve(false);
  else d.resolve(null);
}

/* ------------------------------------------------------------------------- */
/* API imperativa basada en promesas: reemplaza alert / confirm / prompt.     */
/* ------------------------------------------------------------------------- */

function request<T>(build: (resolve: (v: T) => void) => DialogRequest): Promise<T> {
  return new Promise<T>(resolve => {
    useUiStore.getState().openDialog(build(v => {
      useUiStore.getState().closeDialog();
      resolve(v);
    }));
  });
}

export const ui = {
  toast: (message: string, opts: Partial<Omit<Toast, 'id' | 'message'>> = {}) =>
    useUiStore.getState().pushToast({ message, tone: opts.tone ?? 'info', action: opts.action }),

  confirm: (opts: DistributiveOmit<Extract<DialogRequest, { kind: 'confirm' }>, 'resolve' | 'kind'>) =>
    request<boolean>(resolve => ({ kind: 'confirm', ...opts, resolve })),

  prompt: (opts: DistributiveOmit<Extract<DialogRequest, { kind: 'prompt' }>, 'resolve' | 'kind'>) =>
    request<string | null>(resolve => ({ kind: 'prompt', ...opts, resolve })),

  pickNode: (opts: DistributiveOmit<Extract<DialogRequest, { kind: 'nodePicker' }>, 'resolve' | 'kind'>) =>
    request<string | null>(resolve => ({ kind: 'nodePicker', ...opts, resolve })),
};
