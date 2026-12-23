import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers, Users, CheckCircle2, XCircle, CalendarOff, Clock,
  ClipboardCheck, ArrowRight, AlertTriangle, BarChart3, CalendarClock,
} from 'lucide-react';
import api, { extractError } from '../../api/client';
import {
  Card, CardHeader, KpiCard, Button, RiskBadge, LeaveStatusBadge,
  LoadingState, ErrorState, EmptyState, AcademyBanner,
} from '../../components/ui';
import { DailyTrendChart } from '../../components/charts/Charts';

export default function TrainerOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/trainer/dashboard');
      setData(res.data);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const k = data.kpis;
  const totalMarkedToday = (k.presentToday || 0) + (k.absentToday || 0);
  const todayRate = totalMarkedToday > 0 ? Math.round(((k.presentToday || 0) / totalMarkedToday) * 1000) / 10 : 0;
  const totalSessions = (data.dailyTrend || []).length;
  const atRiskTotal = (data.atRiskLearners || []).filter((l) => l.currentPercentage < 75).length;

  return (
    <div className="space-y-5">
      <AcademyBanner
        meta={data.referenceDate}
        title={`Welcome back, ${data.trainerName}`}
        actions={
          <Link to="/trainer/mark-attendance">
            <Button variant="teal"><ClipboardCheck className="w-4 h-4" /> Mark Attendance</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        <KpiCard title="Assigned Batches" value={k.assignedBatches} icon={Layers} accent="blue" />
        <KpiCard title="Total Learners" value={k.totalLearners} icon={Users} accent="slate" />
        <KpiCard title="Present Today" value={k.presentToday} subtitle={`Late: ${k.lateToday}`} icon={CheckCircle2} accent="green" />
        <KpiCard title="Absent Today" value={k.absentToday} icon={XCircle} accent="red" />
        <KpiCard title="Approved Leave" value={k.approvedLeaveToday} icon={CalendarOff} accent="blue" />
        <KpiCard title="Pending Leaves" value={k.pendingLeaveRequests} icon={Clock} accent="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader title="Attendance Trend" subtitle="Daily attendance percentage for your batches" />
          <div className="p-4"><DailyTrendChart data={data.dailyTrend} /></div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title="My Assigned Batches"
            subtitle="Cohort health & today's snapshot"
            action={<Link to="/trainer/batches" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">Details <ArrowRight className="w-3 h-3" /></Link>}
          />
          <div className="p-4 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              {data.batches.map((b) => {
                const pct = Math.max(0, Math.min(100, Number(b.attendancePercentage) || 0));
                const healthy = pct >= 75;
                return (
                  <div key={b.batchId} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{b.batchName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{b.courseName} · {b.learnerCount} learners</p>
                      </div>
                      <span className={`text-sm font-bold tabular-nums shrink-0 ${healthy ? 'text-teal-700' : 'text-rose-600'}`}>
                        {b.attendancePercentage}%
                      </span>
                    </div>
                    <div className="mt-2.5 relative h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${healthy ? 'bg-gradient-to-r from-[#172F87] to-[#14B8C4]' : 'bg-rose-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                      <span
                        className="absolute top-0 bottom-0 w-0.5 bg-rose-500/80"
                        style={{ left: '75%' }}
                        title="75% minimum requirement"
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className={b.atRiskLearners > 0 ? 'text-amber-700 flex items-center gap-1 font-medium' : 'text-emerald-700 font-medium'}>
                        {b.atRiskLearners > 0 ? (
                          <><AlertTriangle className="w-3 h-3" /> {b.atRiskLearners} below 75%</>
                        ) : (
                          <><CheckCircle2 className="w-3 h-3" /> All learners on track</>
                        )}
                      </span>
                      <span className="text-slate-400 tabular-nums">Target 75%</span>
                    </div>
                  </div>
                );
              })}

              {/* Today's live snapshot */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5">
                  <p className="text-[11px] font-medium text-slate-500">Today&apos;s Rate</p>
                  <p className={`text-lg font-bold tabular-nums mt-0.5 ${todayRate >= 75 ? 'text-[#172F87]' : 'text-rose-600'}`}>
                    {totalMarkedToday > 0 ? `${todayRate}%` : '—'}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{k.presentToday} of {totalMarkedToday} present</p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5">
                  <p className="text-[11px] font-medium text-slate-500">Sessions Logged</p>
                  <p className="text-lg font-bold tabular-nums text-slate-900 mt-0.5">{totalSessions}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {atRiskTotal > 0 ? `${atRiskTotal} need attention` : 'Healthy trend'}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick actions anchored cleanly */}
            <div className="pt-3 border-t border-slate-100">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">Quick Actions</p>
              <div className="grid grid-cols-3 gap-2">
                <Link
                  to="/trainer/mark-attendance"
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-blue-50 hover:border-blue-200 text-slate-700 hover:text-[#172F87] transition-colors text-[11px] font-medium"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Mark</span>
                </Link>
                <Link
                  to="/trainer/leaves"
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-amber-50 hover:border-amber-200 text-slate-700 hover:text-amber-700 transition-colors text-[11px] font-medium"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Leaves</span>
                </Link>
                <Link
                  to="/trainer/reports"
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-teal-50 hover:border-teal-200 text-slate-700 hover:text-teal-700 transition-colors text-[11px] font-medium"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Reports</span>
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader
            title="At-Risk & Approaching Risk Learners"
            action={<Link to="/trainer/at-risk" className="text-xs text-blue-600 hover:underline">Full list</Link>}
          />
          <div className="divide-y divide-slate-100">
            {data.atRiskLearners.length === 0 ? <EmptyState title="No learners currently at risk" /> : (
              data.atRiskLearners.slice(0, 6).map((l) => (
                <div key={l.learnerId} className="px-4 py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{l.learnerName}</p>
                    <p className="text-[11px] text-slate-500">{l.learnerId} · {l.batchId} · Trend: {l.trend}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold tabular-nums">{l.currentPercentage}%</p>
                    <RiskBadge category={l.riskCategory} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Pending Leave Requests"
            action={<Link to="/trainer/leaves" className="text-xs text-blue-600 hover:underline">Review</Link>}
          />
          <div className="divide-y divide-slate-100">
            {data.pendingLeaves.length === 0 ? <EmptyState title="No pending leave requests" /> : (
              data.pendingLeaves.map((lv) => (
                <div key={lv.leaveApplicationId} className="px-4 py-3">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-semibold text-slate-900">{lv.learnerName}</p>
                    <LeaveStatusBadge status={lv.leaveStatus} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{lv.fromDate} ({lv.leaveTypeLabel}) · {lv.reason}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Trainer Self-Leave Section */}
      <Card>
        <CardHeader
          title="My Leave"
          subtitle="Apply for personal leave and track approval status"
          action={
            <Link to="/trainer/my-leaves">
              <Button size="sm" variant="secondary">Apply / View My Leave</Button>
            </Link>
          }
        />
        <div className="p-4 grid grid-cols-1 lg:grid-cols-4 gap-4 items-center">
          <div className="grid grid-cols-3 gap-2.5 lg:col-span-2 text-center">
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
              <p className="text-[11px] text-amber-700 font-medium">Pending</p>
              <p className="text-lg font-bold text-amber-900 tabular-nums">{data.myLeaveSummary?.pending ?? 0}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
              <p className="text-[11px] text-emerald-700 font-medium">Approved</p>
              <p className="text-lg font-bold text-emerald-900 tabular-nums">{data.myLeaveSummary?.approved ?? 0}</p>
            </div>
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3">
              <p className="text-[11px] text-rose-700 font-medium">Rejected</p>
              <p className="text-lg font-bold text-rose-900 tabular-nums">{data.myLeaveSummary?.rejected ?? 0}</p>
            </div>
          </div>
          <div className="lg:col-span-2 divide-y divide-slate-100">
            {(data.myRecentLeaves || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No personal leave requests submitted yet.</p>
            ) : (
              data.myRecentLeaves.slice(0, 3).map((lv) => (
                <div key={lv.trainerLeaveId} className="py-2 flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-700 font-medium tabular-nums truncate">
                    {lv.fromDate}{lv.toDate !== lv.fromDate ? ` → ${lv.toDate}` : ''} · {lv.leaveTypeLabel}
                  </span>
                  <LeaveStatusBadge status={lv.leaveStatus} />
                </div>
              ))
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
