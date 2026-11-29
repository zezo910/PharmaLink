import { hashPassword } from './auth/passwords';
import { nowIso, queryOne, run, transaction } from './db';
import { normalizeSearchText } from './text';

/**
 * DEMO DATA ONLY. Pharmacies, prices and stock below are invented for the
 * CSCI313 course demo. They are not real businesses, prices or stock levels.
 */
const DEMO_SOURCE =
  'Demo seed data (CSCI313 course project). Prices and stock are not real.';

interface PharmacySeed {
  key: string;
  name: string;
  area: string;
  address: string;
  governorate: string;
  phone: string;
  demoDistanceKm: number;
  isOpen24h: boolean;
  verificationStatus: 'VERIFIED' | 'PENDING';
}

const PHARMACIES: PharmacySeed[] = [
  {
    key: 'zayed',
    name: 'Zayed Demo Pharmacy',
    area: 'Sheikh Zayed',
    address: 'Central Axis, Sheikh Zayed City (demo address)',
    governorate: 'Giza',
    phone: '+20 100 000 0101',
    demoDistanceKm: 1.2,
    isOpen24h: true,
    verificationStatus: 'VERIFIED',
  },
  {
    key: 'october',
    name: 'October Demo Pharmacy',
    area: '6th of October',
    address: 'District 2, 6th of October City (demo address)',
    governorate: 'Giza',
    phone: '+20 100 000 0102',
    demoDistanceKm: 5.4,
    isOpen24h: false,
    verificationStatus: 'VERIFIED',
  },
  {
    key: 'dokki',
    name: 'Dokki Demo Pharmacy',
    area: 'Dokki',
    address: 'Tahrir Street, Dokki (demo address)',
    governorate: 'Giza',
    phone: '+20 100 000 0103',
    demoDistanceKm: 14.8,
    isOpen24h: false,
    verificationStatus: 'VERIFIED',
  },
  {
    key: 'maadi',
    name: 'Maadi Demo Pharmacy',
    area: 'Maadi',
    address: 'Street 9, Maadi (demo address)',
    governorate: 'Cairo',
    phone: '+20 100 000 0104',
    demoDistanceKm: 27.3,
    isOpen24h: true,
    verificationStatus: 'VERIFIED',
  },
  {
    // Pending pharmacies never appear in search results (DR-07).
    key: 'heliopolis',
    name: 'Heliopolis Demo Pharmacy',
    area: 'Heliopolis',
    address: 'Heliopolis (demo address)',
    governorate: 'Cairo',
    phone: '+20 100 000 0105',
    demoDistanceKm: 31.0,
    isOpen24h: false,
    verificationStatus: 'PENDING',
  },
];

interface MedicineSeed {
  slug: string;
  nameEn: string;
  nameAr: string;
  activeIngredient: string;
  ingredientKey: string;
  strength: string;
  strengthKey: string;
  dosageForm: string;
  packSize: string;
  category: string;
  manufacturer: string;
  requiresPrescription: boolean;
  officialPrice: number;
  description: string;
  usageNotes: string;
}

const PARACETAMOL_NOTES =
  'Read the package leaflet before use. Do not combine with other products that also contain paracetamol. Ask your pharmacist first if you have liver problems.';
const PRESCRIPTION_NOTES =
  'Prescription medicine: use only as prescribed by your doctor.';

