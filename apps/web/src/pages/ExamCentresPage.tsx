import { useMemo, useState, type FormEvent } from 'react';
import { Building2, Plus, RefreshCw, Search } from 'lucide-react';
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
import { useDemoDb, type DemoCentre } from '@/data/demoDatabase';

export function ExamCentresPage() {
  const { db, addDemoCentre, toggleCentreReadiness } = useDemoDb();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [districtCode, setDistrictCode] = useState('MH-PUN');
  const [address, setAddress] = useState('');
  const [shiftCode, setShiftCode] = useState<'D1-S1' | 'D1-S2' | 'D2-S1'>('D1-S1');
  const [totalSeats, setTotalSeats] = useState('400');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.centres.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.districtName.toLowerCase().includes(q)
    );
  }, [db.centres, search]);

  const totals = useMemo(() => {
    const cap = db.centres.reduce((s, c) => s + c.totalSeats, 0);
    const used = db.centres.reduce((s, c) => s + c.allocatedSeats, 0);
    return {
      centres: db.centres.length,
      cap,
      used,
      ready: db.centres.filter((c) => c.readiness === 'READY').length,
      alerts: db.centres.filter((c) => c.readiness !== 'READY').length,
    };
  }, [db.centres]);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !address.trim()) return;
    const seats = Math.max(50, Number.parseInt(totalSeats, 10) || 400);
    addDemoCentre({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      districtCode,
      districtName: districtCode.split('-')[1] ?? districtCode,
      state: 'India',
      address: address.trim(),
      shiftCode,
      totalSeats: seats,
      accessibleSeats: Math.round(seats * 0.12),
      scribeSeats: Math.round(seats * 0.05),
      hasGroundFloor: true,
      hasScribeRooms: true,
      readiness: 'READY',
    });
    setCode('');
    setName('');
    setAddress('');
    setModalOpen(false);
  };

  const readinessVariant = (r: DemoCentre['readiness']) =>
    r === 'READY' ? 'success' : r === 'CHECK' ? 'warning' : 'danger';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-navy">Examination Centres</h2>
          <p className="mt-0.5 text-[13px] text-navy-500">
            Venue registry, shift-wise seating capacity matrices, ground-floor & scribe readiness.
          </p>
        </div>
        <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Add Exam Centre
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Active Centres</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{totals.centres}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Total Seat Capacity</p><p className="mt-2 text-2xl font-bold text-navy tabular-nums">{totals.cap.toLocaleString()}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Allocated Seats</p><p className="mt-2 text-2xl font-bold text-brand tabular-nums">{totals.used.toLocaleString()}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[13px] text-navy-500">Readiness Alerts</p><p className="mt-2 text-2xl font-bold text-warning-700 tabular-nums">{totals.alerts}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center gap-3">
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-brand" />
            Centre Capacity Registry ({filtered.length})
          </CardTitle>
          <div className="sm:w-72">
            <Input placeholder="Search centre code, name, district…" value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-4 w-4" />} />
          </div>
        </CardHeader>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Centre</TableHead>
                <TableHead>District / Shift</TableHead>
                <TableHead>General Capacity</TableHead>
                <TableHead>Accessible / Scribe</TableHead>
                <TableHead>Readiness</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => {
                const pct = Math.round((c.allocatedSeats / Math.max(1, c.totalSeats)) * 100);
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="font-semibold text-navy">{c.name}</div>
                      <div className="text-[11px] font-mono text-navy-500">{c.code} · {c.address}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium text-navy">{c.districtName}</div>
                      <div className="text-[11px] font-mono text-navy-500">{c.shiftCode}</div>
                    </TableCell>
                    <TableCell className="min-w-[160px]">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-navy tabular-nums">{c.allocatedSeats} / {c.totalSeats}</span>
                        <span className="text-navy-500">{pct}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${pct > 90 ? 'bg-warning' : 'bg-brand'}`} style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      <div>GF: <strong>{c.allocatedAccessibleSeats}/{c.accessibleSeats}</strong></div>
                      <div>Scribe: <strong>{c.allocatedScribeSeats}/{c.scribeSeats}</strong></div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={readinessVariant(c.readiness)} dot>{c.readiness}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => toggleCentreReadiness(c.id)}>
                        Cycle Status
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Examination Centre"
        description="Adds a new centre to the interactive demo database."
        footer={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="add-centre-form" size="sm">Save Centre</Button>
          </div>
        }
      >
        <form id="add-centre-form" onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Centre Code *" value={code} onChange={(e) => setCode(e.target.value)} placeholder="NGP-004" required />
            <Input label="Total Seats *" type="number" value={totalSeats} onChange={(e) => setTotalSeats(e.target.value)} required />
          </div>
          <Input label="Centre Name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nagpur University Annex" required />
          <Input label="Complete Address *" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Amravati Road, Nagpur 440033" required />
          <div className="grid grid-cols-2 gap-3">
            <Select label="District" value={districtCode} onChange={(e) => setDistrictCode(e.target.value)} options={[
              { label: 'Pune (MH-PUN)', value: 'MH-PUN' },
              { label: 'Bengaluru (KA-BLR)', value: 'KA-BLR' },
              { label: 'Hyderabad (TS-HYD)', value: 'TS-HYD' },
              { label: 'Chennai (TN-MAA)', value: 'TN-MAA' },
              { label: 'Lucknow (UP-LKO)', value: 'UP-LKO' },
              { label: 'New Delhi (DL-NDL)', value: 'DL-NDL' },
            ]} />
            <Select label="Shift" value={shiftCode} onChange={(e) => setShiftCode(e.target.value as 'D1-S1' | 'D1-S2' | 'D2-S1')} options={[
              { label: 'Day 1 Morning (D1-S1)', value: 'D1-S1' },
              { label: 'Day 1 Afternoon (D1-S2)', value: 'D1-S2' },
              { label: 'Day 2 Morning (D2-S1)', value: 'D2-S1' },
            ]} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
