import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, Lock, Mail, User, ArrowRight } from 'lucide-react';
import { Button } from '../components/Button';
import { useAuth } from '../hooks/useAuth';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      await register({ fullName, email, password, confirmPassword });
      navigate('/login', {
        replace: true,
        state: { registeredEmail: email, registeredMessage: 'Account created! Please sign in with your credentials.' },
      });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-lavender flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/80 shadow-xl overflow-hidden">
        <div className="bg-navy px-6 py-6 text-white flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-purple flex items-center justify-center shrink-0">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              Transit<span className="text-cyan">IQ</span>
            </h1>
            <p className="text-xs text-white/65">Create your TransitIQ account</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Full Name</span>
            <div className="relative">
              <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Hari Krishnan"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
                required
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Email Address</span>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="analyst@transitiq.io"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
                required
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Password (min 8 characters)</span>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
                required
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Confirm Password</span>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-lavender-soft/40 text-navy focus:outline-none focus:ring-2 focus:ring-purple/30"
                required
              />
            </div>
          </label>

          <Button type="submit" variant="primary" className="w-full py-2.5" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
            <ArrowRight className="h-4 w-4" />
          </Button>

          <p className="text-xs text-center text-slate-500 pt-2">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-purple hover:text-purple-dark">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
