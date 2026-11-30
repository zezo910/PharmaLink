import { useEffect, useState } from 'react';
import { Building2, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { ErrorState, LoadingState } from '../../components/Feedback';
import { errorMessage, isAbortError } from '../../lib/api';
import type { PharmacySummary } from '../../types';
import { fetchPharmacies } from './api';

/** Verified pharmacies on PharmaLink. A real map is planned for Phase 2 (TD-08). */
export function PharmaciesView() {
  const [items, setItems] = useState<PharmacySummary[] | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    fetchPharmacies(controller.signal)
      .then(setItems)
      .catch((err: unknown) => {
        if (!isAbortError(err)) setError(errorMessage(err));
      });
    return () => controller.abort();
  }, [reloadKey]);

  return (
    <div className="space-y-5 pb-12">
      <div>
        <h1 className="font-display text-[22px] font-extrabold text-[#0E2431]">Pharmacies</h1>
        <p className="text-[13.5px] text-[#5B7280]">
          Only pharmacies verified by the PharmaLink team appear here. Distances are demo values; a
          real map comes in Phase 2.
        </p>
      </div>

      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
      {!error && items === null && <LoadingState label="Loading pharmacies…" />}

      {items && (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((p) => (
            <li key={p.id} className="rounded-2xl border border-[#E3EBF0] bg-white p-4 space-y-2">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#EAF6F6] text-[#0B8D8B] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[15px] font-bold text-[#0E2431]">{p.name}</p>
                  <p className="text-[12.5px] text-[#5B7280]">
                    {p.area}, {p.governorate} · about {p.demoDistanceKm} km (demo)
                  </p>
                </div>
              </div>
              <p className="flex items-start gap-1 text-[12.5px] text-[#27404E]">
                <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {p.address}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#E7F6EF] px-2 py-0.5 font-semibold text-[#06603F]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                </span>
                {p.isOpen24h && (
                  <span className="rounded-md bg-[#E3F4F4] px-2 py-0.5 font-semibold text-[#05595A]">Open 24 h</span>
                )}
                <span className="text-[#5B7280]">{p.medicinesInStock} medicines in stock</span>
              </div>
              <a href={`tel:${p.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0B8D8B] hover:underline">
                <Phone className="w-3.5 h-3.5" /> {p.phone}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
