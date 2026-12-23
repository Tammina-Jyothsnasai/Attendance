import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import api, { extractError, downloadCsv } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, Button, AttendanceStatusBadge, PageHeader, LoadingState, EmptyState } from '../../components/ui';

export default function LearnerAttendance() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/learner/attendance')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <LoadingState />;
  if (!data) return null;
  const s = data.summary;

  return (
    <div className="space-y-4">
      <PageHeader
        title="My Attendance"
        subtitle="Your session-by-session attendance history"
        actions={
          <Button variant="secondary" onClick={() => downloadCsv('/learner/report/export', 'calibo-my-attendance.csv').catch((e) => toast.error(extractError(e)))}>
            <Download className="w-4 h-4" /> Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Attendance %', val: `${s.attendancePercentage}%` },
          { label: 'Present', val: s.presentDays },
          { label: 'Late', val: s.lateDays },
          { label: 'Absent', val: s.absentDays },
          { label: 'Approved Leave', val: s.approvedLeaveDays },
        ].map((item) => (
          <Card key={item.label} className="p-3.5">
            <p className="text-[11px] text-slate-500">{item.label}</p>
            <p className="text-xl font-semibold text-slate-900 mt-0.5 tabular-nums">{item.val}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Date-wise Attendance Records" subtitle={`${data.records.length} record(s)`} />
        {data.records.length === 0 ? <EmptyState title="No attendance records yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Batch</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Leave Ref</th>
                  <th className="px-4 py-3 text-left">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.records.map((r) => (
                  <tr key={r.attendanceId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-xs font-semibold tabular-nums text-slate-800">{r.attendanceDate}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{r.batchName}</td>
                    <td className="px-4 py-2.5"><AttendanceStatusBadge status={r.status} /></td>
                    <td className="px-4 py-2.5 text-xs font-mono text-slate-500">{r.leaveApplicationId || '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{r.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
