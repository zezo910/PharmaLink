import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Disclaimer } from '../../components/Disclaimer';
import { ErrorState } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { errorMessage } from '../../lib/api';
import { formatEGP } from '../../lib/format';
import type { Availability, MedicineDetail, Reservation } from '../../types';
import { createReservation } from './api';

export interface ReserveTarget {
  medicine: MedicineDetail;
  availability: Availability;
}

const MAX_QUANTITY = 3;

interface ReserveDialogProps {
  target: ReserveTarget | null;
  onClose: () => void;
  onViewReservations: () => void;
}

/** Reservation form (S-06, UC-05): 1–3 packs, an optional note, then the pickup code. */
export function ReserveDialog({ target, onClose, onViewReservations }: ReserveDialogProps) {
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<Reservation | null>(null);

  useEffect(() => {
    setQuantity(1);
    setNote('');
    setError('');
    setCreated(null);
  }, [target]);

  if (!target) return null;
  const { medicine, availability } = target;
  const maxQuantity = Math.max(1, Math.min(MAX_QUANTITY, availability.availableQuantity));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const reservation = await createReservation({
        pharmacyId: availability.pharmacy.id,
        medicineId: medicine.id,
        quantity,
        note: note.trim() || undefined,
      });
      setCreated(reservation);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title={created ? 'Reservation sent' : 'Reserve medicine'} onClose={onClose}>
      {created ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto w-12 h-12 text-[#0B8D8B]" />
          <p className="text-[14px] text-[#27404E]">
            {created.pharmacy.name} will confirm your reservation. Show this pickup code at the counter:
          </p>
          <p className="font-mono text-[30px] font-bold tracking-[0.25em] text-[#04333D]">{created.code}</p>
          <p className="text-[12.5px] text-[#647B8A]">You can follow its status in “My reservations”.</p>
          <button
            type="button"
            onClick={onViewReservations}
            className="w-full h-11 rounded-xl bg-[#0E837D] text-white font-display text-[14px] font-bold hover:bg-[#0A6C67]"
          >
            View my reservations
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="rounded-2xl bg-[#F6FAFB] border border-[#E3EBF0] p-3.5 text-[13px] text-[#27404E] space-y-1">
            <p className="font-display text-[14px] font-bold text-[#0E2431]">{medicine.nameEn}</p>
            <p>
              {availability.pharmacy.name} · {availability.pharmacy.area}
            </p>
            <p>
              {formatEGP(availability.pharmacyPrice)} per pack · {availability.availableQuantity} available
            </p>
          </div>

          <label className="block text-[12.5px] font-semibold text-[#27404E]">
            Packs to reserve
            <select
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="mt-1 w-full h-11 rounded-xl border border-[#DCE6EC] bg-white px-3 text-[13.5px]"
            >
              {Array.from({ length: maxQuantity }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'pack' : 'packs'} · {formatEGP(n * availability.pharmacyPrice)}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-[12.5px] font-semibold text-[#27404E]">
            Note for the pharmacy (optional)
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              rows={2}
              placeholder="e.g. I will come after 6 pm"
              className="mt-1 w-full rounded-xl border border-[#DCE6EC] bg-white px-3 py-2 text-[13.5px]"
            />
          </label>

          <p className="text-[12px] text-[#647B8A]">
            You pay at the pharmacy when you collect. Nothing is charged online.
          </p>
          <Disclaimer />
          {error && <ErrorState message={error} />}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-xl bg-[#0E837D] text-white font-display text-[14px] font-bold hover:bg-[#0A6C67] disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            Confirm reservation
          </button>
        </form>
      )}
    </Modal>
  );
}
