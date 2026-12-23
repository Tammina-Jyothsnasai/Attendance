import React from 'react';
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend, ReferenceLine,
} from 'recharts';

const COLORS = {
  present: '#14B8C4',
  late: '#D97706',
  absent: '#E11D48',
  onLeave: '#172F87',
  pending: '#64748B',
};

export function DailyTrendChart({ data = [] }) {
  const formatted = data.map((d) => ({
    ...d,
    shortDate: d.date ? d.date.slice(5) : '',
  }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={formatted} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="pctGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#172F87" stopOpacity={0.22} />
            <stop offset="95%" stopColor="#14B8C4" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
        <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
        <Tooltip
          contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }}
          formatter={(val, name) => [name === 'percentage' ? `${val}%` : val, name === 'percentage' ? 'Attendance %' : name]}
        />
        <ReferenceLine y={75} stroke="#E11D48" strokeDasharray="4 4" label={{ value: '75% Min', position: 'right', fontSize: 10, fill: '#E11D48' }} />
        <Area type="monotone" dataKey="percentage" stroke="#172F87" strokeWidth={2.4} fill="url(#pctGrad)" dot={{ r: 3, fill: '#14B8C4', stroke: '#172F87' }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function StatusStackedChart({ data = [] }) {
  const formatted = data.map((d) => ({ ...d, shortDate: d.date ? d.date.slice(5) : '' }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={formatted} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
        <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="present" name="Present" stackId="a" fill={COLORS.present} radius={[0, 0, 0, 0]} />
        <Bar dataKey="late" name="Late" stackId="a" fill={COLORS.late} />
        <Bar dataKey="onLeave" name="On Leave" stackId="a" fill={COLORS.onLeave} />
        <Bar dataKey="absent" name="Absent" stackId="a" fill={COLORS.absent} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BatchComparisonChart({ data = [] }) {
  const formatted = data.map((b) => ({
    name: b.batchId,
    fullName: b.batchName,
    attendancePercentage: b.attendancePercentage,
  }));
  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={formatted} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
        <Tooltip
          contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }}
          formatter={(v) => [`${v}%`, 'Attendance']}
          labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
        />
        <ReferenceLine y={75} stroke="#E11D48" strokeDasharray="4 4" />
        <Bar dataKey="attendancePercentage" fill="#172F87" radius={[6, 6, 0, 0]} maxBarSize={52} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DistributionPieChart({ distribution = {} }) {
  const data = [
    { name: 'Present', value: distribution.present || 0, color: COLORS.present },
    { name: 'Late', value: distribution.late || 0, color: COLORS.late },
    { name: 'Absent', value: distribution.absent || 0, color: COLORS.absent },
    { name: 'On Leave', value: distribution.onLeave || 0, color: COLORS.onLeave },
    { name: 'Pending', value: distribution.pending || 0, color: COLORS.pending },
  ].filter((d) => d.value > 0);

  return (
    <ResponsiveContainer width="100%" height={250}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={2}>
          {data.map((entry, idx) => (
            <Cell key={idx} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function AttendanceHeatmap({ data = [] }) {
  if (!data.length) return <p className="text-xs text-slate-500 py-6 text-center">No attendance sessions available.</p>;

  const colorFor = (pct) => {
    if (pct >= 92) return 'bg-emerald-600 text-white';
    if (pct >= 85) return 'bg-emerald-400 text-white';
    if (pct >= 75) return 'bg-amber-300 text-slate-900';
    return 'bg-rose-500 text-white';
  };

  return (
    <div>
      <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2">
        {data.map((d) => (
          <div
            key={d.date}
            className={`rounded-lg p-2.5 text-center transition-transform hover:scale-[1.03] ${colorFor(d.percentage)}`}
            title={`${d.date}: ${d.percentage}% (${d.present + d.late} attended, ${d.absent} absent, ${d.onLeave} leave)`}
          >
            <p className="text-[10px] opacity-90 font-medium">{d.date.slice(5)}</p>
            <p className="text-sm font-bold mt-0.5 tabular-nums">{d.percentage}%</p>
            <p className="text-[9px] opacity-85 mt-0.5">{d.absent} abs</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4 mt-3 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-600" /> ≥92%</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-400" /> 85–91%</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-300" /> 75–84%</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-500" /> &lt;75%</span>
      </div>
    </div>
  );
}

export function AttendanceLineChart({ data = [] }) {
  const formatted = data.map((d) => ({
    ...d,
    shortDate: d.date ? d.date.slice(5) : '',
  }));
  if (!formatted.length) {
    return <p className="text-xs text-slate-500 py-14 text-center">No attendance sessions recorded yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={formatted} margin={{ top: 12, right: 18, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
        <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
        <Tooltip
          contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }}
          formatter={(val, _name, item) => [`${val}% (${item?.payload?.status || ''})`, 'Running Attendance']}
        />
        <ReferenceLine y={75} stroke="#E11D48" strokeDasharray="4 4" label={{ value: '75% Min', position: 'insideTopRight', fontSize: 10, fill: '#E11D48' }} />
        <Line
          type="monotone"
          dataKey="percentage"
          stroke="#172F87"
          strokeWidth={2.5}
          dot={{ r: 4, fill: '#14B8C4', stroke: '#172F87', strokeWidth: 1.5 }}
          activeDot={{ r: 6, fill: '#172F87' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AttendanceProgressRing({ percentage = 0, required = 75, size = 160 }) {
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circ - (clamped / 100) * circ;
  const strokeColor = clamped >= 90 ? '#0D9488' : clamped >= 80 ? '#2563EB' : clamped >= required ? '#D97706' : clamped >= 60 ? '#EA580C' : '#E11D48';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-bold text-slate-900 tabular-nums">{clamped.toFixed(1)}%</span>
        <span className="text-[11px] text-slate-500 mt-0.5">Target {required}%</span>
      </div>
    </div>
  );
}
