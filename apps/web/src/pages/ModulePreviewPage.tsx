import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CalendarClock } from 'lucide-react';
import { Badge, Button, Card, CardContent, EmptyState } from '@/components/ui';
import { ALL_NAV_ITEMS } from '@/components/layout/navigation';
import { useRole } from '@/lib/roleContext';

export function ModulePreviewPage() {
  const { pathname } = useLocation();
  const { roleMeta } = useRole();
  const item = ALL_NAV_ITEMS.find((nav) => nav.to === pathname);
  const Icon = item?.icon ?? CalendarClock;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-navy">
              {item?.label ?? 'Module'}
            </h2>
            <Badge variant="neutral">Phase 2 Scope</Badge>
          </div>
          <p className="mt-1 text-[13px] text-navy-500">
            {item?.description ??
              'This workflow module is scheduled for implementation after Phase 1 approval.'}
          </p>
        </div>
        <Link to={roleMeta.homePath}>
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
            Back to Dashboard
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-6">
          <EmptyState
            icon={<Icon className="h-5 w-5" />}
            title={`${item?.label ?? 'Module'} workflow is intentionally unimplemented in Phase 1`}
            description={
              item?.service
                ? `This module will connect to ${item.service} via src/lib/apiClient.ts once Phase 2 domain APIs, Prisma migrations, and RabbitMQ consumers are approved.`
                : 'Backend workflow implementation begins in Phase 2 upon approval.'
            }
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link to={roleMeta.homePath}>
                  <Button size="sm">View Overview Preview</Button>
                </Link>
                <Link to={roleMeta.id === 'SUPER_ADMIN' ? '/super-admin/health' : roleMeta.homePath}>
                  <Button variant="outline" size="sm">
                    Check System Health
                  </Button>
                </Link>
              </div>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
