import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Layers,
  RefreshCw,
  ScanLine,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  LoadingState,
} from '@/components/ui';
import {
  getScanningSummary,
  type ScanningSummaryResponse,
} from '@/lib/evaluationApi';

export function ScanningDashboardPage() {
  const [summary, setSummary] = useState<ScanningSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSummary(await getScanningSummary());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load scanning summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-navy">Scanning Hub Dashboard</h2>
            <Badge variant="primary" dot>
              Live API
            </Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Resumable chunked answer sheet ingestion, duplicate batch detection, and manual review queue.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          isLoading={loading}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={() => void load()}
        >
          Refresh
        </Button>
      </div>

      {loading && !summary ? (
        <LoadingState
          title="Loading scanning hub metrics…"
          description="Requesting /api/scanning/summary from evaluation-service (port 4003)."
        />
      ) : error ? (
        <ErrorState
          title="Scanning hub data unavailable"
          description={`${error} Configure PostgreSQL DATABASE_URL for evaluation-service to activate live ingestion persistence.`}
          onRetry={() => void load()}
        />
      ) : summary ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Total Batches', value: summary.totalBatches, icon: Layers },
            { label: 'Sheets Received', value: summary.totalSheetsReceived, icon: ScanLine },
            { label: 'Processed Sheets', value: summary.processedSheets, icon: CheckCircle2 },
            { label: 'Pending Manual Review', value: summary.pendingReviewCount, icon: FileWarning },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.label}>
                <CardContent className="p-5 flex items-start justify-between">
                  <div>
                    <p className="text-[13px] font-medium text-navy-500">{card.label}</p>
                    <p className="mt-2 text-2xl font-bold text-navy tabular-nums">
                      {card.value.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand">
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
          <Card className="sm:col-span-2 xl:col-span-4">
            <CardHeader>
              <div>
                <CardTitle>Ingestion & Reliability Breakdown</CardTitle>
                <CardDescription>Live batch status counters</CardDescription>
              </div>
              <Badge variant={summary.duplicateBatchesDetected > 0 ? 'warning' : 'success'}>
                <AlertTriangle className="h-3 w-3 mr-1" />
                {summary.duplicateBatchesDetected} duplicates blocked
              </Badge>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-4 text-[13px]">
              <div>
                <span className="text-navy-500 block">Uploading / Resuming</span>
                <strong className="text-lg text-navy tabular-nums">{summary.uploadingBatches}</strong>
              </div>
              <div>
                <span className="text-navy-500 block">Completed Batches</span>
                <strong className="text-lg text-success-700 tabular-nums">{summary.completedBatches}</strong>
              </div>
              <div>
                <span className="text-navy-500 block">Failed Batches</span>
                <strong className="text-lg text-danger-700 tabular-nums">{summary.failedBatches}</strong>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
