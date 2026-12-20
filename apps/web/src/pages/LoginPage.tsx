import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Info, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Button, Input, Select } from '@/components/ui';
import { ALL_ROLES, ROLE_DEFINITIONS, useRole, type PortalRole } from '@/lib/roleContext';

const ROLE_OPTIONS = ALL_ROLES.map((r) => ({ label: r.label, value: r.id }));

export function LoginPage() {
  const navigate = useNavigate();
  const { role: activeRole, setRole: setActiveRole } = useRole();
  const [role, setRole] = useState<PortalRole>(activeRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid institutional email address.';
    }
    if (password.trim().length < 6) {
      nextErrors.password = 'Enter at least 6 characters to preview validation.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setActiveRole(role);
    window.setTimeout(() => {
      setSubmitting(false);
      navigate(ROLE_DEFINITIONS[role].homePath);
    }, 250);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-surface-canvas">
      {/* Left Institutional Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-navy p-10 text-white border-r border-navy-800">
        <div>
          <Link to="/" className="inline-block rounded-lg">
            <BrandLogo tone="dark" />
          </Link>

          <div className="mt-16 space-y-5 max-w-md">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-200 ring-1 ring-inset ring-white/20">
              Authorized Personnel Console
            </span>
            <h1 className="text-3xl font-bold tracking-tight leading-tight">
              Secure examination lifecycle governance.
            </h1>
            <p className="text-sm leading-6 text-slate-300">
              Manage application cycles, oversee centre allocation queues, verify scanned scripts,
              and publish normalised examination results with full audit traceability.
            </p>
          </div>

          <div className="mt-10 space-y-3 max-w-md">
            {[
              'Role-segregated access design (Admin, Centre, Evaluation)',
              'Isolated databases per microservice domain',
              'Structured request-ID correlation across services',
            ].map((point) => (
              <div key={point} className="flex items-start gap-2.5 text-[13px] text-slate-300">
                <ShieldCheck className="h-4 w-4 text-brand-200 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10 pt-5 text-xs text-slate-400">
          PARIKSHAHUB · Phase 1 UI Foundation · Algohire Technologies Assessment
        </div>
      </aside>

      {/* Right Sign-In Form */}
      <main className="lg:col-span-7 flex flex-col justify-center px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <BrandLogo tone="light" />
            </Link>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-500 hover:text-navy transition-colors mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </Link>

          <div className="rounded-2xl border border-surface-border bg-white p-7 sm:p-8 shadow-card">
            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-navy">Sign in to PARIKSHAHUB</h2>
              <p className="mt-1 text-[13px] text-navy-500">
                Enter any valid email and password format to enter the Phase 1 dashboard preview.
              </p>
            </div>

            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs text-brand-800">
              <Info className="h-4 w-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Authentication is not wired to a backend yet (Phase 1 UI design only). Real
                JWT/session authentication will be introduced in Phase 2.
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Select
                label="Portal Role"
                value={role}
                onChange={(e) => setRole(e.target.value as PortalRole)}
                options={ROLE_OPTIONS}
              />

              <Input
                label="Official Email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="officer@parikshahub.gov.in"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                error={errors.email}
                leftIcon={<Mail className="h-4 w-4" />}
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                error={errors.password}
                leftIcon={<Lock className="h-4 w-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="p-1 text-navy-500 hover:text-navy rounded transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs text-navy-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
                  />
                  Keep session active (UI preview)
                </label>
                <span className="text-xs font-medium text-navy-400">SSO (Phase 2)</span>
              </div>

              <Button
                type="submit"
                size="lg"
                isLoading={submitting}
                className="w-full mt-2"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Continue to Dashboard Preview
              </Button>
            </form>
          </div>

          <p className="mt-5 text-center text-xs text-navy-500">
            Want to inspect the interface immediately?{' '}
            <Link to="/dashboard" className="font-medium text-brand hover:underline">
              Skip to Dashboard Preview
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
