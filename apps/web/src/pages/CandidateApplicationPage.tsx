import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui';
import {
  ApiRequestError,
  registerCandidate,
  submitApplication,
  type CandidateCategory,
  type Gender,
  type PublicCandidateResponse,
  type SubmittedApplicationResponse,
} from '@/lib/applicationApi';

const DISTRICT_OPTIONS = [
  { label: 'Select district…', value: '' },
  { label: 'Pune (MH-PUN)', value: 'MH-PUN' },
  { label: 'Mumbai Suburban (MH-MUM)', value: 'MH-MUM' },
  { label: 'Nagpur (MH-NGP)', value: 'MH-NGP' },
  { label: 'Bengaluru Urban (KA-BLR)', value: 'KA-BLR' },
  { label: 'Hyderabad (TS-HYD)', value: 'TS-HYD' },
  { label: 'Chennai (TN-MAA)', value: 'TN-MAA' },
  { label: 'New Delhi (DL-NDL)', value: 'DL-NDL' },
  { label: 'Lucknow (UP-LKO)', value: 'UP-LKO' },
  { label: 'Jaipur (RJ-JAI)', value: 'RJ-JAI' },
  { label: 'Ahmedabad (GJ-AMD)', value: 'GJ-AMD' },
];

const DISTRICT_LABELS = new Map(DISTRICT_OPTIONS.map((o) => [o.value, o.label.split(' (')[0]!]));

