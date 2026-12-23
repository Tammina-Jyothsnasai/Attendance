import React, { useState, useEffect, useCallback } from 'react';
import { Edit3, History, ClipboardCheck, List } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, CardHeader, Button, Select, Input, Modal, AttendanceStatusBadge,
  PageHeader, LoadingState, EmptyState, Pagination, Badge,
} from '../../components/ui';
import AttendanceMarkingPanel from '../../components/attendance/AttendanceMarkingPanel';

export default function AdminAttendance() {
  const toast = useToast();
  const [tab, setTab] = useState('records');
  const [batches, setBatches] = useState([]);
  const [records, setRecords] = useState([]);
  const [audits, setAudits] = useState([]);
  const [batchId, setBatchId] = useState('ALL');
  const [date, setDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editStatus, setEditStatus] = useState('PRESENT');
  const [editRemarks, setEditRemarks] = useState('');
  const [editReason, setEditReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/batches').then((res) => setBatches(res.data || [])).catch(() => {});
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (batchId !== 'ALL') params.batchId = batchId;
      if (date) params.date = date;
      if (statusFilter !== 'ALL') params.status = statusFilter;
      const res = await api.get('/admin/attendance', { params });
      setRecords(res.data || []);
      setPage(1);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [batchId, date, statusFilter, toast]);

  const loadAudits = useCallback(async () => {
    try {
      const params = batchId !== 'ALL' ? { batchId } : {};
      const res = await api.get('/admin/attendance/audit-logs', { params });
      setAudits(res.data || []);
    } catch (err) {
      toast.error(extractError(err));
    }
  }, [batchId, toast]);

  useEffect(() => {
    if (tab === 'records') loadRecords();
    if (tab === 'audit') loadAudits();
  }, [tab, loadRecords, loadAudits]);

  const openEdit = (rec) => {
    setEditTarget(rec);
    setEditStatus(rec.status);
    setEditRemarks(rec.remarks || '');
    setEditReason('');
  };

  const submitCorrection = async (e) => {
    e.preventDefault();
    if (!editReason.trim()) {
      toast.error('Please enter a reason for the audit log.');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/admin/attendance/${editTarget.attendanceId}`, {
        status: editStatus,
        remarks: editRemarks,
        reason: editReason.trim(),
      });
      toast.success('Attendance corrected and recorded in audit log.');
      setEditTarget(null);
      loadRecords();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const pageSize = 15;
  const pageItems = records.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      <PageHeader title="Attendance Management" subtitle="View academy-wide records, mark attendance, and perform audited corrections" />

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'records', label: 'Attendance Records', icon: List },
          { key: 'mark', label: 'Mark Attendance', icon: ClipboardCheck },
          { key: 'audit', label: 'Audit Logs', icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                tab === t.key ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'mark' && <AttendanceMarkingPanel rolePrefix="/admin" />}

      {tab === 'records' && (
        <>
          <Card className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <Select label="Batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                <option value="ALL">All Batches</option>
                {batches.map((b) => <option key={b.batchId} value={b.batchId}>{b.batchId} — {b.batchName}</option>)}
              </Select>
              <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <Select label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="PRESENT">Present</option>
                <option value="ABSENT">Absent</option>
                <option value="LATE">Late</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="PENDING">Pending</option>
              </Select>
              <Button variant="secondary" onClick={() => { setBatchId('ALL'); setDate(''); setStatusFilter('ALL'); }}>
                Clear Filters
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Attendance Records" subtitle={`${records.length} record(s) found`} />
            {loading ? <LoadingState /> : records.length === 0 ? <EmptyState title="No attendance records match your filters" /> : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium">ID</th>
                        <th className="px-4 py-3 text-left font-medium">Learner</th>
                        <th className="px-4 py-3 text-left font-medium">Batch</th>
                        <th className="px-4 py-3 text-left font-medium">Date</th>
                        <th className="px-4 py-3 text-left font-medium">Status</th>
                        <th className="px-4 py-3 text-left font-medium">Remarks</th>
                        <th className="px-4 py-3 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pageItems.map((r) => (
                        <tr key={r.attendanceId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 text-xs font-mono text-slate-500">{r.attendanceId}</td>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-slate-900 text-xs">{r.learnerName}</p>
                            <p className="text-[11px] text-slate-500">{r.learnerId}</p>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">{r.batchId}</td>
                          <td className="px-4 py-2.5 text-xs text-slate-700 tabular-nums">{r.attendanceDate}</td>
                          <td className="px-4 py-2.5"><AttendanceStatusBadge status={r.status} /></td>
                          <td className="px-4 py-2.5 text-xs text-slate-500 max-w-[200px] truncate">{r.remarks || '—'}</td>
                          <td className="px-4 py-2.5 text-right">
                            <Button variant="ghost" size="sm" onClick={() => openEdit(r)}>
                              <Edit3 className="w-3.5 h-3.5" /> Correct
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination page={page} totalItems={records.length} pageSize={pageSize} onPageChange={setPage} />
              </>
            )}
          </Card>
        </>
      )}

      {tab === 'audit' && (
        <Card>
          <CardHeader title="Attendance Audit Logs" subtitle="Immutable trail of every status correction and leave update" />
          {audits.length === 0 ? (
            <EmptyState title="No corrections logged yet" description="Any manual attendance correction or leave approval update will appear here." />
          ) : (
            <div className="divide-y divide-slate-100">
              {audits.map((a) => (
                <div key={a.auditId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="blue">{a.attendanceId}</Badge>
                      <span className="text-xs font-semibold text-slate-900">{a.learnerId} · {a.batchId}</span>
                      <span className="text-xs text-slate-500">{a.attendanceDate}</span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1">
                      Changed <span className="font-medium">{a.previousStatus}</span> → <span className="font-semibold text-blue-700">{a.newStatus}</span> — {a.changeReason}
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-500 shrink-0">
                    <p className="font-medium text-slate-700">{a.modifiedByName} ({a.modifiedByRole})</p>
                    <p>{a.modifiedAt?.replace('T', ' ').slice(0, 16)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title={`Correct Attendance (${editTarget?.attendanceId})`} subtitle={`${editTarget?.learnerName} · ${editTarget?.attendanceDate}`}>
        <form onSubmit={submitCorrection} className="space-y-4">
          <Select label="New Status" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="LATE">Late</option>
            <option value="ON_LEAVE">On Leave</option>
          </Select>
          <Input label="Remarks" value={editRemarks} onChange={(e) => setEditRemarks(e.target.value)} placeholder="Optional note" />
          <Input label="Correction Reason (required for audit log)" value={editReason} onChange={(e) => setEditReason(e.target.value)} placeholder="e.g., Verified biometric entry / authorized override" required />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Correction</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
