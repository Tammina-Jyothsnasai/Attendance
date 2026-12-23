import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, ArrowRight, ShieldCheck, UserCheck, GraduationCap, Menu, X } from 'lucide-react';

export default function PublicNavbar({ onSectionClick }) {
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(null); // 'login' | 'register' | null
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggle = (name) => setOpenMenu((cur) => (cur === name ? null : name));

  const go = (path) => {
    setOpenMenu(null);
    setMobileOpen(false);
    navigate(path);
  };

  const scrollOrHome = (id) => {
    setOpenMenu(null);
    setMobileOpen(false);
    if (onSectionClick) {
      onSectionClick(id);
    } else {
      navigate(`/#${id}`);
    }
  };

  return (
    <header ref={navRef} className="w-full sticky top-0 z-50 bg-[#0A1628]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4">
        {/* Calibo Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-full bg-white p-1 flex items-center justify-center shadow-sm">
            <img src="/calibo-logo.png" alt="Calibo" className="w-full h-full object-contain" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Calibo</span>
        </Link>

        {/* Center Navigation — Login & Register dropdowns */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200">
          <div className="relative">
            <button
              type="button"
              onClick={() => toggle('login')}
              className="inline-flex items-center gap-1 hover:text-white transition-colors py-1"
            >
              <span>Login</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'login' ? 'rotate-180' : ''}`} />
            </button>

            {openMenu === 'login' && (
              <div className="absolute left-1/2 -translate-x-1/2 mt-3 w-56 rounded-xl bg-white text-slate-800 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.4)] border border-slate-100 p-1.5">
                <button
                  type="button"
                  onClick={() => go('/login/admin')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-blue-50 text-left transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#1536A6] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Admin Login</p>
                    <p className="text-[11px] text-slate-500">Academy administration</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => go('/login/trainer')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-blue-50 text-left transition-colors"
                >
                  <UserCheck className="w-4 h-4 text-[#0EA5B7] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Trainer Login</p>
                    <p className="text-[11px] text-slate-500">Batch &amp; attendance portal</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => go('/login/student')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-blue-50 text-left transition-colors"
                >
                  <GraduationCap className="w-4 h-4 text-[#EF5A45] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Student Login</p>
                    <p className="text-[11px] text-slate-500">Attendance &amp; leave portal</p>
                  </div>
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => toggle('register')}
              className="inline-flex items-center gap-1 hover:text-white transition-colors py-1"
            >
              <span>Register</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'register' ? 'rotate-180' : ''}`} />
            </button>

            {openMenu === 'register' && (
              <div className="absolute left-1/2 -translate-x-1/2 mt-3 w-60 rounded-xl bg-white text-slate-800 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.4)] border border-slate-100 p-1.5">
                <button
                  type="button"
                  onClick={() => go('/register/admin')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-blue-50 text-left transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#1536A6] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Admin Register</p>
                    <p className="text-[11px] text-slate-500">Requires Admin auth code</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => go('/register/trainer')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-blue-50 text-left transition-colors"
                >
                  <UserCheck className="w-4 h-4 text-[#0EA5B7] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Trainer Register</p>
                    <p className="text-[11px] text-slate-500">Create trainer account</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => go('/register/student')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-blue-50 text-left transition-colors"
                >
                  <GraduationCap className="w-4 h-4 text-[#EF5A45] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Student Register</p>
                    <p className="text-[11px] text-slate-500">Create student account</p>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button type="button" onClick={() => scrollOrHome('how-it-works')} className="hover:text-white transition-colors">
            How It Works
          </button>
          <button type="button" onClick={() => scrollOrHome('faq')} className="hover:text-white transition-colors">
            FAQ
          </button>
        </nav>

        {/* Signature Calibo Pill CTA — scrolls to Features (no duplicate login button) */}
        <div className="hidden md:flex items-center">
          <button
            type="button"
            onClick={() => scrollOrHome('features')}
            className="inline-flex items-center gap-3 pl-5 pr-1.5 py-1.5 rounded-full bg-[#2446C8] hover:bg-[#1E3AA8] text-white text-sm font-medium transition-colors shadow-sm"
          >
            <span>Explore Features</span>
            <span className="w-8 h-8 rounded-full bg-[#EF5A45] flex items-center justify-center">
              <ArrowRight className="w-4 h-4 text-white" />
            </span>
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0D1E3B] border-t border-white/10 px-5 py-4 space-y-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">Login</p>
            <div className="grid grid-cols-1 gap-1.5">
              <button onClick={() => go('/login/admin')} className="text-left px-3 py-2 rounded-lg bg-white/5 text-sm text-white hover:bg-white/10">Admin Login</button>
              <button onClick={() => go('/login/trainer')} className="text-left px-3 py-2 rounded-lg bg-white/5 text-sm text-white hover:bg-white/10">Trainer Login</button>
              <button onClick={() => go('/login/student')} className="text-left px-3 py-2 rounded-lg bg-white/5 text-sm text-white hover:bg-white/10">Student Login</button>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">Register</p>
            <div className="grid grid-cols-1 gap-1.5">
              <button onClick={() => go('/register/admin')} className="text-left px-3 py-2 rounded-lg bg-white/5 text-sm text-white hover:bg-white/10">Admin Register</button>
              <button onClick={() => go('/register/trainer')} className="text-left px-3 py-2 rounded-lg bg-white/5 text-sm text-white hover:bg-white/10">Trainer Register</button>
              <button onClick={() => go('/register/student')} className="text-left px-3 py-2 rounded-lg bg-white/5 text-sm text-white hover:bg-white/10">Student Register</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
