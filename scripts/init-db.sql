-- ============================================================================
-- OCPI CQRS Demo — PostgreSQL schema + seed data
-- Runs automatically on first `docker compose up` via docker-entrypoint-initdb.d
-- ============================================================================

-- ─── EVENT STORE ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS events (
  id              SERIAL PRIMARY KEY,
  aggregate_id    VARCHAR(255)  NOT NULL,
  aggregate_type  VARCHAR(100)  NOT NULL,
  event_type      VARCHAR(100)  NOT NULL,
  version         INT           NOT NULL,
  data            JSONB         NOT NULL,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  UNIQUE (aggregate_id, version)
);

CREATE INDEX IF NOT EXISTS idx_events_aggregate_id ON events (aggregate_id, version);
CREATE INDEX IF NOT EXISTS idx_events_id           ON events (id);
CREATE INDEX IF NOT EXISTS idx_events_type         ON events (event_type);
CREATE INDEX IF NOT EXISTS idx_events_created      ON events (created_at);

-- ─── LOCATIONS ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS locations (
  id              VARCHAR(39)   NOT NULL,
  country_code    CHAR(2)       NOT NULL,
  party_id        CHAR(3)       NOT NULL,
  name            VARCHAR(255)  NOT NULL,
  address         VARCHAR(255)  NOT NULL,
  city            VARCHAR(45)   NOT NULL,
  postal_code     VARCHAR(10),
  country         CHAR(3)       NOT NULL,
  coordinates_lat DECIMAL(9,6)  NOT NULL,
  coordinates_lon DECIMAL(9,6)  NOT NULL,
  operator_name   VARCHAR(100),
  time_zone       VARCHAR(50)   NOT NULL,
  publish         BOOLEAN       NOT NULL DEFAULT TRUE,
  last_updated    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  PRIMARY KEY (country_code, party_id, id)
);

CREATE INDEX IF NOT EXISTS idx_locations_party ON locations (country_code, party_id);

