import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, Lock, Send, AlertCircle } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, CardHeader, Button, Select, Input, Badge, ConfirmModal, LoadingState, EmptyState,
} from '../../components/ui';

export default function AttendanceMarkingPanel({ rolePrefix }) {
  const toast = useToast();
  const [batches, setBatches] = useState([]);
  const [batchId, setBatchId] = useState('');
  const [date, setDate] = useState('2026-11-16');
  const [sheet, setSheet] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    api.get(`${rolePrefix}/batches`)
      .then((res) => {
        setBatches(res.data || []);
        if (res.data?.length > 0) setBatchId(res.data[0].batchId);
      })
      .catch((err) => toast.error(extractError(err)));
  }, [rolePrefix, toast]);

  const loadSheet = useCallback(async () => {
    if (!batchId || !date) return;
    setLoading(true);
    try {
      const res = await api.get(`${rolePrefix}/attendance/sheet`, { params: { batchId, date } });
      setSheet(res.data);
      setEntries(res.data.learners || []);
    } catch (err) {
      toast.error(extractError(err));
      setSheet(null);
    } finally {
      setLoading(false);
    }
  }, [rolePrefix, batchId, date, toast]);

  useEffect(() => {
    if (batchId && date) loadSheet();
  }, [batchId, date, loadSheet]);

  const setStatus = (learnerId, status) => {
    setEntries((prev) =>
      prev.map((e) => (e.learnerId === learnerId && !e.lockedOnLeave ? { ...e, status } : e))
    );
  };

  const setRemarks = (learnerId, remarks) => {
    setEntries((prev) =>
      prev.map((e) => (e.learnerId === learnerId ? { ...e, remarks } : e))
    );
  };

  const markAllPresent = () => {
    setEntries((prev) =>
      prev.map((e) => (e.lockedOnLeave ? e : { ...e, status: 'PRESENT' }))
    );
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        batchId,
        date,
        entries: entries.map((e) => ({
          learnerId: e.learnerId,
          status: e.status,
          remarks: e.remarks || '',
        })),
      };
      const res = await api.post(`${rolePrefix}/attendance/mark`, payload);
      toast.success(res.data.message);
      setConfirmOpen(false);
      loadSheet();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const counts = entries.reduce(
    (acc, e) => {
      acc[e.status] = (acc[e.status] || 0) + 1;
      return acc;
    },
    { PRESENT: 0, LATE: 0, ABSENT: 0, ON_LEAVE: 0, PENDING: 0 }
  );

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <Select label="Select Batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            {batches.map((b) => (
              <option key={b.batchId} value={b.batchId}>
                {b.batchId} — {b.batchName}
              </option>
            ))}
          </Select>
          <Input label="Attendance Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <div className="flex gap-2">
            <Button variant="secondary" onClick={markAllPresent} disabled={!sheet || sheet.holiday || entries.length === 0}>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Mark All Present
            </Button>
            <Button onClick={() => setConfirmOpen(true)} disabled={!sheet || sheet.holiday || entries.length === 0}>
              <Send className="w-4 h-4" /> Submit
            </Button>
          </div>
        </div>
      </Card>

      {sheet?.holiday && (
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 flex items-center gap-3 text-sm text-slate-700">
          <AlertCircle className="w-5 h-5 text-slate-500 shrink-0" />
          <span>{date} is marked as a holiday / non-working day. Attendance marking is disabled.</span>
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading batch roster..." />
      ) : !sheet ? (
        <EmptyState title="Select a batch and date" />
      ) : (
        <Card>
          <CardHeader
            title={`${sheet.batchName} — ${sheet.date}`}
            subtitle={`${entries.length} active learner(s) · ${sheet.alreadySubmitted ? 'Already submitted (re-submit updates are audited)' : 'Not yet submitted'}`}
            action={
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="green">P: {counts.PRESENT}</Badge>
                <Badge tone="yellow">L: {counts.LATE}</Badge>
                <Badge tone="red">A: {counts.ABSENT}</Badge>
                <Badge tone="blue">Leave: {counts.ON_LEAVE}</Badge>
              </div>
            }
          />
          {entries.length === 0 ? (
            <EmptyState title="No active learners in this batch" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Learner</th>
                    <th className="px-4 py-3 text-left font-medium">Status</th>
                    <th className="px-4 py-3 text-left font-medium">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entries.map((row) => (
                    <tr key={row.learnerId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{row.fullName}</p>
                        <p className="text-xs text-slate-500">{row.learnerId} · {row.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        {row.lockedOnLeave ? (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium">
                            <Lock className="w-3.5 h-3.5" />
                            On Leave ({row.leaveApplicationId})
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { val: 'PRESENT', label: 'Present', cls: 'bg-emerald-600 text-white border-emerald-600' },
                              { val: 'ABSENT', label: 'Absent', cls: 'bg-rose-600 text-white border-rose-600' },
                              { val: 'LATE', label: 'Late', cls: 'bg-amber-500 text-white border-amber-500' },
                            ].map((opt) => (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() => setStatus(row.learnerId, opt.val)}
                                className={`px-3 py-1 rounded-lg border text-xs font-medium transition-colors ${
                                  row.status === opt.val
                                    ? opt.cls
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                            {row.hasPendingLeave && (
                              <Badge tone="orange">Pending leave ({row.leaveApplicationId})</Badge>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 min-w-[200px]">
                        <input
                          value={row.remarks || ''}
                          onChange={(e) => setRemarks(row.learnerId, e.target.value)}
                          placeholder="Optional remarks..."
                          disabled={row.lockedOnLeave}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleSubmit}
        loading={submitting}
        title="Confirm Attendance Submission"
        confirmLabel="Submit Attendance"
        message={`Save attendance for ${sheet?.batchName} on ${date}? Present: ${counts.PRESENT}, Late: ${counts.LATE}, Absent: ${counts.ABSENT}, Approved Leave: ${counts.ON_LEAVE}.`}
      />
    </div>
  );
}
