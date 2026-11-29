import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Lock, User, Eye, EyeOff, ShieldCheck, FileCheck2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
  const { login, setupInitialAdmin, isSetupRequired } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!username.trim()) {
      toast.error('Please enter your username');
      return;
    }

    if (!password) {
      toast.error('Please enter your password');
      return;
    }

    if (isSetupRequired) {
      if (password.length < 6) {
        toast.error('Password must be at least 6 characters long');
        return;
      }
      if (password !== confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isSetupRequired) {
        await setupInitialAdmin({ username, password, fullName });
        toast.success('Admin account created! Logging in...');
      } else {
        await login(username, password);
        toast.success('Login successful');
      }
    } catch (err) {
      toast.error(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative min-h-screen w-full flex items-center justify-center p-4 select-none"
      style={{
        backgroundImage: "url('./login-bg.webp')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Background ambient lighting and soft overlay to merge the card with the scene */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#061325]/75 via-[#0b213f]/40 to-[#071322]/70 backdrop-blur-[2px]" />

      {/* Main Centered Login Card - Blended Glassmorphism & Solid Clarity */}
      <div className="relative z-10 w-full max-w-sm sm:max-w-md bg-white/90 backdrop-blur-2xl rounded-3xl shadow-[0_25px_60px_-12px_rgba(5,15,30,0.5)] p-8 sm:p-10 text-slate-800 transition-all duration-300 border border-white/70 ring-1 ring-black/5">
        {/* Brand Header & Logo */}
        <div className="flex flex-col items-center mb-6">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 ring-4 ring-blue-500/10">
              <FileCheck2 className="w-6 h-6 text-white" />
            </div>
            <div className="text-left">
              <h2 className="text-base font-black tracking-tight text-slate-900 leading-tight">
                AL-MADINA TRADERS
              </h2>
              <p className="text-[10px] uppercase tracking-widest font-bold text-slate-500">
                Cheque Management System
              </p>
            </div>
          </div>

          <h3 className="text-xl font-bold text-slate-900 mt-4 tracking-tight">
            Welcome Back
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Sign in to your distributor account
          </p>

          {isSetupRequired && (
            <div className="mt-3 px-3.5 py-1.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-800 text-xs font-semibold shadow-xs">
              Initial Setup: Create Master Administrator Account
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSetupRequired && (
            <div>
              <div className="relative rounded-xl">
                <input
                  type="text"
                  placeholder="Full Name / Business Title"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-100/90 hover:bg-slate-100/95 border border-slate-200/60 focus:border-blue-600 focus:bg-white rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition shadow-2xs"
                />
              </div>
            </div>
          )}

          <div>
            <div className="relative rounded-xl">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="h-4 w-4" />
              </div>
              <input
                type="text"
                required
                autoFocus
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-100/90 hover:bg-slate-100/95 border border-slate-200/60 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition shadow-2xs"
              />
            </div>
          </div>

          <div>
            <div className="relative rounded-xl">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-3 bg-slate-100/90 hover:bg-slate-100/95 border border-slate-200/60 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {isSetupRequired && (
            <div>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100/90 hover:bg-slate-100/95 border border-slate-200/60 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-500/10 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition shadow-2xs"
                />
              </div>
            </div>
          )}

          {/* Professional Blue Sign In Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-3 py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-blue-600/30 flex items-center justify-center space-x-2 transition duration-150 cursor-pointer disabled:opacity-50"
          >
            <span>{submitting ? 'Signing in...' : isSetupRequired ? 'Create Admin Account' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4 text-white" />
          </button>
        </form>

        {/* Secure Login Badge matching Picture 3 bottom */}
        <div className="mt-6 flex items-center justify-center space-x-1.5 text-xs text-slate-400 font-medium">
          <ShieldCheck className="w-4 h-4 text-slate-400" />
          <span>Secure Login</span>
        </div>
      </div>
    </div>
  );
}
