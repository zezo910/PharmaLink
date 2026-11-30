import { ChevronRight } from 'lucide-react';
import { formatEGP } from '../../lib/format';
import type { Alternatives, MedicineSummary } from '../../types';

function AlternativeRow({
  medicine,
  tag,
  onOpen,
}: {
  medicine: MedicineSummary;
  tag?: string;
  onOpen: (id: number) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(medicine.id)}
      className="w-full flex items-center justify-between gap-3 rounded-xl border border-[#E3EBF0] bg-white px-3.5 py-3 text-left hover:border-[#0B8D8B]/50"
    >
      <div className="min-w-0">
        <p className="text-[13.5px] font-semibold text-[#0E2431] flex flex-wrap items-center gap-2">
          {medicine.nameEn}
          {tag && (
            <span className="rounded-md bg-[#E7F6EF] px-1.5 py-0.5 text-[11px] font-semibold text-[#06603F]">{tag}</span>
          )}
        </p>
        <p className="text-[12px] text-[#647B8A]">
          {medicine.manufacturer} · official {formatEGP(medicine.officialPrice)} ·{' '}
          {medicine.pharmaciesInStock > 0
            ? `in stock at ${medicine.pharmaciesInStock} ${medicine.pharmaciesInStock === 1 ? 'pharmacy' : 'pharmacies'}`
            : 'not in stock now'}
        </p>
      </div>
      <ChevronRight className="w-4 h-4 text-[#0B8D8B] shrink-0" />
    </button>
  );
}

/**
 * DR-01: equivalents have the same active ingredients, strength and dosage form.
 * A different strength is shown in its own group that needs the doctor's approval.
 */
export function AlternativesPanel({
  alternatives,
  currentPrice,
  onOpen,
}: {
  alternatives: Alternatives;
  currentPrice: number;
  onOpen: (id: number) => void;
}) {
  const { equivalents, needsDoctorApproval } = alternatives;
  if (equivalents.length === 0 && needsDoctorApproval.length === 0) {
    return (
      <p className="text-[13px] text-[#5B7280]">
        No equivalent in our catalogue. Ask your pharmacist.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {equivalents.length > 0 && (
        <div>
          <p className="text-[12.5px] font-semibold text-[#27404E]">
            Equivalent: same active ingredient, strength and form
          </p>
          <div className="mt-2 space-y-2">
            {equivalents.map((m) => (
              <AlternativeRow
                key={m.id}
                medicine={m}
                tag={m.officialPrice < currentPrice ? 'Cheaper equivalent' : undefined}
                onOpen={onOpen}
              />
            ))}
          </div>
        </div>
      )}
      {needsDoctorApproval.length > 0 && (
        <div className="rounded-2xl border border-[#F5D9A8] bg-[#FFFBF2] p-3">
          <p className="text-[12.5px] font-semibold text-[#9A4B00]">
            Different strength: needs your doctor's approval
          </p>
          <div className="mt-2 space-y-2">
            {needsDoctorApproval.map((m) => (
              <AlternativeRow key={m.id} medicine={m} onOpen={onOpen} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
