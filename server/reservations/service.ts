import { randomInt } from 'node:crypto';
import { nowIso, queryAll, queryOne, run, transaction, type SqlValue } from '../db';
import { HttpError } from '../http';
import { availableOf, getStockRow, releaseReserved } from '../inventory';

/** Reservation states (file 07, section 3): Requested → Accepted → Collected, or Rejected / Cancelled. */
export type ReservationStatus = 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'COLLECTED' | 'CANCELLED';

/** Limits from DR-04 (team proposal D-2). */
export const MAX_QUANTITY = 3;
export const MAX_ACTIVE_RESERVATIONS = 3;

/** DR-06: prescription and controlled medicines cannot be reserved online in Phase 1. */
export const PRESCRIPTION_MESSAGE = 'Needs a prescription. Ask at the pharmacy.';

export interface ReservationRow {
  id: number;
  code: string;
  customer_id: number;
  pharmacy_id: number;
  medicine_id: number;
  quantity: number;
  status: ReservationStatus;
  customer_note: string | null;
  pharmacy_note: string | null;
  created_at: string;
  updated_at: string;
}

interface ReservationViewRow extends ReservationRow {
  name_en: string;
  name_ar: string;
  strength: string;
  dosage_form: string;
  pack_size: string;
  pharmacy_name: string;
  pharmacy_area: string;
  pharmacy_address: string;
  pharmacy_phone: string;
  customer_name: string;
}

const VIEW_SELECT = `
  SELECT r.*,
         m.name_en, m.name_ar, m.strength, m.dosage_form, m.pack_size,
         p.name AS pharmacy_name, p.area AS pharmacy_area,
         p.address AS pharmacy_address, p.phone AS pharmacy_phone,
         u.full_name AS customer_name
    FROM reservations r
    JOIN medicines m ON m.id = r.medicine_id
    JOIN pharmacies p ON p.id = r.pharmacy_id
    JOIN users u ON u.id = r.customer_id`;

function toReservation(row: ReservationViewRow) {
  return {
    id: row.id,
    code: row.code,
    status: row.status,
    quantity: row.quantity,
    customerNote: row.customer_note,
    pharmacyNote: row.pharmacy_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    medicine: {
      id: row.medicine_id,
      nameEn: row.name_en,
      nameAr: row.name_ar,
      strength: row.strength,
      dosageForm: row.dosage_form,
      packSize: row.pack_size,
    },
    pharmacy: {
      id: row.pharmacy_id,
      name: row.pharmacy_name,
      area: row.pharmacy_area,
      address: row.pharmacy_address,
      phone: row.pharmacy_phone,
    },
  };
}

/** Reservations as the pharmacy sees them: the customer's first name and today's available stock. */
export function toPharmacyReservation(row: ReservationViewRow) {
  const stock = getStockRow(row.pharmacy_id, row.medicine_id);
  return {
    ...toReservation(row),
    customerFirstName: row.customer_name.split(' ')[0] ?? row.customer_name,
    availableQuantity: stock ? availableOf(stock) : 0,
  };
}

/** Loads reservations with their medicine, pharmacy and customer. `condition` may end with ORDER BY. */
export function findReservationRows(condition: string, ...params: SqlValue[]) {
  return queryAll<ReservationViewRow>(`${VIEW_SELECT} WHERE ${condition}`, ...params);
}

function generateCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) code += alphabet[randomInt(alphabet.length)];
    if (!queryOne('SELECT id FROM reservations WHERE code = ?', code)) return code;
  }
  throw new Error('Could not generate a unique pickup code.');
}

export interface NewReservation {
  pharmacyId: number;
  medicineId: number;
  quantity: number;
  note: string | null;
}

