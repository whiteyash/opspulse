import { describe, it, expect, vi, beforeEach } from "vitest";
import { analyzeIncident } from "../src/lib/ai-service";
import { IssueSource } from "@opspulse/prisma-client";
import { prisma } from "../src/lib/db";

describe("RAG AI Diagnostic Pipeline Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("should query past resolved incidents for RAG context and return confidenceScore", async () => {
    const findManySpy = vi.spyOn(prisma.issue, "findMany").mockResolvedValue([
      {
        title: "Past Resolved Payment Timeout",
        rootCause: "Database pool exhaustion",
        suggestedFixes: "Increase maxPoolSize in database configuration",
      }
    ] as any);

    const rawData = {
      message: "Database connection timeout during checkout",
      stack: "Error: Connection timeout at DBClient.connect (db.js:42)"
    };

    const result = await analyzeIncident(rawData, IssueSource.SDK, ["Node.js", "PostgreSQL"], "proj_default_opspulse");

    expect(findManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          projectId: "proj_default_opspulse",
          status: "RESOLVED"
        })
      })
    );

    expect(result.confidenceScore).toBeDefined();
    expect(typeof result.confidenceScore).toBe("number");
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(result.confidenceScore).toBeLessThanOrEqual(100);
  });
});
