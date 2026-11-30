/**
 * Types of the JSON the API sends. They mirror the server responses, so the
 * frontend and backend agree on one contract.
 */

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

export type NavView = 'home' | 'medicines' | 'pharmacies' | 'reservations' | 'dashboard' | 'help';

// ---------------------------------------------------------------------------
// Catalogue: GET /api/medicines, /api/medicines/:id, /api/medicines/:id/pharmacies,
// /api/medicines/:id/alternatives, /api/pharmacies
// ---------------------------------------------------------------------------

export type MedicineTypeFilter = 'all' | 'otc' | 'rx';

export interface MedicineSummary {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string;
  activeIngredient: string;
  strength: string;
  dosageForm: string;
  packSize: string;
  category: string;
  manufacturer: string;
  requiresPrescription: boolean;
  isControlled: boolean;
  officialPrice: number;
  pharmaciesInStock: number;
  lowestPrice: number | null;
}

export interface MedicineDetail extends MedicineSummary {
  description: string;
  usageNotes: string;
  source: string;
  sourceUrl: string | null;
  lastVerifiedAt: string | null;
}

export interface PharmacyInfo {
  id: number;
  name: string;
  area: string;
  address: string;
  governorate: string;
  phone: string;
  demoDistanceKm: number;
  isOpen24h: boolean;
}

export interface Availability {
  pharmacy: PharmacyInfo;
  availableQuantity: number;
  pharmacyPrice: number;
  priceDifference: number;
  lastUpdatedAt: string;
}

export interface AvailabilityResponse {
  medicineId: number;
  officialPrice: number;
  items: Availability[];
}

export interface Alternatives {
  equivalents: MedicineSummary[];
  needsDoctorApproval: MedicineSummary[];
}

export interface PharmacySummary extends PharmacyInfo {
  medicinesInStock: number;
}

// ---------------------------------------------------------------------------
// Accounts: /api/auth/*
// ---------------------------------------------------------------------------

export type Role = 'CUSTOMER' | 'PHARMACIST';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  pharmacy: { id: number; name: string; area: string } | null;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ---------------------------------------------------------------------------
// Reservations: /api/reservations, /api/me/reservations
// ---------------------------------------------------------------------------

export type ReservationStatus = 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'COLLECTED' | 'CANCELLED';

export interface Reservation {
  id: number;
  code: string;
  status: ReservationStatus;
  quantity: number;
  customerNote: string | null;
  pharmacyNote: string | null;
  createdAt: string;
  updatedAt: string;
  medicine: {
    id: number;
    nameEn: string;
    nameAr: string;
    strength: string;
    dosageForm: string;
    packSize: string;
  };
  pharmacy: {
    id: number;
    name: string;
    area: string;
    address: string;
    phone: string;
  };
}

// ---------------------------------------------------------------------------
// Pharmacy dashboard: /api/pharmacy/reservations
// ---------------------------------------------------------------------------

export interface PharmacyReservation extends Reservation {
  customerFirstName: string;
  availableQuantity: number;
}

export type RejectReason = 'OUT_OF_STOCK' | 'CANNOT_RESERVE' | 'OTHER';

// ---------------------------------------------------------------------------
// Stock: /api/pharmacy/stock
// ---------------------------------------------------------------------------

export interface StockItem {
  medicine: {
    id: number;
    nameEn: string;
    nameAr: string;
    strength: string;
    dosageForm: string;
    packSize: string;
    manufacturer: string;
    requiresPrescription: boolean;
  };
  carried: boolean;
  onHand: number;
  reserved: number;
  available: number;
  officialPrice: number;
  pharmacyPrice: number | null;
  lastUpdatedAt: string | null;
}
