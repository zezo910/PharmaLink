import { apiRequest } from '../../lib/api';
import type { PharmacyReservation, RejectReason, StockItem } from '../../types';

// ---------------------------------------------------------------------------
// Incoming reservations: /api/pharmacy/reservations
// ---------------------------------------------------------------------------

export type ReservationAction =
  | { action: 'accept' }
  | { action: 'reject'; reason: RejectReason; details?: string }
  | { action: 'collect'; code: string }
  | { action: 'cancel'; reason: string };

export async function fetchPharmacyReservations(signal?: AbortSignal): Promise<PharmacyReservation[]> {
  const data = await apiRequest<{ items: PharmacyReservation[] }>('/pharmacy/reservations', { signal });
  return data.items;
}

export async function updatePharmacyReservation(
  id: number,
  change: ReservationAction
): Promise<PharmacyReservation> {
  const data = await apiRequest<{ reservation: PharmacyReservation }>(`/pharmacy/reservations/${id}`, {
    method: 'PATCH',
    body: change,
  });
  return data.reservation;
}

// ---------------------------------------------------------------------------
// Stock: /api/pharmacy/stock
// ---------------------------------------------------------------------------

export type StockChange = { quantity: number } | { delta: number } | { confirm: true };

export async function fetchStock(signal?: AbortSignal): Promise<StockItem[]> {
  const data = await apiRequest<{ items: StockItem[] }>('/pharmacy/stock', { signal });
  return data.items;
}

export async function updateStock(medicineId: number, change: StockChange): Promise<StockItem> {
  const data = await apiRequest<{ item: StockItem }>(`/pharmacy/stock/${medicineId}`, {
    method: 'PATCH',
    body: change,
  });
  return data.item;
}
