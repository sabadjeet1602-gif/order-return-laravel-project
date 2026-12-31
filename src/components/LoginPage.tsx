import {AlertCircle, CheckCircle2, Eye, EyeOff, Lock, ShieldCheck, UserCheck} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import type {AuthFieldErrors, AuthStatusResponse, AuthUser} from '../types/auth';

interface LoginPageProps {
  authStatus: AuthStatusResponse | null;
  statusLoading: boolean;
  onAuthenticated: (token: string, user: AuthUser, message?: string) => void;
  onRefreshStatus: () => Promise<void>;
}

type AuthPortalTab = 'client' | 'owner';
type ClientMode = 'login' | 'register' | 'forgot';
type OwnerMode = 'login' | 'forgot';

export function LoginPage({
  authStatus,
  statusLoading,
  onAuthenticated,
  onRefreshStatus,
}: LoginPageProps) {
  const [activeTab, setActiveTab] = useState<AuthPortalTab>('client');
  const [clientMode, setClientMode] = useState<ClientMode>('login');
  const [ownerMode, setOwnerMode] = useState<OwnerMode>('login');

  // Client fields
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientPassword, setClientPassword] = useState('');
  const [clientConfirm, setClientConfirm] = useState('');

  // Owner fields
  const [ownerName, setOwnerName] = useState('Store Owner');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerConfirm, setOwnerConfirm] = useState('');
  const [ownerRecoveryKey, setOwnerRecoveryKey] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [formBanner, setFormBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authStatus?.ownerEmailHint && !ownerEmail) {
      setOwnerEmail(authStatus.ownerEmailHint);
    }
  }, [authStatus, ownerEmail]);

  const clearFeedback = () => {
    setErrors({});
    setFormBanner(null);
    setSuccessBanner(null);
  };

  const handleTabSwitch = (tab: AuthPortalTab) => {
    setActiveTab(tab);
    setOwnerMode('login');
    setShowPassword(false);
    clearFeedback();
  };

  const handleClientModeSwitch = (mode: ClientMode) => {
    setClientMode(mode);
    setShowPassword(false);
    clearFeedback();
  };

  const handleOwnerModeSwitch = (mode: OwnerMode) => {
    setOwnerMode(mode);
    setShowPassword(false);
    clearFeedback();
  };

  const handleClientSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setSubmitting(true);

    try {
      const endpoint =
        clientMode === 'login'
          ? '/api/auth/client/login'
          : clientMode === 'register'
          ? '/api/auth/client/register'
          : '/api/auth/client/forgot-password';
      const payload =
        clientMode === 'login'
          ? {email: clientEmail, password: clientPassword}
          : clientMode === 'register'
          ? {
              name: clientName,
              email: clientEmail,
              phone: clientPhone,
              password: clientPassword,
              confirm_password: clientConfirm,
            }
          : {
              email: clientEmail,
              phone: clientPhone,
              password: clientPassword,
              confirm_password: clientConfirm,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrors(data.errors ?? {});
        setFormBanner(data.message || 'Unable to authenticate client account.');
        return;
      }

      if (clientMode === 'forgot') {
        setClientMode('login');
        setClientPassword('');
        setClientConfirm('');
        setShowPassword(false);
        setSuccessBanner(
          data.message || 'Your password has been reset. You can now sign in.'
        );
        return;
      }

      onAuthenticated(data.token, data.user, data.message);
    } catch {
      setFormBanner('Network error while connecting to authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOwnerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setSubmitting(true);

    const isFirstRunSetup = authStatus && !authStatus.ownerConfigured;
    const isOwnerForgot = ownerMode === 'forgot';

    try {
      const endpoint = isOwnerForgot
        ? '/api/auth/owner/forgot-password'
        : isFirstRunSetup
        ? '/api/auth/owner/setup'
        : '/api/auth/owner/login';
      const payload = isOwnerForgot
        ? {
            email: ownerEmail,
            recovery_key: ownerRecoveryKey,
            password: ownerPassword,
            confirm_password: ownerConfirm,
          }
        : isFirstRunSetup
        ? {
            name: ownerName,
            email: ownerEmail,
            password: ownerPassword,
            confirm_password: ownerConfirm,
          }
        : {
            email: ownerEmail,
            password: ownerPassword,
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrors(data.errors ?? {});
        setFormBanner(data.message || 'Unable to authenticate owner account.');
        if (res.status === 409) {
          await onRefreshStatus();
        }
        return;
      }

      if (isOwnerForgot) {
        setOwnerMode('login');
        setOwnerPassword('');
        setOwnerConfirm('');
        setOwnerRecoveryKey('');
        setShowPassword(false);
        setSuccessBanner(
          data.message || 'Your owner password has been reset. You can now sign in.'
        );
        return;
      }

      await onRefreshStatus();
      onAuthenticated(data.token, data.user, data.message);
    } catch {
      setFormBanner('Network error while connecting to authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  const allErrors = Object.values(errors).flat().filter(Boolean);

  const inputClass = (field: string) =>
    `w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
      errors[field]?.length
        ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
        : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-10 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          ORDER RETURN
        </span>
        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          India RMA & Refund Portal (INR ₹)
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Info Panel */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                Order Return & Refund Portal
              </h1>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Sign in to manage Indian customer return requests, reverse pickup couriers, and instant ₹ refund settlements.
              </p>

              <div className="mt-8 space-y-5 pt-6 border-t border-slate-200">
                <div className="flex items-start gap-3">
                  <UserCheck className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Client Portal</h2>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Submit return requests with +91 mobile and 6-digit PIN code verification, track courier pickups, and edit pending RMAs.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-slate-800 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Owner Portal</h2>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Full administrative control over all return records, inspection approvals, ₹ refund payouts, deletions, and Laravel Blade templates.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-200 text-xs text-slate-500">
              Sessions use signed Bearer tokens held strictly in memory with server-side role verification.
            </div>
          </section>

          {/* Right Auth Form Card */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col justify-center">
            {/* Role Switcher */}
            <div
              role="tablist"
              aria-label="Select login role"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg mb-6"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'client'}
                onClick={() => handleTabSwitch('client')}
                className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'client'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Client Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'owner'}
                onClick={() => handleTabSwitch('owner')}
                className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'owner'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Owner Login
              </button>
            </div>

            {successBanner && (
              <div
                role="status"
                className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{successBanner}</span>
              </div>
            )}

            {(formBanner || allErrors.length > 0) && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
              >
                <div className="flex items-center gap-2 font-semibold text-red-900">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{formBanner || 'Please fix the errors below.'}</span>
                </div>
                {allErrors.length > 0 && (
                  <ul className="mt-2 list-disc list-inside space-y-0.5 text-red-700">
                    {allErrors.map((err, i) => (
                      <li key={`${err}-${i}`}>{err}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'client' ? (
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      {clientMode === 'login'
                        ? 'Client Sign In'
                        : clientMode === 'register'
                        ? 'Create Client Account'
                        : 'Reset Client Password'}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {clientMode === 'login'
                        ? 'Access your submitted return requests and refund status.'
                        : clientMode === 'register'
                        ? 'Register with your email and +91 mobile number to initiate returns.'
                        : 'Verify your registered email and +91 mobile number to set a new password.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleClientModeSwitch(clientMode === 'login' ? 'register' : 'login')
                    }
                    className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
                  >
                    {clientMode === 'login' ? 'Create Account' : 'Back to Sign In'}
                  </button>
                </div>

                <form onSubmit={handleClientSubmit} noValidate className="space-y-4">
                  {clientMode === 'register' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="client-name"
                          className="block text-sm font-medium text-slate-700 mb-1"
                        >
                          Full Name <span className="text-red-600">*</span>
                        </label>
                        <input
                          id="client-name"
                          type="text"
                          placeholder="e.g. Ananya Deshmukh"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className={inputClass('name')}
                        />
                        {errors.name?.[0] && (
                          <p className="mt-1 text-xs text-red-600">{errors.name[0]}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="client-phone"
                          className="block text-sm font-medium text-slate-700 mb-1"
                        >
                          Mobile Number (+91) <span className="text-red-600">*</span>
                        </label>
                        <div className="flex">
                          <span className="inline-flex items-center px-2.5 rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 text-xs font-mono text-slate-600">
                            +91
                          </span>
                          <input
                            id="client-phone"
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="9820451290"
                            value={clientPhone}
                            onChange={(e) => setClientPhone(e.target.value)}
                            className={`w-full rounded-r-lg border px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 ${
                              errors.phone?.length
                                ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
                                : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                            }`}
                          />
                        </div>
                        {errors.phone?.[0] && (
                          <p className="mt-1 text-xs text-red-600">{errors.phone[0]}</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="client-email"
                      className="block text-sm font-medium text-slate-700 mb-1"
                    >
                      Client Email <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="client-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.in"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className={inputClass('email')}
                    />
                    {errors.email?.[0] && (
                      <p className="mt-1 text-xs text-red-600">{errors.email[0]}</p>
                    )}
                  </div>

                  {clientMode === 'forgot' && (
                    <div>
                      <label
                        htmlFor="client-reset-phone"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Registered Mobile Number (+91) <span className="text-red-600">*</span>
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-2.5 rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 text-xs font-mono text-slate-600">
                          +91
                        </span>
                        <input
                          id="client-reset-phone"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          placeholder="9820451290"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          className={`w-full rounded-r-lg border px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 ${
                            errors.phone?.length
                              ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
                              : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                          }`}
                        />
                      </div>
                      {errors.phone?.[0] && (
                        <p className="mt-1 text-xs text-red-600">{errors.phone[0]}</p>
                      )}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="client-password"
                        className="block text-sm font-medium text-slate-700"
                      >
                        {clientMode === 'forgot' ? 'New Password' : 'Password'}{' '}
                        <span className="text-red-600">*</span>
                      </label>
                      {clientMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => handleClientModeSwitch('forgot')}
                          className="text-xs font-medium text-blue-700 hover:text-blue-900"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="client-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          clientMode === 'login' ? 'current-password' : 'new-password'
                        }
                        placeholder={
                          clientMode === 'login'
                            ? 'Enter your password'
                            : 'Minimum 6 characters'
                        }
                        value={clientPassword}
                        onChange={(e) => setClientPassword(e.target.value)}
                        className={`${inputClass('password')} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {errors.password?.[0] && (
                      <p className="mt-1 text-xs text-red-600">{errors.password[0]}</p>
                    )}
                  </div>

                  {(clientMode === 'register' || clientMode === 'forgot') && (
                    <div>
                      <label
                        htmlFor="client-confirm"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        {clientMode === 'forgot' ? 'Confirm New Password' : 'Confirm Password'}{' '}
                        <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="client-confirm"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        value={clientConfirm}
                        onChange={(e) => setClientConfirm(e.target.value)}
                        className={inputClass('confirm_password')}
                      />
                      {errors.confirm_password?.[0] && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.confirm_password[0]}
                        </p>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {submitting
                      ? clientMode === 'login'
                        ? 'Signing In...'
                        : clientMode === 'register'
                        ? 'Creating Account...'
                        : 'Resetting Password...'
                      : clientMode === 'login'
                      ? 'Sign In as Client'
                      : clientMode === 'register'
                      ? 'Create Client Account'
                      : 'Reset Client Password'}
                  </button>
                </form>

                {clientMode === 'forgot' ? (
                  <p className="mt-4 text-xs text-slate-500 leading-relaxed">
                    Enter the email and 10-digit +91 mobile number used during registration. Your new password is hashed on the server with scrypt.
                  </p>
                ) : (
                  <p className="mt-4 text-xs text-slate-500 leading-relaxed">
                    New client? Click <span className="font-medium text-slate-700">Create Account</span> to register. Registering with a sample customer email (such as <span className="font-mono text-slate-700">ananya.deshmukh@example.in</span>) displays their existing returns, or any new email starts a fresh return history.
                  </p>
                )}
              </div>
            ) : statusLoading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Checking owner configuration...
              </div>
            ) : authStatus && !authStatus.ownerConfigured ? (
              <div>
                <div className="mb-5">
                  <div className="flex items-center gap-2 text-slate-900">
                    <Lock className="w-4 h-4 text-blue-700" aria-hidden="true" />
                    <h2 className="font-display text-xl font-semibold">
                      First-Run Owner Setup
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    No owner password is set yet. Claim your portal Owner account below (hashed with scrypt on the server and locked once claimed).
                  </p>
                </div>

                <form onSubmit={handleOwnerSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="owner-setup-name"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Owner Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="owner-setup-name"
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        className={inputClass('name')}
                      />
                      {errors.name?.[0] && (
                        <p className="mt-1 text-xs text-red-600">{errors.name[0]}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="owner-setup-email"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Owner Email <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="owner-setup-email"
                        type="email"
                        placeholder="owner@store.in"
                        value={ownerEmail}
                        onChange={(e) => setOwnerEmail(e.target.value)}
                        className={inputClass('email')}
                      />
                      {errors.email?.[0] && (
                        <p className="mt-1 text-xs text-red-600">{errors.email[0]}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="owner-setup-password"
                      className="block text-sm font-medium text-slate-700 mb-1"
                    >
                      Set Owner Password <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="owner-setup-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Minimum 6 characters"
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        className={`${inputClass('password')} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {errors.password?.[0] && (
                      <p className="mt-1 text-xs text-red-600">{errors.password[0]}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="owner-setup-confirm"
                      className="block text-sm font-medium text-slate-700 mb-1"
                    >
                      Confirm Owner Password <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="owner-setup-confirm"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Re-enter owner password"
                      value={ownerConfirm}
                      onChange={(e) => setOwnerConfirm(e.target.value)}
                      className={inputClass('confirm_password')}
                    />
                    {errors.confirm_password?.[0] && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.confirm_password[0]}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {submitting ? 'Setting Up Owner...' : 'Claim Owner Account & Sign In'}
                  </button>
                </form>
              </div>
            ) : ownerMode === 'forgot' ? (
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <div className="flex items-center gap-2 text-slate-900">
                      <Lock className="w-4 h-4 text-slate-800" aria-hidden="true" />
                      <h2 className="font-display text-xl font-semibold">
                        Owner Password Recovery
                      </h2>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Recover access to the store owner account securely.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOwnerModeSwitch('login')}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
                  >
                    Back to Sign In
                  </button>
                </div>

                {authStatus?.ownerEnvManaged ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
                    <p>
                      This Owner account is protected by the{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        OWNER_PASSCODE
                      </span>{' '}
                      environment secret and cannot be reset from the login screen.
                    </p>
                    {authStatus.ownerEmailHint && (
                      <p>
                        Owner ID:{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {authStatus.ownerEmailHint}
                        </span>
                      </p>
                    )}
                    <p>
                      To change your password, open{' '}
                      <span className="font-semibold text-slate-900">
                        Settings &rarr; Secrets
                      </span>
                      , update{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        OWNER_PASSCODE
                      </span>
                      , and sign in with the new passcode.
                    </p>
                  </div>
                ) : authStatus?.ownerRecoveryConfigured ? (
                  <form onSubmit={handleOwnerSubmit} noValidate className="space-y-4">
                    <div>
                      <label
                        htmlFor="owner-reset-email"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Owner Email <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="owner-reset-email"
                        type="email"
                        autoComplete="email"
                        placeholder="owner@store.in"
                        value={ownerEmail}
                        onChange={(e) => setOwnerEmail(e.target.value)}
                        className={inputClass('email')}
                      />
                      {errors.email?.[0] && (
                        <p className="mt-1 text-xs text-red-600">{errors.email[0]}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="owner-recovery-key"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Owner Recovery Key <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="owner-recovery-key"
                        type="password"
                        autoComplete="off"
                        placeholder="Enter OWNER_RECOVERY_KEY"
                        value={ownerRecoveryKey}
                        onChange={(e) => setOwnerRecoveryKey(e.target.value)}
                        className={inputClass('recovery_key')}
                      />
                      {errors.recovery_key?.[0] && (
                        <p className="mt-1 text-xs text-red-600">{errors.recovery_key[0]}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="owner-reset-password"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        New Owner Password <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id="owner-reset-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Minimum 6 characters"
                          value={ownerPassword}
                          onChange={(e) => setOwnerPassword(e.target.value)}
                          className={`${inputClass('password')} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {errors.password?.[0] && (
                        <p className="mt-1 text-xs text-red-600">{errors.password[0]}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="owner-reset-confirm"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Confirm New Password <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="owner-reset-confirm"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        value={ownerConfirm}
                        onChange={(e) => setOwnerConfirm(e.target.value)}
                        className={inputClass('confirm_password')}
                      />
                      {errors.confirm_password?.[0] && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.confirm_password[0]}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {submitting ? 'Resetting Password...' : 'Reset Owner Password'}
                    </button>
                  </form>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
                    <p>
                      No recovery key is configured yet. To protect owner access, password resets cannot be performed with email alone.
                    </p>
                    {authStatus?.ownerEmailHint && (
                      <p>
                        Owner ID:{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {authStatus.ownerEmailHint}
                        </span>
                      </p>
                    )}
                    <p>
                      Set{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        OWNER_PASSCODE
                      </span>{' '}
                      (to sign in directly) or{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        OWNER_RECOVERY_KEY
                      </span>{' '}
                      (to enable in-app resets) in{' '}
                      <span className="font-semibold text-slate-900">
                        Settings &rarr; Secrets
                      </span>
                      .
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="mb-5">
                  <div className="flex items-center gap-2 text-slate-900">
                    <Lock className="w-4 h-4 text-slate-800" aria-hidden="true" />
                    <h2 className="font-display text-xl font-semibold">Owner Sign In</h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Sign in with your store owner credentials to manage all return records, approvals, and Laravel Blade exports.
                  </p>
                </div>

                <form onSubmit={handleOwnerSubmit} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="owner-email"
                      className="block text-sm font-medium text-slate-700 mb-1"
                    >
                      Owner Email <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="owner-email"
                      type="email"
                      autoComplete="email"
                      placeholder="owner@store.in"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      className={inputClass('email')}
                    />
                    {errors.email?.[0] && (
                      <p className="mt-1 text-xs text-red-600">{errors.email[0]}</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="owner-password"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Owner Password <span className="text-red-600">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleOwnerModeSwitch('forgot')}
                        className="text-xs font-medium text-blue-700 hover:text-blue-900"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="owner-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter owner password"
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        className={`${inputClass('password')} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {errors.password?.[0] && (
                      <p className="mt-1 text-xs text-red-600">{errors.password[0]}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {submitting ? 'Verifying...' : 'Sign In as Owner'}
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
