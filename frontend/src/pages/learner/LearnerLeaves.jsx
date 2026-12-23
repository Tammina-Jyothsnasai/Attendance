import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Ban } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Card, Button, LeaveStatusBadge, ConfirmModal, PageHeader, LoadingState, EmptyState } from '../../components/ui';

export default function LearnerLeaves() {
  const toast = useToast();
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/learner/leaves');
      setLeaves(res.data || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.put(`/learner/leaves/${cancelTarget.leaveApplicationId}/cancel`);
      toast.success('Pending leave request cancelled.');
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
        title="My Leave Requests"
        subtitle="Track approval status and reviewer remarks — pending requests can be cancelled"
        actions={<Link to="/learner/apply-leave"><Button><FilePlus2 className="w-4 h-4" /> Apply for Leave</Button></Link>}
      />

      <Card>
        {leaves.length === 0 ? (
          <EmptyState title="No leave requests yet" action={<Link to="/learner/apply-leave"><Button size="sm">Apply for Leave</Button></Link>} />
        ) : (
          <div className="divide-y divide-slate-100">
            {leaves.map((lv) => (
              <div key={lv.leaveApplicationId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">{lv.leaveApplicationId}</span>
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
                  <Button variant="secondary" size="sm" onClick={() => setCancelTarget(lv)} className="text-rose-600 border-rose-200 hover:bg-rose-50 shrink-0">
                    <Ban className="w-3.5 h-3.5" /> Cancel
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmModal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        loading={cancelling}
        danger
        title="Cancel Leave Request?"
        confirmLabel="Yes, Cancel Request"
        message={`Are you sure you want to cancel your pending leave application ${cancelTarget?.leaveApplicationId} for ${cancelTarget?.fromDate}?`}
      />
    </div>
  );
}
