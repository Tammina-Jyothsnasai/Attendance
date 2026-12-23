import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, XCircle, Clock, CalendarOff, Percent, FilePlus2,
  Sparkles, Calendar, Bell, ArrowRight, ClipboardCheck, CalendarClock, Flame,
} from 'lucide-react';
import api, { extractError } from '../../api/client';
import {
  Card, CardHeader, KpiCard, Button, RiskBadge,
  LoadingState, ErrorState, AcademyBanner,
} from '../../components/ui';
import { AttendanceProgressRing, AttendanceLineChart } from '../../components/charts/Charts';

export default function LearnerOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/learner/dashboard');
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

  const s = data.summary;
  const risk = data.riskAssessment;
  const leaveSum = data.leaveSummary || { approved: 0, rejected: 0, pending: data.pendingLeaveRequests || 0 };
  const unreadCount = data.unreadNotifications || 0;
  const streak = data.streak || { currentStreak: 0, bestStreak: 0, label: 'Start a new streak' };
  const trendList = data.attendanceTrend || [];
  const latestPct = trendList.length ? trendList[trendList.length - 1].percentage : s.attendancePercentage;
  const peakPct = trendList.length ? Math.max(...trendList.map((p) => Number(p.percentage) || 0)) : s.attendancePercentage;
  const trendLabel = risk.trend || 'Stable';
  const trendTone = trendLabel === 'Improving' ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
    : trendLabel === 'Declining' ? 'text-rose-700 bg-rose-50 border-rose-200'
    : 'text-slate-700 bg-slate-50 border-slate-200';

  const bannerTone = risk.color === 'red' ? 'bg-rose-50 border-rose-200 text-rose-900'
    : risk.color === 'orange' ? 'bg-orange-50 border-orange-200 text-orange-900'
    : risk.color === 'yellow' ? 'bg-amber-50 border-amber-200 text-amber-900'
    : 'bg-emerald-50 border-emerald-200 text-emerald-900';

  return (
    <div className="space-y-6">
      <AcademyBanner
        meta={`${data.learnerId} · ${data.batchName} · ${data.courseName}`}
        title={`Welcome back, ${data.learnerName}`}
        actions={
          <Link to="/learner/calendar">
            <Button variant="secondary"><Calendar className="w-4 h-4" /> Attendance Calendar</Button>
          </Link>
        }
      />

      {/* SECTION A: MY ATTENDANCE (clean summary + line graph + 75% ring) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#172F87]" />
            <h2 className="text-sm font-semibold text-slate-900">My Attendance</h2>
          </div>
          <Link to="/learner/attendance" className="text-xs font-medium text-[#172F87] hover:underline inline-flex items-center gap-1">
            Full history <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
          <KpiCard title="Attendance %" value={`${s.attendancePercentage}%`} icon={Percent} accent={s.attendancePercentage >= 75 ? 'teal' : 'red'} />
          <KpiCard title="Present Days" value={s.presentDays} icon={CheckCircle2} accent="green" />
          <KpiCard title="Absent Days" value={s.absentDays} icon={XCircle} accent="red" />
          <KpiCard title="Late Days" value={s.lateDays} icon={Clock} accent="amber" />
          <KpiCard title="On Leave" value={s.approvedLeaveDays} icon={CalendarOff} accent="blue" />
          <KpiCard
            title="Current Streak"
            value={`${streak.currentStreak} day${streak.currentStreak === 1 ? '' : 's'}`}
            subtitle={`Best: ${streak.bestStreak} · ${streak.label}`}
            icon={Flame}
            accent={streak.currentStreak >= 4 ? 'amber' : 'slate'}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-5 flex flex-col items-center justify-between text-center">
            <div className="flex flex-col items-center">
              <AttendanceProgressRing percentage={s.attendancePercentage} required={risk.requiredPercentage} />
              <div className="mt-3 flex items-center gap-2">
                <RiskBadge category={risk.riskCategory} />
                <span className="text-xs font-medium text-slate-600">{risk.statusLabel}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1.5">
                {s.attendedDays} / {s.countableDays} countable days
              </p>
            </div>
            <div className="w-full mt-4 pt-3 border-t border-slate-100 text-xs flex items-center justify-between">
              <span className="text-slate-500 font-medium">
                {s.attendancePercentage < risk.requiredPercentage ? 'To reach 75%' : 'Absence buffer'}
              </span>
              <span className={`font-semibold tabular-nums ${s.attendancePercentage < risk.requiredPercentage ? 'text-rose-600' : 'text-teal-700'}`}>
                {s.attendancePercentage < risk.requiredPercentage
                  ? `Next ${risk.classesToRecover} class${risk.classesToRecover === 1 ? '' : 'es'}`
                  : `${risk.absencesTolerated} class${risk.absencesTolerated === 1 ? '' : 'es'}`}
              </span>
            </div>
          </Card>

          <Card className="lg:col-span-2 flex flex-col">
            <CardHeader
              title="Attendance Trend"
              subtitle="Running attendance % against the 75% target"
              action={
                <Link to="/learner/insights" className="text-xs font-medium text-[#172F87] hover:underline inline-flex items-center gap-1">
                  Recovery Planner <ArrowRight className="w-3 h-3" />
                </Link>
              }
            />
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <AttendanceLineChart data={trendList} />
              <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-slate-100">
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-center">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Latest</p>
                  <p className="text-sm font-bold text-[#172F87] tabular-nums mt-0.5">{latestPct}%</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-center">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Peak</p>
                  <p className="text-sm font-bold text-teal-700 tabular-nums mt-0.5">{peakPct}%</p>
                </div>
                <div className={`rounded-lg border px-3 py-2 text-center ${trendTone}`}>
                  <p className="text-[10px] font-medium uppercase tracking-wider opacity-75">Momentum</p>
                  <p className="text-sm font-bold mt-0.5">{trendLabel}</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className={`px-4 py-3 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${bannerTone}`}>
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{risk.message}</p>
        </div>
      </section>

      {/* SECTION B: MY LEAVE & NOTIFICATIONS (compact overview — full views in sidebar) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#0EA5B7]" />
            <h2 className="text-sm font-semibold text-slate-900">My Leave &amp; Notifications</h2>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/learner/apply-leave">
              <Button size="sm"><FilePlus2 className="w-3.5 h-3.5" /> Apply for Leave</Button>
            </Link>
            <Link to="/learner/notifications" className="text-xs font-medium text-[#172F87] hover:underline inline-flex items-center gap-1 ml-1">
              Alerts <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Link to="/learner/leaves" className="block hover:opacity-95 transition-opacity">
            <KpiCard title="Pending Leaves" value={leaveSum.pending} icon={Clock} accent="amber" />
          </Link>
          <Link to="/learner/leaves" className="block hover:opacity-95 transition-opacity">
            <KpiCard title="Approved Leaves" value={leaveSum.approved} icon={CheckCircle2} accent="green" />
          </Link>
          <Link to="/learner/leaves" className="block hover:opacity-95 transition-opacity">
            <KpiCard title="Rejected Requests" value={leaveSum.rejected} icon={XCircle} accent="red" />
          </Link>
          <Link to="/learner/notifications" className="block hover:opacity-95 transition-opacity">
            <KpiCard title="Unread Notifications" value={unreadCount} icon={Bell} accent="blue" />
          </Link>
        </div>
      </section>
    </div>
  );
}
