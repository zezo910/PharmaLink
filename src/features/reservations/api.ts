import { apiRequest } from '../../lib/api';
import type { Reservation } from '../../types';

export interface NewReservationInput {
  pharmacyId: number;
  medicineId: number;
  quantity: number;
  note?: string;
}

export async function createReservation(input: NewReservationInput): Promise<Reservation> {
  const data = await apiRequest<{ reservation: Reservation }>('/reservations', {
    method: 'POST',
    body: input,
  });
  return data.reservation;
}

export async function fetchMyReservations(signal?: AbortSignal): Promise<Reservation[]> {
  const data = await apiRequest<{ items: Reservation[] }>('/me/reservations', { signal });
  return data.items;
}

export async function cancelMyReservation(id: number): Promise<Reservation> {
  const data = await apiRequest<{ reservation: Reservation }>(`/me/reservations/${id}`, {
    method: 'PATCH',
    body: { action: 'cancel' },
  });
  return data.reservation;
}
