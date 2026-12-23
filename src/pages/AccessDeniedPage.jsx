import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '../components/Button';

export function AccessDeniedPage() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/80 shadow-lg p-8 text-center space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-navy">Administrator Access Required</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Your account has standard <strong className="text-navy">USER</strong> permissions.
          Administrative operations (Fleet Management, Fleet Optimizer, Scenario Simulator, and
          System Settings) require an <strong className="text-purple">ADMIN</strong> role.
        </p>
        <div className="pt-2">
          <Link to="/">
            <Button variant="primary" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
