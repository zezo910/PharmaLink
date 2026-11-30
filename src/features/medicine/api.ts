import { apiRequest } from '../../lib/api';
import type { Alternatives, AvailabilityResponse, MedicineDetail } from '../../types';

export function fetchMedicine(id: number, signal?: AbortSignal) {
  return apiRequest<MedicineDetail>(`/medicines/${id}`, { signal });
}

export function fetchAvailability(id: number, signal?: AbortSignal) {
  return apiRequest<AvailabilityResponse>(`/medicines/${id}/pharmacies`, { signal });
}

export function fetchAlternatives(id: number, signal?: AbortSignal) {
  return apiRequest<Alternatives>(`/medicines/${id}/alternatives`, { signal });
}
