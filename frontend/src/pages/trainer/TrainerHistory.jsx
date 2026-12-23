import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Edit3, Search, History } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, CardHeader, Button, Select, Input, Modal, AttendanceStatusBadge,
  PageHeader, LoadingState, EmptyState, Pagination, Badge,
} from '../../components/ui';

export default function TrainerHistory() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [batches, setBatches] = useState([]);
  const [batchId, setBatchId] = useState('ALL');
  const [date, setDate] = useState('');
  const [search, setSearch] = useState(params.get('search') || '');
  const [records, setRecords] = useState([]);
  const [audits, setAudits] = useState([]);
  const [tab, setTab] = useState('records');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [editTarget, setEditTarget] = useState(null);
  const [editStatus, setEditStatus] = useState('PRESENT');
  const [editRemarks, setEditRemarks] = useState('');
  const [editReason, setEditReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/trainer/batches').then((res) => setBatches(res.data || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/trainer/attendance/history', { params: { batchId, date, search } });
      setRecords(res.data || []);
      setPage(1);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [batchId, date, search, toast]);

  const loadAudits = useCallback(async () => {
    const bid = batchId !== 'ALL' ? batchId : batches[0]?.batchId;
    if (!bid) return;
    try {
      const res = await api.get('/trainer/attendance/audit-logs', { params: { batchId: bid } });
      setAudits(res.data || []);
    } catch (err) {
      toast.error(extractError(err));
    }
  }, [batchId, batches, toast]);

  useEffect(() => {
    if (tab === 'records') load();
    else loadAudits();
  }, [tab, load, loadAudits]);

  const submitCorrection = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/trainer/attendance/${editTarget.attendanceId}`, {
        status: editStatus,
        remarks: editRemarks,
        reason: editReason.trim(),
      });
      toast.success('Attendance corrected and logged in audit trail.');
      setEditTarget(null);
      load();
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
      <PageHeader title="Attendance History" subtitle="Search records, perform authorized corrections, and inspect batch audit logs" />

      <div className="flex gap-2">
        <button onClick={() => setTab('records')} className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${tab === 'records' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}>
          Attendance Records
        </button>
        <button onClick={() => setTab('audit')} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border ${tab === 'audit' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}>
          <History className="w-3.5 h-3.5" /> Correction Audit Logs
        </button>
      </div>

      {tab === 'records' ? (
        <>
          <Card className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Search Learner</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or Learner ID..." className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm" />
                </div>
              </div>
              <Select label="Batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                <option value="ALL">All Assigned</option>
                {batches.map((b) => <option key={b.batchId} value={b.batchId}>{b.batchId} — {b.batchName}</option>)}
              </Select>
              <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </Card>

          <Card>
            {loading ? <LoadingState /> : records.length === 0 ? <EmptyState title="No matching records" /> : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-3 text-left">Learner</th>
                        <th className="px-4 py-3 text-left">Batch</th>
                        <th className="px-4 py-3 text-left">Date</th>
                        <th className="px-4 py-3 text-left">Status</th>
                        <th className="px-4 py-3 text-left">Remarks</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pageItems.map((r) => (
                        <tr key={r.attendanceId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 text-xs"><p className="font-medium text-slate-900">{r.learnerName}</p><p className="text-slate-500">{r.learnerId}</p></td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">{r.batchId}</td>
                          <td className="px-4 py-2.5 text-xs tabular-nums">{r.attendanceDate}</td>
                          <td className="px-4 py-2.5"><AttendanceStatusBadge status={r.status} /></td>
                          <td className="px-4 py-2.5 text-xs text-slate-500">{r.remarks || '—'}</td>
                          <td className="px-4 py-2.5 text-right">
                            {r.status !== 'ON_LEAVE' ? (
                              <Button variant="ghost" size="sm" onClick={() => { setEditTarget(r); setEditStatus(r.status); setEditRemarks(r.remarks || ''); setEditReason(''); }}>
                                <Edit3 className="w-3.5 h-3.5" /> Correct
                              </Button>
                            ) : (
                              <span className="text-[11px] text-blue-600">Leave-locked</span>
                            )}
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
      ) : (
        <Card>
          <CardHeader title="Audit Logs" subtitle="Every trainer correction is recorded with timestamp and reason" />
          {audits.length === 0 ? <EmptyState title="No audit logs for this batch yet" /> : (
            <div className="divide-y divide-slate-100">
              {audits.map((a) => (
                <div key={a.auditId} className="p-4 flex justify-between items-center text-xs">
                  <div>
                    <div className="flex items-center gap-2"><Badge tone="blue">{a.attendanceId}</Badge><span className="font-semibold">{a.learnerId}</span><span>{a.attendanceDate}</span></div>
                    <p className="text-slate-600 mt-1">{a.previousStatus} → <strong>{a.newStatus}</strong> — {a.changeReason}</p>
                  </div>
                  <div className="text-right text-slate-500"><p>{a.modifiedByName}</p><p>{a.modifiedAt?.replace('T', ' ').slice(0, 16)}</p></div>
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
          </Select>
          <Input label="Remarks" value={editRemarks} onChange={(e) => setEditRemarks(e.target.value)} />
          <Input label="Reason for Correction (required)" required value={editReason} onChange={(e) => setEditReason(e.target.value)} placeholder="Explain why this record is being corrected" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Correction</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
