import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ShieldCheck, UserCheck, GraduationCap,
  ClipboardCheck, CalendarClock, BarChart3, Bell,
  CheckCircle2, Lock, CalendarOff, History, ChevronDown,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import AnimatedBackground from '../../components/ui/AnimatedBackground';

const FAQS = [
  {
    q: 'How is attendance percentage calculated?',
    a: 'Attendance Percentage = ((Present Days + Late Days) / Countable Working Days) × 100. Holidays, approved leaves, and pending leave dates are excluded from the denominator.',
  },
  {
    q: 'Do approved leaves reduce my attendance percentage?',
    a: 'No. Once a trainer or administrator approves your leave request, those dates are marked On Leave and excluded from countable working days.',
  },
  {
    q: 'Can I cancel a leave request after submitting it?',
    a: 'Yes. Students can cancel any leave request that is still Pending. Approved and rejected requests cannot be modified by students.',
  },
  {
    q: 'Who can approve or reject leave applications?',
    a: 'By default, both the assigned batch trainer and administrators can review leave requests. Administrators can also switch approval authority to Admin-only in Settings.',
  },
  {
    q: 'How does the 75% recovery planner work?',
    a: 'When your attendance drops below 75%, Calibo calculates the exact number of consecutive upcoming classes you need to attend to reach the 75% requirement.',
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F1F4B]">
      <PublicNavbar onSectionClick={scrollTo} />

      {/* 1. HERO — Dark Navy with Animated Calibo Waves & Accent Ring */}
      <section
        className="relative overflow-hidden text-white animate-calibo-mesh"
        style={{
          background: 'linear-gradient(120deg, #091529 0%, #102448 52%, #153573 82%, #0C5A7A 100%)',
        }}
      >
        <AnimatedBackground variant="hero" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F59E6C] mb-4">
              Calibo AI Academy
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.08] tracking-tight text-white">
              Track attendance &amp; leave across every batch
            </h1>
            <p className="text-base sm:text-lg text-slate-300 mt-5 max-w-xl leading-relaxed">
              A centralized attendance, leave approval, and early-warning system built for Calibo AI Academy administrators, trainers, and students.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-8">
              <Link
                to="/login/student"
                className="inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-[#2446C8] hover:bg-[#1E3AA8] text-white text-sm font-medium transition-colors"
              >
                <span>Login</span>
                <span className="w-7 h-7 rounded-full bg-[#EF5A45] flex items-center justify-center">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
              <Link
                to="/register/student"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/25 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                Register
              </Link>
            </div>
          </div>

          <div className="hidden lg:flex lg:col-span-5 justify-end">
            <div className="relative w-80 h-80 flex items-center justify-center">
              <svg viewBox="0 0 320 320" className="w-full h-full animate-calibo-orbit">
                <circle cx="160" cy="160" r="142" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
                <path d="M 160 18 A 142 142 0 0 1 302 160" fill="none" stroke="#EF5A45" strokeWidth="26" />
                <path d="M 18 160 A 142 142 0 0 1 160 18" fill="none" stroke="#2446C8" strokeWidth="26" />
                <path d="M 160 52 A 108 108 0 0 1 268 160" fill="none" stroke="#F59E0B" strokeWidth="18" />
                <path d="M 52 160 A 108 108 0 0 1 160 52" fill="none" stroke="#14B8C4" strokeWidth="18" />
              </svg>
              <div className="absolute w-36 h-36 rounded-full bg-white shadow-2xl p-6 flex items-center justify-center">
                <img src="/calibo-logo.png" alt="Calibo" className="w-full h-full object-contain" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHITE — 3-Step Workflow Wheel + Numbered Cards */}
      <section id="how-it-works" className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1536A6] leading-tight">
                How attendance works at Calibo
              </h2>
              <p className="text-base text-slate-600 mt-4 leading-relaxed">
                Three connected workflows keep every batch accurate from daily roll call through monthly reporting—no spreadsheets or duplicate entries.
              </p>
              <p className="text-sm text-slate-500 mt-3 leading-relaxed">
                Approved leaves automatically update attendance sheets, holidays are excluded from countable days, and every correction is logged for full transparency.
              </p>
            </div>

            <div className="lg:col-span-6 flex justify-center">
              <svg viewBox="0 0 280 280" className="w-64 h-64 sm:w-72 sm:h-72">
                <path d="M140 20 A120 120 0 0 1 244 200 L196 172 A64 64 0 0 0 140 76 Z" fill="#1536A6" />
                <path d="M244 200 A120 120 0 0 1 36 200 L84 172 A64 64 0 0 0 196 172 Z" fill="#F59E0B" />
                <path d="M36 200 A120 120 0 0 1 140 20 L140 76 A64 64 0 0 0 84 172 Z" fill="#0EA5B7" />
                <text x="195" y="102" fill="white" fontSize="22" fontWeight="700" textAnchor="middle">1</text>
                <text x="140" y="236" fill="white" fontSize="22" fontWeight="700" textAnchor="middle">2</text>
                <text x="84" y="102" fill="white" fontSize="22" fontWeight="700" textAnchor="middle">3</text>
                <circle cx="140" cy="140" r="56" fill="#FFFFFF" />
                <text x="140" y="137" fill="#0F1F4B" fontSize="14" fontWeight="700" textAnchor="middle">Calibo</text>
                <text x="140" y="155" fill="#64748B" fontSize="11" fontWeight="500" textAnchor="middle">AI Academy</text>
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-14">
            {[
              {
                num: '1',
                color: 'bg-[#1536A6]',
                title: 'Daily Attendance Marking',
                points: ['One record per student, batch & date', 'Bulk Mark All Present shortcut', 'Approved leaves lock as On Leave'],
              },
              {
                num: '2',
                color: 'bg-[#F59E0B]',
                title: 'Leave Request & Approval',
                points: ['Full-day & half-day leave requests', 'Cancel pending applications anytime', 'Instant status alerts & remarks'],
              },
              {
                num: '3',
                color: 'bg-[#0EA5B7]',
                title: 'Live Insights & Reporting',
                points: ['Automatic 75% target tracking', 'Classes-to-recover planner', 'Daily & monthly CSV exports'],
              },
            ].map((step) => (
              <div key={step.num} className="rounded-2xl border border-slate-200 bg-[#FAFBFD] p-6">
                <div className={`w-9 h-9 rounded-full ${step.color} text-white font-bold text-sm flex items-center justify-center mb-4`}>
                  {step.num}
                </div>
                <h3 className="text-base font-bold text-[#0F1F4B]">{step.title}</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {step.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0EA5B7] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. WARM CREAM — Choose Your Role Portal */}
      <section id="portals" className="bg-[#F7F3EE] py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1536A6]">Who is this portal for?</h2>
          <p className="text-sm text-slate-600 mt-2">Three dedicated workspaces. One unified database.</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-7 flex flex-col justify-between shadow-sm">
              <div>
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#EF5A45] flex items-center justify-center mb-4">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-[#0F1F4B]">Students</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Track your attendance percentage, interactive monthly calendar, apply for leave, and view your recovery plan.
                </p>
              </div>
              <div className="mt-7 flex items-center gap-3">
                <Link to="/login/student" className="inline-flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-[#2446C8] hover:bg-[#1E3AA8] text-white text-xs font-semibold">
                  <span>Student Login</span>
                  <span className="w-6 h-6 rounded-full bg-[#EF5A45] flex items-center justify-center"><ArrowRight className="w-3 h-3" /></span>
                </Link>
                <Link to="/register/student" className="text-xs font-semibold text-[#1536A6] hover:underline">Register</Link>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-7 flex flex-col justify-between shadow-sm">
              <div>
                <div className="w-11 h-11 rounded-xl bg-cyan-50 text-[#0EA5B7] flex items-center justify-center mb-4">
                  <UserCheck className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-[#0F1F4B]">Trainers</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  View assigned batches, mark daily attendance, approve or reject leave applications, and monitor at-risk learners.
                </p>
              </div>
              <div className="mt-7 flex items-center gap-3">
                <Link to="/login/trainer" className="inline-flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-[#2446C8] hover:bg-[#1E3AA8] text-white text-xs font-semibold">
                  <span>Trainer Login</span>
                  <span className="w-6 h-6 rounded-full bg-[#EF5A45] flex items-center justify-center"><ArrowRight className="w-3 h-3" /></span>
                </Link>
                <Link to="/register/trainer" className="text-xs font-semibold text-[#1536A6] hover:underline">Register</Link>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-7 flex flex-col justify-between shadow-sm">
              <div>
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1536A6] flex items-center justify-center mb-4">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-[#0F1F4B]">Administrators</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Oversee all batches, trainers, learners, holidays, academy-wide policies, audit logs, and CSV reports.
                </p>
              </div>
              <div className="mt-7 flex items-center gap-3">
                <Link to="/login/admin" className="inline-flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-[#2446C8] hover:bg-[#1E3AA8] text-white text-xs font-semibold">
                  <span>Admin Login</span>
                  <span className="w-6 h-6 rounded-full bg-[#EF5A45] flex items-center justify-center"><ArrowRight className="w-3 h-3" /></span>
                </Link>
                <Link to="/register/admin" className="text-xs font-semibold text-[#1536A6] hover:underline">Register</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. WHITE — 4 Core Integrity Guarantees */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <h2 className="text-3xl font-bold text-[#1536A6]">Built for accuracy and accountability</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mt-10">
            {[
              { icon: ClipboardCheck, title: 'Zero duplicates', desc: 'Enforces exactly one attendance record per student, batch, and date.' },
              { icon: Lock, title: 'Leave-locked dates', desc: 'Approved leave automatically marks On Leave and protects against overwrites.' },
              { icon: CalendarOff, title: 'Fair calculation', desc: 'Holidays and approved leave are excluded from the countable working days.' },
              { icon: History, title: 'Audited corrections', desc: 'Every attendance edit captures old status, new status, actor, and reason.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title}>
                  <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#1536A6] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F1F4B]">{item.title}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. DEEP NAVY — Policy Highlight + 3 Clean Cards */}
      <section className="bg-[#0F1F5C] text-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#5EEAF4] mb-3">Academy Attendance Standard</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
              Clear rules that keep students on pace
            </h2>
            <p className="text-sm sm:text-base text-blue-100/85 mt-4 leading-relaxed">
              Every cohort tracks against the same transparent policy—with automated early warnings before attendance slips below the minimum requirement.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            {[
              { stat: '75%', label: 'Minimum required attendance threshold across active batches' },
              { stat: '4', label: 'Attendance statuses tracked: Present, Late, Absent & On Leave' },
              { stat: '3', label: 'Role-protected portals for Admin, Trainer & Student workflows' },
            ].map((card) => (
              <div key={card.stat} className="rounded-2xl bg-white text-[#0F1F4B] p-7">
                <p className="text-4xl font-bold text-[#1536A6] tabular-nums">{card.stat}</p>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{card.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. WHITE — Feature Highlights */}
      <section id="features" className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <h2 className="text-3xl font-bold text-[#1536A6]">Everything in one place</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
            {[
              { icon: ClipboardCheck, title: 'Quick Attendance', desc: 'Mark an entire batch in seconds with bulk actions and optional remarks.' },
              { icon: CalendarClock, title: 'Leave Management', desc: 'Submit, review, approve, reject, or cancel requests with full history.' },
              { icon: BarChart3, title: 'Reports & CSV', desc: 'Generate daily, monthly, and individual reports with one-click export.' },
              { icon: Bell, title: 'Smart Reminders', desc: 'In-app alerts for pending marking, leave decisions, and low attendance.' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl border border-slate-200 bg-[#FAFBFD] p-6">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1536A6] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F1F4B]">{f.title}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. ROYAL BLUE CALLOUT BAND */}
      <section className="bg-[#1C3EB8] text-white py-16">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 text-center">
          <p className="text-2xl sm:text-3xl font-medium leading-snug">
            “Consistent attendance builds confident AI practitioners—transparent tracking helps every student stay ahead.”
          </p>
          <Link
            to="/register/student"
            className="mt-8 inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-white text-[#1536A6] text-sm font-semibold hover:bg-blue-50 transition-colors"
          >
            <span>Create Student Account</span>
            <span className="w-7 h-7 rounded-full bg-[#EF5A45] text-white flex items-center justify-center">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>
      </section>

      {/* 8. FAQ ACCORDION */}
      <section id="faq" className="bg-[#F7F3EE] py-20">
        <div className="max-w-4xl mx-auto px-5 sm:px-8">
          <h2 className="text-3xl font-bold text-[#1536A6] mb-8">Frequently asked questions</h2>
          <div className="divide-y divide-slate-300/70 border-y border-slate-300/70">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-base font-semibold text-[#0F1F4B]">{item.q}</span>
                    <ChevronDown className={`w-5 h-5 text-[#1536A6] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-slate-600 leading-relaxed max-w-3xl">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. FINAL CTA */}
      <section className="bg-[#0F1F5C] text-white py-16 text-center px-5">
        <h2 className="text-3xl sm:text-4xl font-bold">Ready to get started?</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/login/student"
            className="inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-white text-[#1536A6] text-sm font-semibold hover:bg-blue-50 transition-colors"
          >
            <span>Open Student Portal</span>
            <span className="w-7 h-7 rounded-full bg-[#EF5A45] text-white flex items-center justify-center">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>
      </section>

      {/* 10. DARK NAVY FOOTER */}
      <footer className="bg-[#0A1628] text-slate-400 text-xs py-12 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 pb-8 border-b border-white/10">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 text-white font-bold text-base mb-2">
              <img src="/calibo-logo.png" alt="Calibo" className="w-6 h-6 rounded-full bg-white p-0.5" />
              <span>Calibo</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Calibo AI Academy Attendance &amp; Leave Management Portal.
            </p>
          </div>
          <div>
            <p className="text-white font-semibold mb-3">Login</p>
            <ul className="space-y-2">
              <li><Link to="/login/admin" className="hover:text-white">Admin Login</Link></li>
              <li><Link to="/login/trainer" className="hover:text-white">Trainer Login</Link></li>
              <li><Link to="/login/student" className="hover:text-white">Student Login</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-white font-semibold mb-3">Register</p>
            <ul className="space-y-2">
              <li><Link to="/register/trainer" className="hover:text-white">Trainer Register</Link></li>
              <li><Link to="/register/student" className="hover:text-white">Student Register</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-white font-semibold mb-3">Explore</p>
            <ul className="space-y-2">
              <li><button onClick={() => scrollTo('how-it-works')} className="hover:text-white">How It Works</button></li>
              <li><button onClick={() => scrollTo('portals')} className="hover:text-white">Role Portals</button></li>
              <li><button onClick={() => scrollTo('faq')} className="hover:text-white">FAQ</button></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row justify-between gap-2 text-slate-500">
          <p>© 2026 Calibo AI Academy. All rights reserved.</p>
          <p>Attendance &amp; Leave System</p>
        </div>
      </footer>
    </div>
  );
}
