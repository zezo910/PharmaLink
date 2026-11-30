import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, Search } from 'lucide-react';
import { ErrorState, LoadingState } from '../../components/Feedback';
import { errorMessage } from '../../lib/api';
import { formatEGP } from '../../lib/format';
import type { StockItem } from '../../types';
import { Freshness } from '../medicine/AvailabilityList';
import { fetchStock, updateStock, type StockChange } from './api';

const iconButton =
  'w-9 h-9 rounded-lg border border-[#DCE6EC] bg-white flex items-center justify-center text-[#27404E] hover:border-[#0B8D8B]/60 disabled:opacity-50';

function StockRow({
  item,
  onChange,
}: {
  item: StockItem;
  onChange: (medicineId: number, change: StockChange) => Promise<void>;
}) {
  const [draft, setDraft] = useState(String(item.onHand));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setDraft(String(item.onHand)), [item.onHand]);

  const apply = async (change: StockChange) => {
    setBusy(true);
    setError('');
    try {
      await onChange(item.medicine.id, change);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const draftNumber = Number(draft);
  const draftValid = draft.trim() !== '' && Number.isInteger(draftNumber) && draftNumber >= 0;

  return (
    <li className="rounded-2xl border border-[#E3EBF0] bg-white p-4">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:justify-between">
        <div className="min-w-0 lg:flex-1">
          <p className="font-display text-[14px] font-bold text-[#0E2431]">
            {item.medicine.nameEn}
            {item.medicine.requiresPrescription && (
              <span className="ml-2 rounded-md bg-[#FFF4E5] px-1.5 py-0.5 text-[11px] font-semibold text-[#9A4B00]">Rx</span>
            )}
          </p>
          <p className="text-[12px] text-[#647B8A]">
            {item.medicine.manufacturer} · {item.medicine.packSize} · official {formatEGP(item.officialPrice)}
            {item.pharmacyPrice !== null && ` · your price ${formatEGP(item.pharmacyPrice)}`}
          </p>
          <p className="mt-1 text-[12px]">
            {item.carried && item.lastUpdatedAt ? (
              <Freshness updatedAt={item.lastUpdatedAt} staleHint="check the shelf" />
            ) : (
              <span className="text-[#647B8A]">Not in your stock yet. Enter a quantity to add it.</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-3">
          <dl className="flex gap-4 text-center text-[11.5px] text-[#647B8A]">
            <div>
              <dt>On shelf</dt>
              <dd className="tabular-nums font-display text-[16px] font-bold text-[#0E2431]">{item.onHand}</dd>
            </div>
            <div>
              <dt>Reserved</dt>
              <dd className="tabular-nums font-display text-[16px] font-bold text-[#0E2431]">{item.reserved}</dd>
            </div>
            <div>
              <dt>Available</dt>
              <dd className="tabular-nums font-display text-[16px] font-bold text-[#047857]">{item.available}</dd>
            </div>
          </dl>

          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="One pack less" disabled={busy || item.onHand <= item.reserved} onClick={() => void apply({ delta: -1 })} className={iconButton}>
              <Minus className="w-4 h-4" />
            </button>
            <button type="button" aria-label="One pack more" disabled={busy} onClick={() => void apply({ delta: 1 })} className={iconButton}>
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (draftValid) void apply({ quantity: draftNumber });
            }}
          >
            <input
              type="number"
              min={0}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label={`Packs on shelf for ${item.medicine.nameEn}`}
              className="h-9 w-20 rounded-lg border border-[#DCE6EC] px-2 text-[13px] tabular-nums"
            />
            <button type="submit" disabled={busy || !draftValid || draftNumber === item.onHand} className="h-9 px-3 rounded-lg bg-[#0E837D] text-white text-[12.5px] font-semibold hover:bg-[#0A6C67] disabled:opacity-50">
              Save
            </button>
          </form>

          {item.carried && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void apply({ confirm: true })}
              title="The count is still right: refresh the update time"
              className="h-9 px-3 rounded-lg border border-[#DCE6EC] text-[12.5px] font-semibold text-[#27404E] hover:border-[#0B8D8B]/60 inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Check className="w-4 h-4 text-[#0B8D8B]" /> Still correct
            </button>
          )}
        </div>
      </div>
      {error && (
        <div className="mt-3">
          <ErrorState message={error} />
        </div>
      )}
    </li>
  );
}

/** Stock manager (S-12, UC-11): exact packs, with the time of every change (TD-06, TD-14). */
export function StockManager({ active = true }: { active?: boolean }) {
  const [items, setItems] = useState<StockItem[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [onlyCarried, setOnlyCarried] = useState(true);

  const load = useCallback(async () => {
    try {
      setItems(await fetchStock());
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  // Reload when the tab is opened, so reserved numbers include the latest accepted reservations.
  useEffect(() => {
    if (active) void load();
  }, [active, load]);

  const change = async (medicineId: number, stockChange: StockChange) => {
    const updated = await updateStock(medicineId, stockChange);
    setItems((prev) => prev?.map((i) => (i.medicine.id === medicineId ? updated : i)) ?? null);
  };

  const visible = useMemo(() => {
    const text = filter.trim().toLowerCase();
    return (items ?? []).filter(
      (i) =>
        (!onlyCarried || i.carried) &&
        (!text || i.medicine.nameEn.toLowerCase().includes(text) || i.medicine.nameAr.includes(filter.trim()))
    );
  }, [items, filter, onlyCarried]);

  if (error && items === null) return <ErrorState message={error} onRetry={() => void load()} />;
  if (items === null) return <LoadingState label="Loading stock…" />;

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[#5B7280]">
        Use − when you sell a pack at the counter and + when a pack arrives, or type the exact count.
        Customers see “available” = on shelf − reserved, with the time of your last change.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#6B808E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter medicines"
            aria-label="Filter medicines"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#DCE6EC] bg-white text-[13px]"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-[13px] text-[#27404E]">
          <input type="checkbox" checked={onlyCarried} onChange={(e) => setOnlyCarried(e.target.checked)} />
          Only medicines in my stock
        </label>
      </div>
      {error && <ErrorState message={error} />}
      <ul className="space-y-2.5">
        {visible.map((item) => (
          <StockRow key={item.medicine.id} item={item} onChange={change} />
        ))}
      </ul>
      {visible.length === 0 && <p className="text-[13px] text-[#647B8A]">No medicine matches this filter.</p>}
    </div>
  );
}
