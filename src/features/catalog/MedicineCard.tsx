import { ChevronRight, FileWarning, Pill, ShieldCheck } from 'lucide-react';
import { formatEGP } from '../../lib/format';
import type { MedicineSummary } from '../../types';

export function PrescriptionBadge({ required }: { required: boolean }) {
  return required ? (
    <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF4E5] px-2 py-0.5 text-[11.5px] font-semibold text-[#9A4B00]">
      <FileWarning className="w-3.5 h-3.5" /> Prescription only
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-md bg-[#E7F6EF] px-2 py-0.5 text-[11.5px] font-semibold text-[#06603F]">
      <ShieldCheck className="w-3.5 h-3.5" /> No prescription needed
    </span>
  );
}

export function MedicineCard({
  medicine,
  onOpen,
}: {
  medicine: MedicineSummary;
  onOpen: (id: number) => void;
}) {
  const rx = medicine.requiresPrescription || medicine.isControlled;
  const inStock = medicine.pharmaciesInStock > 0;

  return (
    <button
      type="button"
      onClick={() => onOpen(medicine.id)}
      className="group text-left bg-white rounded-2xl border border-[#E3EBF0] p-4 hover:border-[#0B8D8B]/50 hover:shadow-md transition-all flex flex-col gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B8D8B]"
    >
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-xl bg-[#EAF6F6] text-[#0B8D8B] flex items-center justify-center shrink-0">
          <Pill className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[14.5px] font-bold text-[#0E2431] leading-snug">{medicine.nameEn}</p>
          <p lang="ar" dir="rtl" className="text-left text-[13px] text-[#4C6575] mt-0.5">
            {medicine.nameAr}
          </p>
          <p className="text-[12px] text-[#647B8A] mt-1">
            {medicine.dosageForm} · {medicine.packSize} · {medicine.manufacturer}
          </p>
        </div>
      </div>

      <div>
        <PrescriptionBadge required={rx} />
      </div>

      <div className="mt-auto flex items-end justify-between gap-2 pt-3 border-t border-[#F0F5F7]">
        <div>
          <p className="text-[11px] text-[#7A909E]">Official price</p>
          <p className="tabular-nums font-display text-[15px] font-extrabold text-[#0E2431]">
            {formatEGP(medicine.officialPrice)}
          </p>
        </div>
        <div className="text-right">
          <p className={`text-[12px] font-semibold ${inStock ? 'text-[#047857]' : 'text-[#9A3412]'}`}>
            {inStock
              ? `In stock at ${medicine.pharmaciesInStock} ${medicine.pharmaciesInStock === 1 ? 'pharmacy' : 'pharmacies'}`
              : 'Not in stock now'}
          </p>
          <span className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#0B8D8B] group-hover:underline">
            Find pharmacies <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </button>
  );
}
