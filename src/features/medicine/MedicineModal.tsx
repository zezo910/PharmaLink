import { useEffect, useState } from 'react';
import { FileWarning } from 'lucide-react';
import { Disclaimer } from '../../components/Disclaimer';
import { ErrorState, LoadingState } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { errorMessage, isAbortError } from '../../lib/api';
import { formatEGP } from '../../lib/format';
import type { Alternatives, Availability, AvailabilityResponse, MedicineDetail } from '../../types';
import { PrescriptionBadge } from '../catalog/MedicineCard';
import { categoryLabel } from '../catalog/categories';
import { AlternativesPanel } from './AlternativesPanel';
import { AvailabilityList } from './AvailabilityList';
import { fetchAlternatives, fetchAvailability, fetchMedicine } from './api';

interface LoadedMedicine {
  medicine: MedicineDetail;
  availability: AvailabilityResponse;
  alternatives: Alternatives;
}

interface MedicineModalProps {
  medicineId: number | null;
  onClose: () => void;
  onOpenMedicine: (id: number) => void;
  onReserve?: (medicine: MedicineDetail, availability: Availability) => void;
}

/** Medicine details with where to find it (S-03) and its alternatives (S-04). */
export function MedicineModal({ medicineId, onClose, onOpenMedicine, onReserve }: MedicineModalProps) {
  const [data, setData] = useState<LoadedMedicine | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (medicineId === null) return;
    const controller = new AbortController();
    setData(null);
    setError('');
    Promise.all([
      fetchMedicine(medicineId, controller.signal),
      fetchAvailability(medicineId, controller.signal),
      fetchAlternatives(medicineId, controller.signal),
    ])
      .then(([medicine, availability, alternatives]) => setData({ medicine, availability, alternatives }))
      .catch((err: unknown) => {
        if (!isAbortError(err)) setError(errorMessage(err));
      });
    return () => controller.abort();
  }, [medicineId, reloadKey]);

  const medicine = data?.medicine;
  const rx = medicine ? medicine.requiresPrescription || medicine.isControlled : false;

  return (
    <Modal open={medicineId !== null} title={medicine?.nameEn ?? 'Medicine'} onClose={onClose} size="lg">
      {error && <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
      {!error && !data && <LoadingState label="Loading medicine…" />}
      {data && medicine && (
        <div className="space-y-6">
          <section className="space-y-3">
            <div>
              <p lang="ar" dir="rtl" className="text-left text-[15px] font-semibold text-[#27404E]">
                {medicine.nameAr}
              </p>
              <p className="mt-1 text-[13px] text-[#5B7280]">
                {medicine.activeIngredient} · {medicine.strength} · {medicine.dosageForm} · {medicine.packSize}
              </p>
              <p className="text-[13px] text-[#5B7280]">
                {medicine.manufacturer} · {categoryLabel(medicine.category)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PrescriptionBadge required={rx} />
              <span className="text-[13px] text-[#27404E]">
                Official price{' '}
                <strong className="tabular-nums font-display">{formatEGP(medicine.officialPrice)}</strong>
              </span>
            </div>
            <p className="text-[13.5px] text-[#27404E] leading-relaxed">{medicine.description}</p>
            <p className="text-[13px] text-[#5B7280] leading-relaxed">{medicine.usageNotes}</p>
            {rx && (
              <p className="rounded-xl bg-[#FFF4E5] border border-[#F5D9A8] px-3.5 py-2.5 text-[12.5px] text-[#7A3D00] flex gap-2">
                <FileWarning className="w-4 h-4 shrink-0 mt-0.5" />
                This medicine needs a prescription, so it cannot be reserved online. You can see where it
                is available and ask at the pharmacy.
              </p>
            )}
          </section>

          <section>
            <h3 className="font-display text-[15px] font-bold text-[#0E2431]">Where to find it</h3>
            <p className="text-[12.5px] text-[#647B8A] mb-3">
              Verified pharmacies, in stock first, then nearest. Distances are demo values.
            </p>
            <AvailabilityList
              items={data.availability.items}
              requiresPrescription={rx}
              onReserve={onReserve ? (item) => onReserve(medicine, item) : undefined}
            />
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-[15px] font-bold text-[#0E2431]">Alternatives</h3>
            <AlternativesPanel
              alternatives={data.alternatives}
              currentPrice={medicine.officialPrice}
              onOpen={onOpenMedicine}
            />
            <Disclaimer />
          </section>

          <p className="text-[11.5px] text-[#7A909E]">Source: {medicine.source}</p>
        </div>
      )}
    </Modal>
  );
}
