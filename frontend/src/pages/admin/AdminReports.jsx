import React, { useState, useEffect, useCallback } from 'react';
import { Download, CalendarDays, BarChart3 } from 'lucide-react';
import api, { extractError, downloadCsv } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, CardHeader, Button, Select, Input, AttendanceStatusBadge, RiskBadge,
  PageHeader, LoadingState, EmptyState,
} from '../../components/ui';

export default function AdminReports({ rolePrefix = '/admin' }) {
  const toast = useToast();
  const [tab, setTab] = useState('monthly');
  const [batches, setBatches] = useState([]);
  const [batchId, setBatchId] = useState('ALL');
  const [date, setDate] = useState('2026-11-13');
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11);
  const [daily, setDaily] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(`${rolePrefix}/batches`).then((res) => setBatches(res.data || [])).catch(() => {});
  }, [rolePrefix]);

  const loadDaily = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`${rolePrefix}/reports/daily`, { params: { date, batchId } });
      setDaily(res.data);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [rolePrefix, date, batchId, toast]);

  const loadMonthly = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`${rolePrefix}/reports/monthly`, { params: { year, month, batchId } });
      setMonthly(res.data);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [rolePrefix, year, month, batchId, toast]);

  useEffect(() => {
    if (tab === 'daily') loadDaily();
    else loadMonthly();
  }, [tab, loadDaily, loadMonthly]);

  const handleExportDaily = () =>
    downloadCsv(`${rolePrefix}/reports/daily/export?date=${date}&batchId=${batchId}`, `calibo-daily-${date}.csv`)
      .catch((err) => toast.error(extractError(err)));

  const handleExportMonthly = () =>
    downloadCsv(`${rolePrefix}/reports/monthly/export?year=${year}&month=${month}&batchId=${batchId}`, `calibo-monthly-${year}-${month}.csv`)
      .catch((err) => toast.error(extractError(err)));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Daily and monthly attendance summaries with CSV export"
        actions={
          <div className="flex gap-2">
            {tab === 'daily' && rolePrefix === '/admin' && (
              <Button variant="secondary" onClick={handleExportDaily}><Download className="w-4 h-4" /> Export Daily CSV</Button>
            )}
            {tab === 'monthly' && (
              <Button variant="secondary" onClick={handleExportMonthly}><Download className="w-4 h-4" /> Export Monthly CSV</Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab('monthly')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border ${tab === 'monthly' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}
        >
          <BarChart3 className="w-3.5 h-3.5" /> Monthly Report
        </button>
        <button
          onClick={() => setTab('daily')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border ${tab === 'daily' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}
        >
          <CalendarDays className="w-3.5 h-3.5" /> Daily Report
        </button>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <Select label="Batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            <option value="ALL">All Authorized Batches</option>
            {batches.map((b) => <option key={b.batchId} value={b.batchId}>{b.batchId} — {b.batchName}</option>)}
          </Select>
          {tab === 'daily' ? (
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          ) : (
            <>
              <Select label="Month" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {['January','February','March','April','May','June','July','August','September','October','November','December'].map((m, idx) => (
                  <option key={m} value={idx + 1}>{m}</option>
                ))}
              </Select>
              <Input label="Year" type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
            </>
          )}
        </div>
      </Card>

      {loading ? <LoadingState /> : tab === 'daily' ? (
        daily && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Total', val: daily.totalLearners },
                { label: 'Present', val: daily.summary.presentDays },
                { label: 'Late', val: daily.summary.lateDays },
                { label: 'Absent', val: daily.summary.absentDays },
                { label: 'Attendance %', val: `${daily.summary.attendancePercentage}%` },
              ].map((s) => (
                <Card key={s.label} className="p-3.5">
                  <p className="text-[11px] text-slate-500">{s.label}</p>
                  <p className="text-xl font-semibold text-slate-900 mt-0.5 tabular-nums">{s.val}</p>
                </Card>
              ))}
            </div>
            <Card>
              <CardHeader title={`Daily Breakdown — ${daily.date}`} />
              {daily.records.length === 0 ? <EmptyState title="No records for this date" /> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-2.5 text-left">Learner</th>
                        <th className="px-4 py-2.5 text-left">Batch</th>
                        <th className="px-4 py-2.5 text-left">Status</th>
                        <th className="px-4 py-2.5 text-left">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {daily.records.map((r) => (
                        <tr key={r.attendanceId}>
                          <td className="px-4 py-2.5 text-xs"><span className="font-medium text-slate-900">{r.learnerName}</span> <span className="text-slate-400">({r.learnerId})</span></td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">{r.batchName}</td>
                          <td className="px-4 py-2.5"><AttendanceStatusBadge status={r.status} /></td>
                          <td className="px-4 py-2.5 text-xs text-slate-500">{r.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )
      ) : (
        monthly && (
          <div className="space-y-4">
            <Card>
              <CardHeader title={`Batch Summary — ${monthly.monthLabel}`} />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5 text-left">Batch</th>
                      <th className="px-4 py-2.5 text-right">Learners</th>
                      <th className="px-4 py-2.5 text-right">Present</th>
                      <th className="px-4 py-2.5 text-right">Late</th>
                      <th className="px-4 py-2.5 text-right">Absent</th>
                      <th className="px-4 py-2.5 text-right">Leave</th>
                      <th className="px-4 py-2.5 text-right">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monthly.batchSummaries.map((b) => (
                      <tr key={b.batchId}>
                        <td className="px-4 py-2.5 text-xs font-medium text-slate-900">{b.batchName} <span className="text-slate-400">({b.batchId})</span></td>
                        <td className="px-4 py-2.5 text-right text-xs tabular-nums">{b.totalLearners}</td>
                        <td className="px-4 py-2.5 text-right text-xs tabular-nums text-emerald-700">{b.presentDays}</td>
                        <td className="px-4 py-2.5 text-right text-xs tabular-nums text-amber-700">{b.lateDays}</td>
                        <td className="px-4 py-2.5 text-right text-xs tabular-nums text-rose-600">{b.absentDays}</td>
                        <td className="px-4 py-2.5 text-right text-xs tabular-nums text-blue-600">{b.approvedLeaveDays}</td>
                        <td className="px-4 py-2.5 text-right text-xs font-semibold tabular-nums">{b.attendancePercentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card>
              <CardHeader title="Learner-wise Monthly Summary & Batch Leaderboard" subtitle="Ranked within each batch by attendance percentage" />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5 text-left">Rank</th>
                      <th className="px-4 py-2.5 text-left">Learner</th>
                      <th className="px-4 py-2.5 text-left">Batch</th>
                      <th className="px-4 py-2.5 text-right">Attended</th>
                      <th className="px-4 py-2.5 text-right">Absent</th>
                      <th className="px-4 py-2.5 text-right">Leave</th>
                      <th className="px-4 py-2.5 text-right">Countable</th>
                      <th className="px-4 py-2.5 text-right">%</th>
                      <th className="px-4 py-2.5 text-left">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monthly.learnerSummaries.map((l) => (
                      <tr key={l.learnerId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2 text-xs font-semibold text-slate-600">#{l.batchRank}</td>
                        <td className="px-4 py-2 text-xs"><span className="font-medium text-slate-900">{l.learnerName}</span> <span className="text-slate-400">({l.learnerId})</span></td>
                        <td className="px-4 py-2 text-xs text-slate-600">{l.batchId}</td>
                        <td className="px-4 py-2 text-right text-xs tabular-nums">{l.attendedDays}</td>
                        <td className="px-4 py-2 text-right text-xs tabular-nums text-rose-600">{l.absentDays}</td>
                        <td className="px-4 py-2 text-right text-xs tabular-nums text-blue-600">{l.approvedLeaveDays}</td>
                        <td className="px-4 py-2 text-right text-xs tabular-nums">{l.countableDays}</td>
                        <td className="px-4 py-2 text-right text-xs font-semibold tabular-nums">{l.attendancePercentage}%</td>
                        <td className="px-4 py-2"><RiskBadge category={l.riskCategory} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )
      )}
    </div>
  );
}
