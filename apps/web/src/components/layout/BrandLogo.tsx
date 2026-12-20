import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/cn';

export function BrandLogo({
  tone = 'light',
  compact = false,
  className,
}: {
  tone?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}) {
  const isLightText = tone === 'dark';
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
          isLightText
            ? 'bg-brand text-white shadow-sm'
            : 'bg-navy text-white shadow-sm'
        )}
      >
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div
            className={cn(
              'text-[15px] font-bold tracking-tight',
              isLightText ? 'text-white' : 'text-navy'
            )}
          >
            PARIKSHAHUB
          </div>
          <div
            className={cn(
              'text-[10px] font-medium uppercase tracking-[0.08em]',
              isLightText ? 'text-slate-400' : 'text-navy-500'
            )}
          >
            Exam Operations Suite
          </div>
        </div>
      )}
    </div>
  );
}
