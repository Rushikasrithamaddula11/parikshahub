import { Info } from 'lucide-react';

export function SampleDataBanner({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div
      className="flex items-start sm:items-center gap-3 rounded-lg border border-amber-200 bg-warning-50 px-4 py-2.5 text-amber-900"
      role="note"
      aria-label="Demo-only data notice"
    >
      <Info className="h-4 w-4 text-warning-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
      <p className={compact ? 'text-xs leading-5' : 'text-[13px] leading-5'}>
        <span className="font-semibold">Demo mode:</span>{' '}
        this portal uses synthetic sample records only. Form actions and status checks stay in the browser and do not call backend services or represent real candidates, payments, exams, or deliveries.
      </p>
    </div>
  );
}
