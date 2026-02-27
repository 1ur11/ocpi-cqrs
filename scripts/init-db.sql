-- Event Store schema for OCPI CQRS demo
-- Runs automatically on first `docker compose up` via docker-entrypoint-initdb.d

CREATE TABLE IF NOT EXISTS events (
  id              SERIAL PRIMARY KEY,
  aggregate_id    VARCHAR(255)  NOT NULL,
  aggregate_type  VARCHAR(100)  NOT NULL,
  event_type      VARCHAR(100)  NOT NULL,
  version         INT           NOT NULL,
  data            JSONB         NOT NULL,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  -- Optimistic concurrency: only one event per aggregate + version
  UNIQUE (aggregate_id, version)
);

-- Fast lookup: replay all events for a single aggregate
CREATE INDEX IF NOT EXISTS idx_events_aggregate_id ON events (aggregate_id, version);

-- Global ordering: browse all events in sequence
CREATE INDEX IF NOT EXISTS idx_events_id ON events (id);
