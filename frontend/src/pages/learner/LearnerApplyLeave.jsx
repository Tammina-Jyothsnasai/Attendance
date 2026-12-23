import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Send, Paperclip, X, Clock, CheckCircle2, XCircle,
  Percent, CalendarDays, ArrowRight,
} from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
  Card, CardHeader, KpiCard, Button, Input, Select,
  LeaveStatusBadge, Badge, PageHeader, EmptyState,
} from '../../components/ui';

export default function LearnerApplyLeave() {
  const toast = useToast();
  const navigate = useNavigate();

  const [leaveType, setLeaveType] = useState('FULL_DAY');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [summary, setSummary] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [attendancePct, setAttendancePct] = useState(null);
  const [recentLeaves, setRecentLeaves] = useState([]);

  const loadContext = useCallback(async () => {
    try {
      const [dashRes, leavesRes] = await Promise.all([
        api.get('/learner/dashboard'),
        api.get('/learner/leaves'),
      ]);
      const lv = leavesRes.data || [];
      setRecentLeaves(lv.slice(0, 5));
      setSummary({
        pending: lv.filter((x) => x.leaveStatus === 'PENDING').length,
        approved: lv.filter((x) => x.leaveStatus === 'APPROVED').length,
        rejected: lv.filter((x) => x.leaveStatus === 'REJECTED').length,
      });
      setAttendancePct(dashRes.data?.summary?.attendancePercentage ?? null);
    } catch {
      // non-blocking context cards
    }
  }, []);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const handleLeaveType = (val) => {
    setLeaveType(val);
    if (val === 'HALF_DAY' && fromDate) setToDate(fromDate);
  };

  const handleFromDate = (val) => {
    setFromDate(val);
    if (leaveType === 'HALF_DAY' || !toDate || val > toDate) setToDate(val);
  };

  const dayCount = (() => {
    if (!fromDate || !toDate || toDate < fromDate) return 0;
    const diff = (new Date(toDate) - new Date(fromDate)) / (1000 * 60 * 60 * 24) + 1;
    return leaveType === 'HALF_DAY' ? 0.5 : Math.round(diff);
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fromDate || !toDate) {
      toast.error('Please select both From Date and To Date.');
      return;
    }
    if (reason.trim().length < 3) {
      toast.error('Please provide a clear reason for your leave.');
      return;
    }
    setSubmitting(true);
    try {
      if (file) {
        const fd = new FormData();
        fd.append('leaveType', leaveType);
        fd.append('fromDate', fromDate);
        fd.append('toDate', toDate);
        fd.append('reason', reason.trim());
        fd.append('document', file);
        await api.post('/learner/leaves/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await api.post('/learner/leaves', {
          leaveType,
          fromDate,
          toDate,
          reason: reason.trim(),
        });
      }
      toast.success('Leave application submitted for review.');
      window.dispatchEvent(new Event('cp-notifications-updated'));
      navigate('/learner/leaves');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Apply for Leave"
        subtitle="Submit a new leave request and track your current leave status"
        actions={
          <Link to="/learner/leaves">
            <Button variant="secondary">
              View All Requests <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        }
      />

      {/* Full-width summary KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          title="Current Attendance"
          value={attendancePct !== null ? `${attendancePct}%` : '—'}
          icon={Percent}
          accent={attendancePct !== null && attendancePct < 75 ? 'red' : 'teal'}
        />
        <KpiCard title="Pending Requests" value={summary.pending} icon={Clock} accent="amber" />
        <KpiCard title="Approved Leaves" value={summary.approved} icon={CheckCircle2} accent="green" />
        <KpiCard title="Rejected Requests" value={summary.rejected} icon={XCircle} accent="red" />
      </div>

      {/* Balanced 12-column workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Application Form */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="New Leave Application"
            subtitle="Fill in your leave details below"
            action={
              dayCount > 0 && (
                <Badge tone="blue" className="gap-1">
                  <CalendarDays className="w-3 h-3" />
                  {dayCount} day{dayCount === 1 ? '' : 's'}
                </Badge>
              )
            }
          />
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
            <Select label="Leave Type" value={leaveType} onChange={(e) => handleLeaveType(e.target.value)}>
              <option value="FULL_DAY">Full Day</option>
              <option value="HALF_DAY">Half Day</option>
            </Select>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="From Date"
                type="date"
                required
                value={fromDate}
                onChange={(e) => handleFromDate(e.target.value)}
              />
              <Input
                label="To Date"
                type="date"
                required
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                disabled={leaveType === 'HALF_DAY'}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason for Leave</label>
              <textarea
                required
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly explain your reason (e.g., medical appointment, family function)..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#172F87]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Supporting Document <span className="text-slate-400 font-normal">(Optional, PDF/Image up to 5MB)</span>
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs text-slate-600 transition-colors">
                  <Paperclip className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">{file ? file.name : 'Choose a file to attach...'}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </label>
                {file && (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="p-2.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => navigate('/learner/leaves')}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                <Send className="w-4 h-4" /> Submit Leave Request
              </Button>
            </div>
          </form>
        </Card>

        {/* Right: Quick Policy & Recent Requests */}
        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardHeader title="Leave Guidelines" />
            <div className="p-5 space-y-3 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-50 text-[#172F87] font-semibold flex items-center justify-center shrink-0 text-[10px]">1</span>
                <p>New requests start as <strong className="text-slate-800">Pending</strong> until reviewed by your trainer or admin.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-teal-50 text-teal-700 font-semibold flex items-center justify-center shrink-0 text-[10px]">2</span>
                <p><strong className="text-slate-800">Approved</strong> leave automatically marks the day as On Leave and does not reduce your attendance percentage.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-50 text-amber-700 font-semibold flex items-center justify-center shrink-0 text-[10px]">3</span>
                <p>You can cancel a <strong className="text-slate-800">Pending</strong> request anytime from your Leave History.</p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Recent Leave Requests"
              action={
                <Link to="/learner/leaves" className="text-xs font-medium text-[#172F87] hover:underline">
                  See all
                </Link>
              }
            />
            {recentLeaves.length === 0 ? (
              <EmptyState title="No requests yet" description="Your submitted leave requests will appear here." />
            ) : (
              <div className="divide-y divide-slate-100">
                {recentLeaves.map((lv) => (
                  <div key={lv.leaveApplicationId} className="px-5 py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 tabular-nums">
                        {lv.fromDate}{lv.toDate !== lv.fromDate ? ` → ${lv.toDate}` : ''}
                      </p>
                      <p className="text-slate-500 mt-0.5 truncate">{lv.leaveTypeLabel} · {lv.reason}</p>
                    </div>
                    <LeaveStatusBadge status={lv.leaveStatus} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
