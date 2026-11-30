import { useEffect, useState } from 'react';
import { ArrowRight, Building2, Clock, Search, ShieldCheck } from 'lucide-react';
import { ErrorState, LoadingState } from '../../components/Feedback';
import { errorMessage, isAbortError } from '../../lib/api';
import type { MedicineSummary } from '../../types';
import { fetchMedicines } from './api';
import { CATEGORIES } from './categories';
import { MedicineCard } from './MedicineCard';

const QUICK_SEARCHES = ['Paracetamol', 'باراسيتامول', 'Ibuprofen', 'ORS', 'Vitamin D'];

const STEPS = [
  {
    icon: Search,
    title: 'Search',
    text: 'Type a medicine or active ingredient, in English or Arabic.',
  },
  {
    icon: Building2,
    title: 'Compare pharmacies',
    text: 'See packs left, when the stock was last updated, and the price next to the official price.',
  },
  {
    icon: ShieldCheck,
    title: 'Reserve and pick up',
    text: 'Reserve at the pharmacy you choose and show your pickup code at the counter.',
  },
];

interface HomeViewProps {
  onSearch: (query: string) => void;
  onOpenMedicine: (id: number) => void;
  onBrowseCategory: (categoryId: string) => void;
}

export function HomeView({ onSearch, onOpenMedicine, onBrowseCategory }: HomeViewProps) {
  const [draft, setDraft] = useState('');
  const [popular, setPopular] = useState<MedicineSummary[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    fetchMedicines({}, controller.signal)
      .then((data) => {
        const inStock = data.items
          .filter((m) => m.pharmaciesInStock > 0)
          .sort((a, b) => b.pharmaciesInStock - a.pharmaciesInStock);
        setPopular(inStock.slice(0, 6));
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (isAbortError(err)) return;
        setError(errorMessage(err));
        setStatus('error');
      });
    return () => controller.abort();
  }, [reloadKey]);

  return (
    <div className="space-y-8 pb-12">
      <section className="rounded-3xl bg-gradient-to-br from-[#04333D] via-[#075563] to-[#0B7D7D] text-white px-6 py-8 sm:px-10 sm:py-10">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium text-[#BDEBEE]">
          <Clock className="w-3.5 h-3.5" /> Live stock with the time of its last update
        </p>
        <h1 className="mt-4 font-display text-[26px] sm:text-[32px] font-extrabold leading-tight max-w-2xl">
          Find your medicine at a pharmacy near you
        </h1>
        <p className="mt-2 text-[14px] sm:text-[15px] text-[#CFEFF1] max-w-2xl">
          See which pharmacy has it now, how many packs are left, and the price next to the official
          price. Then reserve it before you go.
        </p>

        <form
          className="mt-6 flex flex-col sm:flex-row gap-2.5 max-w-2xl"
          onSubmit={(e) => {
            e.preventDefault();
            onSearch(draft);
          }}
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B808E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Paracetamol or باراسيتامول"
              aria-label="Medicine name"
              className="w-full h-12 pl-10 pr-3 rounded-xl bg-white text-[14px] text-[#0E2431] placeholder:text-[#7E929F] focus:outline-none focus:ring-4 focus:ring-[#5EEAD4]/40"
            />
          </div>
          <button
            type="submit"
            className="h-12 px-6 rounded-xl bg-[#5EEAD4] text-[#04333D] font-display text-[14px] font-bold hover:bg-[#7FF0DF] inline-flex items-center justify-center gap-2"
          >
            Search <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_SEARCHES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSearch(q)}
              className="rounded-full border border-white/25 px-3 py-1 text-[12.5px] text-white hover:bg-white/10"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="grid gap-3 sm:grid-cols-3">
        <h2 id="how-it-works" className="sr-only">
          How it works
        </h2>
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="rounded-2xl bg-white border border-[#E3EBF0] p-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#EAF6F6] text-[#0B8D8B] flex items-center justify-center">
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <p className="font-display text-[14px] font-bold text-[#0E2431]">
                  {index + 1}. {step.title}
                </p>
              </div>
              <p className="mt-2 text-[13px] text-[#5B7280] leading-relaxed">{step.text}</p>
            </div>
          );
        })}
      </section>

      <section aria-labelledby="categories-title">
        <h2 id="categories-title" className="font-display text-[17px] font-bold text-[#0E2431]">
          Browse by category
        </h2>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onBrowseCategory(category.id)}
                className="flex items-center gap-2.5 rounded-xl bg-white border border-[#E3EBF0] px-3.5 py-3 text-left text-[13.5px] font-semibold text-[#0E2431] hover:border-[#0B8D8B]/50"
              >
                <Icon className="w-[18px] h-[18px] text-[#0B8D8B] shrink-0" />
                {category.label}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="available-title">
        <h2 id="available-title" className="font-display text-[17px] font-bold text-[#0E2431]">
          Available now
        </h2>
        <p className="text-[13px] text-[#5B7280]">Medicines in stock at the most pharmacies.</p>
        <div className="mt-3">
          {status === 'loading' && <LoadingState label="Loading medicines…" />}
          {status === 'error' && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
          {status === 'ready' && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {popular.map((medicine) => (
                <MedicineCard key={medicine.id} medicine={medicine} onOpen={onOpenMedicine} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