-- ─── EVSES ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS evses (
  uid               VARCHAR(39)   NOT NULL,
  location_id       VARCHAR(39)   NOT NULL,
  country_code      CHAR(2)       NOT NULL,
  party_id          CHAR(3)       NOT NULL,
  evse_id           VARCHAR(48),
  status            VARCHAR(20)   NOT NULL DEFAULT 'AVAILABLE',
  physical_reference VARCHAR(64),
  -- EVSE guard columns (atomic session lock)
  active_session_id UUID,
  locked_at         TIMESTAMPTZ,
  last_updated      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  PRIMARY KEY (country_code, party_id, location_id, uid),
  FOREIGN KEY (country_code, party_id, location_id)
    REFERENCES locations (country_code, party_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_evses_status    ON evses (status);
CREATE INDEX IF NOT EXISTS idx_evses_available ON evses (status) WHERE status = 'AVAILABLE';

-- ─── CONNECTORS ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS connectors (
  id                  VARCHAR(36)   NOT NULL,
  evse_uid            VARCHAR(39)   NOT NULL,
  location_id         VARCHAR(39)   NOT NULL,
  country_code        CHAR(2)       NOT NULL,
  party_id            CHAR(3)       NOT NULL,
  standard            VARCHAR(30)   NOT NULL,
  format              VARCHAR(10)   NOT NULL,
  power_type          VARCHAR(15)   NOT NULL,
  max_voltage         INT           NOT NULL,
  max_amperage        INT           NOT NULL,
  max_electric_power  INT,
  tariff_id           VARCHAR(39),
  last_updated        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  PRIMARY KEY (country_code, party_id, location_id, evse_uid, id),
  FOREIGN KEY (country_code, party_id, location_id, evse_uid)
    REFERENCES evses (country_code, party_id, location_id, uid) ON DELETE CASCADE
);

-- ─── TARIFFS (OCPI 2.2.1 proper structure) ─────────────────────────────────

CREATE TABLE IF NOT EXISTS tariffs (
  id              VARCHAR(39)   NOT NULL,
  country_code    CHAR(2)       NOT NULL,
  party_id        CHAR(3)       NOT NULL,
  currency        CHAR(3)       NOT NULL,
  type            VARCHAR(20),
  start_date_time TIMESTAMPTZ,
  end_date_time   TIMESTAMPTZ,
  last_updated    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  PRIMARY KEY (country_code, party_id, id)
);

-- ─── TARIFF ELEMENTS ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS tariff_elements (
  id              SERIAL PRIMARY KEY,
  tariff_id       VARCHAR(39)   NOT NULL,
  country_code    CHAR(2)       NOT NULL,
  party_id        CHAR(3)       NOT NULL,
  sort_order      INT           NOT NULL DEFAULT 0,

  FOREIGN KEY (country_code, party_id, tariff_id)
    REFERENCES tariffs (country_code, party_id, id) ON DELETE CASCADE
);

-- ─── PRICE COMPONENTS ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS price_components (
  id              SERIAL PRIMARY KEY,
  element_id      INT           NOT NULL REFERENCES tariff_elements (id) ON DELETE CASCADE,
  type            VARCHAR(20)   NOT NULL,
  price           DECIMAL(10,4) NOT NULL,
  vat             DECIMAL(5,2),
  step_size       INT           NOT NULL DEFAULT 1
);

-- ============================================================================
-- SEED DATA — GreenCharge NL demo network
-- ============================================================================

-- ─── TARIFFS ────────────────────────────────────────────────────────────────

INSERT INTO tariffs (id, country_code, party_id, currency, type, last_updated) VALUES
  ('TARIFF-AC-STD',  'NL', 'GCN', 'EUR', 'REGULAR', '2026-01-01T00:00:00Z'),
  ('TARIFF-DC-FAST', 'NL', 'GCN', 'EUR', 'REGULAR', '2026-01-01T00:00:00Z'),
  ('TARIFF-DC-ULTRA','NL', 'GCN', 'EUR', 'REGULAR', '2026-01-01T00:00:00Z'),
  ('TARIFF-DE-AC',   'DE', 'GCN', 'EUR', 'REGULAR', '2026-01-01T00:00:00Z');

INSERT INTO tariff_elements (id, tariff_id, country_code, party_id, sort_order) VALUES
  (1, 'TARIFF-AC-STD',   'NL', 'GCN', 0),
  (2, 'TARIFF-DC-FAST',  'NL', 'GCN', 0),
  (3, 'TARIFF-DC-FAST',  'NL', 'GCN', 1),
  (4, 'TARIFF-DC-ULTRA', 'NL', 'GCN', 0),
  (5, 'TARIFF-DC-ULTRA', 'NL', 'GCN', 1),
  (6, 'TARIFF-DE-AC',    'DE', 'GCN', 0);

INSERT INTO price_components (element_id, type, price, vat, step_size) VALUES
  (1, 'ENERGY',       0.3500, 21.00, 1),
  (2, 'ENERGY',       0.5900, 21.00, 1),
  (3, 'PARKING_TIME', 5.0000, 21.00, 300),
  (4, 'ENERGY',       0.6900, 21.00, 1),
  (5, 'PARKING_TIME', 10.0000, 21.00, 300),
  (6, 'ENERGY',       0.4500, 19.00, 1);

SELECT setval('tariff_elements_id_seq', 6);
SELECT setval('price_components_id_seq', 6);

-- ─── LOCATIONS ──────────────────────────────────────────────────────────────

INSERT INTO locations (id, country_code, party_id, name, address, city, postal_code, country, coordinates_lat, coordinates_lon, operator_name, time_zone, last_updated) VALUES
  ('AMS-001', 'NL', 'GCN', 'Amsterdam Centraal Parking',     'De Ruijterkade 5',   'Amsterdam',  '1012 AA', 'NLD', 52.378906, 4.900270,  'GreenCharge NL', 'Europe/Amsterdam', '2026-01-15T10:00:00Z'),
  ('RTM-001', 'NL', 'GCN', 'Rotterdam A15 Fast Charge Hub',  'Europaweg 200',      'Rotterdam',  '3199 LD', 'NLD', 51.907845, 4.489988,  'GreenCharge NL', 'Europe/Amsterdam', '2026-01-20T14:00:00Z'),
  ('UTR-001', 'NL', 'GCN', 'Utrecht Jaarbeurs Ultra-Fast',   'Jaarbeursplein 22',  'Utrecht',    '3521 AP', 'NLD', 52.088722, 5.110500,  'GreenCharge NL', 'Europe/Amsterdam', '2026-02-01T09:00:00Z'),
  ('DUS-001', 'DE', 'GCN', 'Düsseldorf Königsallee Charger', 'Königsallee 60',     'Düsseldorf', '40212',   'DEU', 51.225402, 6.782048,  'GreenCharge NL', 'Europe/Berlin',    '2026-02-10T12:00:00Z');

-- ─── EVSES ──────────────────────────────────────────────────────────────────

INSERT INTO evses (uid, location_id, country_code, party_id, evse_id, status, physical_reference, last_updated) VALUES
  ('AMS-001-E1', 'AMS-001', 'NL', 'GCN', 'NL*GCN*E001001', 'AVAILABLE', 'Parking P2, spot 42',       '2026-01-15T10:00:00Z'),
  ('AMS-001-E2', 'AMS-001', 'NL', 'GCN', 'NL*GCN*E001002', 'AVAILABLE', 'Parking P2, spot 43',       '2026-01-15T10:00:00Z'),
  ('RTM-001-E1', 'RTM-001', 'NL', 'GCN', 'NL*GCN*E002001', 'AVAILABLE', 'Station A, bay 1',          '2026-01-20T14:00:00Z'),
  ('RTM-001-E2', 'RTM-001', 'NL', 'GCN', 'NL*GCN*E002002', 'AVAILABLE', 'Station A, bay 2',          '2026-01-20T14:00:00Z'),
  ('UTR-001-E1', 'UTR-001', 'NL', 'GCN', 'NL*GCN*E003001', 'AVAILABLE', 'Ultra-fast bay 1',          '2026-02-01T09:00:00Z'),
  ('UTR-001-E2', 'UTR-001', 'NL', 'GCN', 'NL*GCN*E003002', 'AVAILABLE', 'Ultra-fast bay 2',          '2026-02-01T09:00:00Z'),
  ('DUS-001-E1', 'DUS-001', 'DE', 'GCN', 'DE*GCN*E004001', 'AVAILABLE', 'Parking level -1, spot 8',  '2026-02-10T12:00:00Z');

-- ─── CONNECTORS ─────────────────────────────────────────────────────────────

INSERT INTO connectors (id, evse_uid, location_id, country_code, party_id, standard, format, power_type, max_voltage, max_amperage, max_electric_power, tariff_id, last_updated) VALUES
  ('C1', 'AMS-001-E1', 'AMS-001', 'NL', 'GCN', 'IEC_62196_T2',       'SOCKET', 'AC_3_PHASE', 400, 32,  22,  'TARIFF-AC-STD',  '2026-01-15T10:00:00Z'),
  ('C1', 'AMS-001-E2', 'AMS-001', 'NL', 'GCN', 'IEC_62196_T2',       'SOCKET', 'AC_3_PHASE', 400, 32,  22,  'TARIFF-AC-STD',  '2026-01-15T10:00:00Z'),
  ('C1', 'RTM-001-E1', 'RTM-001', 'NL', 'GCN', 'IEC_62196_T2_COMBO', 'CABLE',  'DC',         920, 200, 150, 'TARIFF-DC-FAST', '2026-01-20T14:00:00Z'),
  ('C2', 'RTM-001-E1', 'RTM-001', 'NL', 'GCN', 'CHADEMO',            'CABLE',  'DC',         500, 120, 50,  'TARIFF-DC-FAST', '2026-01-20T14:00:00Z'),
  ('C1', 'RTM-001-E2', 'RTM-001', 'NL', 'GCN', 'IEC_62196_T2_COMBO', 'CABLE',  'DC',         920, 200, 150, 'TARIFF-DC-FAST', '2026-01-20T14:00:00Z'),
  ('C1', 'UTR-001-E1', 'UTR-001', 'NL', 'GCN', 'IEC_62196_T2_COMBO', 'CABLE',  'DC',         920, 500, 350, 'TARIFF-DC-ULTRA','2026-02-01T09:00:00Z'),
  ('C1', 'UTR-001-E2', 'UTR-001', 'NL', 'GCN', 'IEC_62196_T2_COMBO', 'CABLE',  'DC',         920, 500, 350, 'TARIFF-DC-ULTRA','2026-02-01T09:00:00Z'),
  ('C1', 'DUS-001-E1', 'DUS-001', 'DE', 'GCN', 'IEC_62196_T2',       'SOCKET', 'AC_3_PHASE', 400, 32,  22,  'TARIFF-DE-AC',   '2026-02-10T12:00:00Z');
