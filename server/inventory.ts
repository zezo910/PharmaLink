import { nowIso, queryOne, run } from './db';

/**
 * Exact stock per pharmacy and medicine (file 05, section 1.2):
 *   on_hand   packs physically in the pharmacy
 *   reserved  packs set aside for accepted reservations
 *   available on_hand - reserved, the number customers see
 * Every change made by the pharmacy saves last_updated_at (TD-06).
 */
export interface StockRow {
  pharmacy_id: number;
  medicine_id: number;
  on_hand: number;
  reserved: number;
  pharmacy_price_piasters: number;
  last_updated_at: string;
}

export function getStockRow(pharmacyId: number, medicineId: number): StockRow | undefined {
  return queryOne<StockRow>(
    'SELECT * FROM pharmacy_stock WHERE pharmacy_id = ? AND medicine_id = ?',
    pharmacyId,
    medicineId
  );
}

export function availableOf(row: StockRow): number {
  return Math.max(0, row.on_hand - row.reserved);
}

/**
 * Gives reserved packs back (reservation cancelled after it was accepted).
 * `confirmedByPharmacy` is true when a pharmacist did it, so the stock counts as freshly confirmed.
 */
export function releaseReserved(
  pharmacyId: number,
  medicineId: number,
  quantity: number,
  confirmedByPharmacy: boolean
) {
  const row = getStockRow(pharmacyId, medicineId);
  if (!row) return;
  const reserved = Math.max(0, row.reserved - quantity);
  run(
    `UPDATE pharmacy_stock SET reserved = ?, last_updated_at = ?
      WHERE pharmacy_id = ? AND medicine_id = ?`,
    reserved,
    confirmedByPharmacy ? nowIso() : row.last_updated_at,
    pharmacyId,
    medicineId
  );
}
