import { Router } from 'express';
import { currentUser, requireAuth, requireRole } from '../auth/middleware';
import { HttpError, readBody, readId, readInteger, readOptionalString } from '../http';
import {
  MAX_QUANTITY,
  cancelByCustomer,
  createReservation,
  listCustomerReservations,
} from './service';

/** Customer reservation routes (UC-05, UC-06, UC-07). */
export function reservationsRouter() {
  const router = Router();

  router.post('/reservations', requireAuth, requireRole('CUSTOMER'), (req, res) => {
    const body = readBody(req);
    const reservation = createReservation(currentUser(res).id, {
      pharmacyId: readId(body.pharmacyId, 'Pharmacy'),
      medicineId: readId(body.medicineId, 'Medicine'),
      quantity: readInteger(body.quantity, 'Quantity', { min: 1, max: MAX_QUANTITY }),
      note: readOptionalString(body, 'note', { label: 'Note', max: 200 }),
    });
    res.status(201).json({ reservation });
  });

  router.get('/me/reservations', requireAuth, requireRole('CUSTOMER'), (_req, res) => {
    res.json({ items: listCustomerReservations(currentUser(res).id) });
  });

  // PATCH /api/me/reservations/:id  { "action": "cancel" }
  router.patch('/me/reservations/:id', requireAuth, requireRole('CUSTOMER'), (req, res) => {
    const body = readBody(req);
    if (body.action !== 'cancel') {
      throw new HttpError(400, 'Unknown action. Customers can only "cancel" a reservation.');
    }
    const reservation = cancelByCustomer(currentUser(res).id, readId(req.params.id, 'Reservation id'));
    res.json({ reservation });
  });

  return router;
}
