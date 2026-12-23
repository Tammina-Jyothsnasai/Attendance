import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Ban, Clock, CheckCircle2, XCircle, Send } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, CardHeader, KpiCard, Button, LeaveStatusBadge, Modal,
  ConfirmModal, Input, Select, PageHeader, LoadingState, EmptyState,
} from '../../components/ui';

export default function TrainerMyLeaves() {
  const toast = useToast();
  const [summary, setSummary] = useState({ pending: 0, approved: 0, rejected: 0, cancelled: 0, total: 0 });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [leaveType, setLeaveType] = useState('FULL_DAY');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/trainer/my-leaves');
      setSummary(res.data.summary || { pending: 0, approved: 0, rejected: 0, cancelled: 0, total: 0 });
      setItems(res.data.items || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fromDate || !toDate) {
      toast.error('Please select both dates.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/trainer/my-leaves', {
        leaveType,
        fromDate,
        toDate: leaveType === 'HALF_DAY' ? fromDate : toDate,
        reason: reason.trim(),
      });
      toast.success('Trainer leave request submitted for admin approval.');
      setModalOpen(false);
      setFromDate('');
      setToDate('');
      setReason('');
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.put(`/trainer/my-leaves/${cancelTarget.trainerLeaveId}/cancel`);
      toast.success('Leave request cancelled.');
      setCancelTarget(null);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="My Leave"
        subtitle="Apply for personal leave and track administrator approval status"
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Apply for Leave
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
        <KpiCard title="Pending" value={summary.pending} icon={Clock} accent="amber" />
        <KpiCard title="Approved" value={summary.approved} icon={CheckCircle2} accent="green" />
        <KpiCard title="Rejected" value={summary.rejected} icon={XCircle} accent="red" />
      </div>

      <Card>
        <CardHeader title="Leave History" subtitle={`${items.length} request(s)`} />
        {items.length === 0 ? (
          <EmptyState
            title="No trainer leave requests yet"
            description="Submit a full-day or half-day leave request whenever you need time off."
            action={<Button size="sm" onClick={() => setModalOpen(true)}>Apply for Leave</Button>}
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((lv) => (
              <div key={lv.trainerLeaveId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">{lv.trainerLeaveId}</span>
                    <span className="text-sm font-semibold text-slate-900 tabular-nums">
                      {lv.fromDate}{lv.toDate !== lv.fromDate ? ` → ${lv.toDate}` : ''}
                    </span>
                    <LeaveStatusBadge status={lv.leaveStatus} />
                  </div>
                  <p className="text-xs text-slate-700">{lv.leaveTypeLabel} · {lv.reason}</p>
                  <p className="text-[11px] text-slate-500">
                    Submitted: {lv.submissionDate} · Remarks: <span className="italic">{lv.reviewerRemarks || '—'}</span>
                    {lv.reviewerName && ` (by ${lv.reviewerName})`}
                  </p>
                </div>
                {lv.leaveStatus === 'PENDING' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setCancelTarget(lv)}
                    className="text-rose-600 border-rose-200 hover:bg-rose-50 shrink-0"
                  >
                    <Ban className="w-3.5 h-3.5" /> Cancel
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Apply for Trainer Leave">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Leave Type"
            value={leaveType}
            onChange={(e) => {
              setLeaveType(e.target.value);
              if (e.target.value === 'HALF_DAY' && fromDate) setToDate(fromDate);
            }}
          >
            <option value="FULL_DAY">Full Day</option>
            <option value="HALF_DAY">Half Day</option>
          </Select>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="From Date"
              type="date"
              required
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                if (leaveType === 'HALF_DAY' || !toDate) setToDate(e.target.value);
              }}
            />
            <Input
              label="To Date"
              type="date"
              required
              value={toDate}
              disabled={leaveType === 'HALF_DAY'}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly state the reason for your leave..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}><Send className="w-4 h-4" /> Submit Request</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        loading={cancelling}
        danger
        title="Cancel Leave Request?"
        confirmLabel="Yes, Cancel"
        message={`Cancel your pending leave request ${cancelTarget?.trainerLeaveId} for ${cancelTarget?.fromDate}?`}
      />
    </div>
  );
}
