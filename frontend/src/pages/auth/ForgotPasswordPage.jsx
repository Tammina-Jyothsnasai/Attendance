import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import api, { extractError } from '../../api/client';
import { Button, Input } from '../../components/ui';
import AnimatedBackground from '../../components/ui/AnimatedBackground';
import PublicNavbar from '../../components/layout/PublicNavbar';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      setMessage(res.data.message);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <div
        className="flex-1 relative overflow-hidden flex items-center justify-center lg:justify-end px-4 sm:px-8 lg:pr-16 xl:pr-24 py-10"
        style={{
          background: 'linear-gradient(150deg, #0D1E75 0%, #1436A6 52%, #0E7C9B 100%)',
        }}
      >
        <div
          className="hidden lg:block absolute inset-0 bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: 'url(/calibo-auth-bg.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'left center',
          }}
        />
        <AnimatedBackground variant="auth" />
        <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-[0_24px_60px_-18px_rgba(6,20,82,0.45)] border border-white/80 p-7 sm:p-8 animate-calibo-fade-up">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1536A6] flex items-center justify-center mb-4">
            <Mail className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-semibold text-[#0F1F4B]">Reset your password</h2>
          <p className="text-xs text-slate-500 mt-1">
            Enter your registered email address to request a password reset.
          </p>

          {message ? (
            <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <p className="leading-relaxed">{message}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@calibo.com"
                error={error}
              />
              <Button type="submit" loading={loading} className="w-full !bg-[#1536A6] hover:!bg-[#0B1E6B]">
                Send reset request
              </Button>
            </form>
          )}

          <Link
            to="/login/student"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#1536A6]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
