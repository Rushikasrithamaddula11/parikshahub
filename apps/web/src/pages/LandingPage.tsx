import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Database,
  Layers,
  Lock,
  Server,
  ShieldCheck,
  Users,
  Workflow,
} from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Badge, Button, Card, CardContent } from '@/components/ui';
import { SAMPLE_PIPELINE_UNITS } from '@/data/samplePresentationData';

const PLATFORM_PILLARS = [
  {
    icon: Users,
    service: 'application-service · :4001',
    title: 'Application & Payment',
    description:
      'Candidate registration, multi-cycle application workflows, and idempotent payment processing backed by an isolated PostgreSQL database.',
    bullets: [
      'Registration & profile management',
      'Application lifecycle state machine',
      'Idempotent fee ledger & reconciliation',
    ],
  },
  {
    icon: Building2,
    service: 'exam-operations-service · :4002',
    title: 'Exam Operations',
    description:
      'Examination centre governance, asynchronous seat allocation, signed admit card generation, and answer sheet scanning queues.',
    bullets: [
      'Centre capacity & readiness tracking',
      'Queue-driven allocation & PDF dispatch',
      'MinIO-backed scanned artifact storage',
    ],
  },
  {
    icon: Award,
    service: 'evaluation-service · :4003',
    title: 'Evaluation & Results',
    description:
      'Versioned answer keys, structured objection resolution, automated scoring, multi-shift normalisation, and auditable result publication.',
    bullets: [
      'Provisional & final key versioning',
      'Objection window & review audit trail',
      'Normalised scoring & gazette release',
    ],
  },
];

