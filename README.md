# 🚀 OpsPulse — Enterprise AI-Driven SRE & Incident Management Platform

OpsPulse is an enterprise-grade Site Reliability Engineering (SRE) and Incident Management platform. It combines real-time error ingestion, role-based triage workflows, automated GitHub Actions CI/CD webhook handling, Java Spring Boot SLA engines, and **Google Gemini 2.0 Flash AI with RAG Context Retrieval** to automatically diagnose root causes and generate step-by-step code fixes for application crashes.

---

## 📌 Executive Summary

Anyone reading this file can instantly understand how **OpsPulse** operates:

1. **Error Capture & Ingestion**: Applications send crash reports and stack traces via native SDKs (`@opspulse/sdk` for JS/TS/React or `opspulse-java-sdk` for Java/Spring Boot starter) or via standard REST API (`POST /api/ingest`).
2. **RAG-Enhanced AI Diagnostics**: Google Gemini AI retrieves past resolved incidents from Prisma DB for Retrieval-Augmented Generation (RAG), assigns severity/risk ratings, generates root cause analysis, recommends step-by-step code fixes, and computes confidence scores.
3. **Role-Based Operations Portals (RBAC)**:
   - **Admin (`/dashboard/admin`)**: Organization management, project API key generation, team management, and audit logs.
   - **Manager (`/dashboard/manager`)**: Incident overview, SLA monitoring, and developer task routing.
   - **Developer (`/dashboard/developer`)**: Incident triage queue (`OPEN` ➔ `ASSIGNED` ➔ `IN_PROGRESS` ➔ `RESOLVED`), error trace inspection, and AI fix application.
4. **Reliability & Security Infrastructure**:
   - **Concurrently-Limited AI Queue with DLQ**: Exponential backoff and Dead-Letter Queue (DLQ) tracking for AI processing resilience.
   - **Rate Limiting & Brute-Force Lockout**: HTTP 429 enforcement on ingest and authentication endpoints.
   - **Spring Boot Actuator Monitoring**: Network-restricted `/actuator/health` (returns `UP` with PostgreSQL) and authenticated `/actuator/prometheus` metrics.
   - **GitHub PR Remediation**: `POST /api/issues/[id]/create-pr` restricted to Admin/Manager roles with mandatory human review enforcement (`autoMerge: false`) and audit logging.

---

## 🔑 Pre-Seeded Test Credentials

To test the live platform, log in at **[http://localhost:3000/auth/login](http://localhost:3000/auth/login)**:

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| 🛡️ **Admin** | `admin@opspulse.io` | `Password123!` | Full Organization, System Settings, PR Creation & API Keys |
| 📊 **Manager** | `manager@opspulse.io` | `Password123!` | Project Overview, Developer Routing, PR Creation & SLA Deadlines |
| 💻 **Developer** | `dev@opspulse.io` | `Password123!` | Personal Incident Triage Queue & AI Code Fixes |

---

## 🏗️ Monorepo Architecture

```text
OpsPulse/
├── incident-management-system/    # Next.js 16 App Router & Core Web Platform
│   ├── src/app/                    # Role-based dashboards, auth, and REST endpoints (/api/ingest)
│   ├── src/components/             # React Tailwind UI (StatCards, Sidebars, Modals, Issue Drawers)
│   ├── src/lib/                    # Gemini AI engine with RAG, DLQ queue, rate limiters, audit logger
│   ├── prisma/                     # Schema & migrations (@opspulse/prisma-client)
│   ├── tests/                      # Unit & integration test suites (Vitest)
│   └── scripts/                    # Embedded PostgreSQL server, seed scripts & rate-limit verifiers
│
├── opspulse-backend/               # Java 21 Spring Boot 3 Engine & REST Controllers
│   ├── src/main/java/com/opspulse/ # Controllers, JPA entities, SLA engines, JwtTokenProvider
│   └── src/main/resources/         # application.yml, application-prod.yml & Actuator config
│
├── opspulse-java-sdk/              # Spring Boot Auto-Configuration SDK Starter
│   └── src/main/java/com/opspulse/ # OpsPulseClient, OpsPulseAutoConfiguration, ExceptionHandler
│
└── sdk/                            # @opspulse/sdk Client Telemetry Library
    ├── index.ts                    # Auto-capture, global error handlers, and offline queueing
    └── react.tsx                   # React Error Boundary wrapper components
```

---

## ⚡ Quick-Start Guide

### 1. Web Application & Database
```bash
cd incident-management-system

# Install dependencies
npm install

# Start local PostgreSQL database server
node scripts/start-pg.js

# Sync database schema & seed initial accounts
npx prisma db push
npx tsx scripts/seed-db.ts

# Start development server
npm run dev
```
Access the web application at **`http://localhost:3000`**.

### 2. Spring Boot Java Backend & Monitoring
```bash
cd opspulse-backend

# Run Spring Boot backend in production mode with PostgreSQL
JWT_SECRET="your_secure_32byte_jwt_secret" ./mvnw spring-boot:run -Dspring.profiles.active=prod
```
- **Health Check**: `GET http://localhost:8080/actuator/health`
- **Prometheus Metrics**: `GET http://localhost:8080/actuator/prometheus` (Requires Admin Bearer token)
- **Swagger OpenAPI Docs**: `GET http://localhost:8080/swagger-ui.html`

### 3. Client SDK Integration (`@opspulse/sdk`)
```typescript
import { OpsPulse, IssueSeverity } from '@opspulse/sdk';

// Initialize SDK
OpsPulse.init({
  apiKey: 'opspulse_sk_demo_key_12345',
  baseUrl: 'http://localhost:3000/api/ingest',
});

// Capture manual exception
try {
  processTransaction();
} catch (error) {
  OpsPulse.captureException(error, {
    severity: IssueSeverity.HIGH,
    tags: { component: 'checkout-service' }
  });
}
```

---

## 🧪 Testing & Verification

Run the expanded unit and integration test suite:

```bash
cd incident-management-system
npm test
```

Verifies:
- Ingest API payload validation & API key checks
- Authentication & brute-force lockout thresholds (HTTP 429)
- RAG AI diagnostic pipeline & confidence score calculation
