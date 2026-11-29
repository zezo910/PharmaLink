/**
 * Database schema (SQLite). Money is stored in piasters (1 EGP = 100 piasters)
 * as whole numbers, so prices never suffer from floating-point rounding.
 * Dates are ISO-8601 strings in UTC.
 */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS pharmacies (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  name                TEXT    NOT NULL,
  area                TEXT    NOT NULL,
  address             TEXT    NOT NULL,
  governorate         TEXT    NOT NULL,
  phone               TEXT    NOT NULL,
  demo_distance_km    REAL    NOT NULL,
  is_open_24h         INTEGER NOT NULL DEFAULT 0,
  verification_status TEXT    NOT NULL DEFAULT 'PENDING'
    CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')),
  created_at          TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS medicines (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  slug                    TEXT    NOT NULL UNIQUE,
  name_en                 TEXT    NOT NULL,
  name_ar                 TEXT    NOT NULL,
  active_ingredient       TEXT    NOT NULL,
  ingredient_key          TEXT    NOT NULL,
  strength                TEXT    NOT NULL,
  strength_key            TEXT    NOT NULL,
  dosage_form             TEXT    NOT NULL,
  pack_size               TEXT    NOT NULL,
  category                TEXT    NOT NULL,
  manufacturer            TEXT    NOT NULL,
  requires_prescription   INTEGER NOT NULL DEFAULT 0,
  is_controlled           INTEGER NOT NULL DEFAULT 0,
  official_price_piasters INTEGER NOT NULL CHECK (official_price_piasters >= 0),
  description             TEXT    NOT NULL,
  usage_notes             TEXT    NOT NULL,
  search_text             TEXT    NOT NULL,
  source                  TEXT    NOT NULL,
  source_url              TEXT,
  last_verified_at        TEXT
);

CREATE TABLE IF NOT EXISTS pharmacy_stock (
  pharmacy_id             INTEGER NOT NULL REFERENCES pharmacies(id),
  medicine_id             INTEGER NOT NULL REFERENCES medicines(id),
  on_hand                 INTEGER NOT NULL CHECK (on_hand >= 0),
  reserved                INTEGER NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  pharmacy_price_piasters INTEGER NOT NULL CHECK (pharmacy_price_piasters >= 0),
  last_updated_at         TEXT    NOT NULL,
  PRIMARY KEY (pharmacy_id, medicine_id),
  CHECK (reserved <= on_hand)
);

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  phone         TEXT,
  governorate   TEXT,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('CUSTOMER', 'PHARMACIST')),
  pharmacy_id   INTEGER REFERENCES pharmacies(id),
  created_at    TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT    PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS reservations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT    NOT NULL UNIQUE,
  customer_id   INTEGER NOT NULL REFERENCES users(id),
  pharmacy_id   INTEGER NOT NULL REFERENCES pharmacies(id),
  medicine_id   INTEGER NOT NULL REFERENCES medicines(id),
  quantity      INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 3),
  status        TEXT    NOT NULL
    CHECK (status IN ('REQUESTED', 'ACCEPTED', 'REJECTED', 'COLLECTED', 'CANCELLED')),
  customer_note TEXT,
  pharmacy_note TEXT,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL
);

-- One active reservation per customer per medicine (DR-04, NFR-09).
CREATE UNIQUE INDEX IF NOT EXISTS reservations_one_active_per_medicine
  ON reservations (customer_id, medicine_id)
  WHERE status IN ('REQUESTED', 'ACCEPTED');

CREATE INDEX IF NOT EXISTS reservations_by_pharmacy ON reservations (pharmacy_id, status);
CREATE INDEX IF NOT EXISTS sessions_by_user ON sessions (user_id);
`;
