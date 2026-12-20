import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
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
import { useDemoDb, type DemoCandidate } from '@/data/demoDatabase';

const DISTRICT_OPTIONS = [
  { label: 'Select district…', value: '' },
  { label: 'Pune (MH-PUN)', value: 'MH-PUN' },
  { label: 'Mumbai Suburban (MH-MUM)', value: 'MH-MUM' },
  { label: 'Bengaluru Urban (KA-BLR)', value: 'KA-BLR' },
  { label: 'Hyderabad (TS-HYD)', value: 'TS-HYD' },
  { label: 'Chennai (TN-MAA)', value: 'TN-MAA' },
  { label: 'New Delhi (DL-NDL)', value: 'DL-NDL' },
  { label: 'Lucknow (UP-LKO)', value: 'UP-LKO' },
];

export function CandidateApplicationPage() {
  const { registerDemoCandidate } = useDemoDb();
  const [step, setStep] = useState<'candidate' | 'application' | 'done'>('candidate');
  const [createdCandidate, setCreatedCandidate] = useState<DemoCandidate | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('1999-05-14');
  const [gender, setGender] = useState<'FEMALE' | 'MALE' | 'OTHER'>('FEMALE');
  const [category, setCategory] = useState<'GENERAL' | 'OBC_NCL' | 'SC' | 'ST' | 'EWS'>('GENERAL');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');

  const [examCycle, setExamCycle] = useState('CSE-2026');
  const [pref1, setPref1] = useState('MH-PUN');
  const [pref2, setPref2] = useState('KA-BLR');
  const [pref3, setPref3] = useState('TS-HYD');
  const [requiresGroundFloor, setRequiresGroundFloor] = useState(false);
  const [requiresScribe, setRequiresScribe] = useState(false);
  const [feeWaived, setFeeWaived] = useState(false);
  const [waiverCode, setWaiverCode] = useState('');

  const handleStep1 = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !email.trim() || !phone.trim() || !city.trim() || !stateName.trim()) {
      setError('Please complete all required candidate profile fields.');
      return;
    }
    setStep('application');
  };

  const handleStep2 = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const distinct = new Set([pref1, pref2, pref3].filter(Boolean));
    if (distinct.size !== 3) {
      setError('Please select 3 distinct district preferences.');
      return;
    }
    if (feeWaived && !waiverCode.trim()) {
      setError('Enter a waiver authority code for full fee exemption.');
      return;
    }

    const cand = registerDemoCandidate({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      dob,
      gender,
      category,
      city: city.trim(),
      state: stateName.trim(),
      examCycle,
      preferences: [pref1, pref2, pref3],
      requiresGroundFloor,
      requiresScribe,
      feeWaived,
      waiverCode: feeWaived ? waiverCode.trim().toUpperCase() : undefined,
    });
    setCreatedCandidate(cand);
    setStep('done');
  };

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setCity('');
    setStateName('');
    setWaiverCode('');
    setFeeWaived(false);
    setRequiresGroundFloor(false);
    setRequiresScribe(false);
    setCreatedCandidate(null);
    setStep('candidate');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">
            Candidate Registration & Application
          </h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Interactive dummy database workflow — submitted records immediately appear in Applications, Payments, Seat Allocation, and Merit List.
          </p>
        </div>
        <Badge variant="success" dot>
          Interactive Demo DB
        </Badge>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
        <div className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border ${step === 'candidate' ? 'border-brand bg-brand-50 text-brand-700' : 'border-green-200 bg-success-50 text-success-700'}`}>
          <UserPlus className="h-3.5 w-3.5" /> 1. Candidate Profile
        </div>
        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
        <div className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border ${step === 'application' ? 'border-brand bg-brand-50 text-brand-700' : step === 'done' ? 'border-green-200 bg-success-50 text-success-700' : 'border-surface-border bg-white text-navy-500'}`}>
          <CreditCard className="h-3.5 w-3.5" /> 2. Preferences & Fee
        </div>
        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
        <div className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 border ${step === 'done' ? 'border-green-200 bg-success-50 text-success-700' : 'border-surface-border bg-white text-navy-500'}`}>
          <CheckCircle2 className="h-3.5 w-3.5" /> 3. Confirmation
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-[13px] text-danger-700">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {step === 'candidate' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Step 1 — Candidate Profile Details</CardTitle>
              <CardDescription>Fill basic applicant details to continue to district preferences and fee selection.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep1} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Neha Kulkarni" />
                <Input label="Date of Birth *" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
                <Input label="Email Address *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="neha.k@example.in" />
                <Input label="Mobile Number *" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />
                <Select
                  label="Gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'FEMALE' | 'MALE' | 'OTHER')}
                  options={[
                    { label: 'Female', value: 'FEMALE' },
                    { label: 'Male', value: 'MALE' },
                    { label: 'Other', value: 'OTHER' },
                  ]}
                />
                <Select
                  label="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as 'GENERAL' | 'OBC_NCL' | 'SC' | 'ST' | 'EWS')}
                  options={[
                    { label: 'General (UR)', value: 'GENERAL' },
                    { label: 'OBC-NCL', value: 'OBC_NCL' },
                    { label: 'SC', value: 'SC' },
                    { label: 'ST', value: 'ST' },
                    { label: 'EWS', value: 'EWS' },
                  ]}
                />
                <Input label="City *" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Pune" />
                <Input label="State *" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="Maharashtra" />
              </div>
              <div className="flex justify-end pt-2">
                <Button type="submit" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Continue to Preferences
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 'application' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Step 2 — District Preferences, Accessibility & Fee</CardTitle>
              <CardDescription>Applicant: <strong className="text-navy">{fullName}</strong> ({category})</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep2} className="space-y-5">
              <div className="sm:w-72">
                <Select
                  label="Examination Cycle"
                  value={examCycle}
                  onChange={(e) => setExamCycle(e.target.value)}
                  options={[{ label: 'State Services Prelims 2026 (CSE-2026)', value: 'CSE-2026' }]}
                />
              </div>

              <div>
                <p className="text-[13px] font-semibold text-navy mb-2">Three Distinct District Preferences</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Select label="Preference 1" value={pref1} onChange={(e) => setPref1(e.target.value)} options={DISTRICT_OPTIONS} />
                  <Select label="Preference 2" value={pref2} onChange={(e) => setPref2(e.target.value)} options={DISTRICT_OPTIONS} />
                  <Select label="Preference 3" value={pref3} onChange={(e) => setPref3(e.target.value)} options={DISTRICT_OPTIONS} />
                </div>
              </div>

              <div className="rounded-lg border border-surface-border bg-surface-canvas p-4 space-y-2">
                <p className="text-[13px] font-semibold text-navy">Accessibility Requirements</p>
                <div className="flex flex-wrap gap-6 text-[13px] text-navy-700">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={requiresGroundFloor} onChange={(e) => setRequiresGroundFloor(e.target.checked)} className="rounded border-slate-300 text-brand" />
                    Ground-floor seating required
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={requiresScribe} onChange={(e) => setRequiresScribe(e.target.checked)} className="rounded border-slate-300 text-brand" />
                    Scribe assistance required
                  </label>
                </div>
              </div>

              <div className="rounded-lg border border-surface-border bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[13px] font-semibold text-navy">Application Fee</p>
                    <p className="text-xs text-navy-500">Standard fee ₹500.00 (₹0.00 with approved waiver)</p>
                  </div>
                  <span className="text-xl font-bold text-navy tabular-nums">
                    {feeWaived ? '₹0.00' : '₹500.00'}
                  </span>
                </div>
                <label className="inline-flex items-center gap-2 text-[13px] text-navy-700 cursor-pointer">
                  <input type="checkbox" checked={feeWaived} onChange={(e) => setFeeWaived(e.target.checked)} className="rounded border-slate-300 text-brand" />
                  Apply full fee waiver (SC/ST/PwBD exemption)
                </label>
                {feeWaived && (
                  <div className="sm:w-72">
                    <Input label="Waiver Authority Code *" value={waiverCode} onChange={(e) => setWaiverCode(e.target.value)} placeholder="e.g. EXMPT-2026-SC" />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" onClick={() => setStep('candidate')}>Back</Button>
                <Button type="submit" rightIcon={<ShieldCheck className="h-4 w-4" />}>
                  Submit Application
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 'done' && createdCandidate && (
        <Card className="border-green-200 bg-success-50/40">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-100 text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-navy">Application Saved to Demo Database</h3>
              <p className="mt-1 text-sm text-navy-700">
                Application No: <span className="font-mono font-semibold text-navy">{createdCandidate.applicationNo}</span> · Reg No: <span className="font-mono">{createdCandidate.registrationNo}</span>
              </p>
              <p className="mt-1 text-xs text-navy-500">
                Status: <strong>{createdCandidate.applicationStatus}</strong> · Fee: ₹{createdCandidate.feeAmount}.00
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/dashboard/applications">
                <Button size="sm">View in Applications</Button>
              </Link>
              <Link to="/dashboard/payments">
                <Button size="sm" variant="secondary">Open Payments Ledger</Button>
              </Link>
              <Button size="sm" variant="outline" onClick={resetForm}>
                Register Another
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
