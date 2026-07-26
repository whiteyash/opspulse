import { describe, it, expect } from "vitest";
import { POST } from "../src/app/api/auth/login/route";
import { NextRequest } from "next/server";

describe("/api/auth/login Endpoint Security & Lockout Tests", () => {
  it("should authenticate valid user credentials", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@opspulse.io",
        password: "Password123!"
      })
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.message).toBe("Login successful");
    expect(body.user.email).toBe("admin@opspulse.io");
  });

  it("should reject invalid credentials with HTTP 401", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@opspulse.io",
        password: "WrongPassword!"
      })
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Invalid credentials");
  });

  it("should trigger HTTP 429 lockout after repeated failed attempts", async () => {
    const targetEmail = "lockout_test_unit@opspulse.io";

    for (let i = 1; i <= 6; i++) {
      const req = new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: targetEmail,
          password: "InvalidPassword123!"
        })
      });

      const res = await POST(req);
      if (i <= 5) {
        expect(res.status).toBe(401);
      } else {
        expect(res.status).toBe(429);
        const body = await res.json();
        expect(body.error).toContain("Account temporarily locked");
      }
    }
  });
});
