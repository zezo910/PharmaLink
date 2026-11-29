import { Router } from 'express';
import { readId } from '../http';
import {
  getAlternatives,
  getAvailability,
  getMedicineDetail,
  listPharmacies,
  searchMedicines,
  type MedicineFilters,
} from './medicines';

function readType(value: unknown): MedicineFilters['type'] {
  return value === 'otc' || value === 'rx' ? value : 'all';
}

/** Public catalogue routes: no account needed (UC-01, UC-02, UC-03). */
export function catalogRouter() {
  const router = Router();

  // GET /api/medicines?q=parac&category=pain-fever&type=otc
  router.get('/medicines', (req, res) => {
    const items = searchMedicines({
      query: typeof req.query.q === 'string' ? req.query.q : '',
      category: typeof req.query.category === 'string' ? req.query.category.slice(0, 40) : '',
      type: readType(req.query.type),
    });
    res.json({ items, total: items.length });
  });

  router.get('/medicines/:id', (req, res) => {
    res.json(getMedicineDetail(readId(req.params.id, 'Medicine id')));
  });

  router.get('/medicines/:id/pharmacies', (req, res) => {
    res.json(getAvailability(readId(req.params.id, 'Medicine id')));
  });

  router.get('/medicines/:id/alternatives', (req, res) => {
    res.json(getAlternatives(readId(req.params.id, 'Medicine id')));
  });

  router.get('/pharmacies', (_req, res) => {
    res.json({ items: listPharmacies() });
  });

  return router;
}
