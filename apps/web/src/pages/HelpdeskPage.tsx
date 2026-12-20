import { useState, type FormEvent } from 'react';
import { CheckCircle2, LifeBuoy, Plus } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';

interface Ticket {
  id: string;
  subject: string;
  candidate: string;
  category: 'Payment' | 'Admit Card' | 'Answer Key' | 'Account';
  priority: 'HIGH' | 'NORMAL';
  status: 'OPEN' | 'ESCALATED' | 'RESOLVED';
  sla: string;
  assignee: string;
}

const INITIAL_TICKETS: Ticket[] = [
  { id: 'TKT-901', subject: 'UPI payment debited, status pending callback', candidate: 'Rohan Deshmukh', category: 'Payment', priority: 'HIGH', status: 'ESCALATED', sla: '2h left', assignee: 'Finance Team' },
  { id: 'TKT-902', subject: 'Reissued admit card QR verification query', candidate: 'Ananya Verma', category: 'Admit Card', priority: 'HIGH', status: 'OPEN', sla: '4h left', assignee: 'Meera Support' },
  { id: 'TKT-903', subject: 'Question 18 objection refund confirmation', candidate: 'Aarav Kulkarni', category: 'Answer Key', priority: 'NORMAL', status: 'RESOLVED', sla: 'Met', assignee: 'Evaluation Team' },
  { id: 'TKT-904', subject: 'Update mobile number for SMS alerts', candidate: 'Meera Iyer', category: 'Account', priority: 'NORMAL', status: 'OPEN', sla: '12h left', assignee: 'Meera Support' },
];

export function HelpdeskPage() {
  const [tickets, setTickets] = useState<Ticket[]>(INITIAL_TICKETS);
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<Ticket['category']>('Payment');
  const [notice, setNotice] = useState<string | null>(null);

  const createTicket = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    const t: Ticket = {
      id: `TKT-${900 + tickets.length + 1}`,
      subject: subject.trim(),
      candidate: 'Aarav Kulkarni',
      category,
      priority: category === 'Payment' || category === 'Admit Card' ? 'HIGH' : 'NORMAL',
      status: 'OPEN',
      sla: '24h left',
      assignee: 'Meera Support',
    };
    setTickets((prev) => [t, ...prev]);
    setSubject('');
    setOpen(false);
    setNotice(`Support ticket ${t.id} created.`);
  };

  const resolveTicket = (id: string) => {
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'RESOLVED', sla: 'Met' } : t)));
    setNotice(`Ticket ${id} marked RESOLVED.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">Helpdesk & Support Tickets</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Track candidate complaints, SLA timers, escalations, and ticket resolutions.
          </p>
        </div>
        <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          New Ticket
        </Button>
      </div>

      {notice && <div role="status" className="rounded-lg border border-green-200 bg-success-50 px-4 py-2.5 text-[13px] text-success-700">{notice}</div>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Open Tickets</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{tickets.filter((t) => t.status === 'OPEN').length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Escalated</p><p className="mt-2 text-2xl font-bold text-danger-700 tabular-nums">{tickets.filter((t) => t.status === 'ESCALATED').length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Resolved</p><p className="mt-2 text-2xl font-bold text-success-700 tabular-nums">{tickets.filter((t) => t.status === 'RESOLVED').length}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><LifeBuoy className="h-4 w-4 text-brand" /> Support Queue ({tickets.length})</CardTitle></CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Candidate / Category</TableHead>
                <TableHead>Assignee</TableHead>
                <TableHead>SLA</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="font-mono text-xs font-semibold text-navy">{t.id}</div>
                    <div className="text-xs text-navy-700">{t.subject}</div>
                  </TableCell>
                  <TableCell className="text-xs">{t.candidate} · <Badge variant="neutral">{t.category}</Badge></TableCell>
                  <TableCell className="text-xs">{t.assignee}</TableCell>
                  <TableCell className="text-xs font-medium">{t.sla}</TableCell>
                  <TableCell><Badge variant={t.status === 'RESOLVED' ? 'success' : t.status === 'ESCALATED' ? 'danger' : 'warning'} dot>{t.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    {t.status !== 'RESOLVED' ? (
                      <Button size="sm" variant="ghost" leftIcon={<CheckCircle2 className="h-3.5 w-3.5 text-success" />} onClick={() => resolveTicket(t.id)}>Resolve</Button>
                    ) : (
                      <span className="text-xs text-navy-400">Done</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Raise Support Ticket"
        footer={<Button type="submit" form="ticket-form" size="sm">Submit Ticket</Button>}
      >
        <form id="ticket-form" onSubmit={createTicket} className="space-y-4">
          <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value as Ticket['category'])} options={[
            { label: 'Payment', value: 'Payment' },
            { label: 'Admit Card', value: 'Admit Card' },
            { label: 'Answer Key', value: 'Answer Key' },
            { label: 'Account', value: 'Account' },
          ]} />
          <Input label="Issue Summary *" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Describe your issue…" required />
        </form>
      </Modal>
    </div>
  );
}
