import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Link2 } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, Button, Badge, Modal, Input, Select, PageHeader, LoadingState, EmptyState,
} from '../../components/ui';

export default function AdminTrainers() {
  const toast = useToast();
  const [trainers, setTrainers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', mobileNumber: '', specialization: '', password: 'Trainer@Calibo2026' });
  const [assignModal, setAssignModal] = useState(null);
  const [assignBatchId, setAssignBatchId] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, bRes] = await Promise.all([api.get('/admin/trainers'), api.get('/admin/batches')]);
      setTrainers(tRes.data);
      setBatches(bRes.data);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/trainers', form);
      toast.success('Trainer added successfully.');
      setCreateOpen(false);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (t) => {
    const next = t.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.put(`/admin/trainers/${t.trainerId}`, { accountStatus: next });
      toast.success(`${t.fullName} set to ${next}.`);
      load();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/admin/batches/${assignBatchId}/assign-trainer`, { trainerId: assignModal.trainerId, primary: 'true' });
      toast.success('Trainer assigned to batch.');
      setAssignModal(null);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Trainer Management"
        subtitle="Manage academy trainers and assign them to one or multiple batches"
        actions={<Button onClick={() => { setForm({ fullName: '', email: '', mobileNumber: '', specialization: '', password: 'Trainer@Calibo2026' }); setCreateOpen(true); }}><Plus className="w-4 h-4" /> Add Trainer</Button>}
      />

      {trainers.length === 0 ? <EmptyState title="No trainers registered" /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trainers.map((t) => (
            <Card key={t.trainerId} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono text-slate-500">{t.trainerId}</span>
                  <h3 className="text-base font-semibold text-slate-900">{t.fullName}</h3>
                  <p className="text-xs text-slate-500">{t.specialization}</p>
                </div>
                <button onClick={() => toggleStatus(t)} title="Toggle status">
                  <Badge tone={t.accountStatus === 'ACTIVE' ? 'green' : 'slate'}>{t.accountStatus}</Badge>
                </button>
              </div>
              <div className="mt-3 text-xs text-slate-600 space-y-1">
                <p>{t.email}</p>
                <p>{t.mobileNumber || '—'}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {t.assignedBatches?.length > 0
                    ? t.assignedBatches.map((b) => <Badge key={b.batchId} tone="blue">{b.batchId}</Badge>)
                    : <span className="text-xs text-slate-400">No batches assigned</span>}
                </div>
                <Button variant="secondary" size="sm" onClick={() => { setAssignModal(t); setAssignBatchId(batches[0]?.batchId || ''); }}>
                  <Link2 className="w-3.5 h-3.5" /> Assign
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add New Trainer">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Mobile Number" value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} />
          <Input label="Specialization" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="e.g., Generative AI" />
          <Input label="Initial Password" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add Trainer</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!assignModal} onClose={() => setAssignModal(null)} title={`Assign Batch to ${assignModal?.fullName}`}>
        <form onSubmit={handleAssign} className="space-y-4">
          <Select label="Select Batch" value={assignBatchId} onChange={(e) => setAssignBatchId(e.target.value)}>
            {batches.map((b) => <option key={b.batchId} value={b.batchId}>{b.batchId} — {b.batchName}</option>)}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setAssignModal(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Assign Trainer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
