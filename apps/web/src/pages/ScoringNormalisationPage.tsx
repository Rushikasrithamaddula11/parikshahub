import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useDemoDb } from '@/data/demoDatabase';

export function ScoringNormalisationPage() {
  const { db } = useDemoDb();

  const stats = useMemo(() => {
    const all = db.candidates.map((c) => c.rawMarks);
    const overallMean = all.reduce((a, b) => a + b, 0) / Math.max(1, all.length);
    const overallStd = Math.sqrt(all.reduce((a, b) => a + (b - overallMean) ** 2, 0) / Math.max(1, all.length));

    const shifts = (['D1-S1', 'D1-S2', 'D2-S1'] as const).map((code) => {
      const vals = db.candidates.filter((c) => c.shiftCode === code).map((c) => c.rawMarks);
      const mean = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
      const std = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, vals.length));
      return {
        shiftCode: code,
        count: vals.length,
        mean: mean.toFixed(2),
        stdDev: std.toFixed(2),
        min: vals.length ? Math.min(...vals).toFixed(2) : '0.00',
        max: vals.length ? Math.max(...vals).toFixed(2) : '0.00',
      };
    });

    return { overallMean: overallMean.toFixed(2), overallStd: overallStd.toFixed(2), shifts };
  }, [db.candidates]);

  const sortedCandidates = [...db.candidates].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-navy">Scoring & Multi-Shift Normalisation</h2>
        <p className="mt-0.5 text-[13px] text-navy-500">
          Population z-score formula: <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs">((raw - shiftMean) / shiftStdDev) * overallStdDev + overallMean</code>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Overall Mean (μ)</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{stats.overallMean}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Overall Population Std Dev (σ)</p><p className="mt-2 text-2xl font-bold text-brand tabular-nums">{stats.overallStd}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Active Answer Key Version</p><p className="mt-2 text-2xl font-bold text-success-700 tabular-nums">v{db.answerKeyVersions.length}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-brand" /> Shift-Wise Statistics</CardTitle>
            <CardDescription>Population standard deviation (ddof = 0) across all scored candidates</CardDescription>
          </div>
        </CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shift</TableHead>
                <TableHead>Scored Candidates</TableHead>
                <TableHead>Mean Marks</TableHead>
                <TableHead>Std Deviation</TableHead>
                <TableHead>Min Raw</TableHead>
                <TableHead>Max Raw</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.shifts.map((s) => (
                <TableRow key={s.shiftCode}>
                  <TableCell className="font-mono font-semibold text-navy">{s.shiftCode}</TableCell>
                  <TableCell className="tabular-nums">{s.count}</TableCell>
                  <TableCell className="tabular-nums font-medium">{s.mean}</TableCell>
                  <TableCell className="tabular-nums">{s.stdDev}</TableCell>
                  <TableCell className="tabular-nums">{s.min}</TableCell>
                  <TableCell className="tabular-nums">{s.max}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Card>
        <CardHeader><CardTitle>Raw vs Normalised Scores</CardTitle></CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rank</TableHead>
                <TableHead>Candidate</TableHead>
                <TableHead>Shift</TableHead>
                <TableHead>Correct / Wrong / Blank</TableHead>
                <TableHead>Raw Marks</TableHead>
                <TableHead>Normalised Marks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedCandidates.map((c) => (
                <TableRow key={c.id}>
                  <TableCell><Badge variant={c.rank && c.rank <= 3 ? 'success' : 'neutral'}>#{c.rank}</Badge></TableCell>
                  <TableCell>
                    <div className="font-medium text-navy">{c.fullName}</div>
                    <div className="font-mono text-[11px] text-navy-500">{c.applicationNo} · DOB: {c.dob}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{c.shiftCode}</TableCell>
                  <TableCell className="text-xs tabular-nums">{c.correctAnswers} / {c.wrongAnswers} / {c.unanswered}</TableCell>
                  <TableCell className="font-mono tabular-nums">{c.rawMarks.toFixed(2)}</TableCell>
                  <TableCell className="font-mono font-bold text-brand tabular-nums">{(c.normalisedMarks ?? 0).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </div>
  );
}
