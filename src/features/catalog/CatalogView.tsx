import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../components/Feedback';
import { errorMessage, isAbortError } from '../../lib/api';
import type { MedicineSummary, MedicineTypeFilter } from '../../types';
import { fetchMedicines } from './api';
import { CATEGORIES, TYPE_FILTERS, categoryLabel } from './categories';
import { MedicineCard } from './MedicineCard';

interface CatalogViewProps {
  query: string;
  onClearQuery: () => void;
  category: string;
  onCategoryChange: (category: string) => void;
  type: MedicineTypeFilter;
  onTypeChange: (type: MedicineTypeFilter) => void;
  onOpenMedicine: (id: number) => void;
}

/** Search results (S-02): medicines with strength, form and manufacturer (FR-SRCH-02). */
export function CatalogView({
  query,
  onClearQuery,
  category,
  onCategoryChange,
  type,
  onTypeChange,
  onOpenMedicine,
}: CatalogViewProps) {
  const [items, setItems] = useState<MedicineSummary[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const trimmed = query.trim();
  const tooShort = trimmed.length === 1;

  useEffect(() => {
    if (tooShort) return;
    const controller = new AbortController();
    setStatus('loading');
    // Wait a moment after the last key press so we do not call the API on every letter.
    const timer = window.setTimeout(() => {
      fetchMedicines({ query: trimmed, category, type }, controller.signal)
        .then((data) => {
          setItems(data.items);
          setStatus('ready');
        })
        .catch((err: unknown) => {
          if (isAbortError(err)) return;
          setError(errorMessage(err));
          setStatus('error');
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, category, type, tooShort, reloadKey]);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold border transition-colors ${
      active
        ? 'bg-[#0B8D8B] border-[#0B8D8B] text-white'
        : 'bg-white border-[#DCE6EC] text-[#27404E] hover:border-[#0B8D8B]/50'
    }`;

  return (
    <div className="space-y-5 pb-12">
      <div>
        <h1 className="font-display text-[22px] font-extrabold text-[#0E2431]">Medicines</h1>
        <p className="text-[13.5px] text-[#5B7280]">
          {trimmed ? (
            <>
              Results for “{trimmed}”
              {category && <> in {categoryLabel(category)}</>}.{' '}
              <button type="button" onClick={onClearQuery} className="font-semibold text-[#0B8D8B] underline">
                Clear search
              </button>
            </>
          ) : (
            'Search from the bar above, or filter by category.'
          )}
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Category">
        <button type="button" className={chip(category === '')} onClick={() => onCategoryChange('')}>
          All categories
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" className={chip(category === c.id)} onClick={() => onCategoryChange(c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="inline-flex rounded-xl border border-[#DCE6EC] bg-white p-1" role="group" aria-label="Prescription">
        {TYPE_FILTERS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onTypeChange(t.id)}
            aria-pressed={type === t.id}
            className={`rounded-lg px-3 py-1.5 text-[12.5px] font-semibold ${
              type === t.id ? 'bg-[#E3F4F4] text-[#05595A]' : 'text-[#5B7280] hover:text-[#0E2431]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tooShort ? (
        <p className="text-[13.5px] text-[#5B7280]">Type at least 2 characters to search.</p>
      ) : status === 'loading' ? (
        <LoadingState label="Searching…" />
      ) : status === 'error' ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No medicine found"
          text="Check the spelling, try the active ingredient (for example “paracetamol”), or search in Arabic."
        />
      ) : (
        <>
          <p className="text-[12.5px] text-[#647B8A]">
            {items.length} {items.length === 1 ? 'medicine' : 'medicines'}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((medicine) => (
              <MedicineCard key={medicine.id} medicine={medicine} onOpen={onOpenMedicine} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
