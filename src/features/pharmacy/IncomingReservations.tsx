import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../components/Feedback';
import { errorMessage } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { useInterval } from '../../lib/useInterval';
import type { PharmacyReservation, RejectReason } from '../../types';
import { StatusBadge } from '../reservations/StatusBadge';
import { fetchPharmacyReservations, updatePharmacyReservation, type ReservationAction } from './api';

const REJECT_OPTIONS: Array<{ id: RejectReason; label: string }> = [
  { id: 'OUT_OF_STOCK', label: 'Out of stock' },
  { id: 'CANNOT_RESERVE', label: 'Cannot reserve now' },
  { id: 'OTHER', label: 'Other reason' },
];

const buttonBase = 'h-9 px-4 rounded-xl text-[12.5px] font-semibold disabled:opacity-60 inline-flex items-center gap-1.5';

function ReservationRequest({
  reservation,
  onAction,
}: {
  reservation: PharmacyReservation;
  onAction: (id: number, change: ReservationAction) => Promise<void>;
}) {
  const [panel, setPanel] = useState<'none' | 'reject' | 'cancel'>('none');
  const [rejectReason, setRejectReason] = useState<RejectReason>('OUT_OF_STOCK');
  const [details, setDetails] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (change: ReservationAction) => {
    setBusy(true);
    setError('');
    try {
      await onAction(reservation.id, change);
      setPanel('none');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const notEnough =
    reservation.status === 'REQUESTED' && reservation.availableQuantity < reservation.quantity;

  return (
    <li className="rounded-2xl border border-[#E3EBF0] bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-[15px] font-bold text-[#0E2431]">
            {reservation.quantity} × {reservation.medicine.nameEn}
          </p>
          <p className="text-[12.5px] text-[#647B8A]">
            For {reservation.customerFirstName} · {timeAgo(reservation.createdAt)} · {reservation.medicine.packSize}
          </p>
        </div>
        <StatusBadge status={reservation.status} />
      </div>

      {reservation.customerNote && (
        <p className="text-[12.5px] text-[#27404E]">
          <span className="font-semibold">Customer note:</span> {reservation.customerNote}
        </p>
      )}
      {reservation.pharmacyNote && <p className="text-[12.5px] text-[#5B7280]">{reservation.pharmacyNote}</p>}

      {reservation.status === 'REQUESTED' && (
        <p className={`text-[12.5px] flex items-center gap-1.5 ${notEnough ? 'text-[#9A4B00] font-semibold' : 'text-[#5B7280]'}`}>
          {notEnough && <AlertCircle className="w-4 h-4" />}
          Available now: {reservation.availableQuantity}
          {notEnough && ' (update your stock or reject)'}
        </p>
      )}

      {reservation.status === 'REQUESTED' && panel === 'none' && (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void run({ action: 'accept' })} className={`${buttonBase} bg-[#0E837D] text-white hover:bg-[#0A6C67]`}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Accept and set aside
          </button>
          <button type="button" disabled={busy} onClick={() => setPanel('reject')} className={`${buttonBase} border border-[#F0C2C8] text-[#8A1C2B] hover:bg-[#FFF5F5]`}>
            Reject
          </button>
        </div>
      )}

      {reservation.status === 'REQUESTED' && panel === 'reject' && (
        <div className="rounded-xl border border-[#F0C2C8] bg-[#FFF9F9] p-3 space-y-2">
          <p className="text-[12.5px] font-semibold text-[#8A1C2B]">Why are you rejecting it?</p>
          <div className="flex flex-wrap gap-2">
            {REJECT_OPTIONS.map((option) => (
              <label key={option.id} className="inline-flex items-center gap-1.5 text-[12.5px] text-[#27404E]">
                <input type="radio" name={`reject-${reservation.id}`} checked={rejectReason === option.id} onChange={() => setRejectReason(option.id)} />
                {option.label}
              </label>
            ))}
          </div>
          {rejectReason === 'OTHER' && (
            <input value={details} onChange={(e) => setDetails(e.target.value)} maxLength={200} placeholder="Write the reason" className="w-full h-9 rounded-lg border border-[#DCE6EC] px-3 text-[12.5px]" />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void run({ action: 'reject', reason: rejectReason, details: rejectReason === 'OTHER' ? details : undefined })}
              className={`${buttonBase} bg-[#B42335] text-white hover:bg-[#981C2C]`}
            >
              Confirm reject
            </button>
            <button type="button" onClick={() => setPanel('none')} className={`${buttonBase} border border-[#DCE6EC] text-[#27404E]`}>
              Back
            </button>
          </div>
        </div>
      )}

      {reservation.status === 'ACCEPTED' && panel === 'none' && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run({ action: 'collect', code });
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Pickup code"
            aria-label="Pickup code from the customer"
            maxLength={8}
            className="h-9 w-36 rounded-lg border border-[#DCE6EC] px-3 font-mono text-[13px] tracking-widest uppercase"
          />
          <button type="submit" disabled={busy || code.trim().length < 6} className={`${buttonBase} bg-[#0E837D] text-white hover:bg-[#0A6C67]`}>
            Mark collected
          </button>
          <button type="button" onClick={() => setPanel('cancel')} className={`${buttonBase} border border-[#DCE6EC] text-[#27404E]`}>
            Cancel…
          </button>
        </form>
      )}

      {reservation.status === 'ACCEPTED' && panel === 'cancel' && (
        <div className="rounded-xl border border-[#DCE6EC] bg-[#F8FAFB] p-3 space-y-2">
          <input value={details} onChange={(e) => setDetails(e.target.value)} maxLength={200} placeholder="Reason, e.g. damaged pack" className="w-full h-9 rounded-lg border border-[#DCE6EC] px-3 text-[12.5px]" />
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => void run({ action: 'cancel', reason: details })} className={`${buttonBase} bg-[#B42335] text-white hover:bg-[#981C2C]`}>
              Cancel reservation
            </button>
            <button type="button" onClick={() => setPanel('none')} className={`${buttonBase} border border-[#DCE6EC] text-[#27404E]`}>
              Back
            </button>
          </div>
        </div>
      )}

      {error && <ErrorState message={error} />}
    </li>
  );
}

