import { Router } from 'express';
import { currentPharmacyId, requireAuth, requireRole } from '../auth/middleware';
import { nowIso, queryOne, run, transaction } from '../db';
import { HttpError, readBody, readId, readOptionalString, readString } from '../http';
import { collectReserved, releaseReserved, reserveStock } from '../inventory';
import {
  findReservationRows,
  toPharmacyReservation,
  type ReservationRow,
  type ReservationStatus,
} from '../reservations/service';

const REJECT_REASONS: Record<string, string> = {
  OUT_OF_STOCK: 'Out of stock.',
  CANNOT_RESERVE: 'The pharmacy cannot reserve this medicine right now.',
};

function requireStatus(row: ReservationRow, expected: ReservationStatus) {
  if (row.status !== expected) {
    throw new HttpError(
      409,
      `This reservation is ${row.status.toLowerCase()}, so it cannot be changed this way.`,
      'WRONG_STATUS'
    );
  }
}

function setStatus(id: number, status: ReservationStatus, pharmacyNote: string | null) {
  run(
    'UPDATE reservations SET status = ?, pharmacy_note = ?, updated_at = ? WHERE id = ?',
    status,
    pharmacyNote,
    nowIso(),
    id
  );
}

/** FR-HOLD-05: rejecting needs a reason (out of stock, cannot reserve, or other + text). */
function readRejectReason(body: Record<string, unknown>): string {
  const reason = typeof body.reason === 'string' ? body.reason : '';
  if (reason in REJECT_REASONS) return REJECT_REASONS[reason];
  if (reason === 'OTHER') {
    return readString(body, 'details', { label: 'Reason', min: 3, max: 200 });
  }
  throw new HttpError(400, 'Choose a reason for rejecting the reservation.');
}

/** Pharmacist dashboard routes (UC-12, FR-HOLD-04 to FR-HOLD-07). */
export function pharmacyReservationsRouter() {
  const router = Router();

  router.get('/pharmacy/reservations', requireAuth, requireRole('PHARMACIST'), (_req, res) => {
    const rows = findReservationRows(
      `r.pharmacy_id = ?
       ORDER BY CASE r.status WHEN 'REQUESTED' THEN 0 WHEN 'ACCEPTED' THEN 1 ELSE 2 END,
                r.updated_at DESC
       LIMIT 60`,
      currentPharmacyId(res)
    );
    res.json({ items: rows.map(toPharmacyReservation) });
  });

  // PATCH /api/pharmacy/reservations/:id
  //   { "action": "accept" }
  //   { "action": "reject", "reason": "OUT_OF_STOCK" | "CANNOT_RESERVE" | "OTHER", "details": "..." }
  //   { "action": "collect", "code": "K7P2QX" }
  //   { "action": "cancel", "reason": "..." }
  router.patch('/pharmacy/reservations/:id', requireAuth, requireRole('PHARMACIST'), (req, res) => {
    const pharmacyId = currentPharmacyId(res);
    const reservationId = readId(req.params.id, 'Reservation id');
    const body = readBody(req);

    transaction(() => {
      const row = queryOne<ReservationRow>(
        'SELECT * FROM reservations WHERE id = ? AND pharmacy_id = ?',
        reservationId,
        pharmacyId
      );
      if (!row) throw new HttpError(404, 'Reservation not found at your pharmacy.');

      switch (body.action) {
        case 'accept': {
          requireStatus(row, 'REQUESTED');
          reserveStock(pharmacyId, row.medicine_id, row.quantity);
          setStatus(row.id, 'ACCEPTED', readOptionalString(body, 'note', { label: 'Note', max: 200 }));
          break;
        }
        case 'reject': {
          requireStatus(row, 'REQUESTED');
          setStatus(row.id, 'REJECTED', readRejectReason(body));
          break;
        }
        case 'collect': {
          requireStatus(row, 'ACCEPTED');
          const code = readString(body, 'code', { label: 'Pickup code', max: 12 })
            .replace(/\s+/g, '')
            .toUpperCase();
          if (code !== row.code) {
            throw new HttpError(400, 'This code does not match the reservation.', 'WRONG_CODE');
          }
          collectReserved(pharmacyId, row.medicine_id, row.quantity);
          setStatus(row.id, 'COLLECTED', null);
          break;
        }
        case 'cancel': {
          requireStatus(row, 'ACCEPTED');
          const reason = readString(body, 'reason', { label: 'Reason', min: 3, max: 200 });
          releaseReserved(pharmacyId, row.medicine_id, row.quantity, true);
          setStatus(row.id, 'CANCELLED', `Cancelled by the pharmacy: ${reason}`);
          break;
        }
        default:
          throw new HttpError(400, 'Unknown action. Use accept, reject, collect or cancel.');
      }
    });

    const [updated] = findReservationRows('r.id = ?', reservationId);
    res.json({ reservation: toPharmacyReservation(updated) });
  });

  return router;
}
