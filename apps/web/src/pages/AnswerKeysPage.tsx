import { useState, type FormEvent } from 'react';
import { Calculator, FileKey2 } from 'lucide-react';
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
  previewScoringCalculation,
  type ScoringPreviewResponse,
} from '@/lib/evaluationApi';

export function AnswerKeysPage() {
  const [q1Ans, setQ1Ans] = useState('A');
  const [q2Ans, setQ2Ans] = useState('C');
  const [q3Ans, setQ3Ans] = useState('B');
  const [q4Ans, setQ4Ans] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScoringPreviewResponse | null>(null);

  const handlePreview = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await previewScoringCalculation({
        rules: [
          { questionNo: 1, acceptedOptions: ['A'], isDropped: false },
          { questionNo: 2, acceptedOptions: ['B', 'C'], isDropped: false }, // Multi-correct
          { questionNo: 3, acceptedOptions: ['D'], isDropped: false },
          { questionNo: 4, acceptedOptions: [], isDropped: true },          // Dropped (+1 for all)
        ],
        responses: {
          '1': q1Ans || null,
          '2': q2Ans || null,
          '3': q3Ans || null,
          '4': q4Ans || null,
        },
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scoring preview failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-bold tracking-tight text-navy">
            Answer Key Versioning & Scoring Preview
          </h2>
          <Badge variant="primary" dot>
            Live API
          </Badge>
        </div>
        <p className="mt-0.5 text-[13px] text-navy-500">
          Canonical rules: <strong>+1.00</strong> correct, <strong>-0.25</strong> wrong, <strong>0.00</strong> blank, <strong>+1.00</strong> dropped, multiple accepted answers supported.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileKey2 className="h-4 w-4 text-brand" />
              Live Scoring Rules Verification
            </CardTitle>
            <CardDescription>
              Calls <code className="font-mono text-[11px]">POST /api/scoring/preview</code> on evaluation-service (port 4003).
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={(e) => void handlePreview(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input label="Q1 (Key: A)" value={q1Ans} onChange={(e) => setQ1Ans(e.target.value.toUpperCase())} maxLength={1} />
              <Input label="Q2 (Multi: B or C)" value={q2Ans} onChange={(e) => setQ2Ans(e.target.value.toUpperCase())} maxLength={1} />
              <Input label="Q3 (Key: D)" value={q3Ans} onChange={(e) => setQ3Ans(e.target.value.toUpperCase())} maxLength={1} />
              <Input label="Q4 (DROPPED: +1)" value={q4Ans} onChange={(e) => setQ4Ans(e.target.value.toUpperCase())} maxLength={1} placeholder="Blank" />
            </div>
            <Button type="submit" isLoading={loading} leftIcon={<Calculator className="h-4 w-4" />}>
              Compute Raw Score
            </Button>
          </form>

          {error && <p className="text-xs font-medium text-danger">{error}</p>}

          {result && (
            <div className="rounded-lg border border-surface-border bg-surface-canvas p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-[13px]">
              <div>
                <span className="text-xs text-navy-500 block">Raw Score</span>
                <strong className="text-xl font-bold text-navy tabular-nums">{result.rawScore.toFixed(2)}</strong>
              </div>
              <div>
                <span className="text-xs text-navy-500 block">Correct (+1)</span>
                <strong className="text-success-700 tabular-nums">{result.correctCount}</strong>
              </div>
              <div>
                <span className="text-xs text-navy-500 block">Wrong (-0.25)</span>
                <strong className="text-danger-700 tabular-nums">{result.wrongCount}</strong>
              </div>
              <div>
                <span className="text-xs text-navy-500 block">Blank (0)</span>
                <strong className="text-navy tabular-nums">{result.blankCount}</strong>
              </div>
              <div>
                <span className="text-xs text-navy-500 block">Dropped (+1)</span>
                <strong className="text-brand tabular-nums">{result.droppedCount}</strong>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
