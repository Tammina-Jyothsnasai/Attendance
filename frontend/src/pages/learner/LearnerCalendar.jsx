import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, Button, AttendanceStatusBadge, PageHeader, LoadingState } from '../../components/ui';

const DAY_STYLES = {
  PRESENT: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  ABSENT: 'bg-rose-50 border-rose-200 text-rose-800',
  LATE: 'bg-amber-50 border-amber-200 text-amber-800',
  ON_LEAVE: 'bg-blue-50 border-blue-200 text-blue-800',
  PENDING: 'bg-orange-50 border-orange-200 text-orange-800',
  HOLIDAY: 'bg-slate-100 border-slate-300 text-slate-600',
  WEEKEND: 'bg-slate-50 border-slate-200 text-slate-400',
  UNMARKED: 'bg-white border-slate-200 text-slate-500',
};

const DOW_OFFSET = { MONDAY: 0, TUESDAY: 1, WEDNESDAY: 2, THURSDAY: 3, FRIDAY: 4, SATURDAY: 5, SUNDAY: 6 };

export default function LearnerCalendar() {
  const toast = useToast();
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/learner/calendar', { params: { year, month } });
      setData(res.data);
      setSelected(null);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [year, month, toast]);

  useEffect(() => { load(); }, [load]);

  const shiftMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setYear(y);
    setMonth(m);
  };

  const leadingBlanks = data?.days?.length ? (DOW_OFFSET[data.days[0].dayOfWeek] || 0) : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Attendance Calendar"
        subtitle="Click any date to inspect its attendance status and remarks"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => shiftMonth(-1)}><ChevronLeft className="w-4 h-4" /></Button>
            <span className="text-sm font-semibold text-slate-800 min-w-[140px] text-center">{data?.monthLabel || ''}</span>
            <Button variant="secondary" size="sm" onClick={() => shiftMonth(1)}><ChevronRight className="w-4 h-4" /></Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-4">
          {loading ? <LoadingState /> : (
            <>
              <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] font-semibold text-slate-400">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d}>{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: leadingBlanks }).map((_, i) => <div key={`b-${i}`} />)}
                {(data?.days || []).map((day) => (
                  <button
                    key={day.date}
                    onClick={() => setSelected(day)}
                    className={`h-14 sm:h-16 rounded-lg border p-1.5 flex flex-col justify-between text-left transition-all hover:ring-2 hover:ring-blue-500/30 ${
                      DAY_STYLES[day.type] || DAY_STYLES.UNMARKED
                    } ${selected?.date === day.date ? 'ring-2 ring-blue-600' : ''}`}
                  >
                    <span className="text-xs font-semibold tabular-nums">{day.dayOfMonth}</span>
                    <span className="text-[9px] sm:text-[10px] font-medium truncate">
                      {day.type === 'ON_LEAVE' ? 'Leave' : day.type === 'HOLIDAY' ? 'Holiday' : day.type === 'WEEKEND' ? 'Off' : day.type === 'UNMARKED' ? '—' : day.label}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-600">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-300" /> Present</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-200 border border-rose-300" /> Absent</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-200 border border-amber-300" /> Late</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-200 border border-blue-300" /> Approved Leave</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-200 border border-slate-300" /> Holiday / Weekend</span>
              </div>
            </>
          )}
        </Card>

        <Card>
          <CardHeader title="Date Details" subtitle={selected ? selected.date : 'Select a calendar day'} />
          <div className="p-5">
            {!selected ? (
              <p className="text-xs text-slate-500">Click any date tile on the left to view detailed attendance status, holiday info, or linked leave references.</p>
            ) : (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Date</p>
                  <p className="font-semibold text-slate-900">{selected.date} ({selected.dayOfWeek})</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Status</p>
                  <AttendanceStatusBadge status={selected.type === 'WEEKEND' || selected.type === 'UNMARKED' ? selected.label : selected.type} />
                </div>
                {selected.leaveApplicationId && (
                  <div>
                    <p className="text-xs text-slate-500">Linked Leave Application</p>
                    <p className="font-mono text-xs text-blue-700 font-semibold">{selected.leaveApplicationId}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-slate-500">Remarks / Details</p>
                  <p className="text-xs text-slate-700 mt-0.5">{selected.remarks || 'No additional remarks recorded.'}</p>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
