import {Banknote, CheckCircle2, Clock, SearchCheck, XCircle} from 'lucide-react';
import type {ReturnStatus} from '../types/orderReturn';

interface StatusLabelProps {
  status: ReturnStatus;
  className?: string;
}

const STATUS_STYLE_MAP: Record<
  ReturnStatus,
  {
    textClass: string;
    Icon: typeof Clock;
  }
> = {
  Pending: {
    textClass: 'text-amber-700',
    Icon: Clock,
  },
  Approved: {
    textClass: 'text-blue-700',
    Icon: CheckCircle2,
  },
  Inspecting: {
    textClass: 'text-slate-700',
    Icon: SearchCheck,
  },
  Refunded: {
    textClass: 'text-emerald-700',
    Icon: Banknote,
  },
  Rejected: {
    textClass: 'text-red-700',
    Icon: XCircle,
  },
};

export function StatusLabel({status, className = ''}: StatusLabelProps) {
  const {textClass, Icon} = STATUS_STYLE_MAP[status];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${textClass} ${className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