/** UC-05 "Request a reservation": checks DR-04 and DR-06, then saves it as REQUESTED with a pickup code. */
export function createReservation(customerId: number, input: NewReservation) {
  const id = transaction(() => {
    const medicine = queryOne<{ requires_prescription: number; is_controlled: number }>(
      'SELECT requires_prescription, is_controlled FROM medicines WHERE id = ?',
      input.medicineId
    );
    if (!medicine) throw new HttpError(404, 'Medicine not found.');
    if (medicine.requires_prescription === 1 || medicine.is_controlled === 1) {
      throw new HttpError(422, PRESCRIPTION_MESSAGE, 'PRESCRIPTION_REQUIRED');
    }

    const pharmacy = queryOne<{ verification_status: string }>(
      'SELECT verification_status FROM pharmacies WHERE id = ?',
      input.pharmacyId
    );
    const stock = getStockRow(input.pharmacyId, input.medicineId);
    if (!pharmacy || pharmacy.verification_status !== 'VERIFIED' || !stock) {
      throw new HttpError(404, 'This pharmacy does not offer this medicine.');
    }
    if (availableOf(stock) < input.quantity) {
      throw new HttpError(
        409,
        `Only ${availableOf(stock)} pack(s) are available at this pharmacy right now.`,
        'NOT_ENOUGH_STOCK'
      );
    }

    const duplicate = queryOne(
      `SELECT id FROM reservations
        WHERE customer_id = ? AND medicine_id = ? AND status IN ('REQUESTED', 'ACCEPTED')`,
      customerId,
      input.medicineId
    );
    if (duplicate) {
      throw new HttpError(
        409,
        'You already have an active reservation for this medicine. Open "My reservations" to see it.',
        'DUPLICATE_ACTIVE'
      );
    }

    const active = queryOne<{ n: number }>(
      `SELECT COUNT(*) AS n FROM reservations
        WHERE customer_id = ? AND status IN ('REQUESTED', 'ACCEPTED')`,
      customerId
    );
    if (active && active.n >= MAX_ACTIVE_RESERVATIONS) {
      throw new HttpError(
        409,
        `You can have at most ${MAX_ACTIVE_RESERVATIONS} active reservations. Cancel or collect one first.`,
        'TOO_MANY_ACTIVE'
      );
    }

    const now = nowIso();
    const { lastInsertRowid } = run(
      `INSERT INTO reservations
         (code, customer_id, pharmacy_id, medicine_id, quantity, status, customer_note, pharmacy_note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'REQUESTED', ?, NULL, ?, ?)`,
      generateCode(),
      customerId,
      input.pharmacyId,
      input.medicineId,
      input.quantity,
      input.note,
      now,
      now
    );
    return lastInsertRowid;
  });

  return getCustomerReservation(customerId, id);
}

export function getCustomerReservation(customerId: number, reservationId: number) {
  const [row] = findReservationRows('r.id = ? AND r.customer_id = ?', reservationId, customerId);
  if (!row) throw new HttpError(404, 'Reservation not found.');
  return toReservation(row);
}

/** UC-07 "Track my reservations": active ones first, newest first. */
export function listCustomerReservations(customerId: number) {
  return findReservationRows(
    `r.customer_id = ?
     ORDER BY CASE WHEN r.status IN ('REQUESTED', 'ACCEPTED') THEN 0 ELSE 1 END, r.created_at DESC`,
    customerId
  ).map(toReservation);
}

/** UC-06: the customer can cancel while the reservation is Requested or Accepted (FR-HOLD-07). */
export function cancelByCustomer(customerId: number, reservationId: number) {
  transaction(() => {
    const row = queryOne<ReservationRow>(
      'SELECT * FROM reservations WHERE id = ? AND customer_id = ?',
      reservationId,
      customerId
    );
    if (!row) throw new HttpError(404, 'Reservation not found.');
    if (row.status !== 'REQUESTED' && row.status !== 'ACCEPTED') {
      throw new HttpError(409, `This reservation is already ${row.status.toLowerCase()}.`);
    }
    if (row.status === 'ACCEPTED') {
      releaseReserved(row.pharmacy_id, row.medicine_id, row.quantity, false);
    }
    run(
      `UPDATE reservations SET status = 'CANCELLED', pharmacy_note = ?, updated_at = ? WHERE id = ?`,
      'Cancelled by the customer.',
      nowIso(),
      reservationId
    );
  });
  return getCustomerReservation(customerId, reservationId);
}
