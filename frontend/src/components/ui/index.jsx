import React from 'react';
import { X, Loader2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import AnimatedBackground from './AnimatedBackground';

export function Card({ children, className = '' }) {
  return (
    <div className={`bg-white/95 backdrop-blur-[2px] rounded-xl border border-[#CBD9EE] shadow-[0_6px_22px_-10px_rgba(15,35,105,0.16)] ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-100">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Button({ children, variant = 'primary', size = 'md', loading = false, className = '', ...props }) {
  const variants = {
    primary: 'bg-[#172F87] hover:bg-[#0F2167] text-white border-transparent shadow-sm',
    teal: 'bg-[#14B8C4] hover:bg-[#0EA5B7] text-[#0B1B52] font-semibold border-transparent shadow-sm',
    secondary: 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white border-transparent shadow-sm',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-600 border-transparent',
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'slate', className = '' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    teal: 'bg-teal-50 text-teal-700 border-teal-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    yellow: 'bg-amber-50 text-amber-700 border-amber-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    red: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${tones[tone] || tones.slate} ${className}`}>
      {children}
    </span>
  );
}

export function AttendanceStatusBadge({ status }) {
  const norm = String(status || '').toUpperCase().replace(' ', '_');
  const map = {
    PRESENT: { label: 'Present', tone: 'green' },
    ABSENT: { label: 'Absent', tone: 'red' },
    LATE: { label: 'Late', tone: 'yellow' },
    ON_LEAVE: { label: 'On Leave', tone: 'blue' },
    PENDING: { label: 'Pending', tone: 'orange' },
    HOLIDAY: { label: 'Holiday', tone: 'slate' },
  };
  const cfg = map[norm] || { label: status || 'Unknown', tone: 'slate' };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function LeaveStatusBadge({ status }) {
  const norm = String(status || '').toUpperCase();
  const map = {
    PENDING: { label: 'Pending', tone: 'yellow' },
    APPROVED: { label: 'Approved', tone: 'green' },
    REJECTED: { label: 'Rejected', tone: 'red' },
    CANCELLED: { label: 'Cancelled', tone: 'slate' },
  };
  const cfg = map[norm] || { label: status, tone: 'slate' };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function RiskBadge({ category }) {
  const map = {
    Safe: 'green',
    'Approaching Risk': 'yellow',
    'At Risk': 'orange',
    Critical: 'red',
  };
  return <Badge tone={map[category] || 'slate'}>{category}</Badge>;
}

export function KpiCard({ title, value, subtitle, icon: Icon, accent = 'blue' }) {
  const accents = {
    blue: 'bg-blue-50 text-blue-600',
    teal: 'bg-teal-50 text-teal-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <Card className="p-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
        <p className="text-2xl font-semibold text-slate-900 mt-1 tabular-nums">{value}</p>
        {subtitle && <p className="text-[11px] text-slate-500 mt-1 truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${accents[accent] || accents.blue}`}>
          <Icon className="w-4 h-4" />
        </div>
      )}
    </Card>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }) {
  if (!open) return null;
  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]">
      <div className={`bg-white rounded-2xl shadow-xl border border-slate-200 w-full ${sizes[size]} max-h-[90vh] flex flex-col`}>
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = false, loading = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="flex gap-3">
        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${danger ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'}`}>
          <AlertTriangle className="w-4 h-4" />
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function Input({ label, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>}
      <input
        {...props}
        className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 ${
          error ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200 bg-white'
        }`}
      />
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export function Select({ label, children, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>}
      <select
        {...props}
        className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 ${
          error ? 'border-rose-300' : 'border-slate-200'
        }`}
      >
        {children}
      </select>
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

export function LoadingState({ message = 'Loading live data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500">
      <Loader2 className="w-6 h-6 animate-spin text-blue-600 mb-2" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <Card className="p-8 text-center border-rose-200 bg-rose-50/30">
      <AlertTriangle className="w-7 h-7 text-rose-500 mx-auto mb-2" />
      <p className="text-sm font-medium text-slate-900">Could not load data</p>
      <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
          Try again
        </Button>
      )}
    </Card>
  );
}

export function EmptyState({ title = 'No records found', description, action }) {
  return (
    <div className="text-center py-12 px-4">
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {description && <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pagination({ page, totalItems, pageSize, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
      <span>Showing {start}–{end} of {totalItems}</span>
      <div className="flex items-center gap-1">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="px-2 font-medium text-slate-700">{page} / {totalPages}</span>
        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AcademyBanner({ title, meta, actions }) {
  return (
    <div
      className="relative rounded-2xl overflow-hidden text-white px-6 py-5 sm:px-7 sm:py-6 mb-5 shadow-[0_10px_30px_-14px_rgba(0,24,143,0.45)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-calibo-mesh"
      style={{
        background: 'linear-gradient(105deg, #00126B 0%, #00188F 46%, #0B3BB8 78%, #0E7C9B 100%)',
      }}
    >
      <AnimatedBackground variant="banner" />
      <div className="relative z-10 min-w-0">
        {meta && <p className="text-xs text-[#7CEAF2] font-medium mb-1">{meta}</p>}
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">{title}</h1>
      </div>
      <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
        {actions}
        <div className="hidden md:flex items-center gap-2 pl-4 ml-2 border-l border-white/15">
          <div className="w-8 h-8 rounded-full bg-white p-1 flex items-center justify-center">
            <img src="/calibo-logo.png" alt="Calibo" className="w-full h-full object-contain" />
          </div>
          <div className="leading-none">
            <p className="text-sm font-bold text-white">Calibo</p>
            <p className="text-[10px] font-semibold italic text-[#5EEAF4] mt-0.5">AI Academy</p>
          </div>
        </div>
      </div>
    </div>
  );
}
