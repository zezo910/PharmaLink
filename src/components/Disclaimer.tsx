import { Info } from 'lucide-react';

/** DR-09: shown wherever alternatives or reservations appear. */
export function Disclaimer() {
  return (
    <div className="rounded-xl bg-[#F0F7FF] border border-[#CFE2F7] px-3.5 py-2.5 flex gap-2.5 text-[12.5px] leading-relaxed text-[#1E3A5F]">
      <Info className="w-4 h-4 shrink-0 mt-0.5" />
      <p>
        PharmaLink shows where medicines are available. It is not medical advice. Ask your doctor
        or pharmacist before you start, stop or switch a medicine.
      </p>
    </div>
  );
}