export function CandidateApplicationPage() {
  const [step, setStep] = useState<'candidate' | 'application' | 'done'>('candidate');
  const [candidate, setCandidate] = useState<PublicCandidateResponse | null>(null);
  const [submittedApp, setSubmittedApp] = useState<SubmittedApplicationResponse | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<{ title: string; message: string } | null>(null);

  // Step 1: Candidate registration form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1999-05-14');
  const [gender, setGender] = useState<Gender>('UNDISCLOSED');
  const [category, setCategory] = useState<CandidateCategory>('GENERAL');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Step 2: Application submission form state
  const [examCycleCode, setExamCycleCode] = useState('CSE-2026');
  const [pref1, setPref1] = useState('MH-PUN');
  const [pref2, setPref2] = useState('KA-BLR');
  const [pref3, setPref3] = useState('TS-HYD');
  const [isPwbd, setIsPwbd] = useState(false);
  const [requiresGroundFloor, setRequiresGroundFloor] = useState(false);
  const [requiresScribe, setRequiresScribe] = useState(false);
  const [applyFeeWaiver, setApplyFeeWaiver] = useState(false);
  const [waiverReason, setWaiverReason] = useState('');
  const [waiverCode, setWaiverCode] = useState('');

  const handleCandidateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError(null);

    if (!fullName.trim() || !email.trim() || !phone.trim() || !addressLine1.trim() || !city.trim() || !stateName.trim() || !/^\d{6}$/.test(postalCode.trim())) {
      setApiError({
        title: 'Validation error',
        message: 'Complete all required candidate profile fields (postal code must be 6 digits).',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await registerCandidate({
        email: email.trim(),
        phone: phone.trim(),
        profile: {
          fullName: fullName.trim(),
          dateOfBirth,
          gender,
          category,
          nationality: 'Indian',
          addressLine1: addressLine1.trim(),
          city: city.trim(),
          state: stateName.trim(),
          postalCode: postalCode.trim(),
        },
      });
      setCandidate(created);
      setStep('application');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setApiError({
          title: err.statusCode === 503 ? 'PostgreSQL database not connected' : `Request failed (${err.code})`,
          message: err.message,
        });
      } else {
        setApiError({ title: 'Unexpected error', message: 'Failed to register candidate.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplicationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApiError(null);

    if (!candidate) {
      setStep('candidate');
      return;
    }

    const distinct = new Set([pref1, pref2, pref3].filter(Boolean));
    if (!pref1 || !pref2 || !pref3 || distinct.size !== 3) {
      setApiError({
        title: 'Validation error',
        message: 'Please select 3 distinct examination district preferences.',
      });
      return;
    }

    if (applyFeeWaiver && (!waiverReason.trim() || !waiverCode.trim())) {
      setApiError({
        title: 'Validation error',
        message: 'Provide both a waiver reason and authority code when requesting a full fee waiver.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const app = await submitApplication({
        candidateId: candidate.id,
        examCycleCode,
        preferences: [
          { preferenceOrder: 1, districtCode: pref1, districtName: DISTRICT_LABELS.get(pref1) ?? pref1 },
          { preferenceOrder: 2, districtCode: pref2, districtName: DISTRICT_LABELS.get(pref2) ?? pref2 },
          { preferenceOrder: 3, districtCode: pref3, districtName: DISTRICT_LABELS.get(pref3) ?? pref3 },
        ],
        accessibility: {
          isPwbd,
          requiresGroundFloor,
          requiresScribe,
          requiresExtraTime: isPwbd,
        },
        ...(applyFeeWaiver
          ? { feeWaiver: { reason: waiverReason.trim(), waiverCode: waiverCode.trim().toUpperCase() } }
          : {}),
      });
      setSubmittedApp(app);
      setStep('done');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setApiError({
          title: err.statusCode === 503 ? 'PostgreSQL database not connected' : `Request failed (${err.code})`,
          message: err.message,
        });
      } else {
        setApiError({ title: 'Unexpected error', message: 'Failed to submit application.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">
            Candidate Registration & Application
          </h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Wired directly to <code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs font-mono">application-service</code> APIs.
            No mock data is returned on failure.
          </p>
        </div>
        <Badge variant="primary" dot>
          Live API Form
        </Badge>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border ${
            step === 'candidate'
              ? 'border-brand bg-brand-50 text-brand-700'
              : 'border-green-200 bg-success-50 text-success-700'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          1. Candidate Profile
        </div>
        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border ${
            step === 'application'
              ? 'border-brand bg-brand-50 text-brand-700'
              : step === 'done'
                ? 'border-green-200 bg-success-50 text-success-700'
                : 'border-surface-border bg-white text-navy-500'
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          2. Application & Fee
        </div>
        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border ${
            step === 'done'
              ? 'border-green-200 bg-success-50 text-success-700'
              : 'border-surface-border bg-white text-navy-500'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          3. Confirmation
        </div>
      </div>

      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-danger-700"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="text-[13px]">
            <p className="font-semibold">{apiError.title}</p>
            <p className="mt-0.5">{apiError.message}</p>
          </div>
        </div>
      )}

      {step === 'candidate' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Step 1 — Register Candidate</CardTitle>
              <CardDescription>
                Calls <code className="font-mono text-[11px]">POST /api/candidates</code> with strict Zod validation and transactional outbox publishing.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleCandidateSubmit(e)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Ananya Deshmukh" required />
                <Input label="Date of Birth" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} required />
                <Input label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="candidate@example.com" required />
                <Input label="Mobile Number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" required />
                <Select
                  label="Gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  options={[
                    { label: 'Prefer not to say', value: 'UNDISCLOSED' },
                    { label: 'Female', value: 'FEMALE' },
                    { label: 'Male', value: 'MALE' },
                    { label: 'Other', value: 'OTHER' },
                  ]}
                />
                <Select
                  label="Reservation Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CandidateCategory)}
                  options={[
                    { label: 'General (UR)', value: 'GENERAL' },
                    { label: 'OBC (Non-Creamy Layer)', value: 'OBC_NCL' },
                    { label: 'Scheduled Caste (SC)', value: 'SC' },
                    { label: 'Scheduled Tribe (ST)', value: 'ST' },
                    { label: 'Economically Weaker Section (EWS)', value: 'EWS' },
                  ]}
                />
              </div>

              <Input label="Address Line 1" value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} placeholder="House / Street / Locality" required />

              <div className="grid gap-4 sm:grid-cols-3">
                <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Pune" required />
                <Input label="State" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="Maharashtra" required />
                <Input label="Postal Code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="411001" maxLength={6} required />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" isLoading={isSubmitting} rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Register & Continue
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 'application' && candidate && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Step 2 — Exam Application & District Preferences</CardTitle>
              <CardDescription>
                Candidate: <span className="font-mono font-medium text-navy">{candidate.registrationNo}</span> · Calls <code className="font-mono text-[11px]">POST /api/applications</code>
              </CardDescription>
            </div>
            <Badge variant="success" dot>
              Registered
            </Badge>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleApplicationSubmit(e)} className="space-y-5" noValidate>
              <div className="sm:w-64">
                <Select
                  label="Examination Cycle"
                  value={examCycleCode}
                  onChange={(e) => setExamCycleCode(e.target.value)}
                  options={[{ label: 'State Services Prelims 2026 (CSE-2026)', value: 'CSE-2026' }]}
                />
              </div>

              <div className="space-y-2">
                <p className="text-[13px] font-semibold text-navy">Three Distinct District Preferences</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Select label="Preference 1" value={pref1} onChange={(e) => setPref1(e.target.value)} options={DISTRICT_OPTIONS} />
                  <Select label="Preference 2" value={pref2} onChange={(e) => setPref2(e.target.value)} options={DISTRICT_OPTIONS} />
                  <Select label="Preference 3" value={pref3} onChange={(e) => setPref3(e.target.value)} options={DISTRICT_OPTIONS} />
                </div>
              </div>

              <div className="rounded-lg border border-surface-border bg-surface-canvas/70 p-4 space-y-2.5">
                <p className="text-[13px] font-semibold text-navy">Accessibility Requirements</p>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-navy-700">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={isPwbd} onChange={(e) => setIsPwbd(e.target.checked)} className="rounded border-slate-300 text-brand" />
                    PwBD Candidate
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={requiresGroundFloor} onChange={(e) => setRequiresGroundFloor(e.target.checked)} className="rounded border-slate-300 text-brand" />
                    Ground-floor classroom
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={requiresScribe} onChange={(e) => setRequiresScribe(e.target.checked)} className="rounded border-slate-300 text-brand" />
                    Scribe assistance
                  </label>
                </div>
              </div>

              <div className="rounded-lg border border-surface-border bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-navy">Examination Fee Summary</p>
                    <p className="text-xs text-navy-500">Standard fee is ₹500.00 unless eligible for full fee waiver.</p>
                  </div>
                  <span className="text-lg font-bold text-navy tabular-nums">
                    {applyFeeWaiver ? '₹0.00' : '₹500.00'}
                  </span>
                </div>
                <label className="inline-flex items-center gap-2 text-[13px] text-navy-700 cursor-pointer">
                  <input type="checkbox" checked={applyFeeWaiver} onChange={(e) => setApplyFeeWaiver(e.target.checked)} className="rounded border-slate-300 text-brand" />
                  Apply full fee waiver (eligible category / certificate)
                </label>
                {applyFeeWaiver && (
                  <div className="grid gap-3 sm:grid-cols-2 pt-1">
                    <Input label="Waiver Reason" value={waiverReason} onChange={(e) => setWaiverReason(e.target.value)} placeholder="e.g. SC/ST/PwBD Exemption" />
                    <Input label="Waiver Code" value={waiverCode} onChange={(e) => setWaiverCode(e.target.value)} placeholder="e.g. EXMPT-2026-SC" />
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <Button type="submit" isLoading={isSubmitting} rightIcon={<ShieldCheck className="h-4 w-4" />}>
                  Submit Application
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 'done' && submittedApp && (
        <Card className="border-green-200 bg-success-50/40">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-100 text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-navy">Application Submitted Successfully</h3>
              <p className="mt-1 text-sm text-navy-600">
                Reference Number:{' '}
                <span className="font-mono font-semibold text-navy">{submittedApp.applicationNo}</span>
              </p>
              <p className="mt-1 text-xs text-navy-500">
                Status: {submittedApp.status} · Fee Payable: ₹{(submittedApp.feeAmountPaise / 100).toFixed(2)}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCandidate(null);
                setSubmittedApp(null);
                setStep('candidate');
              }}
            >
              Register Another Candidate
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
