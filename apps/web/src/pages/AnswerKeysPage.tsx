import { useState, type FormEvent } from 'react';
import { Calculator, FileKey2, Plus } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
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
import { useDemoDb } from '@/data/demoDatabase';

export function AnswerKeysPage() {
  const { db, publishRevisedAnswerKey } = useDemoDb();
  const [selectedVerNo, setSelectedVerNo] = useState(
    db.answerKeyVersions[db.answerKeyVersions.length - 1]?.versionNumber ?? 1
  );
  const [revModalOpen, setRevModalOpen] = useState(false);
  const [changeReason, setChangeReason] = useState('Expert committee decision: drop Q3 (+1 mark awarded to all)');
  const [dropQ3, setDropQ3] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Local exact integer-scaled calculator (+100 correct, -25 wrong, 0 blank, +100 dropped)
  const [q1, setQ1] = useState('A');
  const [q2, setQ2] = useState('C');
  const [q3, setQ3] = useState('B');
  const [q42, setQ42] = useState('');

  const activeVer =
    db.answerKeyVersions.find((v) => v.versionNumber === selectedVerNo) ??
    db.answerKeyVersions[db.answerKeyVersions.length - 1]!;

  const calcScore = () => {
    const sampleRules = [
      { q: 1, ans: q1, accepted: ['A'], dropped: false },
      { q: 2, ans: q2, accepted: ['B', 'C'], dropped: false },
      { q: 3, ans: q3, accepted: ['D'], dropped: activeVer.rules.some((r) => r.questionNo === 3 && r.isDropped) },
      { q: 42, ans: q42, accepted: ['A'], dropped: activeVer.rules.some((r) => r.questionNo === 42 && r.isDropped) },
    ];
    let centi = 0;
    let correct = 0;
    let wrong = 0;
    let blank = 0;
    let dropped = 0;
    for (const r of sampleRules) {
      if (r.dropped) {
        centi += 100;
        dropped += 1;
      } else if (!r.ans.trim()) {
        blank += 1;
      } else if (r.accepted.includes(r.ans.trim().toUpperCase())) {
        centi += 100;
        correct += 1;
      } else {
        centi -= 25;
        wrong += 1;
      }
    }
    return { marks: (centi / 100).toFixed(2), correct, wrong, blank, dropped };
  };

  const score = calcScore();

  const handlePublishRevision = (e: FormEvent) => {
    e.preventDefault();
    const created = publishRevisedAnswerKey(changeReason.trim() || 'Revised answer key', dropQ3);
    setSelectedVerNo(created.versionNumber);
    setRevModalOpen(false);
    setNotice(
      `Published Answer Key v${created.versionNumber} (${created.stage}). All candidate raw marks, normalised scores, and merit ranks were recalculated while preserving previous history.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">Answer Key Versioning</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Immutable provisional/revised/final keys supporting multi-correct options and dropped questions (+1 for all).
          </p>
        </div>
        <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setRevModalOpen(true)}>
          Publish Revised Key
        </Button>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-green-200 bg-success-50 px-4 py-2.5 text-[13px] text-success-700">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {db.answerKeyVersions.map((ver) => (
          <Button
            key={ver.id}
            size="sm"
            variant={ver.versionNumber === activeVer.versionNumber ? 'primary' : 'outline'}
            onClick={() => setSelectedVerNo(ver.versionNumber)}
          >
            v{ver.versionNumber} ({ver.stage})
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileKey2 className="h-4 w-4 text-brand" />
              {activeVer.paperCode} — Version v{activeVer.versionNumber}
            </CardTitle>
            <CardDescription>{activeVer.changeReason} · Published by {activeVer.publishedBy}</CardDescription>
          </div>
          <Badge variant={activeVer.stage === 'FINAL' ? 'success' : 'warning'} dot>{activeVer.stage}</Badge>
        </CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question #</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Accepted Options</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeVer.rules.map((r) => (
                <TableRow key={r.questionNo}>
                  <TableCell className="font-mono font-semibold text-navy">Q{r.questionNo}</TableCell>
                  <TableCell>{r.section}</TableCell>
                  <TableCell>
                    {r.isDropped ? (
                      <span className="text-xs text-navy-400">Any / Blank (+1)</span>
                    ) : (
                      <div className="flex gap-1">
                        {r.acceptedOptions.map((opt) => (
                          <Badge key={opt} variant="primary">{opt}</Badge>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.isDropped ? 'warning' : r.acceptedOptions.length > 1 ? 'primary' : 'success'}>
                      {r.isDropped ? 'DROPPED (+1)' : r.acceptedOptions.length > 1 ? 'MULTI-CORRECT' : 'STANDARD'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-navy-500">{r.dropReason ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2"><Calculator className="h-4 w-4 text-brand" /> Exact Scoring Simulator (Zero Floating-Point)</CardTitle>
            <CardDescription>+1.00 correct · -0.25 wrong · 0.00 blank · +1.00 dropped</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <Input label="Q1 (Key: A)" value={q1} onChange={(e) => setQ1(e.target.value.toUpperCase())} maxLength={1} />
            <Input label="Q2 (Multi: B/C)" value={q2} onChange={(e) => setQ2(e.target.value.toUpperCase())} maxLength={1} />
            <Input label="Q3 (Key: D / Drop?)" value={q3} onChange={(e) => setQ3(e.target.value.toUpperCase())} maxLength={1} />
            <Input label="Q42 (Dropped in v2)" value={q42} onChange={(e) => setQ42(e.target.value.toUpperCase())} maxLength={1} placeholder="Blank" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-lg bg-surface-canvas border border-surface-border p-4 text-xs">
            <div><span className="text-navy-500 block">Raw Marks</span><strong className="text-xl text-navy tabular-nums">{score.marks}</strong></div>
            <div><span className="text-navy-500 block">Correct</span><strong className="text-success-700">{score.correct}</strong></div>
            <div><span className="text-navy-500 block">Wrong</span><strong className="text-danger-700">{score.wrong}</strong></div>
            <div><span className="text-navy-500 block">Blank</span><strong className="text-navy">{score.blank}</strong></div>
            <div><span className="text-navy-500 block">Dropped (+1)</span><strong className="text-brand">{score.dropped}</strong></div>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={revModalOpen}
        onClose={() => setRevModalOpen(false)}
        title="Publish Revised Answer Key"
        description="Creates an immutable new version and recalculates all candidate scores & merit rankings."
        footer={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setRevModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="rev-key-form" size="sm">Publish & Recalculate</Button>
          </div>
        }
      >
        <form id="rev-key-form" onSubmit={handlePublishRevision} className="space-y-4">
          <Input label="Mandatory Revision Reason *" value={changeReason} onChange={(e) => setChangeReason(e.target.value)} required />
          <label className="inline-flex items-center gap-2 text-sm text-navy-700 cursor-pointer">
            <input type="checkbox" checked={dropQ3} onChange={(e) => setDropQ3(e.target.checked)} className="rounded border-slate-300 text-brand" />
            Drop Question 3 (+1.00 awarded to all candidates)
          </label>
        </form>
      </Modal>
    </div>
  );
}
