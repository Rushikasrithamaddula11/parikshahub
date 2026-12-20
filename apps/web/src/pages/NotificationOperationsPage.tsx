import { Activity, BellRing, Building2, CircleAlert, Radio, RotateCw } from 'lucide-react';
import { Badge, Card } from '@/components/ui';

const metrics = [
  { label: 'Notification requests', value: '9,240', icon: BellRing },
  { label: 'Confirmed delivery', value: '8,906', icon: Activity },
  { label: 'Unknown status', value: '114', icon: CircleAlert },
  { label: 'Retry queue', value: '220', icon: RotateCw },
];
export function NotificationOperationsPage() {
  return <div className="space-y-6">
    <div><p className="text-sm font-medium text-slate-500">Phase 6 demo</p><h1 className="mt-1 text-2xl font-semibold text-slate-950">Notification delivery</h1><p className="mt-2 text-sm text-slate-600">Synthetic notification metrics and provider states for presentation.</p></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(({ label, value, icon: Icon }) => <Card key={label} className="p-5"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{label}</span><Icon className="h-4 w-4 text-slate-400" /></div><p className="mt-3 text-xl font-semibold">{value}</p></Card>)}</div>
    <Card className="p-5"><div className="flex items-center gap-2"><Radio className="h-4 w-4"/><h2 className="font-semibold">Channel providers</h2></div><div className="mt-4 flex flex-wrap gap-3">{['SMS', 'WhatsApp', 'Email'].map((c) => <div key={c} className="flex min-w-40 items-center justify-between gap-6 rounded-lg border border-slate-200 px-4 py-3"><span>{c}</span><Badge variant="warning">Simulator</Badge></div>)}</div><p className="mt-4 text-sm text-slate-500">Simulator submissions are not real deliveries. Delivery receipts require configured provider callbacks.</p></Card>
    <Card className="p-5"><h2 className="font-semibold">Delivery queue</h2><p className="mt-2 text-sm text-slate-500">Demo records only. Search, callbacks and retry buttons do not connect to providers.</p></Card>
  </div>;
}
export function DepartmentOperationsPage() {
  return <div className="space-y-6"><div><p className="text-sm font-medium text-slate-500">Phase 6 demo</p><h1 className="mt-1 text-2xl font-semibold text-slate-950">Department deliveries</h1><p className="mt-2 text-sm text-slate-600">Synthetic department delivery records; no department endpoints are contacted.</p></div><Card className="p-5"><div className="flex items-center gap-2"><Building2 className="h-4 w-4"/><h2 className="font-semibold">Department connectivity</h2></div><div className="mt-4 grid gap-3 sm:grid-cols-3">{[['Revenue Department','Available (demo)'],['Public Works Department','Retry pending (demo)'],['Education Department','Acknowledged (demo)']].map(([name,status])=><div key={name} className="rounded-lg border border-slate-200 px-4 py-3"><p className="font-medium">{name}</p><p className="mt-1 text-sm text-slate-500">{status}</p></div>)}</div></Card><Card className="p-5"><h2 className="font-semibold">Pending deliveries</h2><p className="mt-2 text-sm text-slate-500">12 synthetic selection notices are shown as queued for demonstration. No external request was sent.</p></Card></div>;
}
