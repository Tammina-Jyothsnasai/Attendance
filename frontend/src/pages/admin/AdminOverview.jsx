import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, UserCheck, Layers, CheckCircle2, XCircle, CalendarOff,
  Clock, TrendingUp, Check, ArrowRight, Bell,
} from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Card, CardHeader, KpiCard, Badge, RiskBadge, LeaveStatusBadge,
  Select, LoadingState, ErrorState, EmptyState, AcademyBanner,
} from '../../components/ui';
import {
  DailyTrendChart, StatusStackedChart, BatchComparisonChart,
  DistributionPieChart, AttendanceHeatmap,
} from '../../components/charts/Charts';

export default function AdminOverview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [batches, setBatches] = useState([]);
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (batchFilter && batchFilter !== 'ALL') params.batchId = batchFilter;
      if (dateFilter) params.date = dateFilter;
      const [dashRes, batchRes] = await Promise.all([
        api.get('/admin/dashboard', { params }),
        api.get('/admin/batches'),
      ]);
      setData(dashRes.data);
      setBatches(batchRes.data);
      if (!dateFilter && dashRes.data.referenceDate) {
        setDateFilter(dashRes.data.referenceDate);
      }
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [batchFilter, dateFilter]);

  useEffect(() => { load(); }, [load]);

  if (loading && !data) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const k = data.kpis;
  const greeting = `Welcome back, ${user?.fullName?.split(' ')[0] || 'Admin'}`;
  const dist = data.distribution || {};
  const distTotal = (dist.present || 0) + (dist.late || 0) + (dist.onLeave || 0) + (dist.absent || 0) + (dist.pending || 0);
  const pctOf = (n) => (distTotal > 0 ? Math.round(((n || 0) / distTotal) * 1000) / 10 : 0);
  const batchList = data.batchHealth || [];
  const submittedBatches = batchList.filter((b) => b.submittedForLatestDate).length;
  const submissionPct = batchList.length > 0 ? Math.round((submittedBatches / batchList.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <AcademyBanner
        meta={data.referenceDate}
        title={greeting}
        actions={
          <div className="flex flex-wrap items-center gap-2 text-slate-900">
            <Select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="min-w-[170px]">
              <option value="ALL">All Batches</option>
              {batches.map((b) => (
                <option key={b.batchId} value={b.batchId}>{b.batchId} — {b.batchName}</option>
              ))}
            </Select>
            <Select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="min-w-[130px]">
              {(data.availableDates || []).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </div>
        }
      />

      {/* KPI Grid (8 enterprise metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard title="Total Learners" value={k.totalLearners} icon={Users} accent="blue" />
        <KpiCard title="Total Trainers" value={k.totalTrainers} icon={UserCheck} accent="teal" />
        <KpiCard title="Active Batches" value={k.activeBatches} icon={Layers} accent="slate" />
        <KpiCard
          title="Overall Attendance"
          value={`${k.overallAttendancePercentage}%`}
          icon={TrendingUp}
          accent={k.overallAttendancePercentage >= 75 ? 'teal' : 'red'}
        />
        <KpiCard title="Present Today" value={k.presentToday} subtitle={`On time: ${k.presentOnlyToday} · Late: ${k.lateToday}`} icon={CheckCircle2} accent="green" />
        <KpiCard title="Absent Today" value={k.absentToday} icon={XCircle} accent="red" />
        <KpiCard title="On Approved Leave" value={k.onLeaveToday} icon={CalendarOff} accent="blue" />
        <KpiCard title="Pending Leaves" value={k.pendingLeaveRequests} icon={Clock} accent="amber" />
      </div>

      {/* Analytics Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader title="Daily Attendance Trend" subtitle="Daily attendance percentage" />
          <div className="p-4"><DailyTrendChart data={data.dailyTrend} /></div>
        </Card>
        <Card className="flex flex-col">
          <CardHeader
            title="Status Distribution"
            subtitle="Across selected scope"
            action={<Link to="/admin/attendance" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">Details <ArrowRight className="w-3 h-3" /></Link>}
          />
          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
            <DistributionPieChart distribution={data.distribution} />

            {/* Live share breakdown */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-teal-50/70 border border-teal-100">
                  <span className="text-teal-800 font-medium">Present</span>
                  <span className="font-bold text-teal-900 tabular-nums">{pctOf(dist.present)}%</span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-100">
                  <span className="text-amber-800 font-medium">Late</span>
                  <span className="font-bold text-amber-900 tabular-nums">{pctOf(dist.late)}%</span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-blue-50/70 border border-blue-100">
                  <span className="text-blue-800 font-medium">On Leave</span>
                  <span className="font-bold text-blue-900 tabular-nums">{pctOf(dist.onLeave)}%</span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-50/70 border border-rose-100">
                  <span className="text-rose-800 font-medium">Absent</span>
                  <span className="font-bold text-rose-900 tabular-nums">{pctOf(dist.absent)}%</span>
                </div>
              </div>

              {/* Submission coverage */}
              <div className="pt-1.5">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-slate-600">Batch Submissions</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{submittedBatches} / {batchList.length}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#172F87] to-[#14B8C4] transition-all duration-500"
                    style={{ width: `${submissionPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Analytics Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Batch-wise Attendance Comparison" subtitle="Overall attendance % per cohort" />
          <div className="p-4"><BatchComparisonChart data={data.batchHealth} /></div>
        </Card>
        <Card>
          <CardHeader title="Present vs Late vs Leave vs Absent" subtitle="Daily status volume breakdown" />
          <div className="p-4"><StatusStackedChart data={data.dailyTrend} /></div>
        </Card>
      </div>

      {/* Attendance Heatmap */}
      <Card>
        <CardHeader title="Attendance Heatmap" subtitle="Daily academy attendance intensity across recorded sessions" />
        <div className="p-4"><AttendanceHeatmap data={data.dailyTrend} /></div>
      </Card>

      {/* Batch Health Monitor & Submission Tracker */}
      <Card>
        <CardHeader
          title="Batch Health Monitor & Submission Tracker"
          subtitle={`Marking status as of ${data.referenceDate}`}
          action={<Link to="/admin/batches" className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1">Manage Batches <ArrowRight className="w-3 h-3" /></Link>}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Batch</th>
                <th className="px-4 py-2.5 text-left font-medium">Trainer</th>
                <th className="px-4 py-2.5 text-right font-medium">Learners</th>
                <th className="px-4 py-2.5 text-right font-medium">Attendance %</th>
                <th className="px-4 py-2.5 text-right font-medium">At-Risk</th>
                <th className="px-4 py-2.5 text-left font-medium">Health</th>
                <th className="px-4 py-2.5 text-left font-medium">Submission</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.batchHealth.map((b) => (
                <tr key={b.batchId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{b.batchName}</p>
                    <p className="text-xs text-slate-500">{b.batchId} · {b.courseName}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700 text-xs">{b.trainerName}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">{b.learnerCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-slate-900">{b.attendancePercentage}%</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span className={b.atRiskLearners > 0 ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
                      {b.atRiskLearners}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={b.healthStatus === 'Healthy' ? 'green' : b.healthStatus === 'Good' ? 'teal' : b.healthStatus === 'Watch' ? 'yellow' : 'red'}>
                      {b.healthStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {b.submittedForLatestDate ? (
                      <Badge tone="green"><Check className="w-3 h-3" /> Submitted</Badge>
                    ) : (
                      <Badge tone="orange">Pending</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bottom 3-column operational widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader
            title="Low Attendance Learners"
            subtitle="Below 75% threshold"
            action={<Link to="/admin/learners" className="text-xs text-blue-600 hover:underline">View all</Link>}
          />
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {data.lowAttendanceLearners.length === 0 ? (
              <EmptyState title="No at-risk learners" />
            ) : (
              data.lowAttendanceLearners.slice(0, 8).map((l) => (
                <div key={l.learnerId} className="px-4 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{l.learnerName}</p>
                    <p className="text-[11px] text-slate-500">{l.learnerId} · {l.batchId} · Need {l.classesToRecover} cls</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-slate-900 tabular-nums">{l.attendancePercentage}%</p>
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
            subtitle="Awaiting trainer or admin review"
            action={<Link to="/admin/leaves" className="text-xs text-blue-600 hover:underline">Review</Link>}
          />
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {data.pendingLeaves.length === 0 ? (
              <EmptyState title="All leave requests reviewed" />
            ) : (
              data.pendingLeaves.map((lv) => (
                <div key={lv.leaveApplicationId} className="px-4 py-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-900">{lv.learnerName}</p>
                    <LeaveStatusBadge status={lv.leaveStatus} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {lv.batchId} · {lv.fromDate} ({lv.leaveTypeLabel})
                  </p>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-1">{lv.reason}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent Activity & Alerts"
            subtitle="Corrections, approvals, and notifications"
            action={<Link to="/admin/notifications" className="text-xs text-blue-600 hover:underline">All alerts</Link>}
          />
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {(data.activityTimeline || []).slice(0, 4).map((ev, i) => (
              <div key={i} className="px-4 py-2.5">
                <p className="text-xs font-semibold text-slate-800">{ev.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{ev.description}</p>
              </div>
            ))}
            {(data.recentNotifications || []).slice(0, 3).map((n) => (
              <div key={n.notificationId} className="px-4 py-2.5 flex items-start gap-2">
                <Bell className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-800">{n.notificationType}</p>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
