import { create } from 'zustand';

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: ToastVariant;
}

export interface ConfirmDialogConfig {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

interface UiState {
  toasts: ToastItem[];
  confirmDialog: ConfirmDialogConfig | null;
  showToast: (title: string, message?: string, variant?: ToastVariant) => void;
  dismissToast: (id: string) => void;
  openConfirm: (config: ConfirmDialogConfig) => void;
  closeConfirm: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  confirmDialog: null,
  showToast: (title, message, variant = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, title, message, variant }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  openConfirm: (config) => set({ confirmDialog: config }),
  closeConfirm: () => set({ confirmDialog: null }),
}));
