import {CheckCircle2, Menu, Plus, X} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {BladeExportView} from './components/BladeExportView';
import {DeleteConfirmModal} from './components/DeleteConfirmModal';
import {LoginPage} from './components/LoginPage';
import {ReturnDetailDrawer} from './components/ReturnDetailDrawer';
import {ReturnForm} from './components/ReturnForm';
import {ReturnTable, type SortField, type SummaryMetrics} from './components/ReturnTable';
import {Sidebar, type PortalView} from './components/Sidebar';
import {ValidationGuideView} from './components/ValidationGuideView';
import type {AuthStatusResponse, AuthUser} from './types/auth';
import type {
  OrderReturn,
  OrderReturnInput,
  ReturnStatus,
  ValidationErrors,
} from './types/orderReturn';

const DEFAULT_SUMMARY: SummaryMetrics = {
  total: 0,
  pending: 0,
  activeReview: 0,
  refundedCount: 0,
  rejectedCount: 0,
  totalRefundValue: 0,
};

export default function App() {
  // Auth session held strictly in React state (in memory)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState<boolean>(true);

  const [activeView, setActiveView] = useState<PortalView>('records');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [records, setRecords] = useState<OrderReturn[]>([]);
  const [summary, setSummary] = useState<SummaryMetrics>(DEFAULT_SUMMARY);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [reasonFilter, setReasonFilter] = useState('All');
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const [selectedRecord, setSelectedRecord] = useState<OrderReturn | null>(null);
  const [editingRecord, setEditingRecord] = useState<OrderReturn | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<OrderReturn | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [flashMessage, setFlashMessage] = useState<string | null>(null);

  const showFlash = useCallback((msg: string) => {
    setFlashMessage(msg);
  }, []);

  useEffect(() => {
    if (!flashMessage) return;
    const timer = setTimeout(() => setFlashMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [flashMessage]);

  const fetchAuthStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = (await res.json()) as AuthStatusResponse;
        setAuthStatus(data);
      }
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setCurrentUser(null);
    setRecords([]);
    setSummary(DEFAULT_SUMMARY);
    setSelectedRecord(null);
    setEditingRecord(null);
    setDeletingRecord(null);
    setActiveView('records');
    setSearch('');
    setStatusFilter('All');
    setReasonFilter('All');
    setFlashMessage(null);
  }, []);

  const handleAuthenticated = useCallback(
    (token: string, user: AuthUser, message?: string) => {
      setAuthToken(token);
      setCurrentUser(user);
      setActiveView('records');
      if (message) {
        setFlashMessage(message);
      }
    },
    []
  );

  const fetchRecords = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        search,
        status: statusFilter,
        reason: reasonFilter,
        sort: sortField,
        dir: sortDir,
      });
      const res = await fetch(`/api/returns?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) {
        throw new Error('Unable to fetch order return records.');
      }
      const payload = await res.json();
      setRecords(payload.data ?? []);
      setSummary(payload.summary ?? DEFAULT_SUMMARY);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to fetch order return records.'
      );
    } finally {
      setLoading(false);
    }
  }, [authToken, search, statusFilter, reasonFilter, sortField, sortDir, handleLogout]);

  useEffect(() => {
    if (authToken) {
      fetchRecords();
    }
  }, [authToken, fetchRecords]);

  if (!authToken || !currentUser) {
    return (
      <LoginPage
        authStatus={authStatus}
        statusLoading={statusLoading}
        onAuthenticated={handleAuthenticated}
        onRefreshStatus={fetchAuthStatus}
      />
    );
  }

  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'customer_name' || field === 'status' ? 'asc' : 'desc');
    }
  };

  const handleCreateSubmit = async (
    payload: OrderReturnInput
  ): Promise<{ok: boolean; errors?: ValidationErrors; message?: string}> => {
    try {
      const res = await fetch('/api/returns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        handleLogout();
        return {ok: false, message: 'Session expired.'};
      }
      const data = await res.json();

      if (res.status === 422) {
        return {ok: false, errors: data.errors, message: data.message};
      }
      if (!res.ok) {
        return {ok: false, message: data.message || 'Create request failed.'};
      }

      await fetchRecords();
      setActiveView('records');
      showFlash(data.message || 'Order return created successfully.');
      return {ok: true};
    } catch {
      return {ok: false, message: 'Network error while saving order return.'};
    }
  };

  const handleEditSubmit = async (
    payload: OrderReturnInput
  ): Promise<{ok: boolean; errors?: ValidationErrors; message?: string}> => {
    if (!editingRecord) return {ok: false, message: 'No record selected for editing.'};

    try {
      const res = await fetch(`/api/returns/${editingRecord.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        handleLogout();
        return {ok: false, message: 'Session expired.'};
      }
      const data = await res.json();

      if (res.status === 422) {
        return {ok: false, errors: data.errors, message: data.message};
      }
      if (!res.ok) {
        return {ok: false, message: data.message || 'Update request failed.'};
      }

      await fetchRecords();
      if (selectedRecord?.id === editingRecord.id) {
        setSelectedRecord(data.data);
      }
      setEditingRecord(null);
      setActiveView('records');
      showFlash(data.message || 'Order return updated successfully.');
      return {ok: true};
    } catch {
      return {ok: false, message: 'Network error while updating order return.'};
    }
  };

  const handleQuickStatus = async (
    id: number,
    status: ReturnStatus,
    notes?: string
  ): Promise<{ok: boolean; error?: string}> => {
    try {
      const res = await fetch(`/api/returns/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({status, notes}),
      });
      if (res.status === 401) {
        handleLogout();
        return {ok: false, error: 'Session expired.'};
      }
      const data = await res.json();

      if (!res.ok) {
        const firstError =
          data.errors?.notes?.[0] ||
          data.errors?.status?.[0] ||
          data.message ||
          'Unable to update status.';
        return {ok: false, error: firstError};
      }

      setSelectedRecord(data.data);
      await fetchRecords();
      showFlash(data.message || 'Return status updated.');
      return {ok: true};
    } catch {
      return {ok: false, error: 'Network error while updating status.'};
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    setDeletingBusy(true);
    try {
      const res = await fetch(`/api/returns/${deletingRecord.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      const data = await res.json();
      if (res.ok) {
        if (selectedRecord?.id === deletingRecord.id) {
          setSelectedRecord(null);
        }
        if (editingRecord?.id === deletingRecord.id) {
          setEditingRecord(null);
          setActiveView('records');
        }
        setDeletingRecord(null);
        await fetchRecords();
        showFlash(data.message || 'Order return deleted.');
      }
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleRestoreSample = async () => {
    try {
      const res = await fetch('/api/returns/reset', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      const data = await res.json();
      if (res.ok) {
        await fetchRecords();
        showFlash(data.message || 'Sample records restored.');
      }
    } catch {
      // Ignore transient error
    }
  };

  const isOwner = currentUser.role === 'owner';

  const breadcrumbLabel: Record<PortalView, string> = {
    records: isOwner ? 'Return Records' : 'My Returns',
    create: 'Submit Return',
    edit: editingRecord ? `Edit ${editingRecord.rma_number}` : 'Edit Return',
    validation: 'Validation Rules',
    blade: 'Export & Blade Code',
  };

  const handleNavigate = (view: PortalView) => {
    if (view === 'blade' && !isOwner) return;
    if (view !== 'edit') {
      setEditingRecord(null);
    }
    setActiveView(view);
  };

  const startCreate = () => {
    setSelectedRecord(null);
    setEditingRecord(null);
    setActiveView('create');
  };

  const startEdit = (record: OrderReturn) => {
    setSelectedRecord(null);
    setEditingRecord(record);
    setActiveView('edit');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        user={currentUser}
        activeView={activeView}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        totalRecords={summary.total}
        pendingCount={summary.pending}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary CTA on right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => handleNavigate('records')}
                className="font-display font-semibold text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                ORDER RETURN
              </button>
              <span className="text-slate-400" aria-hidden="true">
                /
              </span>
              <span className="text-slate-600 truncate">
                {breadcrumbLabel[activeView]}
              </span>
            </nav>
          </div>

          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Return</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {flashMessage && (
            <div
              role="status"
              className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{flashMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setFlashMessage(null)}
                aria-label="Dismiss notification"
                className="p-1 text-emerald-700 hover:text-emerald-950 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeView === 'records' && (
            <ReturnTable
              userRole={currentUser.role}
              records={records}
              summary={summary}
              loading={loading}
              error={loadError}
              search={search}
              statusFilter={statusFilter}
              reasonFilter={reasonFilter}
              sortField={sortField}
              sortDir={sortDir}
              onSearchChange={setSearch}
              onStatusFilterChange={setStatusFilter}
              onReasonFilterChange={setReasonFilter}
              onSortChange={handleSortChange}
              onCreateNew={startCreate}
              onView={(record) => setSelectedRecord(record)}
              onEdit={startEdit}
              onDelete={(record) => setDeletingRecord(record)}
              onRetry={fetchRecords}
              onRestoreSample={handleRestoreSample}
            />
          )}

          {activeView === 'create' && (
            <ReturnForm
              mode="create"
              currentUser={currentUser}
              onSubmit={handleCreateSubmit}
              onCancel={() => handleNavigate('records')}
            />
          )}

          {activeView === 'edit' && editingRecord && (
            <ReturnForm
              mode="edit"
              currentUser={currentUser}
              initialRecord={editingRecord}
              onSubmit={handleEditSubmit}
              onCancel={() => handleNavigate('records')}
            />
          )}

          {activeView === 'validation' && (
            <ValidationGuideView onTryForm={startCreate} />
          )}

          {activeView === 'blade' && isOwner && <BladeExportView authToken={authToken} />}
        </main>
      </div>

      <ReturnDetailDrawer
        userRole={currentUser.role}
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onEdit={startEdit}
        onDelete={(record) => setDeletingRecord(record)}
        onQuickStatus={handleQuickStatus}
      />

      <DeleteConfirmModal
        record={deletingRecord}
        deleting={deletingBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingRecord(null)}
      />
    </div>
  );
}
