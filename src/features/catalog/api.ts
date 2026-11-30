import { apiRequest } from '../../lib/api';
import type { MedicineSummary, MedicineTypeFilter } from '../../types';

export interface MedicineQuery {
  query?: string;
  category?: string;
  type?: MedicineTypeFilter;
}

/** GET /api/medicines?q=&category=&type= */
export function fetchMedicines(filters: MedicineQuery, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (filters.query?.trim()) params.set('q', filters.query.trim());
  if (filters.category) params.set('category', filters.category);
  if (filters.type && filters.type !== 'all') params.set('type', filters.type);
  const search = params.toString();
  return apiRequest<{ items: MedicineSummary[]; total: number }>(
    `/medicines${search ? `?${search}` : ''}`,
    { signal }
  );
}
