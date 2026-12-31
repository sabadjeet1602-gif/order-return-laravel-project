import {
  ArrowDownUp,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type {UserRole} from '../types/auth';
import {
  RETURN_REASONS,
  RETURN_STATUSES,
  formatINR,
  type OrderReturn,
} from '../types/orderReturn';
import {StatusLabel} from './StatusLabel';

export interface SummaryMetrics {
  total: number;
  pending: number;
  activeReview: number;
  refundedCount: number;
  rejectedCount: number;
  totalRefundValue: number;
}

export type SortField = 'id' | 'return_date' | 'customer_name' | 'quantity' | 'refund_amount' | 'status';

interface ReturnTableProps {
  userRole: UserRole;
  records: OrderReturn[];
  summary: SummaryMetrics;
  loading: boolean;
  error: string | null;
  search: string;
  statusFilter: string;
  reasonFilter: string;
  sortField: SortField;
  sortDir: 'asc' | 'desc';
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onReasonFilterChange: (val: string) => void;
  onSortChange: (field: SortField) => void;
  onCreateNew: () => void;
  onView: (record: OrderReturn) => void;
  onEdit: (record: OrderReturn) => void;
  onDelete: (record: OrderReturn) => void;
  onRetry: () => void;
  onRestoreSample: () => void;
}

export function ReturnTable({
  userRole,
  records,
  summary,
  loading,
  error,
  search,
  statusFilter,
  reasonFilter,
  sortField,
  sortDir,
  onSearchChange,
  onStatusFilterChange,
  onReasonFilterChange,
  onSortChange,
  onCreateNew,
  onView,
  onEdit,
  onDelete,
  onRetry,
  onRestoreSample,
}: ReturnTableProps) {
  const isOwner = userRole === 'owner';
  const statusTabs = ['All', ...RETURN_STATUSES];

  const renderSortButton = (field: SortField, label: string, alignRight = false) => {
    const active = sortField === field;
    return (
      <button
        type="button"
        onClick={() => onSortChange(field)}
        className={`inline-flex items-center gap-1 text-xs font-medium transition-colors whitespace-nowrap ${
          alignRight ? 'justify-end ml-auto' : ''
        } ${active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'}`}
      >
        <span>{label}</span>
        <ArrowDownUp
          className={`w-3 h-3 ${active ? 'text-blue-700' : 'text-slate-400'}`}
          aria-hidden="true"
        />
        {active && (
          <span className="sr-only">
            sorted {sortDir === 'asc' ? 'ascending' : 'descending'}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* 4-Column Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-white border border-slate-200 rounded-lg">
        <div className="p-4 lg:p-5">
          <div className="text-xs font-medium text-slate-500">
            {isOwner ? 'Total Returns' : 'My Returns'}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {summary.total}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {isOwner ? 'All logged RMA records' : 'Requests under your email'}
          </div>
        </div>

        <div className="p-4 lg:p-5">
          <div className="text-xs font-medium text-slate-500">Pending Review</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-amber-700">
            {summary.pending}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Awaiting triage decision
          </div>
        </div>

        <div className="p-4 lg:p-5">
          <div className="text-xs font-medium text-slate-500">Approved & Inspecting</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-blue-700">
            {summary.activeReview}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Active reverse pickup queue
          </div>
        </div>

        <div className="p-4 lg:p-5">
          <div className="text-xs font-medium text-slate-500">
            {isOwner ? 'Active Refund Exposure (₹)' : 'My Refund Value (₹)'}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatINR(summary.totalRefundValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Excludes rejected requests
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter by return status"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg"
          >
            {statusTabs.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onStatusFilterChange(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-1 justify-end min-w-64">
            <div className="relative flex-1 max-w-xs min-w-52">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search RMA, order #, phone, PIN, courier..."
                aria-label="Search order return records"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={reasonFilter}
              onChange={(e) => onReasonFilterChange(e.target.value)}
              aria-label="Filter by return reason"
              className="py-2 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              <option value="All">All Reasons</option>
              {RETURN_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Record Listing Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {error ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Retry Loading Records
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                    {renderSortButton('id', 'RMA / Order')}
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                    {renderSortButton('customer_name', 'Customer & PIN')}
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                    Product & SKU
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                    Reason & Logistics
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 text-right whitespace-nowrap">
                    {renderSortButton('quantity', 'Qty', true)}
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 text-right whitespace-nowrap">
                    {renderSortButton('refund_amount', 'Refund (₹)', true)}
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                    {renderSortButton('return_date', 'Date')}
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                    {renderSortButton('status', 'Status')}
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-slate-500 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 text-sm">
                {loading ? (
                  Array.from({length: 5}).map((_, i) => (
                    <tr key={`skeleton-${i}`} className="h-14 animate-pulse">
                      <td className="px-4 py-2.5">
                        <div className="h-3.5 w-24 bg-slate-200 rounded mb-1.5" />
                        <div className="h-3 w-16 bg-slate-100 rounded" />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="h-3.5 w-28 bg-slate-200 rounded mb-1.5" />
                        <div className="h-3 w-36 bg-slate-100 rounded" />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="h-3.5 w-40 bg-slate-200 rounded mb-1.5" />
                        <div className="h-3 w-20 bg-slate-100 rounded" />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="h-3.5 w-28 bg-slate-200 rounded" />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="h-3.5 w-6 bg-slate-200 rounded ml-auto" />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="h-3.5 w-16 bg-slate-200 rounded ml-auto" />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="h-3.5 w-20 bg-slate-200 rounded" />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="h-3.5 w-16 bg-slate-200 rounded" />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="h-3.5 w-20 bg-slate-200 rounded ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-14 text-center">
                      <p className="text-sm font-medium text-slate-900">
                        No order return records found
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {summary.total === 0
                          ? isOwner
                            ? 'Create a new return request or restore the sample Indian dataset to get started.'
                            : 'Submit your first order return request using the button below.'
                          : 'Try clearing your search query or switching to All statuses.'}
                      </p>
                      <div className="mt-5 flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={onCreateNew}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>New Return Request</span>
                        </button>
                        {isOwner && summary.total === 0 && (
                          <button
                            type="button"
                            onClick={onRestoreSample}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Restore Sample Records</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  records.map((item) => {
                    const canMutate = isOwner || item.status === 'Pending';
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/90 transition-colors group"
                      >
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onView(item)}
                            className="text-left focus-visible:outline-none focus-visible:underline"
                          >
                            <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums group-hover:text-blue-700 transition-colors">
                              {item.rma_number}
                            </div>
                            <div className="font-mono text-xs text-slate-500 tabular-nums">
                              {item.order_number}
                            </div>
                          </button>
                        </td>

                        <td className="px-4 py-2.5 max-w-52">
                          <div className="font-medium text-slate-900 truncate">
                            {item.customer_name}
                          </div>
                          <div className="font-mono text-xs text-slate-500 truncate tabular-nums">
                            +91 {item.customer_phone} · PIN {item.pickup_pincode}
                          </div>
                        </td>

                        <td className="px-4 py-2.5 max-w-52">
                          <div className="text-slate-900 truncate">
                            {item.product_name}
                          </div>
                          <div className="font-mono text-xs text-slate-500 truncate">
                            {item.product_sku}
                          </div>
                        </td>

                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <div className="text-slate-800">{item.return_reason}</div>
                          <div className="text-xs text-slate-500">
                            {item.courier_partner} · {item.refund_mode}
                          </div>
                        </td>

                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                          {item.quantity}
                        </td>

                        <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          {formatINR(item.refund_amount)}
                        </td>

                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {item.return_date}
                        </td>

                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <StatusLabel status={item.status} />
                        </td>

                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onView(item)}
                              title="View return details"
                              aria-label={`View ${item.rma_number}`}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canMutate && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onEdit(item)}
                                  title="Edit return record"
                                  aria-label={`Edit ${item.rma_number}`}
                                  className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDelete(item)}
                                  title={isOwner ? 'Delete return record' : 'Cancel return request'}
                                  aria-label={`Delete ${item.rma_number}`}
                                  className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
