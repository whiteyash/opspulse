import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "../src/app/api/ingest/route";
import { NextRequest } from "next/server";

describe("/api/ingest Endpoint Security & Validation Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("should reject requests with missing or invalid Authorization header", async () => {
    const req = new NextRequest("http://localhost:3000/api/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Test crash report" })
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("should accept valid payload with valid SDK API key", async () => {
    const req = new NextRequest("http://localhost:3000/api/ingest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer opspulse_sk_demo_key_12345"
      },
      body: JSON.stringify({
        message: "Test crash report from test suite",
        severity: "HIGH",
        stack: "Error: Test stack trace\n    at Object.<anonymous> (test.ts:10:5)"
      })
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.issueId).toBeDefined();
  });

  it("should safely sanitize and handle malformed/oversized stack traces", async () => {
    const hugeStack = "A".repeat(50_000); // 50KB stack trace exceeding normal bounds
    const req = new NextRequest("http://localhost:3000/api/ingest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer opspulse_sk_demo_key_12345"
      },
      body: JSON.stringify({
        message: "Malformed stack crash",
        stack: hugeStack
      })
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
  });
});
