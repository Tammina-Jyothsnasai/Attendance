import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Users } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, Button, Badge, Modal, Input, Select, PageHeader, LoadingState, EmptyState,
} from '../../components/ui';

export default function AdminBatches() {
  const toast = useToast();
  const [batches, setBatches] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ batchName: '', courseName: '', startDate: '', endDate: '', trainerId: '', batchStatus: 'ACTIVE' });
  const [saving, setSaving] = useState(false);
  const [rosterModal, setRosterModal] = useState(null);
  const [roster, setRoster] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, tRes] = await Promise.all([api.get('/admin/batches'), api.get('/admin/trainers')]);
      setBatches(bRes.data);
      setTrainers(tRes.data);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ batchName: '', courseName: '', startDate: '2026-11-01', endDate: '2027-04-30', trainerId: trainers[0]?.trainerId || '', batchStatus: 'ACTIVE' });
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      batchName: b.batchName,
      courseName: b.courseName,
      startDate: b.startDate,
      endDate: b.endDate,
      trainerId: b.primaryTrainerId || '',
      batchStatus: b.batchStatus,
    });
    setModalOpen(true);
  };

  const saveBatch = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/batches/${editing.batchId}`, form);
        toast.success('Batch updated successfully.');
      } else {
        await api.post('/admin/batches', form);
        toast.success('Batch created successfully.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const viewLearners = async (b) => {
    setRosterModal(b);
    try {
      const res = await api.get(`/admin/batches/${b.batchId}/learners`);
      setRoster(res.data || []);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Batch Management"
        subtitle="Create cohorts, assign trainers, and inspect batch learner rosters"
        actions={<Button onClick={openCreate}><Plus className="w-4 h-4" /> New Batch</Button>}
      />

      {batches.length === 0 ? (
        <EmptyState title="No batches configured" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batches.map((b) => (
            <Card key={b.batchId} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-mono text-slate-500">{b.batchId}</span>
                    <h3 className="text-base font-semibold text-slate-900 mt-0.5">{b.batchName}</h3>
                    <p className="text-xs text-slate-500">{b.courseName}</p>
                  </div>
                  <Badge tone={b.batchStatus === 'ACTIVE' ? 'green' : b.batchStatus === 'COMPLETED' ? 'blue' : 'slate'}>
                    {b.batchStatus}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-400">Trainer</p>
                    <p className="font-medium text-slate-800 mt-0.5 truncate">{b.primaryTrainerName}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Active Learners</p>
                    <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">{b.learnerCount}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Attendance</p>
                    <p className={`font-semibold mt-0.5 tabular-nums ${b.attendancePercentage >= 75 ? 'text-teal-700' : 'text-rose-600'}`}>
                      {b.attendancePercentage}%
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-3">{b.startDate} → {b.endDate}</p>
              </div>

              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => viewLearners(b)}>
                  <Users className="w-3.5 h-3.5" /> View Learners
                </Button>
                <Button variant="ghost" size="sm" onClick={() => openEdit(b)}>
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Batch (${editing.batchId})` : 'Create New Batch'}>
        <form onSubmit={saveBatch} className="space-y-4">
          <Input label="Batch Name" required value={form.batchName} onChange={(e) => setForm({ ...form, batchName: e.target.value })} placeholder="e.g., AI Academy Batch-2" />
          <Input label="Course Name" required value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} placeholder="e.g., Generative AI" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start Date" type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <Input label="End Date" type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
          <Select label="Assigned Primary Trainer" value={form.trainerId} onChange={(e) => setForm({ ...form, trainerId: e.target.value })}>
            <option value="">Unassigned</option>
            {trainers.map((t) => <option key={t.trainerId} value={t.trainerId}>{t.trainerId} — {t.fullName}</option>)}
          </Select>
          <Select label="Batch Status" value={form.batchStatus} onChange={(e) => setForm({ ...form, batchStatus: e.target.value })}>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Create Batch'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!rosterModal} onClose={() => setRosterModal(null)} title={`${rosterModal?.batchName} — Learners`} size="lg">
        {roster.length === 0 ? <EmptyState title="No learners enrolled in this batch" /> : (
          <div className="divide-y divide-slate-100">
            {roster.map((l) => (
              <div key={l.learnerId} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{l.fullName}</p>
                  <p className="text-slate-500">{l.learnerId} · {l.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold tabular-nums">{l.attendancePercentage}%</span>
                  <Badge tone={l.accountStatus === 'ACTIVE' ? 'green' : 'slate'}>{l.accountStatus}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
