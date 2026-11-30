import { Store } from 'lucide-react';
import type { User } from '../../types';
import { IncomingReservations } from './IncomingReservations';

/** Pharmacist home (S-11): incoming reservations. */
export function PharmacistDashboard({ user }: { user: User }) {
  return (
    <div className="space-y-5 pb-12">
      <div className="rounded-3xl bg-white border border-[#E3EBF0] p-5 flex items-center gap-4">
        <span className="w-12 h-12 rounded-2xl bg-[#EAF6F6] text-[#0B8D8B] flex items-center justify-center shrink-0">
          <Store className="w-6 h-6" />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-[20px] font-extrabold text-[#0E2431] truncate">
            {user.pharmacy?.name ?? 'Pharmacy dashboard'}
          </h1>
          <p className="text-[13px] text-[#5B7280]">
            {user.pharmacy?.area} · signed in as {user.fullName}
          </p>
        </div>
      </div>

      <IncomingReservations />
    </div>
  );
}
