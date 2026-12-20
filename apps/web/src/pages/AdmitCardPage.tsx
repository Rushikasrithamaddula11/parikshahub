import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  XCircle,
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
import { useDemoDb, type DemoAdmitCard } from '@/data/demoDatabase';

export function AdmitCardPage() {
  const { db, reissueDemoAdmitCard } = useDemoDb();
  const activeCards = db.admitCards.filter((c) => c.status === 'GENERATED');
  const [selectedCandidateId, setSelectedCandidateId] = useState(
    activeCards[0]?.candidateId ?? db.candidates[0]?.id ?? ''
  );
  const [reissueReason, setReissueReason] = useState('Updated candidate photograph');
  const [notice, setNotice] = useState<string | null>(null);
  const [qrInput, setQrInput] = useState(activeCards[0]?.qrToken ?? '');
  const [verifyResult, setVerifyResult] = useState<{
    valid: boolean;
    card?: DemoAdmitCard;
    message: string;
  } | null>(null);

  const selectedCard =
    db.admitCards.find((c) => c.candidateId === selectedCandidateId && c.status === 'GENERATED') ??
    db.admitCards.find((c) => c.candidateId === selectedCandidateId) ??
    null;

  const history = db.admitCards.filter((c) => c.candidateId === selectedCandidateId);

  const handleReissue = () => {
    if (!selectedCandidateId) return;
    const oldToken = selectedCard?.qrToken;
    const updated = reissueDemoAdmitCard(selectedCandidateId, reissueReason.trim() || 'Manual reissue');
    if (updated) {
      setNotice(
        `Reissued ${updated.admitCardNumber} (v${updated.version}, photo v${updated.photoVersion}). Previous QR token "${oldToken}" is now INVALID.`
      );
      if (oldToken) setQrInput(oldToken);
    }
  };

  const handleVerify = (e: FormEvent) => {
    e.preventDefault();
    const token = qrInput.trim();
    const match = db.admitCards.find((c) => c.qrToken === token);
    if (!match) {
      setVerifyResult({ valid: false, message: 'QR token not found or revoked.' });
      return;
    }
    if (match.status !== 'GENERATED') {
      setVerifyResult({
        valid: false,
        card: match,
        message: `This card revision (v${match.version}) was ${match.status}. Present the latest revision.`,
      });
      return;
    }
    setVerifyResult({
      valid: true,
      card: match,
      message: 'Authentic, active admit card verified.',
    });
  };

  const maskName = (name: string) =>
    name
      .split(' ')
      .map((p) => (p.length <= 2 ? `${p[0]}*` : `${p.slice(0, 2)}${'*'.repeat(Math.min(4, p.length - 2))}`))
      .join(' ');

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">Admit Cards & QR Verification</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Preview official admit cards, issue high-priority revisions, and test live QR token invalidation.
          </p>
        </div>
        <Button size="sm" variant="outline" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
          Print Preview
        </Button>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-brand-50 px-4 py-2.5 text-[13px] text-brand-800">
          {notice}
        </div>
      )}

      <Card>
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <Select
              label="Select Candidate"
              value={selectedCandidateId}
              onChange={(e) => setSelectedCandidateId(e.target.value)}
              options={activeCards.map((c) => ({
                label: `${c.candidateName} (${c.applicationNo}) — Rev v${c.version}`,
                value: c.candidateId,
              }))}
            />
          </div>
          <div className="flex-1">
            <Input
              label="Reissue Reason"
              value={reissueReason}
              onChange={(e) => setReissueReason(e.target.value)}
              placeholder="e.g. Photo update"
            />
          </div>
          <Button variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={handleReissue}>
            Reissue Card
          </Button>
        </CardContent>
      </Card>

      {selectedCard ? (
        <div className="rounded-2xl border-2 border-navy/15 bg-white shadow-elevated overflow-hidden">
          <div className="flex items-center justify-between bg-navy px-6 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold tracking-tight">PARIKSHAHUB</h3>
                <p className="text-[11px] uppercase tracking-wider text-brand-200">
                  Official Examination Admit Card · CSE-2026
                </p>
              </div>
            </div>
            <div className="text-right">
              <Badge variant="primary">REV v{selectedCard.version}</Badge>
              <p className="mt-1 font-mono text-[11px] text-slate-300">{selectedCard.admitCardNumber}</p>
            </div>
          </div>

          <div className="grid gap-6 p-6 md:grid-cols-12">
            <dl className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              <div><dt className="text-xs text-navy-500">Candidate Name</dt><dd className="font-bold text-navy text-[15px]">{selectedCard.candidateName}</dd></div>
              <div><dt className="text-xs text-navy-500">Roll Number</dt><dd className="font-mono font-semibold text-navy">{selectedCard.rollNumber}</dd></div>
              <div><dt className="text-xs text-navy-500">Application / Reg No</dt><dd className="font-mono text-navy">{selectedCard.applicationNo} / {selectedCard.registrationNo}</dd></div>
              <div><dt className="text-xs text-navy-500">Photo Version Used</dt><dd className="text-navy">Photo v{selectedCard.photoVersion}</dd></div>
              <div><dt className="text-xs text-navy-500">Exam Date & Shift</dt><dd className="font-semibold text-navy">{selectedCard.examDate} · {selectedCard.shiftLabel}</dd></div>
              <div><dt className="text-xs text-navy-500">Reporting Time</dt><dd className="font-semibold text-navy">{selectedCard.reportingTime}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs text-navy-500">Examination Centre</dt><dd className="font-semibold text-navy">{selectedCard.centreName}</dd><dd className="text-xs text-navy-500">{selectedCard.centreAddress}</dd></div>
              <div><dt className="text-xs text-navy-500">Room / Seat</dt><dd className="font-mono font-semibold text-navy">{selectedCard.roomSeat}</dd></div>
              <div><dt className="text-xs text-navy-500">Status</dt><dd className="mt-0.5"><Badge variant="success" dot>{selectedCard.status}</Badge></dd></div>
            </dl>

            <div className="md:col-span-4 flex flex-col items-center justify-between gap-4 border-t md:border-t-0 md:border-l border-surface-border pt-4 md:pt-0 md:pl-6">
              <div className="flex h-28 w-24 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-surface-canvas text-center text-[11px] font-medium text-navy-500">
                PHOTO v{selectedCard.photoVersion}
              </div>
              <div className="w-full rounded-xl border border-surface-border bg-surface-canvas p-3 text-center">
                <QrCode className="mx-auto h-16 w-16 text-navy" />
                <p className="mt-2 font-mono text-[10px] break-all text-navy-600">{selectedCard.qrToken}</p>
              </div>
            </div>
          </div>

          {history.length > 1 && (
            <div className="border-t border-surface-border bg-surface-canvas/70 px-6 py-3.5 text-xs">
              <p className="font-semibold text-navy mb-2">Revision History (Audit Trail)</p>
              <div className="space-y-1.5">
                {history.map((h) => (
                  <div key={h.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono">{h.admitCardNumber} (v{h.version}, Photo v{h.photoVersion})</span>
                    <Badge variant={h.status === 'GENERATED' ? 'success' : 'danger'}>{h.status}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2"><QrCode className="h-4 w-4 text-brand" /> Public QR Verification</CardTitle>
            <CardDescription>Returns only safe masked details. Replaced or old tokens return INVALID.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input value={qrInput} onChange={(e) => setQrInput(e.target.value)} placeholder="Paste QR token…" />
            </div>
            <Button type="submit" variant="secondary">Verify QR Token</Button>
          </form>

          {verifyResult && (
            <div className={`rounded-lg border p-4 text-[13px] ${verifyResult.valid ? 'border-green-200 bg-success-50 text-success-700' : 'border-red-200 bg-danger-50 text-danger-700'}`}>
              <div className="flex items-center gap-2 font-semibold">
                {verifyResult.valid ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {verifyResult.valid ? 'VALID ADMIT CARD' : 'INVALID ADMIT CARD'}
              </div>
              <p className="mt-1 text-xs">{verifyResult.message}</p>
              {verifyResult.valid && verifyResult.card && (
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-navy">
                  <div><span className="text-navy-500 block">Masked Name</span><strong>{maskName(verifyResult.card.candidateName)}</strong></div>
                  <div><span className="text-navy-500 block">Card No</span><strong className="font-mono">{verifyResult.card.admitCardNumber}</strong></div>
                  <div><span className="text-navy-500 block">Exam Date</span><strong>{verifyResult.card.examDate}</strong></div>
                  <div><span className="text-navy-500 block">Revision</span><strong>v{verifyResult.card.version}</strong></div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
