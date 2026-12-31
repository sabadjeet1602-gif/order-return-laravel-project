import {Pencil, Trash2, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {UserRole} from '../types/auth';
import {
  RETURN_STATUSES,
  formatINR,
  type OrderReturn,
  type ReturnStatus,
} from '../types/orderReturn';
import {StatusLabel} from './StatusLabel';

interface ReturnDetailDrawerProps {
  userRole: UserRole;
  record: OrderReturn | null;
  onClose: () => void;
  onEdit: (record: OrderReturn) => void;
  onDelete: (record: OrderReturn) => void;
  onQuickStatus: (
    id: number,
    status: ReturnStatus,
    notes?: string
  ) => Promise<{ok: boolean; error?: string}>;
}

export function ReturnDetailDrawer({
  userRole,
  record,
  onClose,
  onEdit,
  onDelete,
  onQuickStatus,
}: ReturnDetailDrawerProps) {
  const isOwner = userRole === 'owner';
  const [selectedStatus, setSelectedStatus] = useState<ReturnStatus>('Pending');
  const [notesInput, setNotesInput] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (record) {
      setSelectedStatus(record.status);
      setNotesInput(record.notes);
      setStatusError(null);
    }
  }, [record]);

  useEffect(() => {
    if (!record) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  const canMutate = isOwner || record.status === 'Pending';

  const handleApplyStatus = async () => {
    if (selectedStatus === 'Rejected' && !notesInput.trim()) {
      setStatusError('A rejection reason in notes is required when rejecting a return.');
      return;
    }

    setStatusError(null);
    setUpdating(true);
    try {
      const res = await onQuickStatus(record.id, selectedStatus, notesInput.trim());
      if (!res.ok && res.error) {
        setStatusError(res.error);
      }
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-rma-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white h-full border-l border-slate-200 flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2
                id="drawer-rma-title"
                className="font-mono text-lg font-semibold text-slate-900 tabular-nums"
              >
                {record.rma_number}
              </h2>
              <StatusLabel status={record.status} />
            </div>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Order {record.order_number} · Return Date {record.return_date}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-2 gap-5 text-sm">
            <div>
              <div className="text-xs font-medium text-slate-500">Customer</div>
              <div className="mt-1 font-medium text-slate-900">{record.customer_name}</div>
              <div className="mt-0.5 text-xs text-slate-500 break-all">{record.customer_email}</div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Mobile & Pickup PIN</div>
              <div className="mt-1 font-mono text-slate-900 tabular-nums">
                +91 {record.customer_phone}
              </div>
              <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                PIN {record.pickup_pincode}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">Product</div>
              <div className="mt-1 font-medium text-slate-900">{record.product_name}</div>
              <div className="mt-0.5 font-mono text-xs text-slate-500">{record.product_sku}</div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Quantity & Refund (₹)</div>
              <div className="mt-1 font-mono tabular-nums font-medium text-slate-900">
                {record.quantity} {record.quantity === 1 ? 'unit' : 'units'} ·{' '}
                {formatINR(record.refund_amount)}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">Return Reason</div>
              <div className="mt-1 text-slate-800">{record.return_reason}</div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Item Condition</div>
              <div className="mt-1 text-slate-800">{record.item_condition}</div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">Resolution & Payout</div>
              <div className="mt-1 text-slate-800">{record.resolution_type}</div>
              <div className="mt-0.5 text-xs text-slate-500">{record.refund_mode}</div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Pickup Courier</div>
              <div className="mt-1 text-slate-800">{record.courier_partner}</div>
              <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                Updated {new Date(record.updated_at).toLocaleDateString('en-IN')}
              </div>
            </div>
          </div>

          {isOwner ? (
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Update Workflow Status
              </h3>

              <div>
                <label htmlFor="quick-status" className="block text-xs font-medium text-slate-600 mb-1">
                  Status
                </label>
                <select
                  id="quick-status"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as ReturnStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  {RETURN_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="quick-notes" className="block text-xs font-medium text-slate-600 mb-1">
                  Inspection / Decision Notes {selectedStatus === 'Rejected' && <span className="text-red-600">*</span>}
                </label>
                <textarea
                  id="quick-notes"
                  rows={3}
                  maxLength={500}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Add inspection remarks or rejection reason..."
                  className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    statusError
                      ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
                      : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                  }`}
                />
                {statusError && (
                  <p className="mt-1.5 text-xs text-red-600">{statusError}</p>
                )}
              </div>

              <button
                type="button"
                disabled={updating}
                onClick={handleApplyStatus}
                className="w-full px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors"
              >
                {updating ? 'Updating Status...' : 'Update Status & Notes'}
              </button>
            </div>
          ) : (
            <div className="pt-5 border-t border-slate-200 space-y-2">
              <div className="text-xs font-medium text-slate-500">Inspection / Decision Notes</div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {record.notes || 'No inspection notes recorded yet.'}
              </p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          {canMutate ? (
            <>
              <button
                type="button"
                onClick={() => onDelete(record)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 border border-red-200 bg-white rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isOwner ? 'Delete' : 'Cancel Return'}</span>
              </button>

              <button
                type="button"
                onClick={() => onEdit(record)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit Full Record</span>
              </button>
            </>
          ) : (
            <p className="text-xs text-slate-500">
              Processed returns can only be modified by the store owner.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
