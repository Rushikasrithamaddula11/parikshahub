import { useState } from 'react';
import { Award, CheckCircle2, Clock3, Lock, Printer, Search } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { useDemoDb } from '@/data/demoDatabase';
import { useRole } from '@/lib/roleContext';

const READINESS_CHECKS = [
  'All eligible answer sheets received or resolved',
  'All required answer sheets scored with exact arithmetic',
  'No unresolved critical scoring jobs remain',
  'Final answer key version approved & locked',
  'All answer key revision recalculations completed',
  'Shift-wise mean & population stdDev calculated',
  'Multi-shift normalisation completed',
  'Deterministic merit list & tie-breakers generated',
  'No duplicate candidate result entries',
];

export function ResultsPublicationPage() {
  const { db, togglePublicationStatus } = useDemoDb();
  const { role } = useRole();
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const isPublished = db.publication.status === 'PUBLISHED';
  const canManage = role === 'EVALUATION_ADMIN' || role === 'SYSTEM_ADMIN';
  const ranked = [...db.candidates]
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
    .filter((c) => {
      const q = search.trim().toLowerCase();
      return !q || c.fullName.toLowerCase().includes(q) || c.applicationNo.toLowerCase().includes(q);
    });

  const handleToggle = () => {
    if (isPublished) {
      togglePublicationStatus('SCHEDULE', '2027-01-20 06:00 PM IST');
      setNotice('Results reverted to SCHEDULED (embargo active — marks hidden from candidates).');
    } else {
      togglePublicationStatus('PUBLISH');
      setNotice('Results PUBLISHED officially. Candidates and Departments may now verify current revisions.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-navy">Results Publication & Merit List</h2>
            <Badge variant={isPublished ? 'success' : 'warning'} dot>
              {db.publication.status}
            </Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Scheduled release: <strong>{db.publication.scheduledAtIst}</strong> · Publication Version v{db.publication.publicationVersion}
          </p>
        </div>
        <div className="flex gap-2">
          {isPublished && (
            <Button size="sm" variant="outline" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
              Print Result
            </Button>
          )}
          {canManage && (
            <Button size="sm" variant={isPublished ? 'outline' : 'primary'} onClick={handleToggle}>
              {isPublished ? 'Revert to Scheduled' : 'Publish Results Now'}
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-brand-50 px-4 py-2.5 text-[13px] text-brand-800">
          {notice}
        </div>
      )}

      {!isPublished && role === 'CANDIDATE' ? (
        <Card className="border-amber-200 bg-warning-50/50">
          <CardContent className="p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-warning-100 text-warning-700">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-navy">Results Are Scheduled for Release</h3>
            <p className="text-sm text-navy-600 max-w-md mx-auto">
              Examination results will be unlocked at <strong>{db.publication.scheduledAtIst}</strong>. Marks and ranks are strictly hidden prior to official publication.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-amber-200 px-4 py-1.5 text-xs font-medium text-amber-900">
              <Clock3 className="h-3.5 w-3.5" /> Publication Embargo Active
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {canManage && (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Pre-Publication Readiness Checklist</CardTitle>
                  <CardDescription>All 9 mandatory checks verified before unlocking publication</CardDescription>
                </div>
                <Badge variant="success" dot>9 / 9 Passed</Badge>
              </CardHeader>
              <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs text-navy-700">
                {READINESS_CHECKS.map((chk) => (
                  <div key={chk} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                    <span>{chk}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex-col sm:flex-row sm:items-center gap-3">
              <div>
                <CardTitle className="flex items-center gap-2"><Award className="h-4 w-4 text-brand" /> Official Merit List</CardTitle>
                <CardDescription>Tie-breaking: Higher normalised marks → Fewer wrong answers → Earlier DOB</CardDescription>
              </div>
              <div className="sm:w-64">
                <Input placeholder="Search candidate / app no…" value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
              </div>
            </CardHeader>
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rank</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Category / Shift</TableHead>
                    <TableHead>Raw</TableHead>
                    <TableHead>Normalised</TableHead>
                    <TableHead>Wrong / DOB</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ranked.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell><Badge variant={c.rank && c.rank <= 3 ? 'success' : 'neutral'}>#{c.rank}</Badge></TableCell>
                      <TableCell>
                        <div className="font-semibold text-navy">{c.fullName}</div>
                        <div className="font-mono text-[11px] text-navy-500">{c.applicationNo}</div>
                      </TableCell>
                      <TableCell className="text-xs">{c.category} · <span className="font-mono">{c.shiftCode}</span></TableCell>
                      <TableCell className="font-mono tabular-nums">{c.rawMarks.toFixed(2)}</TableCell>
                      <TableCell className="font-mono font-bold text-brand tabular-nums">{(c.normalisedMarks ?? 0).toFixed(2)}</TableCell>
                      <TableCell className="text-xs text-navy-600">{c.wrongAnswers} wrong · {c.dob}</TableCell>
                      <TableCell><Badge variant="success" dot>QUALIFIED</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Result Revision Audit History</CardTitle>
                <CardDescription>Previous published marks and ranks are permanently preserved</CardDescription>
              </div>
            </CardHeader>
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rev</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Raw Change</TableHead>
                    <TableHead>Normalised Change</TableHead>
                    <TableHead>Rank Change</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.resultRevisions.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell><Badge variant="primary">v{r.revisionNo}</Badge></TableCell>
                      <TableCell className="font-medium text-navy">{r.candidateName}</TableCell>
                      <TableCell className="font-mono text-xs">{r.previousRaw.toFixed(2)} → <strong>{r.updatedRaw.toFixed(2)}</strong></TableCell>
                      <TableCell className="font-mono text-xs">{r.previousNorm.toFixed(2)} → <strong>{r.updatedNorm.toFixed(2)}</strong></TableCell>
                      <TableCell className="text-xs">#{r.previousRank} → <strong>#{r.updatedRank}</strong></TableCell>
                      <TableCell className="text-xs text-navy-600">{r.reason}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </>
      )}
    </div>
  );
}
