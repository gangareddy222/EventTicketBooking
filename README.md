# 🎟️ EventTicket — Full-Stack Microservices Ticket Booking Platform

A production-style event ticket booking system built to demonstrate real-world backend architecture: microservices, distributed caching, distributed locking, event-driven messaging, and real-time updates — all wired together end-to-end with a React frontend.

Think BookMyShow/Ticketmaster, scoped down to focus on the hard engineering problems: **how do you stop two people from booking the same seat, and how do independent services coordinate a multi-step booking flow without calling each other directly?**

---

## Architecture

                               ┌─────────────────┐
                               │   React (Vite)  │
                               │  SignalR client │
                               └────────┬────────┘
                                        │
                               ┌────────▼────────┐
                               │   API Gateway   │  (YARP reverse proxy)
                               └─┬────┬────┬─────┘
                    ┌────────────┘    │    └────────────┐
             ┌──────▼──────┐   ┌──────▼──────┐   ┌───────▼──────┐
             │  Identity   │   │   Catalog   │   │   Booking    │◄──── SignalR Hub
             │  Service    │   │   Service   │   │   Service    │      (live seat updates)
             └──────┬──────┘   └──────┬──────┘   └──────┬───────┘
                    │                 │   ▲             │  │
                    │            Redis │   │HTTP    Redis│  │ publishes
                    │           (cache)│   └─────────────┘  │ BookingCreated
                    │                  │                    │
             ┌──────▼──────────────────▼──┐          ┌──────▼───────┐
             │        PostgreSQL           │          │  RabbitMQ    │
             │  (1 database per service)   │          │ (MassTransit)│
             └─────────────────────────────┘          └──────┬───────┘
                                                              │
                                        ┌─────────────────────┼─────────────────────┐
                                 ┌───────▼───────┐                          ┌────────▼───────┐
                                 │    Payment     │──publishes───────────▶ │   Notification  │
                                 │    Service     │  PaymentCompleted/     │     Service      │
                                 │                │  PaymentFailed         │  (mock email)    │
                                 └────────────────┘                        └──────────────────┘


**Booking flow:** Booking Service publishes `BookingCreated` → Payment Service consumes it, processes (simulated), publishes `PaymentCompleted`/`PaymentFailed` → Booking Service consumes that, confirms/cancels the booking, releases the Redis seat lock → publishes `BookingConfirmed` → Notification Service consumes it and logs a mock email. No service ever calls another directly for this flow — it's fully async, coordinated only through RabbitMQ.

---

## Services

| Service | Responsibility | Key tech |
|---|---|---|
| **Identity** | Registration, login, JWT issuing, role claims | ASP.NET Core, EF Core, BCrypt, JWT |
| **Catalog** | Events, venues, showtimes (CRUD) | EF Core, **Redis caching** (cache-aside, TTL, invalidation) |
| **Booking** | Seat locking, booking lifecycle, checkout | **Redis distributed locks**, EF Core, MassTransit (publish + consume), SignalR hub |
| **Payment** | Mock payment processing | MassTransit consumer, **idempotency guard**, DB unique constraint |
| **Notification** | Mock email on booking confirmation | MassTransit consumer |
| **API Gateway** | Single entry point, routes to all services | YARP |

## Core engineering concepts demonstrated

- **Distributed locking** — Redis `SETNX`-based seat locks prevent two users from booking the same seat under real concurrency. Locks auto-expire (TTL) if checkout is abandoned; released immediately on payment failure.
- **Caching strategy** — cache-aside pattern for event/showtime browsing, with TTL and explicit invalidation on writes (including invalidating derived cache keys, not just the obvious one).
- **Event-driven architecture** — services coordinate exclusively through RabbitMQ (via MassTransit), not direct HTTP calls, for the booking→payment→confirmation chain.
- **Idempotent consumers** — Payment Service tolerates duplicate message delivery (a real guarantee message brokers make) via an application-level check plus a DB-level unique constraint.
- **Inter-service HTTP calls** — Booking Service calls Catalog Service at request time to build a seat map matching the venue's real capacity, rather than duplicating/caching that data.
- **Role-based JWT auth across services** — every service independently validates the same JWT (no shared session), enforcing `[Authorize(Roles = "Admin")]` where appropriate.
- **Real-time updates** — SignalR broadcasts seat lock/release/booking events to everyone viewing the same showtime.
- **Containerization** — every service has its own multi-stage Dockerfile; the full stack (9 containers: 6 services + Postgres + Redis + RabbitMQ) runs via one `docker compose up`.

---

## Tech Stack

**Backend:** .NET 8, ASP.NET Core Web API, Entity Framework Core, PostgreSQL, Redis, RabbitMQ, MassTransit, YARP, SignalR, JWT

**Frontend:** React, TypeScript, Vite, Tailwind CSS, React Query, Zustand, React Router, Axios, SignalR client

---

## Running the project

### Prerequisites
- .NET 8 SDK
- Node.js 20+
- Docker Desktop

### Option A — Full containerized stack
```bash
docker compose up -d --build
```
This starts all 9 containers (Postgres, Redis, RabbitMQ, and all 6 .NET services). The Gateway is available at `http://localhost:5299`.

Then, in a separate terminal, run the frontend:
```bash
cd frontend
npm install
npm run dev
```
Visit `http://localhost:5173`.

### Option B — Local development (faster iteration)
Run infrastructure only via Docker:
```bash
docker compose up -d postgres redis rabbitmq
```
Then run each .NET service locally in its own terminal:
```bash
cd src/Services/Identity/Identity.Api && dotnet run
cd src/Services/Catalog/Catalog.Api && dotnet run
cd src/Services/Booking/Booking.Api && dotnet run
cd src/Services/Payment/Payment.Api && dotnet run
cd src/Services/Notification/Notification.Api && dotnet run
cd src/Gateway/ApiGateway && dotnet run
```

### First-time database setup
Each service needs its own database created once:
```bash
docker exec -it eventticket-postgres psql -U postgres -c "CREATE DATABASE catalog_db;"
docker exec -it eventticket-postgres psql -U postgres -c "CREATE DATABASE booking_db;"
docker exec -it eventticket-postgres psql -U postgres -c "CREATE DATABASE payment_db;"
docker exec -it eventticket-postgres psql -U postgres -c "CREATE DATABASE notification_db;"
```
Then run EF Core migrations for each service (`dotnet ef database update` from each service's directory).

---

## Demo flow

1. Register an account (choose "Admin" role) → log in
2. As Admin, go to `/admin` → create an Event (with a poster image URL), a Venue, and a Showtime
3. Log out, register a second "Customer" account (or just browse as Admin)
4. Browse events → pick a showtime → select seats on the live seat map
5. Open the same seat map in a second browser tab/incognito window — watch seats lock in real time via SignalR as you select them in the first tab
6. Proceed to checkout → "pay" with the pre-filled mock card → watch the booking flip from `Pending` to `Confirmed` within a few seconds as the async payment chain completes
7. Check the booking in "My Bookings"

---

## Known simplifications

Documented honestly, since these were deliberate scope decisions:

- SignalR connects directly to Booking Service rather than through the Gateway (YARP's WebSocket proxying needs extra config, skipped for time)
- Payment "processing" is simulated (90/10 success/fail) rather than a real payment gateway integration
- All services share one Postgres instance (separate databases, not separate DB servers) — sufficient for demonstrating the DB-per-service pattern without extra infra overhead
- No outbox pattern — a `SaveChanges()` + `Publish()` sequence isn't atomic; a production system would use the transactional outbox pattern to guarantee consistency between the DB write and the event publish