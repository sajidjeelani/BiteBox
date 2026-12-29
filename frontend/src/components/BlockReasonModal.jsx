import { useState } from 'react';
import { Ban, CheckCircle2, X } from 'lucide-react';

export default function BlockReasonModal({ target, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (!target) return null;

  const isBlocking = Boolean(target.willBlock);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <form
        onSubmit={handleConfirm}
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            {isBlocking ? (
              <Ban className="h-5 w-5 text-red-600" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            )}
            <h3 className="text-base font-extrabold text-slate-900">
              {isBlocking ? `Block ${target.label}` : `Unblock ${target.label}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-600">
          {isBlocking
            ? `Are you sure you want to block "${target.name}"? They will immediately lose access.`
            : `Restore access for "${target.name}"?`}
        </p>

        {isBlocking && (
          <div className="mt-4">
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Reason (shown to blocked account)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Policy violation, repeated fake orders..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className={`rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60 ${
              isBlocking ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {busy ? 'Saving...' : isBlocking ? 'Confirm Block' : 'Confirm Unblock'}
          </button>
        </div>
      </form>
    </div>
  );
}