const TRUST_SIGNALS = [
  {
    icon: Database,
    label: 'Database-per-Service',
    detail: 'Three isolated PostgreSQL schemas with zero cross-DB joins.',
  },
  {
    icon: Workflow,
    label: 'Event-Driven Queues',
    detail: 'Decoupled RabbitMQ topic exchange with dead-letter routing.',
  },
  {
    icon: Lock,
    label: 'Security-First Foundation',
    detail: 'Strict env config, Helmet headers, validation & audit request IDs.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-surface-canvas text-navy flex flex-col">
      {/* Sticky public header */}
      <header className="sticky top-0 z-30 border-b border-surface-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="rounded-lg">
            <BrandLogo tone="light" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-navy-600" aria-label="Marketing">
            <a href="#platform" className="hover:text-navy transition-colors">
              Platform
            </a>
            <a href="#architecture" className="hover:text-navy transition-colors">
              Architecture
            </a>
            <a href="#standards" className="hover:text-navy transition-colors">
              Reliability
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Open Console
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative border-b border-surface-border bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Government Examination Management Platform
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl lg:text-[44px] lg:leading-[1.12]">
                  Reliable, transparent examination operations from application to result.
                </h1>

                <p className="text-[15px] leading-7 text-navy-600 max-w-xl">
                  PARIKSHAHUB unifies candidate applications, centre allocation, admit card
                  dispatch, sheet scanning, and normalised evaluation on a resilient
                  event-driven microservices foundation.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link to="/dashboard">
                    <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Explore Dashboard Preview
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg">
                      Officer Sign In
                    </Button>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-navy-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    3 Isolated Microservices
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    2 Async Worker Processes
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    PostgreSQL · Redis · RabbitMQ · MinIO
                  </span>
                </div>
              </div>

              {/* Clean Console Preview Card */}
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-surface-border bg-surface-canvas p-3 shadow-elevated">
                  <div className="overflow-hidden rounded-xl border border-surface-border bg-white">
                    {/* Mock window bar */}
                    <div className="flex items-center justify-between border-b border-surface-border bg-navy px-4 py-2.5 text-white">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                        <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
                        PARIKSHAHUB Console Preview
                      </div>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                        Sample Presentation Data
                      </span>
                    </div>

                    {/* Preview KPIs */}
                    <div className="grid grid-cols-2 gap-3 p-4 border-b border-surface-border bg-surface-canvas/50">
                      <div className="rounded-lg border border-surface-border bg-white p-3.5">
                        <p className="text-[11px] font-medium text-navy-500">Applications (Sample)</p>
                        <div className="mt-1 flex items-baseline justify-between">
                          <span className="text-xl font-bold text-navy tabular-nums">1,24,850</span>
                          <Badge variant="success">+8.4%</Badge>
                        </div>
                      </div>
                      <div className="rounded-lg border border-surface-border bg-white p-3.5">
                        <p className="text-[11px] font-medium text-navy-500">Admit Cards (Sample)</p>
                        <div className="mt-1 flex items-baseline justify-between">
                          <span className="text-xl font-bold text-navy tabular-nums">96,420</span>
                          <Badge variant="primary">77.2%</Badge>
                        </div>
                      </div>
                    </div>

                    {/* Preview service rows */}
                    <div className="divide-y divide-surface-border/80 px-4">
                      {SAMPLE_PIPELINE_UNITS.slice(0, 4).map((unit) => (
                        <div key={unit.id} className="flex items-center justify-between py-3 gap-3">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-navy truncate">{unit.name}</p>
                            <p className="text-[11px] text-navy-500 truncate">
                              {unit.portOrQueue} · {unit.databaseOrBroker}
                            </p>
                          </div>
                          <Badge variant="neutral" dot>
                            {unit.phaseStatus}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Pillars */}
        <section id="platform" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <Badge variant="primary" className="mb-3">
              Service Domains
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Three bounded services engineered for independent scale
            </h2>
            <p className="mt-2.5 text-sm leading-6 text-navy-600">
              Each stage of the examination lifecycle operates in its own TypeScript service with
              strict data ownership and asynchronous handoffs.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {PLATFORM_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card
                  key={pillar.title}
                  className="transition-shadow duration-200 hover:shadow-elevated flex flex-col"
                >
                  <CardContent className="p-6 flex-1 flex flex-col">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand border border-brand-100">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="mt-4 text-[11px] font-mono font-medium text-navy-500">
                      {pillar.service}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-navy">{pillar.title}</h3>
                    <p className="mt-2 text-[13px] leading-6 text-navy-600">
                      {pillar.description}
                    </p>
                    <ul className="mt-5 pt-4 border-t border-surface-border space-y-2 text-[13px] text-navy-700">
                      {pillar.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <CheckCircle2
                            className="h-4 w-4 text-success shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Architecture Strip */}
        <section id="architecture" className="bg-navy text-white border-y border-navy-800">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-200">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  Phase 1 Architecture
                </div>
                <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  Built on decoupled queues and explicit service boundaries
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Long-running tasks like seat allocation, PDF admit card generation, and answer
                  sheet scoring are isolated inside dedicated RabbitMQ workers—keeping API latency
                  predictable during peak registration windows.
                </p>
              </div>
              <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
                {SAMPLE_PIPELINE_UNITS.map((unit) => (
                  <div
                    key={unit.id}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                        <Server className="h-4 w-4 text-brand-200" aria-hidden="true" />
                        {unit.name}
                      </span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                        {unit.kind}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-300">{unit.description}</p>
                    <p className="mt-2.5 text-[11px] font-mono text-slate-400">
                      {unit.portOrQueue}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Reliability standards */}
        <section id="standards" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {TRUST_SIGNALS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-card border border-surface-border bg-white p-6 shadow-card"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-muted text-navy">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-navy">{item.label}</h3>
                  <p className="mt-1.5 text-[13px] leading-6 text-navy-600">{item.detail}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-surface-border bg-white">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8 text-xs text-navy-500">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-navy">PARIKSHAHUB</span>
            <span>·</span>
            <span>Algohire Technologies Full-Stack Take-Home Assessment (Phase 1)</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-navy transition-colors">
              Sign In
            </Link>
            <Link to="/dashboard" className="hover:text-navy transition-colors">
              Dashboard Preview
            </Link>
            <Link to="/dashboard/health" className="hover:text-navy transition-colors">
              System Health
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
