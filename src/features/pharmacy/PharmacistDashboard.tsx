import { useState } from 'react';
import { ClipboardList, Package, Store } from 'lucide-react';
import type { User } from '../../types';
import { IncomingReservations } from './IncomingReservations';
import { StockManager } from './StockManager';

type Tab = 'reservations' | 'stock';

/** Pharmacist home (S-11 and S-12). */
export function PharmacistDashboard({ user }: { user: User }) {
  const [tab, setTab] = useState<Tab>('reservations');
  const [newRequests, setNewRequests] = useState(0);

  const tabs: Array<{ id: Tab; label: string; icon: typeof ClipboardList; badge?: number }> = [
    { id: 'reservations', label: 'Reservations', icon: ClipboardList, badge: newRequests },
    { id: 'stock', label: 'Stock', icon: Package },
  ];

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

      <div className="inline-flex rounded-xl border border-[#DCE6EC] bg-white p-1" role="tablist">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-semibold ${
                tab === t.id ? 'bg-[#E3F4F4] text-[#05595A]' : 'text-[#5B7280] hover:text-[#0E2431]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
              {t.badge !== undefined && t.badge > 0 && (
                <span className="tabular-nums rounded-md bg-[#0B8D8B] px-1.5 text-[11px] text-white">{t.badge}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Both tabs stay mounted, so reservations keep refreshing while you edit stock. */}
      <div hidden={tab !== 'reservations'}>
        <IncomingReservations onCountChange={setNewRequests} />
      </div>
      <div hidden={tab !== 'stock'}>
        <StockManager active={tab === 'stock'} />
      </div>
    </div>
  );
}
