import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, ClipboardCheck } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, CardHeader, Button, Badge, RiskBadge, PageHeader, LoadingState, EmptyState,
} from '../../components/ui';

export default function TrainerBatches() {
  const toast = useToast();
  const [batches, setBatches] = useState([]);
  const [selected, setSelected] = useState(null);
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/trainer/batches');
      setBatches(res.data || []);
      if (res.data?.length > 0) selectBatch(res.data[0]);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const selectBatch = async (b) => {
    setSelected(b);
    try {
      const res = await api.get(`/trainer/batches/${b.batchId}/learners`);
      setLearners(res.data || []);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  useEffect(() => { loadBatches(); }, [loadBatches]);

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="My Assigned Batches"
        subtitle="Inspect learner rosters, attendance percentages, and recovery needs"
        actions={<Link to="/trainer/mark-attendance"><Button><ClipboardCheck className="w-4 h-4" /> Mark Attendance</Button></Link>}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {batches.map((b) => (
          <button
            key={b.batchId}
            onClick={() => selectBatch(b)}
            className={`text-left rounded-xl border p-4 transition-all bg-white ${
              selected?.batchId === b.batchId ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-sm' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] font-mono text-slate-500">{b.batchId}</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{b.batchName}</p>
                <p className="text-xs text-slate-500">{b.courseName}</p>
              </div>
              <Badge tone="teal">{b.attendancePercentage}%</Badge>
            </div>
            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {b.learnerCount} learners</span>
              <span>·</span>
              <span className={b.atRiskLearners > 0 ? 'text-rose-600 font-medium' : 'text-emerald-600'}>
                {b.atRiskLearners} at risk
              </span>
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <Card>
          <CardHeader title={`${selected.batchName} — Learner Roster`} subtitle={`${learners.length} learner(s)`} />
          {learners.length === 0 ? <EmptyState title="No learners assigned" /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Learner</th>
                    <th className="px-4 py-3 text-right">Attended</th>
                    <th className="px-4 py-3 text-right">Absent</th>
                    <th className="px-4 py-3 text-right">Leave</th>
                    <th className="px-4 py-3 text-right">Attendance %</th>
                    <th className="px-4 py-3 text-left">Trend</th>
                    <th className="px-4 py-3 text-left">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {learners.map((l) => (
                    <tr key={l.learnerId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-slate-900">{l.fullName}</p>
                        <p className="text-xs text-slate-500">{l.learnerId} · {l.email}</p>
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs tabular-nums">{l.attendedDays}/{l.countableDays}</td>
                      <td className="px-4 py-2.5 text-right text-xs tabular-nums text-rose-600">{l.absentDays}</td>
                      <td className="px-4 py-2.5 text-right text-xs tabular-nums text-blue-600">{l.approvedLeaveDays}</td>
                      <td className="px-4 py-2.5 text-right text-xs font-semibold tabular-nums">{l.attendancePercentage}%</td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">{l.trend}</td>
                      <td className="px-4 py-2.5"><RiskBadge category={l.riskCategory} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