const MEDICINES: MedicineSeed[] = [
  {
    slug: 'paracetamol-500-tablets-delta',
    nameEn: 'Paracetamol 500 mg Tablets',
    nameAr: 'باراسيتامول 500 مجم أقراص',
    activeIngredient: 'Paracetamol',
    ingredientKey: 'paracetamol',
    strength: '500 mg',
    strengthKey: '500mg',
    dosageForm: 'Tablet',
    packSize: '20 tablets',
    category: 'pain-fever',
    manufacturer: 'Delta Demo Pharma',
    requiresPrescription: false,
    officialPrice: 30,
    description: 'Relieves mild to moderate pain and reduces fever.',
    usageNotes: PARACETAMOL_NOTES,
  },
  {
    slug: 'paracetamol-500-tablets-nile',
    nameEn: 'Paracetamol 500 mg Tablets',
    nameAr: 'باراسيتامول 500 مجم أقراص',
    activeIngredient: 'Paracetamol',
    ingredientKey: 'paracetamol',
    strength: '500 mg',
    strengthKey: '500mg',
    dosageForm: 'Tablet',
    packSize: '20 tablets',
    category: 'pain-fever',
    manufacturer: 'Nile Demo Generics',
    requiresPrescription: false,
    officialPrice: 24,
    description: 'Relieves mild to moderate pain and reduces fever.',
    usageNotes: PARACETAMOL_NOTES,
  },
  {
    slug: 'paracetamol-1g-tablets',
    nameEn: 'Paracetamol 1 g Tablets',
    nameAr: 'باراسيتامول 1 جم أقراص',
    activeIngredient: 'Paracetamol',
    ingredientKey: 'paracetamol',
    strength: '1 g',
    strengthKey: '1000mg',
    dosageForm: 'Tablet',
    packSize: '10 tablets',
    category: 'pain-fever',
    manufacturer: 'Delta Demo Pharma',
    requiresPrescription: false,
    officialPrice: 38,
    description: 'Higher-strength paracetamol for pain and fever.',
    usageNotes: PARACETAMOL_NOTES,
  },
  {
    slug: 'paracetamol-caffeine-tablets',
    nameEn: 'Paracetamol 500 mg + Caffeine 65 mg Tablets',
    nameAr: 'باراسيتامول 500 مجم + كافيين 65 مجم أقراص',
    activeIngredient: 'Paracetamol + Caffeine',
    ingredientKey: 'caffeine+paracetamol',
    strength: '500 mg + 65 mg',
    strengthKey: '65mg+500mg',
    dosageForm: 'Tablet',
    packSize: '24 tablets',
    category: 'pain-fever',
    manufacturer: 'Nile Demo Generics',
    requiresPrescription: false,
    officialPrice: 52,
    description: 'Pain reliever combined with caffeine.',
    usageNotes:
      'Contains caffeine: limit coffee, tea and energy drinks while using it. Do not combine with other products that contain paracetamol.',
  },
  {
    slug: 'ibuprofen-400-tablets',
    nameEn: 'Ibuprofen 400 mg Tablets',
    nameAr: 'ايبوبروفين 400 مجم أقراص',
    activeIngredient: 'Ibuprofen',
    ingredientKey: 'ibuprofen',
    strength: '400 mg',
    strengthKey: '400mg',
    dosageForm: 'Tablet',
    packSize: '20 tablets',
    category: 'pain-fever',
    manufacturer: 'Delta Demo Pharma',
    requiresPrescription: false,
    officialPrice: 45,
    description: 'Anti-inflammatory pain reliever (NSAID) for pain, fever and inflammation.',
    usageNotes:
      'Ask your pharmacist first if you have stomach ulcers, kidney problems or high blood pressure, are pregnant, or take blood thinners.',
  },
  {
    slug: 'ibuprofen-200-tablets',
    nameEn: 'Ibuprofen 200 mg Tablets',
    nameAr: 'ايبوبروفين 200 مجم أقراص',
    activeIngredient: 'Ibuprofen',
    ingredientKey: 'ibuprofen',
    strength: '200 mg',
    strengthKey: '200mg',
    dosageForm: 'Tablet',
    packSize: '20 tablets',
    category: 'pain-fever',
    manufacturer: 'Nile Demo Generics',
    requiresPrescription: false,
    officialPrice: 32,
    description: 'Lower-strength anti-inflammatory pain reliever (NSAID).',
    usageNotes:
      'Ask your pharmacist first if you have stomach ulcers, kidney problems or high blood pressure, are pregnant, or take blood thinners.',
  },
  {
    slug: 'cetirizine-10-tablets',
    nameEn: 'Cetirizine 10 mg Tablets',
    nameAr: 'سيتيريزين 10 مجم أقراص',
    activeIngredient: 'Cetirizine',
    ingredientKey: 'cetirizine',
    strength: '10 mg',
    strengthKey: '10mg',
    dosageForm: 'Tablet',
    packSize: '20 tablets',
    category: 'allergy',
    manufacturer: 'Delta Demo Pharma',
    requiresPrescription: false,
    officialPrice: 35,
    description: 'Antihistamine for allergy symptoms such as sneezing and itchy eyes.',
    usageNotes: 'May cause drowsiness in some people. Avoid alcohol while using it.',
  },
  {
    slug: 'oral-rehydration-salts',
    nameEn: 'Oral Rehydration Salts (ORS) Sachets',
    nameAr: 'أملاح معالجة الجفاف أكياس',
    activeIngredient: 'Oral rehydration salts',
    ingredientKey: 'oral rehydration salts',
    strength: '20.5 g per sachet',
    strengthKey: '20.5g',
    dosageForm: 'Sachet',
    packSize: '10 sachets',
    category: 'digestive',
    manufacturer: 'Nile Demo Generics',
    requiresPrescription: false,
    officialPrice: 25,
    description: 'Replaces fluids and salts lost through diarrhoea or vomiting.',
    usageNotes:
      'Mix only with the amount of clean water stated on the pack. See a doctor if diarrhoea is severe or does not stop, especially in babies and older adults.',
  },
  {
    slug: 'vitamin-d3-1000-tablets',
    nameEn: 'Vitamin D3 1000 IU Tablets',
    nameAr: 'فيتامين د3 1000 وحدة دولية أقراص',
    activeIngredient: 'Cholecalciferol (Vitamin D3)',
    ingredientKey: 'cholecalciferol',
    strength: '1000 IU',
    strengthKey: '1000iu',
    dosageForm: 'Tablet',
    packSize: '30 tablets',
    category: 'vitamins',
    manufacturer: 'Delta Demo Pharma',
    requiresPrescription: false,
    officialPrice: 70,
    description: 'Vitamin D supplement.',
    usageNotes: 'Do not take more than the amount on the pack unless your doctor advises it.',
  },
  {
    slug: 'saline-nasal-spray',
    nameEn: 'Saline Nasal Spray 0.9%',
    nameAr: 'بخاخ محلول ملحي للأنف 0.9%',
    activeIngredient: 'Sodium chloride',
    ingredientKey: 'sodium chloride',
    strength: '0.9%',
    strengthKey: '0.9%',
    dosageForm: 'Nasal spray',
    packSize: '30 ml',
    category: 'cold-flu',
    manufacturer: 'Nile Demo Generics',
    requiresPrescription: false,
    officialPrice: 40,
    description: 'Sterile salt-water spray that rinses and moisturises the nose.',
    usageNotes: 'For use in the nose only. Do not share the bottle with other people.',
  },
  {
    slug: 'amoxicillin-500-capsules',
    nameEn: 'Amoxicillin 500 mg Capsules',
    nameAr: 'أموكسيسيلين 500 مجم كبسولات',
    activeIngredient: 'Amoxicillin',
    ingredientKey: 'amoxicillin',
    strength: '500 mg',
    strengthKey: '500mg',
    dosageForm: 'Capsule',
    packSize: '16 capsules',
    category: 'antibiotics',
    manufacturer: 'Delta Demo Pharma',
    requiresPrescription: true,
    officialPrice: 60,
    description: 'Penicillin antibiotic for bacterial infections.',
    usageNotes: `${PRESCRIPTION_NOTES} Tell your doctor about any penicillin allergy.`,
  },
  {
    slug: 'amoxicillin-clavulanate-tablets',
    nameEn: 'Amoxicillin 875 mg + Clavulanic Acid 125 mg Tablets',
    nameAr: 'أموكسيسيلين 875 مجم + حمض الكلافولانيك 125 مجم أقراص',
    activeIngredient: 'Amoxicillin + Clavulanic acid',
    ingredientKey: 'amoxicillin+clavulanic acid',
    strength: '875 mg + 125 mg',
    strengthKey: '875mg+125mg',
    dosageForm: 'Tablet',
    packSize: '14 tablets',
    category: 'antibiotics',
    manufacturer: 'Nile Demo Generics',
    requiresPrescription: true,
    officialPrice: 95,
    description: 'Penicillin antibiotic combined with clavulanic acid.',
    usageNotes: `${PRESCRIPTION_NOTES} Tell your doctor about any penicillin allergy.`,
  },
  {
    slug: 'metformin-500-tablets',
    nameEn: 'Metformin 500 mg Tablets',
    nameAr: 'ميتفورمين 500 مجم أقراص',
    activeIngredient: 'Metformin',
    ingredientKey: 'metformin',
    strength: '500 mg',
    strengthKey: '500mg',
    dosageForm: 'Tablet',
    packSize: '50 tablets',
    category: 'chronic-care',
    manufacturer: 'Delta Demo Pharma',
    requiresPrescription: true,
    officialPrice: 48,
    description: 'Medicine for type 2 diabetes.',
    usageNotes: PRESCRIPTION_NOTES,
  },
  {
    slug: 'amlodipine-5-tablets',
    nameEn: 'Amlodipine 5 mg Tablets',
    nameAr: 'أملوديبين 5 مجم أقراص',
    activeIngredient: 'Amlodipine',
    ingredientKey: 'amlodipine',
    strength: '5 mg',
    strengthKey: '5mg',
    dosageForm: 'Tablet',
    packSize: '30 tablets',
    category: 'chronic-care',
    manufacturer: 'Nile Demo Generics',
    requiresPrescription: true,
    officialPrice: 55,
    description: 'Medicine for high blood pressure.',
    usageNotes: PRESCRIPTION_NOTES,
  },
];

