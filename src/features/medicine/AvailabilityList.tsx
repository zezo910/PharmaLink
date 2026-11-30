import { Clock, FileWarning, MapPin, Phone, Store } from 'lucide-react';
import { EmptyState } from '../../components/Feedback';
import { formatEGP, hoursSince, timeAgo } from '../../lib/format';
import type { Availability } from '../../types';

function PriceComparison({ difference }: { difference: number }) {
  if (Math.abs(difference) < 0.005) {
    return <span className="text-[#047857]">Same as official price</span>;
  }
  if (difference > 0) {
    return <span className="text-[#9A4B00]">{formatEGP(difference)} above official price</span>;
  }
  return <span className="text-[#047857]">{formatEGP(-difference)} below official price</span>;
}

/** When the pharmacy last confirmed this number (TD-06). Older than a day gets a warning. */
export function Freshness({ updatedAt, staleHint = 'call first' }: { updatedAt: string; staleHint?: string }) {
  const stale = hoursSince(updatedAt) >= 24;
  return (
    <span className={`inline-flex items-center gap-1 ${stale ? 'text-[#9A4B00] font-semibold' : 'text-[#5B7280]'}`}>
      <Clock className="w-3.5 h-3.5" />
      {stale ? `Not updated for ${timeAgo(updatedAt).replace(' ago', '')}, ${staleHint}` : `Updated ${timeAgo(updatedAt)}`}
    </span>
  );
}

interface AvailabilityListProps {
  items: Availability[];
  requiresPrescription: boolean;
  /** Shown only when reserving is possible for the current user. */
  onReserve?: (item: Availability) => void;
}

/** Availability (S-03): verified pharmacies with packs left, update time and price (FR-SRCH-03, 04). */
export function AvailabilityList({ items, requiresPrescription, onReserve }: AvailabilityListProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Store}
        title="No pharmacy reports this medicine yet"
        text="Look at the alternatives below, or ask your pharmacist."
      />
    );
  }

  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const inStock = item.availableQuantity > 0;
        return (
          <li
            key={item.pharmacy.id}
            className={`rounded-2xl border p-4 ${inStock ? 'border-[#DCE6EC] bg-white' : 'border-[#E8EDF0] bg-[#F8FAFB]'}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:justify-between">
              <div className="min-w-0">
                <p className="font-display text-[14.5px] font-bold text-[#0E2431] flex flex-wrap items-center gap-2">
                  {item.pharmacy.name}
                  {item.pharmacy.isOpen24h && (
                    <span className="rounded-md bg-[#E3F4F4] px-1.5 py-0.5 text-[11px] font-semibold text-[#05595A]">
                      Open 24 h
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[12.5px] text-[#5B7280] flex items-start gap-1">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  {item.pharmacy.area} · {item.pharmacy.address} · about {item.pharmacy.demoDistanceKm} km (demo)
                </p>
                <a
                  href={`tel:${item.pharmacy.phone.replace(/\s+/g, '')}`}
                  className="mt-1 inline-flex items-center gap-1 text-[12.5px] text-[#0B8D8B] hover:underline"
                >
                  <Phone className="w-3.5 h-3.5" /> {item.pharmacy.phone}
                </a>
              </div>

              <div className="sm:text-right shrink-0 space-y-1 text-[12.5px]">
                <p className={`font-display text-[14px] font-bold ${inStock ? 'text-[#047857]' : 'text-[#6B7280]'}`}>
                  {inStock
                    ? `${item.availableQuantity} ${item.availableQuantity === 1 ? 'pack' : 'packs'} available`
                    : 'Out of stock'}
                </p>
                <p>
                  <Freshness updatedAt={item.lastUpdatedAt} />
                </p>
                <p className="tabular-nums font-semibold text-[#0E2431]">{formatEGP(item.pharmacyPrice)}</p>
                <p>
                  <PriceComparison difference={item.priceDifference} />
                </p>
              </div>
            </div>

            {onReserve && (
              <div className="mt-3 pt-3 border-t border-[#EEF3F6] flex justify-end">
                {requiresPrescription ? (
                  <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#9A4B00]">
                    <FileWarning className="w-4 h-4" /> Needs a prescription. Ask at the pharmacy.
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={() => onReserve(item)}
                    className="h-10 px-5 rounded-xl bg-[#0E837D] text-white font-display text-[13.5px] font-bold hover:bg-[#0A6C67] disabled:bg-[#CBD5DA] disabled:cursor-not-allowed"
                  >
                    {inStock ? 'Reserve here' : 'Not available'}
                  </button>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
