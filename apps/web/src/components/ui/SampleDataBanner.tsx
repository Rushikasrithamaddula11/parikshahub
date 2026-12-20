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
      aria-label="Sample presentation data notice"
    >
      <Info className="h-4 w-4 text-warning-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
      <p className={compact ? 'text-xs leading-5' : 'text-[13px] leading-5'}>
        <span className="font-semibold">Phase 1 Presentation Preview:</span>{' '}
        Metrics, records, and activity shown on this screen are clearly labelled{' '}
        <span className="font-medium underline decoration-amber-400 underline-offset-2">
          sample presentation data
        </span>
        . They are kept separate from future API integration in{' '}
        <code className="rounded bg-amber-100/80 px-1.5 py-0.5 text-[11px] font-mono">
          src/lib/apiClient.ts
        </code>
        .
      </p>
    </div>
  );
}
