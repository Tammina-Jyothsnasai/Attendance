import React, { useState, useEffect, useCallback } from 'react';
import { Check, X } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, Button, LeaveStatusBadge, Modal, Input, Select, PageHeader, LoadingState, EmptyState,
} from '../../components/ui';

export default function AdminLeaves({ rolePrefix = '/admin' }) {
  const toast = useToast();
  const isAdmin = rolePrefix === '/admin';
  const [leaveTab, setLeaveTab] = useState('students'); // 'students' | 'trainers'
  const [leaves, setLeaves] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState(null); // { leave, decision, kind }
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = isAdmin && leaveTab === 'trainers'
        ? '/admin/trainer-leaves'
        : `${rolePrefix}/leaves`;
      const res = await api.get(endpoint, { params: { status: statusFilter } });
      setLeaves(res.data || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [rolePrefix, isAdmin, leaveTab, statusFilter, toast]);

  useEffect(() => { load(); }, [load]);

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = reviewModal.kind === 'trainers'
        ? `/admin/trainer-leaves/${reviewModal.leave.trainerLeaveId}/review`
        : `${rolePrefix}/leaves/${reviewModal.leave.leaveApplicationId}/review`;
      await api.put(url, {
        decision: reviewModal.decision,
        remarks: remarks.trim(),
      });
      toast.success(`Leave ${reviewModal.decision.toLowerCase()}. Notifications updated.`);
      setReviewModal(null);
      setRemarks('');
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leave Management"
        subtitle={isAdmin ? 'Review student and trainer leave requests' : 'Review learner leave requests'}
        actions={
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="min-w-[150px]">
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        }
      />

      {isAdmin && (
        <div className="flex gap-2">
          <button
            onClick={() => setLeaveTab('students')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
              leaveTab === 'students' ? 'bg-[#1536A6] text-white border-[#1536A6]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Student Leaves
          </button>
          <button
            onClick={() => setLeaveTab('trainers')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
              leaveTab === 'trainers' ? 'bg-[#1536A6] text-white border-[#1536A6]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Trainer Leaves
          </button>
        </div>
      )}

      <Card>
        {loading ? <LoadingState /> : leaves.length === 0 ? <EmptyState title="No leave applications found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">{leaveTab === 'trainers' ? 'ID & Trainer' : 'ID & Learner'}</th>
                  <th className="px-4 py-3 text-left font-medium">Dates & Type</th>
                  <th className="px-4 py-3 text-left font-medium">Reason</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Reviewer Remarks</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((lv) => {
                  const id = leaveTab === 'trainers' ? lv.trainerLeaveId : lv.leaveApplicationId;
                  const person = leaveTab === 'trainers' ? lv.trainerName : lv.learnerName;
                  const sub = leaveTab === 'trainers' ? `${lv.trainerLeaveId} · ${lv.trainerId}` : `${lv.leaveApplicationId} · ${lv.batchId}`;
                  return (
                    <tr key={id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{person}</p>
                        <p className="text-xs text-slate-500">{sub}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <p className="font-medium tabular-nums">{lv.fromDate}{lv.toDate !== lv.fromDate ? ` → ${lv.toDate}` : ''}</p>
                        <p className="text-slate-500">{lv.leaveTypeLabel} ({lv.daysCount} day{lv.daysCount > 1 ? 's' : ''})</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 max-w-[200px]">
                        <p className="line-clamp-2">{lv.reason}</p>
                        {lv.documentName && <p className="text-blue-600 mt-0.5">📎 {lv.documentName}</p>}
                      </td>
                      <td className="px-4 py-3"><LeaveStatusBadge status={lv.leaveStatus} /></td>
                      <td className="px-4 py-3 text-xs text-slate-500 max-w-[180px]">
                        <p className="line-clamp-2">{lv.reviewerRemarks || '—'}</p>
                        {lv.reviewerName && <p className="text-[10px] text-slate-400 mt-0.5">by {lv.reviewerName}</p>}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {lv.leaveStatus === 'PENDING' ? (
                          <div className="inline-flex gap-1.5">
                            <Button size="sm" variant="teal" onClick={() => { setReviewModal({ leave: lv, decision: 'APPROVED', kind: leaveTab }); setRemarks('Approved.'); }}>
                              <Check className="w-3.5 h-3.5" /> Approve
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => { setReviewModal({ leave: lv, decision: 'REJECTED', kind: leaveTab }); setRemarks(''); }}>
                              <X className="w-3.5 h-3.5" /> Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Closed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={!!reviewModal}
        onClose={() => setReviewModal(null)}
        title={`${reviewModal?.decision === 'APPROVED' ? 'Approve' : 'Reject'} Leave Request`}
        subtitle={
          reviewModal?.kind === 'trainers'
            ? `${reviewModal?.leave?.trainerLeaveId} · ${reviewModal?.leave?.trainerName} (${reviewModal?.leave?.fromDate} to ${reviewModal?.leave?.toDate})`
            : `${reviewModal?.leave?.leaveApplicationId} · ${reviewModal?.leave?.learnerName} (${reviewModal?.leave?.fromDate} to ${reviewModal?.leave?.toDate})`
        }
      >
        <form onSubmit={submitReview} className="space-y-4">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <span className="font-semibold">Reason: </span>{reviewModal?.leave?.reason}
          </div>
          <Input
            label="Reviewer Remarks"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder={reviewModal?.decision === 'APPROVED' ? 'Optional approval note' : 'Please explain why the request was rejected'}
            required={reviewModal?.decision === 'REJECTED'}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setReviewModal(null)}>Cancel</Button>
            <Button type="submit" variant={reviewModal?.decision === 'APPROVED' ? 'teal' : 'danger'} loading={submitting}>
              Confirm {reviewModal?.decision === 'APPROVED' ? 'Approval' : 'Rejection'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
