import { useState } from 'react';
import {
  CheckCircle2,
  FileWarning,
  Layers,
  Play,
  ScanLine,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useDemoDb, type DemoReviewCase } from '@/data/demoDatabase';

export function ScanningDashboardPage() {
  const { db, resumeDemoScanBatch, resolveDemoReview } = useDemoDb();
  const [tab, setTab] = useState<'batches' | 'reviews'>('batches');
  const [selectedReview, setSelectedReview] = useState<DemoReviewCase | null>(null);
  const [reviewReason, setReviewReason] = useState('Verified manually against raw scan image');
  const [notice, setNotice] = useState<string | null>(null);

  const pendingReviews = db.reviewCases.filter((r) => r.status === 'PENDING');
  const totalSheets = db.scanBatches.reduce((s, b) => s + b.uploadedFiles, 0);
  const dupCount = db.scanBatches.filter((b) => b.status === 'DUPLICATE_DETECTED').length;

  const handleResume = (batchId: string, extId: string) => {
    resumeDemoScanBatch(batchId);
    setNotice(`Resumed interrupted batch ${extId}. All remaining chunks uploaded and processed.`);
  };

  const handleReviewAction = (action: 'APPROVE' | 'REJECT' | 'CORRECT') => {
    if (!selectedReview) return;
    resolveDemoReview(
      selectedReview.id,
      action,
      reviewReason.trim() || 'Reviewed by Evaluation Officer',
      action === 'CORRECT' ? { ...selectedReview.originalResponses, '18': 'B', '42': 'A' } : undefined
    );
    setNotice(`Review case ${selectedReview.id} marked ${action}. Audit trail updated.`);
    setSelectedReview(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">Sheet Scanning & Manual Review</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Resumable chunked answer sheet ingestion, duplicate batch blocking, and OCR manual review queue.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={tab === 'batches' ? 'primary' : 'outline'} onClick={() => setTab('batches')}>
            Scan Batches ({db.scanBatches.length})
          </Button>
          <Button size="sm" variant={tab === 'reviews' ? 'primary' : 'outline'} onClick={() => setTab('reviews')}>
            Manual Review ({pendingReviews.length})
          </Button>
        </div>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-green-200 bg-success-50 px-4 py-2.5 text-[13px] text-success-700">
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5 flex justify-between"><div><p className="text-[13px] text-navy-500">Total Batches</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{db.scanBatches.length}</p></div><Layers className="h-5 w-5 text-brand" /></CardContent></Card>
        <Card><CardContent className="p-5 flex justify-between"><div><p className="text-[13px] text-navy-500">Sheets Received</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{totalSheets.toLocaleString()}</p></div><ScanLine className="h-5 w-5 text-brand" /></CardContent></Card>
        <Card><CardContent className="p-5 flex justify-between"><div><p className="text-[13px] text-navy-500">Duplicates Blocked</p><p className="mt-2 text-2xl font-bold text-warning-700 tabular-nums">{dupCount}</p></div><CheckCircle2 className="h-5 w-5 text-warning" /></CardContent></Card>
        <Card><CardContent className="p-5 flex justify-between"><div><p className="text-[13px] text-navy-500">Pending Reviews</p><p className="mt-2 text-2xl font-bold text-danger-700 tabular-nums">{pendingReviews.length}</p></div><FileWarning className="h-5 w-5 text-danger" /></CardContent></Card>
      </div>

      {tab === 'batches' ? (
        <Card>
          <CardHeader><CardTitle>Scanning Hub Batches</CardTitle></CardHeader>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch / Agency</TableHead>
                  <TableHead>Shift</TableHead>
                  <TableHead>Chunk Progress</TableHead>
                  <TableHead>Files (Dup)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {db.scanBatches.map((b) => {
                  const pct = Math.round((b.receivedChunks.length / b.totalChunks) * 100);
                  return (
                    <TableRow key={b.id}>
                      <TableCell>
                        <div className="font-mono text-xs font-semibold text-navy">{b.externalBatchId}</div>
                        <div className="text-[11px] text-navy-500">{b.sourceAgency}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{b.shiftCode}</TableCell>
                      <TableCell className="min-w-[150px]">
                        <div className="text-xs mb-1">{b.receivedChunks.length} / {b.totalChunks} chunks ({pct}%)</div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full rounded-full ${b.status === 'INTERRUPTED' ? 'bg-warning' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
                        </div>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">{b.uploadedFiles}/{b.totalFiles} ({b.duplicateFiles} dup)</TableCell>
                      <TableCell>
                        <Badge variant={b.status === 'COMPLETED' ? 'success' : b.status === 'INTERRUPTED' ? 'warning' : 'danger'} dot>
                          {b.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {b.status === 'INTERRUPTED' ? (
                          <Button size="sm" leftIcon={<Play className="h-3.5 w-3.5" />} onClick={() => handleResume(b.id, b.externalBatchId)}>
                            Resume Upload
                          </Button>
                        ) : (
                          <span className="text-xs text-navy-400">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      ) : (
        <Card>
          <CardHeader><CardTitle>Manual Review Queue</CardTitle></CardHeader>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate / Roll</TableHead>
                  <TableHead>Reason Code</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {db.reviewCases.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-medium text-navy">{r.candidateName}</div>
                      <div className="font-mono text-[11px] text-navy-500">{r.rollNumber} · {r.answerSheetId}</div>
                    </TableCell>
                    <TableCell><Badge variant="warning">{r.reasonCode}</Badge></TableCell>
                    <TableCell className="text-xs text-navy-600 max-w-xs">{r.reasonDetails}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === 'PENDING' ? 'danger' : 'success'} dot>{r.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelectedReview(r)}>
                        Inspect
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      <Modal
        open={Boolean(selectedReview)}
        onClose={() => setSelectedReview(null)}
        title={selectedReview ? `Manual Review — ${selectedReview.answerSheetId}` : 'Review'}
        description="Original extracted OCR responses are preserved; corrections are audited separately."
        size="lg"
        footer={
          selectedReview && (
            <div className="flex flex-wrap justify-between w-full gap-2">
              <div className="flex gap-2">
                <Button size="sm" variant="primary" leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />} onClick={() => handleReviewAction('CORRECT')}>
                  Apply Correction
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleReviewAction('APPROVE')}>
                  Approve As-Is
                </Button>
                <Button size="sm" variant="danger" leftIcon={<XCircle className="h-3.5 w-3.5" />} onClick={() => handleReviewAction('REJECT')}>
                  Reject Sheet
                </Button>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setSelectedReview(null)}>Close</Button>
            </div>
          )
        }
      >
        {selectedReview && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-dashed border-slate-300 bg-surface-canvas p-4 text-center text-navy-500">
              Mock Scan Image Preview ({selectedReview.answerSheetId} · {selectedReview.shiftCode})
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-surface-border p-3">
                <p className="font-semibold text-navy mb-1">Original Extracted Responses</p>
                <pre className="font-mono text-[11px] text-navy-700">{JSON.stringify(selectedReview.originalResponses, null, 2)}</pre>
              </div>
              <div className="rounded-lg border border-surface-border p-3">
                <p className="font-semibold text-navy mb-1">Audit History</p>
                {selectedReview.auditTrail.map((a, i) => (
                  <div key={i} className="mb-1.5 border-b border-surface-border/60 pb-1 last:border-0">
                    <strong>{a.action}</strong> by {a.actor}
                    <div className="text-navy-500">{a.reason}</div>
                  </div>
                ))}
              </div>
            </div>
            <Input label="Reviewer Reason / Notes" value={reviewReason} onChange={(e) => setReviewReason(e.target.value)} />
          </div>
        )}
      </Modal>
    </div>
  );
}
