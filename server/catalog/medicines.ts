import { queryAll, queryOne, type SqlValue } from '../db';
import { HttpError } from '../http';
import { normalizeSearchText } from '../text';

// ---------------------------------------------------------------------------
// Database rows (snake_case, as stored) and API objects (camelCase, as sent).
// ---------------------------------------------------------------------------

interface MedicineRow {
  id: number;
  slug: string;
  name_en: string;
  name_ar: string;
  active_ingredient: string;
  ingredient_key: string;
  strength: string;
  strength_key: string;
  dosage_form: string;
  pack_size: string;
  category: string;
  manufacturer: string;
  requires_prescription: number;
  is_controlled: number;
  official_price_piasters: number;
  description: string;
  usage_notes: string;
  source: string;
  source_url: string | null;
  last_verified_at: string | null;
}

interface MedicineSummaryRow extends MedicineRow {
  pharmacies_in_stock: number;
  lowest_price_piasters: number | null;
}

export interface PharmacyRow {
  id: number;
  name: string;
  area: string;
  address: string;
  governorate: string;
  phone: string;
  demo_distance_km: number;
  is_open_24h: number;
}

export function toEgp(piasters: number): number {
  return Math.round(piasters) / 100;
}

export function toPharmacyInfo(row: PharmacyRow) {
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    address: row.address,
    governorate: row.governorate,
    phone: row.phone,
    demoDistanceKm: row.demo_distance_km,
    isOpen24h: row.is_open_24h === 1,
  };
}

function toMedicineSummary(row: MedicineSummaryRow) {
  return {
    id: row.id,
    slug: row.slug,
    nameEn: row.name_en,
    nameAr: row.name_ar,
    activeIngredient: row.active_ingredient,
    strength: row.strength,
    dosageForm: row.dosage_form,
    packSize: row.pack_size,
    category: row.category,
    manufacturer: row.manufacturer,
    requiresPrescription: row.requires_prescription === 1,
    isControlled: row.is_controlled === 1,
    officialPrice: toEgp(row.official_price_piasters),
    pharmaciesInStock: row.pharmacies_in_stock,
    lowestPrice: row.lowest_price_piasters === null ? null : toEgp(row.lowest_price_piasters),
  };
}

function toMedicineDetail(row: MedicineSummaryRow) {
  return {
    ...toMedicineSummary(row),
    description: row.description,
    usageNotes: row.usage_notes,
    source: row.source,
    sourceUrl: row.source_url,
    lastVerifiedAt: row.last_verified_at,
  };
}

// Only verified pharmacies count (DR-07); "available" = on hand minus reserved.
const SUMMARY_SELECT = `
  SELECT m.*,
    (SELECT COUNT(*) FROM pharmacy_stock s JOIN pharmacies p ON p.id = s.pharmacy_id
      WHERE s.medicine_id = m.id AND p.verification_status = 'VERIFIED'
        AND s.on_hand - s.reserved > 0) AS pharmacies_in_stock,
    (SELECT MIN(s.pharmacy_price_piasters) FROM pharmacy_stock s JOIN pharmacies p ON p.id = s.pharmacy_id
      WHERE s.medicine_id = m.id AND p.verification_status = 'VERIFIED'
        AND s.on_hand - s.reserved > 0) AS lowest_price_piasters
  FROM medicines m`;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export interface MedicineFilters {
  query: string;
  category: string;
  type: 'all' | 'otc' | 'rx';
}

/** Search by English or Arabic name, active ingredient or manufacturer (FR-SRCH-01, 02). */
export function searchMedicines(filters: MedicineFilters) {
  const where: string[] = [];
  const params: SqlValue[] = [];

  const query = normalizeSearchText(filters.query);
  if (query.length > 0) {
    if (query.length < 2) {
      throw new HttpError(400, 'Type at least 2 characters to search.');
    }
    for (const word of query.split(' ').slice(0, 5)) {
      where.push(`m.search_text LIKE ? ESCAPE '\\'`);
      params.push(`%${escapeLike(word)}%`);
    }
  }
  if (filters.category) {
    where.push('m.category = ?');
    params.push(filters.category);
  }
  if (filters.type === 'otc') {
    where.push('m.requires_prescription = 0 AND m.is_controlled = 0');
  } else if (filters.type === 'rx') {
    where.push('(m.requires_prescription = 1 OR m.is_controlled = 1)');
  }

  const sql = `${SUMMARY_SELECT}
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY CASE WHEN pharmacies_in_stock > 0 THEN 0 ELSE 1 END, m.name_en, m.manufacturer`;

  return queryAll<MedicineSummaryRow>(sql, ...params).map(toMedicineSummary);
}

