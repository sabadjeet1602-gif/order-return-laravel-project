import {Code2, FilePlus2, ListFilter, LogOut, ShieldCheck, X} from 'lucide-react';
import type {AuthUser} from '../types/auth';

export type PortalView = 'records' | 'create' | 'edit' | 'validation' | 'blade';

interface SidebarProps {
  user: AuthUser;
  activeView: PortalView;
  onNavigate: (view: PortalView) => void;
  onLogout: () => void;
  totalRecords: number;
  pendingCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  user,
  activeView,
  onNavigate,
  onLogout,
  totalRecords,
  pendingCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const isOwner = user.role === 'owner';

  const navItems: {
    id: PortalView;
    label: string;
    Icon: typeof ListFilter;
    meta?: string;
    ownerOnly?: boolean;
  }[] = [
    {
      id: 'records',
      label: isOwner ? 'Return Records' : 'My Returns',
      Icon: ListFilter,
      meta: String(totalRecords),
    },
    {
      id: 'create',
      label: 'Submit Return',
      Icon: FilePlus2,
    },
    {
      id: 'validation',
      label: 'Validation Rules',
      Icon: ShieldCheck,
    },
    {
      id: 'blade',
      label: 'Export & Blade Code',
      Icon: Code2,
      ownerOnly: true,
    },
  ];

  const visibleNavItems = navItems.filter((item) => !item.ownerOnly || isOwner);

  const handleSelect = (view: PortalView) => {
    onNavigate(view);
    onCloseMobile();
  };

  const sidebarBody = (
    <div className="flex flex-col justify-between h-full bg-white border-r border-slate-200 w-62 p-5">
      <div>
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={() => handleSelect('records')}
            className="text-left font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            ORDER RETURN
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Portal Navigation" className="space-y-1">
          {visibleNavItems.map(({id, label, Icon, meta}) => {
            const isActive =
              activeView === id || (id === 'records' && activeView === 'edit');
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
                {meta !== undefined && (
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {meta}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-4">
        <div className="pt-5 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700">Queue Snapshot</div>
          <div className="flex items-center justify-between">
            <span>Pending review</span>
            <span className="font-mono tabular-nums text-slate-900 font-medium">
              {pendingCount}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>{isOwner ? 'Total logged' : 'My requests'}</span>
            <span className="font-mono tabular-nums text-slate-900 font-medium">
              {totalRecords}
            </span>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {user.name}
            </div>
            <div className="text-xs text-slate-500 truncate">
              {user.role === 'owner' ? 'Owner Account' : 'Client Account'} · {user.email}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onLogout();
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarBody}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
