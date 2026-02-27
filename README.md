# OCPI CQRS — CPO-side OCPI 2.2.1 Demo

A **NestJS monorepo** implementing the CPO (Charge Point Operator) side of the
[OCPI 2.2.1](https://github.com/ocpi/ocpi/releases/tag/2.2.1) protocol using
**CQRS**, **Event Sourcing**, and **Domain-Driven Design**.

## Architecture

```
apps/
  ocpi-cqrs/           — Main CPO application (sessions, CDR)
libs/
  common/              — OCPI response format, status codes, version
  domain/              — Enums, aggregate, events, read-model, value objects
  event-store/         — PostgreSQL event store (plain pg driver)
  locations/           — Locations, EVSEs, connectors, tariffs, mock data
```

### Key patterns

| Pattern | Implementation |
|---|---|
| CQRS | `@nestjs/cqrs` — commands, queries, sagas |
| Event Sourcing | Append-only `events` table in PostgreSQL |
| DDD | Aggregates, value objects, domain events |
| Optimistic Concurrency | `UNIQUE(aggregate_id, version)` DB constraint |

---

## Separated Connection Pools: Event Store (pg) vs TypeORM

This project intentionally uses **two independent database strategies** that
share the same PostgreSQL instance but maintain **separate connection pools**.

### Why not one shared pool?

| Concern | Event Store (pg) | Read Models / Locations (TypeORM) |
|---|---|---|
| **Access pattern** | Append-only INSERT + sequential SELECT | Full CRUD with relations, joins |
| **Schema complexity** | Single flat table | Normalized entities with foreign keys |
| **ORM overhead** | Unnecessary — only 2 SQL queries ever needed | Valuable — entity mapping, migrations, relations |
| **Connection behaviour** | Fast, sub-millisecond queries | Potentially longer transactions (joins, eager loading) |
| **Tuning** | Optimise for high-throughput small writes | Optimise for read-heavy query patterns |

### How it works in practice

```
┌─────────────────────────────────────────────────┐
│                  NestJS App                      │
│                                                  │
│  ┌──────────────────┐   ┌─────────────────────┐ │
│  │ EventStoreModule │   │   TypeOrmModule      │ │
│  │                  │   │                      │ │
│  │  PG_POOL (pg)    │   │  DataSource (TypeORM)│ │
│  │  max: 10 conns   │   │  max: 10 conns       │ │
│  │  plain SQL only  │   │  entities, repos     │ │
│  └────────┬─────────┘   └──────────┬──────────┘ │
│           │                        │             │
└───────────┼────────────────────────┼─────────────┘
            │                        │
            ▼                        ▼
     ┌──────────────────────────────────────┐
     │         PostgreSQL 16                │
     │                                      │
     │  events table    locations, tariffs  │
     │  (append-only)   (CRUD + relations)  │
     └──────────────────────────────────────┘
```

### Benefits of separation

1. **Isolation** — a surge in event writes cannot starve location queries
   (and vice versa). Each pool has its own `max` connections.

2. **Independent tuning** — the event store pool can be kept small and fast
   (`max: 10`, no idle minimum), while TypeORM's pool can be sized for
   read-heavy workloads with connection warming.

3. **No ORM overhead on the hot path** — event sourcing runs raw SQL via the
   `pg` driver. No entity hydration, no change tracking, no query builder.
   Just `INSERT` and `SELECT ... ORDER BY version`.

4. **Encapsulation** — the raw `Pool` is private to `EventStoreModule`.
   Other modules only see `EventStoreService`. Nobody can run arbitrary SQL
   against the event stream.

5. **Lifecycle ownership** — each module creates and destroys its own pool.
   `EventStoreService.onModuleDestroy()` closes the pg pool;
   `TypeOrmModule` manages its `DataSource` independently.

6. **Testability** — mock `PG_POOL` with a fake in tests without affecting
   TypeORM, and vice versa.

### Pool behaviour (pg driver)

The `pg` Pool creates connections **lazily** (not eagerly):

```
App starts       → Pool created, 0 connections open
1st query        → Opens connection #1, uses it, returns to idle pool
No traffic 10s   → Idle connections auto-close (idleTimeoutMillis)
Burst of 10      → Opens up to max:10 connections
11th concurrent  → Waits in queue until one finishes
App shuts down   → onModuleDestroy() calls pool.end()
```

Both pools are **NestJS singletons** — created once at startup, reused across
all requests, destroyed on shutdown.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL
docker compose up -d

# 3. Run the app
npm run start:dev

# 4. Test the flow
# Start session → Update → Complete → CDR
curl -X POST http://localhost:3000/cpo/sessions/start \
  -H "Content-Type: application/json" \
  -d '{"location_id":"LOC-NL-AMS-001","evse_uid":"NL-TNM-EAMS001-1","connector_id":"1","auth_method":"WHITELIST","token_uid":"NL-TNM-TOK-00001"}'
```

## Project Setup

```bash
npm install
```

## Run

```bash
# development
npm run start:dev

# production
npm run start:prod
```

## Tech Stack

- **NestJS 11** — monorepo mode with webpack
- **@nestjs/cqrs** — command/query/event bus
- **PostgreSQL 16** — event store (pg driver) + future read models (TypeORM)
- **Docker Compose** — local PostgreSQL
- **TypeScript** — nodenext module resolution, ES2023 target