export function getMedicineDetail(id: number) {
  const row = queryOne<MedicineSummaryRow>(`${SUMMARY_SELECT} WHERE m.id = ?`, id);
  if (!row) throw new HttpError(404, 'Medicine not found.');
  return toMedicineDetail(row);
}

interface AvailabilityRow extends PharmacyRow {
  on_hand: number;
  reserved: number;
  pharmacy_price_piasters: number;
  last_updated_at: string;
}

/** Verified pharmacies that carry the medicine: in-stock first, then nearest (FR-SRCH-03, 04). */
export function getAvailability(medicineId: number) {
  const medicine = queryOne<{ official_price_piasters: number }>(
    'SELECT official_price_piasters FROM medicines WHERE id = ?',
    medicineId
  );
  if (!medicine) throw new HttpError(404, 'Medicine not found.');

  const rows = queryAll<AvailabilityRow>(
    `SELECT p.id, p.name, p.area, p.address, p.governorate, p.phone, p.demo_distance_km, p.is_open_24h,
            s.on_hand, s.reserved, s.pharmacy_price_piasters, s.last_updated_at
       FROM pharmacy_stock s
       JOIN pharmacies p ON p.id = s.pharmacy_id
      WHERE s.medicine_id = ? AND p.verification_status = 'VERIFIED'
      ORDER BY CASE WHEN s.on_hand - s.reserved > 0 THEN 0 ELSE 1 END, p.demo_distance_km`,
    medicineId
  );

  return {
    medicineId,
    officialPrice: toEgp(medicine.official_price_piasters),
    items: rows.map((row) => ({
      pharmacy: toPharmacyInfo(row),
      availableQuantity: Math.max(0, row.on_hand - row.reserved),
      pharmacyPrice: toEgp(row.pharmacy_price_piasters),
      priceDifference: toEgp(row.pharmacy_price_piasters - medicine.official_price_piasters),
      lastUpdatedAt: row.last_updated_at,
    })),
  };
}

/**
 * Alternatives by DR-01: an equivalent has the same active ingredients, the same
 * strength and the same dosage form. Same ingredients and form with a different
 * strength go in a separate group that needs the doctor's approval.
 * Nothing is ever substituted automatically.
 */
export function getAlternatives(medicineId: number) {
  const base = queryOne<Pick<MedicineRow, 'ingredient_key' | 'strength_key' | 'dosage_form'>>(
    'SELECT ingredient_key, strength_key, dosage_form FROM medicines WHERE id = ?',
    medicineId
  );
  if (!base) throw new HttpError(404, 'Medicine not found.');

  const equivalents = queryAll<MedicineSummaryRow>(
    `${SUMMARY_SELECT}
      WHERE m.ingredient_key = ? AND m.strength_key = ? AND m.dosage_form = ? AND m.id <> ?
      ORDER BY m.official_price_piasters`,
    base.ingredient_key,
    base.strength_key,
    base.dosage_form,
    medicineId
  ).map(toMedicineSummary);

  const needsDoctorApproval = queryAll<MedicineSummaryRow>(
    `${SUMMARY_SELECT}
      WHERE m.ingredient_key = ? AND m.dosage_form = ? AND m.strength_key <> ?
      ORDER BY m.name_en`,
    base.ingredient_key,
    base.dosage_form,
    base.strength_key
  ).map(toMedicineSummary);

  return { equivalents, needsDoctorApproval };
}

/** Verified pharmacies with how many medicines they have in stock. */
export function listPharmacies() {
  const rows = queryAll<PharmacyRow & { medicines_in_stock: number }>(
    `SELECT p.id, p.name, p.area, p.address, p.governorate, p.phone, p.demo_distance_km, p.is_open_24h,
            (SELECT COUNT(*) FROM pharmacy_stock s
              WHERE s.pharmacy_id = p.id AND s.on_hand - s.reserved > 0) AS medicines_in_stock
       FROM pharmacies p
      WHERE p.verification_status = 'VERIFIED'
      ORDER BY p.demo_distance_km`
  );
  return rows.map((row) => ({ ...toPharmacyInfo(row), medicinesInStock: row.medicines_in_stock }));
}
