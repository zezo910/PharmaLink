import type { ComponentType } from 'react';
import { CheckCircle2, Hourglass, PackageCheck, ShieldAlert, X } from 'lucide-react';
import type { ReservationStatus } from '../../types';

const STATUS: Record<
  ReservationStatus,
  { label: string; className: string; icon: ComponentType<{ className?: string }> }
> = {
  REQUESTED: { label: 'Waiting for the pharmacy', className: 'bg-[#FFF4E5] text-[#9A4B00]', icon: Hourglass },
  ACCEPTED: { label: 'Accepted · ready for pickup', className: 'bg-[#E3F4F4] text-[#05595A]', icon: CheckCircle2 },
  COLLECTED: { label: 'Collected', className: 'bg-[#E7F6EF] text-[#06603F]', icon: PackageCheck },
  REJECTED: { label: 'Rejected', className: 'bg-[#FDECEC] text-[#8A1C2B]', icon: ShieldAlert },
  CANCELLED: { label: 'Cancelled', className: 'bg-[#EEF2F4] text-[#4B5D69]', icon: X },
};

/** Status is shown as text and icon, never by colour alone (NFR-10). */
export function StatusBadge({ status }: { status: ReservationStatus }) {
  const info = STATUS[status];
  const Icon = info.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${info.className}`}>
      <Icon className="w-3.5 h-3.5" />
      {info.label}
    </span>
  );
}
