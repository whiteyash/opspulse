# 🚀 OpsPulse — Enterprise AI-Driven SRE & Incident Management Platform

OpsPulse is an enterprise-grade Site Reliability Engineering (SRE) and Incident Management platform. It combines real-time error ingestion, role-based triage workflows, automated GitHub Actions CI/CD webhook handling, a Java Spring Boot SLA engine, and Google Gemini 2.0 Flash AI with RAG context retrieval to automatically diagnose root causes and generate step-by-step code fixes for application crashes.

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3-brightgreen)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## 📌 Executive Summary

- **Error Capture & Ingestion** — Applications send crash reports and stack traces via native SDKs (`@opspulse/sdk` for JS/TS/React or `opspulse-java-sdk` for Java/Spring Boot) or via the standard REST API (`POST /api/ingest`).
- **RAG-Enhanced AI Diagnostics** — Google Gemini AI retrieves past resolved incidents from the Prisma DB for Retrieval-Augmented Generation, assigns severity/risk ratings, generates root cause analysis, recommends step-by-step code fixes, and computes a confidence score.
- **Role-Based Operations Portals (RBAC)**
  - 🛡️ **Admin** (`/dashboard/admin`) — Organization management, project API key generation, team management, audit logs.
  - 📊 **Manager** (`/dashboard/manager`) — Incident overview, SLA monitoring, developer task routing.
  - 💻 **Developer** (`/dashboard/developer`) — Incident triage queue (`OPEN → ASSIGNED → IN_PROGRESS → RESOLVED`), error trace inspection, AI fix application.
- **Reliability & Security Infrastructure**
  - Concurrency-limited AI processing queue with exponential backoff and a Dead-Letter Queue (DLQ) for resilience.
  - Rate limiting and brute-force lockout (HTTP 429) on ingestion and authentication endpoints.
  - Spring Boot Actuator monitoring — network-restricted `/actuator/health` and authenticated `/actuator/prometheus` metrics.
  - GitHub PR remediation (`POST /api/issues/[id]/create-pr`) restricted to Admin/Manager roles, with mandatory human review (`autoMerge: false`) and full audit logging.

---

## 🏗️ Monorepo Architecture

```
OpsPulse/
├── incident-management-system/    # Next.js 16 App Router & Core Web Platform
│   ├── src/app/                    # Role-based dashboards, auth, and REST endpoints (/api/ingest)
│   ├── src/components/             # React + Tailwind UI (StatCards, Sidebars, Modals, Issue Drawers)
│   ├── src/lib/                    # Gemini AI engine with RAG, DLQ queue, rate limiters, audit logger
│   ├── prisma/                     # Schema & migrations (@opspulse/prisma-client)
│   ├── tests/                      # Unit & integration test suites (Vitest)
│   └── scripts/                    # Embedded PostgreSQL server, seed scripts & rate-limit verifiers
│
├── opspulse-backend/               # Java 21 Spring Boot 3 Engine & REST Controllers
│   ├── src/main/java/com/opspulse/ # Controllers, JPA entities, SLA engine, JwtTokenProvider
│   └── src/main/resources/         # application.yml, application-prod.yml, Actuator config
│
├── opspulse-java-sdk/              # Spring Boot Auto-Configuration SDK Starter
│   └── src/main/java/com/opspulse/ # OpsPulseClient, OpsPulseAutoConfiguration, ExceptionHandler
│
└── sdk/                            # @opspulse/sdk Client Telemetry Library
    ├── index.ts                    # Auto-capture, global error handlers, offline queueing
    └── react.tsx                   # React Error Boundary wrapper components
```

---

## ⚡ Quick Start

### 1. Web Application & Database

```bash
cd incident-management-system
npm install

# Start local PostgreSQL
node scripts/start-pg.js

# Sync database schema & seed initial accounts
npx prisma db push
npx tsx scripts/seed-db.ts

# Start dev server
npm run dev
```

App runs at **http://localhost:3000**.

### 2. Spring Boot Java Backend & Monitoring

```bash
cd opspulse-backend
JWT_SECRET="your_secure_32byte_jwt_secret" ./mvnw spring-boot:run -Dspring.profiles.active=prod
```

- Health check: `GET http://localhost:8080/actuator/health`
- Prometheus metrics: `GET http://localhost:8080/actuator/prometheus` (requires Admin bearer token)
- Swagger / OpenAPI docs: `GET http://localhost:8080/swagger-ui.html`

> ⚠️ `JWT_SECRET` is a required environment variable under the `prod` profile — the application fails to start without it.

### 3. Client SDK Integration (`@opspulse/sdk`)

```typescript
import { OpsPulse, IssueSeverity } from '@opspulse/sdk';

OpsPulse.init({
  apiKey: 'your_api_key',
  baseUrl: 'http://localhost:3000/api/ingest',
});

try {
  processTransaction();
} catch (error) {
  OpsPulse.captureException(error, {
    severity: IssueSeverity.HIGH,
    tags: { component: 'checkout-service' },
  });
}
```

### 4. Java SDK Integration (`opspulse-java-sdk`)

Add the starter to your Spring Boot application, then configure:

```yaml
opspulse:
  sdk:
    api-key: your_api_key
    base-url: http://localhost:3000/api/ingest
    enabled: true
```

Unhandled exceptions across any `@ControllerAdvice`-wrapped endpoint are automatically captured and reported.

---

## 🧪 Testing & Verification

```bash
cd incident-management-system
npm test
```

Covers:
- Ingest API payload validation & API key checks
- Authentication & brute-force lockout thresholds (HTTP 429)
- RAG AI diagnostic pipeline & confidence score calculation

```bash
cd opspulse-backend
./mvnw test
```

Covers Spring Boot SLA calculation rules (JUnit 5).

---

## 🌐 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/ingest` | Ingest error stack traces from SDKs or external services (rate-limited) |
| `GET` | `/api/issues` | Retrieve filtered incidents by status, severity, or assignment |
| `POST` | `/api/auth/login` | Authenticate users and receive a JWT session cookie (brute-force protected) |
| `POST` | `/api/issues/[id]/create-pr` | Generate a remediation PR for an issue — Admin/Manager only, human review required |
| `GET` | `/actuator/health` | Backend health check |
| `GET` | `/actuator/prometheus` | Prometheus-format metrics (authenticated) |
| `GET` | `http://localhost:8080/swagger-ui.html` | Interactive Spring Boot OpenAPI documentation |

---

## 🔒 Security Notes

- JWT signing secret is required via environment variable in production — no hardcoded fallback outside the `dev` profile.
- Rate limiting enforced on ingestion and login endpoints (HTTP 429 on threshold breach).
- `/actuator/prometheus` requires authentication; only `/actuator/health` is exposed for basic liveness checks.
- PR remediation endpoint enforces RBAC (Admin/Manager only), disables auto-merge, and writes a structured audit log entry for every PR created.
- CI/CD secrets (`JWT_SECRET`, `GEMINI_API_KEY`, registry tokens) are sourced from GitHub Actions encrypted secrets — never committed to the repository.

---

## 🛠️ Tech Stack

- **Frontend/Full-stack:** Next.js 16 (App Router), React, Tailwind CSS, Prisma
- **Backend:** Java 21, Spring Boot 3, Spring Security, Spring Boot Actuator
- **AI:** Google Gemini 2.0 Flash (RAG-enhanced diagnostics)
- **Data:** PostgreSQL, Redis
- **CI/CD:** GitHub Actions, Docker, GHCR
- **Observability:** Prometheus, Micrometer

---

## 📄 License

Licensed under the [MIT License](./LICENSE).
