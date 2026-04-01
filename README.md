# OCPI 2.2.1 CPO — CQRS + Event Sourcing

NestJS 11 monorepo implementing the **CPO (Charge Point Operator)** side of
[OCPI 2.2.1](https://github.com/ocpi/ocpi/releases/tag/2.2.1) with **CQRS**,
**Event Sourcing**, and **Domain-Driven Design**.

Includes an OCPP charging simulator that drives the system via RabbitMQ,
producing realistic session lifecycle events (start → meter updates → complete → CDR).

## System Architecture

```
┌──────────────────┐         ┌──────────────────────────────────────────────────┐
│  OCPP Simulator  │   RMQ   │                   OCPI CPO                      │
│  (port 3001)     │────────→│                                                  │
│                  │         │  ┌──────────────┐      ┌──────────────────────┐  │
│  Simulates EV    │         │  │ ocpi-consumer│      │ ocpi-cqrs (port 3000)│  │
│  charging:       │         │  │              │      │                      │  │
│  - battery SoC   │         │  │ RMQ listener │      │ REST API:            │  │
│  - kWh metering  │         │  │ ↓            │      │  GET /cpo/sessions   │  │
│  - cost calc     │         │  │ CommandBus   │      │  GET /cpo/locations  │  │
│                  │         │  │ ↓            │      │  GET /cpo/tariffs    │  │
└──────────────────┘         │  │ EventStore   │      │  GET /event-store    │  │
                              │  │ ↓            │      │                      │  │
       HTTP API               │  │ EventBus ────┼─────→│ QueryBus → MongoDB   │  │
      ─────────────────────→│  │ ↓            │      │  (read projections)  │  │
  POST /cpo/sessions/start   │  │ Saga → CDR   │      │                      │  │
  PATCH /cpo/sessions/:id    │  └──────────────┘      └──────────────────────┘  │
  POST /cpo/sessions/:id/    │                                                  │
       complete               └──────────────────────────────────────────────────┘
                                        │                       │
                              ┌─────────┴─────────┐   ┌────────┴────────┐
                              │   PostgreSQL 16    │   │    MongoDB 7    │
                              │                    │   │                 │
                              │ events (append)    │   │ sessions        │
                              │ locations, evses   │   │ (projections)   │
                              │ connectors,tariffs │   │                 │
                              └────────────────────┘   └─────────────────┘
```

## Applications

| App | Role | Description |
|-----|------|-------------|
| **ocpi-cqrs** | HTTP API | OCPI 2.2.1 REST endpoints — sessions, locations, tariffs, event store browser |
| **ocpi-consumer** | Write side | Consumes RMQ messages, executes CQRS commands, persists events |
| **ocpp-simulator** | Test driver | Simulates EV charging sessions with realistic meter values and SoC progression |

## Libraries

| Library | Purpose |
|---------|---------|
| **domain** | Pure domain logic — `SessionAggregate`, domain events, enums, read models. No framework dependencies |
| **sessions** | Full CQRS module — commands, queries, event handlers, projections (Mongoose), saga |
| **event-store** | PostgreSQL append-only event store with optimistic concurrency (`pg` driver, no ORM) |
| **locations** | TypeORM entities + repository for OCPI locations, EVSEs, connectors. Atomic EVSE locking |
| **tariffs** | TypeORM entities + repository for tariff elements and price components |
| **cdr** | Charge Detail Record creation, triggered by session saga |
| **rmq** | RabbitMQ message contracts and transport module |
| **common** | OCPI response wrapper, status codes |

## Patterns and Design Decisions

### CQRS + Event Sourcing

Write and read sides are fully separated:

- **Write side** — commands validate business rules via `SessionAggregate`, then append domain events to PostgreSQL
- **Read side** — event handlers project into MongoDB for fast querying
- **Event replay** — aggregate state is rebuilt from events on every command (no snapshots, suitable for demo scale)

### Domain-Driven Design

`SessionAggregate` enforces invariants:
- kWh and cost can only increase during updates
- Only `ACTIVE` sessions can be completed
- EVSE must be `AVAILABLE` to start a session (atomic lock via conditional `UPDATE`)

### Optimistic Concurrency

The event store uses a `UNIQUE(aggregate_id, version)` constraint. Concurrent writes to the same session will fail at the database level — no distributed locks needed.

### Dual PostgreSQL Connection Pools

Event store uses raw `pg` driver (append-only, 2 SQL queries total). Locations and tariffs use TypeORM (relations, joins, eager loading). Separate pools ensure a surge in event writes cannot starve location queries.

### Saga: Session → CDR

`SessionSaga` listens to `SessionCompletedEvent` and dispatches `CreateCdrCommand` — cross-aggregate workflow without coupling session and CDR domains.

### Simulator → CPO via RabbitMQ

The simulator is not a real OCPP charge point — it's a test data generator in the same infrastructure. RabbitMQ decouples it from the CPO write side, with the `ocpi-consumer` bridging RMQ messages to CQRS commands and mapping OCPP `transaction_id` → OCPI `session_id`.

## OCPI 2.2.1 Modules

| Module | Status | Details |
|--------|--------|---------|
| Sessions | Implemented | Full lifecycle: start, update, complete, query. EVSE locking, charging periods |
| Locations | Implemented | CPO locations with EVSEs and connectors. Status tracking |
| Tariffs | Implemented | Multi-tier pricing: AC/DC/fast/ultra with price components |
| CDRs | Partial | Created via saga on session complete. Currently logs, no persistence |
| Tokens | Not implemented | Token UID passed through but not validated |
| Credentials | Not implemented | No OCPI handshake |

## Session Lifecycle

```
StartSessionCommand
  → validate location/EVSE/connector exist
  → lock EVSE (status=AVAILABLE → CHARGING, atomic)
  → SessionAggregate.start()
  → append SessionStartedEvent to event store
  → project to MongoDB

UpdateSessionCommand
  → replay events → rebuild aggregate
  → validate kwh/cost only increase
  → append SessionUpdatedEvent
  → update MongoDB projection

CompleteSessionCommand
  → replay events → rebuild aggregate
  → validate status is ACTIVE
  → append SessionCompletedEvent
  → update MongoDB projection
  → saga triggers CreateCdrCommand
```

## API Endpoints

### CPO API (port 3000)

```
POST   /cpo/sessions/start          — start a charging session
PATCH  /cpo/sessions/:id/update     — update meter values (kWh, cost)
POST   /cpo/sessions/:id/complete   — complete session, triggers CDR
GET    /cpo/sessions                — list all sessions
GET    /cpo/sessions/:id            — get session by id
GET    /cpo/locations               — browse locations with EVSEs
GET    /cpo/tariffs                 — browse tariffs with pricing
GET    /event-store/events          — browse all domain events
GET    /event-store/events/:id      — browse events for a session
```

### Simulator API (port 3001)

```
POST   /simulate/start              — start EV charging simulation
GET    /simulate/active             — list active simulations
POST   /simulate/:transactionId/stop — stop simulation early
GET    /simulate/models             — list available EV models
```

## Tech Stack

- **NestJS 11** — monorepo, `@nestjs/cqrs`, `@nestjs/microservices`
- **PostgreSQL 16** — event store (`pg` driver) + locations/tariffs (TypeORM)
- **MongoDB 7** — read-side projections (Mongoose)
- **RabbitMQ 3.13** — async messaging between simulator and CPO
- **TypeScript 5.7** — strict, ES2023 target

## Quick Start

```bash
# start infrastructure
docker compose up -d

# terminal 1 — CPO API
npm install
npm run start:dev

# terminal 2 — RMQ consumer (write side)
npm run start:consumer:dev

# terminal 3 — OCPP simulator
npm run start:simulator:dev
```

### Manual flow (curl)

```bash
# start session
curl -s -X POST http://localhost:3000/cpo/sessions/start \
  -H "Content-Type: application/json" \
  -d '{
    "location_id": "LOC-NL-AMS-001",
    "evse_uid": "NL-TNM-EAMS001-1",
    "connector_id": "1",
    "auth_method": "WHITELIST",
    "token_uid": "NL-TNM-TOK-00001"
  }' | jq

# update meter values
curl -s -X PATCH http://localhost:3000/cpo/sessions/{session_id}/update \
  -H "Content-Type: application/json" \
  -d '{"kwh": 15.5, "total_cost": 5.43}' | jq

# complete session (triggers CDR via saga)
curl -s -X POST http://localhost:3000/cpo/sessions/{session_id}/complete | jq

# browse event stream
curl -s http://localhost:3000/event-store/events/{session_id} | jq
```

### Simulated flow (automated)

```bash
curl -s -X POST http://localhost:3001/simulate/start \
  -H "Content-Type: application/json" \
  -d '{
    "location_id": "LOC-NL-AMS-001",
    "evse_uid": "NL-TNM-EAMS001-1",
    "connector_id": "1",
    "token_uid": "NL-TNM-TOK-00001"
  }' | jq
```

The simulator generates a random vehicle, charges from current SoC to target SoC,
sends periodic meter updates via RMQ, and auto-completes when done.

## Testing

```bash
# unit tests
npm run test

# unit tests with coverage
npm run test:cov

# e2e tests (requires docker compose up -d)
npm run test:e2e
```

CI runs automatically on push/PR to `main` via GitHub Actions (`.github/workflows/ci.yml`):

- **quality** job: lint, unit tests with coverage, build
- **e2e** job: full stack tests with PostgreSQL, MongoDB, and RabbitMQ

## Next Steps

- **RMQ-based projections** — publish domain events to a RMQ topic exchange (`ocpi.domain.events`) instead of the in-process NestJS EventBus. Projection handlers become RMQ consumers with idempotency via event store sequence numbers. Adds resilience (events survive MongoDB downtime in the queue), extensibility (new projections subscribe without touching the write side), and true decoupling between write and read sides.
- **CDR persistence** — persist Charge Detail Records to PostgreSQL (currently log-only)
- **OCPI token validation** — validate token UIDs against an eMSP registry
- **Transactional outbox** — guarantee event delivery by writing to an outbox table in the same PostgreSQL transaction as the event store, then polling to RMQ

## Project Structure

```
apps/
  ocpi-cqrs/              — HTTP API (controllers, module wiring)
  ocpi-consumer/          — RMQ consumer (message → command bridge)
  ocpp-simulator/         — charging simulator (vehicle + metering logic)
libs/
  domain/                 — aggregates, events, enums, read models
  sessions/               — CQRS commands, queries, handlers, saga, projections
  event-store/            — PostgreSQL event store service
  locations/              — TypeORM entities + repository (locations, EVSEs, connectors)
  tariffs/                — TypeORM entities + repository (tariffs, pricing)
  cdr/                    — CDR command + handler
  rmq/                    — RabbitMQ contracts + transport module
  common/                 — OCPI response format, status codes
scripts/
  init-db.sql             — PostgreSQL schema + seed data (NL locations, tariffs)
postman/                  — API collections for manual testing
```
