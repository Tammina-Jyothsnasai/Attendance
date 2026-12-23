import React, { useState, useEffect } from 'react';
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Card, RiskBadge, PageHeader, LoadingState, EmptyState, Badge } from '../../components/ui';

export default function TrainerAtRisk() {
  const toast = useToast();
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/trainer/at-risk')
      .then((res) => setLearners(res.data || []))
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <LoadingState />;

  const trendIcon = (t) => {
    if (t === 'Declining') return <TrendingDown className="w-3.5 h-3.5 text-rose-600" />;
    if (t === 'Improving') return <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />;
    return <Minus className="w-3.5 h-3.5 text-slate-400" />;
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="At-Risk Learners"
        subtitle="Learners below or approaching the 75% attendance target"
      />

      {learners.length === 0 ? (
        <Card><EmptyState title="All learners are in Safe standing" description="Every learner in your assigned batches is comfortably above 80% attendance." /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {learners.map((l) => (
            <Card key={l.learnerId} className="p-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{l.learnerName}</h3>
                    <span className="text-xs text-slate-500">{l.learnerId} · {l.batchName}</span>
                    <RiskBadge category={l.riskCategory} />
                    <Badge tone="slate" className="gap-1">{trendIcon(l.trend)} {l.trend}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{l.message}</p>
                  <p className="text-xs font-medium text-teal-700 mt-1.5">Suggested action: {l.recommendedAction}</p>
                </div>

                <div className="flex items-center gap-5 shrink-0 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-5">
                  <div className="text-center">
                    <p className="text-[11px] text-slate-500">Current</p>
                    <p className="text-xl font-bold text-slate-900 tabular-nums">{l.currentPercentage}%</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] text-slate-500">{l.classesToRecover > 0 ? 'To Recover' : 'Max Absences'}</p>
                    <p className={`text-xl font-bold tabular-nums ${l.classesToRecover > 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                      {l.classesToRecover > 0 ? `+${l.classesToRecover}` : l.absencesTolerated}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
