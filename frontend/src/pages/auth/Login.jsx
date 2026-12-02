import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Lock, UserPlus, ShieldCheck, Mail, RefreshCw, ArrowLeft, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const Login = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect');

  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP Registration Setup State
  const [registerStep, setRegisterStep] = useState('details'); // 'details' | 'otp'
  const [otp, setOtp] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpExpiresAt, setOtpExpiresAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendingOtp, setResendingOtp] = useState(false);

  useEffect(() => {
    if (registerStep !== 'otp' || !otpExpiresAt) return;
    const updateRemaining = () => {
      const diff = Math.max(0, Math.floor((new Date(otpExpiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [registerStep, otpExpiresAt]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const formatCountdown = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleAuthSuccess = (token, user, isNewRegistration = false) => {
    login(token, user);
    showToast(
      isNewRegistration
        ? `Account created successfully! Welcome to Aurelia, ${user.name}.`
        : `Welcome back, ${user.name}!`,
      'success'
    );

    if (redirectTarget) {
      navigate(redirectTarget);
    } else if (user.role === 'SUPER_ADMIN' || user.role === 'STAFF_ADMIN') {
      navigate('/admin');
    } else if (user.role === 'B2B_CUSTOMER') {
      navigate('/b2b/catalog');
    } else {
      navigate('/account');
    }
  };

  const handleLoginSubmit = async (e, customEmail = null, customPass = null) => {
    if (e) e.preventDefault();
    const loginEmail = customEmail || email;
    const loginPass = customPass || password;

    try {
      setLoading(true);
      const res = await axios.post('/api/auth/login', {
        email: loginEmail,
        password: loginPass,
      });

      if (res.data.success) {
        handleAuthSuccess(res.data.token, res.data.user, false);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Login failed. Check email & password.', 'error', 'Authentication Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtpSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await axios.post('/api/auth/register/request-otp', {
        name,
        email,
        password,
        phone,
      });

      if (res.data.success) {
        setOtpEmail(res.data.email || email.trim().toLowerCase());
        setOtpExpiresAt(res.data.expiresAt);
        setSecondsLeft((res.data.expiresInMinutes || 15) * 60);
        setResendCooldown(res.data.resendCooldownSeconds || 30);
        setOtp('');
        setRegisterStep('otp');
        showToast(res.data.message || 'Verification OTP sent to your email.', 'success', 'OTP Sent');
      }
    } catch (err) {
      const retryAfter = err.response?.data?.retryAfterSeconds;
      if (retryAfter) {
        setResendCooldown(retryAfter);
      }
      showToast(err.response?.data?.message || 'Could not send verification OTP.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      showToast('Please enter the 6-digit numeric OTP sent to your email.', 'warning', 'Invalid OTP');
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post('/api/auth/register/verify-otp', {
        email: otpEmail || email,
        otp: otp.trim(),
      });

      if (res.data.success) {
        handleAuthSuccess(res.data.token, res.data.user, true);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'OTP verification failed.', 'error', 'Verification Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setResendingOtp(true);
      const res = await axios.post('/api/auth/register/resend-otp', {
        email: otpEmail || email,
      });

      if (res.data.success) {
        setOtpExpiresAt(res.data.expiresAt);
        setSecondsLeft((res.data.expiresInMinutes || 15) * 60);
        setResendCooldown(res.data.resendCooldownSeconds || 30);
        setOtp('');
        showToast(res.data.message || 'A new OTP has been sent to your email.', 'success', 'New OTP Sent');
      }
    } catch (err) {
      const retryAfter = err.response?.data?.retryAfterSeconds;
      if (retryAfter) {
        setResendCooldown(retryAfter);
      }
      showToast(err.response?.data?.message || 'Failed to resend OTP.', 'error');
    } finally {
      setResendingOtp(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-serif font-bold text-onyx-900">
          {mode === 'login' ? 'Sign In to Aurelia' : 'Create Retail Account'}
        </h1>
        <p className="text-xs text-gray-500">
          {redirectTarget === '/checkout'
            ? 'Sign in or create an account to proceed with checkout and track your order.'
            : 'Access your account history, saved addresses, and status tracking.'}
        </p>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex bg-beige-200 p-1 rounded-lg text-xs font-semibold">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setRegisterStep('details');
          }}
          className={`flex-1 py-2 rounded-md transition-all ${
            mode === 'login' ? 'bg-onyx-900 text-gold-500 shadow' : 'text-gray-700 hover:text-onyx-900'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => setMode('register')}
          className={`flex-1 py-2 rounded-md transition-all ${
            mode === 'register' ? 'bg-onyx-900 text-gold-500 shadow' : 'text-gray-700 hover:text-onyx-900'
          }`}
        >
          Create Account
        </button>
      </div>

      {/* 1-Click Demo Accounts Quick Login Buttons (Shown in Login mode) */}
      {mode === 'login' && (
        <div className="bg-onyx-900 text-beige-50 p-4 rounded-lg border border-gold-500/30 space-y-2.5">
          <span className="text-[10px] uppercase tracking-widest text-gold-500 font-bold block">
            ⚡ 1-Click Demo Quick Logins
          </span>
          <div className="grid grid-cols-1 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleLoginSubmit(null, 'admin@brandname.com', 'admin123')}
              className="w-full bg-gold-500 text-onyx-950 font-bold py-2 px-3 rounded hover:bg-gold-400 transition-colors flex items-center justify-between"
            >
              <span>Log In as Super Admin</span>
              <span className="text-[10px] font-mono opacity-80">(admin@brandname.com)</span>
            </button>

            <button
              type="button"
              onClick={() => handleLoginSubmit(null, 'elena@example.com', 'user123')}
              className="w-full bg-onyx-800 text-gray-300 font-semibold py-2 px-3 rounded hover:bg-onyx-700 transition-colors flex items-center justify-between border border-gray-700"
            >
              <span>Log In as Retail Customer</span>
              <span className="text-[10px] font-mono opacity-70">(elena@...)</span>
            </button>
          </div>
        </div>
      )}

      {/* Sign In Form */}
      {mode === 'login' ? (
        <form onSubmit={handleLoginSubmit} className="bg-white border border-beige-200 p-6 rounded-lg shadow-sm space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena@example.com"
              className="w-full bg-beige-50 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Password *</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-beige-50 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-gold-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-onyx-900 text-gold-500 font-bold uppercase tracking-widest py-3 rounded hover:bg-gold-500 hover:text-onyx-950 transition-colors flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
          </button>


        </form>
      ) : registerStep === 'details' ? (
        /* Step 1: Account Details & Request OTP */
        <form onSubmit={handleRequestOtpSubmit} className="bg-white border border-beige-200 p-6 rounded-lg shadow-sm space-y-4 text-xs">
          <div className="bg-beige-50 border border-gold-500/30 rounded px-3 py-2 text-[11px] text-gray-600 flex items-center gap-2">
            <Mail className="w-4 h-4 text-gold-600 shrink-0" />
            <span>Step 1 of 2: Enter your details to receive a 6-digit email verification OTP (valid for 15 minutes).</span>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Elena Rostova"
              className="w-full bg-beige-50 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena@example.com"
              className="w-full bg-beige-50 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9812345678"
              className="w-full bg-beige-50 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Password *</label>
            <input
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-beige-50 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-gold-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-onyx-900 text-gold-500 font-bold uppercase tracking-widest py-3 rounded hover:bg-gold-500 hover:text-onyx-950 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Mail className="w-4 h-4" />
            <span>{loading ? 'Sending Verification OTP...' : 'Send Verification OTP'}</span>
          </button>
        </form>
      ) : (
        /* Step 2: Verify 6-Digit Email OTP */
        <form onSubmit={handleVerifyOtpSubmit} className="bg-white border border-beige-200 p-6 rounded-lg shadow-sm space-y-5 text-xs">
          <div className="flex items-center justify-between border-b border-beige-200 pb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-600 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Step 2 of 2: Email Verification
            </span>
            <button
              type="button"
              onClick={() => setRegisterStep('details')}
              className="text-[11px] font-semibold text-gray-500 hover:text-onyx-900 flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Edit Details
            </button>
          </div>

          <div className="bg-onyx-900 text-beige-50 p-4 rounded-lg border border-gold-500/30 space-y-2">
            <p className="text-xs leading-relaxed">
              We sent a 6-digit verification code to{' '}
              <strong className="text-gold-400">{otpEmail || email}</strong>.
            </p>
            <div className="flex items-center justify-between pt-1 border-t border-onyx-800 text-[11px]">
              <span className="text-gray-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-gold-500" />
                OTP Validity:
              </span>
              {secondsLeft > 0 ? (
                <span className="font-mono font-bold text-gold-400">
                  {formatCountdown(secondsLeft)} remaining
                </span>
              ) : (
                <span className="font-semibold text-red-400">
                  Expired (15 min limit) — Request a new OTP
                </span>
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1.5">Enter 6-Digit OTP *</label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="w-full bg-beige-50 border border-gray-300 rounded px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.5em] text-onyx-900 focus:outline-none focus:border-gold-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading || secondsLeft === 0 || otp.length !== 6}
            className="w-full bg-onyx-900 text-gold-500 font-bold uppercase tracking-widest py-3 rounded hover:bg-gold-500 hover:text-onyx-950 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? 'Verifying & Creating Account...' : 'Verify OTP & Create Account'}</span>
          </button>

          <div className="pt-2 border-t border-beige-200 flex items-center justify-between">
            <span className="text-[11px] text-gray-500">Didn&apos;t receive the code or expired?</span>
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resendingOtp || resendCooldown > 0}
              className="text-[11px] font-bold text-gold-600 hover:text-onyx-900 disabled:text-gray-400 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resendingOtp ? 'animate-spin' : ''}`} />
              <span>
                {resendingOtp
                  ? 'Sending...'
                  : resendCooldown > 0
                  ? `Request New OTP (${resendCooldown}s)`
                  : 'Request New OTP'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