/** Incoming reservations (S-11, UC-12): accept, reject, collect with code, or cancel. */
export function IncomingReservations({ onCountChange }: { onCountChange?: (requested: number) => void }) {
  const [items, setItems] = useState<PharmacyReservation[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const list = await fetchPharmacyReservations();
      setItems(list);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useInterval(() => void load(), 10_000);

  const requested = items?.filter((r) => r.status === 'REQUESTED') ?? [];
  const accepted = items?.filter((r) => r.status === 'ACCEPTED') ?? [];
  const history = items?.filter((r) => r.status !== 'REQUESTED' && r.status !== 'ACCEPTED').slice(0, 10) ?? [];

  useEffect(() => {
    onCountChange?.(requested.length);
  }, [requested.length, onCountChange]);

  const act = async (id: number, change: ReservationAction) => {
    const updated = await updatePharmacyReservation(id, change);
    setItems((prev) => prev?.map((r) => (r.id === id ? updated : r)) ?? null);
    void load();
  };

  if (error && items === null) return <ErrorState message={error} onRetry={() => void load()} />;
  if (items === null) return <LoadingState label="Loading reservations…" />;

  const section = (title: string, list: PharmacyReservation[], empty: string) => (
    <section>
      <h3 className="font-display text-[15px] font-bold text-[#0E2431] mb-2">
        {title} <span className="tabular-nums text-[#647B8A]">({list.length})</span>
      </h3>
      {list.length === 0 ? (
        <p className="text-[13px] text-[#647B8A]">{empty}</p>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {list.map((r) => (
            <ReservationRequest key={r.id} reservation={r} onAction={act} />
          ))}
        </ul>
      )}
    </section>
  );

  if (items.length === 0) {
    return (
      <EmptyState icon={Inbox} title="No reservations yet" text="New requests appear here within 10 seconds." />
    );
  }

  return (
    <div className="space-y-6">
      {error && <ErrorState message={error} />}
      {section('New requests', requested, 'No new requests.')}
      {section('Waiting for pickup', accepted, 'Nothing waiting for pickup.')}
      {history.length > 0 && section('Recent history', history, '')}
    </div>
  );
}
