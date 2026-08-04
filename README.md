# EventFlow App

EventFlow App is a NestJS monorepo for an event ticketing platform. It is built as a small microservice system with an HTTP API Gateway, dedicated domain services, shared libraries, PostgreSQL persistence through Drizzle ORM, Kafka event publishing, Redis-backed rate limiting, and Mailhog-backed email testing.

## Contents

- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Applications](#applications)
- [Shared Libraries](#shared-libraries)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Quick Start](#quick-start)
- [Database and Migrations](#database-and-migrations)
- [Running Services Locally](#running-services-locally)
- [API Reference](#api-reference)
- [Response Format](#response-format)
- [Authentication and Authorization](#authentication-and-authorization)
- [Validation, Throttling, and CORS](#validation-throttling-and-cors)
- [Kafka Events](#kafka-events)
- [Project Structure](#project-structure)
- [Scripts](#scripts)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## Architecture

The API Gateway is the public entry point. It validates incoming requests, applies rate limits, authenticates JWT-protected routes, forwards requests to the backing services, and normalizes success/error responses.

```text
Client
  |
  v
API Gateway :3000
  |-- Auth HTTP client --------> Auth Service :3001 ----> PostgreSQL
  |-- Events HTTP client ------> Events Service :3003 --> PostgreSQL
  |-- Tickets HTTP client -----> Tickets Service :3004 -> PostgreSQL
  |
  |-- Redis-backed throttling
  |
Kafka <-------------------------------------------------- service events
  |
  v
Notification Service :3006 ----> Mailhog SMTP :1025
```

Core request flow:

1. The client calls the API Gateway on `http://localhost:3000`.
2. The gateway validates input DTOs and authenticates protected routes.
3. The gateway calls the correct service over HTTP.
4. Domain services read/write PostgreSQL through Drizzle ORM.
5. Domain services publish Kafka events for async workflows.
6. The notification service consumes selected Kafka events and sends email through SMTP.

## Tech Stack

| Area | Technology |
| --- | --- |
| Runtime | Node.js 20 |
| Framework | NestJS 11 |
| Language | TypeScript |
| HTTP client | `@nestjs/axios`, Axios, RxJS |
| Database | PostgreSQL 16 |
| ORM/migrations | Drizzle ORM, Drizzle Kit |
| Messaging | Kafka, KafkaJS, `@nestjs/microservices` |
| Auth | JWT, Passport JWT, bcrypt |
| Rate limiting | `@nestjs/throttler`, Redis, ioredis |
| Email | Nodemailer, Mailhog for local testing |
| Testing | Jest, Supertest |
| Containerization | Docker, Docker Compose |

## Applications

| App | Port | Purpose |
| --- | ---: | --- |
| `api-gateway` | `3000` | Public API facade, validation, auth guard, throttling, response wrapping |
| `auth-service` | `3001` | Registration, login, profile lookup, JWT issuing |
| `events-service` | `3003` | Event creation, publishing, cancellation, organizer event management |
| `tickets-service` | `3004` | Ticket purchase, lookup, cancellation, check-in |
| `notification-service` | `3006` | Kafka consumer for email notifications |

Reserved constants also exist for `users-services` on `3002` and `payments-services` on `3005`, but there are no corresponding applications in the current source tree.

## Shared Libraries

| Library | Path | Purpose |
| --- | --- | --- |
| `@app/common` | `libs/common` | DTOs, response interfaces, health module, constants, transform interceptor, exception filters |
| `@app/database` | `libs/database` | Global database module, Drizzle service, schema definitions |
| `@app/kafka` | `libs/kafka` | Kafka constants, dynamic Kafka client module, topic names |

## Prerequisites

- Node.js 20 or newer
- npm
- Docker and Docker Compose
- PostgreSQL, Kafka, Redis, and SMTP are easiest to run through `docker-compose.yaml`

Install dependencies:

```bash
npm install
```

## Environment Variables

For local development, create a `.env` file at the project root or export the variables in your shell.

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=postgresql://eventflowapp:eventflow_password@localhost:5432/eventflowapp?schema=public
JWT_SECRET=change_this_secret

KAFKA_BROKER=localhost:9093

AUTH_SERVICE_URL=http://localhost:3001
EVENTS_SERVICE_URL=http://localhost:3003/events
TICKETS_SERVICE_URL=http://localhost:3004/tickets

REDIS_HOST=localhost
REDIS_PORT=6379

SMTP_HOST=localhost
SMTP_PORT=1025
```

| Variable | Used by | Default in code | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | all apps | `development` in health response | Runtime environment |
| `PORT` | API Gateway, Docker service env | service constants in most apps | HTTP port override where supported |
| `DATABASE_URL` | auth, events, tickets | local EventFlow Postgres URL | PostgreSQL connection string |
| `JWT_SECRET` | gateway, auth service | `secret` | JWT signing and verification secret |
| `KAFKA_BROKER` | auth, events, tickets, notifications | `localhost:9093` | Kafka broker address |
| `AUTH_SERVICE_URL` | API Gateway | `http://localhost:3001` | Auth service base URL |
| `EVENTS_SERVICE_URL` | API Gateway | `http://localhost:3003/events` | Events service route base |
| `TICKETS_SERVICE_URL` | API Gateway | `http://localhost:3004/tickets` | Tickets service route base |
| `REDIS_HOST` | API Gateway | `redis` | Redis host for throttling |
| `REDIS_PORT` | API Gateway | `6379` | Redis port for throttling |
| `SMTP_HOST` | notification service | `localhost` | SMTP host for outgoing email |
| `SMTP_PORT` | notification service | `1025` | SMTP port for outgoing email |
| `SERVICE_NAME` | health module | `unknown-service` | Service name shown by `/health` |

When running the API Gateway locally outside Docker, set `REDIS_HOST=localhost`. The code default is `redis`, which is correct inside Docker Compose but usually not resolvable from the host machine.

## Quick Start

### Option 1: Run Infrastructure in Docker and Apps Locally

Start the backing services:

```bash
docker compose up -d postgres zookeeper kafka redis mailhog kafka-ui
```

Apply database migrations:

```bash
npx drizzle-kit migrate
```

Start each Nest app in a separate terminal:

```bash
npx nest start auth-service --watch
npx nest start events-service --watch
npx nest start tickets-service --watch
npx nest start notification-service --watch
npx nest start api-gateway --watch
```

Open:

- API Gateway: `http://localhost:3000`
- Kafka UI: `http://localhost:8080`
- Mailhog UI: `http://localhost:8025`

### Option 2: Run the Whole Stack with Docker Compose

Build and start everything:

```bash
docker compose up --build
```

If the database volume is fresh, run migrations from the host after Postgres is healthy:

```bash
npx drizzle-kit migrate
```

Then call the API Gateway on `http://localhost:3000`.

Stop containers:

```bash
docker compose down
```

To remove persisted local data as well:

```bash
docker compose down -v
```

## Database and Migrations

Database schema lives in `libs/database/src/schema`.

Tables:

| Table | Purpose |
| --- | --- |
| `users` | User account data, hashed password, role, timestamps |
| `events` | Event details, capacity, price, status, organizer |
| `tickets` | Ticket ownership, quantity, total price, code, check-in state |

Enums:

| Enum | Values |
| --- | --- |
| `role` | `USER`, `ORGANIZER`, `ADMIN` |
| `event_status` | `DRAFT`, `PUBLISHED`, `CANCELLED` |
| `ticket_status` | `PENDING`, `CONFIRMED`, `CHECKED_IN`, `CANCELLED` |

Drizzle config is in `drizzle.config.ts`, and migrations are written to `drizzle/migrations`.

Generate a migration after schema changes:

```bash
npx drizzle-kit generate
```

Apply migrations:

```bash
npx drizzle-kit migrate
```

For quick local schema sync during development:

```bash
npx drizzle-kit push
```

## Running Services Locally

The Nest CLI monorepo projects are defined in `nest-cli.json`.

```bash
npx nest start api-gateway --watch
npx nest start auth-service --watch
npx nest start events-service --watch
npx nest start tickets-service --watch
npx nest start notification-service --watch
```

Build a specific project:

```bash
npx nest build api-gateway
npx nest build auth-service
npx nest build events-service
npx nest build tickets-service
npx nest build notification-service
```

Run the compiled API Gateway:

```bash
npm run start:prod
```

The Dockerfile accepts a `SERVICE` build argument and runs `dist/apps/${SERVICE}/main.js`.

## API Reference

Public API base URL:

```text
http://localhost:3000
```

Protected routes require:

```http
Authorization: Bearer <access_token>
```

### Health

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | No | API Gateway status string |
| `GET` | `/health` | No | Structured service health response |

### Auth

| Method | Route | Auth | Body | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/register` | No | `RegisterDto` | Create a user |
| `POST` | `/auth/login` | No | `LoginDto` | Authenticate and receive a JWT |
| `GET` | `/auth/profile` | Yes | none | Fetch current user profile |

`RegisterDto`:

```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "Ada Lovelace"
}
```

Validation:

- `email` must be a valid email
- `password` must be a string with at least 6 characters
- `name` must be a string with at least 2 characters

`LoginDto`:

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

Example login response data:

```json
{
  "access_token": "<jwt>",
  "user": {
    "id": "<uuid>",
    "email": "user@example.com",
    "name": "Ada Lovelace",
    "role": "USER"
  }
}
```

### Events

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/events` | No | List published events |
| `GET` | `/events/:id` | No | Get one event by UUID |
| `GET` | `/events/my-events` | Yes | List events created by the authenticated user |
| `POST` | `/events` | Yes | Create an event |
| `PUT` | `/events/:id` | Yes | Update an event owned by the user, or by an admin |
| `POST` | `/events/:id/publish` | Yes | Publish an event owned by the user, or by an admin |
| `POST` | `/events/:id/cancel` | Yes | Cancel an event owned by the user, or by an admin |

`CreateEventDto`:

```json
{
  "title": "NestJS Workshop",
  "description": "A hands-on backend workshop.",
  "date": "2026-09-15T10:00:00.000Z",
  "location": "Dhaka",
  "capacity": 100,
  "price": 2500
}
```

Validation:

- `title` is required, max length 255
- `description` is optional
- `date` must be a valid date string
- `location` is required, max length 255
- `capacity` must be an integer greater than or equal to 1
- `price` is optional and must be an integer greater than or equal to 0

`UpdateEventDto` supports the same fields as `CreateEventDto`, but all fields are optional.

Business rules:

- New events start as `DRAFT`.
- `GET /events` returns only `PUBLISHED` events.
- The authenticated creator is stored as `organizerId`.
- Updates, publishing, and cancellation require the organizer or an admin role.

### Tickets

All ticket routes are protected by the JWT auth guard.

| Method | Route | Auth | Body | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/tickets/purchase` | Yes | `PurchaseTicketDto` | Purchase tickets for a published event |
| `GET` | `/tickets/my-tickets` | Yes | none | List tickets owned by the authenticated user |
| `GET` | `/tickets/:id` | Yes | none | Get one owned ticket by UUID |
| `POST` | `/tickets/:id/cancel` | Yes | none | Cancel an owned ticket |
| `POST` | `/tickets/check-in` | Yes | `CheckInTicketDto` | Check in a ticket by ticket code |
| `GET` | `/tickets/event/:eventId` | Yes | none | List tickets for an event owned by the authenticated organizer |

`PurchaseTicketDto`:

```json
{
  "eventId": "<event_uuid>",
  "quantity": 2
}
```

Validation:

- `eventId` must be a UUID v4
- `quantity` must be an integer from 1 to 10

`CheckInTicketDto`:

```json
{
  "ticketCode": "A1B2C3D4E5F6"
}
```

Business rules:

- Tickets can only be purchased for `PUBLISHED` events.
- Quantity cannot exceed the remaining event capacity.
- Purchased tickets are saved as `CONFIRMED`.
- Ticket codes are generated as 12-character uppercase hex strings.
- Users can only view or cancel their own tickets.
- Cancelled and checked-in tickets cannot be cancelled again.
- Only the event organizer can check in tickets or list event tickets.

## Response Format

The API Gateway registers `TransformInterceptor`, `HttpExceptionFilter`, and `AllExceptionsFilter` globally.

Successful gateway responses are wrapped like this:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "2026-08-04T00:00:00.000Z",
    "path": "/events",
    "method": "GET"
  }
}
```

HTTP errors are normalized like this:

```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Validation failed",
    "details": ["quantity must not be greater than 10"],
    "timestamp": "2026-08-04T00:00:00.000Z",
    "path": "/tickets/purchase"
  }
}
```

Known error codes include:

| Status | Code |
| ---: | --- |
| `400` | `BAD_REQUEST` |
| `401` | `UNAUTHORIZED` |
| `403` | `FORBIDDEN` |
| `404` | `NOT_FOUND` |
| `409` | `CONFLICT` |
| `422` | `VALIDATION_ERROR` |
| `429` | `TOO_MANY_REQUESTS` |
| `500` | `INTERNAL_SERVER_ERROR` |

Unexpected non-HTTP errors are returned as `500 INTERNAL_SERVER_ERROR`. In production, the message is hidden as `Internal server error`.

Important distinction: the custom response and error wrappers are registered in the API Gateway. Direct calls to the inner services use their local Nest configuration and may return Nest's default response shape.

## Authentication and Authorization

Registration hashes passwords with bcrypt before saving users.

Login signs a JWT with:

```json
{
  "sub": "<user_id>",
  "email": "user@example.com"
}
```

The API Gateway uses Passport JWT to validate `Authorization: Bearer <token>` and exposes the authenticated user as:

```ts
{
  userId: payload.sub,
  email: payload.email
}
```

Event mutation routes pass the authenticated `userId` to the events service. The gateway currently falls back to `USER` when no role exists on the request user object.

## Validation, Throttling, and CORS

The API Gateway uses a global `ValidationPipe` with:

```ts
{
  whitelist: true,
  transform: true,
  forbidNonWhitelisted: true
}
```

That means:

- DTO decorators define accepted input
- values are transformed where possible
- unexpected body fields are rejected

Rate limiting uses `@nestjs/throttler` with Redis storage:

| Scope | Limit |
| --- | --- |
| Default gateway limit | 10 requests per 60 seconds |
| `POST /auth/register` | 3 requests per 60 seconds |
| `POST /auth/login` | 5 requests per 60 seconds |
| `GET /auth/profile` | throttling skipped |

CORS is enabled for:

- `http://localhost:4000`
- `https://mytrusteddomain.com`

Allowed methods:

```text
GET, HEAD, PUT, PATCH, POST, DELETE, OPTIONS
```

Allowed headers:

```text
Content-Type, Authorization
```

## Kafka Events

Kafka broker defaults to `localhost:9093` locally and `kafka:29092` inside Docker Compose.

Defined topics:

| Topic | Producer/Consumer |
| --- | --- |
| `user.registered` | Produced by auth service, consumed by notification service |
| `user.login` | Produced by auth service |
| `user.password-reset-requested` | Defined for future auth workflows |
| `event.created` | Produced by events service |
| `event.updated` | Produced by events service |
| `event.canceled` | Produced by events service |
| `ticket.purchased` | Produced by tickets service, consumed by notification service |
| `ticket.canceled` | Produced by tickets service, consumed by notification service |
| `ticket.checked-in` | Produced by tickets service |
| `payment.completed` | Defined for future payment workflows |
| `payment.failed` | Defined for future payment workflows |
| `payment.refunded` | Defined for future payment workflows |
| `notification.send-email` | Defined for future notification workflows |
| `notification.send-push` | Defined for future notification workflows |

Kafka consumer groups:

| Service | Group |
| --- | --- |
| Auth service Kafka client | `auth-service-group` |
| Events service Kafka client | `events-service-group` |
| Tickets service Kafka client | `tickets-service-group` |
| Notification consumer | `notifications-consumer-group` |

## Project Structure

```text
.
|-- apps
|   |-- api-gateway
|   |   |-- src
|   |   |   |-- auth
|   |   |   |-- events
|   |   |   |-- ticket
|   |   |   |-- app.module.ts
|   |   |   |-- jwt.startegy.ts
|   |   |   |-- main.ts
|   |   |   `-- throttler-storage-redis.ts
|   |-- auth-service
|   |-- events-service
|   |-- tickets-service
|   `-- notification-service
|-- libs
|   |-- common
|   |   |-- src
|   |   |   |-- dto
|   |   |   |-- filters
|   |   |   |-- health
|   |   |   |-- interceptors
|   |   |   `-- interfaces
|   |-- database
|   |   `-- src
|   |       |-- schema
|   |       |-- database.module.ts
|   |       `-- database.service.ts
|   `-- kafka
|       `-- src
|           |-- constants
|           |-- kafka.module.ts
|           `-- kafka.service.ts
|-- drizzle
|   `-- migrations
|-- docker-compose.yaml
|-- Dockerfile
|-- nest-cli.json
|-- package.json
`-- tsconfig.json
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run build` | Build the default Nest project |
| `npm run start` | Start the default Nest project |
| `npm run start:dev` | Start the default Nest project in watch mode |
| `npm run start:debug` | Start the default Nest project with debug enabled |
| `npm run start:prod` | Run compiled API Gateway from `dist` |
| `npm run format` | Format TypeScript files in `apps` and `libs` |
| `npm run lint` | Run ESLint with auto-fix |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:cov` | Run tests with coverage |
| `npm run test:debug` | Run Jest with Node inspector |
| `npm run test:e2e` | Run API Gateway e2e tests |

For monorepo-specific operations, prefer the Nest CLI:

```bash
npx nest start <project> --watch
npx nest build <project>
```

Example:

```bash
npx nest start events-service --watch
npx nest build tickets-service
```

## Testing

Run all Jest tests:

```bash
npm run test
```

Run e2e tests for the API Gateway:

```bash
npm run test:e2e
```

Run coverage:

```bash
npm run test:cov
```

## Example Requests

Register:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123","name":"Ada Lovelace"}'
```

Login:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

Create an event:

```bash
curl -X POST http://localhost:3000/events \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"NestJS Workshop","description":"A hands-on backend workshop.","date":"2026-09-15T10:00:00.000Z","location":"Dhaka","capacity":100,"price":2500}'
```

Publish an event:

```bash
curl -X POST http://localhost:3000/events/<event_id>/publish \
  -H "Authorization: Bearer <access_token>"
```

Purchase tickets:

```bash
curl -X POST http://localhost:3000/tickets/purchase \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"eventId":"<event_uuid>","quantity":2}'
```

Check in a ticket:

```bash
curl -X POST http://localhost:3000/tickets/check-in \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"ticketCode":"A1B2C3D4E5F6"}'
```

## Docker Services

| Compose service | Host port | Description |
| --- | ---: | --- |
| `api-gateway` | `3000` | Public API |
| `auth-service` | `3001` | Auth domain service |
| `events-service` | `3003` | Events domain service |
| `tickets-service` | `3004` | Tickets domain service |
| `notifications-service` | `3006` | Notification HTTP app and Kafka consumer |
| `postgres` | `5432` | PostgreSQL database |
| `zookeeper` | `2181` | Kafka dependency |
| `kafka` | `9093` | Kafka broker exposed to host |
| `kafka-ui` | `8080` | Kafka browser UI |
| `redis` | `6379` | Throttling store |
| `mailhog` | `1025`, `8025` | SMTP server and email UI |

Inside Docker, app containers use Kafka at `kafka:29092`, Postgres at `postgres:5432`, Redis at `redis:6379`, and Mailhog SMTP at `mailhog:1025`.

## Troubleshooting

### Redis connection errors when running locally

Set:

```env
REDIS_HOST=localhost
REDIS_PORT=6379
```

Then make sure Redis is running:

```bash
docker compose up -d redis
```

### Kafka connection errors

For host-based local development, use:

```env
KAFKA_BROKER=localhost:9093
```

For Docker Compose services, use:

```env
KAFKA_BROKER=kafka:29092
```

### Database table does not exist

Start Postgres and apply migrations:

```bash
docker compose up -d postgres
npx drizzle-kit migrate
```

### Emails are not appearing

Start Mailhog:

```bash
docker compose up -d mailhog
```

Then open:

```text
http://localhost:8025
```

### Gateway returns service unavailable

The API Gateway converts downstream connection failures into a `503` response with the message `Something went wrong`. Make sure the target services are running on ports `3001`, `3003`, and `3004`, or set the gateway service URL variables to the correct addresses.

## Development Notes

- The public API should go through the API Gateway.
- Direct calls to domain services are mainly useful for debugging service-to-service behavior.
- The API Gateway applies global success wrapping and custom exception filters.
- The inner HTTP services currently apply validation pipes but do not register the same global response interceptor or exception filters.
- Notification emails are currently local-development friendly and are sent through Mailhog by default.
- Keep shared DTOs, interfaces, constants, database schema, and Kafka topics in the libraries under `libs`.

## License

This project is private and currently marked as `UNLICENSED` in `package.json`.
