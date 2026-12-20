import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  QrCode,
  Search,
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
} from '@/components/ui';
import {
  getAdmitCardDownloadUrl,
  getAdmitCardStatus,
  verifyQrTokenApi,
  type AdmitCardStatusResponse,
  type QrVerifyResponse,
} from '@/lib/examOpsApi';

export function AdmitCardPage() {
  const [candidateId, setCandidateId] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusData, setStatusData] = useState<AdmitCardStatusResponse | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const [qrToken, setQrToken] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState<QrVerifyResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!candidateId.trim()) return;
    setStatusLoading(true);
    setStatusError(null);
    setDownloadError(null);
    try {
      const data = await getAdmitCardStatus(candidateId.trim());
      setStatusData(data);
    } catch (err) {
      setStatusData(null);
      setStatusError(err instanceof Error ? err.message : 'Unable to fetch admit card status.');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!statusData?.admitCard) return;
    setDownloadError(null);
    try {
      const { downloadUrl } = await getAdmitCardDownloadUrl(statusData.admitCard.id);
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download authorization failed.');
    }
  };

  const handleVerifyQr = async (e: FormEvent) => {
    e.preventDefault();
    if (!qrToken.trim()) return;
    setVerifyLoading(true);
    setVerifyError(null);
    setVerifyResult(null);
    try {
      const res = await verifyQrTokenApi(qrToken.trim());
      setVerifyResult(res);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'QR verification request failed.');
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-bold tracking-tight text-navy">
            Admit Card & QR Verification
          </h2>
          <Badge variant="primary" dot>
            Live API
          </Badge>
        </div>
        <p className="mt-0.5 text-[13px] text-navy-500">
          Inspect allocation status, preview active admit card revision, download PDF securely, or verify a public QR token.
        </p>
      </div>

      {/* Candidate Admit Card Lookup */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Candidate Admit Card Lookup</CardTitle>
            <CardDescription>
              Calls <code className="font-mono text-[11px]">GET /api/admit-cards/status/:candidateId</code>
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={(e) => void handleLookup(e)} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Enter Candidate ID"
                value={candidateId}
                onChange={(e) => setCandidateId(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <Button type="submit" isLoading={statusLoading}>
              Check Status
            </Button>
          </form>

          {statusError && (
            <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-[13px] text-danger-700">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{statusError}</span>
            </div>
          )}

          {statusData && (
            <div className="rounded-xl border border-surface-border bg-white overflow-hidden">
              <div className="flex items-center justify-between bg-navy px-5 py-3 text-white">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-brand-200" />
                  PARIKSHAHUB Official Admit Card
                </div>
                {statusData.admitCard ? (
                  <Badge variant="primary">Rev v{statusData.admitCard.currentVersion}</Badge>
                ) : (
                  <Badge variant="warning">{statusData.allocationStatus}</Badge>
                )}
              </div>

              <div className="p-5 space-y-4">
                {statusData.allocation ? (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                    <div>
                      <dt className="text-xs text-navy-500">Centre</dt>
                      <dd className="font-semibold text-navy">
                        {statusData.allocation.centreName} ({statusData.allocation.centreCode})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-navy-500">District</dt>
                      <dd className="font-medium text-navy">{statusData.allocation.districtCode}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-navy-500">Exam Date & Shift</dt>
                      <dd className="font-medium text-navy">
                        {statusData.allocation.examDate} · {statusData.allocation.shiftLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-navy-500">Room / Seat</dt>
                      <dd className="font-mono font-medium text-navy">
                        {statusData.allocation.roomCode} / {statusData.allocation.seatNumber}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-[13px] text-navy-600">
                    Seat allocation is currently <strong>{statusData.allocationStatus}</strong>.
                  </p>
                )}

                {statusData.admitCard ? (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-surface-border pt-4">
                    <div className="text-xs space-y-1">
                      <p className="font-mono text-navy">
                        Card No: <strong>{statusData.admitCard.admitCardNumber}</strong>
                      </p>
                      <p className="text-navy-500">
                        Photo v{statusData.admitCard.photoVersion} · QR Token:{' '}
                        <code className="font-mono">{statusData.admitCard.qrToken.slice(0, 18)}…</code>
                      </p>
                    </div>
                    <Button
                      size="sm"
                      leftIcon={<Download className="h-4 w-4" />}
                      onClick={() => void handleDownload()}
                    >
                      Download PDF
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-lg border border-amber-200 bg-warning-50 px-4 py-2.5 text-xs text-amber-900">
                    Admit card is still being generated by the background worker. Please check back shortly.
                  </div>
                )}

                {downloadError && (
                  <p className="text-xs font-medium text-danger">{downloadError}</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Public QR Verification Card */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-brand" />
              Public QR Token Verification
            </CardTitle>
            <CardDescription>
              Calls <code className="font-mono text-[11px]">GET /api/admit-cards/verify/:token</code> — returns safe masked verification fields only.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={(e) => void handleVerifyQr(e)} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Paste QR token (e.g. qr_...)"
                value={qrToken}
                onChange={(e) => setQrToken(e.target.value)}
                leftIcon={<QrCode className="h-4 w-4" />}
              />
            </div>
            <Button type="submit" variant="secondary" isLoading={verifyLoading}>
              Verify Token
            </Button>
          </form>

          {verifyError && (
            <p className="text-xs font-medium text-danger">{verifyError}</p>
          )}

          {verifyResult && (
            <div
              className={`rounded-lg border p-4 text-[13px] ${
                verifyResult.valid
                  ? 'border-green-200 bg-success-50 text-success-700'
                  : 'border-red-200 bg-danger-50 text-danger-700'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {verifyResult.valid ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                <span>
                  {verifyResult.valid ? 'VALID ADMIT CARD' : `INVALID (${verifyResult.status})`}
                </span>
              </div>
              {verifyResult.valid ? (
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-navy">
                  <div>
                    <span className="text-navy-500 block">Candidate (Masked)</span>
                    <strong>{verifyResult.candidateNameMasked}</strong>
                  </div>
                  <div>
                    <span className="text-navy-500 block">Admit Card No</span>
                    <strong className="font-mono">{verifyResult.admitCardNumber}</strong>
                  </div>
                  <div>
                    <span className="text-navy-500 block">Revision</span>
                    <strong>v{verifyResult.cardRevision}</strong>
                  </div>
                  <div>
                    <span className="text-navy-500 block">Exam Date</span>
                    <strong>{verifyResult.examDate}</strong>
                  </div>
                  <div>
                    <span className="text-navy-500 block">Shift</span>
                    <strong>{verifyResult.shift}</strong>
                  </div>
                  <div>
                    <span className="text-navy-500 block">Centre</span>
                    <strong>{verifyResult.centreName}</strong>
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-xs">{verifyResult.message}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