/** [pharmacy key, medicine slug, packs on hand, pharmacy price minus official price (EGP), updated minutes ago] */
type StockSeed = [string, string, number, number, number];

const STOCK: StockSeed[] = [
  ['zayed', 'paracetamol-500-tablets-delta', 18, 0, 25],
  ['zayed', 'paracetamol-500-tablets-nile', 6, 0, 180],
  ['zayed', 'paracetamol-1g-tablets', 0, 0, 2880],
  ['zayed', 'paracetamol-caffeine-tablets', 9, 2.5, 50],
  ['zayed', 'ibuprofen-400-tablets', 12, 0, 240],
  ['zayed', 'ibuprofen-200-tablets', 3, 0, 1800],
  ['zayed', 'cetirizine-10-tablets', 7, 0, 15],
  ['zayed', 'oral-rehydration-salts', 20, 0, 60],
  ['zayed', 'vitamin-d3-1000-tablets', 4, 5, 360],
  ['zayed', 'saline-nasal-spray', 0, 0, 4320],
  ['zayed', 'amoxicillin-500-capsules', 10, 0, 120],
  ['zayed', 'amoxicillin-clavulanate-tablets', 5, 0, 300],
  ['zayed', 'metformin-500-tablets', 15, 0, 1440],
  ['zayed', 'amlodipine-5-tablets', 8, 0, 1200],

  ['october', 'paracetamol-500-tablets-delta', 5, 2, 120],
  ['october', 'paracetamol-500-tablets-nile', 14, 0, 40],
  ['october', 'paracetamol-1g-tablets', 8, 0, 60],
  ['october', 'ibuprofen-400-tablets', 0, 0, 300],
  ['october', 'cetirizine-10-tablets', 11, 1.5, 600],
  ['october', 'oral-rehydration-salts', 6, 0, 1560],
  ['october', 'vitamin-d3-1000-tablets', 12, 0, 180],
  ['october', 'saline-nasal-spray', 9, 0, 35],
  ['october', 'amoxicillin-500-capsules', 3, 0, 90],
  ['october', 'metformin-500-tablets', 20, 0, 200],

  ['dokki', 'paracetamol-500-tablets-delta', 30, 0, 10],
  ['dokki', 'paracetamol-caffeine-tablets', 4, 0, 180],
  ['dokki', 'ibuprofen-400-tablets', 7, 3, 120],
  ['dokki', 'ibuprofen-200-tablets', 10, 0, 60],
  ['dokki', 'cetirizine-10-tablets', 0, 0, 2880],
  ['dokki', 'oral-rehydration-salts', 15, 0, 300],
  ['dokki', 'vitamin-d3-1000-tablets', 2, 0, 420],
  ['dokki', 'saline-nasal-spray', 5, 2.5, 60],
  ['dokki', 'amlodipine-5-tablets', 12, 0, 500],

  ['maadi', 'paracetamol-500-tablets-nile', 9, 0, 20],
  ['maadi', 'paracetamol-1g-tablets', 4, 3, 540],
  ['maadi', 'paracetamol-caffeine-tablets', 0, 0, 900],
  ['maadi', 'ibuprofen-400-tablets', 6, 0, 4320],
  ['maadi', 'cetirizine-10-tablets', 5, 0, 60],
  ['maadi', 'oral-rehydration-salts', 8, 2, 120],
  ['maadi', 'vitamin-d3-1000-tablets', 6, 0, 720],
  ['maadi', 'saline-nasal-spray', 3, 0, 240],
  ['maadi', 'amoxicillin-500-capsules', 6, 0, 150],

  ['heliopolis', 'paracetamol-500-tablets-delta', 50, 0, 5],
];

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function toPiasters(egp: number): number {
  return Math.round(egp * 100);
}

