import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, ArrowRightLeft, Search, FileText, History } from 'lucide-react';
import api, { extractError, downloadCsv } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, Button, Badge, RiskBadge, Modal, Input, Select,
  PageHeader, LoadingState, EmptyState, Pagination, AttendanceStatusBadge,
} from '../../components/ui';

export default function AdminLearners() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [learners, setLearners] = useState([]);
  const [batches, setBatches] = useState([]);
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [search, setSearch] = useState(params.get('search') || '');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', mobileNumber: '', batchId: '', password: 'Learner@Calibo2026' });
  const [saving, setSaving] = useState(false);

  const [transferTarget, setTransferTarget] = useState(null);
  const [newBatchId, setNewBatchId] = useState('');
  const [transferNotes, setTransferNotes] = useState('');

  const [reportModal, setReportModal] = useState(null);
  const [historyModal, setHistoryModal] = useState(null);
  const [batchHistory, setBatchHistory] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [lRes, bRes] = await Promise.all([
        api.get('/admin/learners', { params: { batchId: batchFilter, search } }),
        api.get('/admin/batches'),
      ]);
      setLearners(lRes.data);
      setBatches(bRes.data);
      setPage(1);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [batchFilter, search, toast]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/learners', form);
      toast.success('Learner registered successfully.');
      setCreateOpen(false);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/admin/learners/${transferTarget.learnerId}/transfer`, {
        batchId: newBatchId,
        notes: transferNotes || 'Admin batch transfer',
      });
      toast.success('Learner transferred. Historical assignment preserved.');
      setTransferTarget(null);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (l) => {
    const next = l.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.put(`/admin/learners/${l.learnerId}`, { accountStatus: next });
      toast.success(`${l.fullName} marked ${next}.`);
      load();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const openReport = async (l) => {
    try {
      const res = await api.get(`/admin/reports/learner/${l.learnerId}`);
      setReportModal(res.data);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const openHistory = async (l) => {
    try {
      const res = await api.get(`/admin/learners/${l.learnerId}/batch-history`);
      setBatchHistory(res.data);
      setHistoryModal(l);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const pageSize = 12;
  const pageItems = learners.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Learner Management"
        subtitle="Register learners, transfer cohorts with preserved history, and review attendance risk"
        actions={<Button onClick={() => { setForm({ fullName: '', email: '', mobileNumber: '', batchId: batches[0]?.batchId || '', password: 'Learner@Calibo2026' }); setCreateOpen(true); }}><Plus className="w-4 h-4" /> Register Learner</Button>}
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Search Learners</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ID, name, or email..."
                className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>
          <Select label="Batch" value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)}>
            <option value="ALL">All Batches</option>
            {batches.map((b) => <option key={b.batchId} value={b.batchId}>{b.batchId} — {b.batchName}</option>)}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? <LoadingState /> : learners.length === 0 ? <EmptyState title="No learners found" /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Learner</th>
                    <th className="px-4 py-3 text-left font-medium">Batch / Course</th>
                    <th className="px-4 py-3 text-right font-medium">Attendance</th>
                    <th className="px-4 py-3 text-left font-medium">Risk</th>
                    <th className="px-4 py-3 text-left font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageItems.map((l) => (
                    <tr key={l.learnerId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{l.fullName}</p>
                        <p className="text-xs text-slate-500">{l.learnerId} · {l.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-slate-800">{l.batchName}</p>
                        <p className="text-[11px] text-slate-500">{l.courseName}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p className="font-semibold text-slate-900">{l.attendancePercentage}%</p>
                        <p className="text-[11px] text-slate-500">{l.presentDays + l.lateDays}/{l.countableDays} days</p>
                      </td>
                      <td className="px-4 py-3"><RiskBadge category={l.riskCategory} /></td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleStatus(l)} title="Toggle Active/Inactive">
                          <Badge tone={l.accountStatus === 'ACTIVE' ? 'green' : 'slate'}>{l.accountStatus}</Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openReport(l)} title="View Report"><FileText className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => { setTransferTarget(l); setNewBatchId(l.batchId || ''); setTransferNotes(''); }} title="Transfer Batch"><ArrowRightLeft className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => openHistory(l)} title="Batch History"><History className="w-3.5 h-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalItems={learners.length} pageSize={pageSize} onPageChange={setPage} />
          </>
        )}
      </Card>

      {/* Register Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Register New Learner">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Mobile Number" value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} />
          <Select label="Assign Batch" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
            {batches.map((b) => <option key={b.batchId} value={b.batchId}>{b.batchId} — {b.batchName}</option>)}
          </Select>
          <Input label="Initial Password" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Register Learner</Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Modal */}
      <Modal open={!!transferTarget} onClose={() => setTransferTarget(null)} title={`Transfer Batch — ${transferTarget?.fullName}`}>
        <form onSubmit={handleTransfer} className="space-y-4">
          <p className="text-xs text-slate-600">Current batch: <strong>{transferTarget?.batchName}</strong>. Historical assignment records will be preserved.</p>
          <Select label="New Batch" required value={newBatchId} onChange={(e) => setNewBatchId(e.target.value)}>
            {batches.map((b) => <option key={b.batchId} value={b.batchId}>{b.batchId} — {b.batchName}</option>)}
          </Select>
          <Input label="Transfer Notes" value={transferNotes} onChange={(e) => setTransferNotes(e.target.value)} placeholder="Reason for transfer" />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setTransferTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Confirm Transfer</Button>
          </div>
        </form>
      </Modal>

      {/* Batch History Modal */}
      <Modal open={!!historyModal} onClose={() => setHistoryModal(null)} title={`Batch History — ${historyModal?.fullName}`}>
        <div className="divide-y divide-slate-100">
          {batchHistory.map((h, i) => (
            <div key={i} className="py-3 flex justify-between items-center text-xs">
              <div>
                <p className="font-semibold text-slate-900">{h.batchName} ({h.batchId})</p>
                <p className="text-slate-500">{h.assignedDate} → {h.endDate || 'Present'} · {h.notes}</p>
              </div>
              <Badge tone={h.active ? 'green' : 'slate'}>{h.active ? 'Active' : 'Previous'}</Badge>
            </div>
          ))}
        </div>
      </Modal>

      {/* Individual Report Modal */}
      <Modal open={!!reportModal} onClose={() => setReportModal(null)} title={`Learner Report — ${reportModal?.learnerName}`} subtitle={`${reportModal?.learnerId} · ${reportModal?.batchName}`} size="lg">
        {reportModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200"><p className="text-slate-500">Attendance</p><p className="text-lg font-bold text-slate-900 mt-0.5">{reportModal.summary.attendancePercentage}%</p></div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200"><p className="text-slate-500">Attended</p><p className="text-lg font-bold text-teal-700 mt-0.5">{reportModal.summary.attendedDays}/{reportModal.summary.countableDays}</p></div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200"><p className="text-slate-500">Absent</p><p className="text-lg font-bold text-rose-600 mt-0.5">{reportModal.summary.absentDays}</p></div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200"><p className="text-slate-500">Approved Leave</p><p className="text-lg font-bold text-blue-600 mt-0.5">{reportModal.summary.approvedLeaveDays}</p></div>
            </div>
            <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200 text-xs text-slate-700">
              <p className="font-semibold text-slate-900 mb-1">Attendance Insight ({reportModal.riskAssessment.riskCategory})</p>
              <p>{reportModal.riskAssessment.message}</p>
            </div>
            <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
              {reportModal.attendanceHistory.map((h) => (
                <div key={h.attendanceId} className="px-3 py-2 flex items-center justify-between text-xs">
                  <span className="tabular-nums font-medium text-slate-700">{h.attendanceDate}</span>
                  <AttendanceStatusBadge status={h.status} />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button size="sm" variant="secondary" onClick={() => downloadCsv(`/admin/reports/learner/${reportModal.learnerId}/export`, `learner-${reportModal.learnerId}.csv`)}>
                Export CSV
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
