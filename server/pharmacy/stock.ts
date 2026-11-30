import { Router } from 'express';
import { currentPharmacyId, requireAuth, requireRole } from '../auth/middleware';
import { toEgp } from '../catalog/medicines';
import { queryAll, queryOne, transaction } from '../db';
import { HttpError, readBody, readId, readInteger } from '../http';
import { confirmStock, getStockRow, setOnHand } from '../inventory';

interface StockItemRow {
  id: number;
  name_en: string;
  name_ar: string;
  strength: string;
  dosage_form: string;
  pack_size: string;
  manufacturer: string;
  requires_prescription: number;
  is_controlled: number;
  official_price_piasters: number;
  on_hand: number | null;
  reserved: number | null;
  pharmacy_price_piasters: number | null;
  last_updated_at: string | null;
}

const STOCK_SELECT = `
  SELECT m.id, m.name_en, m.name_ar, m.strength, m.dosage_form, m.pack_size, m.manufacturer,
         m.requires_prescription, m.is_controlled, m.official_price_piasters,
         s.on_hand, s.reserved, s.pharmacy_price_piasters, s.last_updated_at
    FROM medicines m
    LEFT JOIN pharmacy_stock s ON s.medicine_id = m.id AND s.pharmacy_id = ?`;

function toStockItem(row: StockItemRow) {
  const carried = row.on_hand !== null;
  const onHand = row.on_hand ?? 0;
  const reserved = row.reserved ?? 0;
  return {
    medicine: {
      id: row.id,
      nameEn: row.name_en,
      nameAr: row.name_ar,
      strength: row.strength,
      dosageForm: row.dosage_form,
      packSize: row.pack_size,
      manufacturer: row.manufacturer,
      requiresPrescription: row.requires_prescription === 1 || row.is_controlled === 1,
    },
    carried,
    onHand,
    reserved,
    available: Math.max(0, onHand - reserved),
    officialPrice: toEgp(row.official_price_piasters),
    pharmacyPrice: row.pharmacy_price_piasters === null ? null : toEgp(row.pharmacy_price_piasters),
    lastUpdatedAt: row.last_updated_at,
  };
}

function getStockItem(pharmacyId: number, medicineId: number) {
  const row = queryOne<StockItemRow>(`${STOCK_SELECT} WHERE m.id = ?`, pharmacyId, medicineId);
  if (!row) throw new HttpError(404, 'Medicine not found.');
  return toStockItem(row);
}

/** Stock screen for the pharmacist (UC-11, S-12, TD-06, TD-14). */
export function pharmacyStockRouter() {
  const router = Router();

  router.get('/pharmacy/stock', requireAuth, requireRole('PHARMACIST'), (_req, res) => {
    const pharmacyId = currentPharmacyId(res);
    const rows = queryAll<StockItemRow>(
      `${STOCK_SELECT}
       ORDER BY CASE WHEN s.medicine_id IS NULL THEN 1 ELSE 0 END, m.name_en, m.manufacturer`,
      pharmacyId
    );
    res.json({ items: rows.map(toStockItem) });
  });

  // PATCH /api/pharmacy/stock/:medicineId
  //   { "quantity": 12 }   set the number of packs on the shelf
  //   { "delta": -1 }      one pack sold at the counter (+1 for one received)
  //   { "confirm": true }  count checked, nothing changed ("still correct")
  router.patch('/pharmacy/stock/:medicineId', requireAuth, requireRole('PHARMACIST'), (req, res) => {
    const pharmacyId = currentPharmacyId(res);
    const medicineId = readId(req.params.medicineId, 'Medicine id');
    const body = readBody(req);

    transaction(() => {
      if (body.confirm === true) {
        confirmStock(pharmacyId, medicineId);
      } else if (body.delta !== undefined) {
        const delta = readInteger(body.delta, 'Change', { min: -1000, max: 1000 });
        const current = getStockRow(pharmacyId, medicineId)?.on_hand ?? 0;
        if (current + delta < 0) {
          throw new HttpError(400, 'Stock cannot go below zero.');
        }
        setOnHand(pharmacyId, medicineId, current + delta);
      } else {
        setOnHand(
          pharmacyId,
          medicineId,
          readInteger(body.quantity, 'Quantity', { min: 0, max: 10000 })
        );
      }
    });

    res.json({ item: getStockItem(pharmacyId, medicineId) });
  });

  return router;
}