/** Fills an empty database with demo pharmacies, medicines and stock. */
function seedCatalog() {
  const existing = queryOne<{ n: number }>('SELECT COUNT(*) AS n FROM pharmacies');
  if (existing && existing.n > 0) return;

  transaction(() => {
    const createdAt = nowIso();
    const pharmacyIds = new Map<string, number>();
    for (const p of PHARMACIES) {
      const { lastInsertRowid } = run(
        `INSERT INTO pharmacies
           (name, area, address, governorate, phone, demo_distance_km, is_open_24h, verification_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p.name,
        p.area,
        p.address,
        p.governorate,
        p.phone,
        p.demoDistanceKm,
        p.isOpen24h ? 1 : 0,
        p.verificationStatus,
        createdAt
      );
      pharmacyIds.set(p.key, lastInsertRowid);
    }

    const medicines = new Map<string, { id: number; officialPrice: number }>();
    for (const m of MEDICINES) {
      const searchText = normalizeSearchText(
        [m.nameEn, m.nameAr, m.activeIngredient, m.manufacturer, m.dosageForm].join(' ')
      );
      const { lastInsertRowid } = run(
        `INSERT INTO medicines
           (slug, name_en, name_ar, active_ingredient, ingredient_key, strength, strength_key,
            dosage_form, pack_size, category, manufacturer, requires_prescription, is_controlled,
            official_price_piasters, description, usage_notes, search_text, source, source_url,
            last_verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, NULL, ?)`,
        m.slug,
        m.nameEn,
        m.nameAr,
        m.activeIngredient,
        m.ingredientKey,
        m.strength,
        m.strengthKey,
        m.dosageForm,
        m.packSize,
        m.category,
        m.manufacturer,
        m.requiresPrescription ? 1 : 0,
        toPiasters(m.officialPrice),
        m.description,
        m.usageNotes,
        searchText,
        DEMO_SOURCE,
        createdAt
      );
      medicines.set(m.slug, { id: lastInsertRowid, officialPrice: m.officialPrice });
    }

    for (const [pharmacyKey, slug, onHand, priceDifference, updatedMinutesAgo] of STOCK) {
      const pharmacyId = pharmacyIds.get(pharmacyKey);
      const medicine = medicines.get(slug);
      if (pharmacyId === undefined || medicine === undefined) {
        throw new Error(`Seed data error: unknown pharmacy "${pharmacyKey}" or medicine "${slug}".`);
      }
      run(
        `INSERT INTO pharmacy_stock
           (pharmacy_id, medicine_id, on_hand, reserved, pharmacy_price_piasters, last_updated_at)
         VALUES (?, ?, ?, 0, ?, ?)`,
        pharmacyId,
        medicine.id,
        onHand,
        toPiasters(medicine.officialPrice + priceDifference),
        minutesAgo(updatedMinutesAgo)
      );
    }
  });

  console.log(
    `Seeded demo data: ${PHARMACIES.length} pharmacies, ${MEDICINES.length} medicines, ${STOCK.length} stock rows.`
  );
}

export const DEMO_PASSWORD = 'Demo@1234';

const DEMO_ACCOUNTS: Array<{
  fullName: string;
  email: string;
  role: 'CUSTOMER' | 'PHARMACIST';
  pharmacyName: string | null;
}> = [
  { fullName: 'Demo Customer', email: 'customer@demo.pharmalink', role: 'CUSTOMER', pharmacyName: null },
  { fullName: 'Zayed Pharmacist', email: 'zayed@demo.pharmalink', role: 'PHARMACIST', pharmacyName: 'Zayed Demo Pharmacy' },
  { fullName: 'October Pharmacist', email: 'october@demo.pharmalink', role: 'PHARMACIST', pharmacyName: 'October Demo Pharmacy' },
  { fullName: 'Dokki Pharmacist', email: 'dokki@demo.pharmalink', role: 'PHARMACIST', pharmacyName: 'Dokki Demo Pharmacy' },
  { fullName: 'Maadi Pharmacist', email: 'maadi@demo.pharmalink', role: 'PHARMACIST', pharmacyName: 'Maadi Demo Pharmacy' },
];

/** Adds the demo accounts that do not exist yet (safe to run on every start). */
function seedDemoAccounts() {
  let added = 0;
  for (const account of DEMO_ACCOUNTS) {
    const exists = queryOne<{ id: number }>('SELECT id FROM users WHERE email = ?', account.email);
    if (exists) continue;

    let pharmacyId: number | null = null;
    if (account.pharmacyName) {
      const pharmacy = queryOne<{ id: number }>(
        'SELECT id FROM pharmacies WHERE name = ?',
        account.pharmacyName
      );
      if (!pharmacy) continue;
      pharmacyId = pharmacy.id;
    }

    run(
      `INSERT INTO users (full_name, email, phone, governorate, password_hash, role, pharmacy_id, created_at)
       VALUES (?, ?, NULL, 'Giza', ?, ?, ?, ?)`,
      account.fullName,
      account.email,
      hashPassword(DEMO_PASSWORD),
      account.role,
      pharmacyId,
      nowIso()
    );
    added += 1;
  }
  if (added > 0) {
    console.log(`Seeded ${added} demo account(s). Password for all of them: ${DEMO_PASSWORD}`);
  }
}

export function seedDemoData() {
  seedCatalog();
  seedDemoAccounts();
}
