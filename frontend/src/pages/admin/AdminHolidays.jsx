import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, CalendarDays } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, Button, Badge, Modal, Input, PageHeader, LoadingState, EmptyState,
} from '../../components/ui';

export default function AdminHolidays() {
  const toast = useToast();
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ holidayDate: '', holidayName: '', applicableTo: 'All Batches', description: 'Non-working day' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/holidays');
      setHolidays(res.data || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/holidays', form);
      toast.success('Holiday added. It will automatically be excluded from countable days.');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/holidays/${id}`);
      toast.success('Holiday removed.');
      load();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Holiday Management"
        subtitle="Non-working days excluded from attendance percentage calculations"
        actions={<Button onClick={() => { setForm({ holidayDate: '', holidayName: '', applicableTo: 'All Batches', description: 'Non-working day' }); setModalOpen(true); }}><Plus className="w-4 h-4" /> Add Holiday</Button>}
      />

      <Card>
        {holidays.length === 0 ? <EmptyState title="No holidays configured" /> : (
          <div className="divide-y divide-slate-100">
            {holidays.map((h) => (
              <div key={h.holidayId} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                    <CalendarDays className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{h.holidayName}</p>
                      <Badge tone="slate">{h.applicableTo}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{h.holidayDate} · {h.description}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(h.holidayId)} className="text-rose-600 hover:bg-rose-50">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Academy Holiday">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Holiday Date" type="date" required value={form.holidayDate} onChange={(e) => setForm({ ...form, holidayDate: e.target.value })} />
          <Input label="Holiday Name" required value={form.holidayName} onChange={(e) => setForm({ ...form, holidayName: e.target.value })} placeholder="e.g., Republic Day" />
          <Input label="Applicable To" value={form.applicableTo} onChange={(e) => setForm({ ...form, applicableTo: e.target.value })} placeholder="All Batches or BAT001" />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Holiday</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
