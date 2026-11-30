import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, MapPin, Phone } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../components/Feedback';
import { errorMessage } from '../../lib/api';
import { formatDateTime, timeAgo } from '../../lib/format';
import { useInterval } from '../../lib/useInterval';
import type { Reservation } from '../../types';
import { cancelMyReservation, fetchMyReservations } from './api';
import { StatusBadge } from './StatusBadge';

const STEPS = ['Requested', 'Accepted', 'Collected'];

function Progress({ status }: { status: Reservation['status'] }) {
  const reached = status === 'REQUESTED' ? 1 : status === 'ACCEPTED' ? 2 : status === 'COLLECTED' ? 3 : 0;
  if (reached === 0) return null;
  return (
    <ol className="flex items-center gap-2 text-[11.5px]" aria-label="Progress">
      {STEPS.map((step, i) => (
        <li key={step} className={`flex items-center gap-2 ${i < reached ? 'text-[#05595A] font-semibold' : 'text-[#9AAAB4]'}`}>
          <span className={`w-2 h-2 rounded-full ${i < reached ? 'bg-[#0B8D8B]' : 'bg-[#D5DEE3]'}`} />
          {step}
          {i < STEPS.length - 1 && <span className="w-6 h-px bg-[#D5DEE3]" />}
        </li>
      ))}
    </ol>
  );
}

function ReservationCard({
  reservation,
  onCancel,
}: {
  reservation: Reservation;
  onCancel: (id: number) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = reservation.status === 'REQUESTED' || reservation.status === 'ACCEPTED';

  return (
    <li className="rounded-2xl border border-[#E3EBF0] bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-[15px] font-bold text-[#0E2431]">{reservation.medicine.nameEn}</p>
          <p className="text-[12.5px] text-[#647B8A]">
            {reservation.quantity} × {reservation.medicine.packSize} · requested {timeAgo(reservation.createdAt)}
          </p>
        </div>
        <StatusBadge status={reservation.status} />
      </div>

      <Progress status={reservation.status} />

      <div className="text-[12.5px] text-[#27404E] space-y-1">
        <p className="font-semibold">{reservation.pharmacy.name}</p>
        <p className="flex items-center gap-1 text-[#5B7280]">
          <MapPin className="w-3.5 h-3.5" /> {reservation.pharmacy.address}
        </p>
        <a href={`tel:${reservation.pharmacy.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1 text-[#0B8D8B] hover:underline">
          <Phone className="w-3.5 h-3.5" /> {reservation.pharmacy.phone}
        </a>
      </div>

      {active && (
        <div className="rounded-xl bg-[#F6FAFB] border border-[#E3EBF0] px-3.5 py-2.5">
          <p className="text-[11.5px] text-[#647B8A]">Pickup code</p>
          <p className="font-mono text-[22px] font-bold tracking-[0.2em] text-[#04333D]">{reservation.code}</p>
        </div>
      )}

      {reservation.customerNote && <p className="text-[12.5px] text-[#5B7280]">Your note: {reservation.customerNote}</p>}
      {reservation.pharmacyNote && (
        <p className="text-[12.5px] text-[#27404E]">
          <span className="font-semibold">Pharmacy:</span> {reservation.pharmacyNote}
        </p>
      )}
      <p className="text-[11.5px] text-[#7A909E]">Last change: {formatDateTime(reservation.updatedAt)}</p>

      {active && (
        <div className="flex flex-wrap gap-2 pt-1">
          {!confirming ? (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="h-9 px-4 rounded-xl border border-[#F0C2C8] text-[12.5px] font-semibold text-[#8A1C2B] hover:bg-[#FFF5F5]"
            >
              Cancel reservation
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onCancel(reservation.id);
                  } finally {
                    setBusy(false);
                    setConfirming(false);
                  }
                }}
                className="h-9 px-4 rounded-xl bg-[#B42335] text-[12.5px] font-semibold text-white hover:bg-[#981C2C] disabled:opacity-60"
              >
                Yes, cancel it
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="h-9 px-4 rounded-xl border border-[#DCE6EC] text-[12.5px] font-semibold text-[#27404E]">
                Keep it
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}

/** My reservations (S-07, UC-06, UC-07). Refreshes every 10 seconds. */
export function MyReservationsView({ onBrowse }: { onBrowse: () => void }) {
  const [items, setItems] = useState<Reservation[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await fetchMyReservations());
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useInterval(() => void load(), 10_000);

  const cancel = async (id: number) => {
    try {
      const updated = await cancelMyReservation(id);
      setItems((prev) => prev?.map((r) => (r.id === id ? updated : r)) ?? null);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const active = items?.filter((r) => r.status === 'REQUESTED' || r.status === 'ACCEPTED') ?? [];
  const past = items?.filter((r) => r.status !== 'REQUESTED' && r.status !== 'ACCEPTED') ?? [];

  return (
    <div className="space-y-5 pb-12">
      <div>
        <h1 className="font-display text-[22px] font-extrabold text-[#0E2431]">My reservations</h1>
        <p className="text-[13.5px] text-[#5B7280]">Updates every 10 seconds. Pay at the pharmacy when you collect.</p>
      </div>

      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {items === null && !error && <LoadingState label="Loading your reservations…" />}

      {items !== null && items.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="No reservations yet"
          text="Search for a medicine, choose a pharmacy that has it, and reserve it."
          action={
            <button type="button" onClick={onBrowse} className="h-10 px-5 rounded-xl bg-[#0E837D] text-white text-[13.5px] font-semibold hover:bg-[#0A6C67]">
              Find a medicine
            </button>
          }
        />
      )}

      {active.length > 0 && (
        <section>
          <h2 className="font-display text-[15px] font-bold text-[#0E2431] mb-2">Active</h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {active.map((r) => (
              <ReservationCard key={r.id} reservation={r} onCancel={cancel} />
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="font-display text-[15px] font-bold text-[#0E2431] mb-2">Past</h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {past.map((r) => (
              <ReservationCard key={r.id} reservation={r} onCancel={cancel} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
