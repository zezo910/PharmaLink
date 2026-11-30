import { apiRequest } from '../../lib/api';
import type { PharmacySummary } from '../../types';

export async function fetchPharmacies(signal?: AbortSignal): Promise<PharmacySummary[]> {
  const data = await apiRequest<{ items: PharmacySummary[] }>('/pharmacies', { signal });
  return data.items;
}
