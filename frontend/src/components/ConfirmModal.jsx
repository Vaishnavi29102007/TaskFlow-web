import { AlertTriangle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';

export const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  loading = false,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
    <div className="flex items-start gap-3.5">
      <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
        <AlertTriangle className="w-5 h-5 text-rose-400" />
      </div>
      <p className="text-sm text-slate-300 leading-relaxed">{message}</p>
    </div>
    <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-white/[0.08]">
      <button type="button" onClick={onClose} disabled={loading} className="btn-secondary">
        Cancel
      </button>
      <button type="button" onClick={onConfirm} disabled={loading} className="btn-danger">
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {confirmLabel}
      </button>
    </div>
  </Modal>
);
