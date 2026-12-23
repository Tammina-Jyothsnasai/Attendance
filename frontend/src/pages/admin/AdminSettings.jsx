import React, { useState, useEffect, useCallback } from 'react';
import { Save, BellRing, ShieldAlert } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, Button, Select, Input, PageHeader, LoadingState } from '../../components/ui';

export default function AdminSettings() {
  const toast = useToast();
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningJob, setRunningJob] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/settings');
      const map = {};
      (res.data || []).forEach((s) => { map[s.key] = s.value; });
      setValues(map);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', values);
      toast.success('Academy policy settings saved.');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const runReminderJob = async () => {
    setRunningJob('reminder');
    try {
      const res = await api.post('/admin/jobs/send-reminders');
      toast.success(`Reminder job ran: ${res.data.remindersSent} new trainer reminder(s) generated.`);
      window.dispatchEvent(new Event('cp-notifications-updated'));
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setRunningJob('');
    }
  };

  const runRiskScan = async () => {
    setRunningJob('risk');
    try {
      const res = await api.post('/admin/jobs/run-risk-scan');
      toast.success(`Risk scan completed: ${res.data.alertsSent} new alert(s) generated.`);
      window.dispatchEvent(new Event('cp-notifications-updated'));
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setRunningJob('');
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader title="Academy Settings & Policies" subtitle="Configure approval authority, leave policies, thresholds, and automated notification jobs" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Attendance & Leave Policies" subtitle="Changes take effect immediately across all role dashboards" />
          <form onSubmit={handleSave} className="p-5 space-y-4">
            <Select
              label="Leave Approval Authority"
              value={values.leave_approval_authority || 'TRAINER_AND_ADMIN'}
              onChange={(e) => setValues({ ...values, leave_approval_authority: e.target.value })}
            >
              <option value="TRAINER_AND_ADMIN">Trainers and Admins can approve/reject</option>
              <option value="ADMIN_ONLY">Administrators only</option>
            </Select>

            <Select
              label="Past-Date Leave Policy"
              value={values.past_date_leave_policy || 'ALLOW'}
              onChange={(e) => setValues({ ...values, past_date_leave_policy: e.target.value })}
            >
              <option value="ALLOW">Allow past-date leave requests</option>
              <option value="WITHIN_DAYS">Allow within configured number of past days</option>
              <option value="DISALLOW">Disallow past-date leave requests</option>
            </Select>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Max Past Leave Days"
                type="number"
                value={values.past_date_leave_max_days || '7'}
                onChange={(e) => setValues({ ...values, past_date_leave_max_days: e.target.value })}
              />
              <Input
                label="Trainer Correction Window (days)"
                type="number"
                value={values.correction_window_days || '14'}
                onChange={(e) => setValues({ ...values, correction_window_days: e.target.value })}
              />
              <Input
                label="Minimum Attendance Threshold (%)"
                type="number"
                value={values.min_attendance_threshold || '75'}
                onChange={(e) => setValues({ ...values, min_attendance_threshold: e.target.value })}
              />
            </div>

            <Button type="submit" loading={saving}>
              <Save className="w-4 h-4" /> Save Policies
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Reminders & Alerts" subtitle="Manually trigger scheduled checks" />
          <div className="p-5 space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-semibold text-slate-900">Trainer Attendance Reminder</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Sends deduplicated reminders to trainers whose active batches have not submitted attendance today.
              </p>
              <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={runReminderJob} loading={runningJob === 'reminder'}>
                <BellRing className="w-3.5 h-3.5" /> Run Reminder Job Now
              </Button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-semibold text-slate-900">Attendance Risk Alert Scan</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Evaluates all active learners against the minimum threshold and sends Low/Critical Attendance notifications.
              </p>
              <Button variant="teal" size="sm" className="mt-3 w-full" onClick={runRiskScan} loading={runningJob === 'risk'}>
                <ShieldAlert className="w-3.5 h-3.5" /> Run Risk Scan Now
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
