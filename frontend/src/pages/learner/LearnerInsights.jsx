import React, { useState, useEffect } from 'react';
import { Sparkles, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, RiskBadge, Badge, PageHeader, LoadingState } from '../../components/ui';
import { AttendanceProgressRing } from '../../components/charts/Charts';

export default function LearnerInsights() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/learner/insights')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <LoadingState />;
  if (!data) return null;
  const r = data.riskAssessment;

  const TrendIcon = r.trend === 'Improving' ? TrendingUp : r.trend === 'Declining' ? TrendingDown : Minus;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Smart Insights & Recovery Planner"
        subtitle="See how upcoming sessions affect your attendance percentage"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-6 flex flex-col items-center justify-center text-center">
          <AttendanceProgressRing percentage={r.currentPercentage} required={r.requiredPercentage} />
          <div className="mt-4 flex gap-2">
            <RiskBadge category={r.riskCategory} />
            <Badge tone="slate" className="gap-1"><TrendIcon className="w-3 h-3" /> {r.trend}</Badge>
          </div>
        </Card>

        <Card className="lg:col-span-2 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Your Attendance Assessment</h3>
              <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">{r.message}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <p className="text-slate-500">Current %</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums">{r.currentPercentage}%</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <p className="text-slate-500">Required %</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums">{r.requiredPercentage}%</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <p className="text-slate-500">Classes to Recover</p>
              <p className={`text-lg font-bold tabular-nums ${r.classesToRecover > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{r.classesToRecover}</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <p className="text-slate-500">Future Absences Safe</p>
              <p className="text-lg font-bold text-teal-700 tabular-nums">{r.absencesTolerated}</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900">
            <strong>Recommended Action:</strong> {r.recommendedAction}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="What-If Recovery Projection"
          subtitle="How your attendance percentage changes over the next 1 to 8 countable sessions"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Next Sessions</th>
                <th className="px-4 py-3 text-right">If You Attend All</th>
                <th className="px-4 py-3 text-right">If You Miss All</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.projection.map((p) => (
                <tr key={p.classes}>
                  <td className="px-4 py-2.5 text-xs font-medium text-slate-800">+{p.classes} consecutive session(s)</td>
                  <td className={`px-4 py-2.5 text-right text-xs font-semibold tabular-nums ${p.ifAttendAll >= r.requiredPercentage ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {p.ifAttendAll}%
                  </td>
                  <td className={`px-4 py-2.5 text-right text-xs font-semibold tabular-nums ${p.ifMissAll >= r.requiredPercentage ? 'text-slate-700' : 'text-rose-600'}`}>
                    {p.ifMissAll}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
