import type { ComponentType, ReactNode } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2.5 py-12 text-[13.5px] text-[#5B7280]">
      <Loader2 className="w-5 h-5 animate-spin text-[#0B8D8B]" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#F5C2C7] bg-[#FFF5F5] px-4 py-3.5 flex items-start gap-3 text-[13.5px] text-[#8A1C2B]"
    >
      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
      <div className="flex-1">
        <p>{message}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-2 font-semibold underline underline-offset-2">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#CFDCE3] bg-white px-6 py-10 text-center">
      <span className="mx-auto w-12 h-12 rounded-2xl bg-[#EAF6F6] text-[#0B8D8B] flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </span>
      <p className="mt-3 font-display text-[15px] font-bold text-[#0E2431]">{title}</p>
      {text && <p className="mt-1 text-[13px] text-[#5B7280] max-w-md mx-auto">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
