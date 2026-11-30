import type { ComponentType } from 'react';
import { Droplets, HeartPulse, Pill, ShieldPlus, Thermometer, Zap, Activity } from 'lucide-react';
import type { MedicineTypeFilter } from '../../types';

export interface CategoryInfo {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'pain-fever', label: 'Pain & fever', icon: Thermometer },
  { id: 'cold-flu', label: 'Cold & flu', icon: Droplets },
  { id: 'allergy', label: 'Allergy', icon: Activity },
  { id: 'digestive', label: 'Digestive health', icon: Pill },
  { id: 'vitamins', label: 'Vitamins', icon: Zap },
  { id: 'antibiotics', label: 'Antibiotics', icon: ShieldPlus },
  { id: 'chronic-care', label: 'Chronic care', icon: HeartPulse },
];

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export const TYPE_FILTERS: Array<{ id: MedicineTypeFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'otc', label: 'No prescription' },
  { id: 'rx', label: 'Prescription only' },
];
